import { findPart, type PartLibrary } from "../library.ts";
import { options } from "../options.ts";
import { THREADED } from "./clearance.ts";
import type { Units } from "./file.ts";
import { add, dot, type Frame, norm, scale, sub, type Vec3 } from "./frames.ts";
import type { Part } from "./load.ts";
import { holds } from "./overlap.ts";
import { labelOf } from "./report.ts";
import type { Settings } from "./settings.ts";
import { MM_IN } from "./shapes.ts";
import { besideAxis, length, near, PARALLEL, type World } from "./world.ts";
import { millimeters } from "./sold-length.ts";

/** Off a hole's middle by less than this, in millimeters, is on it. */
export const ON_AXIS = 0.3;
/** Holes wider than this many of the screw aren't for it. */
export const NOT_ITS_HOLE = 1.5;
/** Parts closer than this, in millimeters, touch. */
export const TOUCHING = 0.3;
/** How far a screw is followed, in millimeters: the longest sold. */
const FURTHEST = 254;
/** How deep a screw goes into threads, in millimeters, where a team doesn't say: 1/2 in. */
const THREAD_DEPTH = 12.7;
/** How far a nut that isn't modeled all of its height can hide a screw's end, in millimeters. */
const FLUSH = 0.05;
/** How far short of as deep as it's wanted in threads a screw can stop, in millimeters, such as for a washer. */
const NEARLY_DEEP = 2;
/** How far a screw can stick out of a tapped plate, in millimeters, best first: 1/16 in, or 1/4 in. */
const PAST_PLATE = [1.6, 6.35];
/** How far a screw's head can be from the first hole, as on a bearing's flange, in millimeters: 1/4 in. */
const HEAD_ROOM = 6.35;
/** How far a screw stops from what it would hit, in millimeters. */
export const SHORT_OF = 0.5;

/** How deep a team's screws go into threads, in millimeters, where those go that far. */
export function threadDepthOf({ threadDepthIn }: Settings): number {
    return threadDepthIn ? threadDepthIn * MM_IN.in : THREAD_DEPTH;
}

/** One part a screw goes through or into, and how far along the screw it starts and ends. */
export interface Layer {
    world: World;
    from: number;
    to: number;
    isThreaded: boolean;
}

/** One hole that was named. */
export interface Place {
    reference: string;
    at: Frame;
    part: Part;
    /** How deep it is, where it goes through. */
    depth?: number;
}

/** Where a screw's head would sit: `at` faces out of the material. */
export interface Seat {
    reference: string;
    at: Frame;
    layers: Layer[];
    /** The next hole in line, where nothing fills the room before it. */
    next?: { world: World; room: number };
    /** Solid in the screw's way, and how far along. */
    stop?: { world: World; at: number };
    /** Screws and nuts that are there already. */
    fasteners: World[];
    /** What's on the face, where the head would go. */
    under?: World;
}

/**
 * What a screw this wide goes through from its seat, until there's nothing more or something's in the way. The first can
 * start as far as `headRoom` from its head.
 */
