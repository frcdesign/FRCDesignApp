/** Measuring a `GeometryModel`'s bodies, faces, edges and vertices, in meters and radians, for queries and evaluations. */

import { OperationError } from "./geometry-values.ts";
import { entitiesOf, POINT_TOLERANCE, type Body, type GeometryModel } from "./model.ts";
import type { EntityKind, Motion } from "./solids.ts";
import { add, cross, dot, norm, perpendicular, rotated, scale, sub, unit, type Vec3 } from "./vectors.ts";

/** How near directions are the same, in radians */
export const SAME_DIRECTION = 1e-8;
/** How far normals turn across an edge that's smooth, in radians */
const SMOOTH = 1e-6;
const TURN = 2 * Math.PI;

export function parallel(a: Vec3, b: Vec3): boolean {
    return norm(cross(a, b)) < SAME_DIRECTION;
}

export function perpendicularTo(a: Vec3, b: Vec3): boolean {
    return Math.abs(dot(a, b)) < SAME_DIRECTION;
}

// Topology

/** What meets what in a body, by transient id. */
export interface Topology {
    edgeFaces: ReadonlyMap<string, readonly string[]>;
    faceEdges: ReadonlyMap<string, readonly string[]>;
    edgeVertices: ReadonlyMap<string, readonly string[]>;
    vertexEdges: ReadonlyMap<string, readonly string[]>;
}

const topologies = new WeakMap<Body, Topology>();

export function topologyOf(model: GeometryModel, body: Body): Topology {
    let found = topologies.get(body);
    if (found === undefined) {
        const byHandle = (tids: readonly string[]) => new Map(tids.map((tid) => [model.entity(tid).handle, tid]));
        const edges = byHandle(body.edges);
        const vertices = byHandle(body.vertices);
        const named = (handles: readonly number[], names: ReadonlyMap<number, string>) => handles.flatMap((handle) => names.get(handle) ?? []);
        const faceEdges = new Map(body.faces.map((face) => [face, named(model.solids.faceEdges(model.entity(face).handle), edges)]));
        const edgeVertices = new Map(body.edges.map((edge) => [edge, named(model.solids.ends(model.entity(edge).handle), vertices)]));
        found = { faceEdges, edgeVertices, edgeFaces: inverted(faceEdges), vertexEdges: inverted(edgeVertices) };
        topologies.set(body, found);
    }
    return found;
}

function inverted(map: ReadonlyMap<string, readonly string[]>): Map<string, string[]> {
    const found = new Map<string, string[]>();
    for (const [from, to] of map) {
        for (const each of to) {
            const already = found.get(each);
            if (already === undefined) found.set(each, [from]);
            else if (!already.includes(from)) already.push(from);
        }
    }
    return found;
}

/** The two faces a solid's edge is between. */
export function facesAt(model: GeometryModel, edge: string): readonly string[] {
    return topologyOf(model, model.owner(edge)!).edgeFaces.get(edge) ?? [];
}

// Edges

/** Which way along an edge keeps `face` to the left, with the face's normal up: 1 its own way, -1 the other. */
export function sideOf(model: GeometryModel, edge: number, face: number): 1 | -1 {
    const { point, direction } = model.solids.along(edge, 0.5);
    const left = unit(cross(model.solids.normal(face, point), direction));
    const step = Math.min(model.solids.length(edge) / 100, 1e-5);
    const away = (sign: number) => model.solids.distance("FACE", face, add(point, scale(left, sign * step)));
    return away(1) <= away(-1) ? 1 : -1;
}

export type Convexity = "CONVEX" | "CONCAVE" | "SMOOTH";

