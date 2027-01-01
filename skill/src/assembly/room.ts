/** How much room there is around a point, as what's near it moves. */
import {
    type Frame,
    inverse,
    norm,
    pointFrom,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import type { Place, Position } from "./motion.ts";

/** What moves with one joint, by its index, or with nothing. */
export type Group = number | undefined;

/** Further than this counts as far away, in millimeters. */
export const FAR = 12;
/** How much more room a wire needs beside something that turns. */
const TURNING = 3;
/** Between points that distances are worked out at, in millimeters, and how many along each side of a block of them. */
const STEP = 3;
const SIDE = 16;
const BLOCK = STEP * SIDE;
/** How wide the cells that triangles are kept in are. */
const CELL = 8;
/** How far a part turns or slides between places it's looked at. */
const TURN = 30;
const SLIDE_MM = 40;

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

    /** How far along a ray it first meets the surface. */
    hit(from: Vec3, way: Vec3, most: number): number {
        let best = Infinity;
        let last = NaN;
        for (let gone = 0; gone <= most + CELL / 4; gone += CELL / 4) {
            const key = keyOf(
                cellOf(from[0] + way[0] * gone),
                cellOf(from[1] + way[1] * gone),
                cellOf(from[2] + way[2] * gone)
            );
            if (key === last) continue;
            last = key;
            for (const i of this.cells.get(key) ?? []) {
                const found = meets(from, way, this.points, i);
                if (found <= most && found < best) best = found;
            }
            if (best < gone) break;
        }
        return best;
    }

    /** Each triangle's corners. */
    *all(): Generator<[Vec3, Vec3, Vec3]> {
        const { points } = this;
        for (let i = 0; i < points.length; i += 9) {
            yield [0, 3, 6].map(
                (k): Vec3 => [
                    points[i + k],
                    points[i + k + 1],
                    points[i + k + 2]
                ]
            ) as [Vec3, Vec3, Vec3];
        }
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

function meets(o: Vec3, d: Vec3, t: Float64Array, i: number): number {
    const [ax, ay, az] = [t[i], t[i + 1], t[i + 2]];
    const [bx, by, bz] = [t[i + 3] - ax, t[i + 4] - ay, t[i + 5] - az];
    const [cx, cy, cz] = [t[i + 6] - ax, t[i + 7] - ay, t[i + 8] - az];
    const px = d[1] * cz - d[2] * cy;
    const py = d[2] * cx - d[0] * cz;
    const pz = d[0] * cy - d[1] * cx;
    const det = bx * px + by * py + bz * pz;
    if (Math.abs(det) < 1e-9) return Infinity;
    const [tx, ty, tz] = [o[0] - ax, o[1] - ay, o[2] - az];
    const u = (tx * px + ty * py + tz * pz) / det;
    if (u < -1e-6 || u > 1 + 1e-6) return Infinity;
    const qx = ty * bz - tz * by;
    const qy = tz * bx - tx * bz;
    const qz = tx * by - ty * bx;
    const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < -1e-6 || u + v > 1 + 1e-6) return Infinity;
    const along = (cx * qx + cy * qy + cz * qz) / det;
    return along > 1e-4 ? along : Infinity;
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

export interface Solid {
    part: Part;
    at: Frame;
    group: Group;
    bounds: [Vec3, Vec3];
    isTurning: boolean;
    triangles?: Triangles;
}

/** How one group is seen from another: where each of its places takes a point. */
interface Seen {
    group: Group;
    frames: Frame[];
}

export class Room {
    readonly solids: Solid[];
    private groups: Map<Group, Solid[]>;
    private near = new Map<Group, Field>();
    private swept = new Map<Group, Field>();
    private views = new Map<Group, Seen[]>();
    private poses: Position[];
    private moved = new Map<number, Position[]>();

    constructor(
        readonly assembly: Assembly,
        isTurning: (part: Part) => boolean,
        isLeftOut: (part: Part) => boolean
    ) {
        const at = assembly.placed("start");
        this.solids = assembly.parts.flatMap((part, i) => {
            if (isLeftOut(part)) return [];
            return [
                {
                    part,
                    at: at[i],
                    group: groupOf(assembly.places[i]),
                    bounds: boundsAt(part, at[i]),
                    isTurning: isTurning(part)
                }
            ];
        });
        this.groups = Map.groupBy(this.solids, ({ group }) => group);
        this.poses = assembly.poses.map((pose) => assembly.positionIn(pose));
    }

    trianglesOf(solid: Solid): Triangles {
        return (solid.triangles ??= new Triangles(
            solid.part,
            solid.at,
            solid.bounds
        ));
    }

    /** Whether everything else on its group is further from a point than that. */
    isClearBeside(own: Solid, point: Vec3, by: number): boolean {
        return this.groups
            .get(own.group)!
            .every(
                (solid) =>
                    solid === own ||
                    gapTo(point, solid.bounds) >= by * by ||
                    this.trianglesOf(solid).distance(point, by) >= by
            );
    }

    /** What a group is on, and the mover between them. */
    parentOf(group: number): Group {
        return this.assembly.motion.joints[group].parent;
    }

    /** The groups from one to another, by what each is on. */
    groupsBetween(from: Group, to: Group): Group[] {
        const up = (group: Group): Group[] => {
            const found = [group];
            while (group !== undefined) {
                group = this.parentOf(group);
                found.push(group);
            }
            return found;
        };
        const [a, b] = [up(from), up(to)];
        const meet = a.find((group) => b.includes(group));
        return [
            ...a.slice(0, a.indexOf(meet) + 1),
            ...b.slice(0, b.indexOf(meet)).reverse()
        ];
    }

    /** Everywhere the mover between two groups takes them, the start first. */
    positionsOf(child: number): Position[] {
        const known = this.moved.get(child);
        if (known) return known;
        const { motion } = this.assembly;
        const { mover } = motion.joints[child];
        const own = motion.movers[mover];
        const { id, range, type, units } = own.follows
            ? motion.movers[own.follows.mover]
            : own;
        const [least, most] = range ?? [0, 0];
        const step =
            type === "turn" ? TURN : SLIDE_MM / (units === "in" ? 25.4 : 1);
        const count = Math.max(1, Math.ceil((most - least) / step));
        const amounts = range
            ? Array.from(
                  { length: count + 1 },
                  (_, i) => least + ((most - least) * i) / count
              )
            : [];
        const found = [
            ...this.poses,
            ...amounts.flatMap(
                (amount) => this.assembly.moveTo({ [id]: amount }) ?? []
            )
        ];
        this.moved.set(child, found);
        return found;
    }

    /** Everywhere two groups are looked at beside each other. */
    positionsFor(from: Group, to: Group): Position[] {
        if (from === to) return this.poses.slice(0, 1);
        if (from !== undefined && this.parentOf(from) === to) {
            return this.positionsOf(from);
        }
        if (to !== undefined && this.parentOf(to) === from) {
            return this.positionsOf(to);
        }
        return this.poses;
    }

    /** What takes a point on one group, where it starts, to where it is beside another, for each place they can be. */
    between(from: Group, to: Group): Frame[] {
        const positions = this.positionsFor(from, to);
        const frames = new Map<string, Frame>();
        for (const position of positions) {
            const seen = this.seenIn(position, from, to);
            const key = [seen.origin, seen.x, seen.z]
                .flat()
                .map((value) => value.toFixed(2))
                .join();
            if (!frames.has(key)) frames.set(key, seen);
        }
        return [...frames.values()];
    }

    private seenIn({ joints }: Position, from: Group, to: Group): Frame {
        const own = from === undefined ? undefined : joints[from];
        const other = to === undefined ? undefined : inverse(joints[to]);
        if (!own) return other ?? START;
        return other ? within(other, own) : own;
    }

    /** How far a point is from what's on one group, where that starts. */
    nearTo(group: Group): Field {
        const known = this.near.get(group);
        if (known) return known;
        const solids = this.groups.get(group) ?? [];
        const blocks = new Map<number, Solid[]>();
        const around = (point: Vec3): Solid[] => {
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
        const made = new Field((point) => {
            let least = FAR;
            for (const solid of around(point)) {
                const spare = solid.isTurning ? TURNING : 0;
                const found = this.trianglesOf(solid).distance(
                    point,
                    least + spare
                );
                least = Math.min(least, found - spare);
                if (least <= 0) return 0;
            }
            return least;
        });
        this.near.set(group, made);
        return made;
    }

    /** Every group but its own, and how it's seen from there. */
    private viewsFrom(group: Group): Seen[] {
        let views = this.views.get(group);
        if (!views) {
            views = [...this.groups.keys()]
                .filter((other) => other !== group)
                .map((other) => ({
                    group: other,
                    frames: this.between(group, other)
                }));
            this.views.set(group, views);
        }
        return views;
    }

    private boundsOf(group: Group): [Vec3, Vec3] {
        const all = this.groups.get(group)!.map(({ bounds }) => bounds);
        const axis = (end: 0 | 1, pick: (...values: number[]) => number) =>
            [0, 1, 2].map((k) => pick(...all.map((b) => b[end][k]))) as Vec3;
        return [axis(0, Math.min), axis(1, Math.max)];
    }

    /** How much room there is around a point on a group, wherever everything moves. */
    around(group: Group): Field {
        let field = this.swept.get(group);
        if (!field) {
            const own = this.nearTo(group);
            const others = this.viewsFrom(group).map(({ group, frames }) => ({
                field: this.nearTo(group),
                bounds: this.boundsOf(group),
                frames
            }));
            field = new Field((point) => {
                let least = own.at(point);
                for (const { field, bounds, frames } of others) {
                    for (const frame of frames) {
                        if (least < 0.5) return least;
                        const seen = pointFrom(frame, point);
                        if (gapTo(seen, bounds) >= least * least) continue;
                        least = Math.min(least, field.at(seen));
                    }
                }
                return least;
            });
            this.swept.set(group, field);
        }
        return field;
    }
}

const START: Frame = {
    origin: [0, 0, 0],
    x: [1, 0, 0],
    y: [0, 1, 0],
    z: [0, 0, 1]
};

const SMALL =
    /\b(screw|bolt|nut|washer|rivet|bearing|bushing|collar|spacer|pin|patch)s?( \d+)?$/i;

/** Screws and the like, which nothing is tied to. */
export function isSmall({ id, model }: Part): boolean {
    return (
        Boolean(model.fastener) ||
        /^(fasteners|bearings|shaft)/.test(model.part ?? "") ||
        SMALL.test(id)
    );
}

export function groupOf(place: Place): Group {
    if ("run" in place) return place.run[0].joint;
    if ("strip" in place) return place.strip[0].joint;
    if ("chain" in place) return place.chain[0].joint;
    if ("rope" in place) return place.rope[0].joint;
    if ("loop" in place) return place.loop[0].joint;
    return place.joint;
}

export function boundsAt({ model }: Part, at: Frame): [Vec3, Vec3] {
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

export function apart(a: Vec3, b: Vec3): number {
    return norm(sub(a, b));
}
