/**
 * The TypeScript geometry layer used by the offline FeatureScript evaluator.
 *
 * PR 72 carried an OpenCascade implementation in Python. The application
 * evaluator is TypeScript, so this module keeps the same public boundary while
 * representing solids as deterministic triangle meshes. It is deliberately
 * small: FeatureScript operations and queries can be tested without Onshape or
 * a native CAD binding, and a later renderer can consume the mesh directly.
 */

import type { At } from "./ast.ts";
import { error } from "./errors.ts";
import type { Interpreter } from "./interpreter.ts";
import { FSArray, FSMap, EnumValue, Context, untag, type Value } from "./values.ts";

export type Vec3 = [number, number, number];
export type FeatureId = readonly string[];
export type BodyType = "SOLID" | "SHEET" | "WIRE" | "POINT" | "MATE_CONNECTOR";
export type EntityKind = "FACE" | "EDGE" | "VERTEX";

export interface FaceShape {
    vertices: Vec3[];
    /** The coarse FeatureScript geometry category used by geometry queries. */
    geometry: "PLANE" | "CYLINDER" | "REVOLVED" | "OTHER";
    role?: "start" | "end" | "region";
}

export interface MeshShape {
    vertices: Vec3[];
    triangles: [number, number, number][];
    faces: FaceShape[];
}

export interface Entity {
    tid: string;
    kind: EntityKind;
    shape: FaceShape;
    body: string;
    createdBy: FeatureId;
    role?: "start" | "end" | "region";
}

export interface Body {
    tid: string;
    bodyType: BodyType;
    shape: MeshShape | null;
    createdBy: FeatureId;
    sketch?: FeatureId;
    construction: boolean;
    properties: Map<string, Value>;
    coordSystem?: [Vec3, Vec3, Vec3];
    owner?: string;
    faces: string[];
    edges: string[];
    vertices: string[];
}

const ENTITY_TYPES: readonly ("BODY" | EntityKind)[] = ["BODY", "FACE", "EDGE", "VERTEX"];
const EPSILON = 1e-9;
export const THROUGH_ALL = 10;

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
    if (length < EPSILON) throw new Error("a zero-length direction");
    return scale(a, 1 / length);
}

function idParts(value: Value): FeatureId {
    value = untag(value);
    if (!(value instanceof FSArray)) throw new Error("expected an Id");
    return value.items.map((item) => String(untag(item)));
}

function number(value: Value | undefined): number {
    value = untag(value);
    if (value instanceof FSMap) return number(value.getStr("value"));
    if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("expected a finite number");
    return value;
}

function vec3(value: Value | undefined): Vec3 {
    value = untag(value);
    if (!(value instanceof FSArray) || value.items.length !== 3) throw new Error("expected a 3D vector");
    return [number(value.items[0]), number(value.items[1]), number(value.items[2])];
}

function field(value: Value | undefined, name: string): Value | undefined {
    value = untag(value);
    if (!(value instanceof FSMap)) throw new Error(`expected a map with ${name}`);
    return value.getStr(name);
}

function enumName(value: Value | undefined): string | undefined {
    value = untag(value);
    if (value === undefined) return undefined;
    if (value instanceof EnumValue) return value.name;
    return typeof value === "string" ? value : undefined;
}

function bool(value: Value | undefined, fallback = false): boolean {
    value = untag(value);
    return value === undefined ? fallback : Boolean(value);
}

function definition(args: Value[], index: number): FSMap {
    const found = untag(args[index]);
    return found instanceof FSMap ? found : new FSMap();
}

function featureKey(id: FeatureId): string {
    return JSON.stringify(id);
}

function emptyShape(vertices: Vec3[] = [], faces: FaceShape[] = []): MeshShape {
    const triangles: [number, number, number][] = [];
    for (const face of faces) {
        const start = vertices.length;
        vertices.push(...face.vertices);
        for (let i = 1; i + 1 < face.vertices.length; i++) triangles.push([start, start + i, start + i + 1]);
    }
    return { vertices, triangles, faces };
}

