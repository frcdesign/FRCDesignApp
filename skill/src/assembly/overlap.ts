import {
    type Frame,
    inverse,
    pointFrom,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import type { Mesh } from "./geometry.ts";

/**
 * How far each part is shrunk before they're compared, in millimeters, so that parts which touch, press together or are
 * drawn as facets don't overlap.
 */
export const SHRINK = 0.1;
const SAME = 1e-6;
/** Shorter than this, two triangles only graze each other. */
const SHORTEST = 0.02;
export const LEAF = 8;

/** A part where it's placed. Its triangles stay in its own axes, so placing or moving it costs nothing. */
export interface Placed {
    mesh: Mesh;
    at: Frame;
}

/** Boxes around a mesh's triangles, halved until few are in each. The two in box `i` are `2i + 1` and `2i + 2`. */
export interface Tree {
    /** Its triangles, so that each box's are together. */
    order: Uint32Array;
    /** Each box's middle, then how far it goes from there along each axis. */
    boxes: Float64Array;
}

const trees = new WeakMap<Mesh, Tree>();

export function treeOf(mesh: Mesh): Tree {
    const known = trees.get(mesh);
    if (known) return known;
    const { triangles } = mesh;
    const middles = new Float64Array(triangles.length / 3);
    for (let i = 0; i < triangles.length; i += 9) {
        for (let k = 0; k < 3; k++) {
            middles[i / 3 + k] =
                triangles[i + k] + triangles[i + k + 3] + triangles[i + k + 6];
        }
    }
    const order = Uint32Array.from({ length: middles.length / 3 }, (_, i) => i);
    let count = 1;
    for (let held = order.length; held > LEAF; held = Math.ceil(held / 2)) {
        count = 2 * count + 1;
    }
    const tree = { order, boxes: new Float64Array(6 * count) };
    if (order.length) fit(mesh, middles, tree, 0, 0, order.length);
    trees.set(mesh, tree);
    return tree;
}

/** Orders the triangles in a box and those inside it, and fits each around its own. */
function fit(
    mesh: Mesh,
    middles: Float64Array,
    tree: Tree,
    box: number,
    from: number,
    to: number
): void {
    const { order, boxes } = tree;
    const at = box * 6;
    if (to - from <= LEAF) {
        const least = [Infinity, Infinity, Infinity];
        const most = [-Infinity, -Infinity, -Infinity];
        const { triangles: t, normals } = mesh;
        for (let i = from; i < to; i++) {
            const start = order[i] * 9;
            for (let k = 0; k < 9; k++) {
                const axis = k % 3;
                const whole = t[start + k];
                const shrunk = whole - normals[order[i] * 3 + axis] * SHRINK;
                least[axis] = Math.min(least[axis], whole, shrunk);
                most[axis] = Math.max(most[axis], whole, shrunk);
            }
        }
        for (let k = 0; k < 3; k++) {
            boxes[at + k] = (least[k] + most[k]) / 2;
            boxes[at + k + 3] = (most[k] - least[k]) / 2;
        }
        return;
    }
    let axis = 0;
    let widest = -1;
    for (let k = 0; k < 3; k++) {
        let [least, most] = [Infinity, -Infinity];
        for (let i = from; i < to; i++) {
            const value = middles[order[i] * 3 + k];
            if (value < least) least = value;
            if (value > most) most = value;
        }
        if (most - least > widest) [axis, widest] = [k, most - least];
    }
    const half = (from + to) >> 1;
    halve(order, middles, axis, from, to - 1, half);
    const [one, other] = [2 * box + 1, 2 * box + 2];
    fit(mesh, middles, tree, one, from, half);
    fit(mesh, middles, tree, other, half, to);
    for (let k = 0; k < 3; k++) {
        const [a, b] = [one * 6 + k, other * 6 + k];
        const least = Math.min(
            boxes[a] - boxes[a + 3],
            boxes[b] - boxes[b + 3]
        );
        const most = Math.max(boxes[a] + boxes[a + 3], boxes[b] + boxes[b + 3]);
        boxes[at + k] = (least + most) / 2;
        boxes[at + k + 3] = (most - least) / 2;
    }
}

/** Puts the lower ones along an axis before `half`, without sorting them all. */
function halve(
    order: Uint32Array,
    middles: Float64Array,
    axis: number,
    low: number,
    high: number,
    half: number
): void {
    while (low < high) {
        const pivot = middles[order[(low + high) >> 1] * 3 + axis];
        let [i, j] = [low, high];
        while (i <= j) {
            while (middles[order[i] * 3 + axis] < pivot) i++;
            while (middles[order[j] * 3 + axis] > pivot) j--;
            if (i <= j) {
                const kept = order[i];
                order[i++] = order[j];
                order[j--] = kept;
            }
        }
        if (half <= j) high = j;
        else if (half >= i) low = i;
        else return;
    }
}

/** A point of a part's own surface, shrunk, in its own axes. */
function insideOf({ triangles: t, normals }: Mesh): Vec3 {
    const middle = (k: number) =>
        (t[k] + t[k + 3] + t[k + 6]) / 3 - normals[k] * SHRINK;
    return [middle(0), middle(1), middle(2)];
}

/**
 * What two shapes do where one is in the other's axes: where they run into each other, or whether they do. A robot asks
 * it again in every pose, for every copy and after every change, and most of the answers are the same.
 */
type Meeting = Vec3 | boolean;
let meetings = new WeakMap<Mesh, WeakMap<Mesh, Map<string, Meeting>>>();
let count = 0;
/** About 100 MB of them. */
const MOST_MEETINGS = 500_000;

function meetingsOf(a: Mesh, b: Mesh): Map<string, Meeting> {
    if (count > MOST_MEETINGS) {
        meetings = new WeakMap();
        count = 0;
    }
    let withA = meetings.get(a);
    if (!withA) meetings.set(a, (withA = new WeakMap()));
    let known = withA.get(b);
    if (!known) withA.set(b, (known = new Map<string, Meeting>()));
    return known;
}

/** Two places nobody could tell apart have the same key. */
function placeKey({ origin, x, y }: Frame): string {
    const near = (value: number) => Math.round(value * 1e5);
    const turned = (value: number) => Math.round(value * 1e7);
    return `${origin.map(near).join()},${x.map(turned).join()},${y.map(turned).join()}`;
}

/** What undoes a frame whose X can be stretched, as a rope's pieces' are. */
function undone(at: Frame): Frame {
    const size = at.x[0] ** 2 + at.x[1] ** 2 + at.x[2] ** 2;
    if (Math.abs(size - 1) < 1e-9 || !size) return inverse(at);
    return inverse({ ...at, x: at.x.map((value) => value / size) as Vec3 });
}

/** The middle of where two parts run into each other, or undefined where they don't. */
export function overlap(a: Placed, b: Placed): Vec3 | undefined {
    const seen = within(undone(a.at), b.at);
    const known = meetingsOf(a.mesh, b.mesh);
    const key = placeKey(seen);
    let found = known.get(key);
    if (found === undefined || found === true) {
        if (found === undefined) count++;
        found = middleOfOverlap(a.mesh, b.mesh, seen) ?? false;
        known.set(key, found);
    }
    return found ? pointFrom(a.at, found) : undefined;
}

/** Whether two parts run into each other: as `overlap`, but done at the first place they do. */
export function overlaps(a: Placed, b: Placed): boolean {
    const seen = within(undone(a.at), b.at);
    const known = meetingsOf(a.mesh, b.mesh);
    const key = placeKey(seen);
    let found = known.get(key);
    if (found === undefined) {
        count++;
        found =
            someCrossing(a.mesh, b.mesh, seen, () => true) ||
            isOneInside(a.mesh, b.mesh, seen) !== undefined;
        known.set(key, found);
    }
    return found !== false;
}

function middleOfOverlap(a: Mesh, b: Mesh, seen: Frame): Vec3 | undefined {
    const least = [Infinity, Infinity, Infinity];
    const most = [-Infinity, -Infinity, -Infinity];
    someCrossing(a, b, seen, (segment) => {
        for (let k = 0; k < 6; k++) {
            least[k % 3] = Math.min(least[k % 3], segment[k]);
            most[k % 3] = Math.max(most[k % 3], segment[k]);
        }
        return false;
    });
    return least[0] <= most[0]
        ? (least.map((value, i) => (value + most[i]) / 2) as Vec3)
        : isOneInside(a, b, seen);
}

/** A point of one part inside the other, where all of it is. */
function isOneInside(a: Mesh, b: Mesh, seen: Frame): Vec3 | undefined {
    const ofA = insideOf(a);
    if (holds({ mesh: b, at: seen }, ofA)) return ofA;
    const ofB = pointFrom(seen, insideOf(b));
    return holds({ mesh: a, at: WORLD }, ofB) ? ofB : undefined;
}

/** A few triangles as they're compared: shrunk, each face on its own, in the first part's axes. */
interface Few {
    count: number;
    triangles: Float64Array;
    /** Each one's normal, then how far along that it is. NaN for one with no area. */
    planes: Float64Array;
    /** The least of each axis, then the most. */
    boxes: Float64Array;
}

function few(): Few {
    return {
        count: 0,
        triangles: new Float64Array(9 * LEAF),
        planes: new Float64Array(4 * LEAF),
        boxes: new Float64Array(6 * LEAF)
    };
}

/** Kept, since a robot has many millions of them. */
const FEW_A = few();
const FEW_B = few();

function gather(
    { triangles, normals }: Mesh,
    { order }: Tree,
    from: number,
    to: number,
    at: Float64Array,
    into: Few
): void {
    const { triangles: t, planes, boxes } = into;
    into.count = to - from;
    for (let n = 0; n < to - from; n++) {
        const each = order[from + n];
        const nx = normals[each * 3] * SHRINK;
        const ny = normals[each * 3 + 1] * SHRINK;
        const nz = normals[each * 3 + 2] * SHRINK;
        for (let k = 0; k < 9; k += 3) {
            const x = triangles[each * 9 + k] - nx;
            const y = triangles[each * 9 + k + 1] - ny;
            const z = triangles[each * 9 + k + 2] - nz;
            t[n * 9 + k] = at[9] + at[0] * x + at[1] * y + at[2] * z;
            t[n * 9 + k + 1] = at[10] + at[3] * x + at[4] * y + at[5] * z;
            t[n * 9 + k + 2] = at[11] + at[6] * x + at[7] * y + at[8] * z;
        }
        planeOf(t, n * 9, planes, n * 4);
        for (let k = 0; k < 3; k++) {
            const [p, q, r] = [
                t[n * 9 + k],
                t[n * 9 + k + 3],
                t[n * 9 + k + 6]
            ];
            boxes[n * 6 + k] = Math.min(p, q, r);
            boxes[n * 6 + k + 3] = Math.max(p, q, r);
        }
    }
}

/** A frame's turn, a row at a time, then its origin. */
function rowsOf({ origin, x, y, z }: Frame): Float64Array {
    return Float64Array.of(
        ...[0, 1, 2].flatMap((k) => [x[k], y[k], z[k]]),
        ...origin
    );
}

const SAME_PLACE = rowsOf(WORLD);

/** Gives each line two parts' triangles cross along to `isEnough`, until it is. `seen` is where `b` is in `a`'s axes. */
function someCrossing(
    a: Mesh,
    b: Mesh,
    seen: Frame,
    isEnough: (segment: Float64Array) => boolean
): boolean {
    const [inA, inB] = [treeOf(a), treeOf(b)];
    if (!inA.order.length || !inB.order.length) return false;
    const segment = new Float64Array(6);
    const at = rowsOf(seen);
    const turn = at.map(Math.abs);
    const [p, q] = [inA.boxes, inB.boxes];
    let [readA, readB] = [-1, -1];

    /** Whether one box, in its own axes, could reach another turned some way. */
    const meets = (one: number, other: number): boolean => {
        const [i, j] = [one * 6, other * 6];
        const [mx, my, mz] = [q[j], q[j + 1], q[j + 2]];
        const [hx, hy, hz] = [q[j + 3], q[j + 4], q[j + 5]];
        const x = at[9] + at[0] * mx + at[1] * my + at[2] * mz - p[i];
        const [ax, ay, az] = [p[i + 3], p[i + 4], p[i + 5]];
        if (
            Math.abs(x) >
            ax + turn[0] * hx + turn[1] * hy + turn[2] * hz + SAME
        ) {
            return false;
        }
        const y = at[10] + at[3] * mx + at[4] * my + at[5] * mz - p[i + 1];
        if (
            Math.abs(y) >
            ay + turn[3] * hx + turn[4] * hy + turn[5] * hz + SAME
        ) {
            return false;
        }
        const z = at[11] + at[6] * mx + at[7] * my + at[8] * mz - p[i + 2];
        if (
            Math.abs(z) >
            az + turn[6] * hx + turn[7] * hy + turn[8] * hz + SAME
        ) {
            return false;
        }
        // The same along the other's axes, which leaves out far more of one at an angle
        for (let k = 0; k < 3; k++) {
            const away = at[k] * x + at[k + 3] * y + at[k + 6] * z;
            const reach =
                turn[k] * ax +
                turn[k + 3] * ay +
                turn[k + 6] * az +
                q[j + 3 + k];
            if (Math.abs(away) > reach + SAME) return false;
        }
        return true;
    };
    const visit = (
        one: number,
        from: number,
        to: number,
        other: number,
        start: number,
        end: number
    ): boolean => {
        if (!meets(one, other)) return false;
        const isLeaf = to - from <= LEAF;
        const isOtherLeaf = end - start <= LEAF;
        // The larger first, which leaves the most out
        if (!isLeaf && (isOtherLeaf || sizeOf(p, one) > sizeOf(q, other))) {
            const half = (from + to) >> 1;
            return (
                visit(2 * one + 1, from, half, other, start, end) ||
                visit(2 * one + 2, half, to, other, start, end)
            );
        }
        if (!isOtherLeaf) {
            const half = (start + end) >> 1;
            return (
                visit(one, from, to, 2 * other + 1, start, half) ||
                visit(one, from, to, 2 * other + 2, half, end)
            );
        }
        if (readA !== one) gather(a, inA, from, to, SAME_PLACE, FEW_A);
        if (readB !== other) gather(b, inB, start, end, at, FEW_B);
        [readA, readB] = [one, other];
        for (let i = 0; i < FEW_A.count; i++) {
            for (let j = 0; j < FEW_B.count; j++) {
                if (
                    isBeside(FEW_A.boxes, i * 6, FEW_B.boxes, j * 6) &&
                    crossing(FEW_A, i, FEW_B, j, segment) &&
                    isEnough(segment)
                ) {
                    return true;
                }
            }
        }
        return false;
    };
    return visit(0, 0, inA.order.length, 0, 0, inB.order.length);
}

function sizeOf(boxes: Float64Array, box: number): number {
    return boxes[box * 6 + 3] + boxes[box * 6 + 4] + boxes[box * 6 + 5];
}

function isBeside(
    a: Float64Array,
    i: number,
    b: Float64Array,
    j: number
): boolean {
    return (
        a[i] <= b[j + 3] &&
        b[j] <= a[i + 3] &&
        a[i + 1] <= b[j + 4] &&
        b[j + 1] <= a[i + 4] &&
        a[i + 2] <= b[j + 5] &&
        b[j + 2] <= a[i + 5]
    );
}

/** Off any axis, so they don't run along a part's own edges. One can still pass between two triangles, so most decide. */
const RAYS: readonly Vec3[] = [
    [0.5773, 0.5011, 0.6446],
    [0.3127, 0.8211, 0.4777],
    [0.7919, 0.2339, 0.5641]
];

/** Whether a point is inside a part. */
export function holds({ mesh, at }: Placed, point: Vec3): boolean {
    const tree = treeOf(mesh);
    if (!tree.order.length) return false;
    const own = pointFrom(undone(at), point);
    const isOut = own.some(
        (value, k) => Math.abs(value - tree.boxes[k]) > tree.boxes[k + 3] + SAME
    );
    if (isOut) return false;
    const [one, two, last] = RAYS;
    const isFirst = isInside(mesh, tree, own, one);
    return isInside(mesh, tree, own, two) === isFirst
        ? isFirst
        : isInside(mesh, tree, own, last);
}

function isInside(
    { triangles }: Mesh,
    { order, boxes }: Tree,
    point: Vec3,
    ray: Vec3
): boolean {
    let crossings = 0;
    const visit = (box: number, from: number, to: number): void => {
        if (!rayMeets(boxes, box * 6, point, ray)) return;
        if (to - from > LEAF) {
            const half = (from + to) >> 1;
            visit(2 * box + 1, from, half);
            visit(2 * box + 2, half, to);
            return;
        }
        for (let i = from; i < to; i++) {
            if (rayCrosses(triangles, order[i] * 9, point, ray)) crossings++;
        }
    };
    visit(0, 0, order.length);
    return crossings % 2 === 1;
}

function rayMeets(
    boxes: Float64Array,
    at: number,
    point: Vec3,
    ray: Vec3
): boolean {
    let near = 0;
    let far = Infinity;
    for (let axis = 0; axis < 3; axis++) {
        const away = boxes[at + axis] - point[axis];
        // A face's own box can have no depth
        const half = boxes[at + axis + 3] + SAME;
        near = Math.max(near, (away - half) / ray[axis]);
        far = Math.min(far, (away + half) / ray[axis]);
    }
    return near <= far;
}

function rayCrosses(
    t: Float64Array,
    at: number,
    point: Vec3,
    ray: Vec3
): boolean {
    const [ax, ay, az] = [t[at], t[at + 1], t[at + 2]];
    const [e1x, e1y, e1z] = [t[at + 3] - ax, t[at + 4] - ay, t[at + 5] - az];
    const [e2x, e2y, e2z] = [t[at + 6] - ax, t[at + 7] - ay, t[at + 8] - az];
    const px = ray[1] * e2z - ray[2] * e2y;
    const py = ray[2] * e2x - ray[0] * e2z;
    const pz = ray[0] * e2y - ray[1] * e2x;
    const size = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(size) < 1e-12) return false;
    const [sx, sy, sz] = [point[0] - ax, point[1] - ay, point[2] - az];
    const u = (sx * px + sy * py + sz * pz) / size;
    if (u < 0 || u > 1) return false;
    const qx = sy * e1z - sz * e1y;
    const qy = sz * e1x - sx * e1z;
    const qz = sx * e1y - sy * e1x;
    const v = (ray[0] * qx + ray[1] * qy + ray[2] * qz) / size;
    if (v < 0 || u + v > 1) return false;
    return (e2x * qx + e2y * qy + e2z * qz) / size > 0;
}

