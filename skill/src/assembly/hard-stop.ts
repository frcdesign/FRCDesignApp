/** Whether something solid stops what moves at each end of its range, and whether each stop stops something. */
import { type Frame, inverse, norm, sub, within } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { type Mover, sizeOfAmount } from "./motion.ts";
import { gearOf, isWheel } from "./names.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, labelOf } from "./report.ts";
import { teethOf } from "./runs.ts";
import { isShaft } from "./shaft-slide.ts";
import type { StageSlide } from "./slide-overlap.ts";
import {
    isBearing,
    isSame,
    length,
    near,
    type World,
    worldOf
} from "./world.ts";

/** How far past its range something can go before it's stopped, a few steps of the way: up to 1 in, or 10 degrees. */
const PAST = { slide: [2, 8, 16, 25.4], turn: [1, 3, 6, 10] };
/** What goes less far is only adjusted, as a tensioner is: 2 in, or 15 degrees. */
const LEAST_TRAVEL = { slide: 50, turn: 15 };

/** A name that says it's a hard stop, and not what holds one. */
const STOP_NAME = /\bhard ?stops?( (plate|block|bumper))?( \d+| <\d+>)*$/i;

export function checkHardStops(
    assembly: Assembly,
    start: readonly World[],
    stages: readonly StageSlide[],
    findings: Finding[]
): void {
    const { motion, file } = assembly;
    const isRobot = file.kind === "robot";
    const staged = new Set(
        stages.map(({ joint }) => motion.joints[joint].mover)
    );
    // Without a range of its own, poses say where it goes, and not where it ends
    const isStated = new Set(
        [...assembly.parts.map(({ entry }) => entry), ...assembly.assemblies]
            .filter(({ entry }) => "moves" in entry && entry.moves?.range)
            .map(({ id }) => id)
    );
    const solved = new Set(motion.linkages.flatMap(({ solves }) => solves));
    const solid = start.map((world, i) => isSolid(world, assembly, i));
    motion.movers.forEach((mover, index) => {
        const { id, type, range, follows } = mover;
        // One mechanism's stop is often on another, but a stage has what it slides along with it
        if (!isRobot && !staged.has(index)) return;
        if (!range || !isStated.has(id)) return;
        if (follows || solved.has(index)) return;
        const size = type === "slide" ? sizeOfAmount(mover) : 1;
        const travel = (range[1] - range[0]) * size;
        if (travel < LEAST_TRAVEL[type]) return;
        // Past a full turn, a stop would be in the way
        if (type === "turn" && travel >= 360) return;
        const open = range.filter((end, side) => {
            const at = assembly.movedTo({ [id]: end });
            if (!at) return false;
            const way = side ? 1 : -1;
            return isOpen(
                start,
                solid,
                at,
                PAST[type].map((past) =>
                    assembly.movedTo({ [id]: end + (way * past) / size })
                )
            );
        });
        if (!open.length) return;
        const name = labelOf(id);
        const at = (end: number) =>
            type === "turn" ? `${end}°` : length(end * size, file.units);
        findings.push({
            check: "hard-stop",
            severity: "consideration",
            parts: [id],
            message:
                open.length > 1
                    ? `Nothing solid stops ${name} at either end of its travel.`
                    : `Nothing solid stops ${name} at ${at(open[0])}.`,
            fix: "Consider a hard stop on the robot's structure at each end, such as a block or a screw it meets. When its code or sensor is wrong, that's all that keeps it from breaking something.",
            inFile: "Where it meets its stop, a little past its range is what it would hit"
        });
    });
    const inUse = motion.movers.filter(
        ({ range }, index) =>
            range && !solved.has(index) && (isRobot || staged.has(index))
    );
    if (!inUse.length) return;
    const ends = inUse.flatMap((mover) => endsOf(assembly, mover));
    start.forEach(({ part }, i) => {
        if (!isStop(part) || !("at" in assembly.places[i])) return;
        if (ends.some((end) => meets(start, solid, i, end))) return;
        findings.push({
            check: "hard-stop",
            severity: "consideration",
            parts: [part.id],
            message: `${labelOf(part.id)} never stops anything.`,
            fix: "Consider giving it something to meet, such as a block or plate on what it's there to stop. Nothing comes within an inch of it at either end of its travel, or 10 degrees for an arm, so something else takes the hit.",
            inFile: "Its place, the place of what it should meet, or the moves.range of what moves"
        });
    });
}

/** Where everything is at one end of a range, a little past it, and at its other end. */
interface End {
    at: Frame[];
    past: Frame[][];
    /** What each part does just past it. */
    steps: (Frame | undefined)[];
    other: Frame[];
}