export function follow(
    { reference, at, part, depth }: Place,
    worlds: readonly World[],
    radius: number,
    headRoom = 0
): Seat {
    const axis = scale(at.z, -1);
    const { origin } = at;
    const end = add(origin, scale(axis, FURTHEST));
    const line = {
        box: [
            origin.map((v, i) => Math.min(v, end[i]) - 1),
            origin.map((v, i) => Math.max(v, end[i]) + 1)
        ] as [Vec3, Vec3]
    };
    const seat: Seat = { reference, at, layers: [], fasteners: [] };
    const found: Layer[] = [];
    const solid: World[] = [];
    for (const world of worlds) {
        const { model } = world.part;
        const { fastener } = model;
        if (fastener && fastener !== "washer") {
            const away = sub(world.at.origin, origin);
            const isHere =
                Math.abs(dot(world.at.z, axis)) > PARALLEL &&
                norm(sub(away, scale(axis, dot(away, axis)))) < ON_AXIS;
            if (isHere && near(line, world)) seat.fasteners.push(world);
            continue;
        }
        if (!near(line, world)) continue;
        solid.push(world);
        for (const hole of world.holes) {
            const beside = besideAxis(hole, origin, axis);
            if (!beside || beside.offset > ON_AXIS) continue;
            const across = hole.radius / radius;
            if (across < THREADED[0] || across > NOT_ITS_HOLE) continue;
            if (Math.abs(beside.to) < TOUCHING) seat.under = world;
            if (beside.to < TOUCHING) continue;
            const { from, to } = beside;
            found.push({ world, from, to, isThreaded: across <= THREADED[1] });
        }
    }
    const own = worlds.find((world) => world.part === part);
    // An open slot or ear has no round hole to find
    if (own && depth && !found.some(({ world }) => world === own)) {
        found.push({ world: own, from: 0, to: depth, isThreaded: false });
    }
    found.sort((a, b) => a.from - b.from || a.to - b.to);
    for (const layer of found) {
        const last = seat.layers.at(-1);
        const reached = last?.to ?? Math.min(layer.from, headRoom);
        // A tube's far wall is still the same part's
        const isPart = seat.layers.some(({ world }) => world === layer.world);
        if (layer.from > reached + TOUCHING && !isPart) {
            seat.next = { world: layer.world, room: layer.from - reached };
            break;
        }
        if (layer.to <= reached) continue;
        const isSame =
            last?.world === layer.world &&
            last.isThreaded === layer.isThreaded &&
            layer.from <= last.to + TOUCHING;
        if (isSame) last.to = layer.to;
        else seat.layers.push(layer);
    }
    seat.stop = solidPast(seat, solid, axis);
    return seat;
}

/** The first solid on a screw's axis, up to a little past what it goes through. */
function solidPast(
    { at: { origin }, layers }: Seat,
    worlds: readonly World[],
    axis: Vec3
): Seat["stop"] {
    const most = (layers.at(-1)?.to ?? 0) + 25;
    for (let depth = 0.25; depth < most; depth += 0.5) {
        const point = add(origin, scale(axis, depth));
        const box: [Vec3, Vec3] = [point, point];
        const world = worlds.find(
            (each) => near({ box }, each) && holds(each.placed, point)
        );
        if (!world) continue;
        // It starts where a hole ends, if one does near there
        const end = layers.find(({ to }) => Math.abs(to - depth) < 0.5);
        return { world, at: end?.to ?? Math.max(0, depth - 0.25) };
    }
    return undefined;
}

export interface Sold {
    option: string;
    long: number;
}

const soldIn = new WeakMap<PartLibrary, Map<string, Sold[]>>();

/** Every length a screw is sold in, shortest first. */
export function lengthsOf(
    library: PartLibrary,
    name: string,
    choices: Record<string, string>
): Sold[] {
    const known = soldIn.get(library) ?? new Map<string, Sold[]>();
    soldIn.set(library, known);
    // Only long ones have a choice of it
    const rest = Object.entries(choices)
        .filter(([input]) => input !== "fullyThreaded")
        .sort();
    const key = JSON.stringify([name, rest]);
    const found =
        known.get(key) ?? soldLengths(library, name, Object.fromEntries(rest));
    known.set(key, found);
    return found;
}

function soldLengths(
    library: PartLibrary,
    name: string,
    choices: Record<string, string>
): Sold[] {
    const { open } = options(findPart(library, name), choices);
    const sold = open.find(({ input }) => input === "length")?.options ?? {};
    return Object.keys(sold)
        .flatMap((option) => {
            const long = millimeters(option);
            return long === undefined ? [] : [{ option, long }];
        })
        .sort((a, b) => a.long - b.long);
}

/** A screw's choices with this length, and without any that one this long doesn't have. */
export function withLength(
    library: PartLibrary,
    name: string,
    { fullyThreaded, ...choices }: Record<string, string>,
    length: string
): Record<string, string> {
    const all = { ...choices, length };
    if (!fullyThreaded) return all;
    const { open } = options(findPart(library, name), all);
    return open.some(({ input }) => input === "fullyThreaded")
        ? { ...all, fullyThreaded }
        : all;
}

/** Lengths every vendor stocks: each 1/8 in up to 1 in, then each 1/4 in, and every metric one. */
function isUsual({ option, long }: Sold): boolean {
    const steps = long / (long > 25.5 ? 6.35 : 3.175);
    return (
        !option.startsWith("IN") || Math.abs(steps - Math.round(steps)) < 0.01
    );
}