export function convexity(model: GeometryModel, edge: string): Convexity {
    const [a, b] = facesAt(model, edge).map((face) => model.entity(face).handle);
    if (a === undefined || b === undefined) throw new OperationError("Only an edge between two faces is convex or concave");
    const { handle } = model.entity(edge);
    const { point, direction } = model.solids.along(handle, 0.5);
    const [normalA, normalB] = [model.solids.normal(a, point), model.solids.normal(b, point)];
    if (norm(cross(normalA, normalB)) < SMOOTH && dot(normalA, normalB) > 0) return "SMOOTH";
    const intoA = scale(cross(normalA, direction), sideOf(model, handle, a));
    return dot(intoA, normalB) < 0 ? "CONVEX" : "CONCAVE";
}

/** The plane an edge is in: undefined for a line, which is in many, and for a curve that's in none. */
export function edgePlane(model: GeometryModel, edge: number): [Vec3, Vec3] | undefined {
    const curve = model.solids.edgeCurve(edge);
    if (curve.type === "circle") return [curve.center, curve.axis];
    if (curve.type === "line") return undefined;
    const points = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => model.solids.along(edge, t).point);
    return planeThrough(points);
}

/** The plane all of the points are in, if there's one. */
export function planeThrough(points: readonly Vec3[]): [Vec3, Vec3] | undefined {
    const [origin, ...rest] = points;
    let normal: Vec3 = [0, 0, 0];
    for (const a of rest) {
        for (const b of rest) {
            const found = cross(sub(a, origin!), sub(b, origin!));
            if (norm(found) > norm(normal)) normal = found;
        }
    }
    if (norm(normal) < POINT_TOLERANCE ** 2) return undefined;
    normal = unit(normal);
    return points.every((p) => Math.abs(dot(sub(p, origin!), normal)) < POINT_TOLERANCE) ? [origin!, normal] : undefined;
}

// Faces

/** A face's parameters, each from 0 to 1 over the box around it: across a plane, or around and along a cylinder. */
export interface FaceParameters {
    at(u: number, v: number): { point: Vec3; normal: Vec3; x: Vec3 };
    of(point: Vec3): [number, number];
}

export function faceParameters(model: GeometryModel, face: number): FaceParameters {
    const surface = model.solids.surface(face);
    const { points } = model.solids.faceTriangles(face);
    const span = (values: readonly number[]): [number, number] => [Math.min(...values), Math.max(...values)];
    const part = (value: number, [lo, hi]: readonly [number, number]) => (value - lo) / (hi - lo);
    if (surface.type === "plane") {
        const x = perpendicular(surface.normal);
        const y = cross(surface.normal, x);
        const flat = (p: Vec3): [number, number] => [dot(sub(p, surface.origin), x), dot(sub(p, surface.origin), y)];
        const [us, vs] = [0, 1].map((i) => span(points.map((p) => flat(p)[i]!))) as [[number, number], [number, number]];
        return {
            at: (u, v) => {
                const point = add(surface.origin, add(scale(x, us[0] + u * (us[1] - us[0])), scale(y, vs[0] + v * (vs[1] - vs[0]))));
                return { point, normal: surface.normal, x };
            },
            of: (p) => [part(flat(p)[0], us), part(flat(p)[1], vs)]
        };
    }
    if (surface.type !== "cylinder") throw new OperationError(`Evaluating a ${surface.type} face at a parameter isn't supported`);
    const { origin, axis, radius } = surface;
    const x = perpendicular(axis);
    const y = cross(axis, x);
    const angle = (p: Vec3) => (Math.atan2(dot(sub(p, origin), y), dot(sub(p, origin), x)) + TURN) % TURN;
    const height = (p: Vec3) => dot(sub(p, origin), axis);
    // It starts after the widest gap around it, unless it goes all the way around
    const angles = points.map(angle).sort((a, b) => a - b);
    const gaps = angles.map((each, i) => (angles[(i + 1) % angles.length]! - each + TURN) % TURN);
    const widest = gaps.indexOf(Math.max(...gaps));
    const whole = gaps[widest]! < 0.2;
    const first = whole ? 0 : angles[(widest + 1) % angles.length]!;
    const around: [number, number] = [first, first + (whole ? TURN : TURN - gaps[widest]!)];
    const along = span(points.map(height));
    return {
        at: (u, v) => {
            const out = rotated(x, [[0, 0, 0], axis], around[0] + u * (around[1] - around[0]));
            const point = add(origin, add(scale(out, radius), scale(axis, along[0] + v * (along[1] - along[0]))));
            return { point, normal: model.solids.normal(face, point), x: cross(axis, out) };
        },
        of: (p) => [part(first + ((angle(p) - first + TURN) % TURN), around), part(height(p), along)]
    };
}

