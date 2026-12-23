/**
 * Geometry for the evaluator: FeatureScript's operations, queries, evaluations, properties and attributes, modeled on
 * brepkit (`solids.ts`), so FeatureScript-backed parts build, measure and draw without Onshape.
 * `new Evaluator(files, root, { geometry: true })` adds these built-ins to its own; brepkit is loaded first, by
 * `loadGeometryKernel` in Node (`geometry-node.ts`) or `setGeometryKernel` elsewhere, so this module runs anywhere.
 *
 * Only what part sets use is modeled: sketches and their regions (with inner loops), extrude, revolve, union,
 * subtraction and intersection, mate connectors, construction planes and points, deletion, and the queries they find
 * things by. Anything else is still an error naming the built-in. See docs/featurescripts/rendering.md.
 *
 * A body's faces, edges and vertices are named by transient ids, as `qTransient` names them, and know the operation
 * that made them: new geometry is created by the operation's id, a boolean's result keeps the identity of the body it
 * changed (a union's first tool, a subtraction's targets), and so do the faces, edges and vertices it leaves or trims.
 * Of a face it splits, the first piece keeps the face's id, and the rest its creator.
 */

import type { At } from "./ast.ts";
import { FSError } from "./errors.ts";
import { symbolValue, type Interpreter } from "./interpreter.ts";
import { RecordedSketch } from "./sketch.ts";
import { sketchRegions, toPiece } from "./regions.ts";
import { Solids, type BooleanKind, type EntityKind, type Frame, type Shape } from "./solids.ts";
import { add, cross, dot, norm, perpendicular, rotated, scale, sub, unit, type Vec3 } from "./vectors.ts";
import { Sketch } from "./builtins.ts";
import { Context, EnumValue, FSArray, FSMap, equal, keyOf, tagOf, untag, type Value } from "./values.ts";
import { join } from "../util/path.ts";

export { hasGeometryKernel, setGeometryKernel } from "./solids.ts";

export type FeatureId = readonly string[];
export type BodyType = "SOLID" | "SHEET" | "WIRE" | "POINT" | "MATE_CONNECTOR";
type Builtin = (interp: Interpreter, args: Value[], at: At) => Value;

const ENTITY_TYPES: readonly ("BODY" | EntityKind)[] = ["BODY", "FACE", "EDGE", "VERTEX"];
const SUB_KINDS: readonly EntityKind[] = ["FACE", "EDGE", "VERTEX"];
/** How far "through all" reaches */
export const THROUGH_ALL = 10;
/** How near a point must be to an entity to be on it (Onshape's zero length tolerance) */
const POINT_TOLERANCE = 1e-8;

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

/** A face, edge, or vertex: its handle in the model's `solids`, the body it's in, who made it, and its role in that ("start", "end", "region"). */
export interface Entity {
    tid: string;
    kind: EntityKind;
    handle: number;
    body: string;
    createdBy: FeatureId;
    role?: string;
}

