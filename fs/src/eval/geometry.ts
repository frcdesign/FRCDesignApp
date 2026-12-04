/**
 * Geometry for the evaluator: FeatureScript's operations, queries, evaluations, properties and attributes, modeled on
 * OpenCascade (opencascade.js, a WebAssembly build), so FeatureScript-backed parts build, measure and draw without
 * Onshape. `new Evaluator(files, root, { geometry: true })` adds these built-ins to its own; the kernel is loaded first,
 * asynchronously, by `loadGeometryKernel` (`geometry-node.ts`), so this module imports none of it and runs anywhere.
 *
 * Only what part sets use is modeled: sketches and their regions (with inner loops), extrude, revolve, union,
 * subtraction and intersection, mate connectors, construction planes and points, deletion, and the queries they find
 * things by. Anything else is still an error naming the built-in. See docs/featurescripts/rendering.md.
 *
 * A body's faces, edges and vertices are named by transient ids, as `qTransient` names them, and know the operation
 * that made them: new geometry is created by the operation's id, a boolean's result keeps the identity of the body it
 * changed (a union's first tool, a subtraction's targets), and faces split or trimmed by it keep their creator's.
 */

import type {
    Message_ProgressRange,
    OpenCascadeInstance,
    TopAbs_ShapeEnum,
    TopoDS_Face,
    TopoDS_Shape,
    TopTools_ListOfShape
} from "opencascade.js";
import type { At } from "./ast.ts";
import { FSError } from "./errors.ts";
import { symbolValue, type Interpreter } from "./interpreter.ts";
import { RecordedSketch, type Curve, type Point } from "./sketch.ts";
import { Sketch } from "./builtins.ts";
import { Context, EnumValue, FSArray, FSMap, equal, keyOf, tagOf, untag, type Value } from "./values.ts";
import { join } from "../util/path.ts";

export type Vec3 = [number, number, number];
export type FeatureId = readonly string[];
export type BodyType = "SOLID" | "SHEET" | "WIRE" | "POINT" | "MATE_CONNECTOR";
export type EntityKind = "FACE" | "EDGE" | "VERTEX";
type Builtin = (interp: Interpreter, args: Value[], at: At) => Value;

const ENTITY_TYPES: readonly ("BODY" | EntityKind)[] = ["BODY", "FACE", "EDGE", "VERTEX"];
const SUB_KINDS: readonly EntityKind[] = ["FACE", "EDGE", "VERTEX"];
/** How far "through all" reaches */
export const THROUGH_ALL = 10;
/** How near a point must be to an entity to be on it (Onshape's zero length tolerance) */
const POINT_TOLERANCE = 1e-8;
const SKETCH_BOUNDS_MARGIN = 10;
const HASH_BOUND = 2147483647;
/** Poly_MeshPurpose_NONE: Poly_MeshPurpose is an integer type, which the build doesn't name */
const MESH_PURPOSE_NONE = 0 as never;

// The kernel

let kernel: OpenCascadeInstance | undefined;

export function setGeometryKernel(oc: OpenCascadeInstance): void {
    kernel = oc;
}

export function hasGeometryKernel(): boolean {
    return kernel !== undefined;
}

export function occ(): OpenCascadeInstance {
    if (kernel === undefined) throw new Error("Modeling geometry needs OpenCascade: await loadGeometryKernel() first");
    return kernel;
}

function progress(): Message_ProgressRange {
    return new (occ().Message_ProgressRange_1)();
}

function shapeType(kind: EntityKind | "SOLID"): TopAbs_ShapeEnum {
    const types = occ().TopAbs_ShapeEnum;
    // The typings give enums' members as {}: each is its enum's value
    return { FACE: types.TopAbs_FACE, EDGE: types.TopAbs_EDGE, VERTEX: types.TopAbs_VERTEX, SOLID: types.TopAbs_SOLID }[kind] as never;
}

/** A shape's faces, edges, vertices or solids, each once (an explorer finds a shared one once per use), in order. */
export function subshapes(shape: TopoDS_Shape, kind: EntityKind | "SOLID"): TopoDS_Shape[] {
    const oc = occ();
    const found: TopoDS_Shape[] = [];
    const seen = new Map<number, TopoDS_Shape[]>();
    const explorer = new oc.TopExp_Explorer_2(shape, shapeType(kind), oc.TopAbs_ShapeEnum.TopAbs_SHAPE as never);
    for (; explorer.More(); explorer.Next()) {
        const sub = explorer.Current();
        const hash = sub.HashCode(HASH_BOUND);
        const same = seen.get(hash) ?? [];
        if (same.some((other) => other.IsSame(sub))) continue;
        same.push(sub);
        seen.set(hash, same);
        found.push(sub);
    }
    explorer.delete();
    return found;
}

export function solids(shape: TopoDS_Shape): TopoDS_Shape[] {
    return subshapes(shape, "SOLID");
}

function listOf(shapes: readonly TopoDS_Shape[]): TopTools_ListOfShape {
    const list = new (occ().TopTools_ListOfShape_1)();
    for (const shape of shapes) list.Append_1(shape);
    return list;
}

function itemsOf(list: TopTools_ListOfShape): TopoDS_Shape[] {
    const oc = occ();
    const copy = new oc.TopTools_ListOfShape_3(list);
    const items: TopoDS_Shape[] = [];
    while (copy.Size() > 0) {
        // A copy (by value), as the list's own is gone once removed
        const first = copy.First_1();
        items.push(first.Oriented(first.Orientation_1()));
        copy.RemoveFirst();
    }
    copy.delete();
    return items;
}

export function compound(shapes: readonly TopoDS_Shape[]): TopoDS_Shape {
    const oc = occ();
    const builder = new oc.BRep_Builder();
    const result = new oc.TopoDS_Compound();
    builder.MakeCompound(result);
    for (const shape of shapes) builder.Add(result, shape);
    builder.delete();
    return result;
}

function pnt(p: Vec3) {
    return new (occ().gp_Pnt_3)(p[0], p[1], p[2]);
}

function dir(d: Vec3) {
    return new (occ().gp_Dir_4)(d[0], d[1], d[2]);
}

function xyz(p: { X(): number; Y(): number; Z(): number }): Vec3 {
    return [p.X(), p.Y(), p.Z()];
}

// Vector math

