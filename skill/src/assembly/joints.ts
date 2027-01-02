import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "jsonc-parser";
import { findPart, type PartLibrary, PartsError } from "../library.ts";
import { options } from "../options.ts";
import { check } from "./checks.ts";
import { acrossThread, THREADED } from "./clearance.ts";
import type { PartEntry, Units } from "./file.ts";
import { changed, millimeters, nameOf } from "./fix.ts";
import {
    add,
    dot,
    type Frame,
    norm,
    scale,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import { inNutsPlace, isNutStrip } from "./hardware.ts";
import { type Assembly, connectorOf, type Loader, type Part } from "./load.ts";
import { holds } from "./overlap.ts";
import { type Finding, labelOf } from "./report.ts";
import { MM_IN } from "./shapes.ts";
import {
    besideAxis,
    length,
    near,
    PARALLEL,
    type World,
    worldOf
} from "./world.ts";

/** Off a hole's middle by less than this, in millimeters, is on it. */
const ON_AXIS = 0.3;
/** Holes wider than this many of the screw aren't for it. */
const NOT_ITS_HOLE = 1.5;
/** Parts closer than this, in millimeters, touch. */
const TOUCHING = 0.3;
/** How far a screw is followed, in millimeters: the longest sold. */
const FURTHEST = 254;
/** How deep threads hold about as well as they can, in screw widths. */
const DEEP_ENOUGH = 2;
/** How far a screw stops from what it would hit, in millimeters. */
const SHORT_OF = 0.5;

const SCREW = "fasteners/screw";
const NUT = "fasteners/nut";
const SIZES = {
    "1/4-20": "QUARTER_20",
    "#10-32": "NO_10_32",
    "#8-32": "NO_8_32",
    "#6-32": "NO_6_32",
    "#4-40": "NO_4_40"
};
type Size = keyof typeof SIZES;
type LibraryEntry = Extract<PartEntry, { part?: string }>;
const HEADS = ["button", "socket", "flat", "ultra_low"];

export type Way = "nut" | "threads";

export interface JointOptions {
    /** Which way to hold it, to put the screws in the file. */
    hold?: string;
    size?: string;
    head?: string;
    /** In millimeters, where something not in the file yet will be in the way. */
    longest?: number;
}

/** One part a screw goes through or into, and how far along the screw it starts and ends. */
interface Layer {
    world: World;
    from: number;
    to: number;
    isThreaded: boolean;
}

/** One hole that was named. */
interface Place {
    reference: string;
    at: Frame;
    part: Part;
    /** How deep it is, where it goes through. */
    depth?: number;
}

/** Where a screw's head would sit: `at` faces out of the material. */
interface Seat {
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

interface Choice {
    way: Way;
    /** The screw's `length`, as the library has it. */
    option: string;
    long: number;
    told: Record<string, unknown>;
}

const ABOUT =
    "A nut behind doesn't shake loose, and there's nothing to strip, but it needs room for a wrench. Threads need a tool on one side only, but strip easily in thin or soft material. Two screws keep parts from turning, and the farther apart they are, the less each one takes. Through a tube, a crush block keeps its walls from bending in. `assembly guide fastening` has more.";

/** What screws at a set of holes would go through, and each way to hold them. Without holes, those with no screw yet. */
export function joints(
    loader: Loader,
    library: PartLibrary,
    path: string,
    holes: string | undefined,
    { hold, size, head = "button", longest: most = Infinity }: JointOptions
) {
    const assembly = loader.load(path);
    const { units } = assembly.file;
    const worlds = worldsOf(assembly);
    if (holes === undefined) {
        if (hold) throw new PartsError("Name the holes to put screws in");
        return { open: openHoles(assembly, worlds), about: ABOUT };
    }
    const seats = placesOf(assembly, holes);
    const thread = size ? sizeNamed(size) : sizeFor(seats, worlds, holes);
    if (!HEADS.includes(head)) {
        throw new PartsError(
            `--head is one of ${HEADS.join(", ")}, not ${head}`
        );
    }
    const screw = {
        vendor: "GENERIC",
        size: SIZES[thread],
        head: head.toUpperCase(),
        finish: "BLACK"
    };
    const nut: LibraryEntry = {
        part: NUT,
        choices: { vendor: "GENERIC", size: SIZES[thread], type: "NYLOCK" }
    };
    const radius = acrossThread(thread) / 2;
    const followed = seats.map((seat) => follow(seat, worlds, radius));
    const { under } = followed.find((each) => each.under) ?? {};
    if (under) {
        throw new PartsError(
            `${under.part.id} is on that face of ${holes}, so a screw's head can't go there. Name holes on the outside of the joint. NAME.back is their other side`
        );
    }
    const sold = lengthsOf(library, screw).filter(({ long }) => long <= most);
    const longest = sold.at(-1)?.long ?? 0;
    const nutModel = loader.modelOf(nut);
    if (!nutModel) throw new PartsError(`There's no lock nut for ${thread}`);
    const nutTall =
        nutModel.geometry.bounds[1][2] - nutModel.geometry.bounds[0][2];
    const groups = [
        ...Map.groupBy(followed, (seat) => alike(seat)).values()
    ].map((group) => ({
        seats: group,
        choices: choicesFor(group[0], { worlds, sold, nutTall, radius, units })
    }));
    const report = {
        holes,
        size: thread,
        joints: groups.map(({ seats: [seat, ...rest], choices }) => ({
            at: [seat, ...rest].map(({ reference }) => reference),
            through: seat.layers.map(({ world, from, to, isThreaded }) => ({
                part: world.part.id,
                from: length(from, units),
                thick: length(to - from, units),
                ...(isThreaded && { threaded: true })
            })),
            ...(seat.stop && {
                stopsAt: {
                    part: seat.stop.world.part.id,
                    after: length(seat.stop.at, units)
                }
            }),
            ...(seat.next && {
                gap: {
                    before: seat.next.world.part.id,
                    room: length(seat.next.room, units)
                }
            }),
            ways: choices.map(({ told }) => told),
            ...(!choices.length && { why: whyNot(seat, longest, units) })
        })),
        ...(seats.length > 1 && {
            farthestApart: length(farthest(seats), units)
        }),
        about: ABOUT
    };
    if (hold === undefined) return report;
    if (hold !== "nut" && hold !== "threads") {
        throw new PartsError(`--hold is nut or threads, not ${hold}`);
    }
    const there = followed.flatMap(({ fasteners }) => fasteners)[0];
    if (there) {
        throw new PartsError(
            `${there.part.id} is in ${holes} already. Take it out first`
        );
    }
    const entries: Record<string, object> = {};
    const text = readFileSync(path, "utf8");
    const { parts } = parse(text) as { parts: Record<string, object> };
    for (const { seats: group, choices } of groups) {
        const choice = choices.find(({ way }) => way === hold);
        if (!choice) {
            throw new PartsError(
                `${group[0].reference} can't be held by ${hold === "nut" ? "a nut" : hold}. Nothing was changed`
            );
        }
        const on = groups.length > 1 ? referencesTo(group) : holes;
        const isFree = (name: string) => !(name in parts || name in entries);
        const [screws, nuts] = freeNames(titleOf(holes), isFree);
        entries[screws] = {
            part: SCREW,
            choices: { ...screw, length: choice.option },
            on
        };
        if (hold === "nut") {
            entries[nuts] = { ...nut, ...nutPlace(group, on, units) };
        }
    }
    return { ...report, ...saved(loader, path, text, entries) };
}

/** Puts them in the file, unless that causes a new error. */
function saved(
    loader: Loader,
    path: string,
    text: string,
    entries: Record<string, object>
) {
    const known = new Set(check(loader.load(path)).findings.map(nameOf));
    try {
        const edits = Object.entries(entries).map(([name, to]) => ({
            at: ["parts", name],
            to
        }));
        writeFileSync(path, changed(text, edits));
        const problems: Finding[] = check(loader.load(path)).findings.filter(
            (finding) =>
                !known.has(nameOf(finding)) && finding.check !== "accept"
        );
        const isSaved = !problems.some(({ severity }) => severity === "error");
        if (!isSaved) writeFileSync(path, text);
        return {
            saved: isSaved,
            added: entries,
            ...(problems.length && { problems })
        };
    } catch (error) {
        writeFileSync(path, text);
        throw error;
    }
}

function worldsOf(assembly: Assembly): World[] {
    const at = assembly.placed("start");
    return assembly.parts.map((part, i) => worldOf(part, at[i]));
}

/** Every place a reference such as `Plate.mount` or `Plate#2.mount#1` names. */
function placesOf(assembly: Assembly, reference: string): Place[] {
    const [, name, copy, connector] =
        /^([^.#]+)(?:#(\d+))?\.(.+)$/.exec(reference) ?? [];
    const at = assembly.placed("start");
    const own = assembly.parts.flatMap((part, i) =>
        part.entry.id === name ? [{ part, at: at[i] }] : []
    );
    const chosen = copy ? own.slice(Number(copy) - 1, Number(copy)) : own;
    if (!connector || !chosen.length) {
        throw new PartsError(
            `Name a part's holes, such as "Side Plate.mount", not ${reference}`
        );
    }
    const isOne = /#-?\d+/.test(connector);
    return chosen.flatMap(({ part, at }, i) => {
        const which = copy ?? (own.length > 1 ? String(i + 1) : undefined);
        const from = which ? `${name}#${which}` : name;
        const frames = connectorOf(
            "It",
            reference,
            part.entry.connectors,
            connector
        );
        const backs = part.entry.connectors.get(
            `${connector.replace(/#-?\d+/, "")}.back`
        );
        return frames.map((inner, k) => {
            const back = backs?.find(
                (each) =>
                    Math.abs(dot(each.z, inner.z)) > PARALLEL &&
                    norm(
                        sub(
                            sub(each.origin, inner.origin),
                            scale(
                                inner.z,
                                dot(sub(each.origin, inner.origin), inner.z)
                            )
                        )
                    ) < ON_AXIS
            );
            return {
                part,
                depth: back && norm(sub(back.origin, inner.origin)),
                reference: `${from}.${connector}${isOne || frames.length === 1 ? "" : `#${k + 1}`}`,
                at: within(at, inner)
            };
        });
    });
}

/** What a screw this wide goes through from its seat, until there's nothing more or something's in the way. */
function follow(
    { reference, at, part, depth }: Place,
    worlds: readonly World[],
    radius: number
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
        const reached = last?.to ?? 0;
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

/** The same for holes that one length of screw suits. */
function alike({ layers, stop }: Seat): string {
    return JSON.stringify([
        layers.map(({ world, from, to, isThreaded }) => [
            world.part.entry.id,
            from.toFixed(1),
            to.toFixed(1),
            isThreaded
        ]),
        stop && [stop.world.part.entry.id, stop.at.toFixed(0)]
    ]);
}

function choicesFor(
    { at, layers, stop, fasteners }: Seat,
    {
        worlds,
        sold,
        nutTall,
        radius,
        units
    }: {
        worlds: readonly World[];
        sold: Sold[];
        nutTall: number;
        radius: number;
        units: Units;
    }
): Choice[] {
    const last = layers.at(-1);
    if (!last) return [];
    const furthest = stop?.at ?? Infinity;
    const threads = layers.find(({ isThreaded }) => isThreaded);
    if (threads) {
        const depth = Math.min(threads.to, furthest) - threads.from;
        const wanted = isNutStrip(threads.world)
            ? depth
            : Math.min(depth, 2 * radius * DEEP_ENOUGH);
        const upTo = (most: number) =>
            sold.filter(
                ({ long }) =>
                    long <= most && long - threads.from >= 2 * radius * 0.95
            );
        const clear = upTo(furthest - SHORT_OF);
        // One that only just reaches the end is better than none
        const able = clear.length ? clear : upTo(furthest + TOUCHING);
        const best =
            able.find(({ long }) => long >= threads.from + wanted - 0.05) ??
            able.at(-1);
        if (!best) return [];
        const engaged = Math.min(best.long, threads.to) - threads.from;
        return [
            {
                way: "threads",
                ...best,
                told: {
                    hold: "threads",
                    length: length(best.long, units),
                    into: threads.world.part.id,
                    uses: `${length(engaged, units)} of ${length(depth, units)}`
                }
            }
        ];
    }
    const behind = { ...at, z: scale(at.z, -1) };
    const around = [...layers.map(({ world }) => world), ...fasteners];
    if (furthest < last.to + nutTall) return [];
    const close = inNutsPlace(worlds, behind, last.to, radius, around);
    const best = sold.find(({ long }) => long >= last.to + nutTall);
    if (!best) return [];
    return [
        {
            way: "nut",
            ...best,
            told: {
                hold: "nut",
                length: length(best.long, units),
                behind: last.world.part.id,
                past: length(best.long - last.to - nutTall, units),
                ...(close && { closeTo: close.part.id })
            }
        }
    ];
}

/** Why no screw does. */
function whyNot({ layers, stop }: Seat, longest: number, units: Units): string {
    const last = layers.at(-1);
    if (!last) return "There's no hole here for a screw this size.";
    if (last.to + SHORT_OF > longest || !stop) {
        return `It takes one longer than ${length(longest, units)}, the longest sold with this head. Try another --head.`;
    }
    return `${labelOf(stop.world.part.id)} is in the way after ${length(stop.at, units)}.`;
}

interface Sold {
    option: string;
    long: number;
}

/** Every length a screw is sold in, shortest first. */
function lengthsOf(
    library: PartLibrary,
    choices: Record<string, string>
): Sold[] {
    const { open } = options(findPart(library, SCREW), choices);
    const sold = open.find(({ input }) => input === "length")?.options ?? {};
    return Object.keys(sold)
        .flatMap((option) => {
            const long = millimeters(option);
            return long === undefined ? [] : [{ option, long }];
        })
        .sort((a, b) => a.long - b.long);
}

function sizeNamed(name: string): Size {
    if (Object.hasOwn(SIZES, name)) return name as Size;
    throw new PartsError(
        `--size is one of ${Object.keys(SIZES).join(", ")}, not ${name}`
    );
}

/** The biggest screw that goes through the first hole. */
function sizeFor(
    [{ at }]: readonly Pick<Seat, "at">[],
    worlds: readonly World[],
    holes: string
): Size {
    const across = worlds.flatMap(({ part, holes: all }) =>
        part.model.fastener
            ? []
            : all.flatMap((hole) => {
                  const beside = besideAxis(hole, at.origin, scale(at.z, -1));
                  const isFirst =
                      beside !== undefined &&
                      beside.offset < ON_AXIS &&
                      Math.abs(beside.from) < TOUCHING &&
                      beside.to > TOUCHING;
                  return isFirst ? [hole.radius * 2] : [];
              })
    );
    const size = (Object.keys(SIZES) as Size[]).find((each) => {
        const wide = Math.min(...across) / acrossThread(each);
        return wide > 1 && wide < NOT_ITS_HOLE;
    });
    if (size) return size;
    throw new PartsError(
        `No screw here fits ${holes}. Name one with --size, such as "#10-32"`
    );
}

/** Where the nuts go: on the last part's own holes, so that they follow it, or else on the screws'. */
function nutPlace(
    seats: readonly Seat[],
    on: string | string[],
    units: Units
): object {
    const targets = seats.map(({ at, layers }) => {
        const { world, to } = layers.at(-1)!;
        const point = add(at.origin, scale(at.z, -to));
        for (const [name, frames] of world.part.entry.connectors) {
            const index = frames.findIndex((inner) => {
                const own = within(world.at, inner);
                return (
                    norm(sub(own.origin, point)) < ON_AXIS &&
                    dot(own.z, at.z) < -PARALLEL
                );
            });
            if (index < 0) continue;
            const { id } = world.part;
            return { id, name, index, count: frames.length };
        }
        return undefined;
    });
    const [first] = targets;
    const isWhole =
        first &&
        targets.length === first.count &&
        targets.every(
            (each) => each?.id === first.id && each.name === first.name
        );
    if (isWhole) return { on: `${first.id}.${first.name}` };
    if (targets.every((each) => each !== undefined)) {
        const each = targets.map(({ id, name, index, count }) =>
            count > 1 ? `${id}.${name}#${index + 1}` : `${id}.${name}`
        );
        return { on: each.length > 1 ? each : each[0] };
    }
    const grip = seats[0].layers.at(-1)!.to / MM_IN[units];
    return { on, at: [0, 0, -Number(grip.toFixed(4))], flip: true };
}

function referencesTo(seats: readonly Seat[]): string | string[] {
    const all = seats.map(({ reference }) => reference);
    return all.length > 1 ? all : all[0];
}

/** `Arm/Side Plate.mount#2` as people name parts: `Side Plate Mount`. */
function titleOf(holes: string): string {
    const [part, connector] = holes.split("/").at(-1)!.split(".");
    const words = connector
        .replace(/#-?\d+/, "")
        .replace(/([a-z])([A-Z\d])/g, "$1 $2")
        .replace(/^./, (letter) => letter.toUpperCase());
    return `${part.replace(/#(\d+)/, " $1")} ${words}`;
}

function freeNames(title: string, isFree: (name: string) => boolean) {
    for (let count = 1; ; count++) {
        const end = count > 1 ? ` ${count}` : "";
        const names = [`${title} Screws${end}`, `${title} Nuts${end}`];
        if (names.every(isFree)) return names;
    }
}

function farthest(seats: readonly Pick<Seat, "at">[]): number {
    return Math.max(
        ...seats.flatMap((a) =>
            seats.map((b) => norm(sub(a.at.origin, b.at.origin)))
        )
    );
}

/** Sets of holes in the team's own parts that line up with another part's, with no screw in them yet. */
function openHoles(assembly: Assembly, worlds: readonly World[]): object[] {
    const found = new Map<string, { from: string[]; joins: string[] }>();
    const seen = new Set<string>();
    for (const {
        part: { entry }
    } of worlds) {
        if (seen.has(entry.id)) continue;
        seen.add(entry.id);
        if (!("shape" in entry.entry) || entry.entry.shape !== "plate") {
            continue;
        }
        for (const name of Object.keys(entry.entry.holes ?? {})) {
            for (const side of [name, `${name}.back`]) {
                const holes = `${entry.id}.${side}`;
                if (!entry.connectors.has(side)) continue;
                const places = placesOf(assembly, holes);
                let size: Size;
                try {
                    size = sizeFor(places, worlds, holes);
                } catch {
                    continue;
                }
                const seats = places.map((each) =>
                    follow(each, worlds, acrossThread(size) / 2)
                );
                const joins = new Set(
                    seats.flatMap(({ layers }) =>
                        layers.map(({ world }) => world.part.id)
                    )
                );
                const isOpen = seats.every(
                    ({ fasteners, under, layers }) =>
                        !fasteners.length &&
                        !under &&
                        // Its own copies are other places, not joints
                        new Set(layers.map(({ world }) => world)).size > 1
                );
                if (!isOpen) continue;
                const points = seats.map(({ at: { origin, z } }) =>
                    // The same from either side
                    origin.map((v, i) => (v * (1 - z[i] ** 2)).toFixed(0))
                );
                const key = JSON.stringify([[...joins].sort(), points.sort()]);
                const same = found.get(key) ?? { from: [], joins: [...joins] };
                same.from.push(holes);
                found.set(key, same);
            }
        }
    }
    return [...found.values()];
}
