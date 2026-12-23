/**
 * Offsetting some of a solid's faces, as `opOffsetFace` does: their surfaces move, and every edge and vertex around them
 * goes to where the surfaces beside it now meet. The solid keeps its faces, edges and vertices: an offset that would
 * lose one, or needs a new one, is an error. Lengths are in millimeters, as in brepkit's JSON for a solid.
 */

import { atHeight, nearestOn, profileOf, surfaceOf, wallOf, type NurbsCurve, type NurbsSurface, type Wall } from "./spline-walls.ts";
import { add, cross, dot, norm, perpendicular, rotated, scale, sub, unit, type Vec3 } from "./vectors.ts";

/** How near a point is to a surface or curve it's on, in millimeters */
const ON = 1e-6;
/** How far normals turn across an edge that's smooth, in radians */
const SMOOTH = 1e-6;
/** The shortest an edge can be left, in millimeters: Onshape's zero length tolerance */
const SHORTEST = 1e-5;
const TURN = 2 * Math.PI;

interface CircleParams {
    center: Vec3;
    axis: Vec3;
    radius: number;
    xAxis: Vec3;
}

type SurfaceParams =
    | { surfaceType: "plane"; surfaceParams: { normal: Vec3; d: number } }
    | { surfaceType: "cylinder"; surfaceParams: { origin: Vec3; axis: Vec3; radius: number } }
    /** `halfAngle` is from the plane across the axis, which goes from the apex into it */
    | { surfaceType: "cone"; surfaceParams: { apex: Vec3; axis: Vec3; halfAngle: number } }
    | { surfaceType: "sphere"; surfaceParams: { center: Vec3; radius: number } }
    | { surfaceType: "torus"; surfaceParams: { center: Vec3; axis: Vec3; majorRadius: number; minorRadius: number } }
    | { surfaceType: "nurbs"; surfaceParams: NurbsSurface };

/** A face's surface to measure from: a freeform one is a spline wall, or can't be. */
type Surface = Exclude<SurfaceParams, { surfaceType: "nurbs" }> | { surfaceType: "wall"; surfaceParams: Wall } | { surfaceType: "freeform" };

export type BrepFace = SurfaceParams & {
    id: number;
    outerWireEdges: number[];
    outerWireOrientations: boolean[];
    innerWires: { edges: number[]; orientations: boolean[] }[];
};

export interface BrepEdge {
    id: number;
    startVertex: number;
    endVertex: number;
    curveType: string;
    curveParams: unknown;
}

/** What brepkit's `toBrepJson` writes, and `fromBREP` reads */
export interface Brep {
    vertices: { id: number; position: Vec3 }[];
    edges: BrepEdge[];
    faces: BrepFace[];
}

/**
 * An edge's curve: a line through a point; a circle, whose edge goes counterclockwise around its axis; or a spline
 * wall's profile, at a height along it.
 */
type Curve = { type: "line"; point: Vec3; direction: Vec3 } | ({ type: "circle" } & CircleParams) | { type: "profile"; wall: Wall; height: number };

export class OffsetError extends Error {}

const FREEFORM = "Offsetting a freeform face, or one beside it, isn't supported unless it's a spline extruded straight";
const TOO_FAR = "The offset is too large: a face or edge beside it would vanish";

/** How far a point is from a surface, and the way it's farther: its own normal, whichever way its face faces. */
function measured(face: Surface, p: Vec3): { distance: number; normal: Vec3 } {
    switch (face.surfaceType) {
        case "plane": {
            const { normal, d } = face.surfaceParams;
            return { distance: dot(normal, p) - d, normal };
        }
        case "cylinder": {
            const { origin, axis, radius } = face.surfaceParams;
            const { away, out } = fromAxis(origin, axis, p);
            return { distance: away - radius, normal: out };
        }
        case "cone": {
            const { apex, axis, halfAngle } = face.surfaceParams;
            const { away, out, along } = fromAxis(apex, axis, p);
            const [side, back] = [Math.sin(halfAngle), Math.cos(halfAngle)];
            return { distance: away * side - along * back, normal: sub(scale(out, side), scale(axis, back)) };
        }
        case "sphere": {
            const from = sub(p, face.surfaceParams.center);
            return { distance: norm(from) - face.surfaceParams.radius, normal: unit(from) };
        }
        case "torus": {
            const { center, axis, majorRadius, minorRadius } = face.surfaceParams;
            const from = sub(p, add(center, scale(fromAxis(center, axis, p).out, majorRadius)));
            return { distance: norm(from) - minorRadius, normal: unit(from) };
        }
        case "wall":
            return nearestOn(face.surfaceParams, p);
        case "freeform":
            throw new OffsetError(FREEFORM);
    }
}

