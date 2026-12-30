import {
    arcsOf,
    areaOf,
    connectionsOf,
    crossing,
    isInside,
    nearestTo,
    type Arc,
    type Connection,
    type Point,
    type Ribbed
} from "./outline.ts";

export type Pair = [Connection, Connection];

/** Ribs closer together than this, in degrees, leave only a sliver between them. */
const RIBS_APART = 30;
/** How far from square to an edge a rib can meet it, in degrees. */
const OFF_SQUARE = 52;
/** A pocket's best size, in ribs across times the root of the plate's area: bigger plates get bigger pockets. */
const POCKET_SIZE = 1.1;
/** Pockets this much of the best size aren't worth their machine time. */
const TOO_SMALL = 0.3;
/** What a pocket costs for each time over the best size it is. */
const TOO_OPEN = 1.6;
/** How many times the best size a rib can be long. */
const LONGEST = 3.6;
/** Cells across a rib, and the most of them along a plate. */
const RIB_CELLS = 3;
const MOST_CELLS = 100;
/** The ways around a hole that something can hold it from. */
const WAYS = 36;
/** A hole this many ribs across holds a bearing, which pushes every way. */
const BEARING = 3;
/** How far around a hole can go with nothing holding it, in ways: a bearing's, and any other's. */
const BEARING_GAP = 13;
const HOLE_GAP = 19;
const MOST_PASSES = 12;
/** What a layout that isn't the same on both sides of a plate that is costs. */
const LOPSIDED = 20;
/** What a rib that ends by itself along a straight edge costs. */
const LONE_END = 0.4;
/** How many times as long as wide an arm is, whose ribs go back and forth and so aren't the same on both sides. */
const ARM = 3;
/** An edge turning this much, in degrees, is a joint between two straight walls. */
const JOINT = 25;
/** How stiffly a screw holds its hole, and how little anything else does, to a rib as long as a pocket. */
const SCREWED = 0.02;
const LOOSE = 0.001;
/** What bending costs next to pockets of the wrong size. */
const BENDS = 0.9;
/** A pocket this many times the best size is worth ribs that meet in the middle of it. */
const OPEN = 1.5;
const MOST_MEETINGS = 12;
/** What ribs that meet in open plate cost when they leave this many ways to one side with nothing: they'd fold there. */
const UNHELD = 6;
const FOLDS = 17;

interface Rib {
    pair: Pair;
    /** What it fills of the grid. */
    cells: number[];
    /** Its length between what it joins. */
    length: number;
}

/**
 * The ribs of a truss: from hole to hole and to the edge, so that each hole is held from every side it's pushed to, and
 * what's between them is a few pockets of about one size.
 */
