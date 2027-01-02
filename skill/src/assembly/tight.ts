import { PartsError } from "../library.ts";
import type { Point } from "./footprint.ts";

/** Something round that a plate goes around, with what it leaves around it. */
export interface Disc {
    at: Point;
    radius: number;
    name?: string;
    /** The box tube it's a corner of, which the edge never cuts into. */
    tube?: string;
}

/** A straight part of the edge to bend: in by this much, or out where it's less than 0. As deep as fits, if it doesn't say. */
export interface EdgeArc {
    between: [string, string];
    by?: number;
}

/** Shorter than any edge a plate has, in the file's units. */
const SAME = 1e-4;
/** How far a curve turns at each of its points, in degrees. */
const STEP = 5;
/** The arcs to try between two holes on the edge, by radius over how far apart they are: the flattest first. */
const ARCS = [2, 1.4, 1, 0.8, 0.68, 0.6];
/** How much of a plate one dip takes out to be worth it: several small ones look lumpy. */
const WORTH = 0.04;
/** What a dip leaves across the plate, in walls, and over how far apart the holes are that it's between. */
const NECK = 3;
const NECK_OF_SPAN = 1 / 8;

/**
 * A string pulled around round things, as their hull is, that dips in where that leaves out enough of the plate. Each dip is
 * one long arc, tangent to what it goes between, as if a big ball were pushed in from outside.
 */
export function tightAround(all: readonly Disc[], wall: number): Point[] {
    const discs = outermost(all);
    const straight = pulledAround(discs);
    if (!straight.length) return arc(discs[0], 0, 2 * Math.PI);
    const edge = isEven(discs)
        ? evenly(discs, straight, wall)
        : deepest(discs, straight, wall);
    return drawn(discs, edge);
}

/** A string pulled around round things, with only these parts of it bent. Each arc is tangent to what it goes between. */
export function bentAround(
    all: readonly Disc[],
    wall: number,
    arcs: readonly EdgeArc[]
): Point[] {
    const discs = outermost(all);
    const straight = pulledAround(discs);
    let edge = straight;
    for (const { between, by } of arcs) {
        const i = straight.findIndex(({ from, to }) => {
            const ends = [discs[from].name, discs[to].name];
            return between.every((name) => ends.includes(name));
        });
        const label = between.join(" to ");
        if (i < 0) {
            const edges = straight.map(({ from, to }) =>
                [discs[from].name, discs[to].name].join(" to ")
            );
            throw new PartsError(
                `its edge doesn't run straight from ${label}. It does from ${edges.join(", ")}`
            );
        }
        const bent = bend(discs, straight, i, wall, by);
        if (!bent) {
            const most = deepestDip(discs, straight, i, wall);
            throw new PartsError(
                by !== undefined && by < 0
                    ? `its edge from ${label} can't bend out that far`
                    : most
                      ? `its edge from ${label} can only bend in by ${Math.floor(most.depth * 1000) / 1000}`
                      : `its edge from ${label} has no room to bend in`
            );
        }
        edge = edge.with(i, bent);
    }
    return drawn(discs, edge);
}

/** The straight parts of a string pulled around round things, and how far each could bend in, if at all. */
export function edgesAround(
    all: readonly Disc[],
    wall: number
): { between: [string, string]; length: number; deepest?: number }[] {
    const discs = outermost(all);
    const straight = pulledAround(discs);
    return straight.map(({ from, to }, i) => {
        const [a, b] = [discs[from], discs[to]];
        return {
            between: [a.name ?? "", b.name ?? ""],
            length: Math.sqrt(
                Math.max(0, apart(a.at, b.at) ** 2 - (a.radius - b.radius) ** 2)
            ),
            deepest: deepestDip(discs, straight, i, wall)?.depth
        };
    });
}

function deepestDip(
    discs: readonly Disc[],
    straight: readonly Stretch[],
    i: number,
    wall: number
): { dip: Stretch; depth: number } | undefined {
    return ARCS.flatMap((share) => {
        const dip = dipIn(discs, straight[i], share);
        if (!dip || !isWide(discs, straight.with(i, dip), i, wall)) return [];
        return [{ dip, depth: depthOf(discs, dip) }];
    }).at(-1);
}

