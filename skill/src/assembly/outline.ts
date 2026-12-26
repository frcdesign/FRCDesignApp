import { PartsError } from "../library.ts";
import type { PartEntry } from "./file.ts";
import { footprint, type Point } from "./footprint.ts";

type Plate = Extract<PartEntry, { shape: "plate" }>;

/** How far a curve turns at each of its points, in degrees. */
const STEP = 5;
/** Shorter than any edge a plate has, in the file's units. */
const SAME = 1e-4;

export interface Drawn {
    outline: Point[];
    /** What its links go around without covering. */
    windows: Point[][];
}

export interface PlateHole {
    /** As `motor`, or `motor#2` of a pattern. */
    name: string;
    at: Point;
    radius: number;
    /** What its outline leaves around it, where that's its own. */
    wall?: number;
}

export function holesOf({ holes }: Pick<Plate, "holes">): PlateHole[] {
    return Object.entries(holes ?? {}).flatMap(([name, hole]) => {
        const points = (
            typeof hole.at[0] === "number" ? [hole.at] : hole.at
        ) as Point[];
        return points.map((at, i) => ({
            name: points.length > 1 ? `${name}#${i + 1}` : name,
            at,
            radius: hole.diameter / 2,
            wall: hole.wall
        }));
    });
}

const drawn = new WeakMap<object, Drawn>();

/** A plate's outline, drawn around its holes where the file leaves it to them. */
export function outlineOf(plate: Plate): Drawn {
    const { outline } = plate;
    if (Array.isArray(outline)) return { outline, windows: [] };
    const known = drawn.get(plate);
    if (known) return known;
    const { wall, links } = outline;
    // It has all of a boss under it, and little more
    const holes = holesOf({
        holes: {
            ...plate.holes,
            ...Object.fromEntries(
                Object.entries(plate.bosses ?? {}).map(
                    ([name, { at, across }]) => [
                        name,
                        { at, diameter: across, wall: across / 20 }
                    ]
                )
            )
        }
    });
    const isIn = (name: string, each: PlateHole) =>
        each.name === name || each.name.startsWith(`${name}#`);
    const groups = links?.map((link) =>
        link.flatMap((name): PlateHole[] => {
            if (typeof name !== "string") {
                const [x, y, radius] = name;
                return [{ name: "", at: [x, y], radius, wall: 0 }];
            }
            const named = holes.filter((each) => isIn(name, each));
            if (named.length) return named;
            throw new PartsError(
                `its outline links ${name}, which isn't one of its holes`
            );
        })
    ) ?? [holes];
    if (!holes.length) {
        throw new PartsError(
            "its outline goes around its holes, and it has none"
        );
    }
    const missed = holes.find((hole) => !groups.flat().includes(hole));
    if (missed) {
        throw new PartsError(
            `no link of its outline has its hole ${missed.name}`
        );
    }
    const loops = union(
        groups.map((group) =>
            footprint(
                group.flatMap(({ at: [x, y], radius, wall: own = wall }) =>
                    around(radius + own).map(
                        ([dx, dy]): [number, number, number] => [
                            x + dx,
                            y + dy,
                            0
                        ]
                    )
                )
            )
        )
    ).map((loop) => filleted(loop, plate.corner ?? wall));
    const outer = loops.filter((loop) => areaOf(loop) > 0);
    if (outer.length !== 1) {
        throw new PartsError(
            "its outline's links don't meet: share a hole between them"
        );
    }
    const found = {
        outline: outer[0],
        windows: loops.filter((loop) => areaOf(loop) < 0)
    };
    drawn.set(plate, found);
    return found;
}

/** Points on a circle, at the same angles on every one, so that two around one hole are the same. */
function around(radius: number): Point[] {
    return Array.from({ length: 360 / STEP }, (_, i): Point => {
        const angle = (i * STEP * Math.PI) / 180;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
    });
}

export function areaOf(loop: readonly Point[]): number {
    return (
        loop.reduce((sum, [x, y], i) => {
            const [nextX, nextY] = loop[(i + 1) % loop.length];
            return sum + x * nextY - nextX * y;
        }, 0) / 2
    );
}

