/** What someone measures: an edge, a face or a whole part, and how two of them are from each other. */
import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";
import {
    add,
    cross,
    dot,
    norm,
    scale,
    sub,
    unit,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import {
    furthestBetween,
    nearestBetween,
    type Shape,
    type Span
} from "./shape-distance";

/** Where it is on the robot, in meters. */
export interface Measured {
    part: string;
    /** Which edge or face, or none for the whole part. */
    tag?: TaggedGeometry;
    shape: Shape;
    round?: Round;
    /** How far through a hole or pocket goes. */
    depth?: number;
}

export interface Round {
    middle: Vec3;
    /** The way through it, 1 long. */
    axis: Vec3;
    radius: number;
}

/** How two things are from each other, each from the first to the second. */
export interface Distances {
    /** Between two round things: straight across, if they go the same way. */
    centers?: Span;
    least: Span;
    most: Span;
}

/** What one thing's own size is, in meters. */
export interface Sizes {
    length?: number;
    diameter?: number;
    depth?: number;
    area?: number;
    /** How big it is along x, y and z. */
    box: Vec3;
}

/** How many sides a circle's measured with, since it's drawn with few enough to be out by a hair. */
const SIDES = 720;
/** The most a round thing's drawn corners are out by, of its radius, and in meters. */
const UNEVEN = 0.002;
const ROUNDING = 5e-6;
/** The fewest sides that are a circle rather than a hexagon. */
const FEWEST_SIDES = 7;
/** The least of a cylinder that's there, for the rest to be cut out by nothing. */
const MOST_OF_IT = 0.95;
/** Two ways are the same within this, as a sine. */
const SAME_WAY = 0.001;

/** An edge or face, from its pieces or triangles. */
export function measuredFrom(
    part: string,
    points: Float64Array,
    found?: { tag: TaggedGeometry; depth?: number }
): Measured {
    const { tag, depth } = found ?? {};
    const corners = tag && tag.kind !== "face" ? 2 : 3;
    const shape: Shape = { points, corners };
    if (tag?.kind === "circle") {
        const round = circleIn(points);
        return { part, tag, shape: ringOf(round), round };
    }
    const cylinder = tag && corners === 3 ? cylinderIn(points) : undefined;
    if (!cylinder) return { part, tag, shape, depth };
    const { round, low, high } = cylinder;
    const whole = tubeOf(round, low, high);
    const isWhole = areaOf(shape) > areaOf(whole) * MOST_OF_IT;
    return { part, tag, shape: isWhole ? whole : shape, round, depth };
}

export function distancesBetween(a: Measured, b: Measured): Distances {
    return {
        centers: a.round && b.round && centersBetween(a.round, b.round),
        least: nearestBetween(a.shape, b.shape),
        most: furthestBetween(a.shape, b.shape)
    };
}

export function sizesOf({ tag, shape, round, depth }: Measured): Sizes {
    const box = boxOf(shape);
    const diameter = round && 2 * round.radius;
    if (!tag) return { box };
    return tag.kind === "face"
        ? { diameter, depth, area: areaOf(shape), box }
        : { diameter, length: round ? undefined : lengthOf(shape), box };
}

/** How far a span goes, and along each axis. */
export function lengthsOf([from, to]: Span) {
    const [x, y, z] = sub(to, from).map(Math.abs);
    return { straight: norm(sub(to, from)), x, y, z };
}

function centersBetween(a: Round, b: Round): Span {
    const off = sub(b.middle, a.middle);
    const isAlong = norm(cross(a.axis, b.axis)) < SAME_WAY;
    const along = isAlong ? scale(a.axis, dot(off, a.axis)) : [0, 0, 0];
    return [a.middle, sub(b.middle, along as Vec3)];
}

function boxOf({ points }: Shape): Vec3 {
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    points.forEach((value, i) => {
        low[i % 3] = Math.min(low[i % 3], value);
        high[i % 3] = Math.max(high[i % 3], value);
    });
    return [high[0] - low[0], high[1] - low[1], high[2] - low[2]];
}

function lengthOf({ points }: Shape): number {
    let length = 0;
    for (let i = 0; i < points.length; i += 6) {
        length += norm(sub(pointIn(points, i + 3), pointIn(points, i)));
    }
    return length;
}

function areaOf({ points }: Shape): number {
    let area = 0;
    for (let i = 0; i < points.length; i += 9) {
        area += norm(wayOf(points, i)) / 2;
    }
    return area;
}

/** The way a triangle faces, twice as long as its area. */
function wayOf(points: Float64Array, i: number): Vec3 {
    const a = pointIn(points, i);
    return cross(
        sub(pointIn(points, i + 3), a),
        sub(pointIn(points, i + 6), a)
    );
}

/** The circle that pieces go all the way around. */
function circleIn(points: Float64Array): Round {
    let middle: Vec3 = [0, 0, 0];
    let length = 0;
    for (let i = 0; i < points.length; i += 6) {
        const [a, b] = [pointIn(points, i), pointIn(points, i + 3)];
        const long = norm(sub(b, a));
        middle = add(middle, scale(add(a, b), long / 2));
        length += long;
    }
    middle = scale(middle, 1 / length);
    const from = sub(pointIn(points, 0), middle);
    let axis: Vec3 = [0, 0, 0];
    for (let i = 6; i < points.length; i += 6) {
        const next = cross(from, sub(pointIn(points, i), middle));
        if (norm(next) > norm(axis)) axis = next;
    }
    return { middle, axis: unit(axis), radius: norm(from) };
}

/** The cylinder that triangles go all the way around, and where along its axis they start and end. */
function cylinderIn(
    points: Float64Array
): { round: Round; low: number; high: number } | undefined {
    const first = unit(wayOf(points, 0));
    let axis: Vec3 = [0, 0, 0];
    for (let i = 9; i < points.length; i += 9) {
        const way = wayOf(points, i);
        if (!norm(way)) continue;
        const next = cross(first, unit(way));
        if (norm(next) > norm(axis)) axis = next;
    }
    if (norm(axis) < 0.5) return undefined;
    axis = unit(axis);
    const other = cross(axis, first);
    const angles = new Set<number>();
    for (let i = 0; i < points.length; i += 9) {
        const way = wayOf(points, i);
        const size = norm(way);
        if (!size) continue;
        if (Math.abs(dot(way, axis)) > 0.02 * size) return undefined;
        const angle = Math.atan2(dot(way, other), dot(way, first));
        angles.add(Math.round((angle * 180) / Math.PI));
    }
    const sorted = [...angles].sort((a, b) => a - b);
    const most = 360 / FEWEST_SIDES + 1;
    const isAround = sorted.every(
        (angle, i) => (sorted[i + 1] ?? sorted[0] + 360) - angle <= most
    );
    if (!isAround) return undefined;
    // Three points as far around as they go say where its middle is
    const flat: [number, number][] = [];
    let [low, high] = [Infinity, -Infinity];
    for (let i = 0; i < points.length; i += 3) {
        const at = pointIn(points, i);
        flat.push([dot(at, first), dot(at, other)]);
        const along = dot(at, axis);
        low = Math.min(low, along);
        high = Math.max(high, along);
    }
    const center = centerOf(flat);
    const away = flat.map(([x, y]) => Math.hypot(x - center[0], y - center[1]));
    const radius = away.reduce((most, each) => Math.max(most, each), 0);
    const least = away.reduce((least, each) => Math.min(least, each), radius);
    if (radius - least > ROUNDING + UNEVEN * radius) return undefined;
    const middle = add(
        add(scale(first, center[0]), scale(other, center[1])),
        scale(axis, (low + high) / 2)
    );
    return { round: { middle, axis, radius }, low, high };
}

/** The middle of the circle that's closest to all of some points. */
function centerOf(points: [number, number][]): [number, number] {
    const count = points.length;
    const [meanX, meanY] = [0, 1].map(
        (axis) => points.reduce((sum, each) => sum + each[axis], 0) / count
    );
    let [xx, yy, xy, xr, yr] = [0, 0, 0, 0, 0];
    for (const point of points) {
        const [x, y] = [point[0] - meanX, point[1] - meanY];
        const square = x * x + y * y;
        xx += x * x;
        yy += y * y;
        xy += x * y;
        xr += (x * square) / 2;
        yr += (y * square) / 2;
    }
    const size = xx * yy - xy * xy;
    return [
        meanX + (xr * yy - yr * xy) / size,
        meanY + (yr * xx - xr * xy) / size
    ];
}

function around({ middle, axis, radius }: Round): Vec3[] {
    const other: Vec3 = Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const right = scale(unit(cross(axis, other)), radius);
    const up = cross(axis, right);
    return Array.from({ length: SIDES }, (_, i) => {
        const angle = (i * 2 * Math.PI) / SIDES;
        return add(
            middle,
            add(scale(right, Math.cos(angle)), scale(up, Math.sin(angle)))
        );
    });
}

function ringOf(round: Round): Shape {
    const ring = around(round);
    const points = ring.flatMap((each, i) => [
        ...each,
        ...ring[(i + 1) % SIDES]
    ]);
    return { points: new Float64Array(points), corners: 2 };
}

function tubeOf(round: Round, low: number, high: number): Shape {
    const half = scale(round.axis, (high - low) / 2);
    const ring = around(round);
    const points = ring.flatMap((each, i) => {
        const next = ring[(i + 1) % SIDES];
        const [a, b] = [sub(each, half), sub(next, half)];
        const [c, d] = [add(next, half), add(each, half)];
        return [...a, ...b, ...c, ...a, ...c, ...d];
    });
    return { points: new Float64Array(points), corners: 3 };
}

const pointIn = (points: Float64Array, i: number): Vec3 => [
    points[i],
    points[i + 1],
    points[i + 2]
];
