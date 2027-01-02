/** Finds the edge or the face someone means on a part, and finds it again on the part as it now is. */
import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";
import {
    add,
    cross,
    dot,
    norm,
    scale,
    sub,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import { join, type Joined } from "./joined-triangles";
import { type Circle, circleOf, edgeOf, nearestPiece } from "./measure";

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
    /** Two points to a piece, for an edge, or around the wall of a hole. */
    lines?: number[];
    /** Three points to a triangle, for a face. The same one each time it's found on a part. */
    triangles?: Float32Array<ArrayBuffer>;
    /** How far through a hole or pocket goes, for its wall. */
    depth?: number;
}

/** How far a change can move something for it still to be taken as the same, in meters. */
const SAME_WITHIN = 0.015;
/** The least a face's next triangle can point the same way, as a cosine: a coarse curve's do. */
const SMOOTH = Math.cos(Math.PI / 6);
/** Measuring takes a hexagon as round, for its shaft's middle, but someone tagging one means a side. */
const HEXAGON = 6;
const SAME_WAY = Math.cos(Math.PI / 6);
/** The most a hole's wall can lean from the way through it, as a sine. */
const UPRIGHT = 0.02;
/** The least two triangles turn from each other to bend, as a cosine. */
const FLAT = Math.cos(Math.PI / 180);
/** The furthest a hole's wall turns at a corner, in radians: a sharp triangle's do 120 degrees. */
const MOST_CORNER = (Math.PI * 5) / 6;
/** How many ways through a hole to try. */
const MOST_WAYS = 4;
/** Points this close are one, in meters. */
const SAME_POINT = 1e-5;

/**
 * The edge by a point on a part, or else the face it's on. `reach` is how close to an edge counts, and `triangle` which one the
 * point is on, where that's known.
 */
export function geometryAt(
    point: Vec3,
    drawn: Drawn,
    reach: number,
    triangle?: number
): FoundGeometry | undefined {
    const face = triangle === undefined ? undefined : faceOf(triangle, drawn);
    // Most of a thin wall would be by one of its edges
    const near = nearestPiece(
        point,
        drawn.edges,
        Math.min(reach, (face?.height ?? Infinity) / 4)
    );
    if (near) return edgeFrom(near, drawn);
    return triangle === undefined
        ? faceFrom(point, drawn)
        : faceWith(triangle, point, drawn);
}

/** The hole or pocket someone looks through, and how far from its wall, for a line that misses the part. */
export function holeAround(
    from: Vec3,
    way: Vec3,
    drawn: Drawn
): { found: FoundGeometry; away: number } | undefined {
    const { triangles, edges } = drawn;
    const flat = flattener(from, way);
    let away = Infinity;
    let nearest: number[] = [];
    for (let i = 0; i < triangles.length; i += 9) {
        const each = Math.min(
            flat(triangles, i, i + 3),
            flat(triangles, i + 3, i + 6),
            flat(triangles, i + 6, i)
        );
        if (each > away + SAME_POINT) continue;
        if (each < away - SAME_POINT) nearest = [];
        away = Math.min(away, each);
        nearest.push(i / 9);
    }
    for (const i of nearest) {
        const corners = cornersOf(triangles, i);
        const off = sub(from, corners[0]);
        const isFacing = dot(facing(corners), off) > 0;
        const { height } = faceOf(i, drawn);
        if (!isFacing || !height) continue;
        const circle = rimAround(from, way, away + SAME_WITHIN, height, edges);
        const found = circle
            ? fromCircle(circle)
            : faceWith(i, middleOf(corners), drawn);
        return { found, away };
    }
    return undefined;
}

/** The nearer end of a round hole that a line goes through, whose edge the line is within `reach` of. */
function rimAround(
    from: Vec3,
    way: Vec3,
    reach: number,
    height: number,
    edges: ArrayLike<number>
): Circle | undefined {
    const flat = flattener(from, way);
    let piece: number | undefined;
    let closest = reach;
    for (let i = 0; i < edges.length; i += 6) {
        const each = flat(edges, i, i + 3);
        if (each >= closest) continue;
        closest = each;
        piece = i / 6;
    }
    const first = piece === undefined ? undefined : roundAt(edges, piece);
    const isAround = ({ middle, radius }: Circle) =>
        apartAcross(middle, from, way) < radius;
    if (!first || !isAround(first)) return undefined;
    const { middle, radius } = first;
    const seen = new Set(first.pieces.map(([each]) => each.join()));
    let nearest = first;
    for (let i = 0; i < edges.length; i += 6) {
        const start = pointIn(edges, i);
        const away = apart(start, middle);
        if (away > height + radius || away < radius || seen.has(start.join())) {
            continue;
        }
        const next = roundAt(edges, i / 6);
        next?.pieces.forEach(([each]) => seen.add(each.join()));
        if (!next || Math.abs(next.radius - radius) > radius / 100) continue;
        const isNearer = dot(sub(next.middle, nearest.middle), way) < 0;
        const isSameHole = apart(next.middle, middle) < height + SAME_POINT;
        if (isNearer && isSameHole && isAround(next)) nearest = next;
    }
    return nearest;
}