export function add(a: Vec3, b: Vec3): Vec3 {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function sub(a: Vec3, b: Vec3): Vec3 {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale(a: Vec3, factor: number): Vec3 {
    return [a[0] * factor, a[1] * factor, a[2] * factor];
}

export function dot(a: Vec3, b: Vec3): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a: Vec3, b: Vec3): Vec3 {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function norm(a: Vec3): number {
    return Math.sqrt(dot(a, a));
}

export function unit(a: Vec3): Vec3 {
    const length = norm(a);
    if (length === 0) throw new Error("a zero-length direction");
    return scale(a, 1 / length);
}

/** Some unit vector perpendicular to `a`, as std's `perpendicularVector` picks it. */
function perpendicular(a: Vec3): Vec3 {
    a = unit(a);
    return unit(cross(a, Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
}

// FeatureScript values as plain values: lengths in meters, angles in radians

class OperationError extends Error {}

function idParts(value: Value): FeatureId {
    value = untag(value);
    if (!(value instanceof FSArray)) throw new OperationError("expected an Id");
    return value.items.map((item) => String(untag(item)));
}

function number(value: Value | undefined): number {
    value = untag(value);
    if (value instanceof FSMap) {
        const inner = untag(value.getStr("value"));
        if (typeof inner !== "number") throw new OperationError("expected a number or a value with units");
        return inner;
    }
    if (typeof value !== "number") throw new OperationError(`expected a number`);
    return value;
}

function optionalNumber(value: Value | undefined, fallback: number): number {
    return value === undefined ? fallback : number(value);
}

function vec3(value: Value | undefined): Vec3 {
    value = untag(value);
    if (!(value instanceof FSArray) || value.items.length !== 3) throw new OperationError("expected a 3D vector");
    return [number(value.items[0]), number(value.items[1]), number(value.items[2])];
}

function field(value: Value | undefined, key: string): Value | undefined {
    value = untag(value);
    if (!(value instanceof FSMap)) throw new OperationError(`expected a map with ${key}`);
    return value.getStr(key);
}

/** A `Plane` as (origin, normal, x). */
function plane(value: Value | undefined): [Vec3, Vec3, Vec3] {
    const normal = vec3(field(value, "normal"));
    const x = field(value, "x");
    return [vec3(field(value, "origin")), unit(normal), unit(x === undefined ? perpendicular(normal) : vec3(x))];
}

/** A `Line` as (origin, direction). */
function line(value: Value | undefined): [Vec3, Vec3] {
    return [vec3(field(value, "origin")), unit(vec3(field(value, "direction")))];
}

/** A `CoordSystem` as (origin, xAxis, zAxis). */
function coordSystem(value: Value | undefined): [Vec3, Vec3, Vec3] {
    return [vec3(field(value, "origin")), unit(vec3(field(value, "xAxis"))), unit(vec3(field(value, "zAxis")))];
}

function enumName(value: Value | undefined): string | undefined {
    value = untag(value);
    if (value === undefined) return undefined;
    if (value instanceof EnumValue) return value.name;
    if (typeof value === "string") return value;
    throw new OperationError("expected an enum value");
}

function enumNames(value: Value | undefined): string[] {
    value = untag(value);
    if (value instanceof FSArray) return value.items.map((item) => enumName(item)!);
    const name = enumName(value);
    return name === undefined ? [] : [name];
}

function boolean(value: Value | undefined): boolean {
    value = untag(value);
    return value !== undefined && value !== false;
}

/** A FeatureScript value as JSON: numbers with units in base units, enums by name, maps keyed by strings. */
export function toPlain(value: Value): unknown {
    value = untag(value);
    if (value instanceof FSMap) {
        const inner = value.getStr("value");
        if (value.getStr("unit") !== undefined && inner !== undefined) return untag(inner);
        return Object.fromEntries(value.sortedItems().map(([k, v]) => [String(toPlain(k)), toPlain(v)]));
    }
    if (value instanceof FSArray) return value.items.map(toPlain);
    if (value instanceof EnumValue) return value.name;
    return value;
}

/** Makes std's typed values (vectors with units, planes, cylinders, queries) with std's own constructors. */
class Maker {
    private symbols = new Map<string, Value>();

    constructor(private interpreter: Interpreter) {}

    call(file: string, name: string, ...args: Value[]): Value {
        const key = `${file}:${name}`;
        let found = this.symbols.get(key);
        if (found === undefined) {
            const module = this.interpreter.load(join(this.interpreter.stdDir, file));
            const symbol = module.exportedSymbol(name);
            if (symbol === undefined) throw new OperationError(`std's ${file} doesn't export ${name}`);
            found = symbolValue(symbol);
            this.symbols.set(key, found);
        }
        return this.interpreter.call(found, args);
    }

    private unit(name: string): Value {
        const key = `units.fs:${name}`;
        let found = this.symbols.get(key);
        if (found === undefined) {
            const symbol = this.interpreter.load(join(this.interpreter.stdDir, "units.fs")).exportedSymbol(name);
            if (symbol === undefined) throw new OperationError(`std's units.fs doesn't export ${name}`);
            found = symbolValue(symbol);
            this.symbols.set(key, found);
        }
        return found;
    }

    length(meters: number): Value {
        return this.interpreter.binary("*", meters, this.unit("meter"), undefined);
    }

    volume(cubicMeters: number): Value {
        const meter = this.unit("meter");
        return this.interpreter.binary("*", this.interpreter.binary("*", this.length(cubicMeters), meter, undefined), meter, undefined);
    }

    angle(radians: number): Value {
        return this.interpreter.binary("*", radians, this.unit("radian"), undefined);
    }

    point(p: Vec3): Value {
        return this.call("vector.fs", "vector", ...p.map((c) => this.length(c)));
    }

    direction(d: Vec3): Value {
        return this.call("vector.fs", "vector", ...d);
    }

    coordSystem(origin: Vec3, x: Vec3, z: Vec3): Value {
        return this.call("coordSystem.fs", "coordSystem", this.point(origin), this.direction(x), this.direction(z));
    }

    plane(origin: Vec3, normal: Vec3, x: Vec3): Value {
        return this.call("surfaceGeometry.fs", "plane", this.point(origin), this.direction(normal), this.direction(x));
    }

    transient(tid: string): Value {
        return this.call("query.fs", "qTransient", tid);
    }
}

const makers = new WeakMap<Interpreter, Maker>();

function makerOf(interpreter: Interpreter): Maker {
    let maker = makers.get(interpreter);
    if (maker === undefined) {
        maker = new Maker(interpreter);
        makers.set(interpreter, maker);
    }
    return maker;
}

// The model

/** A face, edge, or vertex: its shape, the body it's in, who made it, and its role in that ("start", "end", "region"). */
export interface Entity {
    tid: string;
    kind: EntityKind;
    shape: TopoDS_Shape;
    body: string;
    createdBy: FeatureId;
    role?: string;
}

export interface Body {
    tid: string;
    bodyType: BodyType;
    shape?: TopoDS_Shape;
    createdBy: FeatureId;
    /** The sketch it's part of */
    sketch?: FeatureId;
    construction: boolean;
    properties: ReadonlyMap<string, Value>;
    /** A mate connector's (origin, x, z), and the body it's owned by */
    coordSystem?: [Vec3, Vec3, Vec3];
    owner?: string;
    faces: readonly string[];
    edges: readonly string[];
    vertices: readonly string[];
}

function entitiesOf(body: Body, kind: EntityKind): readonly string[] {
    return kind === "FACE" ? body.faces : kind === "EDGE" ? body.edges : body.vertices;
}

type BodyFields = Partial<Pick<Body, "sketch" | "construction" | "properties" | "coordSystem" | "owner">> & {
    tid?: string;
    creators?: (shape: TopoDS_Shape) => FeatureId | undefined;
    roles?: (shape: TopoDS_Shape) => string | undefined;
};

export interface SketchRegions {
    regions: string[];
    inner: string[];
    plane: [Vec3, Vec3, Vec3];
}

/**
 * A Part Studio's geometry. Bodies are replaced, never changed: an operation which changes one makes a new `Body`
 * with the same transient id, so a feature's rollback (`abortFeature`) restores the bodies as they were at its start.
 */
export class GeometryModel {
    bodies = new Map<string, Body>();
    readonly entities = new Map<string, Entity>();
    readonly statuses = new Map<string, FSMap>();
    attributes: { entity: string; name: string | undefined; value: Value }[] = [];
    faceProperties = new Map<string, Map<string, Value>>();
    readonly sketches = new Map<string, SketchRegions>();
    readonly errors: string[] = [];
    private byHash = new Map<number, [TopoDS_Shape, string][]>();
    private nextId = 1;
    private snapshots = new Map<string, { bodies: Map<string, Body>; faceProperties: Map<string, Map<string, Value>>; attributes: number }>();

    newId(prefix: string): string {
        return `${prefix}${this.nextId++}`;
    }

    idOf(shape: TopoDS_Shape): string | undefined {
        for (const [other, tid] of this.byHash.get(shape.HashCode(HASH_BOUND)) ?? []) if (other.IsSame(shape)) return tid;
        return undefined;
    }

    private remember(shape: TopoDS_Shape, tid: string): void {
        const hash = shape.HashCode(HASH_BOUND);
        const same = this.byHash.get(hash) ?? [];
        same.push([shape, tid]);
        this.byHash.set(hash, same);
    }

    /**
     * Adds a body (or replaces the one with `tid`), naming its faces, edges, and vertices: those already named keep
     * their ids and creators; the rest are new, created by `creators`' answer for them or else by `createdBy`.
     */
    addBody(bodyType: BodyType, shape: TopoDS_Shape | undefined, createdBy: FeatureId, fields: BodyFields = {}): Body {
        const { tid: given, creators, roles, ...rest } = fields;
        const tid = given ?? this.newId("B");
        const lists: Record<EntityKind, string[]> = { FACE: [], EDGE: [], VERTEX: [] };
        if (shape !== undefined) {
            for (const kind of SUB_KINDS) {
                for (const piece of subshapes(shape, kind)) {
                    let id = this.idOf(piece);
                    const existing = id === undefined ? undefined : this.entities.get(id);
                    if (existing === undefined) {
                        id ??= this.newId(kind[0]!);
                        const role = roles?.(piece);
                        this.entities.set(id, {
                            tid: id,
                            kind,
                            shape: piece,
                            body: tid,
                            createdBy: creators?.(piece) ?? [...createdBy],
                            ...(role === undefined ? {} : { role })
                        });
                        this.remember(piece, id);
                    } else if (existing.body !== tid) {
                        this.entities.set(id!, { ...existing, body: tid, shape: piece });
                    }
                    lists[kind].push(id!);
                }
            }
        }
        const body: Body = {
            tid,
            bodyType,
            shape,
            createdBy: [...createdBy],
            construction: false,
            properties: new Map(),
            ...rest,
            faces: lists.FACE,
            edges: lists.EDGE,
            vertices: lists.VERTEX
        };
        this.bodies.set(tid, body);
        return body;
    }

    removeBody(tid: string): void {
        this.bodies.delete(tid);
        for (const [mate, body] of [...this.bodies]) if (body.owner === tid) this.bodies.delete(mate);
    }

    /** The body an entity (or body) is in; none for an entity of a body since replaced, but not in it any more. */
    owner(tid: string): Body | undefined {
        const body = this.bodies.get(tid);
        if (body !== undefined) return body;
        const entity = this.entities.get(tid);
        if (entity === undefined) return undefined;
        const found = this.bodies.get(entity.body);
        return found !== undefined && entitiesOf(found, entity.kind).includes(tid) ? found : undefined;
    }

    kind(tid: string): "BODY" | EntityKind | undefined {
        return this.bodies.has(tid) ? "BODY" : this.entities.get(tid)?.kind;
    }

    creator(tid: string): FeatureId {
        return this.bodies.get(tid)?.createdBy ?? this.entities.get(tid)?.createdBy ?? [];
    }

    shape(tid: string): TopoDS_Shape | undefined {
        const body = this.bodies.get(tid);
        return body !== undefined ? body.shape : this.entities.get(tid)?.shape;
    }

    alive(tid: string): boolean {
        return this.owner(tid) !== undefined;
    }

    /** Every live entity of `kinds`, bodies first, then each body's faces, edges, and vertices in order. */
    everything(kinds: readonly string[] = ENTITY_TYPES): string[] {
        const found: string[] = [];
        const bodies = [...this.bodies.values()];
        if (kinds.includes("BODY")) found.push(...bodies.map((body) => body.tid));
        for (const kind of SUB_KINDS) if (kinds.includes(kind)) for (const body of bodies) found.push(...entitiesOf(body, kind));
        return found;
    }

    /** The parts: solids which aren't sketches or construction. */
    parts(): Body[] {
        return [...this.bodies.values()].filter((body) => body.bodyType === "SOLID" && body.sketch === undefined && !body.construction);
    }

    mateConnectors(): Body[] {
        return [...this.bodies.values()].filter((body) => body.bodyType === "MATE_CONNECTOR");
    }

    snapshot(feature: FeatureId): void {
        this.snapshots.set(keyOfId(feature), {
            bodies: new Map(this.bodies),
            faceProperties: new Map(this.faceProperties),
            attributes: this.attributes.length
        });
    }

    end(feature: FeatureId): void {
        this.snapshots.delete(keyOfId(feature));
    }

    abort(feature: FeatureId): void {
        const saved = this.snapshots.get(keyOfId(feature));
        if (saved === undefined) return;
        this.snapshots.delete(keyOfId(feature));
        this.bodies = new Map(saved.bodies);
        this.faceProperties = new Map(saved.faceProperties);
        this.attributes = this.attributes.slice(0, saved.attributes);
    }
}

function keyOfId(id: FeatureId): string {
    return JSON.stringify(id);
}

function startsWith(creator: FeatureId, prefix: FeatureId): boolean {
    return prefix.every((part, i) => creator[i] === part);
}

export function modelOf(value: Value): GeometryModel {
    const context = untag(value);
    if (!(context instanceof Context)) throw new OperationError("expected a context");
    if (!(context.model instanceof GeometryModel)) context.model = new GeometryModel();
    return context.model as GeometryModel;
}

export function geometryModel(context: Value): GeometryModel | undefined {
    const found = untag(context);
    return found instanceof Context && found.model instanceof GeometryModel ? found.model : undefined;
}

// Queries

class QueryError extends Error {}

function unique(tids: Iterable<string>): string[] {
    return [...new Set(tids)];
}

/** The transient ids a query (the map std's `q...` functions build) matches, in a stable order. */
export function evaluateQuery(model: GeometryModel, value: Value | undefined): string[] {
    value = untag(value);
    if (value instanceof FSArray) return unique(value.items.flatMap((item) => evaluateQuery(model, item)));
    if (!(value instanceof FSMap)) throw new QueryError("expected a query");
    const kind = enumName(value.getStr("queryType"));
    const handler = kind === undefined ? undefined : QUERIES[kind];
    if (handler === undefined) throw new QueryError(`Queries of type ${kind} aren't supported by the evaluator's geometry`);
    return handler(model, value).filter((tid) => model.alive(tid));
}

function kindsOf(query: FSMap, key = "entityType"): readonly string[] {
    const name = enumName(query.getStr(key));
    return name === undefined ? ENTITY_TYPES : [name];
}

function subquery(model: GeometryModel, query: FSMap, key = "subquery"): string[] {
    return evaluateQuery(model, query.getStr(key));
}

function items(value: Value | undefined): Value[] {
    value = untag(value);
    return value instanceof FSArray ? [...value.items] : [];
}

const QUERIES: Record<string, (model: GeometryModel, query: FSMap) => string[]> = {
    TRANSIENT: (model, query) => {
        const tid = String(untag(query.getStr("transientId")));
        return model.bodies.has(tid) || model.entities.has(tid) ? [tid] : [];
    },
    NOTHING: () => [],
    EVERYTHING: (model, query) => {
        const found = model.everything(kindsOf(query));
        if (query.getStr("bodyType") === undefined) return found;
        const allowed = enumNames(query.getStr("bodyType"));
        return found.filter((tid) => allowed.includes(model.owner(tid)!.bodyType));
    },
    UNION: (model, query) => unique(items(query.getStr("subqueries")).flatMap((each) => evaluateQuery(model, each))),
    // The parts inside composite parts, which the evaluator never makes
    CONTAINED_IN_COMPOSITE: () => [],
    INTERSECTION: (model, query) => {
        const sets = items(query.getStr("subqueries")).map((each) => evaluateQuery(model, each));
        if (!sets.length) return [];
        const rest = sets.slice(1).map((each) => new Set(each));
        return sets[0]!.filter((tid) => rest.every((each) => each.has(tid)));
    },
    SUBTRACTION: (model, query) => {
        const removed = new Set(subquery(model, query, "query2"));
        return subquery(model, query, "query1").filter((tid) => !removed.has(tid));
    },
    CREATED_BY: (model, query) => {
        const prefix = idParts(query.getStr("featureId"));
        return model.everything(kindsOf(query)).filter((tid) => startsWith(model.creator(tid), prefix));
    },
    SKETCH_REGION: (model, query) => {
        const found = model.sketches.get(keyOfId(idParts(query.getStr("featureId"))));
        if (found === undefined) return [];
        return [...(boolean(query.getStr("filterInnerLoops")) ? found.inner : found.regions)];
    },
    CAP_ENTITY: (model, query) => {
        const prefix = idParts(query.getStr("featureId"));
        const cap = enumName(query.getStr("capType")) ?? "EITHER";
        const roles = cap === "START" ? ["start"] : cap === "END" ? ["end"] : ["start", "end"];
        let kinds = kindsOf(query);
        if (kinds === ENTITY_TYPES) kinds = ["FACE"];
        return model.everything(kinds).filter((tid) => {
            const entity = model.entities.get(tid);
            return entity !== undefined && roles.includes(entity.role ?? "") && startsWith(entity.createdBy, prefix);
        });
    },
    BODY_TYPE: (model, query) => {
        const allowed = enumNames(query.getStr("bodyType"));
        return subquery(model, query).filter((tid) => allowed.includes(model.owner(tid)!.bodyType));
    },
    ENTITY_FILTER: (model, query) => {
        const kinds = kindsOf(query);
        return subquery(model, query).filter((tid) => kinds.includes(model.kind(tid)!));
    },
    OWNED_BY_PART: (model, query) => {
        // Bodies alone own entities: std's evLength counts an edge's own length, and its body's edges only for a body
        const owners = unique(subquery(model, query, "part").filter((tid) => model.bodies.has(tid)));
        const kinds = kindsOf(query);
        const found: string[] = [];
        for (const owner of owners) {
            const body = model.bodies.get(owner)!;
            for (const kind of SUB_KINDS) if (kinds.includes(kind)) found.push(...entitiesOf(body, kind));
            if (kinds.includes("BODY") && query.getStr("entityType") !== undefined) found.push(owner);
        }
        if (query.getStr("subquery") === undefined) return found;
        const allowed = new Set(found);
        return subquery(model, query).filter((tid) => allowed.has(tid));
    },
    OWNER_PART: (model, query) => unique(subquery(model, query, "query").map((tid) => model.owner(tid)!.tid)),
    SKETCH_OBJECT_FILTER: (model, query) => {
        const wanted = enumName(query.getStr("sketchObjectFilter")) === "YES";
        return subquery(model, query).filter((tid) => (model.owner(tid)!.sketch !== undefined) === wanted);
    },
    CONSTRUCTION_FILTER: (model, query) => {
        const wanted = enumName(query.getStr("constructionFilter")) === "YES";
        return subquery(model, query).filter((tid) => model.owner(tid)!.construction === wanted);
    },
    NTH_ELEMENT: (model, query) => {
        const found = subquery(model, query);
        let n = Math.trunc(number(query.getStr("n")));
        if (n < 0) n += found.length;
        return n >= 0 && n < found.length ? [found[n]!] : [];
    },
    GEOMETRY: (model, query) => {
        const wanted = enumNames(query.getStr("geometryType"));
        return subquery(model, query).filter((tid) => wanted.includes(geometryType(model, tid) ?? ""));
    },
    CONTAINS_POINT: (model, query) => {
        const oc = occ();
        const point = vec3(query.getStr("point"));
        const vertex = new oc.BRepBuilderAPI_MakeVertex(pnt(point)).Vertex();
        return subquery(model, query).filter((tid) => {
            const shape = model.shape(tid);
            if (shape === undefined) {
                const origin = model.bodies.get(tid)?.coordSystem?.[0];
                return origin !== undefined && norm(sub(origin, point)) < POINT_TOLERANCE;
            }
            const distance = new oc.BRepExtrema_DistShapeShape_2(
                shape,
                vertex,
                oc.Extrema_ExtFlag.Extrema_ExtFlag_MIN as never,
                oc.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad as never,
                progress()
            );
            const near = distance.IsDone() && distance.Value() < POINT_TOLERANCE;
            distance.delete();
            return near;
        });
    }
};

/** A face's or edge's `GeometryType`. */
export function geometryType(model: GeometryModel, tid: string): string | undefined {
    const entity = model.entities.get(tid);
    if (entity === undefined) return undefined;
    const oc = occ();
    if (entity.kind === "FACE") {
        const adaptor = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(entity.shape), true);
        const kind = adaptor.GetType();
        adaptor.delete();
        const types = oc.GeomAbs_SurfaceType;
        const names: [unknown, string][] = [
            [types.GeomAbs_Plane, "PLANE"],
            [types.GeomAbs_Cylinder, "CYLINDER"],
            [types.GeomAbs_Cone, "CONE"],
            [types.GeomAbs_Sphere, "SPHERE"],
            [types.GeomAbs_Torus, "TORUS"],
            [types.GeomAbs_SurfaceOfRevolution, "REVOLVED"],
            [types.GeomAbs_SurfaceOfExtrusion, "EXTRUDED"]
        ];
        return names.find(([type]) => type === kind)?.[1] ?? "OTHER_SURFACE";
    }
    if (entity.kind === "EDGE") {
        const curve = new oc.BRepAdaptor_Curve_2(oc.TopoDS.Edge_1(entity.shape));
        const kind = curve.GetType();
        const closed = curve.IsClosed();
        curve.delete();
        if (kind === oc.GeomAbs_CurveType.GeomAbs_Line) return "LINE";
        if (kind === oc.GeomAbs_CurveType.GeomAbs_Circle) return closed ? "CIRCLE" : "ARC";
        return "OTHER_CURVE";
    }
    return undefined;
}

// Sketches

/**
 * A solved sketch as geometry: its entities as edges on its plane, and the regions they bound as faces, as Onshape
 * makes them (a wire body of its edges, and a sheet body of its regions). Sketches aren't solved: each entity is built
 * as it's given (see `sketch.ts`), so only sketches whose entities are fully given come out right.
 */
class SketchGeometry {
    readonly origin: Vec3;
    readonly normal: Vec3;
    readonly x: Vec3;
    readonly y: Vec3;
    readonly edges: TopoDS_Shape[] = [];
    readonly construction: TopoDS_Shape[] = [];
    readonly points: TopoDS_Shape[] = [];

    constructor(sketch: Sketch) {
        [this.origin, this.normal, this.x] = plane(sketch.plane);
        this.y = cross(this.normal, this.x);
        const recorded = new RecordedSketch(sketch);
        for (const curve of recorded.curves) (curve.construction ? this.construction : this.edges).push(this.edge(curve));
        const oc = occ();
        this.points = recorded.points.map((p) => new oc.BRepBuilderAPI_MakeVertex(this.point(p)).Vertex());
    }

    toWorld(p: Point): Vec3 {
        return add(this.origin, add(scale(this.x, p[0]), scale(this.y, p[1])));
    }

    private point(p: Point) {
        return pnt(this.toWorld(p));
    }

    private edge(curve: Curve): TopoDS_Shape {
        const oc = occ();
        if (curve.kind === "line") return new oc.BRepBuilderAPI_MakeEdge_3(this.point(curve.start), this.point(curve.end)).Edge();
        if (curve.kind === "circle") {
            const axis = new oc.gp_Ax2_2(this.point(curve.center!), dir(this.normal), dir(this.x));
            return new oc.BRepBuilderAPI_MakeEdge_8(new oc.gp_Circ_2(axis, curve.radius!)).Edge();
        }
        if (curve.kind === "arc") {
            const arc = new oc.GC_MakeArcOfCircle_4(this.point(curve.start), this.point(arcMiddle(curve)), this.point(curve.end)).Value();
            return new oc.BRepBuilderAPI_MakeEdge_24(new oc.Handle_Geom_Curve_2(arc.get())).Edge();
        }
        if (curve.kind === "spline") {
            // The build has no TColgp_HArray1OfPnt for GeomAPI_Interpolate: approximate, through the points within 1e-9
            const points = curve.points!;
            const array = new oc.TColgp_Array1OfPnt_2(1, points.length);
            points.forEach((p, i) => array.SetValue(i + 1, this.point(p)));
            const fit = new oc.GeomAPI_PointsToBSpline_2(array, 3, 8, oc.GeomAbs_Shape.GeomAbs_C2 as never, 1e-9);
            return new oc.BRepBuilderAPI_MakeEdge_24(new oc.Handle_Geom_Curve_2(fit.Curve().get())).Edge();
        }
        throw new OperationError(`a sketch's ${curve.kind} isn't supported`);
    }

    wireBody(): TopoDS_Shape | undefined {
        const shapes = [...this.edges, ...this.points];
        return shapes.length ? compound(shapes) : undefined;
    }

    /** Its construction edges, a body of their own, so `qConstructionFilter` tells them from the rest. */
    constructionBody(): TopoDS_Shape | undefined {
        return this.construction.length ? compound(this.construction) : undefined;
    }

    /** The faces the sketch's (non-construction) edges bound: a face big enough to hold them all, split by them, but for the pieces touching its border. */
    regions(): TopoDS_Shape[] {
        if (!this.edges.length) return [];
        const oc = occ();
        const reach = Math.max(...this.edges.map((edge) => this.reach(edge))) * 2 + SKETCH_BOUNDS_MARGIN;
        const big = new oc.BRepBuilderAPI_MakeFace_9(this.gpPlane(), -reach, reach, -reach, reach).Face();
        const splitter = new oc.BRepAlgoAPI_Splitter_1();
        splitter.SetArguments(listOf([big]));
        splitter.SetTools(listOf(this.edges));
        splitter.Build(progress());
        if (!splitter.IsDone()) throw new OperationError("the sketch's regions couldn't be found");
        const found = subshapes(splitter.Shape(), "FACE").filter((face) => !this.touchesBorder(face, reach));
        splitter.delete();
        return found;
    }

    gpPlane() {
        const oc = occ();
        return new oc.gp_Pln_2(new oc.gp_Ax3_3(pnt(this.origin), dir(this.normal), dir(this.x)));
    }

    private reach(edge: TopoDS_Shape): number {
        const oc = occ();
        const box = new oc.Bnd_Box_1();
        oc.BRepBndLib.Add(edge, box, false);
        const lo = xyz(box.CornerMin());
        const hi = xyz(box.CornerMax());
        box.delete();
        return Math.max(...[...lo, ...hi].map((v, i) => Math.abs(v - this.origin[i % 3]!)));
    }

    private touchesBorder(face: TopoDS_Shape, reach: number): boolean {
        const tolerance = 1e-9 * Math.max(1, reach);
        return vertexPoints(face).some((p) => {
            const d = sub(p, this.origin);
            return Math.abs(Math.abs(dot(d, this.x)) - reach) < tolerance || Math.abs(Math.abs(dot(d, this.y)) - reach) < tolerance;
        });
    }
}

/** Its start, a point midway along it, and its end: what OpenCascade makes an arc through. */
function arcMiddle(curve: Curve): Point {
    const [cx, cy] = curve.center!;
    const a0 = Math.atan2(curve.start[1] - cy, curve.start[0] - cx);
    const a1 = Math.atan2(curve.end[1] - cy, curve.end[0] - cx);
    const turn = 2 * Math.PI;
    const sweep = curve.counterClockwise ? (((a1 - a0) % turn) + turn) % turn : -((((a0 - a1) % turn) + turn) % turn);
    const mid = a0 + sweep / 2;
    return [cx + curve.radius! * Math.cos(mid), cy + curve.radius! * Math.sin(mid)];
}

function vertexPoints(shape: TopoDS_Shape): Vec3[] {
    const oc = occ();
    return subshapes(shape, "VERTEX").map((vertex) => xyz(oc.BRep_Tool.Pnt(oc.TopoDS.Vertex_1(vertex))));
}

/** Leaves out regions inside another's hole: within its outer boundary, without touching it. */
function filterInnerLoops(faces: TopoDS_Shape[], sketchPlane: () => ReturnType<SketchGeometry["gpPlane"]>): TopoDS_Shape[] {
    const oc = occ();
    const outerWires = faces.map((face) => oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face)));
    const outers = outerWires.map((wire) => new oc.BRepBuilderAPI_MakeFace_16(sketchPlane(), wire, true).Face());
    return faces.filter((face, i) => {
        const inside = innerPoint(face);
        if (inside === undefined) return true;
        return !faces.some((_, j) => {
            if (i === j) return false;
            const classifier = new oc.BRepClass_FaceClassifier_4(outers[j]!, pnt(inside), 1e-9, false, 0.1);
            const within = classifier.State() === oc.TopAbs_State.TopAbs_IN;
            classifier.delete();
            return within && !sharesVertex(face, outerWires[j]!);
        });
    });
}

/** A point inside a face: the middle of its largest triangle, meshed. */
function innerPoint(face: TopoDS_Shape): Vec3 | undefined {
    let best: Vec3 | undefined;
    let bestArea = -1;
    for (const [a, b, c] of faceTriangles(face, 1e-5)) {
        const area = norm(cross(sub(b, a), sub(c, a)));
        if (area > bestArea) {
            bestArea = area;
            best = scale(add(add(a, b), c), 1 / 3);
        }
    }
    return best;
}

function sharesVertex(face: TopoDS_Shape, wire: TopoDS_Shape): boolean {
    const mine = vertexPoints(face);
    return vertexPoints(wire).some((p) => mine.some((q) => norm(sub(p, q)) < 1e-9));
}

function solveSketch(model: GeometryModel, sketchId: FeatureId, sketch: Sketch): void {
    const geometry = new SketchGeometry(sketch);
    const regions = geometry.regions();
    const wire = geometry.wireBody();
    if (wire !== undefined) model.addBody("WIRE", wire, sketchId, { sketch: sketchId });
    const construction = geometry.constructionBody();
    if (construction !== undefined) model.addBody("WIRE", construction, sketchId, { sketch: sketchId, construction: true });
    let regionIds: string[] = [];
    let inner: string[] = [];
    if (regions.length) {
        model.addBody("SHEET", compound(regions), sketchId, { sketch: sketchId, roles: () => "region" });
        regionIds = regions.map((face) => model.idOf(face)!);
        inner = filterInnerLoops(regions, () => geometry.gpPlane()).map((face) => model.idOf(face)!);
    }
    model.sketches.set(keyOfId(sketchId), { regions: regionIds, inner, plane: [geometry.origin, geometry.normal, geometry.x] });
}

// Meshing

/** Meshes a shape's faces (stored on them), within `deflection` of the surface. */
export function meshShape(shape: TopoDS_Shape, deflection: number, angle = 0.35): void {
    new (occ().BRepMesh_IncrementalMesh_2)(shape, deflection, false, angle, false).delete();
}

/**
 * A meshed face's vertices, triangles (indices, wound so their normals point out of it), and vertex normals (each
 * the area-weighted mean of its triangles' in the face). Meshes it first if it isn't, or `deflection` is given.
 */
export function faceMesh(face: TopoDS_Shape, deflection?: number): { points: Vec3[]; triangles: [number, number, number][]; normals: Vec3[] } {
    const oc = occ();
    const topoFace: TopoDS_Face = oc.TopoDS.Face_1(face);
    const location = new oc.TopLoc_Location_1();
    let handle = oc.BRep_Tool.Triangulation(topoFace, location, MESH_PURPOSE_NONE);
    if (handle.IsNull() || deflection !== undefined) {
        meshShape(topoFace, deflection ?? 1e-5);
        handle = oc.BRep_Tool.Triangulation(topoFace, location, MESH_PURPOSE_NONE);
    }
    if (handle.IsNull()) return { points: [], triangles: [], normals: [] };
    const triangulation = handle.get();
    const transform = location.Transformation();
    const points: Vec3[] = [];
    for (let i = 1; i <= triangulation.NbNodes(); i++) points.push(xyz(triangulation.Node(i).Transformed(transform)));
    const flip = topoFace.Orientation_1() === oc.TopAbs_Orientation.TopAbs_REVERSED;
    const triangles: [number, number, number][] = [];
    for (let i = 1; i <= triangulation.NbTriangles(); i++) {
        const triangle = triangulation.Triangle(i);
        const [a, b, c] = [triangle.Value(1) - 1, triangle.Value(2) - 1, triangle.Value(3) - 1];
        triangles.push(flip ? [a, c, b] : [a, b, c]);
    }
    location.delete();
    const normals: Vec3[] = points.map(() => [0, 0, 0]);
    for (const [a, b, c] of triangles) {
        const n = cross(sub(points[b]!, points[a]!), sub(points[c]!, points[a]!));
        for (const index of [a, b, c]) normals[index] = add(normals[index]!, n);
    }
    return { points, triangles, normals: normals.map((n) => (norm(n) > 0 ? unit(n) : n)) };
}

/** A face's triangles, wound outward. */
function faceTriangles(face: TopoDS_Shape, deflection?: number): [Vec3, Vec3, Vec3][] {
    const { points, triangles } = faceMesh(face, deflection);
    return triangles.map(([a, b, c]) => [points[a]!, points[b]!, points[c]!]);
}

/** Points along an edge, within `deflection` of it. */
export function edgePolyline(edge: TopoDS_Shape, deflection: number, angle = 0.2): Vec3[] {
    const oc = occ();
    const topoEdge = oc.TopoDS.Edge_1(edge);
    if (oc.BRep_Tool.Degenerated(topoEdge)) return [];
    const curve = new oc.BRepAdaptor_Curve_2(topoEdge);
    const sampler = new oc.GCPnts_TangentialDeflection_2(curve, angle, deflection, 2, 1e-9, 1e-7);
    const points: Vec3[] = [];
    for (let i = 1; i <= sampler.NbPoints(); i++) points.push(xyz(sampler.Value(i)));
    sampler.delete();
    curve.delete();
    return points;
}

/** The axis-aligned bounds of shapes, tight to their surfaces. */
export function shapeBounds(shapes: readonly TopoDS_Shape[]): [Vec3, Vec3] {
    const oc = occ();
    const box = new oc.Bnd_Box_1();
    for (const shape of shapes) oc.BRepBndLib.AddOptimal(shape, box, false, false);
    const bounds: [Vec3, Vec3] = [xyz(box.CornerMin()), xyz(box.CornerMax())];
    box.delete();
    return bounds;
}

/** A solid's volume and center of mass. */
export function volumeProperties(shape: TopoDS_Shape): { volume: number; center: Vec3 } {
    const oc = occ();
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.VolumeProperties_1(shape, props, false, false, false);
    const found = { volume: props.Mass(), center: xyz(props.CentreOfMass()) };
    props.delete();
    return found;
}

// Operations

function faces(model: GeometryModel, tids: readonly string[]): TopoDS_Shape[] {
    const found = tids.flatMap((tid) => {
        const entity = model.entities.get(tid);
        return entity?.kind === "FACE" ? [entity.shape] : [];
    });
    if (!found.length) throw new OperationError("Select faces to extrude or revolve");
    return found;
}

function transformed(shape: TopoDS_Shape, set: (trsf: InstanceType<OpenCascadeInstance["gp_Trsf_1"]>) => void): TopoDS_Shape {
    const oc = occ();
    const trsf = new oc.gp_Trsf_1();
    set(trsf);
    const transform = new oc.BRepBuilderAPI_Transform_2(shape, trsf, true);
    const result = transform.Shape();
    transform.delete();
    return result;
}

function fuse(shapes: readonly TopoDS_Shape[]): TopoDS_Shape {
    const oc = occ();
    const algorithm = new oc.BRepAlgoAPI_Fuse_1();
    algorithm.SetArguments(listOf(shapes.slice(0, 1)));
    algorithm.SetTools(listOf(shapes.slice(1)));
    algorithm.Build(progress());
    if (!algorithm.IsDone()) throw new OperationError("The union failed");
    return algorithm.Shape();
}

/** Adds what an extrude or revolve made, one body per solid (each face's, fused where they touch), with their caps marked. */
function newSolids(model: GeometryModel, op: FeatureId, made: { shape: TopoDS_Shape; start: TopoDS_Shape[]; end: TopoDS_Shape[] }[]): Body[] {
    const caps: [string, TopoDS_Shape[]][] = [
        ["start", made.flatMap((each) => each.start)],
        ["end", made.flatMap((each) => each.end)]
    ];
    let shapes = made.map((each) => each.shape);
    if (shapes.length > 1) shapes = solids(fuse(shapes));
    const roles = (piece: TopoDS_Shape) => caps.find(([, found]) => found.some((face) => face.IsSame(piece)))?.[0];
    return shapes.map((shape) => model.addBody("SOLID", shape, op, { roles }));
}

/** Extrudes faces `endDepth` along `direction`, and `startDepth` back from them. */
function extrude(model: GeometryModel, op: FeatureId, faceIds: string[], direction: Vec3, endDepth: number, startDepth: number): void {
    const oc = occ();
    direction = unit(direction);
    const total = endDepth + startDepth;
    if (Math.abs(total) < 1e-12) throw new OperationError("An extrude's depth is zero");
    const made = faces(model, faceIds).map((face) => {
        if (startDepth) {
            const offset = scale(direction, -startDepth);
            face = transformed(face, (trsf) => trsf.SetTranslation_1(new oc.gp_Vec_4(...offset)));
        }
        const prism = new oc.BRepPrimAPI_MakePrism_1(face, new oc.gp_Vec_4(...scale(direction, total)), false, true);
        prism.Build(progress());
        if (!prism.IsDone()) throw new OperationError("The extrude failed");
        const each = { shape: prism.Shape(), start: [prism.FirstShape_1()], end: [prism.LastShape_1()] };
        prism.delete();
        return each;
    });
    newSolids(model, op, made);
}

function revolve(model: GeometryModel, op: FeatureId, faceIds: string[], axis: [Vec3, Vec3], forward: number, back: number): void {
    const oc = occ();
    const ax = new oc.gp_Ax1_2(pnt(axis[0]), dir(axis[1]));
    const total = forward + back;
    if (total <= 0) throw new OperationError("A revolve's angle is zero");
    const full = total >= 2 * Math.PI - 1e-12;
    const made = faces(model, faceIds).map((face) => {
        if (back) face = transformed(face, (trsf) => trsf.SetRotation_1(ax, -back));
        const revol = new oc.BRepPrimAPI_MakeRevol_1(face, ax, full ? 2 * Math.PI : total, true);
        revol.Build(progress());
        if (!revol.IsDone()) throw new OperationError("The revolve failed");
        const each = { shape: revol.Shape(), start: full ? [] : [revol.FirstShape_1()], end: full ? [] : [revol.LastShape_1()] };
        revol.delete();
        return each;
    });
    newSolids(model, op, made);
}

/**
 * Lofts a solid through faces' outlines, one face per profile, in order: ruled, each outline joined to the next by
 * straight lines, as Onshape's loft between two profiles is. A profile with holes isn't supported: loft each loop and
 * subtract.
 */
function loft(model: GeometryModel, op: FeatureId, profiles: string[][]): void {
    const oc = occ();
    if (profiles.length < 2) throw new OperationError("A loft needs two profiles");
    const sections = new oc.BRepOffsetAPI_ThruSections(true, true, 1e-6);
    for (const tids of profiles) {
        const [face, ...rest] = faces(model, tids);
        if (rest.length) throw new OperationError("A loft's profile is one face");
        const wires = new oc.TopExp_Explorer_2(face!, oc.TopAbs_ShapeEnum.TopAbs_WIRE as never, oc.TopAbs_ShapeEnum.TopAbs_SHAPE as never);
        let count = 0;
        for (; wires.More(); wires.Next()) count++;
        wires.delete();
        if (count !== 1) throw new OperationError("A loft's profile with holes isn't supported");
        sections.AddWire(oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face!)));
    }
    sections.Build(progress());
    if (!sections.IsDone()) throw new OperationError("The loft failed");
    // Lofted from wires running clockwise, the solid is inside out: its volume negative, which breaks booleans with it
    const shape = sections.Shape();
    const made = { shape: volumeProperties(shape).volume < 0 ? shape.Reversed() : shape, start: [sections.FirstShape()], end: [sections.LastShape()] };
    sections.delete();
    newSolids(model, op, [made]);
}