/** The arc that goes this far in or out of a straight edge, if there's one that fits. */
function bend(
    discs: readonly Disc[],
    straight: readonly Stretch[],
    i: number,
    wall: number,
    by?: number
): Stretch | undefined {
    if (by === undefined) return deepestDip(discs, straight, i, wall)?.dip;
    const isOut = by < 0;
    const { from, to } = straight[i];
    const span = apart(discs[from].at, discs[to].at);
    const at = (share: number) =>
        isOut
            ? bulgeOut(discs, straight[i], span * share)
            : dipIn(discs, straight[i], share);
    let [flat, round] = [1000, isOut ? 0.5 : ARCS.at(-1)!];
    for (let k = 0; k < 50; k++) {
        const middle = Math.sqrt(flat * round);
        const found = at(middle);
        if (found && depthOf(discs, found) < Math.abs(by)) flat = middle;
        else round = middle;
    }
    const found = at(flat);
    if (!found || depthOf(discs, found) < Math.abs(by) * 0.99) return undefined;
    if (!isOut) {
        return isWide(discs, straight.with(i, found), i, wall)
            ? found
            : undefined;
    }
    // Where it touches each has to be on the edge still
    const before = turned(straight.at(i - 1)!.meets, straight[i].leaves);
    const after = turned(
        straight[i].meets,
        straight[(i + 1) % straight.length].leaves
    );
    const fits =
        turned(found.leaves, straight[i].leaves) <= before + 1e-9 &&
        turned(straight[i].meets, found.meets) <= after + 1e-9;
    return fits ? found : undefined;
}

/** An edge that bulges out along a big circle around both of what it goes between. */
function bulgeOut(
    discs: readonly Disc[],
    { from, to }: Stretch,
    radius: number
): Stretch | undefined {
    const [a, b] = [discs[from], discs[to]];
    const [own, other] = [radius - a.radius, radius - b.radius];
    const size = apart(a.at, b.at);
    const lean = (own ** 2 + size ** 2 - other ** 2) / (2 * own * size);
    if (own <= 0 || other <= 0 || Math.abs(lean) > 1) return undefined;
    const along = Math.atan2(b.at[1] - a.at[1], b.at[0] - a.at[0]);
    // Its middle is on the plate's side, to the left
    const way = along + Math.acos(lean);
    const center: Point = [
        a.at[0] + own * Math.cos(way),
        a.at[1] + own * Math.sin(way)
    ];
    const out = ({ at }: Disc) =>
        Math.atan2(at[1] - center[1], at[0] - center[0]);
    const [leaves, meets] = [out(a), out(b)];
    const between = arc({ at: center, radius }, leaves, meets).slice(1, -1);
    return { from, to, leaves, meets, between };
}

/** How far a stretch goes from the straight line that touches both of its ends. */
function depthOf(discs: readonly Disc[], { from, to, between }: Stretch) {
    const way = tangent(discs[from], discs[to]);
    const { at, radius } = discs[from];
    return Math.max(
        0,
        ...between.map(([x, y]) =>
            Math.abs(
                (x - at[0]) * Math.cos(way) +
                    (y - at[1]) * Math.sin(way) -
                    radius
            )
        )
    );
}

/** What isn't inside something else. */
function outermost(all: readonly Disc[]): Disc[] {
    return all.filter(
        (disc, i) =>
            !all.some(
                (other, k) =>
                    k !== i &&
                    apart(other.at, disc.at) + disc.radius <=
                        other.radius + (k < i ? 1e-9 : -1e-9)
            )
    );
}

/** The straight parts of a string pulled around them, counterclockwise: none if there's only one. */
function pulledAround(discs: readonly Disc[]): Stretch[] {
    const around = hullOrder(discs);
    if (around.length < 2) return [];
    return around.map((from, i) => {
        const to = around[(i + 1) % around.length];
        const way = tangent(discs[from], discs[to]);
        return { from, to, leaves: way, meets: way, between: [] };
    });
}

/** Dips as deep as they can be, the one that leaves out the most first. */
function deepest(
    discs: readonly Disc[],
    straight: readonly Stretch[],
    wall: number
): readonly Stretch[] {
    const whole = areaOf(drawn(discs, straight));
    const dips = straight
        .flatMap((each, i) =>
            ARCS.flatMap((share) => {
                const dip = dipIn(discs, each, share);
                if (!dip) return [];
                const edge = straight.with(i, dip);
                return [{ i, dip, saved: whole - areaOf(drawn(discs, edge)) }];
            })
        )
        .filter(({ saved }) => saved > whole * WORTH)
        .sort((a, b) => b.saved - a.saved);
    let edge = straight;
    for (const { i, dip } of dips) {
        if (edge[i] !== straight[i]) continue;
        const next = edge.with(i, dip);
        if (isWide(discs, next, i, wall)) edge = next;
    }
    return edge;
}