export function layOutRibs(plate: Ribbed): Pair[] {
    const { named = [] } = plate;
    const places = connectionsOf(plate);
    const circles = places.filter(({ kind }) => kind === "circle");
    const placeAt = (at: Point): Connection =>
        circles.find((each) =>
            each.holes.some(({ center }) => distance(center, at) < 1e-4)
        ) ?? { kind: "circle", at, radius: 0, holes: [] };
    const grid = gridOf(plate);
    const best = bestPocket(plate);
    const longest = LONGEST * Math.sqrt(best);
    const asRib = (pair: Pair): Rib => ({
        pair,
        cells: grid.under(pair[0].at, pair[1].at),
        length: gapOf(pair)
    });
    const kept = new Set(
        named.map(([from, to]) => asRib([placeAt(from), placeAt(to)]))
    );
    const isFixed = new Set(kept);
    const ribs = candidates(plate, places)
        .filter((pair) => gapOf(pair) < longest)
        .sort((a, b) => gapOf(a) - gapOf(b))
        .map(asRib);
    const against = new Map<Rib, Rib[]>();
    const compare = (added: readonly Rib[]) => {
        for (const rib of added) {
            const others = [...against.keys()].filter((other) =>
                isAgainst(rib.pair, other.pair)
            );
            others.forEach((other) => against.get(other)!.push(rib));
            against.set(rib, others);
        }
    };
    compare([...kept, ...ribs]);
    const held = circles
        .filter(({ holes }) => holes.length)
        .map((place) => ({ place, ways: waysHeld(plate, place, circles) }));

    const frame = frameOf(plate, circles, Math.sqrt(best));

    const costOf = () => {
        let cost =
            BENDS *
            held.length *
            frame.bends([...kept].map(({ pair }) => pair));
        const ends = new Map<Connection, Connection[]>();
        for (const { pair, length } of kept) {
            cost += 0.12 + (0.25 * length) / Math.sqrt(best);
            const [a, b] = pair;
            ends.set(a, [...(ends.get(a) ?? []), b]);
            ends.set(b, [...(ends.get(b) ?? []), a]);
        }
        // It would only push on the weak middle of a wall
        for (const [place, others] of ends) {
            if (place.kind === "line" && others.length < 2) cost += LONE_END;
            if (place.kind !== "free") continue;
            const all = Array.from({ length: WAYS }, () => false);
            for (const { at } of others) all[wayTo(place.at, at)] = true;
            if (longestGap(all) > FOLDS) cost += UNHELD;
        }
        const reached = new Set<Connection>();
        const reach = (place: Connection) => {
            if (reached.has(place)) return;
            reached.add(place);
            ends.get(place)?.forEach(reach);
        };
        for (const { place, ways } of held)
            if (ways.some(Boolean)) reach(place);
        for (const place of ends.keys())
            if (!place.holes.length && place.kind !== "free") reach(place);
        for (const { place, ways } of held) {
            const others = ends.get(place) ?? [];
            const all = [...ways];
            for (const { at } of others) all[wayTo(place.at, at)] = true;
            const gap = longestGap(all);
            const isBearing = 2 * place.radius > BEARING * plate.rib;
            const most = isBearing ? BEARING_GAP : HOLE_GAP;
            if (gap > most) cost += (isBearing ? 0.12 : 0.09) * (gap - most);
            if (!others.length && gap > 4) cost += 0.3;
            // It would fall out
            if (!reached.has(place)) cost += 10;
        }
        for (const { area, around } of grid.pockets()) {
            const size = area / best;
            // Left solid, or a sliver that no bit fits in
            const isDead =
                area < 10 * plate.corner ** 2 ||
                (2 * area) / around < 1.15 * plate.corner;
            if (isDead) cost += 1.5 + 4 * size;
            else if (size < TOO_SMALL) cost += 0.8;
            else if (size < 0.6) cost += 0.8 * (0.6 / size - 1);
            else if (size > 1.4) cost += TOO_OPEN * (size - 1.4);
            // How much of it a circle in it would fill: an even triangle is 0.44, and a sliver much less
            const round = (2 * Math.sqrt(area)) / around;
            if (round < 0.4) cost += 6 * (0.4 - round);
        }
        return cost;
    };
    const put = (rib: Rib, isIn: boolean) => {
        if (isIn === kept.has(rib)) return;
        if (isIn) kept.add(rib);
        else kept.delete(rib);
        grid.fill(rib.cells, isIn ? 1 : -1);
    };

    kept.forEach(({ cells }) => grid.fill(cells, 1));
    let cost = costOf();
    /** Makes a change, and undoes it unless it's better. */
    const attempt = (into: readonly Rib[], out: readonly Rib[]) => {
        const goes = out.filter((rib) => kept.has(rib));
        const comes = into.filter((rib) => !kept.has(rib));
        goes.forEach((rib) => put(rib, false));
        comes.forEach((rib) => put(rib, true));
        const next = costOf();
        if (next < cost - 1e-6) {
            cost = next;
            return true;
        }
        comes.forEach((rib) => put(rib, false));
        goes.forEach((rib) => put(rib, true));
        return false;
    };
    let groups: Rib[][] = [];
    let groupOf = new Map<Rib, Rib[]>();
    const improve = () => {
        for (let pass = 0; pass < MOST_PASSES; pass++) {
            let isBetter = false;
            for (const group of groups) {
                if (kept.has(group[0])) {
                    isBetter = attempt([], group) || isBetter;
                    continue;
                }
                const out = group
                    .flatMap((rib) => against.get(rib)!)
                    .filter((rib) => kept.has(rib))
                    .flatMap((rib) => groupOf.get(rib) ?? []);
                isBetter = attempt(group, out) || isBetter;
            }
            // In place of any one other
            for (const group of groups) {
                if (!kept.has(group[0])) continue;
                const instead = groups.find(
                    (other) =>
                        !kept.has(other[0]) &&
                        other.some(({ pair }) =>
                            pair.some((end) =>
                                group.some((rib) => rib.pair.includes(end))
                            )
                        ) &&
                        other.every((rib) =>
                            against
                                .get(rib)!
                                .every(
                                    (each) =>
                                        !kept.has(each) || group.includes(each)
                                )
                        ) &&
                        attempt(other, group)
                );
                if (instead) isBetter = true;
            }
            if (!isBetter) break;
        }
    };
    const settle = (start: readonly Rib[]) => {
        for (const rib of [...kept]) if (!isFixed.has(rib)) put(rib, false);
        start.forEach((rib) => put(rib, true));
        cost = costOf();
        improve();
        return { cost, ribs: [...kept] };
    };
    const isFree = (group: readonly Rib[], among: readonly Rib[]) =>
        group.every((rib) =>
            against.get(rib)!.every((each) => !among.includes(each))
        );
    const setGroups = (all: readonly Rib[], way: readonly Mirror[]) => {
        groups = grouped(all, way).filter((group) =>
            group.every(
                (rib) =>
                    !against
                        .get(rib)!
                        .some(
                            (each) => isFixed.has(each) || group.includes(each)
                        )
            )
        );
        groupOf = new Map(
            groups.flatMap((group) => group.map((rib) => [rib, group] as const))
        );
    };
    /** Has ribs meet in the middle of what's still too open, as when no holes are near each other. */
    const meet = (way: readonly Mirror[]) => {
        const all = [...ribs];
        const tried: Point[] = [];
        for (let i = 0; i < MOST_MEETINGS; i++) {
            const middle = grid
                .middles(OPEN * best)
                .find((at) =>
                    tried.every((other) => distance(other, at) > 2 * plate.rib)
                );
            if (!middle) break;
            const spots = mirrored(middle, way, Math.sqrt(best) / 3);
            tried.push(middle, ...spots);
            const added = spots
                .map(
                    (at): Connection => ({
                        kind: "free",
                        at,
                        radius: 0,
                        holes: []
                    })
                )
                .flatMap((free) => spokes(plate, places, all, free))
                .filter((pair) => gapOf(pair) < longest)
                .map(asRib);
            compare(added);
            setGroups([...all, ...added], way);
            const stars = groups
                .filter(([rib]) => added.includes(rib))
                .sort(([a], [b]) => a.length - b.length);
            const before = { cost, ribs: [...kept] };
            const star: Rib[] = [];
            for (const group of stars)
                if (isFree(group, [...kept, ...star])) star.push(...group);
            star.forEach((rib) => put(rib, true));
            cost = costOf();
            improve();
            if (cost < before.cost - 1e-6) {
                all.push(...added);
                continue;
            }
            for (const rib of [...kept]) put(rib, false);
            before.ribs.forEach((rib) => put(rib, true));
            cost = before.cost;
        }
    };
    const mirrors = mirrorsOf(plate, circles);
    // What mirrors each other goes in and out together, unless going without is much better
    const ways = [
        mirrors,
        ...(mirrors.length > 1 ? mirrors.map((each) => [each]) : []),
        ...(mirrors.length ? [[]] : [])
    ];
    const found = ways.flatMap((way) => {
        setGroups(ribs, way);
        // From nothing, and from as many as fit, since each finds what the other can't
        const full: Rib[] = [];
        for (const group of groups) {
            if (isFree(group, full)) full.push(...group);
        }
        const uneven = LOPSIDED * (mirrors.length - way.length);
        // Back and forth, as along an arm
        const zigzag: Rib[] = [];
        const slopes = groups
            .filter(([{ pair }]) => pair.every(({ kind }) => kind === "line"))
            .sort(([a], [b]) => offZigzag(a) - offZigzag(b));
        for (const group of slopes) {
            if (isFree(group, zigzag)) zigzag.push(...group);
        }
        const settled = [[], full, ...(zigzag.length ? [zigzag] : [])]
            .map(settle)
            .sort((a, b) => a.cost - b.cost);
        settle(settled[0].ribs);
        meet(way);
        return [{ cost: cost + uneven, ribs: [...kept] }];
    });
    const [chosen] = found.sort((a, b) => a.cost - b.cost);
    return chosen.ribs.map(({ pair }) => pair);
}