/** A `Transform`: its linear part's rows, and its translation. */
function transformOf(value: Value | undefined): { rows: number[][]; translation: Vec3 } {
    const linear = untag(field(value, "linear"));
    if (!(linear instanceof FSArray) || linear.items.length !== 3) throw new OperationError("expected a 3 by 3 matrix");
    const rows = linear.items.map((row) => {
        row = untag(row);
        if (!(row instanceof FSArray) || row.items.length !== 3) throw new OperationError("expected a 3 by 3 matrix");
        return row.items.map((item) => number(item));
    });
    return { rows, translation: vec3(field(value, "translation")) };
}

/** A `Transform` as OpenCascade's; the caller deletes it. */
function trsfOf({ rows, translation }: { rows: number[][]; translation: Vec3 }): InstanceType<OpenCascadeInstance["gp_Trsf_1"]> {
    const trsf = new (occ().gp_Trsf_1)();
    const [a, b, c] = rows as [number[], number[], number[]];
    trsf.SetValues(a[0]!, a[1]!, a[2]!, translation[0], b[0]!, b[1]!, b[2]!, translation[1], c[0]!, c[1]!, c[2]!, translation[2]);
    return trsf;
}

/**
 * Copies solids once per transform, each a new body. With `copyProperties`, as std's default, each copy has its
 * source's properties, and its faces their sources'.
 */
