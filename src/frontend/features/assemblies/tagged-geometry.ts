/** Finds the edge or the face someone means on a part, and finds it again on the part as it now is. */
import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";
import {
    cross,
    dot,
    norm,
    scale,
    sub,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import { join, type Joined } from "./joined-triangles";
import { circleOf, edgeOf, nearestPiece } from "./measure";

/** What a part is drawn with, in its own axes and meters. */
export interface Drawn {
    /** Three points to a triangle. */
    triangles: Float32Array;
    /** Two points to a piece. */
    edges: ArrayLike<number>;
}

/** Something tagged, and what to draw over it. */
export interface FoundGeometry {
    tag: Omit<TaggedGeometry, "part">;
    /** Two points to a piece, for an edge. */
    lines?: number[];
    /** Three points to a triangle, for a face. */
    triangles?: Float32Array<ArrayBuffer>;
}

/** How far a change can move something for it still to be taken as the same, in meters. */
const SAME_WITHIN = 0.015;
/** The least a face's next triangle can point the same way, as a cosine: a coarse curve's do. */
const SMOOTH = Math.cos(Math.PI / 6);
/** Measuring takes a hexagon as round, for its shaft's middle, but someone tagging one means a side. */
const HEXAGON = 6;
const SAME_WAY = Math.cos(Math.PI / 6);

/** The edge by a point on a part, or else the face it's on. `reach` is how close to an edge counts. */
export function geometryAt(
    point: Vec3,
    drawn: Drawn,
    reach: number
): FoundGeometry | undefined {
    const near = nearestPiece(point, drawn.edges, reach);
    return near ? edgeFrom(near, drawn) : faceFrom(point, drawn);
}

/** The same thing on a part that may have changed; undefined where there's nothing like it nearby. */
export function findTagged(
    { kind, at, normal, radius }: Omit<TaggedGeometry, "part">,
    drawn: Drawn
): FoundGeometry | undefined {
    if (kind === "face") return faceFrom(at, drawn, normal, SAME_WITHIN);
    if (kind === "edge") {
        const near = nearestPiece(at, drawn.edges, SAME_WITHIN);
        const found = near && edgeFrom(near, drawn);
        return found?.tag.kind === "edge" ? found : undefined;
    }
    // Its middle is away from its edge, so every circle is looked at
    let closest: { found: FoundGeometry; away: number } | undefined;
    const seen = new Set<string>();
    for (let piece = 0; piece * 6 < drawn.edges.length; piece++) {
        const from = pointIn(drawn.edges, piece * 6);
        if (Math.abs(apart(from, at) - (radius ?? 0)) > 2 * SAME_WITHIN) {
            continue;
        }
        if (seen.has(from.join())) continue;
        const circle = roundAt(drawn.edges, piece);
        if (!circle) continue;
        circle.pieces.forEach(([each]) => seen.add(each.join()));
        const away =
            apart(circle.middle, at) + Math.abs(circle.radius - (radius ?? 0));
        if (away > SAME_WITHIN || (closest && away >= closest.away)) continue;
        closest = { found: fromCircle(circle), away };
    }
    return closest?.found;
}

function edgeFrom(
    { at, piece }: { at: Vec3; piece: number },
    { edges }: Drawn
): FoundGeometry {
    const circle = roundAt(edges, piece);
    if (circle) return fromCircle(circle);
    return {
        tag: { kind: "edge", at },
        lines: edgeOf(edges, piece).flat(2)
    };
}

function roundAt(edges: ArrayLike<number>, piece: number) {
    const circle = circleOf(edges, piece);
    return circle && circle.pieces.length > HEXAGON ? circle : undefined;
}

function fromCircle({
    middle,
    radius,
    pieces
}: NonNullable<ReturnType<typeof circleOf>>): FoundGeometry {
    return {
        tag: { kind: "circle", at: middle, radius },
        lines: pieces.flat(2)
    };
}

function faceFrom(
    point: Vec3,
    drawn: Drawn,
    normal?: Vec3,
    reach = Infinity
): FoundGeometry | undefined {
    const { triangles } = drawn;
    let nearest: { i: number; away: number; at: Vec3 } | undefined;
    for (let i = 0; i < triangles.length / 9; i++) {
        if (isBeyond(triangles, i * 9, point, nearest?.away ?? reach)) continue;
        const triangle = cornersOf(triangles, i);
        if (normal && dot(facing(triangle), normal) < SAME_WAY) continue;
        const at = closestOn(point, triangle);
        const away = apart(point, at);
        if (away > reach || (nearest && away >= nearest.away)) continue;
        nearest = { i, away, at };
    }
    if (!nearest) return undefined;
    return {
        tag: {
            kind: "face",
            at: nearest.at,
            normal: facing(cornersOf(triangles, nearest.i))
        },
        triangles: faceOf(nearest.i, drawn)
    };
}

function cornersOf(triangles: Float32Array, i: number): [Vec3, Vec3, Vec3] {
    return [
        pointIn(triangles, i * 9),
        pointIn(triangles, i * 9 + 3),
        pointIn(triangles, i * 9 + 6)
    ];
}

/** Whether a triangle is further than `reach` from a point along any axis. */
function isBeyond(
    triangles: Float32Array,
    i: number,
    point: Vec3,
    reach: number
): boolean {
    for (let axis = 0; axis < 3; axis++) {
        const a = triangles[i + axis] - point[axis];
        const b = triangles[i + 3 + axis] - point[axis];
        const c = triangles[i + 6 + axis] - point[axis];
        if (a > reach && b > reach && c > reach) return true;
        if (a < -reach && b < -reach && c < -reach) return true;
    }
    return false;
}

/** Kept with what it's of, since it's slow to work out for a detailed part. */
const knownOf = new WeakMap<
    Drawn,
    { joined: Joined; faces: Map<number, Float32Array<ArrayBuffer>> }
>();

/** The face a triangle is part of. */
function faceOf(first: number, drawn: Drawn): Float32Array<ArrayBuffer> {
    let known = knownOf.get(drawn);
    if (!known) {
        const joined = join(drawn.triangles, drawn.edges);
        known = { joined, faces: new Map() };
        knownOf.set(drawn, known);
    }
    const already = known.faces.get(first);
    if (already) return already;
    const all = smoothWith(first, drawn.triangles, known.joined);
    const face = new Float32Array(all.size * 9);
    let at = 0;
    for (const i of all) {
        face.set(drawn.triangles.subarray(i * 9, i * 9 + 9), at);
        at += 9;
    }
    for (const i of all) known.faces.set(i, face);
    return face;
}

/** The triangles joined to one without a corner or a drawn edge between. */
function smoothWith(
    first: number,
    triangles: Float32Array,
    { beside, isEdge }: Joined
): Set<number> {
    const face = new Set([first]);
    for (const i of face) {
        const way = facing(cornersOf(triangles, i));
        for (let side = 0; side < 3; side++) {
            if (isEdge(i, side)) continue;
            for (const next of beside(i, side)) {
                if (face.has(next)) continue;
                const nextWay = facing(cornersOf(triangles, next));
                if (dot(nextWay, way) > SMOOTH) face.add(next);
            }
        }
    }
    return face;
}

function facing([a, b, c]: [Vec3, Vec3, Vec3]): Vec3 {
    const way = cross(sub(b, a), sub(c, a));
    return scale(way, 1 / (norm(way) || 1));
}

function closestOn(point: Vec3, triangle: [Vec3, Vec3, Vec3]): Vec3 {
    const [a, b, c] = triangle;
    const way = facing(triangle);
    const off = dot(sub(point, a), way);
    const flat = sub(point, scale(way, off));
    const sides: [Vec3, Vec3][] = [
        [a, b],
        [b, c],
        [c, a]
    ];
    const isInside = sides.every(
        ([from, to]) => dot(cross(sub(to, from), sub(flat, from)), way) >= 0
    );
    if (isInside) return flat;
    return nearestPiece(point, sides.flat(2), Infinity)!.at;
}

function pointIn(values: ArrayLike<number>, i: number): Vec3 {
    return [values[i], values[i + 1], values[i + 2]];
}

const apart = (a: Vec3, b: Vec3) => norm(sub(a, b));
