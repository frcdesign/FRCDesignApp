import {
    add,
    type Frame,
    inverse,
    pointFrom,
    scale,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import {
    framesOf,
    type Held,
    Mechanism,
    type Place,
    type Position
} from "../../../../skill/src/assembly/motion.ts";
import { labelOf } from "../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    SceneMotion,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";
import type { ViewId } from "../../../../skill/src/assembly/view-ids.ts";
import type { CommentView } from "../../../../skill/src/assembly/comment.ts";
import type { Moved, Playing, Tint } from "./assembly-stage";

/** Mantine's names for the colors of what moves as one, in turn. Blue is what's selected everywhere else. */
const CARRIER_COLORS = ["teal", "violet", "lime", "pink", "cyan", "yellow"];
const STILL_COLOR = "gray";
const CORD_COLORS = ["orange", "red"];
/** The least a cord's wheels move from each other to be worth playing, in millimeters. */
const LEAST_TRAVEL = 1;
const PLAY_SECONDS = 2.5;
/** The fastest anything turns, in degrees a second, or its spokes seem to flash. */
const FASTEST_TURN = 540;
/** Mostly along the wheels' axis, to see around them, and a little from beside, the front and above. */
const LOOK_ASIDE: Vec3 = [0.2, -0.2, 0.25];
/** How steep an axis is looked straight along, and always from above, as a sine. */
const STEEP = 0.5;

/** A cord, and what it goes around from one end to the other. */
export interface Cord {
    id: string;
    color: string;
    wheels: CordWheel[];
}

export interface CordWheel {
    /** Counted on from one cord to the next, so that no two share one. */
    number: number;
    /** Its part's id. */
    part: string;
    /** Where the cord goes around it, in its own axes and meters. */
    at: Vec3;
    /** What it moves along with. None for what stays still. */
    carrier?: string;
    color: string;
}

export interface RiggingView {
    cords: Cord[];
    /** The cords, their wheels, and what those are on. */
    shown: ReadonlySet<string>;
    /** The cords and their wheels alone. */
    middle: ReadonlySet<string>;
    tints: ReadonlyMap<string, Tint>;
}

type RopePart = ScenePart & {
    place: Extract<Place, { rope: Held[] }>;
    run: NonNullable<ScenePart["run"]>;
};

function isRope(part: ScenePart): part is RopePart {
    return part.run?.type === "cable" && !!part.place && "rope" in part.place;
}

/** The views there's something to see in. */
export function viewsOf({ parts, motion }: AssemblyScene): ViewId[] {
    return motion && parts.some(isRope) ? ["rigging"] : [];
}

/** Which entry a place moves with, the nearest. None for what stays still. */
function moverOf(place: Place | undefined, motion: SceneMotion) {
    return place && "at" in place && place.joint !== undefined
        ? motion.joints[place.joint].mover
        : undefined;
}

/** Each cord with what it goes around, everything that moves as one in one color. */
export function riggingOf(
    { parts, poses, motion }: AssemblyScene,
    colorOf: (name: string) => string
): RiggingView | undefined {
    const ropes = parts.filter(isRope);
    if (!motion || ropes.length === 0) return undefined;
    const placeOf = (id: string): Frame => {
        const { place, placed } = parts.find((part) => part.id === id)!;
        if (place && "at" in place) return place.at;
        const at = placed[poses[0]]!;
        const axis = (i: number) => at.slice(i, i + 3) as Vec3;
        return {
            x: axis(0),
            y: axis(3),
            z: axis(6),
            origin: scale(axis(9), 1000)
        };
    };
    /** By what carries a wheel. */
    const colors = new Map<number | undefined, string>();
    let count = 0;
    const cords = ropes.map(
        ({ id, place, run }, i): Cord => ({
            id,
            color: colorOf(CORD_COLORS[i % CORD_COLORS.length]),
            wheels: place.rope.map((held, wheel) => {
                const mover = moverOf(held, motion);
                const taken = [...colors.keys()].filter(
                    (each) => each !== undefined
                ).length;
                const color =
                    colors.get(mover) ??
                    colorOf(
                        mover === undefined
                            ? STILL_COLOR
                            : CARRIER_COLORS[taken % CARRIER_COLORS.length]
                    );
                colors.set(mover, color);
                return {
                    number: ++count,
                    part: run.around[wheel],
                    at: pointFrom(
                        inverse(placeOf(run.around[wheel])),
                        held.at.origin
                    ).map((value) => value / 1000) as Vec3,
                    carrier:
                        mover === undefined
                            ? undefined
                            : labelOf(motion.movers[mover].id),
                    color
                };
            })
        })
    );
    const wheels = new Set(
        cords.flatMap(({ wheels }) => wheels.map(({ part }) => part))
    );
    // On a whole robot, what stays still is also its drivetrain
    const around = ropes.map(({ id }) => id.slice(0, id.lastIndexOf("/") + 1));
    const tints = new Map<string, Tint>();
    for (const part of parts) {
        const { id, place } = part;
        if (isRope(part)) continue;
        const color = colors.get(moverOf(place, motion));
        const isNear = around.some((folder) => id.startsWith(folder));
        const isWheel = wheels.has(id);
        if (!color || part.run || !(isNear || isWheel)) continue;
        tints.set(id, { color, isFaint: !isWheel });
    }
    for (const { id, color } of cords)
        tints.set(id, { color, isFaint: false, isTraced: true });
    return {
        cords,
        shown: new Set(tints.keys()),
        middle: new Set([...wheels, ...cords.map(({ id }) => id)]),
        tints
    };
}

/** What moves the cords' wheels apart the most from a position, to the ends of how far it goes. */
export function playRigging(
    { parts, motion }: AssemblyScene,
    amounts: Moved
): Playing | undefined {
    if (!motion) return undefined;
    const mechanism = new Mechanism(motion);
    const { position } = mechanism.moveTo(amounts);
    const ropes = parts.filter(isRope);
    const movers = new Set(
        ropes.flatMap(({ place }) =>
            mechanism.driversOf(place).map(({ mover }) => mover)
        )
    );
    let best: { travel: number; stops: Moved[] } | undefined;
    for (const mover of movers) {
        const { id } = motion.movers[mover];
        const range =
            mechanism.rangeIn(mover, position) ?? posedRange(motion, id);
        const stops = range.map((amount) => ({ ...amounts, [id]: amount }));
        const [from, to] = stops.map((stop) =>
            ropes.flatMap(({ place }) =>
                gapsIn(place, mechanism.moveTo(stop, position).position)
            )
        );
        const travel = Math.max(...from.map((gap, i) => Math.abs(gap - to[i])));
        if (travel > (best?.travel ?? LEAST_TRAVEL)) best = { travel, stops };
    }
    return (
        best && {
            stops: best.stops,
            seconds: secondsFor(motion, mechanism, best.stops)
        }
    );
}

/** How long to take from one stop to the last. */
function secondsFor(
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

/** How far the poses take something that nothing limits. */
function posedRange({ poses }: SceneMotion, id: string): [number, number] {
    const amounts = Object.values(poses).map((pose) => pose[id] ?? 0);
    return [Math.min(...amounts), Math.max(...amounts)];
}

/** How far each of a rope's wheels is from the next. */
function gapsIn(place: RopePart["place"], position: Position): number[] {
    const at = place.rope.map((held) => framesOf(held, position)[0].origin);
    return at
        .slice(1)
        .map((to, i) => Math.hypot(...to.map((value, k) => value - at[i][k])));
}

/** Where to look from to see around the wheels, once drivers are at these amounts. */
export function lookAtRigging(
    { parts, motion }: AssemblyScene,
    amounts: Moved
): CommentView["direction"] | undefined {
    const rope = parts.find(isRope);
    if (!motion || !rope) return undefined;
    const { position } = new Mechanism(motion).moveTo(amounts);
    // The end wheels can be spools or clamps that face another way
    const held = rope.place.rope[Math.floor(rope.place.rope.length / 2)];
    const { z: axis } = framesOf(held, position)[0];
    // From the right or the front
    const isOther =
        Math.abs(axis[0]) > Math.abs(axis[1]) ? axis[0] < 0 : axis[1] > 0;
    const near = scale(axis, isOther ? -1 : 1);
    // Steep, the least aside would turn it by a lot
    if (Math.abs(near[2]) > STEEP) return scale(near, Math.sign(near[2]));
    return add([near[0], near[1], Math.max(near[2], 0)], LOOK_ASIDE);
}