/** Every rib that could go in a plate by itself. */
function candidates(plate: Ribbed, places: readonly Connection[]): Pair[] {
    const circles = places.filter(({ kind }) => kind === "circle");
    const middles = places.filter(({ kind }) => kind === "midpoint");
    const lines = places.filter(({ kind }) => kind === "line");
    const between = circles.flatMap((from, i) =>
        circles.slice(i + 1).map((to): Pair => [from, to])
    );
    const toMiddles = circles.flatMap((from) =>
        middles.map((to): Pair => [from, to])
    );
    // Two ribs that meet on an edge share the place, so it's found once for each edge
    const anchors = [
        ...lines.map((line) => anchorsOn(plate, line, circles)),
        ...plate.loops
            .flatMap(arcsOf)
            .map((arc) => alongArc(plate, arc, circles))
    ];
    const toEdges = anchors.flatMap((each) =>
        each.flatMap((to) =>
            circles
                .filter((from) => isSquare(from.at, to))
                .map((from): Pair => [from, to])
        )
    );
    const across = anchors.flatMap((each, i) =>
        anchors
            .slice(i + 1)
            .flat()
            .flatMap((to) =>
                each
                    .filter(
                        (from) => isSquare(from.at, to) && isSquare(to.at, from)
                    )
                    .map((from): Pair => [from, to])
            )
    );
    return [...between, ...toMiddles, ...toEdges, ...across].filter((pair) =>
        canJoin(plate, circles, pair)
    );
}

