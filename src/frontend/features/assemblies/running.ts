import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";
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

/** Whether there's anything to see once an assembly's motors run. */
export function canRun(scene: AssemblyScene): boolean {
    // One published before its gears could turn has none
    if (!scene.trains) return false;
    return scene.trains.length > 0 || stopsOf(scene).length > 1;
}

/** What its motors move it through, over and over: its poses, or as far as it goes. Nothing where they only turn. */
export function playRunning(scene: AssemblyScene): Playing | undefined {
    const { trains = [], motion } = scene;
    const stops = stopsOf(scene);
    if (!motion || stops.length < 2) return undefined;
    const seconds = stops.slice(1).map((stop, i) =>
        Math.max(
            0,
            ...trains.flatMap(({ mover }) => {
                if (!mover) return [];
                const { id } = motion.movers[mover.index];
                const by = (stop[id] ?? 0) - (stops[i][id] ?? 0);
                return [Math.abs(by * mover.turns) / RUNNING_SPEED];
            })
        )
    );
    const most = Math.max(LEAST_SECONDS, ...seconds);
    return {
        stops,
        seconds: Math.min(most, MOST_SECONDS) * (stops.length - 1)
    };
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
        const train = trains.find(({ mover }) => mover?.index === i);
        const { turns } = train?.mover ?? {};
        if (!turns) return [];
        return [{ id, from: 0, to: (UNLIMITED_TURNS * WHOLE) / turns }];
    });
    if (!ends.length) return [];
    return [
        Object.fromEntries(ends.map(({ id, from }) => [id, from])),
        Object.fromEntries(ends.map(({ id, to }) => [id, to]))
    ];
}
