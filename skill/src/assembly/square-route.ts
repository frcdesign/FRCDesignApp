/** Routes a stretch of wire in straight runs along a robot's or a part's axes, with square corners rounded to how far the wire bends. */
import {
    add,
    cross,
    dot,
    norm,
    scale,
    sub,
    unit,
    type Vec3,
    WORLD
} from "./frames.ts";
import { lengthOfLine, roundedCorner } from "./motion.ts";

/** Where a wire is, and which way it goes. */
export interface Heading {
    at: Vec3;
    along: Vec3;
}

/** How a stretch turns, so that every wire of a bundle, and both conductors of a pair, turn alike. */
interface Shape {
    axes: Vec3[];
    /**
     * Which axes it runs along, in order, or two at once, at 45° between them. What it goes along the others is taken
     * up on the longest.
     */
    order: number[][];
    /** How far it goes straight out of its start and into its end, in millimeters. */
    out: number;
    into: number;
    bend: number;
}

export type SquareRoute = (from: Heading, to: Heading) => Vec3[] | undefined;

const PAIRS = [
    [0, 1],
    [0, 2],
    [1, 2]
];
/** Every order of every choice of the three axes, and of one or two with a way between two. */
const ORDERS = [0, 1, 2]
    .reduce<
        number[][][]
    >((orders) => [[], ...[0, 1, 2].flatMap((axis) => orders.filter((order) => !order.some(([each]) => each === axis)).map((order) => [[axis], ...order]))], [[]])
    .flatMap((order) =>
        order.length > 2
            ? [order]
            : [
                  order,
                  ...PAIRS.flatMap((pair) =>
                      [...order, pair].map((_, i) =>
                          order.toSpliced(i, 0, pair)
                      )
                  )
              ]
    );
/** How much tighter it may bend where there's no room, the widest first. */
const TIGHTER = [1, 0.7];
/** The sharpest corner it turns, as a cosine, so that it never doubles back. */
const SHARPEST = -0.2;
const BEND_STEP = Math.PI / 18;
/** What a corner is worth in length, for how wide it bends. */
const CORNER_COST = 1;
/** What going across the axes is worth, for how far it goes. */
const SLANT_COST = 4;
/** The same, for going at 45° between two of them. */
const DIAGONAL_COST = 1;
/** What following a part's axes is worth rather than the robot's. */
const TURNED_COST = 1.1;
/** How much longer than the direct way it may be, and for how wide it bends. */
const MOST_LONGER = 1.8;
const MOST_EXTRA = 4;

/** Square ways from one end to the other, the neatest first, and those that bend tighter last. */
export function* squareRoutes(
    from: Heading,
    to: Heading,
    bend: number,
    direct: number
): Generator<SquareRoute> {
    const most = direct * MOST_LONGER + bend * MOST_EXTRA;
    for (const tighter of TIGHTER) {
        const found = shapesBetween(from, to, bend * tighter)
            .flatMap((shape) => {
                const corners = cornersOf(shape, from, to);
                if (!corners || lengthOfLine(corners) > most * 1.3) return [];
                const line = rounded(corners, shape.bend);
                if (!line || lengthOfLine(line) > most) return [];
                return [{ shape, cost: costOf(shape, corners, line) }];
            })
            .sort((a, b) => a.cost - b.cost);
        for (const { shape } of found) {
            yield (start, end) => {
                const corners = cornersOf(shape, start, end);
                return corners && rounded(corners, shape.bend);
            };
        }
    }
}

function shapesBetween(from: Heading, to: Heading, bend: number): Shape[] {
    const gap = sub(to.at, from.at);
    const reaches = (along: Vec3) => {
        const ahead = dot(gap, along);
        return [
            undefined,
            ...[ahead / 2, ahead - bend, ahead].filter((each) => each > bend)
        ];
    };
    /** As little as its first corner takes: one at 45° takes less. */
    const least = (step?: number[]) =>
        bend * (step && step.length > 1 ? Math.tan(Math.PI / 8) : 1);
    const over = sub(gap, scale(from.along, dot(gap, from.along)));
    const frames = [
        [WORLD.x, WORLD.y, WORLD.z],
        // One step over to an end beside it, where that's too short for two square corners
        ...(norm(over) > 0.01 && norm(over) < 2 * bend
            ? [[from.along, unit(over), unit(cross(from.along, over))]]
            : []),
        axesAlong(from.along),
        axesAlong(to.along)
    ].filter(
        (axes, i, all) => !all.slice(0, i).some((other) => isSame(axes, other))
    );
    return frames.flatMap((axes) =>
        reaches(from.along).flatMap((out) =>
            reaches(to.along).flatMap((into) =>
                ORDERS.map((order) => ({
                    axes,
                    order,
                    out: out ?? least(order[0]),
                    into: into ?? least(order.at(-1)),
                    bend
                }))
            )
        )
    );
}