/** Every rib to a place in open plate, from the holes and from where others already end along the edges. */
function spokes(
    plate: Ribbed,
    places: readonly Connection[],
    ribs: readonly Rib[],
    free: Connection
): Pair[] {
    const circles = places.filter(({ kind }) => kind === "circle");
    const others = new Set([...circles, ...ribs.flatMap(({ pair }) => pair)]);
    return [...others]
        .filter((to) => to.kind !== "line" || isSquare(free.at, to))
        .map((to): Pair => [free, to])
        .filter((pair) => canJoin(plate, circles, pair));
}

/** A place and its mirror images, or the one between them where they'd be too close. */
function mirrored(
    at: Point,
    mirrors: readonly Mirror[],
    near: number
): Point[] {
    let middle = at;
    for (const mirror of mirrors) {
        const other = mirror(middle);
        if (distance(middle, other) < 2 * near)
            middle = along([middle, other], 0.5);
    }
    const found = [middle];
    for (const each of found) {
        for (const mirror of mirrors) {
            const other = mirror(each);
            if (found.every((one) => distance(one, other) > 1e-6))
                found.push(other);
        }
    }
    return found;
}

/** Where ribs can end along a straight edge: square across from each hole, and evenly along what's left. */
function anchorsOn(
    plate: Ribbed,
    { line }: Connection,
    circles: readonly Connection[]
): Connection[] {
    const { rib, wall } = plate;
    // From the bottom up, so that they're the same up both sides
    const [from, to] = [...line!].sort((a, b) => a[1] - b[1]);
    const size = distance(from, to);
    const best = Math.sqrt(bestPocket(plate));
    const isClear = (t: number) => t > wall + rib && t < size - wall - rib;
    const feet = circles
        .map(({ at }) => {
            const way = [to[0] - from[0], to[1] - from[1]];
            return (
                ((at[0] - from[0]) * way[0] + (at[1] - from[1]) * way[1]) / size
            );
        })
        .filter(isClear)
        .sort((a, b) => a - b);
    const count = Math.max(2, Math.round(size / best));
    const even = Array.from(
        { length: count - 1 },
        (_, i) => ((i + 1) * size) / count
    ).filter(isClear);
    const halves = feet.slice(1).map((foot, i) => (foot + feet[i]) / 2);
    const found: number[] = [];
    for (const each of [...feet, ...halves, ...even]) {
        if (found.every((other) => Math.abs(other - each) > rib)) {
            found.push(each);
        }
    }
    return found
        .map(
            (t): Connection => ({
                kind: "line",
                at: along([from, to], t / size),
                radius: 0,
                line,
                holes: []
            })
        )
        .filter((place) => isApart(plate, place, circles));
}

/** Where ribs can end along a long arc, such as where a plate dips in. */
function alongArc(
    plate: Ribbed,
    { points }: Arc,
    circles: readonly Connection[]
): Connection[] {
    const sides = points
        .slice(1)
        .map((to, i): [Point, Point] => [points[i], to]);
    const size = sides.reduce((sum, side) => sum + distance(...side), 0);
    const count = Math.round(size / Math.sqrt(bestPocket(plate)));
    if (count < 2) return [];
    let [i, past] = [0, 0];
    return Array.from({ length: count - 1 }, (_, k): Connection => {
        const t = ((k + 1) * size) / count;
        while (past + distance(...sides[i]) < t)
            past += distance(...sides[i++]);
        const line = sides[i];
        const at = along(line, (t - past) / distance(...line));
        return { kind: "line", at, radius: 0, line, holes: [] };
    }).filter((place) => isApart(plate, place, circles));
}

/** Whether a place on an edge isn't by a hole, whose own tab is already there. */
function isApart(
    { tab, rib }: Ribbed,
    { at }: Connection,
    circles: readonly Connection[]
): boolean {
    return circles.every(
        (each) => distance(each.at, at) > each.radius + tab + rib
    );
}