function pattern(model: GeometryModel, op: FeatureId, bodyIds: string[], transforms: { rows: number[][]; translation: Vec3 }[], copyProperties: boolean): void {
    const oc = occ();
    const sources = [...new Set(bodyIds.map((tid) => model.owner(tid)).filter((body) => body?.bodyType === "SOLID") as Body[])];
    if (!sources.length) throw new OperationError("Select solids to pattern");
    for (const transform of transforms) {
        const trsf = trsfOf(transform);
        for (const source of sources) {
            const algorithm = new oc.BRepBuilderAPI_Transform_2(source.shape!, trsf, true);
            const shape = algorithm.Shape();
            model.addBody("SOLID", shape, op, copyProperties ? { properties: new Map(source.properties) } : {});
            if (copyProperties) carryFaceProperties(model, algorithm, [source.shape!], shape);
            algorithm.delete();
        }
        trsf.delete();
    }
}

interface History {
    Modified(shape: TopoDS_Shape): TopTools_ListOfShape;
}

/**
 * For the faces, edges, and vertices of a boolean's result: who made the one each came from (the creator of the input
 * face it is a piece of), or else the boolean, for what it made itself.
 */
function historyCreators(model: GeometryModel, algorithm: History, inputs: readonly TopoDS_Shape[], op: FeatureId): (shape: TopoDS_Shape) => FeatureId {
    const origins = new Map<number, [TopoDS_Shape, FeatureId][]>();
    for (const shape of inputs) {
        for (const kind of SUB_KINDS) {
            for (const piece of subshapes(shape, kind)) {
                const tid = model.idOf(piece);
                const entity = tid === undefined ? undefined : model.entities.get(tid);
                if (entity === undefined) continue;
                for (const modified of itemsOf(algorithm.Modified(piece))) {
                    const hash = modified.HashCode(HASH_BOUND);
                    origins.set(hash, [...(origins.get(hash) ?? []), [modified, entity.createdBy]]);
                }
            }
        }
    }
    return (piece) => origins.get(piece.HashCode(HASH_BOUND))?.find(([shape]) => shape.IsSame(piece))?.[1] ?? op;
}

