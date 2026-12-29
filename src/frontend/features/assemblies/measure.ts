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
    let nearest: { at: Vec3; piece: number; away: number } | undefined;
    for (let piece = 0; piece * 6 < edges.length; piece++) {
        const at = closest(point, start(edges, piece), end(edges, piece));
        const away = apart(point, at);
        if (away > reach || (nearest && away >= nearest.away)) continue;
        nearest = { at, piece, away };
    }
    if (!nearest) return point;
    const middle = middleOf(edges, nearest.piece);
    if (middle) return middle;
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

/** The middle of the circle a piece of an edge is part of, if following it comes all the way around one. */
function middleOf(edges: ArrayLike<number>, piece: number): Vec3 | undefined {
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
    return uneven < Math.max(5 * SAME, radii[0] / 200) ? middle : undefined;
}

/** The piece that goes on the straightest from another's end, unless it turns a corner. */
function nextPiece(
    edges: ArrayLike<number>,
    [from, to]: [Vec3, Vec3]
): [Vec3, Vec3] | undefined {
    let next: [Vec3, Vec3] | undefined;
    let straightest = Math.cos(MOST_TURN);
    for (let piece = 0; piece * 6 < edges.length; piece++) {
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
