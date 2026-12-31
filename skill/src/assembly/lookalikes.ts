import { actsOf } from "./acts.ts";
import { categoryOf } from "./category.ts";
import type { Units } from "./file.ts";
import { norm, scale, sub, type Vec3 } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { bumperFolders } from "./names.ts";
import { type Finding, listed } from "./report.ts";
import { length } from "./world.ts";

/** Off by less than this, in millimeters, two parts are as good as the same. */
const SAME = 0.3;
/** Off by more than this, in millimeters, anyone sees which is which: 1/4 in. */
const NEARLY = 6.35;
/** The most of a part's own size that's still hard to see. */
const HARD_TO_SEE = 0.1;
/** How much of a part's length, width or thickness it can differ by and still be hard to see. */
const HARD_TO_TELL = 0.2;
/** Across a hole, a difference bigger than this, in millimeters, is plain to see. */
const HOLE_SIZE = 2;

/** A hole from the middle of its part. */
interface Hole {
    at: Vec3;
    axis: Vec3;
    /** Its radius, and half its depth. */
    sizes: [number, number];
}

/** What a part looks like, from the middle of its own box. */
interface Look {
    part: Part;
    size: Vec3;
    holes: Hole[];
}

/** Which axis goes where, and which way along it. */
interface Turn {
    from: Vec3;
    way: Vec3;
}

/** Every way around a box goes back in its own place, the first without turning it. */
const TURNS: Turn[] = [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
    [0, 2, 1],
    [2, 1, 0],
    [1, 0, 2]
].flatMap((from, i) =>
    [1, -1].flatMap((x) =>
        [1, -1].map(
            (y): Turn => ({
                from: from as Vec3,
                // Two swapped axes mirror it, so the last turns that back
                way: [x, y, x * y * (i < 3 ? 1 : -1)]
            })
        )
    )
);

/** Parts the team makes that are easy to mix up, and those that nearly fit the wrong way around. */
export function checkLookalikes(
    assembly: Assembly,
    units: Units,
    findings: Finding[]
): void {
    const looks = looksOf(assembly);
    checkMixUps(looks, units, findings);
    // Copies under other names are one part, as with a left and a right
    for (const some of kindsOf(looks)) checkWrongWay(some, units, findings);
}

/** One of each thing the team makes. */
function looksOf(assembly: Assembly): Look[] {
    const bumpers = bumperFolders(assembly);
    const seen = new Set<string>();
    return assembly.parts.flatMap((part) => {
        const { entry, model } = part;
        if (seen.has(entry.id)) return [];
        seen.add(entry.id);
        const isMade = [
            "stock",
            "plate",
            "pocketed",
            "print",
            "billet",
            "lathe",
            "other"
        ];
        if (!isMade.includes(categoryOf(part))) return [];
        if (
            model.isStandIn ||
            // Teeth aren't compared, so it can't tell these apart
            ("shape" in entry.entry &&
                ["gear", "pulley"].includes(entry.entry.shape)) ||
            !["shaft", undefined].includes(actsOf(entry)?.as) ||
            bumpers.some((each) => entry.id.startsWith(each))
        ) {
            return [];
        }
        const [low, high] = model.geometry.bounds;
        const middle = scale(
            low.map((value, i) => value + high[i]) as Vec3,
            0.5
        );
        const holes = model.geometry.holes.map(
            ({ radius, start, end }): Hole => {
                const along = sub(end, start);
                const long = norm(along);
                return {
                    at: sub(
                        start.map((value, i) => (value + end[i]) / 2) as Vec3,
                        middle
                    ),
                    axis: scale(along, 1 / (long || 1)),
                    sizes: [radius, long / 2]
                };
            }
        );
        return [{ part, size: sub(high, low), holes }];
    });
}

/**
 * How far off one part is from another turned this way, at the worst of its holes and its size, in millimeters. Nothing
 * where it's plainly another part.
 */