/**
 * Gives the faces a boolean modified the properties (appearance, name) of the faces they came from, as Onshape keeps a
 * face's appearance through a boolean. Call after the result's bodies are added.
 */
function carryFaceProperties(model: GeometryModel, algorithm: History, inputs: readonly TopoDS_Shape[], result: TopoDS_Shape): void {
    const carried = new Map<number, [TopoDS_Shape, Map<string, Value>][]>();
    for (const shape of inputs) {
        for (const face of subshapes(shape, "FACE")) {
            const tid = model.idOf(face);
            const properties = tid === undefined ? undefined : model.faceProperties.get(tid);
            if (properties === undefined) continue;
            for (const modified of itemsOf(algorithm.Modified(face))) {
                const hash = modified.HashCode(HASH_BOUND);
                carried.set(hash, [...(carried.get(hash) ?? []), [modified, properties]]);
            }
        }
    }
    if (!carried.size) return;
    for (const face of subshapes(result, "FACE")) {
        const tid = model.idOf(face);
        if (tid === undefined || model.faceProperties.has(tid)) continue;
        const properties = carried.get(face.HashCode(HASH_BOUND))?.find(([shape]) => shape.IsSame(face))?.[1];
        if (properties !== undefined) model.faceProperties.set(tid, new Map(properties));
    }
}

