/** Finds how one model of a part has to turn and move to be where another model of it is. */
import { perpendicular } from "../../../fs/src/eval/vectors.ts";
import {
    cross,
    dot,
    type Frame,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    unit,
    type Vec3,
    within
} from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import { snapped } from "./snap.ts";

/** How far apart two models of the same part can be, in millimeters: one can leave out threads, pockets and rounds. */
const SAME_SIZE = 1;
const SAME_SURFACE = 0.6;
const SAME_VOLUME = 0.45;
/** The same for a model that's only the part's outline, or one of a slightly older version. */
export const OUTLINE: Loose = {
    size: 6,
    share: 0.14,
    surface: 3,
    // An outline leaves out much of what's between a device's parts
    most: 0.4
};
/** The same for another version of a device, which only its name says is one. */
export const VERSION: Loose = { size: 16, share: 0.32, surface: 6, most: 0.4 };
/** How much further its surface can be once its holes line up, since its outline was made to fit best. */
const SNAPPED = 0.5;
const LOOSE_FAR = 8;
const FIELD_CELLS = 100;
/** Near enough to be the part, and turned right but for what's nearly the same another way around, such as a plate with a wider hole on one side. */
const CLOSE = 0.15;
/** How much nearer another way has to be than one that's close. */
const NEARER = 0.02;
/** How much of one has to be on the other. A gear's teeth can be anywhere around its bore. */
const MOST = 0.6;
/** Past this, a point is only far away. */
const FAR = 1;
const SAMPLES = 240;
const DIRECTIONS = 40;
/** How many of a model's own sides to try against each of the other's, as two gears' teeth can differ. */
const SIDES = 3;
const TURNS = 12;
const SAME_WAY = Math.cos((2 * Math.PI) / 180);

export interface Loose {
    /** How much longer one can be, at most, and of its length. */
    size: number;
    share: number;
    /** How far a point on one can be from the other, and how many have to be. */
    surface: number;
    most: number;
}

export interface Fit {
    /** From the first's axes to the second's. */
    at: Frame;
    /** How far the first's surface is from the second's, on average. */
    off: number;
    /** How different their volumes are, of the whole. */
    volume: number;
}

/** Where other models of one part would go. Loosely, for a device drawn as little more than its box. */
export class Fitter {
    private readonly ways: Way[];
    private readonly surface: Surface | Field;
    private readonly volume: number;

    constructor(
        private readonly target: Geometry,
        private readonly loose?: Loose
    ) {
        this.ways = waysOf(target);
        this.surface = loose ? new Field(target, loose) : new Surface(target);
        this.volume = volumeOf(target);
    }

    fit(model: Geometry): Fit | undefined {
        const own = volumeOf(model);
        const volume = Math.abs(own - this.volume) / Math.max(own, this.volume);
        if (volume > SAME_VOLUME && !this.loose) return undefined;
        const ways = waysOf(model);
        const [z] = ways;
        if (!z) return undefined;
        const points = samplesOf(model);
        const few = points.filter((_, i) => i % 8 === 0);
        const across = ways.filter(({ way }) => isAcross(way, z.way));
        let best: Fit | undefined;
        for (const x of across.length ? across.slice(0, SIDES) : [undefined]) {
            const from = turned(z.way, x?.way);
            best = this.near(model, from, points, few, volume, best);
            if (best && best.off < CLOSE) break;
        }
        return best && this.loose
            ? this.settled(model, points, best, this.loose)
            : best;
    }

    /** Where its holes say it goes, unless its outline then fits much worse. */
    private settled(
        model: Geometry,
        points: Vec3[],
        fit: Fit,
        { surface }: Loose
    ): Fit {
        const at = snapped(model, this.target, fit.at, surface);
        if (!at) return fit;
        const off = this.surface.offOf(points, at);
        return off < fit.off + SNAPPED ? { ...fit, at } : fit;
    }

    private near(
        model: Geometry,
        from: Frame,
        points: Vec3[],
        few: Vec3[],
        volume: number,
        best: Fit | undefined
    ): Fit | undefined {
        const size = extentsIn(model, from);
        for (const to of this.turns(size.map(lengthOf))) {
            const extents = extentsIn(this.target, to);
            if (!this.isNear(lengthOf(extents[1]), lengthOf(size[1]))) continue;
            for (const [there, here] of this.meetings(extents, size)) {
                const at = within(
                    { ...to, origin: pointFrom(to, there) },
                    inverse({ ...from, origin: pointFrom(from, here) })
                );
                const isClose = best !== undefined && best.off < CLOSE;
                const limit =
                    (best?.off ?? this.surface.far) - (isClose ? NEARER : 0);
                if (this.surface.offOf(few, at) > limit * 1.5) continue;
                const off = this.surface.offOf(points, at);
                if (off < limit) best = { at, off, volume };
            }
            if (best && best.off < NEARER) break;
        }
        return best;
    }