function endsOf(assembly: Assembly, mover: Mover): End[] {
    const { id, type, range } = mover;
    const size = type === "slide" ? sizeOfAmount(mover) : 1;
    const [from, to] = range!.map((end) => assembly.movedTo({ [id]: end }));
    if (!from || !to) return [];
    return range!.map((end, side) => {
        const at = side ? to : from;
        const past = PAST[type].flatMap((past) => {
            const frames = assembly.movedTo({
                [id]: end + ((side ? 1 : -1) * past) / size
            });
            return frames ? [frames] : [];
        });
        return {
            at,
            other: side ? from : to,
            past,
            steps: past.length ? stepsOf(at, past[0]) : []
        };
    });
}

/** Whether a stop runs into something at this end, and isn't in it at the other. */
function meets(
    start: readonly World[],
    solid: readonly boolean[],
    stop: number,
    { at, past, steps, other }: End
): boolean {
    const { part } = start[stop];
    return start.some((each, i) => {
        if (!solid[i] || !couldStop(steps[i], steps[stop])) return false;
        const isIn = (frames: readonly Frame[]) => {
            const [a, b] = [
                worldOf(part, frames[stop]),
                worldOf(each.part, frames[i])
            ];
            return near(a, b) && overlaps(a.placed, b.placed);
        };
        return [at, ...past].some(isIn) && !isIn(other);
    });
}

/** What's sold or named as a hard stop, but for the screws that hold it. */
function isStop({ id, model }: Part): boolean {
    if (model.fastener) return false;
    return (
        (model.part === "elevatorBlocks/elevatorBlock" &&
            model.choices?.hardstop === "WCP") ||
        model.partNumber === "WCP-2169" ||
        STOP_NAME.test(labelOf(id))
    );
}

/** Whether nothing that moves another way, or not at all, is met on the way past a range. */
function isOpen(
    start: readonly World[],
    solid: readonly boolean[],
    end: readonly Frame[],
    past: readonly (Frame[] | undefined)[]
): boolean {
    const [next] = past;
    // Where a linkage can't go, it's stopped by itself
    if (!next || past.includes(undefined)) return false;
    const steps = stepsOf(end, next);
    const solids = start.flatMap(({ part }, i) =>
        solid[i]
            ? [{ part, i, step: steps[i], atEnd: worldOf(part, end[i]) }]
            : []
    );
    if (!solids.some(({ step }) => step)) return false;
    // What goes into each other there already is how they're put together
    const isJoined = new Map<string, boolean>();
    return !past.some((frames) => {
        const now = solids.map((each) => ({
            ...each,
            world: each.step ? worldOf(each.part, frames![each.i]) : each.atEnd
        }));
        return now.some((a, n) => {
            if (!a.step) return false;
            return now.some((b, m) => {
                // Two that both move come up twice
                if (b.step && m <= n) return false;
                if (!near(a.world, b.world)) return false;
                if (!couldStop(a.step, b.step)) return false;
                const key = `${a.i} ${b.i}`;
                if (isJoined.get(key)) return false;
                if (!overlaps(a.world.placed, b.world.placed)) return false;
                const isIn =
                    isJoined.get(key) ??
                    (near(a.atEnd, b.atEnd) &&
                        overlaps(a.atEnd.placed, b.atEnd.placed));
                isJoined.set(key, isIn);
                return !isIn;
            });
        });
    });
}

/** What each part does between two places, and nothing for what stays. */
function stepsOf(
    from: readonly Frame[],
    to: readonly Frame[]
): (Frame | undefined)[] {
    return from.map((frame, i) =>
        isSame(frame, to[i]) ? undefined : within(to[i], inverse(frame))
    );
}

/**
 * Whether one could stop the other: one stays, or both slide and one goes further, as an elevator's carriage does. What
 * turns against what it's on is a joint, whose parts go into each other.
 */
function couldStop(a: Frame | undefined, b: Frame | undefined): boolean {
    if (!a || !b) return a !== b;
    const isTurned = norm(sub(a.x, b.x)) > 1e-6 || norm(sub(a.z, b.z)) > 1e-6;
    return !isTurned && norm(sub(a.origin, b.origin)) > 1e-3;
}

/** What can stop something: nothing that bends, turns with it or only meshes with it. */
export function isSolid(
    world: World,
    { places }: Assembly,
    i: number
): boolean {
    const { part } = world;
    return (
        "at" in places[i] &&
        !isShaft(world) &&
        !isBearing(part) &&
        !isWheel(part) &&
        !gearOf(part) &&
        teethOf({ part }) === undefined
    );
}
