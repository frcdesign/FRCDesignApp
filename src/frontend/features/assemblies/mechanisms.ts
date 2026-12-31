import {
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
    const found = motion.movers.flatMap((driver, i) => {
        if (!drawn.has(i)) return [];
        const [from, to] = extentOf(motion, mechanism, i, mechanism.start);
        if (from === to) return [];
        const { id } = driver;
        return [{ id, name: labelOf(id), driver, travel: to - from }];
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

/** The parts of a mechanism, and those of them that one of its movements moves. */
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
    const moving = own.filter(
        ({ place }) =>
            place &&
            mechanism
                .driversOf(place)
                .some(({ mover }) => movers[mover].id === movement.id)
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

/** A movement from one end to the other, with everything else staying where it is. */
export function playMovement(
    motion: SceneMotion,
    movement: Pick<Movement, "id">,
    amounts: Moved
): Playing {
    const mechanism = new Mechanism(motion);
    const mover = motion.movers.findIndex(({ id }) => id === movement.id);
    const { position } = mechanism.moveTo(amounts);
    const stops = extentOf(motion, mechanism, mover, position).map(
        (amount) => ({ ...amounts, [movement.id]: amount })
    );
    return { stops, seconds: secondsFor(motion, mechanism, stops) };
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