    /** Which point of each goes together: their middles, or loosely the middles of any two sides. */
    private meetings(there: Extents, here: Extents): [Vec3, Vec3][] {
        if (!this.loose) return [[middleOf(there), middleOf(here)]];
        let found: [number[], number[]][] = [[[], []]];
        for (const axis of [0, 1, 2]) {
            const [a, b] = [there[axis], here[axis]];
            const isSame = Math.abs(lengthOf(a) - lengthOf(b)) < 0.5;
            found = (isSame ? [0.5] : [0.5, 0, 1]).flatMap((share) =>
                found.map(([p, q]): [number[], number[]] => [
                    [...p, a[0] + share * lengthOf(a)],
                    [...q, b[0] + share * lengthOf(b)]
                ])
            );
        }
        return found as [Vec3, Vec3][];
    }

    private isNear(a: number, b: number): boolean {
        const limit = this.loose
            ? Math.max(
                  SAME_SIZE,
                  Math.min(this.loose.size, this.loose.share * Math.max(a, b))
              )
            : SAME_SIZE;
        return Math.abs(a - b) < limit;
    }

    /** Each way its own faces could be a model's X and Z, for one of this size. */
    private turns([x, , z]: number[]): Frame[] {
        const across = this.ways.filter(({ length }) => this.isNear(length, x));
        return this.ways
            .filter(({ length }) => this.isNear(length, z))
            .flatMap((up) => {
                const found = across
                    .filter(({ way }) => isAcross(way, up.way))
                    .slice(0, TURNS);
                return found.length
                    ? found.map(({ way }) => turned(up.way, way))
                    : [turned(up.way)];
            });
    }
}

/** A direction a part's faces look, or its holes run. */
interface Way {
    way: Vec3;
    area: number;
    /** The part's, along it. */
    length: number;
}

type Extents = [number, number][];

const isAcross = (a: Vec3, b: Vec3) => Math.abs(dot(a, b)) < 0.002;
const lengthOf = ([low, high]: [number, number]) => high - low;
const middleOf = (extents: Extents) =>
    extents.map(([low, high]) => (low + high) / 2) as Vec3;

function turned(z: Vec3, across = perpendicular(z)): Frame {
    const x = unit(sub(across, scale(z, dot(across, z))));
    return { origin: [0, 0, 0], x, y: cross(z, x), z };
}

/** The directions most of its surface looks, the most first. */
function waysOf(geometry: Geometry): Way[] {
    const found = new Map<string, { sum: Vec3; area: number }>();
    const count = (way: Vec3, area: number) => {
        const key = way.map((each) => Math.round(each * 200)).join();
        const known = found.get(key) ?? { sum: [0, 0, 0], area: 0 };
        known.sum = known.sum.map((each, i) => each + way[i] * area) as Vec3;
        known.area += area;
        found.set(key, known);
    };
    const { triangles, normals } = geometry.mesh;
    for (let i = 0; i < triangles.length; i += 9) {
        const [p, q, r] = [0, 3, 6].map(
            (k): Vec3 => [
                triangles[i + k],
                triangles[i + k + 1],
                triangles[i + k + 2]
            ]
        );
        const k = i / 3;
        count(
            [normals[k], normals[k + 1], normals[k + 2]],
            norm(cross(sub(q, p), sub(r, p)))
        );
    }
    for (const { start, end, radius } of [
        ...geometry.holes,
        ...geometry.shanks
    ]) {
        const along = sub(end, start);
        if (norm(along) < 1e-6) continue;
        const area = 2 * Math.PI * radius * norm(along);
        count(unit(along), area);
        count(scale(unit(along), -1), area);
    }
    const ways: Omit<Way, "length">[] = [];
    for (const { sum, area } of [...found.values()].sort(
        (a, b) => b.area - a.area
    )) {
        if (ways.length === DIRECTIONS) break;
        if (norm(sum) < 1e-9) continue;
        const way = unit(sum);
        const same = ways.find((each) => dot(each.way, way) > SAME_WAY);
        if (same) same.area += area;
        else ways.push({ way, area });
    }
    return ways
        .sort((a, b) => b.area - a.area)
        .map((each) => ({
            ...each,
            length: lengthOf(extentsIn(geometry, turned(each.way))[2])
        }));
}