/** The area pockets are best at: more on a bigger plate, so that it doesn't get more and more of them. */
function bestPocket({ loops: [outline], rib }: Ribbed): number {
    return POCKET_SIZE * rib * Math.sqrt(areaOf(outline));
}

/** How far a rib from edge to edge is from 35 degrees off square to them, as a sine. */
function offZigzag({ pair: [from, to] }: Rib): number {
    return Math.max(
        Math.abs(leanOf(from.at, to) - 0.57),
        Math.abs(leanOf(to.at, from) - 0.57)
    );
}

function isSquare(from: Point, to: Connection): boolean {
    return leanOf(from, to) < Math.sin((OFF_SQUARE * Math.PI) / 180);
}

/** How far from square to an edge a rib meets it, as a sine. */
function leanOf(from: Point, { at, line }: Connection): number {
    const [a, b] = line!;
    return Math.abs(
        ((from[0] - at[0]) * (b[0] - a[0]) +
            (from[1] - at[1]) * (b[1] - a[1])) /
            distance(a, b) /
            distance(from, at)
    );
}

/** Whether a rib fits by itself: in the plate, clear of other holes, and not along an edge. */
function canJoin(
    { loops, wall, tab, rib, corner }: Ribbed,
    places: readonly Connection[],
    [from, to]: Pair
): boolean {
    const [outline, ...cutouts] = loops;
    const side: [Point, Point] = [from.at, to.at];
    const isBlocked = places.some((other) => {
        if (other === from || other === to) return false;
        // Past either end, it isn't in the way
        const near = nearestOn(other.at, side);
        if (side.some((end) => distance(end, near) < 1e-4)) return false;
        return (
            distance(other.at, near) < rib ||
            other.holes.some(
                ({ center, radius }) =>
                    distance(center, nearestOn(center, side)) <
                    radius + tab + rib / 2
            )
        );
    });
    if (isBlocked) return false;
    const isIn = Array.from({ length: 19 }, (_, i) =>
        along(side, (i + 1) / 20)
    ).every(
        (at) =>
            [from, to].some((end) => distance(end.at, at) <= end.radius) ||
            (isInside(outline, at) &&
                !cutouts.some((cutout) => isInside(cutout, at)))
    );
    // One along the edge only makes the wall thicker
    const isAcross = [from, to].some(({ kind }) => kind === "line");
    const least = wall + rib / 2 + 2 * corner;
    return isIn && (isAcross || nearestTo(outline, along(side, 0.5)) >= least);
}

/** Whether two ribs cross, or meet too sharply. */
function isAgainst([a, b]: Pair, [c, d]: Pair): boolean {
    const shared = [a, b].find((each) => each === c || each === d);
    if (!shared) {
        return (
            crossing([a.at, b.at], [c.at, d.at]) !== undefined &&
            crossing([c.at, d.at], [a.at, b.at]) !== undefined
        );
    }
    const ways = [
        [a, b],
        [c, d]
    ].map(([one, two]) => {
        const end = one === shared ? two : one;
        return Math.atan2(end.at[1] - shared.at[1], end.at[0] - shared.at[0]);
    });
    const apart = Math.abs(ways[0] - ways[1]);
    return Math.min(apart, 2 * Math.PI - apart) < (RIBS_APART * Math.PI) / 180;
}

type Mirror = (at: Point) => Point;

/** The ways a plate is the same on both sides, across or up. */
function mirrorsOf(
    { loops: [outline, ...cutouts] }: Ribbed,
    circles: readonly Connection[]
): Mirror[] {
    if (cutouts.length) return [];
    const [across, up] = [0, 1].map((axis) => {
        const values = outline.map((at) => at[axis]);
        return Math.max(...values) - Math.min(...values);
    });
    return [0, 1].flatMap((axis): Mirror[] => {
        if ((axis ? across / up : up / across) > ARM) return [];
        const values = outline.map((at) => at[axis]);
        const middle = (Math.min(...values) + Math.max(...values)) / 2;
        const mirror: Mirror = (at) =>
            at.map((value, i) =>
                i === axis ? 2 * middle - value : value
            ) as Point;
        const near = 1e-3 * (Math.max(...values) - Math.min(...values));
        const isSame =
            outline.every((at) => nearestTo(outline, mirror(at)) < near) &&
            circles.every(({ at, radius }) =>
                circles.some(
                    (other) =>
                        distance(other.at, mirror(at)) < near &&
                        Math.abs(other.radius - radius) < near
                )
            );
        return isSame ? [mirror] : [];
    });
}