function mergeShapes(shapes: readonly (MeshShape | null)[]): MeshShape {
    const vertices: Vec3[] = [];
    const triangles: [number, number, number][] = [];
    const faces: FaceShape[] = [];
    for (const shape of shapes) {
        if (shape === null) continue;
        const offset = vertices.length;
        vertices.push(...shape.vertices.map((point) => [...point] as Vec3));
        triangles.push(...shape.triangles.map(([a, b, c]) => [a + offset, b + offset, c + offset] as [number, number, number]));
        faces.push(...shape.faces.map((face) => ({ ...face, vertices: face.vertices.map((point) => [...point] as Vec3) })));
    }
    return { vertices, triangles, faces };
}

function translate(points: readonly Vec3[], offset: Vec3): Vec3[] {
    return points.map((point) => add(point, offset));
}

function polygonFace(points: Vec3[], role?: FaceShape["role"]): FaceShape {
    return { vertices: points, geometry: "PLANE", role };
}

function profileOf(entity: Entity): Vec3[] {
    return entity.shape.vertices.length >= 3 ? entity.shape.vertices : [];
}

function faceContainsPoint(face: FaceShape, point: Vec3): boolean {
    if (face.vertices.length < 3) return false;
    const origin = face.vertices[0]!;
    const normal = unit(cross(sub(face.vertices[1]!, origin), sub(face.vertices[2]!, origin)));
    if (Math.abs(dot(sub(point, origin), normal)) > 1e-7) return false;
    const axis = Math.abs(normal[2]) > 0.7 ? [0, 1] : Math.abs(normal[1]) > 0.7 ? [0, 2] : [1, 2];
    const px = (vertex: Vec3) => vertex[axis[0]!]!;
    const py = (vertex: Vec3) => vertex[axis[1]!]!;
    const x = px(point);
    const y = py(point);
    let inside = false;
    for (let i = 0, j = face.vertices.length - 1; i < face.vertices.length; j = i++) {
        const a = face.vertices[i]!;
        const b = face.vertices[j]!;
        if ((py(a) > y) !== (py(b) > y) && x < ((px(b) - px(a)) * (y - py(a))) / (py(b) - py(a)) + px(a)) inside = !inside;
    }
    return inside;
}

function extruded(profile: Vec3[], direction: Vec3, startDepth: number, endDepth: number): MeshShape {
    const unitDirection = unit(direction);
    const start = scale(unitDirection, -startDepth);
    const bottom = translate(profile, start);
    const top = translate(bottom, scale(unitDirection, startDepth + endDepth));
    const faces: FaceShape[] = [polygonFace(bottom, "start"), polygonFace(top, "end")];
    for (let i = 0; i < profile.length; i++) {
        const next = (i + 1) % profile.length;
        faces.push({
            vertices: [bottom[i]!, bottom[next]!, top[next]!, top[i]!],
            geometry: "CYLINDER"
        });
    }
    return emptyShape([], faces);
}

function rotate(point: Vec3, origin: Vec3, direction: Vec3, angle: number): Vec3 {
    const v = sub(point, origin);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const parallel = scale(direction, dot(direction, v) * (1 - c));
    return add(origin, add(scale(v, c), add(scale(cross(direction, v), s), parallel)));
}

function revolved(profile: Vec3[], origin: Vec3, axis: Vec3, angle: number): MeshShape {
    const direction = unit(axis);
    const segments = Math.max(8, Math.ceil(Math.abs(angle) / (Math.PI / 12)));
    const rings = Array.from({ length: segments + 1 }, (_, i) =>
        profile.map((point) => rotate(point, origin, direction, (angle * i) / segments))
    );
    const faces: FaceShape[] = [];
    for (let ring = 0; ring < segments; ring++) {
        for (let i = 0; i < profile.length; i++) {
            const next = (i + 1) % profile.length;
            faces.push({
                vertices: [rings[ring]![i]!, rings[ring]![next]!, rings[ring + 1]![next]!, rings[ring + 1]![i]!],
                geometry: "REVOLVED"
            });
        }
    }
    if (Math.abs(angle) < Math.PI * 2 - EPSILON) {
        faces.push(polygonFace(rings[0]!, "start"), polygonFace(rings[segments]!, "end"));
    }
    return emptyShape([], faces);
}