function surfaceOfFace(face: BrepFace): Surface {
    if (face.surfaceType !== "nurbs") return face;
    const wall = wallOf(face.surfaceParams);
    return wall === undefined ? { surfaceType: "freeform" } : { surfaceType: "wall", surfaceParams: wall };
}

function fromAxis(origin: Vec3, axis: Vec3, p: Vec3): { away: number; out: Vec3; along: number } {
    const from = sub(p, origin);
    const along = dot(from, axis);
    const across = sub(from, scale(axis, along));
    const away = norm(across);
    return { away, out: away > 0 ? scale(across, 1 / away) : perpendicular(axis), along };
}

/** A surface moved `by` along its own normal. */
function moved(face: Surface, by: number): Surface {
    const grown = (radius: number): number => {
        if (radius + by < SHORTEST) throw new OffsetError(TOO_FAR);
        return radius + by;
    };
    switch (face.surfaceType) {
        case "plane":
            return { ...face, surfaceParams: { ...face.surfaceParams, d: face.surfaceParams.d + by } };
        case "cylinder":
            return { ...face, surfaceParams: { ...face.surfaceParams, radius: grown(face.surfaceParams.radius) } };
        case "cone": {
            const { apex, axis, halfAngle } = face.surfaceParams;
            return { ...face, surfaceParams: { ...face.surfaceParams, apex: sub(apex, scale(axis, by / Math.cos(halfAngle))) } };
        }
        case "sphere":
            return { ...face, surfaceParams: { ...face.surfaceParams, radius: grown(face.surfaceParams.radius) } };
        case "torus":
            return { ...face, surfaceParams: { ...face.surfaceParams, minorRadius: grown(face.surfaceParams.minorRadius) } };
        case "wall":
            return { ...face, surfaceParams: { ...face.surfaceParams, offset: by } };
        case "freeform":
            throw new OffsetError(FREEFORM);
    }
}

/** An edge's curve between its ends, from the surfaces beside it, or undefined for one that can't move, or has no length. */
function curveOf(edge: BrepEdge, start: Vec3, end: Vec3, beside: readonly Surface[]): Curve | undefined {
    if (edge.curveType === "circle") return { type: "circle", ...(edge.curveParams as CircleParams) };
    const straight = edge.curveType === "line" || (edge.curveType === "nurbs" && isStraight(edge.curveParams as NurbsCurve));
    if (!straight) return edge.curveType === "nurbs" ? profileBetween(beside) : undefined;
    return norm(sub(end, start)) > 0 ? { type: "line", point: start, direction: unit(sub(end, start)) } : undefined;
}

/** Where a spline wall ends at a flat face straight across it. */
function profileBetween(beside: readonly Surface[]): Curve | undefined {
    const wall = beside.find((surface) => surface.surfaceType === "wall")?.surfaceParams;
    const end = beside.find((surface) => surface.surfaceType === "plane")?.surfaceParams;
    if (wall === undefined || end === undefined) return undefined;
    const facing = dot(end.normal, wall.direction);
    if (Math.abs(facing) < 1 - SMOOTH ** 2) return undefined;
    return { type: "profile", wall, height: (end.d - dot(end.normal, wall.curve.controlPoints[0]!)) / facing };
}

function isStraight({ degree, controlPoints }: NurbsCurve): boolean {
    return degree === 1 && controlPoints.length === 2;
}

