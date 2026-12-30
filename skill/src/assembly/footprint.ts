/** An assembly seen from above, in millimeters. */

import { add, type Frame, type Vec3 } from "./frames.ts";
import type { Mesh } from "./geometry.ts";
import type { Assembly } from "./load.ts";

export type Point = [number, number];

/** The outline a string pulled around points on the floor would make, counterclockwise. */
export function footprint(points: readonly Vec3[]): Point[] {
    const sorted = points
        .map(([x, y]): Point => [x, y])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (from: Point[]) => {
        const chain: Point[] = [];
        for (const point of from) {
            while (
                chain.length > 1 &&
                turn(chain.at(-2)!, chain.at(-1)!, point) <= 1e-9
            ) {
                chain.pop();
            }
            chain.push(point);
        }
        return chain.slice(0, -1);
    };
    const outline = [...half(sorted), ...half(sorted.reverse())];
    return outline.length ? outline : sorted.slice(0, 1);
}

/** What a mesh is like turned one way, before it's moved: copies of a part, and poses, share it. */
interface Turned {
    span?: [Vec3, Vec3];
    outline?: Point[];
}

const known = new WeakMap<Mesh, Map<string, Turned>>();
/** Enough for a robot's poses. Something dragged around has no end of them. */
const MOST_TURNS = 64;

function turnedAs(mesh: Mesh, { x, y, z }: Frame): Turned {
    let turns = known.get(mesh);
    if (!turns) known.set(mesh, (turns = new Map<string, Turned>()));
    const key = [...x, ...y, ...z].join();
    let found = turns.get(key);
    if (!found) {
        if (turns.size >= MOST_TURNS) turns.clear();
        turns.set(key, (found = {}));
    }
    return found;
}

/** The box around a mesh where it's placed. */
export function spanAt(mesh: Mesh, at: Frame): [Vec3, Vec3] {
    const turned = turnedAs(mesh, at);
    const [least, most] = (turned.span ??= spanOf(mesh, at));
    return [add(least, at.origin), add(most, at.origin)];
}

function spanOf({ triangles: t }: Mesh, { x, y, z }: Frame): [Vec3, Vec3] {
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 3; k++) {
        const [a, b, c] = [x[k], y[k], z[k]];
        let [from, to] = [Infinity, -Infinity];
        for (let i = 0; i < t.length; i += 3) {
            const value = a * t[i] + (b * t[i + 1] + c * t[i + 2]);
            if (value < from) from = value;
            if (value > to) to = value;
        }
        least[k] = from;
        most[k] = to;
    }
    return [least, most];
}

/** A mesh's own `footprint`, where it's placed. */
export function footprintAt(mesh: Mesh, at: Frame): Point[] {
    const turned = turnedAs(mesh, at);
    const [x, y] = at.origin;
    return (turned.outline ??= outlineOf(mesh, at)).map(([px, py]) => [
        px + x,
        py + y
    ]);
}

/** Ways to look for a mesh's furthest corners, before going through the rest. */
const WAYS = Array.from({ length: 16 }, (_, i): Point => {
    const angle = (i * Math.PI) / 8;
    return [Math.cos(angle), Math.sin(angle)];
});

function outlineOf({ triangles: t }: Mesh, { x, y, z }: Frame): Point[] {
    const flat = new Float64Array((t.length / 3) * 2);
    for (let i = 0, n = 0; i < t.length; i += 3, n += 2) {
        flat[n] = x[0] * t[i] + (y[0] * t[i + 1] + z[0] * t[i + 2]);
        flat[n + 1] = x[1] * t[i] + (y[1] * t[i + 1] + z[1] * t[i + 2]);
    }
    const furthest = WAYS.map(([wx, wy]): Vec3 => {
        let [best, most] = [0, -Infinity];
        for (let n = 0; n < flat.length; n += 2) {
            const value = wx * flat[n] + wy * flat[n + 1];
            if (value > most) [best, most] = [n, value];
        }
        return [flat[best], flat[best + 1], 0];
    });
    const rough = footprint(furthest);
    // Nearly every corner is inside the rough one, and can't be on the outline
    const kept = [...furthest];
    for (let n = 0; n < flat.length; n += 2) {
        const point: Point = [flat[n], flat[n + 1]];
        const isInside = rough.every(
            (from, i) => turn(from, rough[(i + 1) % rough.length], point) > 1e-9
        );
        if (!isInside) kept.push([...point, 0]);
    }
    return footprint(kept);
}

