import { PartsError } from "../library.ts";
import type { PartEntry } from "./file.ts";
import { footprint, type Point } from "./footprint.ts";

type Plate = Extract<PartEntry, { shape: "plate" }>;

/** How far a curve turns at each of its points, in degrees. */
const STEP = 5;
/** Shorter than any edge a plate has, in the file's units. */
const SAME = 1e-4;
const SCAN_LINES = 300;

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
    const named = (link: readonly (string | [number, number, number])[]) =>
        link.flatMap((name): PlateHole[] => {
            if (typeof name !== "string") {
                const [x, y, radius] = name;
                return [{ name: "", at: [x, y], radius, wall: 0 }];
            }
            const found = holes.filter((each) => isIn(name, each));
            if (found.length) return found;
            throw new PartsError(
                `its outline links ${name}, which isn't one of its holes`
            );
        });
    const groups = links?.flatMap((link) =>
        Array.isArray(link)
            ? [named(link)]
            : bent(
                  named(link.arc),
                  ({ radius, wall: own = wall }) => radius + own
              )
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

/** The arc through three holes, as short straight links from one end to the other, each end's hole in the first and last. */
function bent(
    ends: PlateHole[],
    reach: (hole: PlateHole) => number
): PlateHole[][] {
    if (ends.length !== 3) {
        throw new PartsError(
            "an arc of its outline goes through three holes: name one of a pattern as motor#2"
        );
    }
    const [[ax, ay], [bx, by], [cx, cy]] = ends.map(({ at }) => at);
    const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(cross) < SAME) return [ends];
    const [b, c] = [
        (bx - ax) ** 2 + (by - ay) ** 2,
        (cx - ax) ** 2 + (cy - ay) ** 2
    ];
    const middle: Point = [
        ax + ((cy - ay) * b - (by - ay) * c) / (2 * cross),
        ay + ((bx - ax) * c - (cx - ax) * b) / (2 * cross)
    ];
    const size = distance([ax, ay], middle);
    const from = Math.atan2(ay - middle[1], ax - middle[0]);
    /** Around from the first, the way the second is. */
    const turned = ([x, y]: Point) => {
        const angle = Math.atan2(y - middle[1], x - middle[0]) - from;
        const whole = 2 * Math.PI;
        return cross > 0
            ? (angle + 2 * whole) % whole
            : (angle - 2 * whole) % whole;
    };
    const [second, all] = [turned([bx, by]), turned([cx, cy])];
    const [start, through, end] = ends.map(reach);
    const count = Math.ceil(Math.abs(all) / ((STEP * 2 * Math.PI) / 180));
    const along = Array.from({ length: count + 1 }, (_, i): PlateHole => {
        if (i === 0) return ends[0];
        if (i === count) return ends[2];
        const angle = (all * i) / count;
        const radius =
            Math.abs(angle) < Math.abs(second)
                ? start + ((through - start) * angle) / second
                : through +
                  ((end - through) * (angle - second)) / (all - second);
        return {
            name: "",
            at: [
                middle[0] + size * Math.cos(from + angle),
                middle[1] + size * Math.sin(from + angle)
            ],
            radius,
            wall: 0
        };
    });
    const links = along.slice(1).map((next, i) => [along[i], next]);
    // The arc goes near its middle one, and has all of it
    links.push([ends[1]]);
    return links;
}

/** The area it takes to join a plate's holes by the shortest way, with strips of plate as wide as these circles. */
export function joinedArea(
    circles: readonly { at: Point; radius: number }[]
): number {
    const drawn = circles.map(({ at: [x, y], radius }) =>
        around(radius).map(([dx, dy]): Point => [x + dx, y + dy])
    );
    const left = circles.map((_, i) => i).slice(1);
    const joined = [0];
    const strips: Point[][] = circles.length > 1 ? [] : [...drawn];
    const gap = (i: number, k: number) =>
        distance(circles[i].at, circles[k].at) -
        circles[i].radius -
        circles[k].radius;
    while (left.length) {
        const [from, to] = joined
            .flatMap((i) => left.map((k) => [i, k]))
            .reduce((a, b) => (gap(b[0], b[1]) < gap(a[0], a[1]) ? b : a));
        strips.push(
            footprint([...drawn[from], ...drawn[to]].map(([x, y]) => [x, y, 0]))
        );
        joined.push(to);
        left.splice(left.indexOf(to), 1);
    }
    return coveredArea(strips);
}

/** What convex shapes cover together, by lines across them. */
function coveredArea(shapes: readonly Point[][]): number {
    const xs = shapes.flat().map(([x]) => x);
    const [low, high] = [Math.min(...xs), Math.max(...xs)];
    const step = (high - low) / SCAN_LINES;
    let covered = 0;
    for (let i = 0; i < SCAN_LINES; i++) {
        const x = low + (i + 0.5) * step;
        const spans = shapes
            .map((shape) =>
                sidesOf(shape).flatMap(([a, b]) =>
                    a[0] > x === b[0] > x
                        ? []
                        : [along([a, b], (x - a[0]) / (b[0] - a[0]))[1]]
                )
            )
            .filter((ends) => ends.length)
            .map((ends) => [Math.min(...ends), Math.max(...ends)])
            .sort((a, b) => a[0] - b[0]);
        let reached = -Infinity;
        for (const [from, to] of spans) {
            covered += Math.max(0, to - Math.max(from, reached)) * step;
            reached = Math.max(reached, to);
        }
    }
    return covered;
}