/** Whether two things found on a part are the same edge or face of it. */
export function isSameGeometry(a: FoundGeometry, b: FoundGeometry): boolean {
    if (a.tag.kind !== b.tag.kind) return false;
    if (a.triangles) return a.triangles === b.triangles;
    const piece = (b.lines ?? []).slice(0, 6);
    const middle = scale(add(pointIn(piece, 0), pointIn(piece, 3)), 0.5);
    return nearestPiece(middle, a.lines ?? [], SAME_POINT) !== undefined;
}

/** The same thing on a part that may have changed; undefined where there's nothing like it nearby. */
export function findTagged(
    { kind, at, normal, radius }: Omit<TaggedGeometry, "part">,
    drawn: Drawn
): FoundGeometry | undefined {
    // Drawn by the viewer, as neither is on the part itself
    if (kind === "tie" || kind === "path") return undefined;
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
        if (isBeyond(triangles, i * 9, point, reach)) continue;
        const triangle = cornersOf(triangles, i);
        if (normal && dot(facing(triangle), normal) < SAME_WAY) continue;
        const at = closestOn(point, triangle);
        const away = apart(point, at);
        if (away > reach || (nearest && away >= nearest.away)) continue;
        nearest = { i, away, at };
    }
    return nearest && faceWith(nearest.i, nearest.at, drawn);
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

interface Solid {
    triangles: Float32Array;
    /** Which way each triangle faces. */
    ways: Float32Array;
}

interface Face {
    triangles: Float32Array<ArrayBuffer>;
    /** How far through a hole or pocket goes, for all of its wall, and what's around the wall's ends. */
    height?: number;
    lines?: number[];
}

interface Known {
    joined: Joined;
    solid: Solid;
    faces: Map<number, Face>;
}

/** Kept with what it's of, since a part's looked at again and again. */
const knownOf = new WeakMap<Drawn, Known>();

/** The face a triangle is part of, or all of the wall of the hole or pocket it's in. */
function faceOf(first: number, drawn: Drawn): Face {
    let known = knownOf.get(drawn);
    if (!known) {
        const joined = join(drawn.triangles, drawn.edges);
        known = { joined, solid: solidOf(drawn.triangles), faces: new Map() };
        knownOf.set(drawn, known);
    }
    const { joined, solid, faces } = known;
    const already = faces.get(first);
    if (already) return already;
    const flat = smoothWith(first, solid, joined);
    const wall = wallWith(first, flat, solid, joined);
    const all = wall?.all ?? flat;
    const triangles = new Float32Array(all.size * 9);
    let at = 0;
    for (const i of all) {
        triangles.set(drawn.triangles.subarray(i * 9, i * 9 + 9), at);
        at += 9;
    }
    const face = { triangles, height: wall?.height, lines: wall?.lines };
    for (const i of all) faces.set(i, face);
    return face;
}

function solidOf(triangles: Float32Array): Solid {
    const ways = new Float32Array(triangles.length / 3);
    for (let i = 0; i * 3 < ways.length; i++) {
        ways.set(facing(cornersOf(triangles, i)), i * 3);
    }
    return { triangles, ways };
}

const wayOf = ({ ways }: Solid, i: number) => pointIn(ways, i * 3);

/** The triangles joined to one without a corner or a drawn edge between. */
function smoothWith(
    first: number,
    solid: Solid,
    { beside, isEdge }: Joined
): Set<number> {
    const face = new Set([first]);
    for (const i of face) {
        const way = wayOf(solid, i);
        for (let side = 0; side < 3; side++) {
            if (isEdge(i, side)) continue;
            for (const next of beside(i, side)) {
                if (face.has(next)) continue;
                const nextWay = wayOf(solid, next);
                if (dot(nextWay, way) > SMOOTH) face.add(next);
            }
        }
    }
    return face;
}

interface Wall {
    all: Set<number>;
    height: number;
    lines: number[];
}

