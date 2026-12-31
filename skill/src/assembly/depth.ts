/** How far one part goes into another. */
import type { Mesh } from "./geometry.ts";
import {
    dot,
    type Frame,
    inverse,
    norm,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { holds, LEAF, type Placed, type Tree, treeOf } from "./overlap.ts";

/** About how many of a part's points are tried, as this only has to be near. */
const TRIED = 200;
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
    const at = within(inverse(b.at), a.at);
    const spots = spotsIn(a.mesh, at, tree);
    const step = Math.max(1, spots.length / TRIED);
    let deepest = 0;
    for (let i = 0; i < spots.length; i += step) {
        const spot = spots[Math.floor(i)];
        if (!holds({ mesh: b.mesh, at: WORLD }, spot)) continue;
        deepest = Math.max(deepest, toSurface(b.mesh, tree, spot, deepest));
    }
    return deepest;
}

/** Points on a part that are in the box around another, in the other's axes. */
function spotsIn({ triangles: t }: Mesh, at: Frame, { boxes }: Tree): Vec3[] {
    const { origin, x, y, z } = at;
    const own = new Float64Array(9);
    const spots: Vec3[] = [];
    for (let i = 0; i < t.length; i += 9) {
        for (let n = 0; n < 9; n++) {
            const [corner, k] = [i + n - (n % 3), n % 3];
            own[n] =
                origin[k] +
                t[corner] * x[k] +
                t[corner + 1] * y[k] +
                t[corner + 2] * z[k];
        }
        const isApart = [0, 1, 2].some((k) => {
            const [one, two, three] = [own[k], own[k + 3], own[k + 6]];
            return (
                Math.min(one, two, three) > boxes[k] + boxes[k + 3] ||
                Math.max(one, two, three) < boxes[k] - boxes[k + 3]
            );
        });
        if (isApart) continue;
        for (const [one, two, three] of SPOTS) {
            const spot: Vec3 = [
                own[0] * one + own[3] * two + own[6] * three,
                own[1] * one + own[4] * two + own[7] * three,
                own[2] * one + own[5] * two + own[8] * three
            ];
            if (away(boxes, 0, spot) === 0) spots.push(spot);
        }
    }
    return spots;
}

/** How far a point is from the nearest of a part's triangles, in its own axes. Any answer up to `enough` only means no more than that. */
function toSurface(
    { triangles }: Mesh,
    { order, boxes }: Tree,
    point: Vec3,
    enough: number
): number {
    let least = Infinity;
    const visit = (box: number, from: number, to: number): void => {
        if (least <= enough || away(boxes, box, point) >= least) return;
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
    let sum = 0;
    for (let k = 0; k < 3; k++) {
        const at = box * 6 + k;
        const off = Math.abs(point[k] - boxes[at]) - boxes[at + 3];
        if (off > 0) sum += off * off;
    }
    return Math.sqrt(sum);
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
