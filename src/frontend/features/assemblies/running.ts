import {
    type Mover,
    sizeOfAmount
} from "../../../../skill/src/assembly/motion.ts";
import type {
    AssemblyScene,
    ScenePart,
    SceneTrain
} from "../../../../skill/src/assembly/scene.ts";
import type { Moved, Playing } from "./assembly-stage";

/** How fast the fastest part of a train turns, in turns a second: slow enough to follow. */
const TURNS_A_SECOND = 1.5;
/** The least and most time from one stop to the next, in seconds. */
const LEAST_SECONDS = 2.5;
const MOST_SECONDS = 9;
const WHOLE = 2 * Math.PI;
/** How many turns of a motor something with no limits is moved by. */
const UNLIMITED_TURNS = 12;

export const RUNNING_SPEED = TURNS_A_SECOND * WHOLE;

/** What a train moves, each adding to how far it turns. */
export const moversOf = ({ mover, also = [] }: SceneTrain) =>
    mover ? [mover, ...also] : [];

/** Whether there's anything to see once an assembly's motors run. */
export function canRun(scene: AssemblyScene): boolean {
    // One published before its gears could turn has none
    if (!scene.trains) return false;
    return scene.trains.length > 0 || stopsOf(scene).length > 1;
}

/** What its motors move it through, over and over: its poses, or as far as it goes. Nothing where they only turn. */
export function playRunning(scene: AssemblyScene): Playing | undefined {
    const { trains, motion } = scene;
    const stops = stopsOf(scene);
    if (!trains || !motion || stops.length < 2) return undefined;
    const seconds = stops.slice(1).map((stop, i) =>
        Math.max(
            0,
            ...trains.map((train) => {
                const turned = moversOf(train).reduce(
                    (sum, { index, turns }) => {
                        const { id } = motion.movers[index];
                        const by = (stop[id] ?? 0) - (stops[i][id] ?? 0);
                        return sum + by * turns;
                    },
                    0
                );
                return Math.abs(turned) / RUNNING_SPEED;
            })
        )
    );
    const most = Math.max(LEAST_SECONDS, ...seconds);
    return {
        stops,
        seconds: Math.min(most, MOST_SECONDS) * (stops.length - 1)
    };
}

/** What moves with a part of its own name, such as an idler that slides, and stops somewhere each way. */
export function travelOf(
    { motion }: AssemblyScene,
    part: string
): (Mover & { range: [number, number] }) | undefined {
    const mover = motion?.movers.find(({ id }) => id === part);
    return mover?.range && !mover.follows
        ? { ...mover, range: mover.range }
        : undefined;
}

/** Moves only that, from one end of how far it goes to the other. */
export function playTravel(
    scene: AssemblyScene,
    part: string,
    amounts: Moved
): Playing | undefined {
    const travel = travelOf(scene, part);
    return (
        travel && {
            stops: travel.range.map((amount) => ({
                ...amounts,
                [part]: amount
            })),
            seconds: LEAST_SECONDS
        }
    );
}

/** How a part is geared from the motor that drives it, such as 50:1 where that turns 50 times for each of its. */
export function gearingOf(
    scene: AssemblyScene,
    part: ScenePart
): string | undefined {
    const slower = slowerBy(scene, part);
    if (!slower) return undefined;
    const rounded = (ratio: number) => Number(ratio.toFixed(2));
    return slower >= 1 ? `${rounded(slower)}:1` : `1:${rounded(1 / slower)}`;
}

/** How many times its motor turns for each of its turns. */
function slowerBy(
    { trains = [], motion }: AssemblyScene,
    { id, spin }: ScenePart
): number | undefined {
    const index = motion?.movers.findIndex((mover) => mover.id === id) ?? -1;
    const mover = motion?.movers[index];
    if (mover) {
        const train = trains.find((each) => each.mover?.index === index);
        if (mover.type !== "turn" || !train?.mover || !train.motorTurns) {
            return undefined;
        }
        const turns = train.mover.turns / sizeOfAmount(mover);
        return Math.abs(turns) * train.motorTurns;
    }
    if (!spin?.turns) return undefined;
    const { motor, motorTurns } = trains[spin.train];
    return motorTurns && motor !== id
        ? motorTurns / Math.abs(spin.turns)
        : undefined;
}

function stopsOf({ trains = [], motion, parts }: AssemblyScene): Moved[] {
    if (!motion) return [];
    const { movers, linkages, poses } = motion;
    const posed = Object.values(poses);
    const isPosed = posed.some((pose) =>
        Object.entries(pose).some(
            ([id, amount]) => amount !== (posed[0][id] ?? 0)
        )
    );
    if (isPosed) return posed;
    const solved = new Set(linkages.flatMap(({ solves }) => solves));
    // Nobody slides one while it runs
    const idlers = new Set(parts.map(({ run }) => run?.loop?.slides?.mover));
    const ends = movers.flatMap(({ id, range, follows }, i) => {
        if (follows || solved.has(i) || idlers.has(i)) return [];
        if (range) return [{ id, from: range[0], to: range[1] }];
        const { turns } =
            trains.flatMap(moversOf).find(({ index }) => index === i) ?? {};
        if (!turns) return [];
        return [{ id, from: 0, to: (UNLIMITED_TURNS * WHOLE) / turns }];
    });
    if (!ends.length) return [];
    return [
        Object.fromEntries(ends.map(({ id, from }) => [id, from])),
        Object.fromEntries(ends.map(({ id, to }) => [id, to]))
    ];
}