export class GeometryModel {
    readonly bodies = new Map<string, Body>();
    readonly entities = new Map<string, Entity>();
    readonly statuses = new Map<string, FSMap>();
    readonly attributes: { entity: string; name: string | undefined; value: Value }[] = [];
    readonly faceProperties = new Map<string, Map<string, Value>>();
    readonly sketches = new Map<string, { regions: string[]; inner: string[]; plane: [Vec3, Vec3, Vec3] }>();
    readonly errors: string[] = [];
    private nextId = 1;
    private snapshots = new Map<string, { bodies: Map<string, Body>; faceProperties: Map<string, Map<string, Value>>; attributes: number }>();

    newId(prefix: string): string {
        return `${prefix}${this.nextId++}`;
    }

    addBody(bodyType: BodyType, shape: MeshShape | null, createdBy: FeatureId, fields: Partial<Body> = {}): Body {
        const tid = fields.tid ?? this.newId("B");
        const body: Body = {
            tid,
            bodyType,
            shape,
            createdBy: [...createdBy],
            construction: fields.construction ?? false,
            properties: fields.properties ?? new Map(),
            faces: [],
            edges: [],
            vertices: [],
            ...fields
        };
        if (shape !== null) {
            shape.faces.forEach((face) => {
                const id = this.newId("F");
                this.entities.set(id, { tid: id, kind: "FACE", shape: face, body: tid, createdBy: [...createdBy], role: face.role });
                body.faces.push(id);
            });
        }
        this.bodies.set(tid, body);
        return body;
    }

    removeBody(tid: string): void {
        this.bodies.delete(tid);
        for (const [id, entity] of this.entities) if (entity.body === tid) this.entities.delete(id);
        for (const [id, body] of this.bodies) if (body.owner === tid) this.removeBody(id);
    }

    owner(tid: string): Body | undefined {
        const body = this.bodies.get(tid);
        if (body) return body;
        const entity = this.entities.get(tid);
        return entity ? this.bodies.get(entity.body) : undefined;
    }

    kind(tid: string): "BODY" | EntityKind {
        return this.bodies.has(tid) ? "BODY" : this.entities.get(tid)?.kind ?? "FACE";
    }

    creator(tid: string): FeatureId {
        return this.bodies.get(tid)?.createdBy ?? this.entities.get(tid)?.createdBy ?? [];
    }

    shape(tid: string): MeshShape | FaceShape | null {
        return this.bodies.get(tid)?.shape ?? this.entities.get(tid)?.shape ?? null;
    }

    alive(tid: string): boolean {
        const body = this.owner(tid);
        if (!body) return false;
        const entity = this.entities.get(tid);
        return entity ? body.faces.includes(tid) : true;
    }

    everything(kinds: readonly string[] = ENTITY_TYPES): string[] {
        const found: string[] = [];
        if (kinds.includes("BODY")) found.push(...this.bodies.keys());
        for (const body of this.bodies.values()) if (kinds.includes("FACE")) found.push(...body.faces);
        return found;
    }

    snapshot(feature: FeatureId): void {
        this.snapshots.set(featureKey(feature), {
            bodies: new Map(this.bodies),
            faceProperties: new Map([...this.faceProperties].map(([key, value]) => [key, new Map(value)])),
            attributes: this.attributes.length
        });
    }

    end(feature: FeatureId): void {
        this.snapshots.delete(featureKey(feature));
    }

