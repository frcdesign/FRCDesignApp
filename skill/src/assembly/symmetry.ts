import { categoryOf } from "./category.ts";
import type { PartEntry, Units } from "./file.ts";
import type { Point } from "./footprint.ts";
import type { Assembly, Part } from "./load.ts";
import { screwsOf } from "./mounts.ts";
import { edgeOf, holesOf, nearestTo, type PlateHole } from "./outline.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import { MM_IN } from "./shapes.ts";
import { length, type World } from "./world.ts";

type Plate = Extract<PartEntry, { shape: "plate" }>;

/** Off by less than this, in millimeters, is the same place. */
const SAME = 0.3;
/** Off by more than this, in millimeters, is meant to be somewhere else: 1/4 in. */
const NEARLY = 6.35;
/** How many things have to match before the rest look like mistakes, and what share of them all. */
const LEAST_ALIKE = 4;
const MOST_ALIKE = 0.6;
/** How many left and right pairs it takes to say where the middle is. */
const LEAST_PAIRS = 3;

interface Alike {
    /** Holes of the first that nearly have a match, and how far off that is, in millimeters. */
    off: { hole: PlateHole; by: number }[];
    /** How many of its holes don't land on one. */
    missed: number;
    /** Where a point of the first would be on the second. */
    onto: (point: Point) => Point;
    isWhole: boolean;
}

/** Plates that are nearly the same on both sides, and left and right parts that nearly mirror each other. */
export function checkSymmetry(
    { parts }: Assembly,
    worlds: readonly World[],
    units: Units,
    findings: Finding[]
): void {
    const seen = new Set<string>();
    for (const part of parts) {
        const plate = plateOf(part);
        if (!plate || seen.has(part.entry.id)) continue;
        seen.add(part.entry.id);
        checkSides(part, plate, units, findings);
    }
    checkPairs(parts, worlds, units, findings);
}

function plateOf(part: Part): Plate | undefined {
    const { entry } = part.entry;
    return "shape" in entry && entry.shape === "plate" ? entry : undefined;
}

/** Its holes, but for motors' screws, which go wherever the motor does. */
function placedHoles(plate: Plate): PlateHole[] {
    const screws = Object.keys(plate.motors ?? {}).map(screwsOf);
    return holesOf(plate).filter(
        ({ name }) => !screws.includes(name.split("#")[0])
    );
}

/** A plate whose holes match from side to side but for one that's a little off, or for its edge. */
function checkSides(
    part: Part,
    plate: Plate,
    units: Units,
    findings: Finding[]
): void {
    const mm = MM_IN[part.entry.units];
    const holes = placedHoles(plate);
    const { id } = part.entry;
    const ways = ([0, 1] as const).flatMap((axis) => {
        const alike = matched(holes, holes, axis, -1, mm);
        return alike
            ? [{ ...alike, inFile: `mirrored in ${axis ? "Y" : "X"}` }]
            : [];
    });
    const whole = ways.filter(({ isWhole }) => isWhole);
    const nearly = ways.find(({ off }) => off.length);
    if (!whole.length && nearly) {
        const names = nearly.off.map(({ hole }) => hole.name);
        const by = Math.max(...nearly.off.map((each) => each.by));
        findings.push({
            check: "uneven-sides",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} is nearly the same on both sides, but some of its holes are ${length(by, units)} off.`,
            fix: "Consider making it the same on both sides. Then it can't go in the wrong way around.",
            inFile: `These don't land on a hole ${nearly.inFile}: ${names.join(", ")}`
        });
    }
    // One drawn by its corners may have a reason, such as a notch for what's beside it
    if (!whole.length || Array.isArray(plate.outline)) return;
    const { outline } = edgeOf(plate);
    const isLopsided = whole.every(({ onto }) =>
        outline.some((point) => nearestTo(outline, onto(point)) * mm > 1)
    );
    if (!isLopsided) return;
    findings.push({
        check: "uneven-sides",
        severity: "consideration",
        parts: [id],
        message: `${labelOf(id)} has the same holes on both sides, but not the same edge.`,
        fix: "Consider joining its holes the same way on both sides.",
        inFile: `Its links aren't the same ${whole[0].inFile}`
    });
}

/**
 * How one plate's holes land on another's, mirrored along an axis or only moved along it, if most of them do. The
 * middle, or how far to move, is whatever the most holes agree on.
 */
function matched(
    from: readonly PlateHole[],
    to: readonly PlateHole[],
    axis: 0 | 1,
    way: 1 | -1,
    mm: number
): Alike | undefined {
    const other = axis ? 0 : 1;
    const isAlike = (a: PlateHole, b: PlateHole) =>
        Math.abs(a.radius - b.radius) * mm < SAME / 2;
    const sums = from.flatMap((a) =>
        to
            .filter(
                (b) =>
                    isAlike(a, b) &&
                    Math.abs(a.at[other] - b.at[other]) * mm < SAME
            )
            .map((b) => b.at[axis] - way * a.at[axis])
    );
    const agreeing = (sum: number) =>
        sums.filter((each) => Math.abs(each - sum) * mm < SAME).length;
    const [best] = sums
        .map((sum) => ({ sum, count: agreeing(sum) }))
        .sort((a, b) => b.count - a.count);
    if (!best || best.count < LEAST_ALIKE) return undefined;
    const onto = (point: Point): Point => {
        const at: Point = [point[0], point[1]];
        at[axis] = best.sum + way * at[axis];
        return at;
    };
    const offFrom = (hole: PlateHole, { at }: PlateHole) => {
        const [x, y] = onto(hole.at);
        return Math.hypot(at[0] - x, at[1] - y) * mm;
    };
    const lands = (hole: PlateHole, on: PlateHole) =>
        isAlike(hole, on) && offFrom(hole, on) < SAME;
    // One that something else lands on isn't what a stray was meant for
    const left = to.filter((each) => !from.some((hole) => lands(hole, each)));
    const misses = from
        .filter((hole) => !to.some((each) => lands(hole, each)))
        .map((hole) => ({
            hole,
            by: Math.min(
                ...left
                    .filter((each) => isAlike(hole, each))
                    .map((each) => offFrom(hole, each))
            )
        }));
    if (from.length - misses.length < from.length * MOST_ALIKE) {
        return undefined;
    }
    return {
        off: misses.filter(({ by }) => by < NEARLY),
        missed: misses.length,
        onto,
        isWhole: !misses.length && from.length === to.length
    };
}