/** Replaces `consumed` with the pieces of a boolean's result: the first keeps `keep`'s identity and mate connectors. */
function replace(model: GeometryModel, op: FeatureId, result: TopoDS_Shape, creators: (shape: TopoDS_Shape) => FeatureId, consumed: Body[], keep: Body): void {
    const pieces = solids(result);
    for (const body of consumed) model.removeBody(body.tid);
    const mates = [...model.bodies.values()].filter((body) => body.owner === keep.tid);
    pieces.forEach((piece, i) => {
        model.addBody("SOLID", piece, i === 0 ? keep.createdBy : op, {
            ...(i === 0 ? { tid: keep.tid, properties: new Map(keep.properties) } : {}),
            creators
        });
    });
    for (const mate of mates) model.bodies.set(mate.tid, mate);
}

function booleanOperation(model: GeometryModel, op: FeatureId, operation: string | undefined, tools: string[], targets: string[], keepTools: boolean): void {
    const oc = occ();
    const solidsOf = (tids: string[]) =>
        tids.flatMap((tid) => {
            const body = model.bodies.get(tid);
            return body?.bodyType === "SOLID" && body.shape !== undefined ? [body] : [];
        });
    const toolBodies = solidsOf(tools);
    const targetBodies = solidsOf(targets);
    if (!toolBodies.length) throw new OperationError("Select solid bodies for the boolean's tools");
    if (operation === "UNION") {
        const group = [...toolBodies, ...targetBodies.filter((body) => !toolBodies.includes(body))];
        if (group.length < 2) return;
        const shapes = group.map((body) => body.shape!);
        const algorithm = new oc.BRepAlgoAPI_Fuse_1();
        algorithm.SetArguments(listOf(shapes.slice(0, 1)));
        algorithm.SetTools(listOf(shapes.slice(1)));
        algorithm.Build(progress());
        if (!algorithm.IsDone()) throw new OperationError("The union failed");
        replace(model, op, algorithm.Shape(), historyCreators(model, algorithm, shapes, op), group, group[0]!);
        carryFaceProperties(model, algorithm, shapes, algorithm.Shape());
        algorithm.delete();
    } else if (operation === "SUBTRACTION") {
        if (!targetBodies.length) throw new OperationError("Select solid bodies for the subtraction's targets");
        const toolShapes = toolBodies.map((body) => body.shape!);
        for (const target of targetBodies) {
            const algorithm = new oc.BRepAlgoAPI_Cut_1();
            algorithm.SetArguments(listOf([target.shape!]));
            algorithm.SetTools(listOf(toolShapes));
            algorithm.Build(progress());
            if (!algorithm.IsDone()) throw new OperationError("The subtraction failed");
            replace(model, op, algorithm.Shape(), historyCreators(model, algorithm, [target.shape!, ...toolShapes], op), [target], target);
            carryFaceProperties(model, algorithm, [target.shape!, ...toolShapes], algorithm.Shape());
            algorithm.delete();
        }
        if (!keepTools) for (const tool of toolBodies) if (!targetBodies.includes(tool)) model.removeBody(tool.tid);
    } else if (operation === "INTERSECTION") {
        if (toolBodies.length < 2) throw new OperationError("Select at least two bodies to intersect");
        let shape = toolBodies[0]!.shape!;
        let creators: ((piece: TopoDS_Shape) => FeatureId) | undefined;
        for (const other of toolBodies.slice(1)) {
            const algorithm = new oc.BRepAlgoAPI_Common_3(shape, other.shape!, progress());
            if (!algorithm.IsDone()) throw new OperationError("The intersection failed");
            // Each step's creators, from the faces they came from, run through the steps in turn
            const step = historyCreators(model, algorithm, creators === undefined ? [shape, other.shape!] : [other.shape!], op);
            const previous = creators;
            creators = (piece) => {
                const made = step(piece);
                return made !== op || previous === undefined ? made : previous(piece);
            };
            shape = algorithm.Shape();
        }
        for (const body of toolBodies) model.removeBody(body.tid);
        for (const piece of solids(shape)) model.addBody("SOLID", piece, op, { creators: creators! });
    } else {
        throw new OperationError(`Boolean ${operation} isn't supported`);
    }
}