/** The axis of a line, circle, or round face. */
export function axisOf(model: GeometryModel, tid: string): [Vec3, Vec3] | undefined {
    const system = model.bodies.get(tid)?.coordSystem;
    if (system !== undefined) return [system[0], system[2]];
    const entity = model.entities.get(tid);
    if (entity?.kind === "EDGE") {
        const curve = model.solids.edgeCurve(entity.handle);
        if (curve.type === "line") return [curve.start, curve.direction];
        return curve.type === "circle" ? [curve.center, curve.axis] : undefined;
    }
    if (entity?.kind !== "FACE") return undefined;
    const surface = model.solids.surface(entity.handle);
    switch (surface.type) {
        case "cylinder":
            return [surface.origin, surface.axis];
        case "cone":
            return [surface.apex, surface.axis];
        case "torus":
            return [surface.center, surface.axis];
        case "sphere":
            return [surface.center, [0, 0, 1]];
        default:
            return undefined;
    }
}

// Size

/** How many dimensions something has, and its length, area or volume. */
export function sizeOf(model: GeometryModel, tid: string): { dimensions: number; size: number } {
    const entity = model.entities.get(tid);
    if (entity?.kind === "VERTEX") return { dimensions: 0, size: 0 };
    if (entity?.kind === "EDGE") return { dimensions: 1, size: model.solids.length(entity.handle) };
    if (entity?.kind === "FACE") return { dimensions: 2, size: model.solids.area(entity.handle) };
    const { shape } = model.bodies.get(tid)!;
    if (shape?.solid !== undefined) return { dimensions: 3, size: model.solids.volume(shape.solid).volume };
    if (shape?.faces.length) return { dimensions: 2, size: shape.faces.reduce((total, face) => total + model.solids.area(face), 0) };
    if (shape?.edges.length) return { dimensions: 1, size: shape.edges.reduce((total, edge) => total + model.solids.length(edge), 0) };
    return { dimensions: 0, size: 0 };
}

/** The middle of the entities with the most dimensions, each counting by its size. */
export function centroid(model: GeometryModel, tids: readonly string[]): Vec3 {
    const sized = tids.map((tid) => ({ tid, ...sizeOf(model, tid) }));
    const most = Math.max(...sized.map((each) => each.dimensions));
    const counted = sized.filter((each) => each.dimensions === most).map(({ tid, size }) => ({ middle: middleOf(model, tid), weight: most === 0 ? 1 : size }));
    const total = counted.reduce((sum, { weight }) => sum + weight, 0);
    return counted.reduce<Vec3>((sum, { middle, weight }) => add(sum, scale(middle, weight / total)), [0, 0, 0]);
}

