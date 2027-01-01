import {
    type Lift,
    Mechanism,
    type Mover,
    type Position
} from "../../../../skill/src/assembly/motion.ts";
import { labelOf } from "../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    SceneMotion
} from "../../../../skill/src/assembly/scene.ts";
import type { Moved, Playing } from "./assembly-stage";
import { liftsIn } from "./lifts";

const PLAY_SECONDS = 2.5;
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
    /** A continuous elevator's stages, which all go along. `driver` is the innermost. */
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
        if (lift && lift[0].id !== id) return [];
        const [from, to] = lift
            ? mechanism.heightsIn(lift, mechanism.start)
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

/** The parts of a mechanism, and those of them that one of its movements moves. */
export function partsMovedBy(
    { parts, motion }: AssemblyScene,
    { id }: Pick<MovingMechanism, "id">,
    movement: Movement
): { all: string[]; moving: Set<string> } {
    const mechanism = new Mechanism(motion!);
    const { movers } = motion!;
    const { lift = [movement] } = movement;
    const drivers = new Set(lift.map(({ id }) => id));
    const own = parts.filter(
        (part) => id === undefined || part.id.startsWith(`${id}/`)
    );
    const moving = own.filter(
        ({ place }) =>
            place &&
            mechanism
                .driversOf(place)
                .some(({ mover }) => drivers.has(movers[mover].id))
    );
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
    const { motion } = scene;
    const stops = endsOf(scene, id, amounts);
    return { stops, seconds: secondsFor(motion, new Mechanism(motion), stops) };
}

/** How long to take from one stop to the last. */
export function secondsFor(
    { movers }: SceneMotion,
    mechanism: Mechanism,
    stops: readonly Moved[]
): number {
    const [from, to] = [stops[0], stops[stops.length - 1]].map(
        (stop) => mechanism.moveTo(stop).position.amounts
    );
    const turns = movers.map(({ type }, i) =>
        type === "turn" ? Math.abs(to[i] - from[i]) : 0
    );
    return Math.max(PLAY_SECONDS, Math.max(...turns) / FASTEST_TURN);
}
