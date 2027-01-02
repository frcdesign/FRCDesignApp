import {
    type Lift,
    Mechanism,
    type Mover,
    type Place,
    type Position
} from "../../../../skill/src/assembly/motion.ts";
import { labelOf } from "../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    SceneMotion
} from "../../../../skill/src/assembly/scene.ts";
import type { Moved, Playing } from "./assembly-stage";
import { liftsIn } from "./lifts";
import { secondsOver } from "./playback";
import { realTimeOf } from "./real-time";

const PLAY_SECONDS = 2;
/** The fastest anything turns, in degrees a second, or its spokes seem to flash. */
const FASTEST_TURN = 540;

/** One way a mechanism is driven, with all that goes along. */
export interface Movement {
    /** Its driver's. */
    id: string;
    name: string;
    driver: Mover;
    /** How far it goes from where the first pose has everything. */
    travel: number;
    /** All the stages of the continuous elevator it's one of, which play together. */
    lift?: Lift;
}

/** Something on a robot that moves by itself. */
export interface MovingMechanism {
    /** Its assembly's, or none for the whole of what's open. */
    id?: string;
    name: string;
    movements: Movement[];
}

/** Each of the assemblies in this one that moves, and how. */
export function mechanismsOf(scene: AssemblyScene): MovingMechanism[] {
    const { parts, motion } = scene;
    if (!motion) return [];
    const mechanism = new Mechanism(motion);
    const drawn = new Set(
        parts.flatMap(({ place }) =>
            place ? mechanism.driversOf(place).map(({ mover }) => mover) : []
        )
    );
    const lifts = liftsIn(scene);
    const found = motion.movers.flatMap((driver, i): Movement[] => {
        if (!drawn.has(i)) return [];
        const { id } = driver;
        const lift = liftOf(lifts, id);
        // A stage is carried by those outside it
        const outward = lift?.slice(lift.findIndex((stage) => stage.id === id));
        const [from, to] = outward
            ? mechanism.heightsIn(outward, mechanism.start)
            : extentOf(motion, mechanism, i, mechanism.start);
        if (from === to) return [];
        return [{ id, name: labelOf(id), driver, travel: to - from, lift }];
    });
    // One that isn't in an assembly inside this moves an assembly of this one's own
    const groups = Map.groupBy(found, ({ id }) =>
        id.includes("/") ? id.slice(0, id.indexOf("/")) : undefined
    );
    return [...groups].map(([id, movements]) => ({
        id,
        name: id ?? scene.name,
        movements
    }));
}

/** The lift that a driver is a stage of. */
export function liftOf(lifts: readonly Lift[], id: string): Lift | undefined {
    return lifts.find((lift) => lift.some((stage) => stage.id === id));
}

/** The parts of a mechanism, and those of them that one of its movements moves. Of a lift, only the stage's own. */
export function partsMovedBy(
    { parts, motion }: AssemblyScene,
    { id }: Pick<MovingMechanism, "id">,
    movement: Movement
): { all: string[]; moving: Set<string> } {
    const mechanism = new Mechanism(motion!);
    const { movers } = motion!;
    const own = parts.filter(
        (part) => id === undefined || part.id.startsWith(`${id}/`)
    );
    const { lift, id: driver } = movement;
    const isMoved = (place: Place) => {
        const drivers = mechanism.driversOf(place);
        if (!lift) {
            return drivers.some(({ mover }) => movers[mover].id === driver);
        }
        // Its belts and spool are every stage's
        if (!("at" in place)) return false;
        const on = lift.find(({ joint }) =>
            drivers.some((each) => each.joint === joint)
        );
        return on?.id === driver;
    };
    const moving = own.filter(({ place }) => place && isMoved(place));
    return {
        all: own.map((part) => part.id),
        moving: new Set(moving.map((part) => part.id))
    };
}

/** How far a driver goes from a position, or in the poses where nothing limits it. */
export function extentOf(
    { movers, poses }: SceneMotion,
    mechanism: Mechanism,
    mover: number,
    position: Position
): [number, number] {
    const range = mechanism.rangeIn(mover, position);
    if (range?.every(Number.isFinite)) return range;
    const { id } = movers[mover];
    const amounts = Object.values(poses).map((pose) => pose[id] ?? 0);
    return [Math.min(...amounts), Math.max(...amounts)];
}

/** A driver at each end of how far it goes, along with the rest of its lift, and everything else staying where it is. */
export function endsOf(
    scene: AssemblyScene,
    driver: string,
    amounts: Moved
): [Moved, Moved] {
    const motion = scene.motion!;
    const mechanism = new Mechanism(motion);
    const { position } = mechanism.moveTo(amounts);
    const lift = liftOf(liftsIn(scene), driver) ?? [{ id: driver }];
    const ends = lift.map(({ id }) => {
        const mover = motion.movers.findIndex((each) => each.id === id);
        return { id, extent: extentOf(motion, mechanism, mover, position) };
    });
    const at = (end: 0 | 1) => ({
        ...amounts,
        ...Object.fromEntries(ends.map(({ id, extent }) => [id, extent[end]]))
    });
    return [at(0), at(1)];
}

/** A movement from one end to the other, with everything else staying where it is. */
export function playMovement(
    scene: AssemblyScene & { motion: SceneMotion },
    { id }: Pick<Movement, "id">,
    amounts: Moved
): Playing {
    return playBetween(scene, endsOf(scene, id, amounts));
}

/** From one stop to another that one movement takes it to. */
export function playBetween(
    scene: AssemblyScene & { motion: SceneMotion },
    stops: [Moved, Moved]
): Playing {
    const { motion } = scene;
    const mechanism = new Mechanism(motion);
    const [from, to] = stops.map(
        (stop) => mechanism.moveTo(stop).position.amounts
    );
    const turns = motion.movers.map(({ type }, i) =>
        type === "turn" ? Math.abs(to[i] - from[i]) : 0
    );
    const slowly = Math.max(PLAY_SECONDS, Math.max(...turns) / FASTEST_TURN);
    return {
        stops,
        seconds: secondsOver(1, slowly),
        real: realTimeOf(scene, stops) ?? "unknown"
    };
}
