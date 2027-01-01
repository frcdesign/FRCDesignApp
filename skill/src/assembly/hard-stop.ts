/** Whether something solid stops what moves at each end of its range. */
import type { Frame } from "./frames.ts";
import type { Assembly } from "./load.ts";
import { sizeOfAmount } from "./motion.ts";
import { gearOf, isWheel } from "./names.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, labelOf } from "./report.ts";
import { teethOf } from "./runs.ts";
import { isShaft } from "./shaft-slide.ts";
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

export function checkHardStops(
    assembly: Assembly,
    start: readonly World[],
    findings: Finding[]
): void {
    const { motion, file } = assembly;
    // One mechanism's stop is often on another
    if (file.kind !== "robot") return;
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