/** The wall all around the hole or pocket that a face is in, over its corners and the edges drawn down it. */
function wallWith(
    first: number,
    face: Set<number>,
    solid: Solid,
    joined: Joined
): Wall | undefined {
    const way = wayOf(solid, first);
    const tried: Vec3[] = [];
    for (const i of face) {
        for (let side = 0; side < 3; side++) {
            const isBend = joined
                .beside(i, side)
                .some((next) => bendAt(solid, i, next) > 0);
            if (!isBend) continue;
            const corners = cornersOf(solid.triangles, i);
            const along = sub(corners[(side + 1) % 3], corners[side]);
            const through = scale(along, 1 / (norm(along) || 1));
            if (Math.abs(dot(through, way)) > UPRIGHT) continue;
            if (tried.some((each) => Math.abs(dot(each, through)) > FLAT)) {
                continue;
            }
            const wall = wallAlong(through, first, solid, joined);
            if (wall) return wall;
            tried.push(through);
            if (tried.length === MOST_WAYS) return undefined;
        }
    }
    return undefined;
}

/** How far two triangles beside each other turn to face each other, in radians; under 0 where they turn away. */
function bendAt(solid: Solid, i: number, next: number): number {
    const way = wayOf(solid, i);
    const cosine = dot(way, wayOf(solid, next));
    if (cosine > FLAT) return 0;
    const turn = Math.acos(Math.max(-1, cosine));
    const off = sub(
        middleOf(cornersOf(solid.triangles, next)),
        middleOf(cornersOf(solid.triangles, i))
    );
    return dot(off, way) > 0 ? turn : -turn;
}

function wallAlong(
    through: Vec3,
    first: number,
    solid: Solid,
    { beside }: Joined
): Wall | undefined {
    const all = new Set([first]);
    const lines: number[] = [];
    const right = wayOf(solid, first);
    const up = cross(through, right);
    const angles: number[] = [];
    let turned = 0;
    let [low, high] = [Infinity, -Infinity];
    for (const i of all) {
        const corners = cornersOf(solid.triangles, i);
        const way = wayOf(solid, i);
        angles.push(Math.atan2(dot(way, up), dot(way, right)));
        for (const corner of corners) {
            low = Math.min(low, dot(corner, through));
            high = Math.max(high, dot(corner, through));
        }
        for (let side = 0; side < 3; side++) {
            let isInside = false;
            for (const next of beside(i, side)) {
                const nextWay = wayOf(solid, next);
                if (Math.abs(dot(nextWay, through)) > UPRIGHT) continue;
                const bend = bendAt(solid, i, next);
                const isCorner = bend < 0 && dot(nextWay, way) < SMOOTH;
                if (isCorner || bend > MOST_CORNER) continue;
                turned += bend;
                all.add(next);
                isInside = true;
            }
            if (!isInside) {
                lines.push(...corners[side], ...corners[(side + 1) % 3]);
            }
        }
    }
    angles.sort((a, b) => a - b);
    const isAllAround = angles.every((angle, i) => {
        const next = angles[i + 1] ?? angles[0] + 2 * Math.PI;
        return next - angle < MOST_CORNER;
    });
    return isAllAround && turned > 0
        ? { all, height: high - low, lines }
        : undefined;
}

function faceWith(first: number, at: Vec3, drawn: Drawn): FoundGeometry {
    const { triangles, lines, height } = faceOf(first, drawn);
    const normal = facing(cornersOf(drawn.triangles, first));
    return {
        tag: { kind: "face", at, normal },
        triangles,
        lines,
        depth: height
    };
}

const middleOf = ([a, b, c]: [Vec3, Vec3, Vec3]) =>
    scale(add(add(a, b), c), 1 / 3);

/** How far a line is from a piece between two points, seen along the line. */
function flattener(from: Vec3, way: Vec3) {
    const [right, up] = across(way);
    const [fromX, fromY] = [dot(from, right), dot(from, up)];
    return (values: ArrayLike<number>, a: number, b: number): number => {
        const x = alongAt(values, a, right) - fromX;
        const y = alongAt(values, a, up) - fromY;
        const overX = alongAt(values, b, right) - fromX - x;
        const overY = alongAt(values, b, up) - fromY - y;
        const length = overX * overX + overY * overY;
        const part = length ? -(x * overX + y * overY) / length : 0;
        const at = Math.max(0, Math.min(1, part));
        return Math.sqrt((x + overX * at) ** 2 + (y + overY * at) ** 2);
    };
}

const alongAt = (values: ArrayLike<number>, i: number, way: Vec3) =>
    values[i] * way[0] + values[i + 1] * way[1] + values[i + 2] * way[2];

function across(way: Vec3): [Vec3, Vec3] {
    const other: Vec3 = Math.abs(way[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const right = cross(way, other);
    const unit = scale(right, 1 / norm(right));
    return [unit, cross(way, unit)];
}

function apartAcross(point: Vec3, from: Vec3, way: Vec3): number {
    const off = sub(point, from);
    return norm(sub(off, scale(way, dot(off, way))));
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
