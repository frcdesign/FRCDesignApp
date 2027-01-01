/** What a robot does one pose after another, with the game piece it takes along. */
import { PartsError } from "../library.ts";
import type { SequenceEntry } from "./file.ts";
import {
    add,
    cross,
    directionFrom,
    dot,
    type Frame,
    norm,
    scale,
    sub,
    turnedAbout,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { type Assembly, isGamePiece, movedIn, type Part } from "./load.ts";
import {
    amountsBetween,
    heldAt,
    type Held,
    liftsOf,
    type Mover,
    type Motion,
    type PieceStop,
    type Place,
    type Position
} from "./motion.ts";

export interface SequenceStep {
    pose: string;
    /** How far each driver is. */
    amounts: Record<string, number>;
    /** Two places kept together on the way here. */
    holds?: [Held, Held];
}

export interface Sequence {
    name: string;
    steps: SequenceStep[];
    /** What it takes along, and where to. */
    piece?: {
        part: Part;
        /** Of each step. */
        stops: PieceStop[];
        /** Every part that shows the same one, by id. */
        shownBy: string[];
    };
}

type Loaded = Pick<
    Assembly,
    "file" | "parts" | "places" | "poses" | "connectorAt" | "positionIn"
>;

/** How many places between two steps where something is held to work out. */
const HELD_STEPS = 16;

export function sequencesIn(assembly: Loaded): Sequence[] {
    return Object.entries(assembly.file.sequences ?? {}).map(
        ([name, sequence]) => sequenceOf(assembly, name, sequence)
    );
}

function sequenceOf(
    assembly: Loaded,
    name: string,
    { piece: pieceName, steps: written }: SequenceEntry
): Sequence {
    const { file, parts, places, poses, connectorAt, positionIn } = assembly;
    const fail = (why: string): never => {
        throw new PartsError(`Sequence ${name} ${why}`);
    };
    const pieceNamed = (id: string) =>
        parts.findIndex((part) => part.id === id && isGamePiece(part));
    const connector = (reference: string): Held => {
        const found = connectorAt(reference);
        if (found.length === 1) return found[0];
        return fail(
            `names ${reference}, which is in ${found.length} places. Name one, such as ${reference.replace(".", "#1.")}`
        );
    };
    const steps = written.map((step) =>
        typeof step === "string" ? { pose: step } : step
    );
    const own = pieceName === undefined ? undefined : pieceNamed(pieceName);
    if (own === -1) fail(`takes along ${pieceName}, which isn't a game piece`);
    for (const { pose, at, around } of steps) {
        if (!poses.includes(pose)) {
            fail(`goes to ${pose}, which isn't one of its poses`);
        }
        if (own === undefined && (at ?? around) !== undefined) {
            fail("says where a game piece is, so it needs a piece");
        }
    }
    if (steps[0].around ?? steps[0].holds) {
        fail(
            "starts with a step that has around or holds, which are for the way there"
        );
    }
    const shownBy = new Set<string>();
    const placeOf = (index: number): Held => {
        shownBy.add(parts[index].id);
        // A game piece is a shape, which is only ever mounted on something
        return places[index] as Held;
    };
    const placesBy = new Map<string, Held>();
    const stopAt = (reference: string): Held => {
        const known = placesBy.get(reference);
        if (known) return known;
        const index = pieceNamed(reference);
        if (index < 0 && !reference.includes(".")) {
            fail(
                `has the piece at ${reference}, which isn't a game piece or a connector`
            );
        }
        const held = index < 0 ? connector(reference) : placeOf(index);
        placesBy.set(reference, held);
        return held;
    };
    const stops: PieceStop[] = [];
    if (own !== undefined) {
        const sames = samesOf(parts[own]);
        steps.forEach(({ pose, at = pieceName!, around }, i) => {
            const before = i > 0 ? stops[i - 1] : undefined;
            const isThere = before && at === (steps[i - 1].at ?? pieceName);
            stops.push({
                at: isThere
                    ? before.at
                    : facing(stopAt(at), sames, before?.at, positionIn(pose)),
                around: around === undefined ? undefined : connector(around)
            });
        });
    }
    if (own !== undefined) shownBy.add(parts[own].id);
    return {
        name,
        steps: steps.map(({ pose, holds }) => ({
            pose,
            amounts: movedIn(file, pose),
            holds: holds && [connector(holds[0]), connector(holds[1])]
        })),
        piece:
            own === undefined
                ? undefined
                : { part: parts[own], stops, shownBy: [...shownBy] }
    };
}

/** The ways around that a game piece looks the same, each in its own axes. */
function samesOf({ entry: { entry }, model }: Part): Frame[] {
    const shape = "shape" in entry ? entry.shape : undefined;
    if (shape !== "cylinder" && shape !== "shaft" && shape !== "box") {
        return [WORLD];
    }
    const [low, high] = model.geometry.bounds;
    const middle = scale(add(low, high), 0.5);
    return [
        WORLD,
        ...(["x", "y", "z"] as const).map((axis): Frame => {
            const turned = turnedAbout(axis, 180);
            return {
                ...turned,
                origin: sub(middle, directionFrom(turned, middle))
            };
        })
    ];
}

/** A place, with the piece in it whichever way around turns it the least from where it was, so that it doesn't tumble on the way. */
function facing(
    held: Held,
    sames: readonly Frame[],
    before: Held | undefined,
    position: Position
): Held {
    if (!before) return held;
    const from = heldAt(before, position);
    const ways = sames.map((same): { way: Held; turn: number } => {
        const way = { ...held, at: within(held.at, same) };
        const to = heldAt(way, position);
        return { way, turn: dot(from.x, to.x) + dot(from.z, to.z) };
    });
    return ways.reduce((a, b) => (b.turn > a.turn + 1e-6 ? b : a)).way;
}

/** How far each driver is some of the way from the step before, from 0 to 1. */
export function amountsAlong(
    { motion, places, moveTo }: Pick<Assembly, "motion" | "places" | "moveTo">,
    { steps }: Sequence,
    to: number,
    share: number
): Record<string, number> {
    const [from, next] = [steps[to - 1], steps[to]];
    const amounts = amountsBetween(
        from.amounts,
        next.amounts,
        share,
        liftsOf(motion, places)
    );
    if (!next.holds || share === 0 || share === 1) return amounts;
    const held = next.holds;
    const gapIn = (each: Record<string, number>): Vec3 | undefined => {
        const position = moveTo(each);
        return position && gapBetween(held, position);
    };
    const [first, last, now] = [from.amounts, next.amounts, amounts].map(gapIn);
    const slides = slidesUnder(motion, held[0]);
    if (!first || !last || !now || !slides) return amounts;
    // What's left of it once it's as far apart as its ends say
    const off = now.map(
        (value, k) => value - (first[k] + (last[k] - first[k]) * share)
    ) as Vec3;
    const [a, b] = slides;
    const between = dot(a.by, b.by);
    const [aa, bb] = [dot(a.by, a.by), dot(b.by, b.by)];
    const size = aa * bb - between * between;
    const [onA, onB] = [dot(off, a.by), dot(off, b.by)];
    return {
        ...amounts,
        [a.id]: (amounts[a.id] ?? 0) - (onA * bb - onB * between) / size,
        [b.id]: (amounts[b.id] ?? 0) - (onB * aa - onA * between) / size
    };
}

function gapBetween([hook, on]: [Held, Held], position: Position): Vec3 {
    return sub(heldAt(hook, position).origin, heldAt(on, position).origin);
}

/** The two slides that everything which holds something is on, and how far one of each amount takes it, in millimeters. */
function slidesUnder({ movers, joints }: Motion, { joint }: Held) {
    const chain: number[] = [];
    for (let at = joint; at !== undefined; at = joints[at].parent) {
        chain.unshift(at);
    }
    const slides = chain
        .slice(0, 2)
        .filter((at) => {
            const { type, follows } = movers[joints[at].mover];
            return type === "slide" && !follows;
        })
        .map((at) => {
            const { mover, axis } = joints[at];
            const { id, units } = movers[mover];
            const size = units === "in" ? 25.4 : 1;
            return { id, by: axis.map((value) => value * size) as Vec3 };
        });
    const [a, b] = slides;
    if (slides.length < 2 || norm(cross(a.by, b.by)) < 1e-3) return undefined;
    return [a, b] as const;
}

/** The id of what says how far along a sequence is. No part's has a `>`. */
export function sequenceMover(name: string): string {
    return `>${name}`;
}

/** An assembly's motion with each sequence's game piece going along it, for the viewer to play. */
export function withSequences(
    assembly: Pick<Assembly, "sequences" | "parts">,
    { motion, places }: { motion: Motion; places: Place[] }
): { motion: Motion; places: Place[] } {
    const { sequences, parts } = assembly;
    const movers: Mover[] = [
        ...motion.movers,
        ...sequences.map(({ name }) => ({
            id: sequenceMover(name),
            type: "slide" as const,
            units: "mm" as const
        }))
    ];
    const taken = new Map<Part, Extract<Place, { paths: unknown }>>();
    sequences.forEach(({ piece }, i) => {
        if (!piece) return;
        const { part, stops } = piece;
        const own = places[parts.indexOf(part)] as Held;
        const place = taken.get(part) ?? { own, paths: [] };
        place.paths.push({ mover: motion.movers.length + i, stops });
        taken.set(part, place);
    });
    return {
        motion: { ...motion, movers },
        places: places.map((place, i) => taken.get(parts[i]) ?? place)
    };
}

/** What plays a sequence: how far each driver is at each stop, the same time apart. */
export function playedStops(
    assembly: Pick<Assembly, "motion" | "places" | "moveTo">,
    sequence: Sequence
): Record<string, number>[] {
    const { steps, name } = sequence;
    const each = steps.some(({ holds }) => holds) ? HELD_STEPS : 1;
    const along = sequenceMover(name);
    const rounded = (amounts: Record<string, number>) =>
        Object.fromEntries(
            Object.entries(amounts).map(([id, amount]) => [
                id,
                Number(amount.toFixed(4))
            ])
        );
    const first = { ...steps[0].amounts, [along]: 1 };
    return [
        first,
        ...steps.slice(1).flatMap((_, i) =>
            Array.from({ length: each }, (_, k) => {
                const share = (k + 1) / each;
                return rounded({
                    ...amountsAlong(assembly, sequence, i + 1, share),
                    [along]: i + 1 + share
                });
            })
        )
    ];
}