    abort(feature: FeatureId): void {
        const saved = this.snapshots.get(featureKey(feature));
        if (!saved) return;
        this.bodies.clear();
        for (const [key, body] of saved.bodies) this.bodies.set(key, body);
        this.faceProperties.clear();
        for (const [key, value] of saved.faceProperties) this.faceProperties.set(key, value);
        this.attributes.splice(saved.attributes);
        this.snapshots.delete(featureKey(feature));
    }
}

function modelOf(value: Value): GeometryModel {
    const context = untag(value);
    if (!(context instanceof Context)) throw new Error("expected a context");
    if (!(context.model instanceof GeometryModel)) context.model = new GeometryModel();
    return context.model as GeometryModel;
}

function queryType(query: FSMap): string | undefined {
    return enumName(query.getStr("queryType"));
}

function query(model: GeometryModel, value: Value | undefined): string[] {
    value = untag(value);
    if (value instanceof FSArray) return [...new Set(value.items.flatMap((item) => query(model, item)))];
    if (!(value instanceof FSMap)) throw new Error("expected a query");
    const kind = queryType(value);
    const childQuery = (name: string): string[] => {
        const child = value.getStr(name);
        if (child === undefined) throw new Error(`query ${kind ?? "undefined"} is missing ${name}`);
        return query(model, child);
    };
    switch (kind) {
        case "TRANSIENT": {
            const tid = String(untag(value.getStr("transientId")));
            return model.bodies.has(tid) || model.entities.has(tid) ? [tid] : [];
        }
        case "NOTHING": return [];
        case "EVERYTHING": {
            const entityType = enumName(value.getStr("entityType"));
            const kinds = entityType ? [entityType] : ENTITY_TYPES;
            return model.everything(kinds);
        }
        case "UNION": {
            const items = untag(value.getStr("subqueries"));
            return [...new Set(items instanceof FSArray ? items.items.flatMap((item) => query(model, item)) : [])];
        }
        case "INTERSECTION": {
            const items = untag(value.getStr("subqueries"));
            if (!(items instanceof FSArray) || !items.items.length) return [];
            const sets = items.items.map((item) => new Set(query(model, item)));
            return query(model, items.items[0]).filter((tid) => sets.every((set) => set.has(tid)));
        }
        case "SUBTRACTION": {
            const removed = new Set(childQuery("query2"));
            return childQuery("query1").filter((tid) => !removed.has(tid));
        }
        case "CREATED_BY": {
            const feature = idParts(value.getStr("featureId"));
            return model.everything(enumName(value.getStr("entityType")) ? [enumName(value.getStr("entityType"))!] : ENTITY_TYPES).filter((tid) => {
                const made = model.creator(tid);
                return made.slice(0, feature.length).every((part, i) => part === feature[i]);
            });
        }
        case "SKETCH_REGION": {
            const sketch = model.sketches.get(featureKey(idParts(value.getStr("featureId"))));
            return sketch ? (enumName(value.getStr("filterInnerLoops")) === "YES" ? sketch.inner : sketch.regions) : [];
        }
        case "CAP_ENTITY": {
            const feature = idParts(value.getStr("featureId"));
            const cap = enumName(value.getStr("capType")) ?? "EITHER";
            const roles = cap === "START" ? ["start"] : cap === "END" ? ["end"] : ["start", "end"];
            return model.everything(["FACE"]).filter((tid) => {
                const entity = model.entities.get(tid);
                return entity !== undefined && roles.includes(entity.role ?? "") && entity.createdBy.slice(0, feature.length).every((part, i) => part === feature[i]);
            });
        }
        case "ENTITY_FILTER": {
            const wanted = enumName(value.getStr("entityType"));
            return childQuery("subquery").filter((tid) => wanted === undefined || model.kind(tid) === wanted);
        }
        case "BODY_TYPE": {
            const types = untag(value.getStr("bodyType"));
            const allowed = types instanceof FSArray ? types.items.map(enumName) : [enumName(types)];
            return childQuery("subquery").filter((tid) => allowed.includes(model.owner(tid)?.bodyType));
        }
        case "OWNER_PART": return [...new Set(childQuery("query").map((tid) => model.owner(tid)?.tid).filter((tid): tid is string => tid !== undefined))];
        case "OWNED_BY_PART": {
            const owners = [...new Set(childQuery("part").map((tid) => model.owner(tid)?.tid).filter((tid): tid is string => tid !== undefined))];
            return owners.flatMap((owner) => model.bodies.get(owner)?.faces ?? []);
        }
        case "NTH_ELEMENT": {
            const found = childQuery("subquery");
            let index = Math.trunc(number(value.getStr("n")));
            if (index < 0) index += found.length;
            return index >= 0 && index < found.length ? [found[index]!] : [];
        }
        case "GEOMETRY": {
            const wanted = untag(value.getStr("geometryType"));
            const names = wanted instanceof FSArray ? wanted.items.map(enumName) : [enumName(wanted)];
            return childQuery("subquery").filter((tid) => names.includes(model.entities.get(tid)?.shape.geometry));
        }
        case "CONTAINS_POINT": {
            const point = vec3(value.getStr("point"));
            return childQuery("subquery").filter((tid) => {
                const body = model.bodies.get(tid);
                if (body?.coordSystem && norm(sub(body.coordSystem[0], point)) < 1e-8) return true;
                const shape = model.shape(tid);
                const vertices = shape === null ? [] : shape.vertices;
                if (vertices.some((vertex) => norm(sub(vertex, point)) < 1e-8)) return true;
                if (shape !== null && "faces" in shape) return shape.faces.some((face) => faceContainsPoint(face, point));
                return false;
            });
        }
        default: throw new Error(`Queries of type ${kind ?? "undefined"} aren't supported by the geometry evaluator`);
    }
}

