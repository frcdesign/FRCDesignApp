/**
 * Recorded sketches (see `builtins.ts`) as geometry, in meters in the sketch's plane, for tests to check properties of
 * rather than pictures: that a profile's curves join into closed loops, meet tangent, stay within a radius, and so on.
 *
 * ```
 * const sketch = recordedSketch(context, "profile");
 * for (const loop of sketch.loops()) expect(loop.closed).toBe(true);
 * ```
 */

import { pyMod } from "../util/py-number.ts";
import { Sketch } from "./builtins.ts";
import { layOutText } from "./text.ts";
import { Context, FSArray, FSMap, keyOf, untag, type Value } from "./values.ts";

export type Point = [number, number];

function point(value: Value): Point {
    const coordinates: number[] = [];
    for (let item of (untag(value) as FSArray).items) {
        item = untag(item);
        if (item instanceof FSMap) item = untag(item.getStr("value"));
        coordinates.push(item as number);
    }
    return [coordinates[0]!, coordinates[1]!];
}

function length(value: Value): number {
    value = untag(value);
    if (value instanceof FSMap) return untag(value.getStr("value")) as number;
    return value as number;
}

export function dist(a: readonly number[], b: readonly number[]): number {
    return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
}

/**
 * A line, an arc (with `center`, `radius`, and whether it goes counter clockwise), or a fit spline (through `points`),
 * from `start` to `end`; or a whole circle (`start` and `end` are the same point).
 */
export class Curve {
    constructor(
        public kind: string,
        public id: string,
        public start: Point,
        public end: Point,
        public center: Point | undefined = undefined,
        public radius: number | undefined = undefined,
        public counterClockwise = true,
        public construction = false,
        public points: Point[] | undefined = undefined
    ) {}

    /** The unit direction it's traveling in at its start, or end (a spline's, roughly: along its end segment). */
    tangent(atEnd: boolean): Point {
        let dx: number;
        let dy: number;
        if (this.kind === "line") {
            dx = this.end[0] - this.start[0];
            dy = this.end[1] - this.start[1];
        } else if (this.kind === "spline") {
            const points = this.points!;
            const [a, b] = atEnd ? [points[points.length - 2]!, points[points.length - 1]!] : [points[0]!, points[1]!];
            dx = b[0] - a[0];
            dy = b[1] - a[1];
        } else {
            const p = atEnd ? this.end : this.start;
            const rx = p[0] - this.center![0];
            const ry = p[1] - this.center![1];
            [dx, dy] = this.counterClockwise ? [-ry, rx] : [ry, -rx];
        }
        const norm = Math.hypot(dx, dy);
        return [dx / norm, dy / norm];
    }

    reversed(): Curve {
        const points = this.points?.length ? [...this.points].reverse() : this.points;
        return new Curve(
            this.kind,
            this.id,
            this.end,
            this.start,
            this.center,
            this.radius,
            !this.counterClockwise,
            this.construction,
            points
        );
    }

    /** How far from `origin` it gets. */
    farthest(origin: Point = [0, 0]): number {
        const ends = Math.max(dist(this.start, origin), dist(this.end, origin));
        if (this.kind === "spline") return Math.max(...this.points!.map((p) => dist(p, origin)));
        if (this.kind === "line") return ends;
        // An arc's farthest point is an end, or where it crosses the line from origin through its center
        const center = this.center!;
        const radius = this.radius!;
        const toCenter = dist(center, origin);
        if (toCenter === 0) return radius;
        const direction = [(center[0] - origin[0]) / toCenter, (center[1] - origin[1]) / toCenter];
        const far: Point = [center[0] + direction[0]! * radius, center[1] + direction[1]! * radius];
        return this.kind === "circle" || this.containsAngle(far) ? Math.max(ends, toCenter + radius) : ends;
    }

    /** How near `origin` it gets. */
    nearest(origin: Point = [0, 0]): number {
        const ends = Math.min(dist(this.start, origin), dist(this.end, origin));
        if (this.kind === "spline") return Math.min(...this.points!.map((p) => dist(p, origin)));
        if (this.kind === "line") {
            const [sx, sy] = this.start;
            const dx = this.end[0] - sx;
            const dy = this.end[1] - sy;
            const t = Math.max(0, Math.min(1, ((origin[0] - sx) * dx + (origin[1] - sy) * dy) / (dx * dx + dy * dy)));
            return dist([sx + t * dx, sy + t * dy], origin);
        }
        const center = this.center!;
        const radius = this.radius!;
        const toCenter = dist(center, origin);
        if (toCenter === 0) return radius;
        const direction = [(origin[0] - center[0]) / toCenter, (origin[1] - center[1]) / toCenter];
        const near: Point = [center[0] + direction[0]! * radius, center[1] + direction[1]! * radius];
        if (this.kind === "circle" || this.containsAngle(near)) return Math.abs(toCenter - radius);
        return ends;
    }

    /** Whether a point on an arc's circle is on the arc. */
    containsAngle(p: Point): boolean {
        const center = this.center!;
        const angle = (q: Point): number => Math.atan2(q[1] - center[1], q[0] - center[0]);
        let start = angle(this.start);
        let end = angle(this.end);
        const test = angle(p);
        if (!this.counterClockwise) [start, end] = [end, start];
        const sweep = pyMod(end - start, 2 * Math.PI);
        return pyMod(test - start, 2 * Math.PI) <= sweep;
    }
}