/** Dips that all get deeper together, so that both sides of a plate that's the same on each stay so. */
function evenly(
    discs: readonly Disc[],
    straight: readonly Stretch[],
    wall: number
): readonly Stretch[] {
    let edge = straight;
    const deepening = new Set(straight.keys());
    for (const share of ARCS) {
        const next = edge.map((each, i) =>
            deepening.has(i) ? (dipIn(discs, straight[i], share) ?? each) : each
        );
        const isIn = next.map(
            (each, i) => each !== edge[i] && isWide(discs, next, i, wall)
        );
        isIn.forEach((each, i) => each || deepening.delete(i));
        edge = edge.map((each, i) => (isIn[i] ? next[i] : each));
    }
    const whole = areaOf(drawn(discs, straight));
    const all = areaOf(drawn(discs, edge));
    return edge.map((each, i) => {
        const without = areaOf(drawn(discs, edge.with(i, straight[i])));
        return without - all < whole * WORTH ? straight[i] : each;
    });
}

function dipIn(
    discs: readonly Disc[],
    { from, to, leaves }: Stretch,
    share: number
): Stretch | undefined {
    const span = apart(discs[from].at, discs[to].at);
    return rolled(discs, from, to, leaves, span * share);
}

/** Whether what it goes around is the same on both sides, across or up. */
function isEven(discs: readonly Disc[]): boolean {
    return [0, 1].some((axis) => {
        const values = discs.map(({ at }) => at[axis]);
        const [low, high] = [Math.min(...values), Math.max(...values)];
        const near = 1e-3 * (high - low);
        return (
            near > 0 &&
            discs.every(({ at, radius }) => {
                const mirrored: Point = [...at];
                mirrored[axis] = low + high - at[axis];
                return discs.some(
                    (other) =>
                        apart(other.at, mirrored) < near &&
                        Math.abs(other.radius - radius) < near
                );
            })
        );
    });
}

/** Whether a dip leaves enough of the plate between it and the rest of the edge. */
function isWide(
    discs: readonly Disc[],
    edge: readonly Stretch[],
    i: number,
    wall: number
): boolean {
    if (cutsTube(discs, edge[i].between)) return false;
    const ends = [discs[edge[i].from], discs[edge[i].to]];
    const span = apart(ends[0].at, ends[1].at);
    const neck = Math.max(NECK * wall, span * NECK_OF_SPAN);
    // Around from its end to its start, so that nothing's drawn across it
    const others = edge
        .slice(1)
        .flatMap((_, k) => lineOf(discs, edge, (i + 1 + k) % edge.length));
    return edge[i].between.every((point) => {
        const isByEnd = ends.some(
            ({ at, radius }) => apart(at, point) < radius + neck
        );
        return isByEnd || nearestTo(others, point) >= neck;
    });
}

