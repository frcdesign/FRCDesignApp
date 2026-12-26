import { add, type Frame, type Vec3 } from "./frames.ts";
import type { Mesh } from "./geometry.ts";

/**
 * How far each part is shrunk before they're compared, in millimeters, so that parts which touch, press together or are
 * drawn as facets don't overlap.
 */
const SHRINK = 0.1;
const SAME = 1e-6;
/** Shorter than this, two triangles only graze each other. */
const SHORTEST = 0.02;
const LEAF = 8;

/** A part's triangles where it's placed, and a tree of boxes around them. */
export interface Placed {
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

interface Node {
    /** The least of each axis, then the most. */
    box: Float64Array;
    children?: [Node, Node];
    /** Its triangles' indices. */
    held?: number[];
}

export function placed(mesh: Mesh, at: Frame): Placed {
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
    const all = Array.from({ length: moved.length / 9 }, (_, i) => i);
    const inside = [0, 1, 2].map(
        (axis) => (moved[axis] + moved[axis + 3] + moved[axis + 6]) / 3
    ) as Vec3;
    return {
        whole,
        triangles: moved,
        planes: planesOf(moved),
        root: tree(whole, moved, all),
        inside
    };
}

/** A placed part moved without turning, which is far quicker than placing it again. */
export function shifted(part: Placed, by: Vec3): Placed {
    const move = (points: Float64Array) =>
        points.map((value, i) => value + by[i % 3]);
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

function tree(
    whole: Float64Array,
    triangles: Float64Array,
    held: number[]
): Node {
    const box = new Float64Array(
        [1, 1, 1, -1, -1, -1].map((v) => v * Infinity)
    );
    for (const each of held) {
        for (let k = 0; k < 9; k++) {
            const axis = k % 3;
            const [a, b] = [whole[each * 9 + k], triangles[each * 9 + k]];
            box[axis] = Math.min(box[axis], a, b);
            box[axis + 3] = Math.max(box[axis + 3], a, b);
        }
    }
    if (held.length <= LEAF) return { box, held };
    const sizes = [0, 1, 2].map((axis) => box[axis + 3] - box[axis]);
    const axis = sizes.indexOf(Math.max(...sizes));
    const middle = (each: number) =>
        triangles[each * 9 + axis] +
        triangles[each * 9 + axis + 3] +
        triangles[each * 9 + axis + 6];
    const sorted = held
        .map((each) => ({ each, at: middle(each) }))
        .sort((a, b) => a.at - b.at)
        .map(({ each }) => each);
    const half = sorted.length >> 1;
    return {
        box,
        children: [
            tree(whole, triangles, sorted.slice(0, half)),
            tree(whole, triangles, sorted.slice(half))
        ]
    };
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

/** The middle of where two parts run into each other, or undefined where they don't. */
export function overlap(a: Placed, b: Placed): Vec3 | undefined {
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
    if (holds(b, a.inside)) return a.inside;
    if (holds(a, b.inside)) return b.inside;
    return undefined;
}

/** Whether two parts run into each other: as `overlap`, but done at the first place they do. */
export function overlaps(a: Placed, b: Placed): boolean {
    return (
        someCrossing(a, b, () => true) ||
        holds(b, a.inside) ||
        holds(a, b.inside)
    );
}

/** Gives each line two parts' triangles cross along to `isEnough`, until it is. */
function someCrossing(
    a: Placed,
    b: Placed,
    isEnough: (segment: Float64Array) => boolean
): boolean {
    const segment = new Float64Array(6);
    const visit = (from: Node, to: Node): boolean => {
        if (!meets(from.box, to.box)) return false;
        if (from.children) {
            return from.children.some((child) => visit(child, to));
        }
        if (to.children) {
            return to.children.some((child) => visit(from, child));
        }
        return from.held!.some((one) =>
            to.held!.some(
                (other) =>
                    crossing(a, one, b, other, segment) && isEnough(segment)
            )
        );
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
    return RAYS.filter((ray) => isInside(part, point, ray)).length > 1;
}

function isInside({ whole, root }: Placed, point: Vec3, ray: Vec3): boolean {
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

/** Whether two triangles pass through each other, and the line they do along. Triangles in one plane don't. */
function crossing(
    a: Placed,
    one: number,
    b: Placed,
    other: number,
    segment: Float64Array
): boolean {
    if (isBeside(a.triangles, one * 9, b.planes, other * 4)) return false;
    if (isBeside(b.triangles, other * 9, a.planes, one * 4)) return false;
    const planeA = a.planes.subarray(one * 4, one * 4 + 4);
    const planeB = b.planes.subarray(other * 4, other * 4 + 4);
    const onB = cut(a.triangles, one * 9, planeB);
    const onA = cut(b.triangles, other * 9, planeA);
    if (onB === undefined || onA === undefined) return false;
    // Both cuts are on the line the planes share, so they overlap along it or not at all
    const line = [
        planeA[1] * planeB[2] - planeA[2] * planeB[1],
        planeA[2] * planeB[0] - planeA[0] * planeB[2],
        planeA[0] * planeB[1] - planeA[1] * planeB[0]
    ];
    const size = Math.hypot(line[0], line[1], line[2]);
    if (size < 1e-9) return false;
    const along = (p: number[]) =>
        (p[0] * line[0] + p[1] * line[1] + p[2] * line[2]) / size;
    const [a1, a2] = onB.sort((p, q) => along(p) - along(q));
    const [b1, b2] = onA.sort((p, q) => along(p) - along(q));
    const start = along(a1) > along(b1) ? a1 : b1;
    const end = along(a2) < along(b2) ? a2 : b2;
    if (along(end) - along(start) < SHORTEST) return false;
    segment.set(start, 0);
    segment.set(end, 3);
    return true;
}

function planesOf(t: Float64Array): Float64Array {
    const planes = new Float64Array((t.length / 9) * 4);
    for (let i = 0, at = 0; i < t.length; i += 9, at += 4) {
        const [ux, uy, uz] = [
            t[i + 3] - t[i],
            t[i + 4] - t[i + 1],
            t[i + 5] - t[i + 2]
        ];
        const [vx, vy, vz] = [
            t[i + 6] - t[i],
            t[i + 7] - t[i + 1],
            t[i + 8] - t[i + 2]
        ];
        const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const size = Math.hypot(n[0], n[1], n[2]);
        const [x, y, z] = n.map((v) => (size < 1e-9 ? NaN : v / size));
        planes.set([x, y, z, x * t[i] + y * t[i + 1] + z * t[i + 2]], at);
    }
    return planes;
}

/** Whether a triangle is all on one side of a plane, or the plane is of one with no area. */
function isBeside(
    t: Float64Array,
    i: number,
    planes: Float64Array,
    at: number
): boolean {
    const x = planes[at];
    const y = planes[at + 1];
    const z = planes[at + 2];
    const offset = planes[at + 3];
    const p = x * t[i] + y * t[i + 1] + z * t[i + 2] - offset;
    const q = x * t[i + 3] + y * t[i + 4] + z * t[i + 5] - offset;
    const r = x * t[i + 6] + y * t[i + 7] + z * t[i + 8] - offset;
    // Written so that NaN is beside it
    return !(
        (p >= SAME || q >= SAME || r >= SAME) &&
        (p <= -SAME || q <= -SAME || r <= -SAME)
    );
}

/** Where a triangle's sides cross a plane, if it's on both sides of it. */
function cut(
    t: Float64Array,
    i: number,
    [x, y, z, offset]: Float64Array
): [number[], number[]] | undefined {
    const side = [0, 3, 6].map(
        (k) => x * t[i + k] + y * t[i + k + 1] + z * t[i + k + 2] - offset
    );
    if (Math.max(...side) < SAME || Math.min(...side) > -SAME) return undefined;
    const points: number[][] = [];
    for (let k = 0; k < 3; k++) {
        const next = (k + 1) % 3;
        if (side[k] > 0 === side[next] > 0) continue;
        const part = side[k] / (side[k] - side[next]);
        points.push(
            [0, 1, 2].map((axis) => {
                const from = t[i + k * 3 + axis];
                return from + (t[i + next * 3 + axis] - from) * part;
            })
        );
    }
    return points.length === 2 ? [points[0], points[1]] : undefined;
}