function circleThrough(a: Point, b: Point, c: Point): [Point, number] {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (d === 0) throw new Error("an arc's three points are in a line");
    const a2 = a[0] ** 2 + a[1] ** 2;
    const b2 = b[0] ** 2 + b[1] ** 2;
    const c2 = c[0] ** 2 + c[1] ** 2;
    const x = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d;
    const y = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d;
    return [[x, y], dist([x, y], a)];
}

export class Loop {
    constructor(
        public curves: Curve[],
        public closed: boolean
    ) {}

    /** Each pair of curves which meet, in order (the last and first too, if it's closed). */
    joints(): [Curve, Curve][] {
        const pairs: [Curve, Curve][] = [];
        for (let i = 0; i + 1 < this.curves.length; i++) pairs.push([this.curves[i]!, this.curves[i + 1]!]);
        if (this.closed && this.curves.length > 1) pairs.push([this.curves[this.curves.length - 1]!, this.curves[0]!]);
        return pairs;
    }
}

export class RecordedSketch {
    curves: Curve[] = [];
    points: Point[] = [];

    constructor(public sketch: Sketch) {
        for (const entity of sketch.entities) {
            const value = entity.value;
            const kind = entity.type;
            const construction = value.getStr("construction") === true;
            if (kind === "line") {
                this.curves.push(
                    new Curve("line", entity.id, point(value.getStr("start")), point(value.getStr("end")), undefined, undefined, true, construction)
                );
            } else if (kind === "arc") {
                const start = point(value.getStr("start"));
                const mid = point(value.getStr("mid"));
                const end = point(value.getStr("end"));
                const [center, radius] = circleThrough(start, mid, end);
                const cross = (mid[0] - start[0]) * (end[1] - mid[1]) - (mid[1] - start[1]) * (end[0] - mid[0]);
                this.curves.push(new Curve("arc", entity.id, start, end, center, radius, cross > 0, construction));
            } else if (kind === "circle") {
                const center = point(value.getStr("center"));
                const radius = length(value.getStr("radius"));
                const p: Point = [center[0] + radius, center[1]];
                this.curves.push(new Curve("circle", entity.id, p, p, center, radius, true, construction));
            } else if (kind === "fitSpline") {
                const points = (untag(value.getStr("points")) as FSArray).items.map(point);
                this.curves.push(
                    new Curve("spline", entity.id, points[0]!, points[points.length - 1]!, undefined, undefined, true, construction, points)
                );
            } else if (kind === "text") {
                const layout = layOutText({
                    text: untag(value.getStr("text")) as string,
                    fontName: untag(value.getStr("fontName")) as string,
                    firstCorner: value.getStr("firstCorner") === undefined ? [0, 0] : point(value.getStr("firstCorner")),
                    secondCorner: value.getStr("secondCorner") === undefined ? [0.0254, 0.0254] : point(value.getStr("secondCorner")),
                    mirrorHorizontal: value.getStr("mirrorHorizontal") === true,
                    mirrorVertical: value.getStr("mirrorVertical") === true
                });
                // Its box first, as Onshape makes it: its top is the second construction edge
                layout.box.forEach(([start, end], i) => this.curves.push(new Curve("line", `${entity.id}.box${i}`, start, end, undefined, undefined, true, true)));
                layout.outlines.forEach((outline, i) => {
                    const id = `${entity.id}.${i}`;
                    const [start, end] = [outline.points[0]!, outline.points[outline.points.length - 1]!];
                    this.curves.push(
                        outline.kind === "line"
                            ? new Curve("line", id, start, end, undefined, undefined, true, construction)
                            : new Curve("spline", id, start, end, undefined, undefined, true, construction, outline.points)
                    );
                });
            } else if (kind === "point") {
                this.points.push(point(value.getStr("position")));
            }
        }
    }

    /** The sketch's (non-construction) curves, joined end to end where they meet within `tolerance`. */
    loops(tolerance = 1e-9): Loop[] {
        const remaining = this.curves.filter((curve) => !curve.construction);
        const loops: Loop[] = [];
        while (remaining.length) {
            const first = remaining.shift()!;
            if (first.kind === "circle") {
                loops.push(new Loop([first], true));
                continue;
            }
            const chain = [first];
            for (;;) {
                const end = chain[chain.length - 1]!.end;
                let found = false;
                for (let i = 0; i < remaining.length; i++) {
                    const curve = remaining[i]!;
                    if (curve.kind === "circle") continue;
                    if (dist(curve.start, end) <= tolerance) {
                        chain.push(remaining.splice(i, 1)[0]!);
                        found = true;
                        break;
                    }
                    if (dist(curve.end, end) <= tolerance) {
                        chain.push(remaining.splice(i, 1)[0]!.reversed());
                        found = true;
                        break;
                    }
                }
                if (!found) break;
            }
            loops.push(new Loop(chain, dist(chain[chain.length - 1]!.end, chain[0]!.start) <= tolerance));
        }
        return loops;
    }
}

/** The sketch recorded under the id made of `idComponents` (like `newId() + "profile"`'s "profile"). */
export function recordedSketch(context: Context, ...idComponents: string[]): RecordedSketch {
    const sketch = context.sketches.get(keyOf(new FSArray(idComponents)));
    if (!(sketch instanceof Sketch)) {
        const names = [...context.sketches.values()].map((each) =>
            (untag((each as Sketch).id) as FSArray).items.map(String).join(" + ")
        );
        throw new Error(`No sketch was solved under ${JSON.stringify(idComponents)}: there are ${JSON.stringify(names)}`);
    }
    return new RecordedSketch(sketch);
}