export interface Body {
    tid: string;
    bodyType: BodyType;
    shape?: Shape;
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

/** Where a face, edge or vertex of a new body comes from: the id it keeps, if any, who made it, and its role. */
interface Lineage {
    tid?: string;
    createdBy?: FeatureId;
    role?: string;
}

type BodyFields = Partial<Pick<Body, "sketch" | "construction" | "properties" | "coordSystem" | "owner">> & {
    tid?: string;
    lineage?: (kind: EntityKind, handle: number) => Lineage | undefined;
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
    readonly solids = new Solids();
    entities = new Map<string, Entity>();
    readonly statuses = new Map<string, FSMap>();
    attributes: { entity: string; name: string | undefined; value: Value }[] = [];
    faceProperties = new Map<string, Map<string, Value>>();
    readonly sketches = new Map<string, SketchRegions>();
    readonly errors: string[] = [];
    private nextId = 1;
    private snapshots = new Map<
        string,
        { bodies: Map<string, Body>; entities: Map<string, Entity>; faceProperties: Map<string, Map<string, Value>>; attributes: number }
    >();

    newId(prefix: string): string {
        return `${prefix}${this.nextId++}`;
    }

    /**
     * Adds a body (or replaces the one with `tid`), naming its faces, edges, and vertices: by `lineage`'s answer for
     * each, or else as new, created by `createdBy`.
     */
    addBody(bodyType: BodyType, shape: Shape | undefined, createdBy: FeatureId, fields: BodyFields = {}): Body {
        const { tid: given, lineage, ...rest } = fields;
        const tid = given ?? this.newId("B");
        const named = (kind: EntityKind, handles: readonly number[] = []): string[] =>
            handles.map((handle) => {
                const from = lineage?.(kind, handle);
                const kept = from?.tid === undefined ? undefined : this.entities.get(from.tid);
                const id = from?.tid ?? this.newId(kind[0]!);
                const role = from?.role ?? kept?.role;
                this.entities.set(id, {
                    tid: id,
                    kind,
                    handle,
                    body: tid,
                    createdBy: from?.createdBy ?? kept?.createdBy ?? [...createdBy],
                    ...(role === undefined ? {} : { role })
                });
                return id;
            });
        const [faces, edges, vertices] = [named("FACE", shape?.faces), named("EDGE", shape?.edges), named("VERTEX", shape?.vertices)];
        const body: Body = {
            tid,
            bodyType,
            shape,
            createdBy: [...createdBy],
            construction: false,
            properties: new Map(),
            ...rest,
            faces,
            edges,
            vertices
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
            entities: new Map(this.entities),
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
        this.entities = new Map(saved.entities);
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
        const owners = unique(subquery(model, query, "part").flatMap((tid) => model.owner(tid)?.tid ?? []));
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
        const point = vec3(query.getStr("point"));
        return subquery(model, query).filter((tid) => {
            const entity = model.entities.get(tid);
            if (entity !== undefined) return model.solids.distance(entity.kind, entity.handle, point) < POINT_TOLERANCE;
            const { shape, coordSystem: system } = model.bodies.get(tid)!;
            if (shape === undefined) return system !== undefined && norm(sub(system[0], point)) < POINT_TOLERANCE;
            if (shape.solid !== undefined) return model.solids.holds(shape.solid, point, POINT_TOLERANCE);
            const near = (kind: EntityKind, handles: readonly number[]) =>
                handles.some((handle) => model.solids.distance(kind, handle, point) < POINT_TOLERANCE);
            return near("FACE", shape.faces) || near("EDGE", shape.edges) || near("VERTEX", shape.vertices);
        });
    }
};

const SURFACE_TYPES = { plane: "PLANE", cylinder: "CYLINDER", cone: "CONE", sphere: "SPHERE", torus: "TORUS", other: "OTHER_SURFACE" } as const;

/** A face's or edge's `GeometryType`. */
export function geometryType(model: GeometryModel, tid: string): string | undefined {
    const entity = model.entities.get(tid);
    if (entity?.kind === "FACE") return SURFACE_TYPES[model.solids.surface(entity.handle).type];
    return entity?.kind === "EDGE" ? model.solids.edgeType(entity.handle) : undefined;
}

// Sketches

/**
 * A solved sketch as geometry, as Onshape makes it: a wire body of its curves on its plane, and a sheet body of the
 * regions they bound. Sketches aren't solved: each entity is built as it's given (see `sketch.ts`), so only sketches
 * whose entities are fully given come out right.
 */
function solveSketch(model: GeometryModel, sketchId: FeatureId, sketch: Sketch): void {
    const [origin, normal, x] = plane(sketch.plane);
    const frame: Frame = { origin, x, y: cross(normal, x), normal };
    const recorded = new RecordedSketch(sketch);
    const edges = recorded.curves.map((curve) => model.solids.edge(toPiece(curve), frame));
    const points = recorded.points.map((p) => add(origin, add(scale(x, p[0]), scale(frame.y, p[1]))));
    if (edges.length || points.length) model.addBody("WIRE", model.solids.loose([], edges, points), sketchId, { sketch: sketchId });
    const regions = sketchRegions(recorded.curves.filter((curve) => !curve.construction));
    let ids: readonly string[] = [];
    if (regions.length) {
        const faces = regions.map((region) => model.solids.regionFace(region, frame));
        ids = model.addBody("SHEET", model.solids.loose(faces, []), sketchId, { sketch: sketchId, lineage: () => ({ role: "region" }) }).faces;
    }
    model.sketches.set(keyOfId(sketchId), { regions: [...ids], inner: ids.filter((_, i) => !regions[i]!.nested), plane: [origin, normal, x] });
}

// Operations

function faces(model: GeometryModel, tids: readonly string[]): number[] {
    const found = tids.flatMap((tid) => {
        const entity = model.entities.get(tid);
        return entity?.kind === "FACE" ? [entity.handle] : [];
    });
    if (!found.length) throw new OperationError("Select faces to extrude or revolve");
    return found;
}

/** The planes of the faces an extrude or revolve starts at, and of those it ends at. */
interface Caps {
    start: [Vec3, Vec3][];
    end: [Vec3, Vec3][];
}

/** Adds what an extrude or revolve made, a body per solid, with their caps marked. */
function newSolids(model: GeometryModel, op: FeatureId, made: readonly number[], caps: Caps): void {
    const role = (face: number) => (["start", "end"] as const).find((each) => caps[each].some((cap) => model.solids.isOnPlane(face, ...cap)));
    for (const solid of made) {
        const around = model.solids.edgeFaces(solid);
        const lineage = (kind: EntityKind, handle: number) => {
            if (kind === "FACE") return { role: role(handle) };
            if (kind === "EDGE") return { role: (around.get(handle) ?? []).map(role).find((each) => each !== undefined) };
            return undefined;
        };
        model.addBody("SOLID", model.solids.shapeOf(solid), op, { lineage });
    }
}

/** The planes sketch regions or faces are on, moved by `move`. */
function planesOf(model: GeometryModel, handles: readonly number[], move: (p: Vec3) => Vec3): [Vec3, Vec3][] {
    return handles.map((handle) => {
        const surface = model.solids.surface(handle);
        if (surface.type !== "plane") throw new OperationError("Only planar faces can be extruded or revolved");
        const origin = move(surface.origin);
        return [origin, sub(move(add(surface.origin, surface.normal)), origin)];
    });
}

/** Extrudes faces `endDepth` along `direction`, and `startDepth` back from them. */
function extrude(model: GeometryModel, op: FeatureId, faceIds: string[], direction: Vec3, endDepth: number, startDepth: number): void {
    direction = unit(direction);
    if (Math.abs(endDepth + startDepth) < 1e-12) throw new OperationError("An extrude's depth is zero");
    const from = faces(model, faceIds);
    const along = (depth: number) => planesOf(model, from, (p) => add(p, scale(direction, depth)));
    newSolids(model, op, model.solids.extrude(from, direction, startDepth, endDepth), { start: along(-startDepth), end: along(endDepth) });
}

function revolve(model: GeometryModel, op: FeatureId, faceIds: string[], axis: [Vec3, Vec3], forward: number, back: number): void {
    if (forward + back <= 0) throw new OperationError("A revolve's angle is zero");
    const from = faces(model, faceIds);
    const full = forward + back >= 2 * Math.PI - 1e-12;
    const turned = (angle: number) => (full ? [] : planesOf(model, from, (p) => rotated(p, axis, angle)));
    newSolids(model, op, model.solids.revolve(from, axis, back, forward), { start: turned(-back), end: turned(forward) });
}

/**
 * For the faces, edges, and vertices of a boolean's result: which input's each is (a piece of). A face's is one of
 * the inputs' on its surface; an edge's, from the two faces it's between; a vertex's, from where it is.
 */
class History {
    private readonly faceIds: Map<number, string>;
    private readonly edges = new Map<string, Entity[]>();
    private readonly vertices = new Map<string, string>();
    private readonly claimed = new Set<string>();

    constructor(
        private readonly model: GeometryModel,
        inputs: readonly Body[],
        /** The inputs the result replaces, whose entities it keeps */
        private readonly replaced: ReadonlySet<string>
    ) {
        const entities = (tids: readonly string[]) => tids.map((tid) => model.entities.get(tid)!);
        this.faceIds = new Map(inputs.flatMap((body) => entities(body.faces).map((face): [number, string] => [face.handle, face.tid])));
        for (const body of inputs) {
            const around = model.solids.edgeFaces(body.shape!.solid!);
            for (const edge of entities(body.edges)) {
                const key = this.between(around.get(edge.handle) ?? []);
                if (key !== undefined) this.edges.set(key, [...(this.edges.get(key) ?? []), edge]);
            }
            for (const vertex of entities(body.vertices)) {
                const key = placeKey(model.solids.vertex(vertex.handle));
                if (!this.vertices.has(key)) this.vertices.set(key, vertex.tid);
            }
        }
    }

    /** Runs one step of the boolean, whose result's faces then stand for the inputs' they came from. */
    step(kind: BooleanKind, a: number, b: number): number {
        const { solid, origins } = this.model.solids.boolean(kind, a, b);
        return this.stand(solid, origins);
    }

    /** Has what `solid` was made into stand for it. */
    follow(solid: number, made: number): number {
        return this.stand(made, this.model.solids.origins(made, [solid]));
    }

    private stand(solid: number, origins: ReadonlyMap<number, number>): number {
        for (const [face, from] of origins) {
            const tid = this.faceIds.get(from);
            if (tid !== undefined) this.faceIds.set(face, tid);
        }
        return solid;
    }

    private between(faces: readonly number[]): string | undefined {
        const tids = faces.map((face) => this.faceIds.get(face));
        return tids.length === 0 || tids.includes(undefined) ? undefined : tids.sort().join();
    }

    lineage(solid: number): (kind: EntityKind, handle: number) => Lineage | undefined {
        const around = this.model.solids.edgeFaces(solid);
        return (kind, handle) => {
            const tid = this.origin(kind, handle, around);
            const from = tid === undefined ? undefined : this.model.entities.get(tid);
            if (from === undefined) return undefined;
            const keeps = this.replaced.has(from.body) && !this.claimed.has(from.tid);
            this.claimed.add(from.tid);
            return { createdBy: from.createdBy, ...(keeps ? { tid: from.tid } : {}) };
        };
    }

    private origin(kind: EntityKind, handle: number, around: ReadonlyMap<number, number[]>): string | undefined {
        if (kind === "FACE") return this.faceIds.get(handle);
        if (kind === "VERTEX") return this.vertices.get(placeKey(this.model.solids.vertex(handle)));
        const key = this.between(around.get(handle) ?? []);
        const middle = this.model.solids.middle(handle);
        return this.edges.get(key ?? "")?.find((edge) => this.model.solids.distance("EDGE", edge.handle, middle) < POINT_TOLERANCE)?.tid;
    }
}

function placeKey(p: Vec3): string {
    return p.map((c) => Math.round(c / POINT_TOLERANCE)).join();
}

function booleanOperation(model: GeometryModel, op: FeatureId, operation: string | undefined, tools: string[], targets: string[], keepTools: boolean): void {
    const solidsOf = (tids: string[]) =>
        tids.flatMap((tid) => {
            const body = model.bodies.get(tid);
            return body?.bodyType === "SOLID" && body.shape?.solid !== undefined ? [body] : [];
        });
    const toolBodies = solidsOf(tools);
    const targetBodies = solidsOf(targets);
    if (!toolBodies.length) throw new OperationError("Select solid bodies for the boolean's tools");
    if (operation === "UNION") {
        const group = [...toolBodies, ...targetBodies.filter((body) => !toolBodies.includes(body))];
        if (group.length >= 2) combine(model, op, operation, group, new Set(group.map((body) => body.tid)), group[0]);
    } else if (operation === "SUBTRACTION") {
        if (!targetBodies.length) throw new OperationError("Select solid bodies for the subtraction's targets");
        const consumed = keepTools ? [] : toolBodies.filter((tool) => !targetBodies.includes(tool)).map((tool) => tool.tid);
        for (const target of targetBodies) combine(model, op, operation, [target, ...toolBodies], new Set([target.tid, ...consumed]), target);
        for (const tid of consumed) model.removeBody(tid);
    } else if (operation === "INTERSECTION") {
        if (toolBodies.length < 2) throw new OperationError("Select at least two bodies to intersect");
        combine(model, op, operation, toolBodies, new Set(toolBodies.map((body) => body.tid)), undefined);
    } else {
        throw new OperationError(`Boolean ${operation} isn't supported`);
    }
}

/**
 * Combines bodies, each with what the ones before it made, replacing `replaced` with the result's pieces. The first
 * piece keeps `keep`'s identity and mate connectors.
 */
function combine(model: GeometryModel, op: FeatureId, kind: BooleanKind, group: readonly Body[], replaced: ReadonlySet<string>, keep: Body | undefined): void {
    const history = new History(model, group, replaced);
    const solid = group.slice(1).reduce((made, body) => history.step(kind, made, body.shape!.solid!), group[0]!.shape!.solid!);
    const pieces = model.solids.pieces(solid).map((piece) => ({ shape: model.solids.shapeOf(piece), lineage: history.lineage(piece) }));
    const mates = [...model.bodies.values()].filter((body) => keep !== undefined && body.owner === keep.tid);
    // A subtraction's tools are the caller's to remove, once every target is cut
    for (const body of group) if (kind !== "SUBTRACTION" || body === keep) model.removeBody(body.tid);
    pieces.forEach(({ shape, lineage }, i) => {
        const kept = i === 0 && keep !== undefined ? { tid: keep.tid, properties: new Map(keep.properties) } : {};
        model.addBody("SOLID", shape, i === 0 && keep !== undefined ? keep.createdBy : op, { ...kept, lineage });
    });
    for (const mate of mates) model.bodies.set(mate.tid, mate);
}

/** Lofts a solid through faces, one per profile, in order. */
function loft(model: GeometryModel, op: FeatureId, profiles: readonly string[][]): void {
    if (profiles.length < 2) throw new OperationError("A loft needs two profiles");
    const sections = profiles.map((tids) => {
        const [face, ...rest] = faces(model, tids);
        if (rest.length) throw new OperationError("A loft's profile is one face");
        return face!;
    });
    const cap = (face: number) => planesOf(model, [face], (p) => p);
    newSolids(model, op, [model.solids.loft(sections)], { start: cap(sections[0]!), end: cap(sections.at(-1)!) });
}

/** A turn's rows, then the offset after it. */
type Motion = [linear: [Vec3, Vec3, Vec3], offset: Vec3];

/** A `Transform`, which only turns and moves. */
function motionOf(value: Value | undefined): Motion {
    const linear = untag(field(value, "linear"));
    if (!(linear instanceof FSArray) || linear.items.length !== 3) throw new OperationError("expected a transform");
    const rows = linear.items.map(vec3) as [Vec3, Vec3, Vec3];
    const [x, y, z] = rows;
    if (Math.abs(dot(cross(x, y), z) - 1) > POINT_TOLERANCE || rows.some((row) => Math.abs(norm(row) - 1) > POINT_TOLERANCE)) {
        throw new OperationError("A transform which scales or mirrors isn't supported");
    }
    return [rows, vec3(field(value, "translation"))];
}

/** Copies solids once per transform, each a new body with its source's properties, and its faces theirs, if `properties`. */
function pattern(model: GeometryModel, op: FeatureId, tids: readonly string[], transforms: readonly Motion[], properties: boolean): void {
    const sources = [...new Set(tids.map((tid) => model.owner(tid)).filter((body) => body?.shape?.solid !== undefined) as Body[])];
    if (!sources.length) throw new OperationError("Select solids to pattern");
    for (const [linear, offset] of transforms) {
        for (const source of sources) {
            const shape = model.solids.shapeOf(model.solids.transformed(source.shape!.solid!, linear, offset));
            const copy = model.addBody("SOLID", shape, op, properties ? { properties: new Map(source.properties) } : {});
            if (!properties) continue;
            source.faces.forEach((face, i) => {
                const own = model.faceProperties.get(face);
                if (own !== undefined) model.faceProperties.set(copy.faces[i]!, new Map(own));
            });
        }
    }
}

/** Turns and moves bodies, with the mate connectors they own. Every face, edge and vertex keeps its identity. */
function transform(model: GeometryModel, bodies: readonly string[], linear: [Vec3, Vec3, Vec3], offset: Vec3): void {
    const turned = (p: Vec3): Vec3 => linear.map((row) => dot(row, p)) as Vec3;
    const moved = new Set(bodies);
    for (const body of [...model.bodies.values()]) {
        if (!moved.has(body.tid) && !(body.owner !== undefined && moved.has(body.owner))) continue;
        if (body.coordSystem !== undefined) {
            const [origin, x, z] = body.coordSystem;
            model.bodies.set(body.tid, { ...body, coordSystem: [add(turned(origin), offset), turned(x), turned(z)] });
            continue;
        }
        if (body.bodyType !== "SOLID" || body.shape?.solid === undefined) throw new OperationError("Only solid bodies can be transformed");
        reshape(model, body, model.solids.transformed(body.shape.solid, linear, offset));
    }
}

/** What a body keeps when an operation changes its shape. */
function identity({ tid, properties }: Body): BodyFields {
    return { tid, properties };
}

/** Gives a body a solid with the same faces, edges and vertices, in the same order, each keeping its identity. */
function reshape(model: GeometryModel, body: Body, solid: number): void {
    const shape = model.solids.shapeOf(solid);
    const kept = { FACE: [shape.faces, body.faces], EDGE: [shape.edges, body.edges], VERTEX: [shape.vertices, body.vertices] } as const;
    if (Object.values(kept).some(([made, before]) => made.length !== before.length)) {
        throw new OperationError("The body's faces and edges changed, which isn't supported");
    }
    const lineage = (kind: EntityKind, handle: number): Lineage => ({ tid: kept[kind][1][kept[kind][0].indexOf(handle)]! });
    model.addBody("SOLID", shape, body.createdBy, { ...identity(body), lineage });
}

/** The handles of `tids`, all of `kind`, by the solid body they're in. */
function handlesByBody(model: GeometryModel, tids: readonly string[], kind: EntityKind, message: string): Map<Body, number[]> {
    const found = new Map<Body, number[]>();
    for (const tid of tids) {
        const entity = model.entities.get(tid);
        const body = model.owner(tid);
        if (entity?.kind !== kind || body?.bodyType !== "SOLID") throw new OperationError(message);
        found.set(body, [...(found.get(body) ?? []), entity.handle]);
    }
    if (!found.size) throw new OperationError(message);
    return found;
}

/** Cuts edges back by `width` along each of their faces. */
function chamfer(model: GeometryModel, op: FeatureId, edges: readonly string[], width: number): void {
    for (const [body, handles] of handlesByBody(model, edges, "EDGE", "Select edges to chamfer")) {
        const history = new History(model, [body], new Set([body.tid]));
        const solid = history.follow(body.shape!.solid!, model.solids.chamfered(body.shape!.solid!, handles, width));
        const lineage = history.lineage(solid);
        model.addBody("SOLID", model.solids.shapeOf(solid), body.createdBy, {
            ...identity(body),
            lineage: (kind, handle) => lineage(kind, handle) ?? { createdBy: op }
        });
    }
}

/** Leans faces in by `angle` along `pull` from where they cross the plane through `neutral`. */
function draft(model: GeometryModel, drafted: readonly string[], pull: Vec3, neutral: Vec3, angle: number): void {
    for (const [body, handles] of handlesByBody(model, drafted, "FACE", "Select faces to draft")) {
        reshape(model, body, model.solids.drafted(body.shape!.solid!, handles, pull, neutral, angle));
    }
}

function constructionPlane(model: GeometryModel, op: FeatureId, origin: Vec3, normal: Vec3, x: Vec3, size = 0.15): void {
    const half = size / 2;
    const corners: [number, number][] = [[-half, -half], [half, -half], [half, half], [-half, half]];
    const outer = corners.map((start, i) => ({ kind: "line" as const, start, end: corners[(i + 1) % 4]! }));
    const face = model.solids.regionFace({ outer, holes: [], nested: false }, { origin, x, y: cross(normal, x), normal });
    model.addBody("SHEET", model.solids.loose([face], []), op, { construction: true });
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
            const message = caught instanceof Error ? caught.message || caught.name : `brepkit failed (${String(caught)})`;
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
    const maker = makerOf(interp);
    const tid = single(model, definitionOf(args, 1).getStr("face"), "face");
    const entity = model.entities.get(tid);
    if (entity?.kind !== "FACE") throw new OperationError("Select a face");
    const surface = model.solids.surface(entity.handle);
    const frame = (origin: Vec3, axis: Vec3): Value => maker.coordSystem(origin, perpendicular(axis), axis);
    const make = (name: string, ...parts: Value[]): Value => maker.call("surfaceGeometry.fs", name, ...parts);
    switch (surface.type) {
        case "plane":
            return maker.plane(surface.origin, surface.normal, perpendicular(surface.normal));
        case "cylinder":
            return make("cylinder", frame(surface.origin, surface.axis), maker.length(surface.radius));
        case "cone":
            // std's cone has its apex at the origin
            return make("cone", frame(surface.apex, surface.axis), maker.angle(surface.halfAngle));
        case "sphere":
            return make("sphere", frame(surface.center, [0, 0, 1]), maker.length(surface.radius));
        case "torus":
            return make("torus", frame(surface.center, surface.axis), maker.length(surface.minorRadius), maker.length(surface.majorRadius));
        case "other":
            throw new OperationError("Evaluating this surface isn't supported");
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
        "opLoft",
        operation((_, model, args) => {
            const d = definitionOf(args);
            if (enumName(d.getStr("bodyType")) === "SHEET") throw new OperationError("A sheet loft isn't supported");
            loft(model, idParts(args[1]), items(d.getStr("profileSubqueries")).map((query) => ids(model, query)));
            return undefined;
        })
    );
    set(
        "opPattern",
        operation((_, model, args) => {
            const d = definitionOf(args);
            const properties = d.getStr("copyPropertiesAndAttributes") !== false;
            pattern(model, idParts(args[1]), ids(model, d.getStr("entities")), items(d.getStr("transforms")).map(motionOf), properties);
            return undefined;
        })
    );
    set(
        "opTransform",
        operation((_, model, args) => {
            const d = definitionOf(args);
            transform(model, ids(model, d.getStr("bodies")), ...motionOf(d.getStr("transform")));
            return undefined;
        })
    );
    set(
        "opChamfer",
        operation((_, model, args) => {
            const d = definitionOf(args);
            const type = enumName(d.getStr("chamferType"));
            if (type !== "EQUAL_OFFSETS") throw new OperationError(`A chamfer's ${type} type isn't supported`);
            chamfer(model, idParts(args[1]), ids(model, d.getStr("entities")), number(d.getStr("width")));
            return undefined;
        })
    );
    set(
        "opDraft",
        operation((_, model, args) => {
            const d = definitionOf(args);
            const type = enumName(d.getStr("draftType"));
            if (type !== "REFERENCE_SURFACE") throw new OperationError(`A draft's ${type} type isn't supported`);
            const [neutral, normal] = plane(d.getStr("referenceSurface"));
            const pull = unit(vec3(d.getStr("pullVec")));
            if (norm(cross(normal, pull)) > 1e-9) throw new OperationError("A draft's reference plane must be across its pull direction");
            draft(model, ids(model, d.getStr("draftFaces")), pull, neutral, number(d.getStr("angle")));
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
            model.addBody("MATE_CONNECTOR", undefined, idParts(args[1]), {
                coordSystem: system,
                ...(owner === undefined ? {} : { owner })
            });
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
        "opPoint",
        operation((_, model, args) => {
            const point = vec3(definitionOf(args).getStr("point"));
            model.addBody("POINT", model.solids.loose([], [], [point]), idParts(args[1]), { construction: true });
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
