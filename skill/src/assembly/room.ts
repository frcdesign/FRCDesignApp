/** How much room there is around a point, beside everything that moves with it. */
import { type Frame, pointFrom, type Vec3 } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import type { Place } from "./motion.ts";

/** Further than this counts as far away, in millimeters. */
export const FAR = 12;
/** Between points that distances are worked out at, in millimeters, and how many along each side of a block of them. */
const STEP = 3;
const SIDE = 16;
const BLOCK = STEP * SIDE;
/** How wide the cells that triangles are kept in are. */
const CELL = 8;

/** A part's triangles where it starts, kept by where they are. */
class Triangles {
    private cells = new Map<number, number[]>();
    private points: Float64Array;

    constructor(
        { model }: Part,
        at: Frame,
        private bounds: [Vec3, Vec3]
    ) {
        const { triangles } = model.geometry.mesh;
        this.points = new Float64Array(triangles.length);
        for (let i = 0; i < triangles.length; i += 3) {
            const point = pointFrom(at, [
                triangles[i],
                triangles[i + 1],
                triangles[i + 2]
            ]);
            this.points.set(point, i);
        }
        const { points } = this;
        for (let i = 0; i < points.length; i += 9) {
            const [x, y, z] = [0, 1, 2].map((axis) => {
                const own = [0, 3, 6].map((k) => points[i + axis + k]);
                return [cellOf(Math.min(...own)), cellOf(Math.max(...own))];
            });
            for (let a = x[0]; a <= x[1]; a++)
                for (let b = y[0]; b <= y[1]; b++)
                    for (let c = z[0]; c <= z[1]; c++) {
                        const key = keyOf(a, b, c);
                        const held = this.cells.get(key);
                        if (held) held.push(i);
                        else this.cells.set(key, [i]);
                    }
        }
    }

    /** How far its surface is from a point, or `most` where it's further. */
    distance(point: Vec3, most: number): number {
        let best = most * most;
        if (gapTo(point, this.bounds) >= best) return most;
        const at = point.map(cellOf);
        const reach = Math.ceil(most / CELL);
        for (let ring = 0; ring <= reach; ring++) {
            if (ring > 1 && ((ring - 1) * CELL) ** 2 >= best) break;
            for (let a = -ring; a <= ring; a++)
                for (let b = -ring; b <= ring; b++) {
                    const isFace = Math.abs(a) === ring || Math.abs(b) === ring;
                    for (let c = -ring; c <= ring; c += isFace ? 1 : 2 * ring) {
                        const low = [at[0] + a, at[1] + b, at[2] + c];
                        let gap = 0;
                        for (let axis = 0; axis < 3; axis++) {
                            const from = low[axis] * CELL;
                            gap +=
                                Math.max(
                                    from - point[axis],
                                    point[axis] - from - CELL,
                                    0
                                ) ** 2;
                        }
                        if (gap >= best) continue;
                        const held = this.cells.get(
                            keyOf(low[0], low[1], low[2])
                        );
                        if (!held) continue;
                        for (const i of held) {
                            const found = squaredTo(point, this.points, i);
                            if (found < best) best = found;
                        }
                    }
                }
        }
        return Math.sqrt(best);
    }
}

const cellOf = (value: number) => Math.floor(value / CELL);
const keyOf = (a: number, b: number, c: number) =>
    a + 4096 + 8192 * (b + 4096 + 8192 * (c + 4096));

function gapTo(point: Vec3, [least, most]: [Vec3, Vec3]): number {
    let gap = 0;
    for (let axis = 0; axis < 3; axis++) {
        gap +=
            Math.max(least[axis] - point[axis], point[axis] - most[axis], 0) **
            2;
    }
    return gap;
}

const corner = new Float64Array(3);
const edges = new Float64Array(6);

/** The square of how far off the point is from so far along both of its triangle's edges. */
function from(u: number, v: number): number {
    return (
        (corner[0] - edges[0] * u - edges[3] * v) ** 2 +
        (corner[1] - edges[1] * u - edges[4] * v) ** 2 +
        (corner[2] - edges[2] * u - edges[5] * v) ** 2
    );
}

/** The square of how far a point is from a triangle. */
function squaredTo(p: Vec3, t: Float64Array, i: number): number {
    const [ax, ay, az] = [t[i], t[i + 1], t[i + 2]];
    const [bx, by, bz] = [t[i + 3] - ax, t[i + 4] - ay, t[i + 5] - az];
    const [cx, cy, cz] = [t[i + 6] - ax, t[i + 7] - ay, t[i + 8] - az];
    const [px, py, pz] = [p[0] - ax, p[1] - ay, p[2] - az];
    corner[0] = px;
    corner[1] = py;
    corner[2] = pz;
    edges[0] = bx;
    edges[1] = by;
    edges[2] = bz;
    edges[3] = cx;
    edges[4] = cy;
    edges[5] = cz;
    const d1 = bx * px + by * py + bz * pz;
    const d2 = cx * px + cy * py + cz * pz;
    if (d1 <= 0 && d2 <= 0) return from(0, 0);
    const bb = bx * bx + by * by + bz * bz;
    const cc = cx * cx + cy * cy + cz * cz;
    const bc = bx * cx + by * cy + bz * cz;
    const [d3, d4] = [d1 - bb, d2 - bc];
    if (d3 >= 0 && d4 <= d3) return from(1, 0);
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) return from(d1 / (d1 - d3), 0);
    const [d5, d6] = [d1 - bc, d2 - cc];
    if (d6 >= 0 && d5 <= d6) return from(0, 1);
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) return from(0, d2 / (d2 - d6));
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
        const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
        return from(1 - w, w);
    }
    const whole = va + vb + vc;
    return whole ? from(vb / whole, vc / whole) : from(0, 0);
}