/** Where each of two triangles' sides cross the other's plane. Kept, since a robot has many millions of them. */
const ON_B = new Float64Array(6);
const ON_A = new Float64Array(6);

/** Whether two triangles pass through each other, and the line they do along. Triangles in one plane don't. */
function crossing(
    a: Few,
    one: number,
    b: Few,
    other: number,
    segment: Float64Array
): boolean {
    if (!cut(a.triangles, one * 9, b.planes, other * 4, ON_B)) return false;
    if (!cut(b.triangles, other * 9, a.planes, one * 4, ON_A)) return false;
    const [p, q] = [a.planes, b.planes];
    const [i, j] = [one * 4, other * 4];
    // Both cuts are on the line the planes share, so they overlap along it or not at all
    const x = p[i + 1] * q[j + 2] - p[i + 2] * q[j + 1];
    const y = p[i + 2] * q[j] - p[i] * q[j + 2];
    const z = p[i] * q[j + 1] - p[i + 1] * q[j];
    const size = Math.sqrt(x * x + y * y + z * z);
    if (size < 1e-9) return false;
    const a1 = (ON_B[0] * x + ON_B[1] * y + ON_B[2] * z) / size;
    const a2 = (ON_B[3] * x + ON_B[4] * y + ON_B[5] * z) / size;
    const b1 = (ON_A[0] * x + ON_A[1] * y + ON_A[2] * z) / size;
    const b2 = (ON_A[3] * x + ON_A[4] * y + ON_A[5] * z) / size;
    const [startA, endA] = [Math.min(a1, a2), Math.max(a1, a2)];
    const [startB, endB] = [Math.min(b1, b2), Math.max(b1, b2)];
    const start = Math.max(startA, startB);
    const end = Math.min(endA, endB);
    if (end - start < SHORTEST) return false;
    const [from, first] = startA > startB ? [ON_B, a1 <= a2] : [ON_A, b1 <= b2];
    const [to, last] = endA < endB ? [ON_B, a1 > a2] : [ON_A, b1 > b2];
    for (let k = 0; k < 3; k++) {
        segment[k] = from[first ? k : k + 3];
        segment[k + 3] = to[last ? k : k + 3];
    }
    return true;
}

