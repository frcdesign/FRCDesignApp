/** How near and how far apart two shapes get, each of pieces or triangles, quickly enough for parts of half a million. */
import {
    add,
    cross,
    dot,
    norm,
    scale,
    sub,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";

/** Pieces of an edge or triangles, one after another. */
export interface Shape {
    points: Float64Array;
    /** Points to each: 2 for a piece, 3 for a triangle. */
    corners: 2 | 3;
}

/** From a point on the first to one on the second. */
export type Span = [Vec3, Vec3];

const MOST_IN_LEAF = 8;
/** Too little to look further for, in meters. */
const CLOSE_ENOUGH = 1e-8;

export function nearestBetween(a: Shape, b: Shape): Span {
    let least = Infinity;
    let span: Span = [pointIn(a.points, 0), pointIn(b.points, 0)];
    const consider = (from: Vec3, to: Vec3) => {
        const away = norm(sub(to, from));
        if (away >= least) return;
        least = away;
        span = [from, to];
    };
    eachPair(
        treeOf(a),
        treeOf(b),
        gapBetween,
        (gap) => gap < least - CLOSE_ENOUGH,
        (i, j) => {
            if (gapBetweenAny(a, i, b, j) < least - CLOSE_ENOUGH) {
                nearestOf(cornersIn(a, i), cornersIn(b, j), consider);
            }
        }
    );
    return span;
}

export function furthestBetween(a: Shape, b: Shape): Span {
    let most = -1;
    let span: Span = [pointIn(a.points, 0), pointIn(b.points, 0)];
    eachPair(
        treeOf(a),
        treeOf(b),
        (...boxes) => -reachBetween(...boxes),
        (reach) => -reach > most + CLOSE_ENOUGH,
        (i, j) => {
            const [sizeA, sizeB] = [a.corners * 3, b.corners * 3];
            for (let k = i * sizeA; k < (i + 1) * sizeA; k += 3) {
                for (let l = j * sizeB; l < (j + 1) * sizeB; l += 3) {
                    const away = Math.hypot(
                        a.points[k] - b.points[l],
                        a.points[k + 1] - b.points[l + 1],
                        a.points[k + 2] - b.points[l + 2]
                    );
                    if (away <= most) continue;
                    most = away;
                    span = [pointIn(a.points, k), pointIn(b.points, l)];
                }
            }
        }
    );
    return span;
}

/** Halves of halves of a shape, each with the box it's in. */
interface Tree {
    /** Each half's least x, y and z, then its most. */
    boxes: Float64Array;
    /** Each half's first and last in `order`, and the first of its own two halves, or 0. */
    halves: Int32Array;
    order: Int32Array;
}

const trees = new WeakMap<Shape, Tree>();

function treeOf(shape: Shape): Tree {
    const tree = trees.get(shape) ?? plant(shape);
    trees.set(shape, tree);
    return tree;
}

function plant({ points, corners }: Shape): Tree {
    const size = corners * 3;
    const count = points.length / size;
    const order = Int32Array.from({ length: count }, (_, i) => i);
    const middles = new Float64Array(count * 3);
    for (let i = 0; i < count; i++) {
        for (let k = 0; k < size; k++) {
            middles[i * 3 + (k % 3)] += points[i * size + k] / corners;
        }
    }
    const boxes = new Float64Array(count * 2 * 6);
    const halves = new Int32Array(count * 2 * 3);
    halves[1] = count;
    let made = 1;
    for (let half = 0; half < made; half++) {
        const [from, to] = [halves[half * 3], halves[half * 3 + 1]];
        const box = boxes.subarray(half * 6, half * 6 + 6);
        box.fill(Infinity, 0, 3).fill(-Infinity, 3);
        const sums = [0, 0, 0];
        for (let i = from; i < to; i++) {
            const start = order[i] * size;
            for (let k = 0; k < size; k++) {
                const value = points[start + k];
                const axis = k % 3;
                if (value < box[axis]) box[axis] = value;
                if (value > box[axis + 3]) box[axis + 3] = value;
            }
            for (let axis = 0; axis < 3; axis++) {
                sums[axis] += middles[order[i] * 3 + axis];
            }
        }
        if (to - from <= MOST_IN_LEAF) continue;
        const wide = [0, 1, 2].map((axis) => box[axis + 3] - box[axis]);
        const axis = wide.indexOf(Math.max(...wide));
        const middle = sums[axis] / (to - from);
        let split = from;
        for (let i = from; i < to; i++) {
            if (middles[order[i] * 3 + axis] >= middle) continue;
            const before = order[split];
            order[split++] = order[i];
            order[i] = before;
        }
        // All of them can be in one place
        if (split === from || split === to) split = (from + to) >> 1;
        halves[half * 3 + 2] = made;
        halves.set([from, split, 0, split, to, 0], made * 3);
        made += 2;
    }
    return { boxes, halves, order };
}

/** Goes to each pair from two trees that's worth it, the likeliest first. */
function eachPair(
    a: Tree,
    b: Tree,
    costOf: (a: Float64Array, i: number, b: Float64Array, j: number) => number,
    isWorth: (cost: number) => boolean,
    visit: (i: number, j: number) => void
): void {
    const go = (i: number, j: number, cost: number): void => {
        if (!isWorth(cost)) return;
        const [halfA, halfB] = [a.halves[i * 3 + 2], b.halves[j * 3 + 2]];
        if (!halfA && !halfB) {
            for (let k = a.halves[i * 3]; k < a.halves[i * 3 + 1]; k++) {
                for (let l = b.halves[j * 3]; l < b.halves[j * 3 + 1]; l++) {
                    visit(a.order[k], b.order[l]);
                }
            }
            return;
        }
        const isA =
            halfA && (!halfB || sizeOf(a.boxes, i) >= sizeOf(b.boxes, j));
        const [first, second]: [number, number][] = isA
            ? [
                  [halfA, j],
                  [halfA + 1, j]
              ]
            : [
                  [i, halfB],
                  [i, halfB + 1]
              ];
        const costs = [first, second].map(([i, j]) =>
            costOf(a.boxes, i, b.boxes, j)
        );
        if (costs[0] <= costs[1]) {
            go(...first, costs[0]);
            go(...second, costs[1]);
        } else {
            go(...second, costs[1]);
            go(...first, costs[0]);
        }
    };
    go(0, 0, costOf(a.boxes, 0, b.boxes, 0));
}

function sizeOf(boxes: Float64Array, i: number): number {
    return Math.hypot(
        boxes[i * 6 + 3] - boxes[i * 6],
        boxes[i * 6 + 4] - boxes[i * 6 + 1],
        boxes[i * 6 + 5] - boxes[i * 6 + 2]
    );
}

function gapBetween(
    a: Float64Array,
    i: number,
    b: Float64Array,
    j: number
): number {
    let sum = 0;
    for (let axis = 0; axis < 3; axis++) {
        const gap = Math.max(
            0,
            a[i * 6 + axis] - b[j * 6 + axis + 3],
            b[j * 6 + axis] - a[i * 6 + axis + 3]
        );
        sum += gap * gap;
    }
    return Math.sqrt(sum);
}

/** The least two pieces or triangles are apart, by the boxes they're in. */
function gapBetweenAny(a: Shape, i: number, b: Shape, j: number): number {
    let sum = 0;
    for (let axis = 0; axis < 3; axis++) {
        const [lowA, highA] = alongOf(a, i, axis);
        const [lowB, highB] = alongOf(b, j, axis);
        const gap = Math.max(0, lowA - highB, lowB - highA);
        sum += gap * gap;
    }
    return Math.sqrt(sum);
}

function alongOf({ points, corners }: Shape, i: number, axis: number) {
    let [low, high] = [Infinity, -Infinity];
    for (let corner = 0; corner < corners; corner++) {
        const value = points[(i * corners + corner) * 3 + axis];
        low = Math.min(low, value);
        high = Math.max(high, value);
    }
    return [low, high];
}

function reachBetween(
    a: Float64Array,
    i: number,
    b: Float64Array,
    j: number
): number {
    let sum = 0;
    for (let axis = 0; axis < 3; axis++) {
        const reach = Math.max(
            a[i * 6 + axis + 3] - b[j * 6 + axis],
            b[j * 6 + axis + 3] - a[i * 6 + axis]
        );
        sum += reach * reach;
    }
    return Math.sqrt(sum);
}

/** The nearest points of two pieces or triangles are at a corner, along two sides, or where one goes through the other. */
function nearestOf(
    a: Vec3[],
    b: Vec3[],
    consider: (from: Vec3, to: Vec3) => void
): void {
    const [sidesA, sidesB] = [sidesOf(a), sidesOf(b)];
    for (const one of sidesA) {
        for (const other of sidesB) consider(...nearestSides(one, other));
    }
    if (b.length === 3) {
        for (const each of a) {
            const at = flatOn(each, b);
            if (at) consider(each, at);
        }
        for (const side of sidesA) {
            const at = through(side, b);
            if (at) consider(at, at);
        }
    }
    if (a.length === 3) {
        for (const each of b) {
            const at = flatOn(each, a);
            if (at) consider(at, each);
        }
        for (const side of sidesB) {
            const at = through(side, a);
            if (at) consider(at, at);
        }
    }
}

const sidesOf = (corners: Vec3[]): Span[] =>
    corners.length === 2
        ? [[corners[0], corners[1]]]
        : corners.map((each, i) => [each, corners[(i + 1) % 3]]);

function nearestSides([a, b]: Span, [c, d]: Span): Span {
    const [alongA, alongB, off] = [sub(b, a), sub(d, c), sub(a, c)];
    const [aa, bb, ab] = [
        dot(alongA, alongA),
        dot(alongB, alongB),
        dot(alongA, alongB)
    ];
    const [ao, bo] = [dot(alongA, off), dot(alongB, off)];
    const within = (part: number) => Math.max(0, Math.min(1, part || 0));
    const apart = aa * bb - ab * ab;
    // Any place along will do for two that go the same way
    let partA =
        apart > 1e-12 * aa * bb ? within((ab * bo - bb * ao) / apart) : 0;
    let partB = (ab * partA + bo) / bb;
    if (!(partB >= 0 && partB <= 1)) {
        partB = within(partB);
        partA = within((ab * partB - ao) / aa);
    }
    return [add(a, scale(alongA, partA)), add(c, scale(alongB, partB))];
}

/** Where a point is straight over a triangle, if it's over it. */
function flatOn(point: Vec3, triangle: Vec3[]): Vec3 | undefined {
    const [a, b, c] = triangle;
    const way = cross(sub(b, a), sub(c, a));
    const size = dot(way, way);
    if (!size) return undefined;
    const isOver = sidesOf(triangle).every(
        ([from, to]) => dot(cross(sub(to, from), sub(point, from)), way) >= 0
    );
    if (!isOver) return undefined;
    return sub(point, scale(way, dot(sub(point, a), way) / size));
}

/** Where a side goes through a triangle. */
function through([from, to]: Span, triangle: Vec3[]): Vec3 | undefined {
    const [a, b, c] = triangle;
    const way = cross(sub(b, a), sub(c, a));
    const before = dot(sub(from, a), way);
    const after = dot(sub(to, a), way);
    if (before * after >= 0) return undefined;
    const at = add(from, scale(sub(to, from), before / (before - after)));
    return flatOn(at, triangle);
}

const cornersIn = ({ points, corners }: Shape, i: number): Vec3[] =>
    Array.from({ length: corners }, (_, corner) =>
        pointIn(points, (i * corners + corner) * 3)
    );

const pointIn = (points: Float64Array, i: number): Vec3 => [
    points[i],
    points[i + 1],
    points[i + 2]
];