function sweepOf({ center, axis }: CircleParams, start: Vec3, end: Vec3): number {
    const turned = angleBetween(center, axis, start, end);
    return turned > 0 ? turned : turned + TURN;
}

/** The angle from one point to another around an axis, from -pi to pi. */
function angleBetween(center: Vec3, axis: Vec3, from: Vec3, to: Vec3): number {
    const [a, b] = [fromAxis(center, axis, from).out, fromAxis(center, axis, to).out];
    return Math.atan2(dot(cross(a, b), axis), dot(a, b));
}

/** Points along an edge, from its start to its end. */
function samples(curve: Exclude<Curve, { type: "profile" }>, start: Vec3, end: Vec3): Vec3[] {
    const parts = [0, 0.25, 0.5, 0.75, 1];
    if (curve.type === "line") return parts.map((t) => add(start, scale(sub(end, start), t)));
    const sweep = sweepOf(curve, start, end);
    return parts.map((t) => rotated(start, [curve.center, curve.axis], sweep * t));
}

function nearest(curve: Curve, p: Vec3): { point: Vec3; direction: Vec3 } {
    if (curve.type === "line") return { point: add(curve.point, scale(curve.direction, dot(sub(p, curve.point), curve.direction))), direction: curve.direction };
    if (curve.type === "profile") {
        const { point, tangent, height } = nearestOn(curve.wall, p);
        return { point: add(point, scale(curve.wall.direction, curve.height - height)), direction: tangent };
    }
    const { out } = fromAxis(curve.center, curve.axis, p);
    return { point: add(curve.center, scale(out, curve.radius)), direction: cross(curve.axis, out) };
}

/** A curve parallel to `curve` (around the same axis, for a circle) through a point. */
function through(curve: Exclude<Curve, { type: "profile" }>, p: Vec3): Curve {
    if (curve.type === "line") return { ...curve, point: p };
    const { away, along } = fromAxis(curve.center, curve.axis, p);
    return { ...curve, center: add(curve.center, scale(curve.axis, along)), radius: away };
}

/** The point nearest `p` on both surfaces. */
function meeting(a: Surface, b: Surface, p: Vec3): Vec3 {
    for (let i = 0; i < 50; i++) {
        const [f, g] = [measured(a, p), measured(b, p)];
        const together = dot(f.normal, g.normal);
        const apart = 1 - together ** 2;
        if (apart < SMOOTH ** 2) break;
        const step = add(
            scale(f.normal, (-f.distance + together * g.distance) / apart),
            scale(g.normal, (-g.distance + together * f.distance) / apart)
        );
        p = add(p, step);
        if (norm(step) < 1e-12) break;
    }
    return p;
}

/** The point on every one of some curves, nearest `p` where they're all the same one. */
function corner(curves: readonly Curve[], p: Vec3): Vec3 {
    for (let i = 0; i < 100; i++) {
        // Least squares on how far it is from each: the sum of (1 - t t') (x - q), over the curves' nearest points q
        const rows: [Vec3, Vec3, Vec3] = [[1e-9, 0, 0], [0, 1e-9, 0], [0, 0, 1e-9]];
        let right: Vec3 = [0, 0, 0];
        for (const curve of curves) {
            const { point, direction } = nearest(curve, p);
            const off = sub(point, p);
            right = add(right, sub(off, scale(direction, dot(off, direction))));
            rows.forEach((row, j) => row.forEach((_, k) => (row[k]! += (j === k ? 1 : 0) - direction[j]! * direction[k]!)));
        }
        const [a, b, c] = rows;
        const size = dot(a, cross(b, c));
        const step = scale(add(add(scale(cross(b, c), right[0]), scale(cross(c, a), right[1])), scale(cross(a, b), right[2])), 1 / size);
        p = add(p, step);
        if (norm(step) < 1e-12) break;
    }
    return p;
}

/**
 * A solid with the faces `moving` offset by `distance` out of it. `outward` is the way out of the solid at a point on a
 * face.
 */