const outlines = new WeakMap<Assembly, Point[]>();

/** The outline of the parts a file says are its frame, or of them all, at the start. */
export function frameOutline(assembly: Assembly): Point[] {
    const { file, parts, placed } = assembly;
    const found = outlines.get(assembly);
    if (found) return found;
    const names = file.limits?.frame;
    const frames = placed("start");
    const outline = footprint(
        parts.flatMap(({ id, entry, model }, i) => {
            if (names && !names.includes(id) && !names.includes(entry.id)) {
                return [];
            }
            return footprintAt(model.geometry.mesh, frames[i]).map(
                ([x, y]): Vec3 => [x, y, 0]
            );
        })
    );
    outlines.set(assembly, outline);
    return outline;
}

function turn([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): number {
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

export function perimeter(outline: readonly Point[]): number {
    return outline.reduce((sum, [x, y], i) => {
        const [nextX, nextY] = outline[(i + 1) % outline.length];
        return sum + Math.hypot(nextX - x, nextY - y);
    }, 0);
}

/** How far a point is outside an outline, or 0 inside it. */
export function outsideBy(outline: readonly Point[], [x, y]: Point): number {
    // Most are inside, which is quicker to tell than how far away a side is
    let isOutside = false;
    for (let i = 0; i < outline.length && !isOutside; i++) {
        const from = outline[i];
        const to = outline[i + 1 === outline.length ? 0 : i + 1];
        isOutside =
            (to[0] - from[0]) * (y - from[1]) -
                (to[1] - from[1]) * (x - from[0]) <
            -1e-6;
    }
    if (!isOutside) return 0;
    let nearest = Infinity;
    for (let i = 0; i < outline.length; i++) {
        const from = outline[i];
        const to = outline[i + 1 === outline.length ? 0 : i + 1];
        const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
        const [px, py] = [x - from[0], y - from[1]];
        const along = (px * dx + py * dy) / (dx * dx + dy * dy || 1);
        const t = Math.max(0, Math.min(1, along));
        const [offX, offY] = [px - dx * t, py - dy * t];
        nearest = Math.min(nearest, offX * offX + offY * offY);
    }
    return Math.sqrt(nearest);
}

/** How far apart two outlines are, or 0 where they meet. */
export function apart(a: readonly Point[], b: readonly Point[]): number {
    // The nearest two points include a corner of one or the other
    return Math.min(
        ...a.map((point) => outsideBy(b, point)),
        ...b.map((point) => outsideBy(a, point))
    );
}

/** Whether an outline fits a rectangle, turned any way. It fits one along a side of the outline, if at all. */
export function fits(outline: readonly Point[], x: number, y: number): boolean {
    const [short, long] = [Math.min(x, y) + 0.05, Math.max(x, y) + 0.05];
    return outline.some((from, i) => {
        const to = outline[(i + 1) % outline.length];
        const size = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        const [ux, uy] = [(to[0] - from[0]) / size, (to[1] - from[1]) / size];
        const across = outline.map(([px, py]) => px * ux + py * uy);
        const up = outline.map(([px, py]) => py * ux - px * uy);
        const sides = [across, up].map(
            (values) => Math.max(...values) - Math.min(...values)
        );
        return Math.min(...sides) <= short && Math.max(...sides) <= long;
    });
}