function offBy(
    one: Look,
    other: Look,
    turn: Turn,
    most: number
): number | undefined {
    if (one.holes.length !== other.holes.length) return undefined;
    let worst = 0;
    for (const [i, size] of one.size.entries()) {
        const by = Math.abs(size - other.size[turn.from[i]]);
        if (by > size * HARD_TO_TELL) return undefined;
        worst = Math.max(worst, by);
    }
    if (worst > most) return undefined;
    const left = [...other.holes];
    for (const hole of one.holes) {
        let nearest = -1;
        let least = Infinity;
        left.forEach((each, i) => {
            const wider = 2 * Math.abs(each.sizes[0] - hole.sizes[0]);
            if (wider > HOLE_SIZE) return;
            const { from, way } = turn;
            const lean = Math.abs(
                each.axis[from[0]] * way[0] * hole.axis[0] +
                    each.axis[from[1]] * way[1] * hole.axis[1] +
                    each.axis[from[2]] * way[2] * hole.axis[2]
            );
            if (lean < 0.99) return;
            const by = Math.max(
                Math.hypot(
                    each.at[from[0]] * way[0] - hole.at[0],
                    each.at[from[1]] * way[1] - hole.at[1],
                    each.at[from[2]] * way[2] - hole.at[2]
                ),
                wider,
                Math.abs(each.sizes[1] - hole.sizes[1])
            );
            if (by < least) [nearest, least] = [i, by];
        });
        if (least > most) return undefined;
        left.splice(nearest, 1);
        worst = Math.max(worst, least);
    }
    return worst;
}

/** The most two parts of this size can differ and still be mixed up. */
function mostFor({ size }: Look): number {
    return Math.min(NEARLY, Math.max(...size) * HARD_TO_SEE);
}

/** The least any way of turning one makes them differ. */
function leastOff(one: Look, other: Look): number | undefined {
    const most = mostFor(one);
    let least: number | undefined;
    for (const turn of TURNS) {
        const by = offBy(one, other, turn, least ?? most);
        if (by !== undefined) least = by;
        if (least !== undefined && least < SAME) break;
    }
    return least;
}

/** Parts that are the same but for their names, together. */
function kindsOf(looks: readonly Look[]): Look[][] {
    const kinds: Look[][] = [];
    for (const look of looks) {
        const same = kinds.find(([first]) => {
            const by =
                pileOf(first) === pileOf(look)
                    ? leastOff(first, look)
                    : undefined;
            return by !== undefined && by < SAME;
        });
        if (same) same.push(look);
        else kinds.push([look]);
    }
    return kinds;
}

/** What someone could pick it out of: each assembly is put together from its own, and a print isn't mixed up with metal. */
function pileOf({ part, holes }: Look): string {
    const { entry, model } = part;
    return [entry.folder, categoryOf(part), model.material, holes.length].join(
        "|"
    );
}

/** Whether both are given colors that tell them apart. */
function isTold(one: Look, other: Look): boolean {
    const [a, b] = [one, other].map(({ part: { entry } }) =>
        "color" in entry.entry ? entry.entry.color : undefined
    );
    return a !== b;
}

function checkMixUps(
    looks: readonly Look[],
    units: Units,
    findings: Finding[]
): void {
    for (const some of Map.groupBy(looks, pileOf).values()) {
        const kinds = kindsOf(some);
        const told = new Set<Look[]>();
        for (const kind of kinds) {
            if (told.has(kind)) continue;
            const group = kinds.flatMap((each) => {
                if (each === kind || told.has(each)) return [];
                if (isTold(kind[0], each[0])) return [];
                const by = leastOff(kind[0], each[0]);
                return by === undefined ? [] : [{ each, by }];
            });
            if (!group.length) continue;
            told.add(kind);
            group.forEach(({ each }) => told.add(each));
            const ids = [kind, ...group.map(({ each }) => each)].map(
                ([{ part }]) => part.entry.id
            );
            const least = Math.min(...group.map(({ by }) => by));
            findings.push({
                check: "lookalike",
                severity: "consideration",
                parts: ids,
                message: `${listed(ids)} are easy to mix up: they're only ${length(least, units)} different.`,
                fix: "Consider making them the same. If they can't be, mark each one, or print each in its own color."
            });
        }
    }
}

function checkWrongWay(
    same: readonly Look[],
    units: Units,
    findings: Finding[]
): void {
    const [look] = same;
    const ids = same.map(({ part }) => part.entry.id);
    // It's been said about its sides
    const isSaid = findings.some(
        ({ check, parts }) =>
            check === "uneven-sides" && ids.some((id) => parts.includes(id))
    );
    if (isSaid || look.holes.length < 2) return;
    const most = mostFor(look);
    const off = TURNS.slice(1)
        // Its outside has to look right too
        .filter(({ from }) =>
            from.every(
                (axis, i) => Math.abs(look.size[i] - look.size[axis]) < 0.01
            )
        )
        .flatMap((turn) => offBy(look, look, turn, most) ?? [])
        .filter((by) => by >= SAME);
    if (!off.length) return;
    findings.push({
        check: "wrong-way",
        severity: "consideration",
        parts: ids,
        message: `${listed(ids)} ${ids.length > 1 ? "look" : "looks"} right the wrong way around, but some holes are then ${length(Math.min(...off), units)} different.`,
        fix: "Consider making it the same both ways around. If it can't be, make it plainly different, or mark which way it goes."
    });
}
