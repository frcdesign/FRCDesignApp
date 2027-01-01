/** Whether something solid stops what moves at each end of its range, and whether each stop stops something. */
import type { Frame } from "./frames.ts";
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
    other: Frame[];
}

function endsOf(assembly: Assembly, mover: Mover): End[] {
    const { id, type, range } = mover;
    const size = type === "slide" ? sizeOfAmount(mover) : 1;
    const [from, to] = range!.map((end) => assembly.movedTo({ [id]: end }));
    if (!from || !to) return [];
    return range!.map((end, side) => ({
        at: side ? to : from,
        other: side ? from : to,
        past: PAST[type].flatMap((past) => {
            const frames = assembly.movedTo({
                [id]: end + ((side ? 1 : -1) * past) / size
            });
            return frames ? [frames] : [];
        })
    }));
}

/** Whether a stop runs into something at this end, and isn't in it at the other. */
function meets(
    start: readonly World[],
    solid: readonly boolean[],
    stop: number,
    { at, past, other }: End
): boolean {
    const { part } = start[stop];
    const [next] = past;
    if (!next) return false;
    const isMoving = !isSame(at[stop], next[stop]);
    return start.some((each, i) => {
        if (i === stop || !solid[i]) return false;
        if (isSame(at[i], next[i]) !== isMoving) return false;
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

/** Whether what moves meets nothing that doesn't, on the way past its range. */
function isOpen(
    start: readonly World[],
    solid: readonly boolean[],
    end: readonly Frame[],
    past: readonly (Frame[] | undefined)[]
): boolean {
    const [next] = past;
    // Where a linkage can't go, it's stopped by itself
    if (!next || past.includes(undefined)) return false;
    const moves = start.map((_, i) => !isSame(end[i], next[i]));
    const still = start.flatMap(({ part }, i) =>
        solid[i] && !moves[i] ? [worldOf(part, end[i])] : []
    );
    const moving = start.flatMap(({ part }, i) =>
        solid[i] && moves[i] ? [{ part, i, atEnd: worldOf(part, end[i]) }] : []
    );
    if (!moving.length) return false;
    // What goes into each other there already is how they're put together
    const isJoined = new Map<string, boolean>();
    return !past.some((frames) =>
        moving.some(({ part, i, atEnd }) => {
            const now = worldOf(part, frames![i]);
            return still.some((other, n) => {
                if (!near(now, other)) return false;
                const key = `${i} ${n}`;
                if (isJoined.get(key)) return false;
                if (!overlaps(now.placed, other.placed)) return false;
                const isIn =
                    isJoined.get(key) ??
                    (near(atEnd, other) &&
                        overlaps(atEnd.placed, other.placed));
                isJoined.set(key, isIn);
                return !isIn;
            });
        })
    );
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
