/** An assembly seen from above, in millimeters. */

import { type Frame, pointFrom, type Vec3 } from "./frames.ts";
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

/** More than any part has copies on a robot. */
const MOST_KEPT = 1000;

const known = new WeakMap<Mesh, Float64Array>();

/** A mesh's corners, each once: three numbers each, since a robot has millions. */
function cornersOf(mesh: Mesh): Float64Array {
    let corners = known.get(mesh);
    if (!corners) {
        const { triangles } = mesh;
        const seen = new Set<string>();
        const found: number[] = [];
        for (let i = 0; i < triangles.length; i += 3) {
            const [x, y, z] = triangles.subarray(i, i + 3);
            const key = `${x},${y},${z}`;
            if (seen.has(key)) continue;
            seen.add(key);
            found.push(x, y, z);
        }
        corners = Float64Array.from(found);
        known.set(mesh, corners);
    }
    return corners;
}

/** The same, where it's placed. */
export function cornersAt(mesh: Mesh, at: Frame): Vec3[] {
    const corners = cornersOf(mesh);
    return Array.from({ length: corners.length / 3 }, (_, i) =>
        pointFrom(at, [corners[3 * i], corners[3 * i + 1], corners[3 * i + 2]])
    );
}

/** The box around a mesh where it's placed. */
export function spanAt(mesh: Mesh, { origin, x, y, z }: Frame): [Vec3, Vec3] {
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    const corners = cornersOf(mesh);
    for (let k = 0; k < 3; k++) {
        const [o, a, b, c] = [origin[k], x[k], y[k], z[k]];
        let [from, to] = [Infinity, -Infinity];
        for (let i = 0; i < corners.length; i += 3) {
            const value =
                o +
                (a * corners[i] + (b * corners[i + 1] + c * corners[i + 2]));
            if (value < from) from = value;
            if (value > to) to = value;
        }
        least[k] = from;
        most[k] = to;
    }
    return [least, most];
}

/** The outline of the parts a file says are its frame, or of them all, at the start. */
export function frameOutline({ file, parts, placed }: Assembly): Point[] {
    const names = file.limits?.frame;
    const frames = placed("start");
    return footprint(
        parts.flatMap(({ id, entry, model }, i) => {
            if (names && !names.includes(id) && !names.includes(entry.id)) {
                return [];
            }
            return outlineAt(model.geometry.mesh, frames[i]);
        })
    );
}

const outlines = new WeakMap<Mesh, Map<string, Vec3[]>>();

/** A mesh's outline from above where it's placed, kept since all but what's edited stays where it was. */
export function outlineAt(mesh: Mesh, at: Frame): Vec3[] {
    const kept = outlines.get(mesh) ?? new Map<string, Vec3[]>();
    outlines.set(mesh, kept);
    const key = [at.origin, at.x, at.y].join();
    let outline = kept.get(key);
    if (!outline) {
        outline = footprint(cornersAt(mesh, at)).map(([x, y]) => [x, y, 0]);
        // A part being moved leaves one behind for each place it's been
        if (kept.size >= MOST_KEPT) kept.clear();
        kept.set(key, outline);
    }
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
export function outsideBy(outline: readonly Point[], point: Point): number {
    let nearest = Infinity;
    let isOutside = false;
    outline.forEach((from, i) => {
        const to = outline[(i + 1) % outline.length];
        const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
        const size = dx * dx + dy * dy || 1;
        const t = Math.max(
            0,
            Math.min(
                1,
                ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / size
            )
        );
        const away = Math.hypot(
            point[0] - from[0] - dx * t,
            point[1] - from[1] - dy * t
        );
        nearest = Math.min(nearest, away);
        if (turn(from, to, point) < -1e-6) isOutside = true;
    });
    return isOutside ? nearest : 0;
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