/** Whether any of these points are inside the rectangle of a box tube that discs are the corners of. */
export function cutsTube(
    discs: readonly Disc[],
    points: readonly Point[]
): boolean {
    const tubes = Map.groupBy(
        discs.filter(({ tube }) => tube !== undefined),
        ({ tube }) => tube
    );
    return [...tubes.values()].some((corners) => {
        const [{ radius }] = corners;
        const middles = corners.map(({ at }) => at);
        const isWithin = ([x, y]: Point) =>
            middles.every(([ax, ay], k) => {
                const [bx, by] = middles[(k + 1) % middles.length];
                return (bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0;
            });
        return points.some(
            (point) =>
                isWithin(point) ||
                nearestTo([...middles, middles[0]], point) < radius - SAME
        );
    });
}

/** How close a point is to a run of straight sides. */
function nearestTo(line: readonly Point[], [x, y]: Point): number {
    return Math.min(
        ...line.slice(1).map(([bx, by], i) => {
            const [ax, ay] = line[i];
            const [dx, dy] = [bx - ax, by - ay];
            const size = dx * dx + dy * dy || 1;
            const t = ((x - ax) * dx + (y - ay) * dy) / size;
            const on = Math.max(0, Math.min(1, t));
            return Math.hypot(x - ax - dx * on, y - ay - dy * on);
        })
    );
}

/** The edge from one thing it goes around to the next. */
interface Stretch {
    from: number;
    to: number;
    /** The ways out from the first and last where it leaves and meets them. */
    leaves: number;
    meets: number;
    between: Point[];
}

function drawn(discs: readonly Disc[], edge: readonly Stretch[]): Point[] {
    return edge
        .flatMap((_, i) => lineOf(discs, edge, i))
        .filter((point, i, all) => apart(point, all.at(i - 1)!) > SAME);
}

/** A stretch, with the arc before it around what it starts from. */
function lineOf(
    discs: readonly Disc[],
    edge: readonly Stretch[],
    i: number
): Point[] {
    const { from, leaves, between } = edge[i];
    return [...arc(discs[from], edge.at(i - 1)!.meets, leaves), ...between];
}

/** The indexes of what a string pulled around it all touches, counterclockwise. */
function hullOrder(discs: readonly Disc[]): number[] {
    const reach = ({ at, radius }: Disc, way: number) =>
        at[0] * Math.cos(way) + at[1] * Math.sin(way) + radius;
    const start = discs
        .map((disc, i) => ({ i, far: reach(disc, 0) }))
        .sort((a, b) => b.far - a.far)[0].i;
    const order = [start];
    let way = 0;
    while (order.length <= 2 * discs.length) {
        const from = order.at(-1)!;
        const next = discs
            .flatMap((disc, i) => {
                if (i === from) return [];
                const at = tangent(discs[from], disc);
                return [{ i, turn: turned(way, at) }];
            })
            .sort((a, b) => a.turn - b.turn)[0];
        if (!next || way + next.turn >= 2 * Math.PI - 1e-9) break;
        way += next.turn;
        order.push(next.i);
    }
    // Back at the start, before going all the way around
    if (order.length > 1 && order.at(-1) === start) order.pop();
    return order;
}

/** The way out from two things, side by side, to a line that touches both, with the second counterclockwise. */
function tangent(from: Disc, to: Disc): number {
    const size = apart(from.at, to.at);
    const along = Math.atan2(to.at[1] - from.at[1], to.at[0] - from.at[0]);
    const lean = Math.max(-1, Math.min(1, (from.radius - to.radius) / size));
    return along - Math.acos(lean);
}

/** The edge that a ball leaves as it's rolled from one thing to another, over whatever is between them. */
function rolled(
    discs: readonly Disc[],
    from: number,
    to: number,
    leaves: number,
    ball: number
): Stretch | undefined {
    const between: Point[] = [];
    const visited = new Set([from]);
    let [on, way] = [from, leaves];
    let first: number | undefined;
    for (;;) {
        const own = discs[on];
        const next = discs
            .flatMap((disc, i) => {
                if (i === on) return [];
                const size = apart(own.at, disc.at);
                const [a, b] = [own.radius + ball, disc.radius + ball];
                const lean = (a * a + size * size - b * b) / (2 * a * size);
                if (Math.abs(lean) > 1) return [];
                const along = Math.atan2(
                    disc.at[1] - own.at[1],
                    disc.at[0] - own.at[0]
                );
                const at = along - Math.acos(lean);
                return [{ i, at, turn: turned(way, at) }];
            })
            .sort((a, b) => a.turn - b.turn)[0];
        // It fell through
        if (!next || next.turn > Math.PI || visited.has(next.i)) {
            return undefined;
        }
        visited.add(next.i);
        const center: Point = [
            own.at[0] + (own.radius + ball) * Math.cos(next.at),
            own.at[1] + (own.radius + ball) * Math.sin(next.at)
        ];
        if (first === undefined) first = next.at;
        else between.push(...arc(own, way, next.at));
        const other = discs[next.i];
        const back = Math.atan2(
            center[1] - other.at[1],
            center[0] - other.at[0]
        );
        // Its own side of where it touches both, the other way around
        const start = next.at + Math.PI;
        const sweep = turned(back + Math.PI, start);
        const count = Math.max(2, Math.ceil((sweep * 180) / Math.PI / STEP));
        for (let k = 1; k < count; k++) {
            const at = start - (sweep * k) / count;
            between.push([
                center[0] + ball * Math.cos(at),
                center[1] + ball * Math.sin(at)
            ]);
        }
        if (next.i === to) {
            return { from, to, leaves: first, meets: back, between };
        }
        [on, way] = [next.i, back];
    }
}

/** How far counterclockwise from one way to another. */
function turned(from: number, to: number): number {
    const whole = 2 * Math.PI;
    const turn = (((to - from) % whole) + whole) % whole;
    return turn > whole - 1e-9 ? 0 : turn;
}

function arc({ at, radius }: Disc, from: number, to: number): Point[] {
    const isWhole = to - from >= 2 * Math.PI;
    const sweep = isWhole ? 2 * Math.PI : turned(from, to);
    const count = Math.max(1, Math.ceil((sweep * 180) / Math.PI / STEP));
    return Array.from({ length: isWhole ? count : count + 1 }, (_, i) => {
        const way = from + (sweep * i) / count;
        return [at[0] + radius * Math.cos(way), at[1] + radius * Math.sin(way)];
    });
}

function apart(a: Point, b: Point): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function areaOf(loop: readonly Point[]): number {
    return (
        loop.reduce((sum, [x, y], i) => {
            const [toX, toY] = loop[(i + 1) % loop.length];
            return sum + x * toY - y * toX;
        }, 0) / 2
    );
}