export function offsetFaces(brep: Brep, moving: ReadonlySet<number>, distance: number, outward: (face: number, p: Vec3) => Vec3): Brep {
    const at = new Map(brep.vertices.map(({ id, position }) => [id, position]));
    const beside = new Map<number, BrepFace[]>();
    for (const face of brep.faces) {
        for (const edge of [face.outerWireEdges, ...face.innerWires.map(({ edges }) => edges)].flat()) beside.set(edge, [...(beside.get(edge) ?? []), face]);
    }
    const before = new Map(brep.faces.map((face) => [face.id, surfaceOfFace(face)]));
    const curves = new Map(
        brep.edges.map((edge) => [edge.id, curveOf(edge, at.get(edge.startVertex)!, at.get(edge.endVertex)!, beside.get(edge.id)!.map((face) => before.get(face.id)!))])
    );

    const surfaces = new Map(before);
    for (const face of brep.faces) {
        if (!moving.has(face.id)) continue;
        const p = at.get(brep.edges.find(({ id }) => id === face.outerWireEdges[0])!.startVertex)!;
        surfaces.set(face.id, moved(before.get(face.id)!, distance * Math.sign(dot(measured(before.get(face.id)!, p).normal, outward(face.id, p)))));
    }

    const isMoving = (edge: BrepEdge) => beside.get(edge.id)!.some((face) => moving.has(face.id));
    const placed = new Map<number, Curve | undefined>();
    for (const edge of brep.edges) {
        const curve = curves.get(edge.id);
        const [start, end] = [at.get(edge.startVertex)!, at.get(edge.endVertex)!];
        if (!isMoving(edge) || (curve === undefined && edge.curveType === "line")) {
            placed.set(edge.id, curve);
            continue;
        }
        if (curve === undefined) throw new OffsetError(FREEFORM);
        const [a, b] = beside.get(edge.id) as [BrepFace, BrepFace];
        if (curve.type === "profile") {
            placed.set(edge.id, profileBetween([surfaces.get(a.id)!, surfaces.get(b.id)!]));
            continue;
        }
        const along = samples(curve, start, end);
        const middle = along[2]!;
        const smooth = a === b || along.every((p) => norm(sub(outward(a.id, p), outward(b.id, p))) < SMOOTH);
        if (smooth && moving.has(a.id) !== moving.has(b.id)) throw new OffsetError("A face can't be offset without the ones it goes smoothly into");
        const [first, second] = [surfaces.get(a.id)!, surfaces.get(b.id)!];
        const found = through(curve, smooth ? add(middle, scale(outward(a.id, middle), distance)) : meeting(first, second, middle));
        if (along.map((p) => nearest(found, p).point).some((p) => [first, second].some((surface) => Math.abs(measured(surface, p).distance) > ON))) {
            throw new OffsetError("The offset faces no longer meet along a line or circle");
        }
        placed.set(edge.id, found);
    }

    const around = new Map<number, BrepEdge[]>();
    for (const edge of brep.edges) for (const vertex of new Set([edge.startVertex, edge.endVertex])) around.set(vertex, [...(around.get(vertex) ?? []), edge]);
    const vertices = brep.vertices.map(({ id, position }) => {
        const edges = around.get(id) ?? [];
        if (!edges.some(isMoving)) return { id, position };
        const own = edges.flatMap((edge) => placed.get(edge.id) ?? []);
        if (!own.length) throw new OffsetError("Offsetting a face with no edges isn't supported");
        const found = corner(own, position);
        if (own.some((curve) => norm(sub(nearest(curve, found).point, found)) > ON)) throw new OffsetError("The offset faces no longer meet at a corner");
        if (edges.some((edge) => placed.get(edge.id) === undefined && edge.curveType !== "line") && norm(sub(found, position)) > ON) {
            throw new OffsetError(FREEFORM);
        }
        return { id, position: found };
    });

    const to = new Map(vertices.map(({ id, position }) => [id, position]));
    const walls = rebuiltWalls(brep, placed, curves, at, to);
    const edges = brep.edges.map((edge) => {
        const [old, curve] = [curves.get(edge.id), placed.get(edge.id)];
        if (old === undefined || curve === undefined) return edge;
        if (curve.type === "profile") return { ...edge, curveParams: walls.edges.get(edge.id) ?? edge.curveParams };
        const [was, now] = [at, to].map((each) => [each.get(edge.startVertex)!, each.get(edge.endVertex)!]) as [[Vec3, Vec3], [Vec3, Vec3]];
        if (curve.type === "line") {
            if (dot(sub(now[1], now[0]), curve.direction) < SHORTEST) throw new OffsetError(TOO_FAR);
            return { ...edge, curveType: "line", curveParams: null };
        }
        const { type: _, ...params } = curve;
        if (edge.startVertex !== edge.endVertex) {
            const { center, axis } = old as CircleParams;
            // An arc whose ends pass each other would otherwise be read as the rest of its circle
            const sweep = sweepOf(old as CircleParams, ...was) + angleBetween(center, axis, was[1], now[1]) - angleBetween(center, axis, was[0], now[0]);
            if (sweep * curve.radius < SHORTEST || (TURN - sweep) * curve.radius < SHORTEST) throw new OffsetError(TOO_FAR);
        } else if (curve.radius < SHORTEST) {
            throw new OffsetError(TOO_FAR);
        }
        return { ...edge, curveParams: params };
    });
    const faces = brep.faces.map((face) => {
        const surface = surfaces.get(face.id)!;
        if (surface.surfaceType !== "wall" && surface.surfaceType !== "freeform") return { ...face, ...surface } as BrepFace;
        const wall = walls.faces.get(face.id);
        return wall === undefined ? face : ({ ...face, surfaceParams: wall } as BrepFace);
    });
    return { ...brep, vertices, edges, faces };
}

