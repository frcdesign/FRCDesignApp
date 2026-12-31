/** How far one part goes into another. */
import type { Mesh } from "./geometry.ts";
import { dot, inverse, norm, pointFrom, sub, type Vec3 } from "./frames.ts";
import { holds, LEAF, type Placed, type Tree, treeOf } from "./overlap.ts";

/** About how many of a part's points are tried, as this only has to be near. */
const TRIED = 400;
/** Where they are on each triangle: its corners, its sides' middles and its own. */
const SPOTS = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0.5, 0.5, 0],
    [0, 0.5, 0.5],
    [0.5, 0, 0.5],
    [1 / 3, 1 / 3, 1 / 3]
];

/** How deep two overlapping parts are in each other, in millimeters: the deepest either's surface is under the other's. 0 where neither has a point in the other, as where two thin ones cross. */
export function depthOf(a: Placed, b: Placed): number {
    return Math.max(depthIn(a, b), depthIn(b, a));
}

function depthIn(a: Placed, b: Placed): number {
    const tree = treeOf(b.mesh);
    const back = inverse(b.at);
    const { triangles } = a.mesh;
    const own = new Float64Array(triangles.length);
    for (let i = 0; i < triangles.length; i += 3) {
        const at = pointFrom(a.at, [
            triangles[i],
            triangles[i + 1],
            triangles[i + 2]
        ]);
        own.set(pointFrom(back, at), i);
    }
    const spots: Vec3[] = [];
    for (let i = 0; i < own.length; i += 9) {
        for (const [one, two, three] of SPOTS) {
            const spot = [0, 1, 2].map(
                (k) =>
                    own[i + k] * one +
                    own[i + 3 + k] * two +
                    own[i + 6 + k] * three
            ) as Vec3;
            if (away(tree.boxes, 0, spot) === 0) spots.push(spot);
        }
    }
    let deepest = 0;
    const step = Math.max(1, spots.length / TRIED);
    for (let i = 0; i < spots.length; i += step) {
        const spot = spots[Math.floor(i)];
        const depth = toSurface(b.mesh, tree, spot);
        if (depth <= deepest) continue;
        if (holds(b, pointFrom(b.at, spot))) deepest = depth;
    }
    return deepest;
}

/** How far a point is from the nearest of a part's triangles, in its own axes. */
function toSurface({ triangles }: Mesh, tree: Tree, point: Vec3): number {
    const { order, boxes } = tree;
    let least = Infinity;
    const visit = (box: number, from: number, to: number): void => {
        if (away(boxes, box, point) >= least) return;
        if (to - from <= LEAF) {
            for (let i = from; i < to; i++) {
                const found = toTriangle(triangles, order[i] * 9, point);
                least = Math.min(least, found);
            }
            return;
        }
        const half = (from + to) >> 1;
        const [one, other] = [2 * box + 1, 2 * box + 2];
        if (away(boxes, one, point) <= away(boxes, other, point)) {
            visit(one, from, half);
            visit(other, half, to);
        } else {
            visit(other, half, to);
            visit(one, from, half);
        }
    };
    visit(0, 0, order.length);
    return least;
}

/** How far a point is from a box, and 0 inside it. */
function away(boxes: Float64Array, box: number, point: Vec3): number {
    const off = point.map((value, k) =>
        Math.max(
            0,
            Math.abs(value - boxes[box * 6 + k]) - boxes[box * 6 + k + 3]
        )
    );
    return Math.hypot(off[0], off[1], off[2]);
}

function toTriangle(t: Float64Array, at: number, point: Vec3): number {
    const corner = (k: number): Vec3 => [
        t[at + k],
        t[at + k + 1],
        t[at + k + 2]
    ];
    const [a, b, c] = [corner(0), corner(3), corner(6)];
    const [ab, ac, ap] = [sub(b, a), sub(c, a), sub(point, a)];
    const [d11, d12, d22] = [dot(ab, ab), dot(ab, ac), dot(ac, ac)];
    const [p1, p2] = [dot(ap, ab), dot(ap, ac)];
    const size = d11 * d22 - d12 * d12;
    if (size > 1e-12) {
        const v = (d22 * p1 - d12 * p2) / size;
        const w = (d11 * p2 - d12 * p1) / size;
        if (v >= 0 && w >= 0 && v + w <= 1) {
            return norm(
                ap.map((value, k) => value - v * ab[k] - w * ac[k]) as Vec3
            );
        }
    }
    return Math.min(
        toSide(a, b, point),
        toSide(b, c, point),
        toSide(c, a, point)
    );
}

function toSide(from: Vec3, to: Vec3, point: Vec3): number {
    const [side, off] = [sub(to, from), sub(point, from)];
    const size = dot(side, side);
    const share = size ? Math.min(1, Math.max(0, dot(off, side) / size)) : 0;
    return norm(off.map((value, k) => value - share * side[k]) as Vec3);
}
