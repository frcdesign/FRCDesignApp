import {
    type Lift,
    sizeOfAmount,
    wayOfLift
} from "../../../../skill/src/assembly/motion.ts";
import type {
    AssemblyScene,
    SceneDrive
} from "../../../../skill/src/assembly/scene.ts";
import {
    type Stretch,
    timesAlong,
    USUAL_AMPS
} from "../../../../skill/src/assembly/travel-time.ts";
import type { Moved } from "./assembly-stage";
import { liftsIn } from "./lifts";

/** How finely each movement is timed. */
const PLACES = 36;
/** How far apart two stages' gearing can be and still be the same motors', as a share of it. */
const SAME = 0.01;

/** When something has got some of the way, from 0 to 1. */
export interface Timed {
    part: number;
    seconds: number;
}

/** How long a mechanism really takes each way, from standing still to standing still. */
export interface RealTime {
    there: readonly Timed[];
    back: readonly Timed[];
    /** How many parts it leaves out, as nothing says their mass. */
    unweighed: number;
}

/** One driver on its way from an amount to another. */
interface Leg {
    drive: SceneDrive;
    from: number;
    to: number;
    /** An amount of it in meters or radians. */
    size: number;
}

export function isKnown(
    real: RealTime | "unknown" | undefined
): real is RealTime {
    return real !== undefined && real !== "unknown";
}

/** How long it takes between two stops, where one movement does and its file says what drives that. */
export function realTimeOf(
    scene: AssemblyScene,
    [from, to]: readonly [Moved, Moved]
): RealTime | undefined {
    const there = legsOf(scene, liftsIn(scene), from, to);
    const back = legsOf(scene, liftsIn(scene), to, from);
    const [up, down] = [there, back].map((legs) => legs && timesOf(legs));
    if (!there || !up || !down) return undefined;
    // The outermost stage carries the rest
    const unweighed = Math.max(
        ...there.map(({ drive }) => drive.unweighed ?? 0)
    );
    return { there: up, back: down, unweighed };
}

/** What moves, in order. Nothing where things that aren't one lift do. */
function legsOf(
    { motion, drives = [] }: AssemblyScene,
    lifts: readonly Lift[],
    from: Moved,
    to: Moved
): Leg[] | undefined {
    const ids = new Set([...Object.keys(from), ...Object.keys(to)]);
    const moved = [...ids].filter((id) => (from[id] ?? 0) !== (to[id] ?? 0));
    const lift = lifts.find((stages) =>
        stages.some(({ id }) => id === moved[0])
    );
    const way = lift ? wayOfLift(lift, from, to) : 0;
    const inOrder =
        lift && way
            ? (way > 0 ? lift : lift.toReversed())
                  .map(({ id }) => id)
                  .filter((id) => moved.includes(id))
            : moved;
    if (!moved.length || inOrder.length < moved.length) return undefined;
    if (!way && moved.length > 1) return undefined;
    const legs = inOrder.flatMap((id): Leg[] => {
        const mover = motion?.movers.find((each) => each.id === id);
        const drive = drives.find((each) => each.mover === id);
        if (!mover || !drive) return [];
        const size = sizeOfAmount(mover) / (mover.type === "slide" ? 1000 : 1);
        return [{ drive, from: from[id] ?? 0, to: to[id] ?? 0, size }];
    });
    return legs.length === moved.length ? legs : undefined;
}

/** One after another without stopping between, by how far its first motor turns. */
function timesOf(legs: readonly Leg[]): Timed[] | undefined {
    const [{ motors }] = legs.map(({ drive }) => drive);
    const ratios = motors.map(({ turns }) => turns / motors[0].turns);
    const isShared = legs.every(
        ({ drive }) =>
            drive.motors.length === motors.length &&
            drive.motors.every(
                ({ turns }, i) =>
                    Math.abs(turns / drive.motors[0].turns / ratios[i] - 1) <
                    SAME
            )
    );
    if (!isShared) return undefined;
    const lengths = legs.map(
        ({ from, to, size }) => Math.abs(to - from) * size
    );
    const whole = lengths.reduce((sum, length) => sum + length, 0);
    const stretches = legs.flatMap((leg, i) =>
        stretchesOf(leg, lengths[i] / PLACES)
    );
    const times = timesAlong(
        stretches,
        motors.map(({ spec }, i) => ({ spec, turns: ratios[i] })),
        USUAL_AMPS
    );
    if (!times) return undefined;
    let gone = 0;
    return [
        { part: 0, seconds: 0 },
        ...times.map((seconds, i) => {
            gone += lengths[Math.floor(i / PLACES)] / PLACES;
            return { part: gone / whole, seconds };
        })
    ];
}

/** What it takes at each place on the way, for each radian of its first motor. */
function stretchesOf({ drive, from, to }: Leg, far: number): Stretch[] {
    const { range, loads, inertias, motors } = drive;
    const [{ turns }] = motors;
    const way = Math.sign(to - from);
    return Array.from({ length: PLACES }, (_, i) => {
        const at = from + ((to - from) * (i + 0.5)) / PLACES;
        const along = (at - range[0]) / (range[1] - range[0]);
        const place = Math.min(
            loads.length - 1,
            Math.max(0, Math.floor(along * loads.length))
        );
        return {
            far: far * turns,
            load: (way * loads[place]) / turns,
            inertia: inertias[place] / turns ** 2
        };
    });
}