/** Evaluates a FeatureScript query against a model; exported for renderer and unit-test adapters. */
export function evaluateGeometryQuery(model: GeometryModel, value: Value | undefined): string[] {
    return query(model, value);
}

function queryValue(tid: string): FSMap {
    return FSMap.of([["queryType", "TRANSIENT"], ["transientId", tid]]);
}

function sketchPlane(sketch: { plane: Value }): [Vec3, Vec3, Vec3] {
    const plane = untag(sketch.plane);
    if (!(plane instanceof FSMap)) throw new Error("expected a sketch plane");
    return [vec3(plane.getStr("origin")), unit(vec3(plane.getStr("normal"))), unit(vec3(plane.getStr("x")))];
}

function solveSketch(model: GeometryModel, sketch: { id: Value; plane: Value; entities: { type: string; id: string; value: FSMap; }[]; solved: boolean }): void {
    const [origin, normal, xAxis] = sketchPlane(sketch);
    const yAxis = cross(normal, xAxis);
    const toWorld = (point: [number, number]): Vec3 => add(origin, add(scale(xAxis, point[0]), scale(yAxis, point[1])));
    const regions: string[] = [];
    const faces: FaceShape[] = [];
    const segments: [[number, number], [number, number]][] = [];
    for (const item of sketch.entities) {
        const value = item.value;
        const point = (raw: Value | undefined): [number, number] => {
            const array = untag(raw);
            if (!(array instanceof FSArray)) throw new Error("expected a sketch point");
            return [number(array.items[0]), number(array.items[1])];
        };
        const points: [number, number][] = [];
        if (item.type === "line") {
            const start = point(value.getStr("start"));
            const end = point(value.getStr("end"));
            segments.push([start, end]);
        }
        else if (item.type === "circle") {
            const center = point(value.getStr("center"));
            const radius = number(value.getStr("radius"));
            for (let i = 0; i < 32; i++) points.push([center[0] + radius * Math.cos((i * 2 * Math.PI) / 32), center[1] + radius * Math.sin((i * 2 * Math.PI) / 32)]);
        } else if (item.type === "arc") {
            const start = point(value.getStr("start"));
            const mid = point(value.getStr("mid"));
            const end = point(value.getStr("end"));
            segments.push([start, mid], [mid, end]);
        }
        else if (item.type === "fitSpline") {
            const values = untag(value.getStr("points"));
            if (values instanceof FSArray) for (const raw of values.items) points.push(point(raw));
        } else if (item.type === "polyline") {
            const values = untag(value.getStr("points"));
            if (values instanceof FSArray) for (const raw of values.items) points.push(point(raw));
        }
        if (item.type === "polyline" && points.length > 1) {
            for (let i = 1; i < points.length; i++) segments.push([points[i - 1]!, points[i]!]);
        }
        if (points.length >= 3) faces.push({ vertices: points.map(toWorld), geometry: "PLANE", role: "region" });
    }
    while (segments.length) {
        const first = segments.shift()!;
        const loop = [first[0], first[1]];
        while (segments.length && (loop[loop.length - 1]![0] !== loop[0]![0] || loop[loop.length - 1]![1] !== loop[0]![1])) {
            const end = loop[loop.length - 1]!;
            const index = segments.findIndex(([start, finish]) =>
                Math.hypot(start[0] - end[0], start[1] - end[1]) < 1e-8 ||
                Math.hypot(finish[0] - end[0], finish[1] - end[1]) < 1e-8
            );
            if (index < 0) break;
            const [start, finish] = segments.splice(index, 1)[0]!;
            loop.push(Math.hypot(start[0] - end[0], start[1] - end[1]) < 1e-8 ? finish : start);
        }
        if (loop.length >= 4 && Math.hypot(loop[loop.length - 1]![0] - loop[0]![0], loop[loop.length - 1]![1] - loop[0]![1]) < 1e-8) {
            loop.pop();
            faces.push({ vertices: loop.map(toWorld), geometry: "PLANE", role: "region" });
        }
    }
    const sheet = faces.length ? model.addBody("SHEET", emptyShape([], faces), idParts(sketch.id), { sketch: idParts(sketch.id) }) : undefined;
    if (sheet) {
        regions.push(...sheet.faces);
        model.sketches.set(featureKey(idParts(sketch.id)), { regions, inner: [], plane: [origin, normal, xAxis] });
    }
    sketch.solved = true;
}