function extentsIn(
    { mesh: { triangles } }: Geometry,
    { x, y, z }: Frame
): [number, number][] {
    return [x, y, z].map((axis) => {
        let [low, high] = [Infinity, -Infinity];
        for (let i = 0; i < triangles.length; i += 3) {
            const at =
                triangles[i] * axis[0] +
                triangles[i + 1] * axis[1] +
                triangles[i + 2] * axis[2];
            if (at < low) low = at;
            if (at > high) high = at;
        }
        return [low, high];
    });
}

/** Points spread evenly over its surface, the same ones each time. */
function samplesOf({ mesh: { triangles } }: Geometry): Vec3[] {
    const corners = (i: number) =>
        [0, 3, 6].map((k) => [
            ...triangles.subarray(i + k, i + k + 3)
        ]) as Vec3[];
    const areas: number[] = [];
    let total = 0;
    for (let i = 0; i < triangles.length; i += 9) {
        const [p, q, r] = corners(i);
        total += norm(cross(sub(q, p), sub(r, p)));
        areas.push(total);
    }
    const found: Vec3[] = [];
    let at = 0;
    for (let k = 0; k < SAMPLES; k++) {
        const aim = ((k + 0.5) / SAMPLES) * total;
        while (at < areas.length - 1 && areas[at] < aim) at++;
        const [p, q, r] = corners(at * 9);
        const [u, v] = [(k * 0.754877) % 1, (k * 0.569841) % 1];
        const [s, t] = u + v > 1 ? [1 - u, 1 - v] : [u, v];
        found.push(
            p.map(
                (each, i) => each + s * (q[i] - each) + t * (r[i] - each)
            ) as Vec3
        );
    }
    return found;
}

/** A part's triangles by where they are, to find the nearest to a point. */
class Surface {
    private readonly cells = new Map<string, number[]>();
    private readonly cell: number;
    private readonly triangles: Float64Array;

    readonly far = FAR;

    constructor({ mesh: { triangles }, bounds: [low, high] }: Geometry) {
        this.triangles = triangles;
        this.cell = Math.max(FAR / 2, norm(sub(high, low)) / 60);
        for (let i = 0; i < triangles.length; i += 9) {
            const [least, most] = [Math.min, Math.max].map((pick, side) =>
                [0, 1, 2].map((axis) =>
                    Math.floor(
                        (pick(
                            triangles[i + axis],
                            triangles[i + 3 + axis],
                            triangles[i + 6 + axis]
                        ) +
                            (side ? FAR : -FAR)) /
                            this.cell
                    )
                )
            );
            for (let x = least[0]; x <= most[0]; x++) {
                for (let y = least[1]; y <= most[1]; y++) {
                    for (let z = least[2]; z <= most[2]; z++) {
                        const key = `${x},${y},${z}`;
                        const known = this.cells.get(key);
                        if (known) known.push(i);
                        else this.cells.set(key, [i]);
                    }
                }
            }
        }
    }

    /** How far these points are from it on average once moved, or past any limit if too few are on it. */
    offOf(points: readonly Vec3[], at: Frame): number {
        return averageOf(
            points.map((point) => this.distance(pointFrom(at, point))),
            SAME_SURFACE,
            MOST
        );
    }

    private distance(point: Vec3): number {
        const key = point.map((each) => Math.floor(each / this.cell)).join();
        let least = FAR;
        for (const i of this.cells.get(key) ?? []) {
            least = Math.min(least, this.toTriangle(point, i));
        }
        return least;
    }

    /** Written out in full, as it's asked millions of times. */
    private toTriangle([px, py, pz]: Vec3, i: number): number {
        const t = this.triangles;
        const [ax, ay, az] = [px - t[i], py - t[i + 1], pz - t[i + 2]];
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
        const uu = ux * ux + uy * uy + uz * uz;
        const uv = ux * vx + uy * vy + uz * vz;
        const vv = vx * vx + vy * vy + vz * vz;
        const pu = ax * ux + ay * uy + az * uz;
        const pv = ax * vx + ay * vy + az * vz;
        const to = (s: number, r: number) =>
            Math.hypot(
                ax - s * ux - r * vx,
                ay - s * uy - r * vy,
                az - s * uz - r * vz
            );
        const area = uu * vv - uv * uv;
        if (area > 0) {
            const s = (vv * pu - uv * pv) / area;
            const r = (uu * pv - uv * pu) / area;
            if (s >= 0 && r >= 0 && s + r <= 1) return to(s, r);
        }
        const cut = (each: number) => Math.max(0, Math.min(1, each || 0));
        const across = cut((pv - pu + uu - uv) / (uu - 2 * uv + vv));
        return Math.min(
            to(cut(pu / uu), 0),
            to(0, cut(pv / vv)),
            to(1 - across, across)
        );
    }
}