/** Ribs with their mirror images, and none that has no image to go with. */
function grouped(ribs: readonly Rib[], mirrors: readonly Mirror[]): Rib[][] {
    const left = new Set(ribs);
    return ribs.flatMap((rib): Rib[][] => {
        if (!left.delete(rib)) return [];
        const group = [rib];
        let isWhole = true;
        for (const each of group) {
            for (const mirror of mirrors) {
                const [a, b] = each.pair.map(({ at }) => mirror(at));
                const isImage = ({ pair: [c, d] }: Rib) =>
                    [
                        [c, d],
                        [d, c]
                    ].some(
                        ([from, to]) =>
                            distance(from.at, a) < 0.01 * rib.length &&
                            distance(to.at, b) < 0.01 * rib.length
                    );
                if (group.some(isImage)) continue;
                const other = [...left].find(isImage);
                if (!other) {
                    isWhole = false;
                    continue;
                }
                left.delete(other);
                group.push(other);
            }
        }
        return isWhole ? [group] : [];
    });
}

/** Which ways around a hole already have plate past what's around it: an edge's wall, or another hole. */
function waysHeld(
    { loops: [outline, ...cutouts], wall, tab, rib }: Ribbed,
    place: Connection,
    circles: readonly Connection[]
): boolean[] {
    return Array.from({ length: WAYS }, (_, i) => {
        const angle = (i * 2 * Math.PI) / WAYS;
        const reach = place.radius + tab + rib / 2;
        const at: Point = [
            place.at[0] + reach * Math.cos(angle),
            place.at[1] + reach * Math.sin(angle)
        ];
        return (
            !isInside(outline, at) ||
            nearestTo(outline, at) < wall ||
            cutouts.some((each) => nearestTo(each, at) < wall) ||
            circles.some(
                (other) =>
                    other !== place &&
                    other.holes.some(
                        ({ center, radius }) =>
                            distance(center, at) < radius + tab
                    )
            )
        );
    });
}

function wayTo(from: Point, to: Point): number {
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    return (Math.round((angle * WAYS) / (2 * Math.PI)) + WAYS) % WAYS;
}

/** The most ways in a row that nothing holds. */
function longestGap(ways: readonly boolean[]): number {
    let [longest, run] = [0, 0];
    for (let i = 0; i < 2 * ways.length; i++) {
        run = ways[i % ways.length] ? 0 : run + 1;
        longest = Math.max(longest, run);
    }
    return Math.min(longest, ways.length);
}

interface Member {
    a: number;
    b: number;
    wide: number;
}

/**
 * A plate as bars pinned where they meet, its walls and ribs, which says how far it moves as each hole is pushed on. Only
 * triangles hold their shape, so that's what it leads to.
 */