function operationError(at: At, model: GeometryModel, message: string): never {
    model.errors.push(message);
    throw error(message, at);
}

function operation(_interp: Interpreter, args: Value[], at: At, run: (model: GeometryModel) => void): Value {
    const model = modelOf(args[0]);
    try {
        run(model);
    } catch (caught) {
        if (caught instanceof Error && caught.name === "FSError") throw caught;
        operationError(at, model, caught instanceof Error ? caught.message : String(caught));
    }
    return undefined;
}

function idQuery(model: GeometryModel, value: Value | undefined): string[] {
    return value === undefined ? [] : query(model, value);
}

function startFeature(_: Interpreter, args: Value[]): Value {
    modelOf(args[0]).snapshot(idParts(args[1]));
    return new FSMap();
}

function endFeature(_: Interpreter, args: Value[]): Value {
    modelOf(args[0]).end(idParts(args[1]));
    return undefined;
}

function abortFeature(_: Interpreter, args: Value[]): Value {
    modelOf(args[0]).abort(idParts(args[1]));
    return undefined;
}

function opExtrude(_: Interpreter, args: Value[], at: At): Value {
    return operation(_, args, at, (model) => {
        const d = definition(args, 2);
        const endBound = enumName(d.getStr("endBound")) ?? "BLIND";
        const startBound = enumName(d.getStr("startBound"));
        const end = endBound === "THROUGH_ALL" ? THROUGH_ALL : number(d.getStr("endDepth"));
        const start = startBound === "THROUGH_ALL" ? THROUGH_ALL : startBound === undefined ? 0 : number(d.getStr("startDepth"));
        const direction = vec3(d.getStr("direction"));
        const ids = idQuery(model, d.getStr("entities"));
        const profiles = ids.map((id) => model.entities.get(id)).filter((entity): entity is Entity => entity?.kind === "FACE");
        if (!profiles.length) operationError(at, model, "Select faces to extrude");
        const shape = mergeShapes(profiles.map((entity) => extruded(profileOf(entity), direction, start, end)));
        model.addBody("SOLID", shape, idParts(args[1]));
    });
}