/** The spline walls whose offset, corners or ends changed, and the splines at their ends, written between their new corners. */
function rebuiltWalls(
    brep: Brep,
    placed: ReadonlyMap<number, Curve | undefined>,
    curves: ReadonlyMap<number, Curve | undefined>,
    at: ReadonlyMap<number, Vec3>,
    to: ReadonlyMap<number, Vec3>
): { faces: Map<number, NurbsSurface>; edges: Map<number, NurbsCurve> } {
    const found = { faces: new Map<number, NurbsSurface>(), edges: new Map<number, NurbsCurve>() };
    const byId = new Map(brep.edges.map((edge) => [edge.id, edge]));
    for (const face of brep.faces) {
        if (face.surfaceType !== "nurbs") continue;
        const edges = face.outerWireEdges.map((id) => byId.get(id)!);
        const changed = edges.some((edge) => placed.get(edge.id) !== curves.get(edge.id) || [edge.startVertex, edge.endVertex].some((vertex) => to.get(vertex) !== at.get(vertex)));
        if (!changed) continue;
        const ends = edges.flatMap((edge) => {
            const curve = placed.get(edge.id);
            return curve?.type === "profile" ? [{ edge, wall: curve.wall, height: curve.height }] : [];
        });
        const [first, second] = ends;
        if (first === undefined || second === undefined || ends.length !== 2 || edges.length !== 4 || face.innerWires.length) throw new OffsetError(FREEFORM);
        const { wall } = first;
        const reach = ({ edge }: typeof first) => [edge.startVertex, edge.endVertex].map((vertex) => [at, to].map((each) => nearestOn(wall, each.get(vertex)!).t) as [number, number]);
        const [start, end] = reach(first) as [[number, number], [number, number]];
        if ((start[0] - end[0]) * (start[1] - end[1]) <= 0) throw new OffsetError(TOO_FAR);
        const profile = profileOf(wall, Math.min(start[1], end[1]), Math.max(start[1], end[1]));
        if (profile === undefined) throw new OffsetError(TOO_FAR);
        const [low, high] = [first.height, second.height].sort((a, b) => a - b) as [number, number];
        found.faces.set(face.id, surfaceOf(wall, profile, low, high));
        for (const each of ends) {
            const [from, until] = reach(each) as [[number, number], [number, number]];
            found.edges.set(each.edge.id, atHeight(profile, wall.direction, each.height, from[1] > until[1]));
        }
    }
    return found;
}
