/** One flat side of a part: where there's material, and the ribs in it a zip tie can go around. */
import { add, cross, dot, scale, sub, unit, type Vec3 } from "./frames.ts";
import type { Mesh } from "./geometry.ts";
import { plateShapeOf } from "./plate-shape.ts";

type Point = [number, number];

/** In millimeters. */
const SAME_PLANE = 0.05;
const CELL = 8;
/** The widest a zip tie goes around, and how finely that's measured. */
const WIDEST = 25;
const FINE = 0.5;
/** How far it has to be open past each edge of a rib: a screw's hole isn't. */
const OPEN = [1.5, 4, 7];
/** How far a rib may be turned from the wires on it, in degrees: they'd slip out of a tie that runs along them. */
const MOST_TURNED = 60;
const EACH_TURN = 10;
/** What a degree of that counts as, in millimeters of width. */
const PER_DEGREE = 0.05;

/** A rib under some wires. */
export interface Rib {
    /** Its middle. */
    at: Point;
    across: number;
    /** How far it runs from the wires, in degrees. */
    turn: number;
}

/** A flat side, with its own `[x, y]`: the part's own two axes along it, in order. */
export class FlatSide {
    readonly origin: Vec3;
    readonly out: Vec3;
    readonly u: Vec3;
    readonly v: Vec3;
    private cells = new Map<string, number[]>();
    private corners: number[] = [];

    constructor(
        { triangles }: Mesh,
        normal: Vec3,
        readonly thickness: number,
        under: boolean
    ) {
        const k = normal.reduce(
            (best, each, i) =>
                Math.abs(each) > Math.abs(normal[best]) ? i : best,
            0
        );
        const axis = (i: number) =>
            [0, 1, 2].map((each) => (each === i ? 1 : 0)) as Vec3;
        const [first, second] = [0, 1, 2].filter((i) => i !== k).map(axis);
        this.u = unit(sub(first, scale(normal, dot(first, normal))));
        const across = cross(normal, this.u);
        this.v = dot(across, second) < 0 ? scale(across, -1) : across;
        let height = under ? Infinity : -Infinity;
        const pointAt = (i: number): Vec3 => [
            triangles[i],
            triangles[i + 1],
            triangles[i + 2]
        ];
        for (let i = 0; i < triangles.length; i += 3) {
            const own = dot(pointAt(i), normal);
            height = under ? Math.min(height, own) : Math.max(height, own);
        }
        this.out = under ? scale(normal, -1) : normal;
        this.origin = scale(normal, height);
        for (let i = 0; i < triangles.length; i += 9) {
            const own = [i, i + 3, i + 6].map(pointAt);
            const isHere = own.every(
                (point) => Math.abs(dot(point, normal) - height) < SAME_PLANE
            );
            if (isHere) this.keep(own.map((point) => this.pointOf(point)));
        }
    }

    private pointOf(point: Vec3): Point {
        return [dot(point, this.u), dot(point, this.v)];
    }

    private keep(corners: Point[]): void {
        const from = this.corners.length;
        this.corners.push(...corners.flat());
        const [x, y] = [0, 1].map((axis) => {
            const own = corners.map((corner) => corner[axis]);
            return [Math.min(...own), Math.max(...own)].map((value) =>
                Math.floor(value / CELL)
            );
        });
        for (let a = x[0]; a <= x[1]; a++) {
            for (let b = y[0]; b <= y[1]; b++) {
                const key = `${a} ${b}`;
                const held = this.cells.get(key);
                if (held) held.push(from);
                else this.cells.set(key, [from]);
            }
        }
    }

    isSolid([x, y]: Point): boolean {
        const key = `${Math.floor(x / CELL)} ${Math.floor(y / CELL)}`;
        return (this.cells.get(key) ?? []).some((i) => {
            const c = this.corners;
            const side = (a: number, b: number) =>
                (c[i + b] - c[i + a]) * (y - c[i + a + 1]) -
                (c[i + b + 1] - c[i + a + 1]) * (x - c[i + a]);
            const sides = [side(0, 2), side(2, 4), side(4, 0)];
            return (
                sides.every((each) => each >= 0) ||
                sides.every((each) => each <= 0)
            );
        });
    }

    /** The rib at a point, for wires that run that way, in radians. None where it's too wide there, or open. */
    ribAt(point: Point, angle: number): Rib | undefined {
        if (!this.isSolid(point)) return undefined;
        const at = (toward: number, far: number): Point => [
            point[0] + Math.cos(toward) * far,
            point[1] + Math.sin(toward) * far
        ];
        const ribs: Rib[] = [];
        for (let turn = -MOST_TURNED; turn <= MOST_TURNED; turn += EACH_TURN) {
            const toward = angle + ((turn + 90) * Math.PI) / 180;
            const reach = (sign: 1 | -1) => {
                let far = 0;
                while (far < WIDEST && this.isSolid(at(toward, sign * far))) {
                    far += FINE;
                }
                const isOpen = OPEN.every(
                    (past) => !this.isSolid(at(toward, sign * (far + past)))
                );
                return isOpen ? far : Infinity;
            };
            const [ahead, back] = [reach(1), reach(-1)];
            const across = ahead + back;
            if (across > WIDEST) continue;
            ribs.push({ at: at(toward, (ahead - back) / 2), across, turn });
        }
        const sizeOf = ({ across, turn }: Rib) =>
            across + Math.abs(turn) * PER_DEGREE;
        return ribs.length
            ? ribs.reduce((a, b) => (sizeOf(b) < sizeOf(a) ? b : a))
            : undefined;
    }

    at([x, y]: Point): Vec3 {
        return add(this.origin, add(scale(this.u, x), scale(this.v, y)));
    }
}

const known = new WeakMap<Mesh, [FlatSide, FlatSide] | undefined>();

/** A flat part's side, whatever it was made from. None for one that isn't flat. */
export function flatSideOf(mesh: Mesh, under = false): FlatSide | undefined {
    if (!known.has(mesh)) {
        const shape = plateShapeOf(mesh);
        const sideOf = (under: boolean) =>
            new FlatSide(mesh, shape!.normal, shape!.thickness, under);
        known.set(mesh, shape && [sideOf(false), sideOf(true)]);
    }
    return known.get(mesh)?.[under ? 1 : 0];
}