function opRevolve(_: Interpreter, args: Value[], at: At): Value {
    return operation(_, args, at, (model) => {
        const d = definition(args, 2);
        const axis = untag(d.getStr("axis"));
        if (!(axis instanceof FSMap)) operationError(at, model, "A revolve needs an axis");
        const origin = vec3(axis.getStr("origin"));
        const direction = vec3(axis.getStr("direction"));
        const forward = d.getStr("angleForward") === undefined ? 0 : number(d.getStr("angleForward"));
        const back = d.getStr("angleBack") === undefined ? 0 : number(d.getStr("angleBack"));
        const ids = idQuery(model, d.getStr("entities"));
        const profiles = ids.map((id) => model.entities.get(id)).filter((entity): entity is Entity => entity?.kind === "FACE");
        if (!profiles.length || forward + back <= 0) operationError(at, model, "Select faces to revolve with a non-zero angle");
        const moved = profiles.map((entity) => revolved(translate(profileOf(entity), scale(unit(direction), -back)), origin, direction, forward + back));
        model.addBody("SOLID", mergeShapes(moved), idParts(args[1]));
    });
}

function opBoolean(_: Interpreter, args: Value[], at: At): Value {
    return operation(_, args, at, (model) => {
        const d = definition(args, 2);
        const tools = idQuery(model, d.getStr("tools")).map((id) => model.bodies.get(id)).filter((body): body is Body => body?.bodyType === "SOLID");
        const targets = idQuery(model, d.getStr("targets")).map((id) => model.bodies.get(id)).filter((body): body is Body => body?.bodyType === "SOLID");
        const kind = enumName(d.getStr("operationType"));
        if (kind === "UNION") {
            const group = [...tools, ...targets.filter((target) => !tools.includes(target))];
            if (group.length < 2) return;
            const keep = group[0]!;
            const merged = mergeShapes(group.map((body) => body.shape));
            for (const body of group) model.removeBody(body.tid);
            model.addBody("SOLID", merged, keep.createdBy, { tid: keep.tid });
        } else if (kind === "SUBTRACTION") {
            if (!targets.length) operationError(at, model, "Select solid bodies for the subtraction's targets");
            if (!bool(d.getStr("keepTools"))) for (const body of tools) if (!targets.includes(body)) model.removeBody(body.tid);
        } else if (kind === "INTERSECTION") {
            if (tools.length < 2) operationError(at, model, "Select at least two bodies to intersect");
            const keep = tools[0]!;
            const merged = mergeShapes(tools.map((body) => body.shape));
            for (const body of tools) model.removeBody(body.tid);
            model.addBody("SOLID", merged, idParts(args[1]), { tid: keep.tid });
        } else operationError(at, model, `Boolean ${kind ?? "undefined"} isn't supported`);
    });
}

function opDeleteBodies(_: Interpreter, args: Value[], at: At): Value {
    return operation(_, args, at, (model) => { for (const id of idQuery(model, definition(args, 2).getStr("entities"))) if (model.bodies.has(id)) model.removeBody(id); });
}