function planeOf(
    t: Float64Array,
    i: number,
    planes: Float64Array,
    at: number
): void {
    const ux = t[i + 3] - t[i];
    const uy = t[i + 4] - t[i + 1];
    const uz = t[i + 5] - t[i + 2];
    const vx = t[i + 6] - t[i];
    const vy = t[i + 7] - t[i + 1];
    const vz = t[i + 8] - t[i + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const size = Math.sqrt(nx * nx + ny * ny + nz * nz);
    const by = size < 1e-9 ? NaN : size;
    planes[at] = nx / by;
    planes[at + 1] = ny / by;
    planes[at + 2] = nz / by;
    planes[at + 3] = (nx * t[i] + ny * t[i + 1] + nz * t[i + 2]) / by;
}

/** Where a triangle's sides cross a plane, if it's on both sides of it. None do the plane of one with no area. */
function cut(
    t: Float64Array,
    i: number,
    planes: Float64Array,
    at: number,
    points: Float64Array
): boolean {
    const x = planes[at];
    const y = planes[at + 1];
    const z = planes[at + 2];
    const offset = planes[at + 3];
    const p = x * t[i] + y * t[i + 1] + z * t[i + 2] - offset;
    const q = x * t[i + 3] + y * t[i + 4] + z * t[i + 5] - offset;
    const r = x * t[i + 6] + y * t[i + 7] + z * t[i + 8] - offset;
    // Written so that NaN has none
    const isAcross =
        (p >= SAME || q >= SAME || r >= SAME) &&
        (p <= -SAME || q <= -SAME || r <= -SAME);
    if (!isAcross) return false;
    let found = 0;
    if (p > 0 !== q > 0) between(t, i, p, i + 3, q, points, 3 * found++);
    if (q > 0 !== r > 0) between(t, i + 3, q, i + 6, r, points, 3 * found++);
    if (r > 0 !== p > 0) between(t, i + 6, r, i, p, points, 3 * found++);
    return found === 2;
}

/** Where a side crosses a plane that its ends are on each side of. */
function between(
    t: Float64Array,
    from: number,
    before: number,
    to: number,
    after: number,
    points: Float64Array,
    at: number
): void {
    const part = before / (before - after);
    for (let k = 0; k < 3; k++) {
        points[at + k] = t[from + k] + (t[to + k] - t[from + k]) * part;
    }
}