/** Moves bodies, and the mate connectors they own, keeping their ids, their properties and their entities' creators. */
function transformBodies(model: GeometryModel, tids: string[], transform: { rows: number[][]; translation: Vec3 }): void {
    const oc = occ();
    const { rows, translation } = transform;
    const apply = (p: Vec3): Vec3 => [0, 1, 2].map((i) => rows[i]![0]! * p[0] + rows[i]![1]! * p[1] + rows[i]![2]! * p[2] + translation[i]!) as Vec3;
    const turn = (v: Vec3): Vec3 => unit([0, 1, 2].map((i) => rows[i]![0]! * v[0] + rows[i]![1]! * v[1] + rows[i]![2]! * v[2]) as Vec3);
    const trsf = trsfOf(transform);
    for (const tid of tids) {
        const body = model.owner(tid);
        if (body === undefined || body.tid !== tid) continue;
        if (body.coordSystem !== undefined) {
            const [origin, x, z] = body.coordSystem;
            model.bodies.set(tid, { ...body, coordSystem: [apply(origin), turn(x), turn(z)] });
            continue;
        }
        if (body.shape === undefined) continue;
        const algorithm = new oc.BRepBuilderAPI_Transform_2(body.shape, trsf, true);
        const creators = historyCreators(model, algorithm, [body.shape], body.createdBy);
        const mates = [...model.bodies.values()].filter((mate) => mate.owner === tid);
        model.addBody(body.bodyType, algorithm.Shape(), body.createdBy, {
            tid,
            properties: new Map(body.properties),
            construction: body.construction,
            creators
        });
        carryFaceProperties(model, algorithm, [body.shape], algorithm.Shape());
        algorithm.delete();
        for (const mate of mates) {
            const [origin, x, z] = mate.coordSystem!;
            model.bodies.set(mate.tid, { ...mate, coordSystem: [apply(origin), turn(x), turn(z)] });
        }
    }
    trsf.delete();
}

function constructionPlane(model: GeometryModel, op: FeatureId, origin: Vec3, normal: Vec3, x: Vec3, size = 0.15): void {
    const oc = occ();
    const gpPlane = new oc.gp_Pln_2(new oc.gp_Ax3_3(pnt(origin), dir(normal), dir(x)));
    const face = new oc.BRepBuilderAPI_MakeFace_9(gpPlane, -size / 2, size / 2, -size / 2, size / 2).Face();
    model.addBody("SHEET", face, op, { construction: true });
}

// Built-ins

function definitionOf(args: Value[], index = 2): FSMap {
    const value = untag(args[index]);
    return value instanceof FSMap ? value : new FSMap();
}

function ids(model: GeometryModel, query: Value | undefined): string[] {
    return query === undefined ? [] : evaluateQuery(model, query);
}

/** A built-in which runs an operation: what goes wrong is remembered on the model, and thrown as a regen error. */
function operation(fn: (interp: Interpreter, model: GeometryModel, args: Value[]) => Value): Builtin {
    return (interp, args, at) => {
        const model = modelOf(args[0]);
        try {
            return fn(interp, model, args);
        } catch (caught) {
            if (caught instanceof FSError) throw caught;
            const message = caught instanceof Error ? caught.message || caught.name : `OpenCascade failed (${String(caught)})`;
            model.errors.push(message);
            throw new FSError(FSMap.of([["message", "REGEN_ERROR"], ["customMessage", message]]), at ? [`${at[0]}:${at[1]}`] : []);
        }
    };
}

function single(model: GeometryModel, query: Value | undefined, what: string): string {
    const found = ids(model, query);
    if (!found.length) throw new OperationError(`Select a ${what}`);
    return found[0]!;
}

function propertyKey(definition: FSMap): string {
    const type = enumName(definition.getStr("propertyType"));
    return type === "CUSTOM" ? `CUSTOM:${String(untag(definition.getStr("customPropertyId")))}` : type!;
}

function matches(value: Value, pattern: Value | undefined): boolean {
    if (pattern === undefined) return true;
    const patternTag = tagOf(pattern);
    if (patternTag !== undefined && patternTag !== tagOf(value)) return false;
    const plainPattern = untag(pattern);
    const plainValue = untag(value);
    if (plainPattern instanceof FSMap) {
        if (!(plainValue instanceof FSMap)) return false;
        return plainPattern.sortedItems().every(([k, v]) => equal(plainValue.get(k), v));
    }
    return true;
}

function surfaceDefinition(interp: Interpreter, model: GeometryModel, args: Value[]): Value {
    const oc = occ();
    const maker = makerOf(interp);
    const tid = single(model, definitionOf(args, 1).getStr("face"), "face");
    const entity = model.entities.get(tid);
    if (entity?.kind !== "FACE") throw new OperationError("Select a face");
    const face = oc.TopoDS.Face_1(entity.shape);
    const surface = new oc.BRepAdaptor_Surface_2(face, true);
    const kind = geometryType(model, tid);
    const frame = (position: { Location(): unknown; XDirection(): unknown; Direction(): unknown }): [Vec3, Vec3, Vec3] => [
        xyz(position.Location() as never),
        xyz(position.XDirection() as never),
        xyz(position.Direction() as never)
    ];
    try {
        if (kind === "PLANE") {
            let [origin, x, normal] = frame(surface.Plane().Position());
            if (face.Orientation_1() === oc.TopAbs_Orientation.TopAbs_REVERSED) normal = scale(normal, -1);
            return maker.plane(origin, normal, x);
        }
        if (kind === "CYLINDER") {
            const cylinder = surface.Cylinder();
            return maker.call("surfaceGeometry.fs", "cylinder", maker.coordSystem(...frame(cylinder.Position())), maker.length(cylinder.Radius()));
        }
        if (kind === "CONE") {
            const cone = surface.Cone();
            const [, x, z] = frame(cone.Position());
            // std's cone has its apex at the origin
            return maker.call("surfaceGeometry.fs", "cone", maker.coordSystem(xyz(cone.Apex()), x, z), maker.angle(Math.abs(cone.SemiAngle())));
        }
        if (kind === "SPHERE") {
            const sphere = surface.Sphere();
            return maker.call("surfaceGeometry.fs", "sphere", maker.coordSystem(...frame(sphere.Position())), maker.length(sphere.Radius()));
        }
        if (kind === "TORUS") {
            const torus = surface.Torus();
            return maker.call(
                "surfaceGeometry.fs",
                "torus",
                maker.coordSystem(...frame(torus.Position())),
                maker.length(torus.MinorRadius()),
                maker.length(torus.MajorRadius())
            );
        }
        throw new OperationError(`Evaluating a ${kind} surface isn't supported`);
    } finally {
        surface.delete();
    }
}

const noop: Builtin = () => undefined;

