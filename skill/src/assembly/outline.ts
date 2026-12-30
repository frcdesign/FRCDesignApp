import { PartsError } from "../library.ts";
import type { PartEntry } from "./file.ts";
import { footprint, type Point } from "./footprint.ts";
import { layOutRibs } from "./ribs.ts";
import { bentAround, type Disc, tightAround } from "./tight.ts";

export type { Point };

type Plate = Extract<PartEntry, { shape: "plate" }>;

/** How far a curve turns at each of its points, in degrees. */
const STEP = 5;
/** Turns bigger than this, in degrees, are corners and not part of a curve. */
const KINK = STEP * 1.5;
/** Shorter than any edge a plate has, in the file's units. */
const SAME = 1e-4;
const SCAN_LINES = 300;
/** Any farther, and rounding where a notch meets the edge takes off the end beside it. */
const MOUTH_REACH = 3;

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

/** What a plate's outline goes around: its holes, and its bosses. */
function aroundOf(plate: Plate): PlateHole[] {
    // It has all of a boss under it, and little more
    return holesOf({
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
}

/** The circle around each hole that its outline touches, with the hole's own radius. */
export function discsOf(
    plate: Plate
): (Disc & { name: string; hole: number })[] {
    const wall = Array.isArray(plate.outline) ? 0 : plate.outline.wall;
    return aroundOf(plate).map(({ name, at, radius, wall: own = wall }) => ({
        name,
        at,
        hole: radius,
        radius: radius + own
    }));
}

/** A plate's outline, drawn around its holes where the file leaves it to them. */
export function outlineOf(plate: Plate): Drawn {
    const { outline } = plate;
    if (Array.isArray(outline)) return { outline, windows: [] };
    const known = drawn.get(plate);
    if (known) return known;
    const { wall, links } = outline;
    const holes = aroundOf(plate);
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
    const reach = ({ radius, wall: own = wall }: PlateHole) => radius + own;
    const groups = links?.map((link) =>
        named(Array.isArray(link) ? link : link.arc)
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
    if (outline.tight || outline.arcs) {
        const discs = groups.flat().map(
            (hole): Disc => ({
                name: hole.name,
                at: hole.at,
                radius: reach(hole)
            })
        );
        const tight = {
            outline: outline.arcs
                ? bentAround(discs, wall, outline.arcs)
                : tightAround(discs, wall),
            windows: []
        };
        drawn.set(plate, tight);
        return tight;
    }
    const loops = union(
        groups.flatMap((group, i) => {
            const link = links?.[i];
            return link && !Array.isArray(link)
                ? bent(group, reach)
                : [hullOf(group.flatMap((hole) => circled(hole, reach(hole))))];
        })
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

/** A strip of plate bent through three holes, as convex pieces: both of its edges are arcs, and its ends are round. */
function bent(
    ends: PlateHole[],
    reach: (hole: PlateHole) => number
): Point[][] {
    if (ends.length !== 3) {
        throw new PartsError(
            "an arc of its outline goes through three holes: name one of a pattern as motor#2"
        );
    }
    const caps = ends.map((hole) => circled(hole, reach(hole)));
    const through = circleThrough(ends.map(({ at }) => at));
    if (!through) return [hullOf(caps.flat())];
    const edges = [1, -1].map((side) => {
        const round = ends.map((hole) => side * reach(hole));
        const { middle } = touchingAll(ends, round, through) ?? through;
        return ends.map(({ at }, i): Point => {
            const [dx, dy] = [at[0] - middle[0], at[1] - middle[1]];
            const out = 1 + round[i] / Math.hypot(dx, dy);
            return [middle[0] + dx * out, middle[1] + dy * out];
        });
    });
    const count = Math.max(
        2,
        ...edges.map((edge) => {
            const { sweep = 0 } = circleThrough(edge) ?? {};
            return Math.ceil((Math.abs(sweep) * 180) / Math.PI / STEP);
        })
    );
    const [outer, inner] = edges.map((edge) => arcThrough(edge, count));
    const pieces = outer
        .slice(1)
        .map((point, i) => hullOf([outer[i], point, inner[i + 1], inner[i]]));
    // Over where two pieces meet, so that it isn't an edge
    const joints = outer.slice(1, -1).map(([x, y], i) => {
        const [toX, toY] = inner[i + 1];
        const [middleX, middleY] = [(x + toX) / 2, (y + toY) / 2];
        const [aside, up] = [(toY - y) / 20, (x - toX) / 20];
        return hullOf([
            [x, y],
            [middleX + aside, middleY + up],
            [toX, toY],
            [middleX - aside, middleY - up]
        ]);
    });
    const [first, last] = [0, count].map((i) =>
        hullOf([...caps[i && 2], outer[i], inner[i]])
    );
    return [...pieces, ...joints, first, last];
}

/** The circle that touches three round ends, going outside those `round` is positive for and inside the rest. */
function touchingAll(
    ends: readonly PlateHole[],
    round: readonly number[],
    near: { middle: Point; radius: number }
): { middle: Point; radius: number } | undefined {
    const [[ax, ay], [bx, by], [cx, cy]] = ends.map(({ at }) => at);
    const [a, b, c] = round;
    // Its middle is a line in its radius: middle = at + way * radius
    const cross = 2 * ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    const from = [bx ** 2 + by ** 2 - b ** 2, cx ** 2 + cy ** 2 - c ** 2].map(
        (each) => each - (ax ** 2 + ay ** 2 - a ** 2)
    );
    const by1 = [2 * (b - a), 2 * (c - a)];
    const solved = ([u, v]: number[]): Point => [
        (u * (cy - ay) - v * (by - ay)) / cross,
        (v * (bx - ax) - u * (cx - ax)) / cross
    ];
    const [at, way] = [solved(from), solved(by1)];
    const [dx, dy] = [at[0] - ax, at[1] - ay];
    const p = way[0] ** 2 + way[1] ** 2 - 1;
    const h = dx * way[0] + dy * way[1] + a;
    const k = dx ** 2 + dy ** 2 - a ** 2;
    const inside = h * h - p * k;
    if (Math.abs(p) < 1e-9 || inside < 0) return undefined;
    const found = [1, -1]
        .map((sign) => (-h + sign * Math.sqrt(inside)) / p)
        .filter((radius) => round.every((each) => radius > each))
        .map((radius) => ({
            radius,
            middle: [at[0] + way[0] * radius, at[1] + way[1] * radius] as Point
        }));
    return found.sort(
        (one, other) =>
            distance(one.middle, near.middle) -
            distance(other.middle, near.middle)
    )[0];
}

/** The circle through three points, and how far around it goes from the first through the second to the last. */
function circleThrough(
    points: readonly Point[]
): { middle: Point; radius: number; from: number; sweep: number } | undefined {
    const [[ax, ay], [bx, by], [cx, cy]] = points;
    const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(cross) < SAME) return undefined;
    const [b, c] = [
        (bx - ax) ** 2 + (by - ay) ** 2,
        (cx - ax) ** 2 + (cy - ay) ** 2
    ];
    const middle: Point = [
        ax + ((cy - ay) * b - (by - ay) * c) / (2 * cross),
        ay + ((bx - ax) * c - (cx - ax) * b) / (2 * cross)
    ];
    const from = Math.atan2(ay - middle[1], ax - middle[0]);
    const whole = 2 * Math.PI;
    const turn = Math.atan2(cy - middle[1], cx - middle[0]) - from;
    const sweep =
        cross > 0 ? (turn + 2 * whole) % whole : (turn - 2 * whole) % whole;
    return { middle, radius: distance([ax, ay], middle), from, sweep };
}

/** Points evenly along the arc through three, or the line where they're on one. */
function arcThrough(points: readonly Point[], count: number): Point[] {
    const circle = circleThrough(points);
    return Array.from({ length: count + 1 }, (_, i): Point => {
        if (!circle) return along([points[0], points[2]], i / count);
        const { middle, radius, from, sweep } = circle;
        const angle = from + (sweep * i) / count;
        return [
            middle[0] + radius * Math.cos(angle),
            middle[1] + radius * Math.sin(angle)
        ];
    });
}

function circled({ at: [x, y] }: PlateHole, radius: number): Point[] {
    return around(radius).map(([dx, dy]): Point => [x + dx, y + dy]);
}

/** A plate's edge as it's cut, with its notches taken out of its outline. */
export interface Edge {
    outline: Point[];
    /** Whether its corners are already round. */
    isRound: boolean;
    /** What's still to cut inside it. */
    cutouts: PlateCutout[];
    /** Where a notch's dog ears are, whose corners are meant to be there. */
    ears: { at: Point; radius: number }[];
}

export type PlateCutout = NonNullable<Plate["cutouts"]>[number];

const edges = new WeakMap<object, Edge>();

export function edgeOf(plate: Plate): Edge {
    const known = edges.get(plate);
    if (known) return known;
    const found = notched(plate);
    edges.set(plate, found);
    return found;
}

function notched(plate: Plate): Edge {
    const { outline } = outlineOf(plate);
    const { cutouts = [] } = plate;
    const isDrawn = !Array.isArray(plate.outline);
    const whole = { outline, isRound: isDrawn, cutouts, ears: [] };
    const isNotch = (cutout: PlateCutout) =>
        !cutout.outline.every((point) => isInside(outline, point));
    const notches = cutouts.filter(isNotch);
    if (!notches.length) return whole;
    let left: Point[] | undefined = isDrawn
        ? leftward(outline)
        : rounded(leftward(outline), plate.corner);
    const ears: Edge["ears"] = [];
    for (const notch of notches) {
        const cuts = [
            rounded(leftward(notch.outline), notch.corner),
            ...dogEarsOf(notch, outline).map((at) => {
                const radius = notch.dogEars! / 2;
                ears.push({ at, radius });
                return circled({ name: "", at, radius }, radius);
            })
        ];
        const mouths: Point[] = [];
        for (const [i, cut] of cuts.entries()) {
            const cutOut: { left: Point[]; crossings: Point[] } | undefined =
                left && cut && without(left, cut);
            // The kernel cuts what's too close to call here
            if (!cutOut) return whole;
            left = cutOut.left;
            if (!i) mouths.push(...cutOut.crossings);
        }
        const mouth =
            notch.corner ??
            plate.corner ??
            (isDrawn ? (plate.outline as { wall: number }).wall : undefined);
        if (mouth && left) {
            const isMouth = (at: Point) =>
                mouths.some((each) => distance(each, at) < SAME * 10);
            left = filleted(
                [...left].reverse(),
                mouth,
                isMouth,
                MOUTH_REACH
            ).reverse();
        }
    }
    return left
        ? {
              outline: left,
              isRound: true,
              cutouts: cutouts.filter((each) => !isNotch(each)),
              ears
          }
        : whole;
}

function leftward(loop: readonly Point[]): Point[] {
    return areaOf(loop) < 0 ? [...loop].reverse() : [...loop];
}

/** The middles of a cutout's dog ears, each a circle through one of its corners in the plate. */
export function dogEarsOf(
    { outline, dogEars: wide }: PlateCutout,
    plate: readonly Point[]
): Point[] {
    if (!wide) return [];
    const isLeftTurn = areaOf(outline) > 0;
    return outline.flatMap((at, i): Point[] => {
        if (!isInside(plate, at)) return [];
        const toward = (to: Point): Point => {
            const size = distance(to, at);
            return [(to[0] - at[0]) / size, (to[1] - at[1]) / size];
        };
        const [ax, ay] = toward(outline.at(i - 1)!);
        const [bx, by] = toward(outline[(i + 1) % outline.length]);
        if (bx * ay - by * ax > 0 !== isLeftTurn) return [];
        const size = Math.hypot(ax + bx, ay + by);
        if (size < 1e-9) return [];
        const reach = wide / 2 / size;
        return [[at[0] + (ax + bx) * reach, at[1] + (ay + by) * reach]];
    });
}

/** A loop with its corners rounded, where they fit. */
export function rounded(
    loop: readonly Point[],
    corner = 0
): Point[] | undefined {
    if (!corner) return [...loop];
    const backs = loop.map((at, i) => {
        const ways = [loop.at(i - 1)!, loop[(i + 1) % loop.length]].map(
            (to): Point => {
                const size = distance(to, at);
                return [(to[0] - at[0]) / size, (to[1] - at[1]) / size];
            }
        );
        const [[ax, ay], [bx, by]] = ways;
        const half =
            Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2;
        return { ways, half, back: corner / Math.tan(half) };
    });
    const fits = loop.every(
        (at, i) =>
            backs[i].back + backs[(i + 1) % loop.length].back <=
            distance(at, loop[(i + 1) % loop.length]) + 1e-9
    );
    if (!fits) return undefined;
    return loop.flatMap((at, i): Point[] => {
        const { ways, half, back } = backs[i];
        const turn = Math.PI - 2 * half;
        if (turn < 1e-6) return [at];
        const [[ax, ay], [bx, by]] = ways;
        const size = Math.hypot(ax + bx, ay + by);
        const reach = corner / Math.sin(half) / size;
        const middle: Point = [
            at[0] + (ax + bx) * reach,
            at[1] + (ay + by) * reach
        ];
        const start: Point = [at[0] + ax * back, at[1] + ay * back];
        const from = Math.atan2(start[1] - middle[1], start[0] - middle[0]);
        const sign = Math.sign(bx * ay - by * ax);
        const count = Math.max(2, Math.ceil((turn * 180) / Math.PI / STEP));
        return Array.from({ length: count + 1 }, (_, k): Point => {
            const angle = from + (sign * turn * k) / count;
            return [
                middle[0] + corner * Math.cos(angle),
                middle[1] + corner * Math.sin(angle)
            ];
        });
    });
}

/** What's left of a loop with another cut out of it, if that's still one piece, and where their edges cross. */
function without(
    loop: readonly Point[],
    cut: readonly Point[]
): { left: Point[]; crossings: Point[] } | undefined {
    const crossings: Point[] = [];
    const parts = (own: readonly Point[], other: readonly Point[]) =>
        sidesOf(own).flatMap((side) => {
            const at = sidesOf(other)
                .flatMap((each) => crossing(side, each) ?? [])
                .sort((a, b) => a - b);
            crossings.push(...at.map((t) => along(side, t)));
            const stops = [0, ...at, 1];
            return stops
                .slice(1)
                .map((to, i): [Point, Point] => [
                    along(side, stops[i]),
                    along(side, to)
                ])
                .filter(([from, to]) => distance(from, to) > SAME / 10);
        });
    const middle = (side: [Point, Point]) => along(side, 0.5);
    const kept = [
        ...parts(loop, cut).filter((side) => !isInside(cut, middle(side))),
        ...parts(cut, loop)
            .filter((side) => isInside(loop, middle(side)))
            .map(([from, to]): [Point, Point] => [to, from])
    ];
    const loops = chained(kept);
    if (loops?.length !== 1 || areaOf(loops[0]) <= 0) return undefined;
    return { left: loops[0], crossings };
}

/** How far along a side another crosses it, from 0 to 1. */
export function crossing(
    [a, b]: [Point, Point],
    [c, d]: [Point, Point]
): number | undefined {
    const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
    const [vx, vy] = [d[0] - c[0], d[1] - c[1]];
    const cross = ux * vy - uy * vx;
    if (Math.abs(cross) < 1e-12) return undefined;
    const [wx, wy] = [c[0] - a[0], c[1] - a[1]];
    const s = (wx * vy - wy * vx) / cross;
    const t = (wx * uy - wy * ux) / cross;
    return s > 0 && s < 1 && t >= 0 && t <= 1 ? s : undefined;
}

function hullOf(points: readonly Point[]): Point[] {
    return footprint(points.map(([x, y]) => [x, y, 0]));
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
    const boxes = shapes.map(boxOf);
    const edges = shapes.flatMap((shape, i) => {
        const near = shapes
            .map((other, k) => ({ other, k }))
            .filter(({ k }) => k !== i && meets(boxes[i], boxes[k]));
        return sidesOf(shape).flatMap((side) => {
            let kept: [number, number][] = [[0, 1]];
            const box = boxOf(side);
            near.forEach(({ other, k }) => {
                if (!kept.length || !meets(box, boxes[k])) return;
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
        });
    });
    const loops = chained(edges);
    if (!loops) {
        throw new PartsError("its outline can't be drawn: give its corners");
    }
    return loops;
}

/** The least and most X, then Y, it reaches. */
function boxOf(points: readonly Point[]): [number, number, number, number] {
    const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
}

function meets(a: ReturnType<typeof boxOf>, b: ReturnType<typeof boxOf>) {
    return (
        a[0] <= b[1] + SAME &&
        b[0] <= a[1] + SAME &&
        a[2] <= b[3] + SAME &&
        b[2] <= a[3] + SAME
    );
}

/** Sides joined end to end into loops, if they all are. */
function chained(sides: readonly Point[][]): Point[][] | undefined {
    const edges = [...sides];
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
            if (next.i < 0) return undefined;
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

/** Where a loop turns more than a curve does at each of its points, but for these dog ears, and by how many degrees. */
export function cornersOf(
    { outline, ears }: Pick<Edge, "outline" | "ears">,
    least = KINK
): { at: Point; turn: number }[] {
    return outline.flatMap((at, i) => {
        const [ax, ay] = outline.at(i - 1)!;
        const [bx, by] = outline[(i + 1) % outline.length];
        const a = [at[0] - ax, at[1] - ay];
        const b = [bx - at[0], by - at[1]];
        const turn =
            (Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) *
                180) /
            Math.PI;
        const isEar = ears.some(
            (ear) => distance(ear.at, at) < ear.radius * 1.05
        );
        return Math.abs(turn) > least && !isEar ? [{ at, turn }] : [];
    });
}

/** How much farther than its nearest an edge can be from a hole and still look round about it. */
export const NEARLY_ROUND = 1.16;
/** Straight sides longer than this much of the way to the middle aren't a curve's. */
const FLAT = 0.2;

/** How near an edge comes to a point it goes around in flats, all about as far from it, where a circle would do. */
export function flatsAround(
    outline: readonly Point[],
    center: Point,
    least: number
): number | undefined {
    // In short pieces, so that part of a long side counts
    const pieces = sidesOf(outline).flatMap((side, i) => {
        const size = distance(...side);
        const count = Math.max(1, Math.ceil(size / (least / 10)));
        return Array.from({ length: count }, (_, k) => {
            const at = along(side, (k + 0.5) / count);
            const [x, y] = [at[0] - center[0], at[1] - center[1]];
            const [dx, dy] = [
                (side[1][0] - side[0][0]) / count,
                (side[1][1] - side[0][1]) / count
            ];
            const away = Math.hypot(x, y);
            return { i, away, size, turn: (x * dy - y * dx) / away ** 2 };
        });
    });
    const count = pieces.length;
    for (const start of pieces.keys()) {
        let [near, far, turned, round] = [Infinity, 0, 0, 0];
        const flats = new Set<number>();
        for (let k = 0; k < count; k++) {
            const { i, away, size, turn } = pieces[(start + k) % count];
            const isPast =
                Math.max(far, away) > Math.min(near, away) * NEARLY_ROUND;
            if (isPast || away < least) break;
            near = Math.min(near, away);
            far = Math.max(far, away);
            turned += turn;
            if (size > FLAT * near) flats.add(i);
            else round += turn;
        }
        // The first and last are what the circle would meet
        const isFlat = flats.size > 2 && round < turned / 2;
        if (isFlat && turned > Math.PI / 2) return near;
    }
    return undefined;
}

/** Straight pieces shorter than `longest` that join a curve one way to a curve the other way. */
export function shortJoins(
    outline: readonly Point[],
    longest: number
): Point[] {
    const count = outline.length;
    const at = (i: number) => outline[(i + count) % count];
    const size = (i: number) => distance(at(i), at(i + 1));
    const turn = (i: number) => {
        const [a, b, c] = [at(i - 1), at(i), at(i + 1)];
        return (
            ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) /
            size(i - 1) /
            size(i)
        );
    };
    return outline.flatMap((from, i) => {
        const isShort = size(i) < longest;
        const isLonger = size(i) > 2 * Math.max(size(i - 1), size(i + 1));
        const isJoin = turn(i) * turn(i + 1) < 0;
        return isShort && isLonger && isJoin
            ? [along([from, at(i + 1)], 0.5)]
            : [];
    });
}

/** A loop with each corner between its links filled by as much of a circle as fits, as a ball rolled along it would. */
function filleted(
    loop: readonly Point[],
    radius: number,
    isOne: (corner: Point) => boolean = () => true,
    /** How far from a corner a circle can go to fit, in its radii. */
    reach = 8
): Point[] {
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
            Math.sin((KINK * Math.PI) / 180)
        );
    };
    for (let i = 0; i < left.length; i++) {
        if (!isSharp(left, i) || !isOne(left[i])) continue;
        // From this corner, so that neither side of it wraps around
        const from = [...left.slice(i), ...left.slice(0, i)];
        for (let size = radius; size > radius / 64; size /= 1.5) {
            const filled = rolled(from, size, reach);
            if (!filled) continue;
            left = filled;
            i = -1;
            break;
        }
    }
    return left;
}

/** The loop with the dip at its first point filled by a circle `radius` big that touches both of its sides. */
function rolled(
    loop: readonly Point[],
    radius: number,
    reach: number
): Point[] | undefined {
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
        back < Math.min(total / 3, radius * reach);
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

/** How close a loop comes to a point. */
export function nearestTo(loop: readonly Point[], point: Point): number {
    return Math.min(...sidesOf(loop).map((side) => fromSide(point, side)));
}

function fromSide(point: Point, side: [Point, Point]): number {
    return distance(point, nearestOn(point, side));
}

export interface Ribbed {
    /** The plate's outline, then each cutout's. */
    loops: Point[][];
    holes: { center: Point; radius: number }[];
    wall: number;
    /** What's left around each hole. */
    tab: number;
    rib: number;
    corner: number;
    /** What's left around each hole, where that isn't round. */
    tabs?: Point[][];
    /** Ribs a truss has to have, before any of its own. */
    named?: [Point, Point][];
}

/** What pockets usually leave, in millimeters: 1/4 in walls and ribs, 0.2 in around holes, and 3/16 in corners. */
const POCKETED = { wall: 6.35, tab: 5.08, rib: 6.35, corner: 4.7625 };

/** How a plate is usually pocketed, in units this many millimeters long. */
export function pocketedAs(mm: number) {
    const inUnits = (size: number) => Number((size / mm).toFixed(3));
    return {
        pattern: "truss" as const,
        wall: inUnits(POCKETED.wall),
        tab: inUnits(POCKETED.tab),
        rib: inUnits(POCKETED.rib),
        corner: inUnits(POCKETED.corner)
    };
}

/** What pockets a plate leaves room for: its edges, and what's around its holes and under its motors. */
export function ribbedOf(
    plate: Plate,
    {
        wall,
        tab = wall,
        rib,
        corner,
        ribs = []
    }: {
        wall: number;
        tab?: number;
        rib: number;
        corner: number;
        ribs?: readonly (readonly [string, string])[];
    },
    cutouts: readonly { outline: Point[] }[]
): Ribbed {
    const { outline } = edgeOf(plate);
    const holes = Object.values(plate.holes ?? {}).flatMap((hole) =>
        holesOf({ holes: { hole } }).map(({ at, radius }) => ({
            center: at,
            radius: Math.max(radius, (hole.countersink ?? 0) / 2)
        }))
    );
    const motors = holesOf(plate)
        .filter(({ name }) => plate.motors?.[name.split("#")[0]])
        .map(({ at, radius, wall: around = 0 }) => ({
            center: at,
            radius: radius + around - tab
        }));
    return {
        loops: [
            leftward(outline),
            ...cutouts.map((cutout) => leftward(cutout.outline).reverse())
        ],
        holes: [...holes, ...motors],
        wall,
        tab,
        rib,
        corner,
        named: ribs.map(([from, to]) => [
            holeNamed(plate, from),
            holeNamed(plate, to)
        ])
    };
}

function holeNamed(plate: Plate, name: string): Point {
    const found = holesOf(plate).find((hole) => hole.name === name);
    if (found) return found.at;
    throw new PartsError(
        `its ribs join ${name}, which isn't one of its holes: name one of a pattern as bolts#2`
    );
}

/** Pockets that leave ribs in squares stood on their corners, a wall along every edge, and a round tab at each hole. */
export function squarePockets(plate: Ribbed & { spacing: number }): Point[][] {
    const { loops, holes, wall, rib, spacing } = plate;
    const [outline] = loops;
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
    // Whatever no rib goes under reaches over to the nearest
    const arms = free.flatMap(({ size, along }) => {
        const away = along.map((each, i) => offLine(each - shift[i], spacing));
        const [u, v] = along;
        if (Math.min(...away.map(Math.abs)) < size) return [];
        const nearest =
            Math.abs(away[0]) < Math.abs(away[1])
                ? at(u - away[0], v)
                : at(u, v - away[1]);
        return [strapped(at(u, v), nearest, size)];
    });
    // Cut off along a rib that already leaves enough beside the hole, rather than bulging past it
    const tabs = holes.map(({ center, radius }) => {
        const size = radius + plate.tab;
        const enough = radius + plate.tab / 2;
        const off = [center[0] - middle[0], center[1] - middle[1]];
        const along = ways.map(([x, y]) => off[0] * x + off[1] * y);
        const limits = along.map((each, i) => {
            const away = offLine(each - shift[i], spacing);
            if (Math.abs(away) > rib / 2) return [-size, size];
            const [low, high] = [-rib / 2 - away, rib / 2 - away];
            return [
                -low >= enough ? Math.max(low, -size) : -size,
                high >= enough ? Math.min(high, size) : size
            ];
        });
        return coarse([0, 0], size).map((point): Point => {
            const [u, v] = ways.map(([x, y], i) => {
                const [low, high] = limits[i];
                const reach = point[0] * x + point[1] * y;
                return Math.min(high, Math.max(low, reach));
            });
            return at(along[0] + u, along[1] + v);
        });
    });
    const webs = holes.flatMap((a, i) =>
        holes.slice(i + 1).flatMap((b) => {
            const [own, other] = [a.radius + plate.tab, b.radius + plate.tab];
            const gap = distance(a.center, b.center) - own - other;
            if (gap <= 0 || gap > NOOK * plate.corner) return [];
            return [strapped(a.center, b.center, Math.min(own, other))];
        })
    );
    return between({ ...plate, tabs }, [...ribs, ...arms, ...webs]).filter(
        (pocket) => isWorthCutting(pocket, plate.corner)
    );
}

/** Pockets smaller than this many times their corner's square aren't worth cutting: in a pattern, a square two bits wide. */
const SMALL_POCKET = 10;
const SMALL_SQUARE = 16;
/** Tabs closer together than this many times the corners are joined, and leave no nook between them. */
const NOOK = 4;
/** How near something is to being the same on both sides to be drawn so. */
const MIRRORED = 1e-2;
/** How much of a pocket straight sides can take, for each bump and for all of them. */
const STRAIGHTER = 0.12;
const STRAIGHTEST = 0.25;
/** An arc that turns this far, in degrees, has a middle for ribs to meet at. */
const TURNS = 10;
/** An arc given as points can turn this far at each, in degrees. */
const COARSE = 25;
/** How many ribs wide a straight edge has to be for one to end on it. */
const LONG_LINE = 4;

/** Somewhere in a plate that a rib can end. */
export interface Connection {
    /**
     * A circle is a hole, or an arc by its center. A midpoint is an arc's own, where its center is no place for a rib.
     */
    kind: "circle" | "midpoint" | "line";
    at: Point;
    radius: number;
    /** The ends of a line, which a rib can meet square anywhere between. */
    line?: [Point, Point];
    /** Every hole that's part of it. */
    holes: { center: Point; radius: number }[];
}

/** Everywhere in a plate that a rib can end, holes first. */
export function connectionsOf(plate: Ribbed): Connection[] {
    const { loops, holes, wall, tab, rib } = plate;
    const found: Connection[] = [];
    for (const hole of [...holes].sort((a, b) => b.radius - a.radius)) {
        // One inside another, such as a motor's bore, is part of it, and so is a small one beside a large one or its pair
        const { center, radius } = hole;
        const own = found.find((each) => {
            const apart = distance(each.at, center) - each.radius - radius;
            if (apart <= -2 * radius + SAME) return true;
            return radius < each.radius / 2
                ? apart < tab
                : each.radius < 2 * tab && apart < 2 * tab;
        });
        if (own) own.holes.push(hole);
        else found.push({ kind: "circle", at: center, radius, holes: [hole] });
    }
    const isNew = (at: Point) =>
        found.every(
            (each) =>
                each.kind === "line" ||
                (distance(each.at, at) >
                    (each.holes.length ? each.radius + tab : rib) &&
                    each.holes.every(
                        ({ center, radius }) =>
                            distance(center, at) > radius + tab
                    ))
        );
    const [[left, right, low, high]] = loops.map(boxOf);
    const large = Math.hypot(right - left, high - low) / 4;
    const lines: Connection[] = [];
    for (const [i, loop] of loops.entries()) {
        for (const { middle, radius, halfway, isLeft } of arcsOf(loop)) {
            // Around the plate, or around a cutout in it
            const isAround = isLeft === !i && radius < large;
            const at = isAround
                ? middle
                : inward(halfway, middle, isLeft, wall / 2);
            const kind = isAround ? "circle" : "midpoint";
            if (!isNew(at)) continue;
            found.push({
                kind,
                at,
                radius: i && isAround ? radius : 0,
                holes: i && isAround ? [{ center: at, radius }] : []
            });
        }
        for (const line of sidesOf(loop)) {
            if (distance(...line) < LONG_LINE * rib) continue;
            lines.push({
                kind: "line",
                at: along(line, 0.5),
                radius: 0,
                line,
                holes: []
            });
        }
    }
    return [...found, ...lines];
}

/** A point on an arc moved off it into the plate. */
function inward(at: Point, middle: Point, isLeft: boolean, by: number): Point {
    const size = distance(at, middle);
    const toward = (isLeft ? 1 : -1) * (by / size);
    return along([at, middle], toward);
}

export interface Arc {
    middle: Point;
    radius: number;
    /** The point halfway along it. */
    halfway: Point;
    /** Whether the loop turns left around it. */
    isLeft: boolean;
    points: Point[];
}

/** The arcs in a loop, each drawn as short sides that turn a little. */
export function arcsOf(loop: readonly Point[]): Arc[] {
    const count = loop.length;
    const at = (i: number) => loop[(i + count) % count];
    const turns = loop.map((b, i) => {
        const [a, c] = [at(i - 1), at(i + 1)];
        const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
        const [vx, vy] = [c[0] - b[0], c[1] - b[1]];
        const turn = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
        return (turn * 180) / Math.PI;
    });
    const size = (i: number) => distance(at(i), at(i + 1));
    /** Whether the side after a point is part of a curve: it turns the same way at both ends, about as much as its length. */
    const bends = (i: number) => {
        const [a, b] = [turns[i % count], turns[(i + 1) % count]];
        return a * b > 0 && Math.max(Math.abs(a), Math.abs(b)) < COARSE;
    };
    const isSame = (i: number) =>
        bends(i) &&
        bends(i + 1) &&
        Math.max(size(i), size(i + 1)) < 2.5 * Math.min(size(i), size(i + 1));
    const start = loop.findIndex((_, i) => !isSame(i + count - 1));
    const arcs: Arc[] = [];
    for (let i = Math.max(0, start); i < count + Math.max(0, start); i++) {
        if (!bends(i)) continue;
        const from = i;
        while (isSame(i) && i - from < count) i++;
        const [first, last] = [at(from), at(i + 1)];
        const turned = Array.from(
            { length: i + 2 - from },
            (_, k) => turns[(from + k) % count]
        ).reduce((sum, turn) => sum + turn, 0);
        if (Math.abs(turned) < TURNS || i === from) continue;
        const halfway = at((from + i + 1) >> 1);
        const isWhole = distance(first, last) < SAME;
        const circle = circleThrough([
            first,
            halfway,
            isWhole ? at(from + ((3 * (i - from)) >> 2)) : last
        ]);
        if (!circle) continue;
        const { middle, radius } = circle;
        const points = Array.from({ length: i + 2 - from }, (_, k) =>
            at(from + k)
        );
        arcs.push({ middle, radius, halfway, isLeft: turned > 0, points });
    }
    return arcs;
}

/**
 * Pockets that leave a wall along every edge, a tab at each hole, and straight ribs between places they can end, the shortest
 * first and never crossing.
 */
export function trussPockets(plate: Ribbed): Point[][] {
    return trussOf(plate).pockets;
}

/** Whether a cutout is bigger than a square twice as wide as a bit with this radius. */
export function isWorthCutting(
    pocket: readonly Point[],
    radius: number
): boolean {
    return Math.abs(areaOf(pocket)) > SMALL_SQUARE * radius ** 2;
}

/** Where the ribs of a truss go, and what's cut out between them. */
export function trussOf(plate: Ribbed): {
    ribs: [Point, Point][];
    pockets: Point[][];
} {
    // Turned one way, so that a left plate's are a right one's mirrored
    const { turned, back } = turnedAlike(plate);
    const ribs = layOutRibs(turned).map(([from, to]): [Point, Point] => [
        from.at,
        to.at
    ]);
    const pockets = between(
        turned,
        ribs.map(([from, to]) => strapped(from, to, plate.rib / 2)),
        (loops) => straightenedAlike(loops, middlesOf(turned.loops[0]))
    ).filter((pocket) => areaOf(pocket) > SMALL_POCKET * plate.corner ** 2);
    // A hole's own middle, without what turning it rounded off
    const endOf = (at: Point) => {
        const end = back(at);
        const hole = plate.holes.find(
            ({ center }) => distance(center, end) < SAME
        );
        return hole?.center ?? end;
    };
    return {
        ribs: ribs.map(([from, to]) => [endOf(from), endOf(to)]),
        pockets: pockets.map((pocket) => leftward(pocket.map(back)))
    };
}

/**
 * The gaps in a plate between ribs, a wall along its edges, and a tab around each hole, as a bit with the corners' radius cuts
 * them: everywhere it fits, and so with no slivers.
 */
function between(
    {
        loops,
        holes,
        wall,
        tab,
        corner,
        tabs = holes.map(({ center, radius }) => coarse(center, radius + tab))
    }: Ribbed,
    ribs: readonly Point[][],
    shaped = (loops: Point[][]) => loops
): Point[][] {
    const [outline, ...cutouts] = loops;
    const walls = loops.flatMap((loop) =>
        sidesOf(loop).map(([a, b]) => strapped(a, b, wall + corner))
    );
    const others = [...ribs, ...tabs].map((shape) => grown(shape, corner));
    // Where the middle of the bit can go
    const middles = union([...walls, ...others])
        .filter((loop) => {
            const inside = (each: readonly Point[]) => isInside(each, loop[0]);
            return areaOf(loop) < 0 && inside(outline) && !cutouts.some(inside);
        })
        .map((loop) => [...loop].reverse());
    return shaped(middles).map((loop) => swept(loop, corner));
}

/**
 * A pocket with straight sides that just touch the circles around holes, as a plate's outline does, instead of a bump at
 * each. One that would take too much of the pocket stays, as a bearing's does.
 */
function straightened(loop: Point[], mirrors: readonly Mirror[]): Point[] {
    const most = areaOf(loop) * (1 - STRAIGHTEST);
    let left = loop;
    for (;;) {
        const now = areaOf(left);
        const next = bumpsOf(left)
            .flatMap((bump) => {
                const [best] = linesBy(left, bump)
                    .flatMap((line) => {
                        const lines = mirrors.reduce(
                            (all, mirror) => [
                                ...all,
                                ...all.map(([a, b]): [Point, Point] => [
                                    mirror(b),
                                    mirror(a)
                                ])
                            ],
                            [line]
                        );
                        // Where the second no longer cuts anything, the first already did
                        const cut = lines.reduce<Point[] | undefined>(
                            (rest, each) =>
                                rest &&
                                (rest.every(
                                    (at) => leftOf(each, at) > -SAME / 10
                                )
                                    ? rest
                                    : cutAlong(rest, each)),
                            left
                        );
                        return cut && cut !== left
                            ? [{ cut, size: areaOf(cut) }]
                            : [];
                    })
                    .sort((a, b) => b.size - a.size);
                return best ? [best] : [];
            })
            .sort((a, b) => b.size - a.size)[0];
        if (!next || next.size < most || next.size < now * (1 - STRAIGHTER)) {
            return left;
        }
        left = next.cut;
    }
}

type Mirror = (at: Point) => Point;

/** A plate mirrored so that most of it is always to the same side, and how to get back from there. */
function turnedAlike(plate: Ribbed): { turned: Ribbed; back: Mirror } {
    const { loops, holes, named } = plate;
    const mirrors = middlesOf(loops[0]).filter((mirror, axis) => {
        const lean = (at: Point, size: number) =>
            size * (at[axis] - mirror(at)[axis]) ** 3;
        const sides = loops.flatMap(sidesOf);
        const [low, high] = boxOf(loops[0]).slice(2 * axis);
        const all =
            sides.reduce(
                (sum, side) => sum + lean(along(side, 0.5), distance(...side)),
                0
            ) +
            holes.reduce(
                (sum, { center, radius }) => sum + lean(center, radius),
                0
            );
        return all < -1e-6 * (high - low) ** 4;
    });
    const back: Mirror = (at) =>
        mirrors.reduce((moved, mirror) => mirror(moved), at);
    // Exactly the same from either side, as what's least by a hair can decide where a rib goes
    const there = (at: Point) =>
        back(at).map((value) => Number(value.toFixed(6))) as Point;
    const firstOf = (loop: readonly Point[]) =>
        loop.reduce(
            (first, [x, y], i) =>
                x - loop[first][0] < -SAME ||
                (x - loop[first][0] < SAME && y < loop[first][1])
                    ? i
                    : first,
            0
        );
    const isFlipped = mirrors.length === 1;
    return {
        back,
        turned: {
            ...plate,
            loops: loops.map((loop) => {
                const moved = loop.map(there);
                if (isFlipped) moved.reverse();
                const first = firstOf(moved);
                return [...moved.slice(first), ...moved.slice(0, first)];
            }),
            holes: holes
                .map((hole) => ({ ...hole, center: there(hole.center) }))
                .sort(
                    ({ center: a }, { center: b }) =>
                        Math.round((a[0] - b[0]) / SAME) || a[1] - b[1]
                ),
            named: named?.map(([from, to]) => [there(from), there(to)])
        }
    };
}

/** Across the middle of a plate, and up it. */
function middlesOf(outline: readonly Point[]): Mirror[] {
    const [left, right, low, high] = boxOf(outline);
    return [([x, y]) => [left + right - x, y], ([x, y]) => [x, low + high - y]];
}

/** Pockets with straight sides. Those that mirror each other, or themselves, still do. */
function straightenedAlike(
    loops: readonly Point[][],
    mirrors: readonly Mirror[]
): Point[][] {
    const done: { loop: Point[]; shaped: Point[] }[] = [];
    for (const loop of loops) {
        const isLike = (other: readonly Point[], mirror: Mirror) =>
            Math.abs(areaOf(other) - areaOf(loop)) < MIRRORED &&
            loop.every((at) => nearestTo(other, mirror(at)) < MIRRORED);
        const [twin] = done.flatMap((each) =>
            mirrors
                .filter((mirror) => isLike(each.loop, mirror))
                .map((mirror) => each.shaped.map(mirror).reverse())
        );
        const own = mirrors.filter((mirror) => isLike(loop, mirror));
        done.push({ loop, shaped: twin ?? straightened(loop, own) });
    }
    return done.map(({ shaped }) => shaped);
}

/** Each run of a loop's points where it bulges in, by their indexes. */
function bumpsOf(loop: readonly Point[]): number[][] {
    const isIn = loop.map((b, i) => {
        const [a, c] = [loop.at(i - 1)!, loop[(i + 1) % loop.length]];
        return turnAt(a, b, c) < -1e-3;
    });
    const start = isIn.indexOf(false);
    const bumps: number[][] = [];
    for (let k = 0; k < loop.length; k++) {
        const i = (start + k) % loop.length;
        if (!isIn[i]) continue;
        if (k && isIn.at(i - 1)) bumps.at(-1)!.push(i);
        else bumps.push([i]);
    }
    return bumps;
}

/** Lines that touch a bump: along each of its sides, and to each other point that bulges in. */
function linesBy(
    loop: readonly Point[],
    bump: readonly number[]
): [Point, Point][] {
    const sides = [bump[0] - 1, ...bump].map((i): [Point, Point] => [
        loop.at(i)!,
        loop[(i + 1) % loop.length]
    ]);
    const others = bumpsOf(loop)
        .filter((each) => each[0] !== bump[0])
        .flat();
    const between = bump.flatMap((i) =>
        others.flatMap((j): [Point, Point][] => [
            [loop[i], loop[j]],
            [loop[j], loop[i]]
        ])
    );
    const own = bump.map((i) => loop[i]);
    return [...sides, ...between].filter(
        ([a, b]) =>
            distance(a, b) > SAME &&
            own.every((point) => leftOf([a, b], point) < SAME)
    );
}

/** The largest piece of a loop to the left of a line. */
function cutAlong(
    loop: readonly Point[],
    line: [Point, Point]
): Point[] | undefined {
    const far = loop.map((point) => leftOf(line, point));
    const isKept = far.map((each) => each > -SAME / 10);
    const start = isKept.indexOf(false);
    if (start < 0) return undefined;
    const pieces: Point[][] = [];
    for (let k = 0; k < loop.length; k++) {
        const i = (start + k) % loop.length;
        const j = (i + 1) % loop.length;
        if (isKept[i]) pieces.at(-1)!.push(loop[i]);
        if (isKept[i] === isKept[j]) continue;
        const at = along(
            [loop[i], loop[j]],
            Math.max(0, Math.min(1, far[i] / (far[i] - far[j])))
        );
        if (isKept[j]) pieces.push([at]);
        else pieces.at(-1)!.push(at);
    }
    // Something else still bulges past the line, and closing along it would go through that
    if (pieces.some((piece) => areaOf(piece) < -(SAME ** 2))) return undefined;
    const [largest] = pieces.sort((a, b) => areaOf(b) - areaOf(a));
    if (!largest) return undefined;
    return largest.filter(
        (point, i) => distance(point, largest.at(i - 1)!) > SAME
    );
}

function leftOf([a, b]: [Point, Point], [x, y]: Point): number {
    const cross = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    return cross / distance(a, b);
}

/** How far a path turns left at its second point, as a sine. */
function turnAt(a: Point, b: Point, c: Point): number {
    return leftOf([a, b], c) / distance(b, c);
}

/** A convex shape with this much more all around it. */
function grown(shape: readonly Point[], by: number): Point[] {
    if (!by) return [...shape];
    return hullOf(shape.flatMap((point) => coarse(point, by)));
}

/** What a bit cuts with its middle anywhere in a loop. */
function swept(loop: readonly Point[], radius: number): Point[] {
    if (!radius) return [...loop];
    const isConvex = cornersOf({ outline: [...loop], ears: [] }, 0).every(
        ({ turn }) => turn > -1e-3
    );
    const whole = isConvex
        ? grown(loop, radius)
        : union(sidesOf(loop).map(([a, b]) => strapped(a, b, radius))).sort(
              (a, b) => areaOf(b) - areaOf(a)
          )[0];
    return whole.filter((at, i) => {
        const [from, to] = [whole.at(i - 1)!, whole[(i + 1) % whole.length]];
        return fromSide(at, [from, to]) > SAME;
    });
}

function coarse([x, y]: Point, radius: number): Point[] {
    return around(radius, STEP * 2).map(([dx, dy]): Point => [x + dx, y + dy]);
}

/** A strip from one point to another, with round ends. */
function strapped(from: Point, to: Point, radius: number): Point[] {
    return hullOf([...coarse(from, radius), ...coarse(to, radius)]);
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