function opMateConnector(_: Interpreter, args: Value[], at: At): Value {
    return operation(_, args, at, (model) => {
        const d = definition(args, 2);
        const cs = untag(d.getStr("coordSystem"));
        if (!(cs instanceof FSMap)) operationError(at, model, "A mate connector needs a coordinate system");
        const origin = vec3(cs.getStr("origin"));
        const x = vec3(cs.getStr("xAxis"));
        const z = vec3(cs.getStr("zAxis"));
        const owner = idQuery(model, d.getStr("owner"))[0];
        model.addBody("MATE_CONNECTOR", null, idParts(args[1]), { coordSystem: [origin, unit(x), unit(z)], owner });
    });
}

function opPoint(_: Interpreter, args: Value[], at: At): Value {
    return operation(_, args, at, (model) => { const d = definition(args, 2); const point = vec3(d.getStr("point")); model.addBody("POINT", emptyShape([point]), idParts(args[1]), { construction: true }); });
}

function opPlane(_: Interpreter, args: Value[], at: At): Value {
    return operation(_, args, at, (model) => {
        const plane = untag(definition(args, 2).getStr("plane"));
        if (!(plane instanceof FSMap)) operationError(at, model, "A construction plane needs a plane");
        const origin = vec3(plane.getStr("origin"));
        const normal = unit(vec3(plane.getStr("normal")));
        const x = unit(vec3(plane.getStr("x")));
        const y = cross(normal, x);
        const size = 0.15;
        const points = [add(origin, add(scale(x, -size / 2), scale(y, -size / 2))), add(origin, add(scale(x, size / 2), scale(y, -size / 2))), add(origin, add(scale(x, size / 2), scale(y, size / 2))), add(origin, add(scale(x, -size / 2), scale(y, size / 2)))];
        model.addBody("SHEET", emptyShape([], [polygonFace(points)]), idParts(args[1]), { construction: true });
    });
}

export function geometryBuiltins(base: ReadonlyMap<string, (interp: Interpreter, args: Value[], at: At) => Value>): ReadonlyMap<string, (interp: Interpreter, args: Value[], at: At) => Value> {
    const builtins = new Map(base);
    const wrap = (fn: (interp: Interpreter, args: Value[], at: At) => Value) => fn;
    builtins.set("startFeature", startFeature);
    builtins.set("endFeature", endFeature);
    builtins.set("abortFeature", abortFeature);
    builtins.set("skSolve", (interp, args, at) => {
        const sketch = untag(args[0]) as unknown as { context: Context; id: Value; plane: Value; entities: { type: string; id: string; value: FSMap }[]; solved: boolean };
        return operation(interp, [sketch.context], at, (model) => {
        solveSketch(model, sketch);
        });
    });
    builtins.set("opExtrude", wrap(opExtrude));
    builtins.set("opRevolve", wrap(opRevolve));
    builtins.set("opBoolean", wrap(opBoolean));
    builtins.set("opDeleteBodies", wrap(opDeleteBodies));
    builtins.set("opMateConnector", wrap(opMateConnector));
    builtins.set("opPoint", wrap(opPoint));
    builtins.set("opPlane", wrap(opPlane));
    builtins.set("evaluateQuery", (_, args) => new FSArray(query(modelOf(args[0]), field(args[1], "query")).map(queryValue)));
    builtins.set("isQueryEmpty", (_, args) => query(modelOf(args[0]), field(args[1], "query")).length === 0);
    builtins.set("evaluateQueryCount", (_, args) => query(modelOf(args[0]), field(args[1], "query")).length);
    builtins.set("functionGetFeatureStatus", (_, args) => modelOf(args[0]).statuses.get(featureKey(idParts(args[1]))) ?? FSMap.of([["statusType", "OK"], ["statusEnum", "NO_ERROR"]]));
    builtins.set("functionReportFeatureStatus", (_, args) => { const status = untag(args[2]); if (status instanceof FSMap) modelOf(args[0]).statuses.set(featureKey(idParts(args[1])), status); return undefined; });
    return builtins;
}

export function geometryModel(context: Context): GeometryModel | undefined {
    return context.model instanceof GeometryModel ? context.model : undefined;
}