interface Pair {
    left: World;
    right: World;
}

function checkPairs(
    parts: readonly Part[],
    worlds: readonly World[],
    units: Units,
    findings: Finding[]
): void {
    const byId = new Map(worlds.map((world) => [world.part.id, world]));
    const pairs = parts.flatMap(({ id }): Pair[] => {
        const other = otherSideOf(id);
        const right = other === undefined ? undefined : byId.get(other);
        return right ? [{ left: byId.get(id)!, right }] : [];
    });
    const seen = new Set<string>();
    for (const { left, right } of pairs) {
        const { entry } = left.part;
        if (seen.has(entry.id)) continue;
        seen.add(entry.id);
        checkPlatePair(left.part, right.part, units, findings);
    }
    const folders = Map.groupBy(pairs, ({ left }) => left.part.entry.folder);
    for (const some of folders.values()) checkPlaces(some, units, findings);
}

/** What the right one of a left part is called. */
function otherSideOf(id: string): string | undefined {
    const at = id.lastIndexOf("/") + 1;
    const own = id.slice(at);
    return /\bLeft\b/.test(own)
        ? id.slice(0, at) + own.replace(/\bLeft\b/, "Right")
        : undefined;
}

/** Two plates, one on each side, that nearly match. */
function checkPlatePair(
    left: Part,
    right: Part,
    units: Units,
    findings: Finding[]
): void {
    const [one, other] = [plateOf(left), plateOf(right)];
    if (!one || !other || categoryOf(left) !== categoryOf(right)) return;
    const mm = MM_IN[left.entry.units];
    if (left.entry.units !== right.entry.units) return;
    const ids = [left.entry.id, right.entry.id];
    const [from, to] = [placedHoles(one), placedHoles(other)];
    const ways = ([0, 1] as const).flatMap((axis) =>
        ([1, -1] as const).flatMap(
            (way) => matched(from, to, axis, way, mm) ?? []
        )
    );
    if (!ways.length) return;
    // However one lands on the other best is how they were meant to
    const [best] = ways.sort(
        (a, b) => a.missed - b.missed || b.off.length - a.off.length
    );
    if (ways.some(({ isWhole }) => isWhole)) {
        const by = Math.abs(one.thickness - other.thickness) * mm;
        if (by < 0.1) return;
        findings.push({
            check: "uneven-pair",
            severity: "consideration",
            parts: ids,
            message: `${listed(ids)} have the same holes, but aren't as thick as each other.`,
            fix: "Consider one thickness for both, so they're cut from one sheet and either can be a spare."
        });
        return;
    }
    if (!best.off.length) return;
    const by = Math.max(...best.off.map((each) => each.by));
    const names = best.off.map(({ hole }) => hole.name);
    findings.push({
        check: "uneven-pair",
        severity: "consideration",
        parts: ids,
        message: `${listed(ids)} nearly match, but some of their holes are ${length(by, units)} off.`,
        fix: "Consider the same holes in both. What goes across between them stays straight, and one spare fits either side.",
        inFile: `Those of ${ids[0]} that don't land on one: ${names.join(", ")}`
    });
}

/** Left and right parts that aren't quite as far from the middle as each other, going by where most pairs have it. */
function checkPlaces(
    pairs: readonly Pair[],
    units: Units,
    findings: Finding[]
): void {
    const middles = pairs.flatMap(({ left, right }) => {
        const [a, b] = [left, right].map(({ box: [least, most] }) => ({
            middle: least.map((value, i) => (value + most[i]) / 2),
            size: least.map((value, i) => most[i] - value)
        }));
        // Only parts of one size have middles that can be compared
        if (a.size.some((size, i) => Math.abs(size - b.size[i]) > SAME)) {
            return [];
        }
        const away = a.middle.map((value, i) => Math.abs(value - b.middle[i]));
        const axis = away.indexOf(Math.max(...away));
        const middle = (a.middle[axis] + b.middle[axis]) / 2;
        const across = Math.max(...away.filter((_, i) => i !== axis));
        return across < NEARLY ? [{ left, right, axis, middle, across }] : [];
    });
    for (const some of Map.groupBy(middles, ({ axis }) => axis).values()) {
        const agreeing = (at: number) =>
            some.filter(({ middle }) => Math.abs(middle - at) < SAME).length;
        const [{ middle }] = some.toSorted(
            (a, b) => agreeing(b.middle) - agreeing(a.middle)
        );
        const count = agreeing(middle);
        if (count < LEAST_PAIRS || count < some.length * MOST_ALIKE) continue;
        for (const each of some) {
            const by = Math.max(
                Math.abs(each.middle - middle) * 2,
                each.across
            );
            if (by < SAME * 2 || by > NEARLY) continue;
            const ids = [each.left.part.id, each.right.part.id];
            findings.push({
                check: "uneven-pair",
                severity: "consideration",
                parts: ids,
                message: `${listed(ids)} are ${length(by, units)} from mirroring each other.`,
                fix: "Consider putting both the same distance from the middle, as the other parts here are.",
                atMm: each.left.at.origin
            });
        }
    }
}
