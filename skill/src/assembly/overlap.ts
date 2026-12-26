import {
    add,
    directionFrom,
    type Frame,
    pointFrom,
    type Vec3
} from "./frames.ts";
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
    for (let i = 0; i < triangles.length; i += 3) {
        const normal = Math.floor(i / 9) * 3;
        const p = pointFrom(at, [
            triangles[i],
            triangles[i + 1],
            triangles[i + 2]
        ]);
        const inward = directionFrom(at, [
            normals[normal] * -SHRINK,
            normals[normal + 1] * -SHRINK,
            normals[normal + 2] * -SHRINK
        ]);
        whole.set(p, i);
        moved.set(add(p, inward), i);
    }
    const all = Array.from({ length: moved.length / 9 }, (_, i) => i);
    const inside = [0, 1, 2].map(
        (axis) => (moved[axis] + moved[axis + 3] + moved[axis + 6]) / 3
    ) as Vec3;
    return { whole, triangles: moved, root: tree(whole, moved, all), inside };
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
    const segment = new Float64Array(6);
    const visit = (from: Node, to: Node): void => {
        if (!meets(from.box, to.box)) return;
        if (from.children) {
            for (const child of from.children) visit(child, to);
            return;
        }
        if (to.children) {
            for (const child of to.children) visit(from, child);
            return;
        }
        for (const one of from.held!) {
            for (const other of to.held!) {
                if (
                    !crossing(
                        a.triangles,
                        one * 9,
                        b.triangles,
                        other * 9,
                        segment
                    )
                ) {
                    continue;
                }
                for (let k = 0; k < 6; k++) {
                    least[k % 3] = Math.min(least[k % 3], segment[k]);
                    most[k % 3] = Math.max(most[k % 3], segment[k]);
                }
            }
        }
    };
    visit(a.root, b.root);
    if (least[0] <= most[0]) {
        return least.map((value, i) => (value + most[i]) / 2) as Vec3;
    }
    if (holds(b, a.inside)) return a.inside;
    if (holds(a, b.inside)) return b.inside;
    return undefined;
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
    a: Float64Array,
    i: number,
    b: Float64Array,
    j: number,
    segment: Float64Array
): boolean {
    const planeA = planeOf(a, i);
    const planeB = planeOf(b, j);
    if (planeA === undefined || planeB === undefined) return false;
    const onB = cut(a, i, planeB);
    const onA = cut(b, j, planeA);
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

function planeOf(t: Float64Array, i: number): number[] | undefined {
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
    if (size < 1e-9) return undefined;
    const [x, y, z] = n.map((value) => value / size);
    return [x, y, z, x * t[i] + y * t[i + 1] + z * t[i + 2]];
}

/** Where a triangle's sides cross a plane, if it's on both sides of it. */
function cut(
    t: Float64Array,
    i: number,
    [x, y, z, offset]: number[]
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