/** The edges of what convex shapes cover together: around the outside to the left, and around each window to the right. */
function union(shapes: readonly Point[][]): Point[][] {
    const edges = shapes.flatMap((shape, i) =>
        sidesOf(shape).flatMap((side) => {
            let kept: [number, number][] = [[0, 1]];
            shapes.forEach((other, k) => {
                if (k === i) return;
                // An edge both have is the first's
                const inside = within(side, other, k < i ? -1e-7 : 1e-7);
                if (!inside) return;
                kept = kept
                    .flatMap(([from, to]): [number, number][] => [
                        [from, Math.min(to, inside[0])],
                        [Math.max(from, inside[1]), to]
                    ])
                    .filter(([from, to]) => to > from);
            });
            return kept
                .map(([from, to]) => [along(side, from), along(side, to)])
                .filter(([from, to]) => distance(from, to) > SAME);
        })
    );
    const loops: Point[][] = [];
    while (edges.length) {
        const [first] = edges.splice(0, 1);
        const loop = [first[0]];
        let end = first[1];
        while (distance(end, loop[0]) > SAME * 5) {
            const next = edges.reduce(
                (best, edge, i) => {
                    const away = distance(edge[0], end);
                    return away < best.away ? { i, away } : best;
                },
                { i: -1, away: SAME * 5 }
            );
            if (next.i < 0) {
                throw new PartsError(
                    "its outline can't be drawn: give its corners"
                );
            }
            const [edge] = edges.splice(next.i, 1);
            loop.push(edge[0]);
            end = edge[1];
        }
        if (loop.length > 2) loops.push(loop);
    }
    return loops;
}

/** The part of a side more than `by` inside a convex shape. */
function within(
    side: [Point, Point],
    shape: readonly Point[],
    by: number
): [number, number] | undefined {
    let [from, to] = [0, 1];
    for (const [a, b] of sidesOf(shape)) {
        const size = distance(a, b);
        const depth = ([x, y]: Point) =>
            ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / size -
            by;
        const [start, end] = [depth(side[0]), depth(side[1])];
        if (start < 0 && end < 0) return undefined;
        const crossing = start / (start - end);
        if (start < 0) from = Math.max(from, crossing);
        if (end < 0) to = Math.min(to, crossing);
    }
    return from < to ? [from, to] : undefined;
}

function sidesOf(loop: readonly Point[]): [Point, Point][] {
    return loop.map((from, i) => [from, loop[(i + 1) % loop.length]]);
}

function along([a, b]: [Point, Point], t: number): Point {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function distance(a: Point, b: Point): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** A loop with each corner between its links rounded, as far as there's room. */
function filleted(loop: readonly Point[], radius: number): Point[] {
    return loop.flatMap((point, i): Point[] => {
        const before = loop.at(i - 1)!;
        const after = loop[(i + 1) % loop.length];
        const [a, b] = [before, after].map((end): Point => {
            const size = distance(point, end);
            return [(end[0] - point[0]) / size, (end[1] - point[1]) / size];
        });
        const cross = a[0] * b[1] - a[1] * b[0];
        const half =
            Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2;
        const turn = Math.PI - 2 * half;
        if (turn < (STEP * 2 * Math.PI) / 180) return [point];
        const room =
            Math.min(distance(point, before), distance(point, after)) * 0.49;
        const back = Math.min(radius / Math.tan(half), room);
        const round = back * Math.tan(half);
        const middle: Point = [a[0] + b[0], a[1] + b[1]];
        const reach = round / Math.sin(half) / Math.hypot(...middle);
        const center: Point = [
            point[0] + middle[0] * reach,
            point[1] + middle[1] * reach
        ];
        const start = Math.atan2(
            point[1] + a[1] * back - center[1],
            point[0] + a[0] * back - center[0]
        );
        const count = Math.max(3, Math.ceil((turn * 180) / Math.PI / STEP));
        return Array.from({ length: count + 1 }, (_, k): Point => {
            const angle = start - (Math.sign(cross) * turn * k) / count;
            return [
                center[0] + round * Math.cos(angle),
                center[1] + round * Math.sin(angle)
            ];
        });
    });
}