function frameOf(
    { loops, tab, wall, rib }: Ribbed,
    circles: readonly Connection[],
    pocket: number
) {
    const holes = circles.filter((each) => each.holes.length);
    const isTouching = (a: Connection, b: Connection) =>
        distance(a.at, b.at) - a.radius - b.radius < 2 * tab + rib;
    const touching = holes.flatMap((a, i) =>
        holes.slice(i + 1).flatMap((b) => (isTouching(a, b) ? [[a, b]] : []))
    );
    // Each edge as the places along it, by how far around they are
    const edges = loops.map((loop) => {
        const sides = loop.map((at, i): [Point, Point] => [
            at,
            loop[(i + 1) % loop.length]
        ]);
        let turned = JOINT;
        let total = 0;
        const spots: { t: number; place: Connection }[] = [];
        const starts = sides.map(([a, b], i) => {
            const [from] = sides.at(i - 1)!;
            const [ux, uy] = [a[0] - from[0], a[1] - from[1]];
            const [vx, vy] = [b[0] - a[0], b[1] - a[1]];
            const turn = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
            turned += Math.abs((turn * 180) / Math.PI);
            const start = total;
            total += distance(a, b);
            if (turned >= JOINT) {
                turned = 0;
                const place = { at: a, radius: 0, holes: [] };
                spots.push({ t: start, place: { kind: "circle", ...place } });
            }
            return start;
        });
        const spotOf = (at: Point) => {
            const away = sides.map((side) => distance(at, nearestOn(at, side)));
            const nearest = Math.min(...away);
            const i = away.indexOf(nearest);
            const t =
                starts[i] + distance(sides[i][0], nearestOn(at, sides[i]));
            return { t, away: nearest };
        };
        for (const place of circles) {
            const { t, away } = spotOf(place.at);
            if (away < place.radius + tab + wall) spots.push({ t, place });
        }
        return { spots, spotOf, known: new Map<Connection, number>() };
    });

    const isBearing = ({ radius }: Connection) => 2 * radius > BEARING * rib;
    const pushes = holes.flatMap((a, i) =>
        holes.slice(i + 1).map((b, k) => {
            const long = distance(a.at, b.at);
            return {
                i,
                j: i + 1 + k,
                way: [(b.at[0] - a.at[0]) / long, (b.at[1] - a.at[1]) / long],
                /** How far a rib straight from one to the other would give. */
                direct: long / rib,
                weight:
                    ((isBearing(a) ? 2 : 1) * (isBearing(b) ? 2 : 1) * pocket) /
                    (long + pocket)
            };
        })
    );

    return {
        bends(ribs: readonly Pair[]): number {
            const nodes = new Map<Connection, number>();
            const nodeOf = (place: Connection) => {
                if (!nodes.has(place)) nodes.set(place, nodes.size);
                return nodes.get(place)!;
            };
            const members: Member[] = [];
            const join = (a: Connection, b: Connection, wide: number) => {
                if (a === b) return;
                members.push({ a: nodeOf(a), b: nodeOf(b), wide });
            };
            holes.forEach(nodeOf);
            touching.forEach(([a, b]) => join(a, b, 2 * rib));
            ribs.forEach(([a, b]) => join(a, b, rib));
            const ends = new Set(
                ribs.flat().filter(({ kind }) => kind !== "circle")
            );
            for (const { spots, spotOf, known } of edges) {
                const also = [...ends].flatMap((place) => {
                    if (!known.has(place)) {
                        const { t, away } = spotOf(place.at);
                        known.set(place, away < wall ? t : -1);
                    }
                    const t = known.get(place)!;
                    return t < 0 ? [] : [{ t, place }];
                });
                const around = [...spots, ...also].sort((a, b) => a.t - b.t);
                around.forEach(({ place }, i) =>
                    join(place, around[(i + 1) % around.length].place, wall)
                );
            }
            const places = [...nodes.keys()];
            const size = 2 * places.length;
            const stiff = new Float64Array(size * size);
            const unit = rib / pocket;
            places.forEach(({ holes: own }, i) => {
                const by = (own.length ? SCREWED : LOOSE) * unit;
                stiff[2 * i * (size + 1)] = by;
                stiff[(2 * i + 1) * (size + 1)] = by;
            });
            for (const { a, b, wide } of members) {
                const [from, to] = [places[a].at, places[b].at];
                const long = distance(from, to);
                if (long < 1e-6) continue;
                const way = [
                    (to[0] - from[0]) / long,
                    (to[1] - from[1]) / long
                ];
                const ends = [2 * a, 2 * a + 1, 2 * b, 2 * b + 1];
                const signs = [-way[0], -way[1], way[0], way[1]];
                for (let i = 0; i < 4; i++) {
                    for (let j = 0; j < 4; j++) {
                        stiff[ends[i] * size + ends[j]] +=
                            (wide / long) * signs[i] * signs[j];
                    }
                }
            }
            const moved = moves(stiff, size, 2 * holes.length);
            let [sum, all] = [0, 0];
            for (const { i, j, way, direct, weight } of pushes) {
                let give = 0;
                for (let k = 0; k < size; k++) {
                    const by =
                        way[0] *
                            (moved[2 * i * size + k] -
                                moved[2 * j * size + k]) +
                        way[1] *
                            (moved[(2 * i + 1) * size + k] -
                                moved[(2 * j + 1) * size + k]);
                    give += by ** 2;
                }
                sum += weight * Math.log(give / direct);
                all += weight;
            }
            return all ? sum / all : 0;
        }
    };
}

/** How far the first `count` of a frame's joints' axes move in all, each pushed on by itself: `stiff` is used up. */
function moves(stiff: Float64Array, size: number, count: number): Float64Array {
    // Last first, so that what's asked for is what's solved last
    const at = (i: number, j: number) => (size - 1 - i) * size + (size - 1 - j);
    for (let j = 0; j < size; j++) {
        for (let k = 0; k < j; k++) {
            const by = stiff[at(j, k)];
            if (!by) continue;
            for (let i = j; i < size; i++) {
                stiff[at(i, j)] -= stiff[at(i, k)] * by;
            }
        }
        const root = Math.sqrt(Math.max(stiff[at(j, j)], 1e-12));
        for (let i = j; i < size; i++) stiff[at(i, j)] /= root;
    }
    // A row for each push, whose products with each other say how far one moves where another pushes
    const solved = new Float64Array(count * size);
    for (let push = 0; push < count; push++) {
        const load = size - 1 - push;
        const row = push * size;
        for (let i = load; i < size; i++) {
            let left = i === load ? 1 : 0;
            for (let j = load; j < i; j++) {
                left -= stiff[at(i, j)] * solved[row + j];
            }
            solved[row + i] = left / stiff[at(i, i)];
        }
    }
    return solved;
}

