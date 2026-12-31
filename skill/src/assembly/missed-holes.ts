/** Parts put where their holes don't meet those they're meant to, or with nothing in those that do. */
import { dot, norm, scale, sub, unit, type Vec3 } from "./frames.ts";
import { touches } from "./floating.ts";
import { near, PARALLEL, type World } from "./world.ts";
import type { Round } from "./geometry.ts";

/** How far off a part is looked for, in millimeters: 2 in. */
const FARTHEST = 51;
/** Nearer than this, a screw still goes in, or another check says how it doesn't. */
const NEAREST = 1;
/** How near two holes' axes are to be in line, in millimeters. */
const IN_LINE = 0.1;
/** The biggest a hole for a screw is, in millimeters across its radius: 0.4 in. */
const MOST_RADIUS = 5.1;
/** How far apart parts on one screw can be, as a block is from a plate across a tube's wall, in millimeters. */
const REACH = 7;
/** Fewer than this line up with something by chance. */
const FEWEST = 3;

/** A part with more holes than this has a grid of them. */
const MOST = 24;
const HERE: Vec3 = [0, 0, 0];

/** Screws and rivets this size hold a part on, from #4 to 1/4 in, in millimeters across their holes' radius. */
const SCREWED: [number, number] = [1.4, 3.6];
/** How far off its hole's axis what's in it can be, and one hole from the next, in millimeters. */
const SAME_HOLE = 0.5;

/** What a part's screw holes line up with and it sits against, where nothing is in any of them. */
export function emptyHoles(
    world: World,
    worlds: readonly World[]
): World | undefined {
    const [least, most] = SCREWED;
    const isScrewed = ({ radius }: Round) => radius >= least && radius <= most;
    const own = acrossFrom(world).filter(isScrewed);
    if (own.length < 2 || own.length > MOST) return undefined;
    const around = grown(world);
    const beside = worlds.filter(
        (other) => other !== world && near(around, other)
    );
    const isFilled = beside.some(
        ({ part, shanks, holes }) =>
            part.model.fastener &&
            [...shanks, ...holes].some((each) =>
                own.some((hole) => isInLine(hole, each, HERE, SAME_HOLE))
            )
    );
    if (isFilled) return undefined;
    return beside.find((other) => {
        if (other.part.model.fastener) return false;
        const theirs = acrossFrom(other).filter(isScrewed);
        const met = own.filter((hole) =>
            theirs.some((each) => isInLine(hole, each, HERE, SAME_HOLE))
        );
        return met.length > 1 && touches(world, other);
    });
}

/** How far a part would have to move for its holes to meet another's, where most of them would and too few do now. */
export function missedHoles(
    world: World,
    worlds: readonly World[]
): { from: World; by: number } | undefined {
    const own = acrossFrom(world);
    if (own.length < FEWEST || own.length > MOST) return undefined;
    const wanted = Math.max(FEWEST, Math.ceil(own.length * 0.75));
    // Where enough of them meet, at least one of these does
    const some = own.slice(0, own.length - wanted + 1);
    const around = grown(world);
    let best: { from: World; by: number } | undefined;
    for (const from of worlds) {
        if (from === world || from.part.model.fastener || !near(around, from)) {
            continue;
        }
        const others = acrossFrom(from);
        if (others.length < FEWEST) continue;
        const metBy = (shift: Vec3) =>
            own.filter((hole) =>
                others.some((other) => isInLine(hole, other, shift))
            ).length;
        if (metBy(HERE) >= wanted) continue;
        const shifts: Vec3[] = [];
        for (const [hole, other] of pairsOf(some, others)) {
            const shift = between(hole, other);
            if (!shift) continue;
            const by = norm(shift);
            if (by > FARTHEST || by < NEAREST) continue;
            if (shifts.some((known) => norm(sub(known, shift)) < IN_LINE)) {
                continue;
            }
            if (metBy(shift) >= wanted) shifts.push(shift);
            if (shifts.length > 1) break;
        }
        // A tube's grid of holes fits in many places, so it doesn't say which
        if (shifts.length !== 1) continue;
        const by = norm(shifts[0]);
        if (!best || by < best.by) best = { from, by };
    }
    return best;
}

function grown({ box: [least, most] }: World): Pick<World, "box"> {
    return {
        box: [
            least.map((value) => value - REACH) as Vec3,
            most.map((value) => value + REACH) as Vec3
        ]
    };
}

function pairsOf<T>(some: readonly T[], others: readonly T[]): [T, T][] {
    return some.flatMap((one) => others.map((other): [T, T] => [one, other]));
}

const across = new WeakMap<World, Round[]>();

/** One hole for each axis, as a tube has two walls. */
function acrossFrom(world: World): Round[] {
    const known = across.get(world) ?? eachAxis(world);
    across.set(world, known);
    return known;
}

function eachAxis({ holes }: World): Round[] {
    const found: Round[] = [];
    for (const hole of holes) {
        if (hole.radius > MOST_RADIUS) continue;
        if (found.some((other) => isInLine(hole, other, HERE))) continue;
        found.push(hole);
    }
    return found;
}

/** From one hole's axis to another's beside it, square to both. */
function between(hole: Round, other: Round): Vec3 | undefined {
    const axis = unit(sub(hole.end, hole.start));
    const along = unit(sub(other.end, other.start));
    if (Math.abs(dot(axis, along)) < PARALLEL) return undefined;
    const to = sub(other.start, hole.start);
    return sub(to, scale(axis, dot(to, axis)));
}

function isInLine(
    hole: Round,
    other: Round,
    shift: Vec3,
    within = IN_LINE
): boolean {
    const off = between(hole, other);
    return off !== undefined && norm(sub(off, shift)) < within;
}
