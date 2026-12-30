import { add, type Frame, type Vec3 } from "./frames.ts";
import type { Mesh } from "./geometry.ts";
import { Remembered } from "./remembered.ts";

/**
 * How far each part is shrunk before they're compared, in millimeters, so that parts which touch, press together or are
 * drawn as facets don't overlap.
 */
const SHRINK = 0.1;
const SAME = 1e-6;
/** Shorter than this, two triangles only graze each other. */
const SHORTEST = 0.02;
const LEAF = 8;

/** A robot's check asks a few hundred thousand questions of its parts. */
const MOST_ANSWERS = 1_000_000;
/** More than all its parts in all its poses. */
const MOST_PLACES = 200_000;

/**
 * A mesh where it's placed. What's asked of two is remembered, so that checking a robot again only works out what's
 * around the parts that changed, and most are never laid out.
 */
export class Placed {
    /** The same for one mesh in one place, whichever check it's in. */
    readonly id: number;
    private laid: Body | undefined;

    constructor(
        place: string,
        private readonly layOut: () => Body
    ) {
        this.id = ids.get(place, () => nextId++);
    }

    get body(): Body {
        return (this.laid ??= this.layOut());
    }
}

let nextId = 0;
const ids = new Remembered<string, number>(MOST_PLACES);
const meshIds = new WeakMap<Mesh, number>();

function idOf(mesh: Mesh): number {
    const id = meshIds.get(mesh) ?? nextId++;
    meshIds.set(mesh, id);
    return id;
}

/** One number for two, in order. */
function pairOf(a: Placed, b: Placed): number {
    return a.id * 2 ** 26 + b.id;
}

/** A part's triangles where it's placed, and a tree of boxes around them. */
export interface Body {
    /** As they are, with no gaps between them. */
    whole: Float64Array;
    /** Shrunk, each face on its own. */
    triangles: Float64Array;
    /** Each shrunk triangle's plane: its normal, then how far along that it is. NaN for one with no area. */
    planes: Float64Array;
    root: Node;
    /** A point of the part's own surface, shrunk. */
    inside: Vec3;
}

/** A mesh's triangles by where they are, which is the same wherever the part is placed. */
interface Group {
    children?: [Group, Group];
    held?: Uint32Array;
}

interface Node {
    /** The least of each axis, then the most. */
    box: Float64Array;
    children?: [Node, Node];
    /** Its triangles' indices. */
    held?: Uint32Array;
}

export function placed(mesh: Mesh, at: Frame): Placed {
    const { origin, x, y, z } = at;
    return new Placed(`${idOf(mesh)} ${[origin, x, y, z].join()}`, () =>
        laidOut(mesh, at)
    );
}

export function laidOut(mesh: Mesh, at: Frame): Body {
    const { triangles, normals } = mesh;
    const whole = new Float64Array(triangles.length);
    const moved = new Float64Array(triangles.length);
    // Written out, since a robot has millions of these
    const [ox, oy, oz] = at.origin;
    const [xx, xy, xz] = at.x;
    const [yx, yy, yz] = at.y;
    const [zx, zy, zz] = at.z;
    for (let i = 0; i < triangles.length; i += 3) {
        const [px, py, pz] = [triangles[i], triangles[i + 1], triangles[i + 2]];
        whole[i] = ox + xx * px + yx * py + zx * pz;
        whole[i + 1] = oy + xy * px + yy * py + zy * pz;
        whole[i + 2] = oz + xz * px + yz * py + zz * pz;
        const normal = Math.floor(i / 9) * 3;
        const nx = normals[normal] * SHRINK;
        const ny = normals[normal + 1] * SHRINK;
        const nz = normals[normal + 2] * SHRINK;
        moved[i] = whole[i] - (xx * nx + yx * ny + zx * nz);
        moved[i + 1] = whole[i + 1] - (xy * nx + yy * ny + zy * nz);
        moved[i + 2] = whole[i + 2] - (xz * nx + yz * ny + zz * nz);
    }
    const inside = [0, 1, 2].map(
        (axis) => (moved[axis] + moved[axis + 3] + moved[axis + 6]) / 3
    ) as Vec3;
    return {
        whole,
        triangles: moved,
        planes: planesOf(moved),
        root: fitted(groupsOf(mesh), whole, moved),
        inside
    };
}

/** A placed part moved without turning, which is far quicker than placing it again. */
export function shifted(part: Placed, by: Vec3): Placed {
    return new Placed(`${part.id} by ${by.join()}`, () =>
        shiftedBody(part.body, by)
    );
}