function averageOf(off: readonly number[], same: number, most: number): number {
    const on = off.filter((each) => each < same).length;
    return on < off.length * most
        ? Infinity
        : off.reduce((sum, each) => sum + each, 0) / off.length;
}

/** How far from a surface each small box of space is, which is rougher than its triangles and far quicker to ask. */
class Field {
    readonly far = LOOSE_FAR;
    private readonly cell: number;
    private readonly low: Vec3;
    private readonly size: Vec3;
    private readonly off: Float32Array;

    constructor(
        { mesh: { triangles }, bounds: [low, high] }: Geometry,
        private readonly loose: Loose
    ) {
        const span = sub(high, low);
        this.cell = Math.max(0.5, Math.max(...span) / FIELD_CELLS);
        this.low = low.map((each) => each - LOOSE_FAR) as Vec3;
        this.size = span.map(
            (each) => Math.ceil((each + 2 * LOOSE_FAR) / this.cell) + 1
        ) as Vec3;
        const [x, y, z] = this.size;
        this.off = new Float32Array(x * y * z).fill(LOOSE_FAR);
        for (let i = 0; i < triangles.length; i += 9) {
            const [p, q, r] = [0, 3, 6].map(
                (k): Vec3 => [
                    triangles[i + k],
                    triangles[i + k + 1],
                    triangles[i + k + 2]
                ]
            );
            const [u, v] = [sub(q, p), sub(r, p)];
            const steps = Math.ceil(
                Math.max(norm(u), norm(v), norm(sub(u, v))) / this.cell
            );
            for (let s = 0; s <= steps; s++) {
                for (let t = 0; s + t <= steps; t++) {
                    const point = p.map(
                        (each, axis) =>
                            each + (s * u[axis] + t * v[axis]) / (steps || 1)
                    ) as Vec3;
                    this.off[this.indexOf(point)!] = 0;
                }
            }
        }
        this.spread(1);
        this.spread(-1);
    }

    offOf(points: readonly Vec3[], at: Frame): number {
        return averageOf(
            points.map((point) => {
                const index = this.indexOf(pointFrom(at, point));
                return index === undefined ? LOOSE_FAR : this.off[index];
            }),
            this.loose.surface,
            this.loose.most
        );
    }

    private indexOf(point: Vec3): number | undefined {
        const [x, y, z] = point.map((each, axis) =>
            Math.floor((each - this.low[axis]) / this.cell)
        );
        const [a, b, c] = this.size;
        if (x < 0 || y < 0 || z < 0 || x >= a || y >= b || z >= c) {
            return undefined;
        }
        return x + a * (y + b * z);
    }

    /** Takes each box's distance on to those after it, one way through them all. */
    private spread(way: 1 | -1): void {
        const [a, b, c] = this.size;
        const before = [-1, 0, 1]
            .flatMap((z) =>
                [-1, 0, 1].flatMap((y) =>
                    [-1, 0, 1].map((x): Vec3 => [x, y, z])
                )
            )
            .filter(([x, y, z]) => x + 3 * y + 9 * z < 0)
            .map(([x, y, z]) => ({
                x: x * way,
                y: y * way,
                z: z * way,
                far: Math.hypot(x, y, z) * this.cell
            }));
        const count = a * b * c;
        for (let n = 0; n < count; n++) {
            const i = way === 1 ? n : count - 1 - n;
            const x = i % a;
            const y = Math.floor(i / a) % b;
            const z = Math.floor(i / (a * b));
            let least = this.off[i];
            for (const step of before) {
                const [p, q, r] = [x + step.x, y + step.y, z + step.z];
                if (p < 0 || q < 0 || r < 0 || p >= a || q >= b || r >= c) {
                    continue;
                }
                const next = this.off[p + a * (q + b * r)] + step.far;
                if (next < least) least = next;
            }
            this.off[i] = least;
        }
    }
}

export function volumeOf({ mesh: { triangles } }: Geometry): number {
    let sum = 0;
    for (let i = 0; i < triangles.length; i += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = triangles.subarray(
            i,
            i + 9
        );
        sum +=
            ax * (by * cz - bz * cy) +
            ay * (bz * cx - bx * cz) +
            az * (bx * cy - by * cx);
    }
    return Math.abs(sum / 6);
}