function middleOf(model: GeometryModel, tid: string): Vec3 {
    const { solids } = model;
    const entity = model.entities.get(tid);
    if (entity?.kind === "VERTEX") return solids.vertex(entity.handle);
    if (entity?.kind === "EDGE") {
        const curve = solids.edgeCurve(entity.handle);
        if (curve.type === "line") return scale(add(curve.start, curve.end), 0.5);
        const count = 256;
        const points = Array.from({ length: count }, (_, i) => solids.along(entity.handle, (i + 0.5) / count).point);
        return scale(points.reduce(add), 1 / count);
    }
    if (entity?.kind === "FACE") {
        const { points, triangles } = solids.faceTriangles(entity.handle);
        let total = 0;
        let sum: Vec3 = [0, 0, 0];
        for (const corners of triangles) {
            const [a, b, c] = corners.map((i) => points[i]!) as [Vec3, Vec3, Vec3];
            const area = norm(cross(sub(b, a), sub(c, a)));
            total += area;
            sum = add(sum, scale(add(add(a, b), c), area / 3));
        }
        return scale(sum, 1 / total);
    }
    const body = model.bodies.get(tid)!;
    if (body.coordSystem !== undefined) return body.coordSystem[0];
    if (body.shape?.solid !== undefined) return solids.volume(body.shape.solid).center;
    const kind = (["FACE", "EDGE", "VERTEX"] as const).find((each) => entitiesOf(body, each).length);
    if (kind === undefined) throw new OperationError("An empty body has no middle");
    return centroid(model, entitiesOf(body, kind));
}