function shiftedBody(part: Body, by: Vec3): Body {
    const move = (points: Float64Array) => {
        const found = new Float64Array(points.length);
        for (let i = 0; i < points.length; i += 3) {
            found[i] = points[i] + by[0];
            found[i + 1] = points[i + 1] + by[1];
            found[i + 2] = points[i + 2] + by[2];
        }
        return found;
    };
    const moveNode = ({ box, children, held }: Node): Node => ({
        box: move(box),
        children: children && [moveNode(children[0]), moveNode(children[1])],
        held
    });
    const planes = part.planes.slice();
    for (let i = 0; i < planes.length; i += 4) {
        planes[i + 3] +=
            planes[i] * by[0] + planes[i + 1] * by[1] + planes[i + 2] * by[2];
    }
    return {
        whole: move(part.whole),
        triangles: move(part.triangles),
        planes,
        root: moveNode(part.root),
        inside: add(part.inside, by)
    };
}

const groups = new WeakMap<Mesh, Group>();

function groupsOf(mesh: Mesh): Group {
    const known = groups.get(mesh);
    if (known) return known;
    const { triangles } = mesh;
    const middles = new Float64Array(triangles.length / 3);
    for (let i = 0; i < triangles.length; i += 9) {
        for (let k = 0; k < 3; k++) {
            middles[i / 3 + k] =
                triangles[i + k] + triangles[i + k + 3] + triangles[i + k + 6];
        }
    }
    const all = Uint32Array.from({ length: middles.length / 3 }, (_, i) => i);
    const found = grouped(middles, all);
    groups.set(mesh, found);
    return found;
}

/** Halves `held` until few are together, reordering it. */
function grouped(middles: Float64Array, held: Uint32Array): Group {
    if (held.length <= LEAF) return { held };
    const least = [Infinity, Infinity, Infinity];
    const most = [-Infinity, -Infinity, -Infinity];
    for (const each of held) {
        for (let k = 0; k < 3; k++) {
            least[k] = Math.min(least[k], middles[each * 3 + k]);
            most[k] = Math.max(most[k], middles[each * 3 + k]);
        }
    }
    const sizes = most.map((value, k) => value - least[k]);
    const axis = sizes.indexOf(Math.max(...sizes));
    held.sort((a, b) => middles[a * 3 + axis] - middles[b * 3 + axis]);
    const half = held.length >> 1;
    return {
        children: [
            grouped(middles, held.subarray(0, half)),
            grouped(middles, held.subarray(half))
        ]
    };
}

/** Groups with the box around each, for a part where it's placed. */
function fitted(
    { children, held }: Group,
    whole: Float64Array,
    triangles: Float64Array
): Node {
    if (children) {
        const first = fitted(children[0], whole, triangles);
        const second = fitted(children[1], whole, triangles);
        const [a, b] = [first.box, second.box];
        const box = new Float64Array(6);
        for (let k = 0; k < 3; k++) {
            box[k] = Math.min(a[k], b[k]);
            box[k + 3] = Math.max(a[k + 3], b[k + 3]);
        }
        return { box, children: [first, second] };
    }
    let [ax, ay, az] = [Infinity, Infinity, Infinity];
    let [bx, by, bz] = [-Infinity, -Infinity, -Infinity];
    for (const each of held!) {
        const start = each * 9;
        for (let k = start; k < start + 9; k += 3) {
            ax = Math.min(ax, whole[k], triangles[k]);
            ay = Math.min(ay, whole[k + 1], triangles[k + 1]);
            az = Math.min(az, whole[k + 2], triangles[k + 2]);
            bx = Math.max(bx, whole[k], triangles[k]);
            by = Math.max(by, whole[k + 1], triangles[k + 1]);
            bz = Math.max(bz, whole[k + 2], triangles[k + 2]);
        }
    }
    return { box: Float64Array.of(ax, ay, az, bx, by, bz), held };
}

function sizeOf({ box }: Node): number {
    return box[3] - box[0] + box[4] - box[1] + box[5] - box[2];
}

function meets(a: Float64Array, b: Float64Array): boolean {
    return (
        a[0] <= b[3] &&
        b[0] <= a[3] &&
        a[1] <= b[4] &&
        b[1] <= a[4] &&
        a[2] <= b[5] &&
        b[2] <= a[5]
    );
}