/** A distance that's worked out at each point of a grid as it's asked for, and read between them. */
class Field {
    private blocks = new Map<number, Float32Array>();
    private lastKey = NaN;
    private last!: Float32Array;

    constructor(private measure: (point: Vec3) => number) {}

    private node(i: number, j: number, k: number): number {
        const key =
            (i >> 4) +
            2048 +
            4096 * ((j >> 4) + 2048 + 4096 * ((k >> 4) + 2048));
        if (key !== this.lastKey) {
            let block = this.blocks.get(key);
            if (!block) {
                block = new Float32Array(SIDE ** 3).fill(-1);
                this.blocks.set(key, block);
            }
            this.last = block;
            this.lastKey = key;
        }
        const block = this.last;
        const at = (i & 15) + SIDE * ((j & 15) + SIDE * (k & 15));
        const known = block[at];
        if (known >= 0) return known;
        return (block[at] = Math.max(
            this.measure([i * STEP, j * STEP, k * STEP]),
            0
        ));
    }

    at(point: Vec3): number {
        const x = point[0] / STEP;
        const y = point[1] / STEP;
        const z = point[2] / STEP;
        const i = Math.floor(x);
        const j = Math.floor(y);
        const k = Math.floor(z);
        const low = this.between(i, j, k, x - i, y - j);
        return low + (this.between(i, j, k + 1, x - i, y - j) - low) * (z - k);
    }

    private between(
        i: number,
        j: number,
        k: number,
        u: number,
        v: number
    ): number {
        const a = this.node(i, j, k);
        const b = this.node(i, j + 1, k);
        const near = a + (this.node(i + 1, j, k) - a) * u;
        const far = b + (this.node(i + 1, j + 1, k) - b) * u;
        return near + (far - near) * v;
    }
}

interface Solid {
    part: Part;
    at: Frame;
    bounds: [Vec3, Vec3];
    triangles?: Triangles;
}

/** How far each point is from the parts on one joint, or on none, where the assembly starts. */
export class Room {
    private groups: Map<number | undefined, Solid[]>;
    private fields = new Map<number | undefined, Field>();

    constructor(
        { parts, places, placed }: Assembly,
        isLeftOut: (part: Part) => boolean
    ) {
        const at = placed("start");
        this.groups = new Map();
        parts.forEach((part, i) => {
            if (isLeftOut(part)) return;
            const joint = jointOf(places[i]);
            const solid = { part, at: at[i], bounds: boundsAt(part, at[i]) };
            this.groups.set(joint, [...(this.groups.get(joint) ?? []), solid]);
        });
    }

    /** In millimeters, or `FAR` where it's further. */
    around(joint: number | undefined, point: Vec3): number {
        let field = this.fields.get(joint);
        if (!field) {
            field = this.fieldOf(this.groups.get(joint) ?? []);
            this.fields.set(joint, field);
        }
        return field.at(point);
    }

    private fieldOf(solids: readonly Solid[]): Field {
        const blocks = new Map<number, Solid[]>();
        const near = (point: Vec3): Solid[] => {
            const block = point.map((value) => Math.floor(value / BLOCK));
            const key = keyOf(block[0], block[1], block[2]);
            let held = blocks.get(key);
            if (!held) {
                held = solids.filter(({ bounds: [least, most] }) =>
                    block.every(
                        (value, axis) =>
                            least[axis] < (value + 1) * BLOCK + FAR &&
                            most[axis] > value * BLOCK - FAR
                    )
                );
                blocks.set(key, held);
            }
            return held;
        };
        return new Field((point) => {
            let least = FAR;
            for (const solid of near(point)) {
                solid.triangles ??= new Triangles(
                    solid.part,
                    solid.at,
                    solid.bounds
                );
                least = solid.triangles.distance(point, least);
                if (least <= 0) return 0;
            }
            return least;
        });
    }
}

/** The joint something goes with, or the first of those it's between. */
function jointOf(place: Place): number | undefined {
    if ("run" in place) return place.run[0].joint;
    if ("strip" in place) return place.strip[0].joint;
    if ("chain" in place) return place.chain[0].joint;
    if ("rope" in place) return place.rope[0].joint;
    if ("loop" in place) return place.loop[0].joint;
    return "own" in place ? place.own.joint : place.joint;
}

function boundsAt({ model }: Part, at: Frame): [Vec3, Vec3] {
    const [least, most] = model.geometry.bounds;
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
        pointFrom(at, [
            i & 1 ? most[0] : least[0],
            i & 2 ? most[1] : least[1],
            i & 4 ? most[2] : least[2]
        ])
    );
    const axis = (pick: (...values: number[]) => number) =>
        [0, 1, 2].map((k) => pick(...corners.map((c) => c[k]))) as Vec3;
    return [axis(Math.min), axis(Math.max)];
}