/** A plate in small squares, which says what pockets some ribs leave far faster than their shapes would. */
function gridOf({ loops, holes, wall, tab, rib }: Ribbed) {
    const [outline, ...cutouts] = loops;
    const xs = outline.map(([x]) => x);
    const ys = outline.map(([, y]) => y);
    const [left, low] = [Math.min(...xs), Math.min(...ys)];
    const [wide, high] = [Math.max(...xs) - left, Math.max(...ys) - low];
    const cell = Math.max(rib / RIB_CELLS, Math.max(wide, high) / MOST_CELLS);
    // With a row past every side, so nothing wraps around
    const across = Math.ceil(wide / cell) + 2;
    const up = Math.ceil(high / cell) + 2;
    const middleOf = (i: number): Point => [
        left + ((i % across) - 0.5) * cell,
        low + (Math.floor(i / across) - 0.5) * cell
    ];
    const solid = new Int16Array(across * up);
    for (let i = 0; i < solid.length; i++) {
        const at = middleOf(i);
        const isSolid =
            !isInside(outline, at) ||
            loops.some((loop) => nearestTo(loop, at) < wall) ||
            cutouts.some((cutout) => isInside(cutout, at)) ||
            holes.some(
                ({ center, radius }) => distance(center, at) < radius + tab
            );
        solid[i] = isSolid ? 1 : 0;
    }
    const open = Array.from(solid.keys()).filter((i) => !solid[i]);
    const seen = new Int32Array(solid.length);
    let round = 0;
    return {
        under(from: Point, to: Point): number[] {
            // Never so narrow that a pocket gets through it
            const reach = Math.max(rib / 2, 0.75 * cell);
            return open.filter((i) => {
                const at = middleOf(i);
                return distance(at, nearestOn(at, [from, to])) < reach;
            });
        },
        fill(cells: readonly number[], by: 1 | -1) {
            for (const i of cells) solid[i] += by;
        },
        /** The middle of each pocket larger than this, the largest first: as far as can be from what's around it. */
        middles(least: number): Point[] {
            const left = new Set(open.filter((i) => !solid[i]));
            const found: { at: Point; size: number }[] = [];
            for (const start of left) {
                const pocket = [start];
                left.delete(start);
                for (const i of pocket) {
                    for (const j of [i - 1, i + 1, i - across, i + across])
                        if (left.delete(j)) pocket.push(j);
                }
                if (pocket.length * cell ** 2 < least) continue;
                let inner = new Set(pocket);
                for (;;) {
                    const next = [...inner].filter((i) =>
                        [i - 1, i + 1, i - across, i + across].every((j) =>
                            inner.has(j)
                        )
                    );
                    if (!next.length) break;
                    inner = new Set(next);
                }
                const last = [...inner];
                const at = middleOf(last[Math.floor(last.length / 2)]);
                found.push({ at, size: pocket.length });
            }
            return found.sort((a, b) => b.size - a.size).map(({ at }) => at);
        },
        pockets(): { area: number; around: number }[] {
            round++;
            const found: { area: number; around: number }[] = [];
            const next: number[] = [];
            for (const start of open) {
                if (solid[start] || seen[start] === round) continue;
                let [cells, sides] = [0, 0];
                next.push(start);
                seen[start] = round;
                while (next.length) {
                    const i = next.pop()!;
                    cells++;
                    for (const j of [i - 1, i + 1, i - across, i + across]) {
                        if (solid[j]) sides++;
                        else if (seen[j] !== round) {
                            seen[j] = round;
                            next.push(j);
                        }
                    }
                }
                found.push({
                    area: cells * cell ** 2,
                    // Steps along a slope are longer than it is
                    around: (sides * cell * Math.PI) / 4
                });
            }
            return found;
        }
    };
}

function gapOf([a, b]: Pair): number {
    return distance(a.at, b.at) - a.radius - b.radius;
}

function distance(a: Point, b: Point): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function along([a, b]: [Point, Point], t: number): Point {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function nearestOn([x, y]: Point, [a, b]: [Point, Point]): Point {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy);
    return along([a, b], Math.max(0, Math.min(1, t)));
}