/** Whether a triangle's own box meets another. */
function reaches(t: Float64Array, i: number, box: Float64Array): boolean {
    for (let k = 0; k < 3; k++) {
        const [p, q, r] = [t[i + k], t[i + k + 3], t[i + k + 6]];
        if (Math.max(p, q, r) < box[k] || Math.min(p, q, r) > box[k + 3]) {
            return false;
        }
    }
    return true;
}

/** The middle of where two parts run into each other, or undefined where they don't. */
export function overlap(a: Placed, b: Placed): Vec3 | undefined {
    return middles.get(pairOf(a, b), () => middleOf(a.body, b.body));
}

const middles = new Remembered<number, Vec3 | undefined>(MOST_ANSWERS);

function middleOf(a: Body, b: Body): Vec3 | undefined {
    const least = [Infinity, Infinity, Infinity];
    const most = [-Infinity, -Infinity, -Infinity];
    someCrossing(a, b, (segment) => {
        for (let k = 0; k < 6; k++) {
            least[k % 3] = Math.min(least[k % 3], segment[k]);
            most[k % 3] = Math.max(most[k % 3], segment[k]);
        }
        return false;
    });
    if (least[0] <= most[0]) {
        return least.map((value, i) => (value + most[i]) / 2) as Vec3;
    }
    if (isAround(b, a.inside)) return a.inside;
    if (isAround(a, b.inside)) return b.inside;
    return undefined;
}

/** Whether two parts run into each other: as `overlap`, but done at the first place they do. */
export function overlaps(a: Placed, b: Placed): boolean {
    return crossed.get(pairOf(a, b), () => runInto(a.body, b.body));
}

const crossed = new Remembered<number, boolean>(MOST_ANSWERS);

function runInto(a: Body, b: Body): boolean {
    return (
        someCrossing(a, b, () => true) ||
        isAround(b, a.inside) ||
        isAround(a, b.inside)
    );
}

/** Gives each line two parts' triangles cross along to `isEnough`, until it is. */
function someCrossing(
    a: Body,
    b: Body,
    isEnough: (segment: Float64Array) => boolean
): boolean {
    const segment = new Float64Array(6);
    const visit = (from: Node, to: Node): boolean => {
        if (!meets(from.box, to.box)) return false;
        // The larger first, which leaves the most out
        const isFirst =
            !to.children || (from.children && sizeOf(from) > sizeOf(to));
        if (isFirst && from.children) {
            const [one, other] = from.children;
            return visit(one, to) || visit(other, to);
        }
        if (to.children) {
            const [one, other] = to.children;
            return visit(from, one) || visit(from, other);
        }
        for (const one of from.held!) {
            if (!reaches(a.triangles, one * 9, to.box)) continue;
            for (const other of to.held!) {
                if (crossing(a, one, b, other, segment) && isEnough(segment)) {
                    return true;
                }
            }
        }
        return false;
    };
    return visit(a.root, b.root);
}

/** Off any axis, so they don't run along a part's own edges. One can still pass between two triangles, so most decide. */
const RAYS: readonly Vec3[] = [
    [0.5773, 0.5011, 0.6446],
    [0.3127, 0.8211, 0.4777],
    [0.7919, 0.2339, 0.5641]
];

/** Whether a point is inside a part. */
export function holds(part: Placed, point: Vec3): boolean {
    return held.get(`${part.id} ${point.join()}`, () =>
        isAround(part.body, point)
    );
}

const held = new Remembered<string, boolean>(MOST_ANSWERS);

function isAround(part: Body, point: Vec3): boolean {
    return RAYS.filter((ray) => isInside(part, point, ray)).length > 1;
}

function isInside({ whole, root }: Body, point: Vec3, ray: Vec3): boolean {
    let crossings = 0;
    const visit = (node: Node): void => {
        if (!rayMeets(node.box, point, ray)) return;
        node.children?.forEach(visit);
        for (const each of node.held ?? []) {
            if (rayCrosses(whole, each * 9, point, ray)) crossings++;
        }
    };
    visit(root);
    return crossings % 2 === 1;
}

function rayMeets(box: Float64Array, point: Vec3, ray: Vec3): boolean {
    let near = 0;
    let far = Infinity;
    for (let axis = 0; axis < 3; axis++) {
        near = Math.max(near, (box[axis] - point[axis]) / ray[axis]);
        far = Math.min(far, (box[axis + 3] - point[axis]) / ray[axis]);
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
    a: Body,
    one: number,
    b: Body,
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

function planesOf(t: Float64Array): Float64Array {
    const planes = new Float64Array((t.length / 9) * 4);
    for (let i = 0, at = 0; i < t.length; i += 9, at += 4) {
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
    return planes;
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