/** The evaluator's built-ins with these, which model geometry, added. */
export function geometryBuiltins(base: ReadonlyMap<string, Builtin>): ReadonlyMap<string, Builtin> {
    const builtins = new Map(base);
    const recordSketch = base.get("skSolve");
    const set = (name: string, fn: Builtin) => builtins.set(name, fn);

    set("startFeature", (_, args) => {
        modelOf(args[0]).snapshot(idParts(args[1]));
        return new FSMap();
    });
    set("endFeature", (_, args) => {
        modelOf(args[0]).end(idParts(args[1]));
        return undefined;
    });
    set("abortFeature", (_, args) => {
        modelOf(args[0]).abort(idParts(args[1]));
        return undefined;
    });
    set("functionGetFeatureStatus", (_, args) => {
        return modelOf(args[0]).statuses.get(keyOfId(idParts(args[1]))) ?? FSMap.of([["statusType", "OK"], ["statusEnum", "NO_ERROR"]]);
    });
    set("functionReportFeatureStatus", (_, args) => {
        const status = untag(args[2]);
        if (status instanceof FSMap) modelOf(args[0]).statuses.set(keyOfId(idParts(args[1])), status);
        return undefined;
    });
    for (const name of [
        "setFeatureComputedParameter",
        "setErrorEntities",
        "setHighlightedEntities",
        "setDimensionedEntities",
        "recordQuery",
        "setFeatureHiddenParameters",
        "skipOrderDisambiguation"
    ]) {
        set(name, noop);
    }

    set("skSolve", (interp, args, at) => {
        recordSketch?.(interp, args, at);
        const sketch = untag(args[0]);
        if (!(sketch instanceof Sketch)) throw new FSError("Expected a sketch", at ? [`${at[0]}:${at[1]}`] : []);
        return operation((_, model) => {
            solveSketch(model, idParts(sketch.id), sketch);
            return undefined;
        })(interp, [sketch.context], at);
    });

    set(
        "opExtrude",
        operation((_, model, args) => {
            const d = definitionOf(args);
            const depth = (bound: string, value: Value | undefined): number => {
                if (bound === "BLIND") return number(value);
                if (bound === "THROUGH_ALL") return THROUGH_ALL;
                throw new OperationError(`An extrude's ${bound} bound isn't supported`);
            };
            const end = depth(enumName(d.getStr("endBound")) ?? "BLIND", d.getStr("endDepth"));
            const startBound = enumName(d.getStr("startBound"));
            const start = startBound === undefined ? 0 : depth(startBound, d.getStr("startDepth"));
            extrude(model, idParts(args[1]), ids(model, d.getStr("entities")), vec3(d.getStr("direction")), end, start);
            return undefined;
        })
    );
    set(
        "opRevolve",
        operation((_, model, args) => {
            const d = definitionOf(args);
            const forward = optionalNumber(d.getStr("angleForward"), 0);
            const back = optionalNumber(d.getStr("angleBack"), 0);
            revolve(model, idParts(args[1]), ids(model, d.getStr("entities")), line(d.getStr("axis")), forward, back);
            return undefined;
        })
    );
    set(
        "opLoft",
        operation((_, model, args) => {
            const d = definitionOf(args);
            if (enumName(d.getStr("bodyType")) === "SHEET") throw new OperationError("A sheet loft isn't supported");
            const profiles = d.getStr("profileSubqueries");
            if (!(profiles instanceof FSArray)) throw new OperationError("A loft's profiles are an array of queries");
            loft(model, idParts(args[1]), profiles.items.map((query) => ids(model, query)));
            return undefined;
        })
    );
    set(
        "opPattern",
        operation((_, model, args) => {
            const d = definitionOf(args);
            const transforms = untag(d.getStr("transforms"));
            if (!(transforms instanceof FSArray)) throw new OperationError("A pattern's transforms are an array");
            pattern(model, idParts(args[1]), ids(model, d.getStr("entities")), transforms.items.map(transformOf), d.getStr("copyPropertiesAndAttributes") !== false);
            return undefined;
        })
    );
    set(
        "opBoolean",
        operation((_, model, args) => {
            const d = definitionOf(args);
            booleanOperation(
                model,
                idParts(args[1]),
                enumName(d.getStr("operationType")),
                ids(model, d.getStr("tools")),
                ids(model, d.getStr("targets")),
                boolean(d.getStr("keepTools"))
            );
            return undefined;
        })
    );
    set(
        "opMateConnector",
        operation((_, model, args) => {
            const d = definitionOf(args);
            const owners = ids(model, d.getStr("owner"));
            const owner = owners.length ? model.owner(owners[0]!)?.tid : undefined;
            const system = coordSystem(d.getStr("coordSystem"));
            const vertex = new (occ().BRepBuilderAPI_MakeVertex)(pnt(system[0])).Vertex();
            const body = model.addBody("MATE_CONNECTOR", undefined, idParts(args[1]), {
                coordSystem: system,
                ...(owner === undefined ? {} : { owner })
            });
            model.bodies.set(body.tid, { ...body, shape: vertex });
            return undefined;
        })
    );
    set(
        "opDeleteBodies",
        operation((_, model, args) => {
            for (const tid of ids(model, definitionOf(args).getStr("entities"))) if (model.owner(tid)?.tid === tid) model.removeBody(tid);
            return undefined;
        })
    );
    set(
        "opTransform",
        operation((_, model, args) => {
            const d = definitionOf(args);
            transformBodies(model, ids(model, d.getStr("bodies")), transformOf(d.getStr("transform")));
            return undefined;
        })
    );
    set(
        "opPoint",
        operation((_, model, args) => {
            const point = vec3(definitionOf(args).getStr("point"));
            model.addBody("POINT", new (occ().BRepBuilderAPI_MakeVertex)(pnt(point)).Vertex(), idParts(args[1]), { construction: true });
            return undefined;
        })
    );
    set(
        "opPlane",
        operation((_, model, args) => {
            constructionPlane(model, idParts(args[1]), ...plane(definitionOf(args).getStr("plane")));
            return undefined;
        })
    );

    set(
        "evaluateQuery",
        operation((interp, model, args) => {
            const maker = makerOf(interp);
            return new FSArray(evaluateQuery(model, definitionOf(args, 1).getStr("query")).map((tid) => maker.transient(tid)));
        })
    );
    set(
        "isQueryEmpty",
        operation((_, model, args) => evaluateQuery(model, definitionOf(args, 1).getStr("query")).length === 0)
    );
    set(
        "evaluateQueryCount",
        operation((_, model, args) => evaluateQuery(model, definitionOf(args, 1).getStr("query")).length)
    );
    set("evSurfaceDefinition", operation(surfaceDefinition));
    set(
        "evVolume",
        operation((interp, model, args) => {
            const shapes = ids(model, definitionOf(args, 1).getStr("bodies")).flatMap((tid) => {
                const shape = model.bodies.get(tid)?.shape;
                return shape === undefined ? [] : [shape];
            });
            return makerOf(interp).volume(shapes.reduce((sum, shape) => sum + volumeProperties(shape).volume, 0));
        })
    );
    set(
        "evBox",
        operation((interp, model, args) => {
            const definition = definitionOf(args, 1);
            const shapes = ids(model, definition.getStr("topology")).flatMap((tid) => model.bodies.get(tid)?.shape ?? model.entities.get(tid)?.shape ?? []);
            if (!shapes.length) throw new OperationError("Select entities to bound");
            const cSys = definition.getStr("cSys");
            const placed =
                cSys === undefined
                    ? shapes
                    : shapes.map((shape) =>
                          transformed(shape, (trsf) => {
                              const [origin, x, z] = coordSystem(cSys);
                              trsf.SetTransformation_2(new (occ().gp_Ax3_3)(pnt(origin), dir(z), dir(x)));
                          })
                      );
            const [min, max] = shapeBounds(placed);
            const maker = makerOf(interp);
            return FSMap.of([
                ["minCorner", maker.point(min)],
                ["maxCorner", maker.point(max)]
            ]);
        })
    );
    set(
        "evLength",
        operation((interp, model, args) => {
            const oc = occ();
            let total = 0;
            for (const tid of ids(model, definitionOf(args, 1).getStr("edges"))) {
                const entity = model.entities.get(tid);
                if (entity?.kind !== "EDGE") continue;
                const props = new oc.GProp_GProps_1();
                oc.BRepGProp.LinearProperties(entity.shape, props, false, false);
                total += props.Mass();
                props.delete();
            }
            return makerOf(interp).length(total);
        })
    );

    set(
        "setProperty",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const key = propertyKey(d);
            const value = d.getStr("value");
            for (const tid of ids(model, d.getStr("entities"))) {
                const body = model.bodies.get(tid);
                if (body !== undefined) {
                    model.bodies.set(tid, { ...body, properties: new Map([...body.properties, [key, value]]) });
                } else {
                    model.faceProperties.set(tid, new Map([...(model.faceProperties.get(tid) ?? []), [key, value]]));
                }
            }
            return undefined;
        })
    );
    set(
        "getProperty",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const key = propertyKey(d);
            const tid = single(model, d.getStr("entity"), "body");
            return (model.bodies.get(tid)?.properties ?? model.faceProperties.get(tid))?.get(key);
        })
    );
    set(
        "setAttribute",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const raw = untag(d.getStr("name"));
            const name = raw === undefined ? undefined : String(raw);
            const attribute = d.getStr("attribute");
            for (const tid of ids(model, d.getStr("entities"))) {
                model.attributes = model.attributes.filter((each) => !(each.entity === tid && name !== undefined && each.name === name));
                if (attribute !== undefined) model.attributes.push({ entity: tid, name, value: attribute });
            }
            return undefined;
        })
    );
    set(
        "getAttributes",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const tids = new Set(ids(model, d.getStr("entities")));
            const raw = untag(d.getStr("name"));
            const name = raw === undefined ? undefined : String(raw);
            const pattern = d.getStr("attributePattern");
            const seen = new Set<string>();
            const found: Value[] = [];
            for (const each of model.attributes) {
                if (!tids.has(each.entity) || (name !== undefined && each.name !== name) || !matches(each.value, pattern)) continue;
                const key = keyOf(each.value);
                if (seen.has(key)) continue;
                seen.add(key);
                found.push(each.value);
            }
            return new FSArray(found);
        })
    );
    set(
        "getAttribute",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const found = ids(model, d.getStr("entity"));
            const name = String(untag(d.getStr("name")));
            if (!found.length) return undefined;
            return model.attributes.find((each) => each.entity === found[0] && each.name === name)?.value;
        })
    );
    return builtins;
}