/** A direction, across it and level, and the way up across both. */
function axesAlong(along: Vec3): Vec3[] {
    const level = cross(WORLD.z, along);
    const across = norm(level) > 0.05 ? unit(level) : WORLD.x;
    const up = unit(cross(along, across));
    return [along, unit(cross(up, along)), up];
}

function isSame(axes: Vec3[], others: Vec3[]): boolean {
    return axes.every((axis) =>
        others.some((other) => Math.abs(dot(axis, other)) > 0.9999)
    );
}

function cornersOf(
    { axes, order, out, into }: Shape,
    from: Heading,
    to: Heading
): Vec3[] | undefined {
    const first = add(from.at, scale(from.along, out));
    const last = sub(to.at, scale(to.along, into));
    const gap = sub(last, first);
    const left = axes.map((axis) => dot(gap, axis));
    const taken = order.map((step) => {
        if (step.length < 2) return 0;
        const each = Math.min(...step.map((axis) => Math.abs(left[axis])));
        for (const axis of step) left[axis] -= Math.sign(left[axis]) * each;
        return each;
    });
    const moves = order.map((step, i) =>
        step.length < 2
            ? scale(axes[step[0]], left[step[0]])
            : step.reduce<Vec3>(
                  (sum, axis) =>
                      add(
                          sum,
                          scale(
                              axes[axis],
                              Math.sign(dot(gap, axes[axis])) * taken[i]
                          )
                      ),
                  [0, 0, 0]
              )
    );
    const rest = moves.reduce<Vec3>((over, move) => sub(over, move), gap);
    const longest = moves.reduce(
        (best, move, i) => (norm(move) > norm(moves[best]) ? i : best),
        0
    );
    const points = [from.at, first];
    for (const [i, move] of moves.entries()) {
        const whole = i === longest ? add(move, rest) : move;
        points.push(add(points.at(-1)!, whole));
    }
    points.push(last, to.at);
    const corners: Vec3[] = [];
    for (const point of points) {
        const before = corners.at(-1);
        if (before && norm(sub(point, before)) < 0.01) continue;
        const earlier = corners.at(-2);
        if (before && earlier) {
            const turn = dot(
                unit(sub(before, earlier)),
                unit(sub(point, before))
            );
            if (turn < SHARPEST) return undefined;
            if (turn > 0.999999) corners.pop();
        }
        corners.push(point);
    }
    if (corners.length < 2) return undefined;
    // An end may have been too close to the next corner to be one of its own
    const isAlong = (a: Vec3, b: Vec3, along: Vec3) =>
        dot(unit(sub(b, a)), along) > 0.9999;
    return isAlong(corners[0], corners[1], from.along) &&
        isAlong(corners.at(-2)!, corners.at(-1)!, to.along)
        ? corners
        : undefined;
}

/** A line through corners, each rounded to `bend`, if there's room for them all. */
function rounded(corners: Vec3[], bend: number): Vec3[] | undefined {
    const runs = corners
        .slice(1)
        .map((corner, i) => sub(corner, corners[i]))
        .map((run) => ({ way: unit(run), size: norm(run) }));
    const turns = runs
        .slice(1)
        .map(({ way }, i) =>
            Math.acos(Math.max(-1, Math.min(1, dot(way, runs[i].way))))
        );
    const taken = [0, ...turns.map((turn) => bend * Math.tan(turn / 2)), 0];
    if (runs.some(({ size }, i) => size < taken[i] + taken[i + 1] - 0.01)) {
        return undefined;
    }
    const line = [corners[0]];
    turns.forEach((turn, i) => {
        const [into, out] = [runs[i].way, runs[i + 1].way];
        const room = taken[i + 1];
        const at = roundedCorner(corners[i + 1], into, out, bend, room);
        const steps = Math.max(1, Math.ceil(turn / BEND_STEP));
        for (let step = 0; step <= steps; step++) line.push(at(step / steps));
    });
    line.push(corners.at(-1)!);
    return line.filter(
        (point, i) => !i || norm(sub(point, line[i - 1])) > 1e-4
    );
}

function costOf({ axes, bend }: Shape, corners: Vec3[], line: Vec3[]): number {
    let slant = 0;
    corners.slice(1).forEach((corner, i) => {
        const run = sub(corner, corners[i]);
        const [across, less, most] = axes
            .map((axis) => Math.abs(dot(run, axis)))
            .sort((a, b) => a - b);
        const isDiagonal = across < 0.01 && most - less < 0.01;
        slant +=
            Math.hypot(across, less) *
            (isDiagonal ? DIAGONAL_COST : SLANT_COST);
    });
    const isTurned = !isSame(axes, [WORLD.x, WORLD.y, WORLD.z]);
    return (
        (lengthOfLine(line) +
            (corners.length - 2) * bend * CORNER_COST +
            slant) *
        (isTurned ? TURNED_COST : 1)
    );
}