/** Points on a circle, at the same angles on every one, so that two around one hole are the same. */
function around(radius: number, step = STEP): Point[] {
    return Array.from({ length: 360 / step }, (_, i): Point => {
        const angle = (i * step * Math.PI) / 180;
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

/** A loop with each corner between its links filled by as much of a circle as fits, as a ball rolled along it would. */
function filleted(loop: readonly Point[], radius: number): Point[] {
    let left = [...loop];
    const isSharp = (points: readonly Point[], i: number) => {
        const [a, b, c] = [
            points.at(i - 1)!,
            points[i],
            points[(i + 1) % points.length]
        ];
        const turn =
            (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        return (
            -turn / distance(a, b) / distance(b, c) >
            Math.sin((STEP * 2.2 * Math.PI) / 180)
        );
    };
    for (let i = 0; i < left.length; i++) {
        if (!isSharp(left, i)) continue;
        // From this corner, so that neither side of it wraps around
        const from = [...left.slice(i), ...left.slice(0, i)];
        for (let size = radius; size > radius / 64; size /= 1.5) {
            const filled = rolled(from, size);
            if (!filled) continue;
            left = filled;
            i = -1;
            break;
        }
    }
    return left;
}

/** The loop with the dip at its first point filled by a circle `radius` big that touches both of its sides. */
function rolled(loop: readonly Point[], radius: number): Point[] | undefined {
    const sides = sidesOf(loop);
    const total = sides.reduce((sum, [a, b]) => sum + distance(a, b), 0);
    const clear = (center: Point) =>
        Math.min(...sides.map((side) => fromSide(center, side)));
    /** A circle that touches the last sides `back` before the corner, on the outside. */
    const touching = (back: number) => {
        let left = back;
        for (let i = sides.length - 1; i > 0; i--) {
            const [a, b] = sides[i];
            const size = distance(a, b);
            if (left > size) {
                left -= size;
                continue;
            }
            const at = along([a, b], 1 - left / size);
            const center: Point = [
                at[0] + ((b[1] - a[1]) / size) * radius,
                at[1] - ((b[0] - a[0]) / size) * radius
            ];
            return { i, at, center };
        }
        return undefined;
    };
    const step = radius / 24;
    let [near, far] = [0, 0];
    for (
        let back = step;
        back < Math.min(total / 3, radius * 8);
        back += step
    ) {
        const { center } = touching(back) ?? {};
        if (!center) return undefined;
        if (clear(center) > radius * (1 - 1e-6)) {
            [near, far] = [back - step, back];
            break;
        }
    }
    if (!far) return undefined;
    for (let i = 0; i < 40; i++) {
        const middle = (near + far) / 2;
        if (clear(touching(middle)!.center) > radius * (1 - 1e-6)) far = middle;
        else near = middle;
    }
    const { i: last, at: start, center } = touching(far)!;
    // Where it touches the other side, which is the first it's this near
    const next = sides.findIndex(
        (side, i) => i < last && fromSide(center, side) < radius * 1.002
    );
    if (next < 0) return undefined;
    const end = nearestOn(center, sides[next]);
    const angle = ([x, y]: Point) => Math.atan2(y - center[1], x - center[0]);
    const whole = 2 * Math.PI;
    const turn = (angle(start) - angle(end) + 2 * whole) % whole;
    if (turn > Math.PI || turn < 1e-3) return undefined;
    const count = Math.max(2, Math.ceil((turn * 180) / Math.PI / STEP));
    const arc = Array.from({ length: count + 1 }, (_, k): Point => {
        const at = angle(start) - (turn * k) / count;
        return [
            center[0] + radius * Math.cos(at),
            center[1] + radius * Math.sin(at)
        ];
    });
    const rest = loop.slice(next + 1, last + 1);
    return [...arc, ...rest].filter(
        (point, i, all) => distance(point, all.at(i - 1)!) > SAME
    );
}

function nearestOn([x, y]: Point, [a, b]: [Point, Point]): Point {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy);
    return along([a, b], Math.max(0, Math.min(1, t)));
}

function fromSide(point: Point, side: [Point, Point]): number {
    return distance(point, nearestOn(point, side));
}

interface Squares {
    /** The plate's outline, then each cutout's. */
    loops: Point[][];
    holes: { center: Point; radius: number }[];
    wall: number;
    /** What's left around each hole. */
    tab: number;
    rib: number;
    spacing: number;
    corner: number;
}

/** Pockets that leave ribs in squares stood on their corners, a wall along every edge, and a round tab at each hole. */
export function squarePockets(plate: Squares): Point[][] {
    const { loops, holes, wall, rib, spacing } = plate;
    const [outline, ...cutouts] = loops;
    const xs = outline.map(([x]) => x);
    const ys = outline.map(([, y]) => y);
    const middle: Point = [
        (Math.min(...xs) + Math.max(...xs)) / 2,
        (Math.min(...ys) + Math.max(...ys)) / 2
    ];
    const reach = distance(
        [Math.min(...xs), Math.min(...ys)],
        [Math.max(...xs), Math.max(...ys)]
    );
    const ways: Point[] = [
        [Math.SQRT1_2, Math.SQRT1_2],
        [-Math.SQRT1_2, Math.SQRT1_2]
    ];
    const at = (u: number, v: number): Point => [
        middle[0] + ways[0][0] * u + ways[1][0] * v,
        middle[1] + ways[0][1] * u + ways[1][1] * v
    ];
    const strip = (u0: number, v0: number, u1: number, v1: number) => [
        at(u0, v0),
        at(u1, v0),
        at(u1, v1),
        at(u0, v1)
    ];
    const free = holes
        .map(({ center, radius }) => ({ center, size: radius + plate.tab }))
        .filter(
            ({ center, size }) =>
                !loops.some((loop) =>
                    sidesOf(loop).some((side) => fromSide(center, side) < size)
                )
        )
        .map(({ center, size }) => {
            const off = [center[0] - middle[0], center[1] - middle[1]];
            return {
                size,
                along: ways.map(([x, y]) => off[0] * x + off[1] * y)
            };
        });
    const shift = shiftUnder(free, spacing);
    const count = Math.ceil(reach / 2 / spacing) + 1;
    const lines = Array.from({ length: 2 * count }, (_, i) => i - count);
    const long = reach / 2 + wall;
    const ribs = lines.flatMap((line) => {
        const [u, v] = shift.map((by) => line * spacing + by);
        return [
            strip(-long, v - rib / 2, long, v + rib / 2),
            strip(u - rib / 2, -long, u + rib / 2, long)
        ];
    });
    const circle = ([x, y]: Point, radius: number) =>
        around(radius, STEP * 2).map(([dx, dy]): Point => [x + dx, y + dy]);
    const walls = loops.flatMap((loop) =>
        sidesOf(loop).map(([a, b]) =>
            footprint(
                [...circle(a, wall), ...circle(b, wall)].map(([x, y]) => [
                    x,
                    y,
                    0
                ])
            )
        )
    );
    const tabs = holes.map(({ center, radius }) =>
        circle(center, radius + plate.tab)
    );
    // Whatever no rib goes under reaches over to the nearest
    const arms = free.flatMap(({ size, along }) => {
        const away = along.map((each, i) => offLine(each - shift[i], spacing));
        const [u, v] = along;
        if (Math.min(...away.map(Math.abs)) < size) return [];
        const nearest =
            Math.abs(away[0]) < Math.abs(away[1])
                ? at(u - away[0], v)
                : at(u, v - away[1]);
        return [
            footprint(
                [...circle(at(u, v), size), ...circle(nearest, size)].map(
                    ([x, y]) => [x, y, 0]
                )
            )
        ];
    });
    return union([...ribs, ...walls, ...tabs, ...arms])
        .filter((loop) => areaOf(loop) < 0)
        .map((loop) => filleted(loop, plate.corner))
        .filter((loop) => {
            const inside = (each: readonly Point[]) => isInside(each, loop[0]);
            return inside(outline) && !cutouts.some(inside);
        })
        .map((loop) => [...loop].reverse());
}

/** How far something is from the nearest of lines this far apart. */
function offLine(along: number, spacing: number): number {
    return along - Math.round(along / spacing) * spacing;
}

/** How far to move the ribs each way so that the fewest holes are left between them. */
function shiftUnder(
    holes: readonly { size: number; along: readonly number[] }[],
    spacing: number
): number[] {
    const STEPS = 16;
    // From the middle of a square out, so a plate with nothing to gain stays even
    const shifts = Array.from({ length: STEPS }, (_, i) => {
        const step = i % 2 ? (i + 1) / 2 : -i / 2;
        return (0.5 + step / STEPS) * spacing;
    });
    const missed = (shift: number[]) =>
        holes
            .map(({ size, along }) => {
                const away = along.map((each, i) =>
                    Math.abs(offLine(each - shift[i], spacing))
                );
                return Math.max(0, Math.min(...away) - size);
            })
            .reduce((sum, each) => sum + each, 0);
    let best = { shift: [spacing / 2, spacing / 2], off: Infinity };
    for (const u of shifts) {
        for (const v of shifts) {
            const off = missed([u, v]);
            if (off < best.off - 1e-9) best = { shift: [u, v], off };
        }
    }
    return best.shift;
}

export function isInside(loop: readonly Point[], [x, y]: Point): boolean {
    return (
        sidesOf(loop).filter(
            ([a, b]) =>
                a[1] > y !== b[1] > y &&
                x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])
        ).length %
            2 ===
        1
    );
}