/** The box around entities, as they are once moved by `motion`. */
export function boundsOf(model: GeometryModel, tids: readonly string[], motion?: Motion): [Vec3, Vec3] {
    const rows = motion?.linear ?? [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const shift = motion?.translation ?? [0, 0, 0];
    const boxes = tids.map((tid): [Vec3, Vec3] => {
        const { shape, coordSystem } = model.bodies.get(tid) ?? {};
        if (shape?.solid !== undefined) return model.solids.bounds([motion === undefined ? shape.solid : model.solids.movedShape(shape, motion).solid!]);
        const along = (direction: Vec3): [number, number] => {
            const spans = coordSystem === undefined ? partsOf(model, tid).map(([kind, handle]) => extent(model, kind, handle, direction)) : [[dot(coordSystem[0], direction), dot(coordSystem[0], direction)] as [number, number]];
            return [Math.min(...spans.map(([lo]) => lo)), Math.max(...spans.map(([, hi]) => hi))];
        };
        const spans = rows.map((row, i) => along(row as Vec3).map((each) => each + shift[i]!));
        return [spans.map(([lo]) => lo) as Vec3, spans.map(([, hi]) => hi) as Vec3];
    });
    const corner = (pick: (...values: number[]) => number, at: 0 | 1) => [0, 1, 2].map((i) => pick(...boxes.map((box) => box[at][i]!))) as Vec3;
    return [corner(Math.min, 0), corner(Math.max, 1)];
}

/** An entity's own handle, or a loose body's faces, edges and vertices. */
function partsOf(model: GeometryModel, tid: string): [EntityKind, number][] {
    const entity = model.entities.get(tid);
    if (entity !== undefined) return [[entity.kind, entity.handle]];
    const { shape } = model.bodies.get(tid)!;
    const of = (kind: EntityKind, handles: readonly number[] = []) => handles.map((handle): [EntityKind, number] => [kind, handle]);
    return [...of("FACE", shape?.faces), ...of("EDGE", shape?.edges), ...of("VERTEX", shape?.vertices)];
}

/** The least and greatest an entity reaches along a direction. */
export function extent(model: GeometryModel, kind: EntityKind, handle: number, direction: Vec3): [number, number] {
    const { solids } = model;
    const span = (points: readonly Vec3[]): [number, number] => {
        const values = points.map((p) => dot(p, direction));
        return [Math.min(...values), Math.max(...values)];
    };
    if (kind === "VERTEX") return span([solids.vertex(handle)]);
    if (kind === "FACE") {
        const edges = solids.faceEdges(handle).map((edge) => extent(model, "EDGE", edge, direction));
        const { type } = solids.surface(handle);
        // A flat face or a cylinder reaches farthest at an edge
        const inside = type === "plane" || type === "cylinder" ? [] : [span(solids.faceTriangles(handle).points)];
        const all = [...edges, ...inside];
        return [Math.min(...all.map(([lo]) => lo)), Math.max(...all.map(([, hi]) => hi))];
    }
    const curve = solids.edgeCurve(handle);
    if (curve.type === "line") return span([curve.start, curve.end]);
    if (curve.type === "other") return span(Array.from({ length: 257 }, (_, i) => solids.along(handle, i / 256).point));
    const [x, y] = [unit(sub(curve.start, curve.center)), cross(curve.axis, unit(sub(curve.start, curve.center)))];
    const top = Math.atan2(dot(y, direction), dot(x, direction));
    const turns = [0, curve.sweep, ...[top, top + Math.PI].map((angle) => (angle + 2 * TURN) % TURN).filter((angle) => angle < curve.sweep)];
    return span(turns.map((angle) => rotated(curve.start, [curve.center, curve.axis], angle)));
}

// Distance

/** Something to measure to: its nearest point to another, and points to start looking from. */
export interface Measured {
    nearest(point: Vec3): Vec3;
    seeds: readonly Vec3[];
}

export function measured(model: GeometryModel, tid: string): Measured {
    const body = model.bodies.get(tid);
    if (body?.coordSystem !== undefined) {
        const [origin] = body.coordSystem;
        return { nearest: () => origin, seeds: [origin] };
    }
    const parts = partsOf(model, tid);
    const seeds = parts.flatMap(([kind, handle]): Vec3[] => {
        if (kind === "VERTEX") return [model.solids.vertex(handle)];
        if (kind === "EDGE") return [0, 0.25, 0.5, 0.75, 1].map((t) => model.solids.along(handle, t).point);
        return [middleOfFace(model, handle)];
    });
    const solid = body?.shape?.solid;
    return {
        seeds,
        nearest: (point) => {
            if (solid !== undefined && model.solids.holds(solid, point, POINT_TOLERANCE)) return point;
            const found = parts.map(([kind, handle]) => model.solids.nearest(kind, handle, point));
            return found.reduce((a, b) => (norm(sub(b, point)) < norm(sub(a, point)) ? b : a));
        }
    };
}

function middleOfFace(model: GeometryModel, face: number): Vec3 {
    const { points } = model.solids.faceTriangles(face);
    return model.solids.nearest("FACE", face, scale(points.reduce(add), 1 / points.length));
}

/** The nearest points of two things, found by going back and forth between them from each seed until they stop getting nearer. */
export function nearestPoints(a: Measured, b: Measured): [Vec3, Vec3] {
    let best: [Vec3, Vec3] | undefined;
    let least = Infinity;
    for (const seed of [...a.seeds, ...b.seeds]) {
        let from = a.nearest(seed);
        let to = b.nearest(from);
        let away = norm(sub(to, from));
        for (let i = 0; i < 200; i++) {
            const nextFrom = a.nearest(to);
            const nextTo = b.nearest(nextFrom);
            const next = norm(sub(nextTo, nextFrom));
            const settled = away - next < 1e-12;
            [from, to, away] = [nextFrom, nextTo, next];
            if (settled) break;
        }
        if (away < least) [best, least] = [[from, to], away];
        if (least < 1e-12) break;
    }
    if (best === undefined) throw new OperationError("There's nothing to measure between");
    return best;
}

/** How far along an edge the point of it nearest `point` is, from 0 to 1. */
export function parameterAlong(model: GeometryModel, edge: number, point: Vec3): number {
    const curve = model.solids.edgeCurve(edge);
    if (curve.type === "line") return dot(sub(point, curve.start), curve.direction) / norm(sub(curve.end, curve.start));
    if (curve.type === "circle") {
        const from = sub(curve.start, curve.center);
        const to = sub(point, curve.center);
        const angle = (Math.atan2(dot(cross(from, to), curve.axis), dot(from, to)) + TURN) % TURN;
        return angle > curve.sweep + (TURN - curve.sweep) / 2 ? 0 : Math.min(1, angle / curve.sweep);
    }
    const count = 1024;
    const away = Array.from({ length: count + 1 }, (_, i) => norm(sub(model.solids.along(edge, i / count).point, point)));
    return away.indexOf(Math.min(...away)) / count;
}
