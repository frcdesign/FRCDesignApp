import {
    add,
    dot,
    norm,
    scale,
    sub,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";

/** The furthest apart two ends of one edge are drawn, in meters. */
const SAME = 2e-6;
/** The furthest a circle's drawn pieces turn from one to the next, in radians: a hexagon's, whose middle is a shaft's. */
const MOST_TURN = Math.PI / 3 + 0.01;
/** The furthest an edge turns and is still one edge, in radians. */
const MOST_BEND = Math.PI / 5;
/** The most pieces a circle's drawn in. */
const MOST_PIECES = 500;

/**
 * What someone means by a point on a part: the middle of a hole whose edge it's by, or else that edge's nearest corner or
 * point. `edges` are the part's, two points each, and `reach` is how close counts.
 */
export function measuredAt(
    point: Vec3,
    edges: ArrayLike<number>,
    reach: number
): Vec3 {
    const nearest = nearestPiece(point, edges, reach);
    if (!nearest) return point;
    const circle = circleOf(edges, nearest.piece);
    if (circle) return circle.middle;
    const corner = [
        start(edges, nearest.piece),
        end(edges, nearest.piece)
    ].reduce((a, b) => (apart(point, b) < apart(point, a) ? b : a));
    return apart(point, corner) <= reach ? corner : nearest.at;
}

/** How far apart two points are, and along each axis. */
export function lengthsBetween(a: Vec3, b: Vec3) {
    const [x, y, z] = sub(b, a).map(Math.abs);
    return { straight: apart(a, b), x, y, z };
}

/** The piece of an edge that's closest to a point, within `reach`. */
export function nearestPiece(
    point: Vec3,
    edges: ArrayLike<number>,
    reach: number
): { at: Vec3; piece: number } | undefined {
    let nearest: { at: Vec3; piece: number; away: number } | undefined;
    for (let piece = 0; piece * 6 < edges.length; piece++) {
        if (isBeyond(edges, piece * 6, point, nearest?.away ?? reach)) continue;
        const at = closest(point, start(edges, piece), end(edges, piece));
        const away = apart(point, at);
        if (away > reach || (nearest && away >= nearest.away)) continue;
        nearest = { at, piece, away };
    }
    return nearest;
}

/** Whether a piece is further than `reach` from a point along any axis. */
function isBeyond(
    edges: ArrayLike<number>,
    i: number,
    point: Vec3,
    reach: number
): boolean {
    for (let axis = 0; axis < 3; axis++) {
        const a = edges[i + axis] - point[axis];
        const b = edges[i + 3 + axis] - point[axis];
        if ((a > reach && b > reach) || (a < -reach && b < -reach)) return true;
    }
    return false;
}

export interface Circle {
    middle: Vec3;
    radius: number;
    pieces: [Vec3, Vec3][];
}

/** The circle a piece of an edge is part of, if following it comes all the way around one. */
export function circleOf(
    edges: ArrayLike<number>,
    piece: number
): Circle | undefined {
    const first = start(edges, piece);
    const round: [Vec3, Vec3][] = [[first, end(edges, piece)]];
    while (apart(round.at(-1)![1], first) > SAME) {
        const next = nextPiece(edges, round.at(-1)!);
        if (!next || round.length === MOST_PIECES) return undefined;
        round.push(next);
    }
    // Every piece counts, since each end is rounded too far to find a small circle by three
    const length = round.reduce((sum, ends) => sum + apart(...ends), 0);
    const middle = round.reduce<Vec3>(
        (sum, [a, b]) => add(sum, scale(add(a, b), apart(a, b) / 2 / length)),
        [0, 0, 0]
    );
    const radii = round.map(([a]) => apart(a, middle));
    const uneven = Math.max(...radii) - Math.min(...radii);
    return uneven < Math.max(5 * SAME, radii[0] / 200)
        ? { middle, radius: radii[0], pieces: round }
        : undefined;
}

/** The edge a piece is part of: all of a curve, whose pieces are about as long as each other. */
export function edgeOf(
    edges: ArrayLike<number>,
    piece: number
): [Vec3, Vec3][] {
    const [a, b] = [start(edges, piece), end(edges, piece)];
    const length = apart(a, b);
    const follow = (from: Vec3, to: Vec3) => {
        const found: [Vec3, Vec3][] = [];
        let last: [Vec3, Vec3] = [from, to];
        while (found.length < MOST_PIECES) {
            const next = nextPiece(edges, last, MOST_BEND);
            const ratio = next && apart(...next) / length;
            if (!next || !ratio || ratio > 1.5 || ratio < 1 / 1.5) break;
            found.push(next);
            last = next;
        }
        return found;
    };
    return [[a, b], ...follow(a, b), ...follow(b, a)];
}

/** The piece that goes on the straightest from another's end, unless it turns a corner. */
function nextPiece(
    edges: ArrayLike<number>,
    [from, to]: [Vec3, Vec3],
    mostTurn = MOST_TURN
): [Vec3, Vec3] | undefined {
    let next: [Vec3, Vec3] | undefined;
    let straightest = Math.cos(mostTurn);
    for (const piece of endingNear(edges, to)) {
        const ends = [start(edges, piece), end(edges, piece)];
        const near = ends.findIndex((each) => apart(each, to) < SAME);
        if (near < 0) continue;
        const far = ends[1 - near];
        const along = [sub(to, from), sub(far, to)];
        const straight =
            dot(along[0], along[1]) / norm(along[0]) / norm(along[1]);
        if (!(straight > straightest)) continue;
        straightest = straight;
        next = [to, far];
    }
    return next;
}

/** Wider than two ends of one edge are apart, in meters. */
const CELL = 1e-4;
const cellOf = (point: number[]) =>
    point.map((each) => Math.floor(each / CELL)).join();
const endsByCell = new WeakMap<object, Map<string, number[]>>();

/** The pieces with an end by a point, in order, and maybe some others. */
function endingNear(edges: ArrayLike<number>, point: Vec3): number[] {
    let cells = endsByCell.get(edges);
    if (!cells) {
        cells = new Map();
        for (let piece = 0; piece * 6 < edges.length; piece++) {
            for (const each of [start(edges, piece), end(edges, piece)]) {
                const cell = cellOf(each);
                const there = cells.get(cell);
                if (!there) cells.set(cell, [piece]);
                else if (there.at(-1) !== piece) there.push(piece);
            }
        }
        endsByCell.set(edges, cells);
    }
    const found = new Set<number>();
    // The other end can be just across a side of the cell
    for (const x of [-SAME, SAME]) {
        for (const y of [-SAME, SAME]) {
            for (const z of [-SAME, SAME]) {
                const near = cellOf([point[0] + x, point[1] + y, point[2] + z]);
                cells.get(near)?.forEach((piece) => found.add(piece));
            }
        }
    }
    return [...found].sort((a, b) => a - b);
}

function closest(point: Vec3, a: Vec3, b: Vec3): Vec3 {
    const along = sub(b, a);
    const length = dot(along, along);
    const part = length && dot(sub(point, a), along) / length;
    return add(a, scale(along, Math.max(0, Math.min(1, part))));
}

const vectorAt = (values: ArrayLike<number>, i: number): Vec3 => [
    values[i],
    values[i + 1],
    values[i + 2]
];
const start = (edges: ArrayLike<number>, piece: number) =>
    vectorAt(edges, piece * 6);
const end = (edges: ArrayLike<number>, piece: number) =>
    vectorAt(edges, piece * 6 + 3);
const apart = (a: Vec3, b: Vec3) => norm(sub(a, b));