/** The shortest from one length to another, of the usual ones if it can be. */
function shortest(
    sold: readonly Sold[],
    least: number,
    most: number
): Sold | undefined {
    const able = sold.filter(
        ({ long }) => long >= least - FLUSH && long <= most + FLUSH
    );
    return able.find(isUsual) ?? able[0];
}

/** One that goes deep enough into threads, all the way through a thin plate's, or the longest there's room for. */
export function intoThreads(
    sold: readonly Sold[],
    threads: Layer,
    furthest: number,
    { radius, wanted }: { radius: number; wanted: number }
): Sold | undefined {
    if (threads.to - threads.from < wanted - TOUCHING) {
        for (const past of PAST_PLATE) {
            const most = Math.min(threads.to + past, furthest);
            const through = shortest(sold, threads.to, most);
            if (through) return through;
        }
    }
    const depth = Math.min(threads.to, furthest) - threads.from;
    const enough = threads.from + Math.min(depth, wanted);
    const best = shortest(sold, enough - NEARLY_DEEP, furthest);
    if (best && isUsual(best)) return best;
    const able = (diameters: number) =>
        sold.filter(
            ({ long }) =>
                long >= threads.from + 2 * radius * diameters &&
                long <= furthest + FLUSH
        );
    return able(1.5).findLast(isUsual) ?? best ?? able(0.95).at(-1);
}

/** One that reaches through a nut, whose far side is this far along, and little past it. */
export function throughNut(
    sold: readonly Sold[],
    end: number,
    radius: number
): Sold | undefined {
    const past = Math.min(6.35, Math.max(radius * 4, 6));
    return shortest(sold, end, end + past) ?? shortest(sold, end, Infinity);
}

/** The length a screw that's in place needs for what it goes through: into the nut on it, or the first threads. */
export function fitted(
    screw: World,
    worlds: readonly World[],
    sold: readonly Sold[],
    { radius, wanted, units }: { radius: number; wanted: number; units: Units }
): { option?: string; why?: string } {
    const { part, at } = screw;
    const others = worlds.filter((world) => world !== screw);
    const seat = follow(
        { reference: part.id, at, part },
        others,
        radius,
        HEAD_ROOM
    );
    const end = seat.layers.at(-1)?.to ?? 0;
    const nuts = seat.fasteners.flatMap((nut) => {
        const { model } = nut.part;
        if (model.fastener !== "nut") return [];
        const along = -dot(sub(nut.at.origin, at.origin), at.z);
        const way = -Math.sign(dot(nut.at.z, at.z));
        const ends = model.geometry.bounds.map(
            (corner) => along + corner[2] * way
        );
        return [{ from: Math.min(...ends), to: Math.max(...ends) }];
    });
    const [nut] = nuts
        .filter(({ from }) => from > -TOUCHING)
        .sort((a, b) => a.from - b.from);
    const threads = seat.layers.find(({ isThreaded }) => isThreaded);
    const longest = length(sold.at(-1)?.long ?? 0, units);
    // Past a gap from threads, it's on another screw in line
    if (nut && !(threads && nut.from > end + HEAD_ROOM)) {
        const best = throughNut(sold, nut.to, radius);
        return best
            ? { option: best.option }
            : {
                  why: `It takes ${length(nut.to, units)} to reach through its nut, and the longest sold is ${longest}.`
              };
    }
    if (!threads) {
        return {
            why: "Nothing in its own assembly holds it, so it needs a length written for it."
        };
    }
    // One from the other side meets it in the middle
    const facing = seat.fasteners.flatMap((other) => {
        const along = -dot(sub(other.at.origin, at.origin), at.z);
        const isFacing =
            other.part.model.fastener === "screw" &&
            dot(other.at.z, at.z) < 0 &&
            along > threads.from;
        return isFacing ? [along / 2 - SHORT_OF] : [];
    });
    const furthest = Math.min(seat.stop?.at ?? Infinity, ...facing);
    const best = intoThreads(sold, threads, furthest, { radius, wanted });
    if (best) return { option: best.option };
    const into = labelOf(threads.world.part.id);
    return {
        why:
            threads.from + 2 * radius > (sold.at(-1)?.long ?? 0)
                ? `The threads in ${into} start ${length(threads.from, units)} along, and the longest sold is ${longest}.`
                : `The room for it in ${into} ends ${length(Math.min(threads.to, furthest), units)} along, which is too short for any sold.`
    };
}
