import { readFileSync, writeFileSync } from "node:fs";
import { PartsError } from "../library.ts";
import { changeTo } from "./changes.ts";
import type { Units } from "./file.ts";
import { changed } from "./fix.ts";
import {
    add,
    dot,
    norm,
    pointFrom,
    scale,
    sub,
    unit,
    type Vec3
} from "./frames.ts";
import { type Assembly, type Loader, withoutPieces } from "./load.ts";
import type { Change } from "./report.ts";
import { isShaft } from "./shaft-slide.ts";
import { MM_IN } from "./shapes.ts";
import {
    isBearing,
    length,
    near,
    PARALLEL,
    type World,
    worldOf
} from "./world.ts";

/** How far out from an axle's corners the bore of what's on it can be, in millimeters. */
const BESIDE = 1.5;
/** The most of a turn a part can leave open and still be around an axle, in radians. */
const MOST_OPEN = 2.5;
/** How far past an axle's ends to look for what holds them, in millimeters. */
const PAST_END = 6;
/** The library's own spacers. */
const SOLD = /^(shaftSpacers|spacers|customSpacers|spacerStock)\/(?!standoff)/;
/** The least room between two parts worth filling, in millimeters. */
const LEAST_GAP = 0.25;
/** The most room beside a spacer that still counts as filled, in millimeters: 1/32 in. */
const LOOSE = 0.8;
/** The room `--fill` leaves beside a spacer, so that it goes in, in millimeters. */
const TO_FIT = 0.1;
/** How far off one line two things on an axle can be, in millimeters. */
const SAME_AXIS = 0.5;

/** A shaft, or a screw that something turns on. */
interface Axle {
    world: World;
    start: Vec3;
    z: Vec3;
    /** To its corners, if it's a hex. */
    radius: number;
    long: number;
}

/** A part on an axle, and where along it it starts and ends. */
export interface Row {
    world: World;
    from: number;
    to: number;
    isSpacer: boolean;
}

/** From one part that isn't a spacer to the next. */
interface Space {
    before: Row;
    after: Row;
    room: number;
    spacers: Row[];
    /** What the spacers leave. Less than none is how much too long they are. */
    left: number;
}

interface Layout {
    axle: Axle;
    rows: Row[];
    spaces: Space[];
}

interface Resized {
    spacer: string;
    was: string;
    now: string;
}

/** What's on each shaft from its start to its end, and the room between that spacers have to fill. */
export function shaftLayouts(whole: Assembly, only?: string) {
    const { units } = whole.file;
    return {
        shafts: layoutsOf(whole, only).map((layout) => told(layout, units)),
        about: "What's on each shaft in order, measured from its start. Bearings, and gears and pulleys that line up with another shaft's, decide where things go, and spacers fill the room left. Settle the order first: what carries the most load goes beside a bearing. A little room should be left, so that tightening the ends doesn't squeeze the bearings."
    };
}

/** Makes each spacer on a shaft as long as its room, in the file, and puts back what doesn't come out right. */
export function fillShaft(loader: Loader, path: string, only?: string) {
    if (only === undefined) {
        throw new PartsError("Name the shaft to fill, as `shafts` lists it");
    }
    const assembly = loader.load(path);
    const { units } = assembly.file;
    const files = new Map([
        ["", path],
        ...assembly.assemblies.map(({ id, path }) => [`${id}/`, path] as const)
    ]);
    const layouts = layoutsOf(assembly, only);
    // Without what holds the shaft, a spacer would fill the bearing's room too
    const isHeld = layouts.every(({ rows }) =>
        rows.some(({ world }) => isBearing(world.part))
    );
    if (!isHeld) {
        throw new PartsError(
            `Nothing in this file holds ${only} in a bearing, so its spacers' room isn't known. Use the file of the assembly that has its bearings`
        );
    }
    const { changes, resized, notFilled } = fillsFor(layouts, units);
    if (!changes.length) {
        return { resized, notFilled, ...shaftLayouts(assembly, only) };
    }
    const originals = new Map(
        changes.map(({ folder }) => {
            const file = files.get(folder)!;
            return [file, readFileSync(file, "utf8")];
        })
    );
    const putBack = () =>
        originals.forEach((text, file) => writeFileSync(file, text));
    try {
        for (const [file, text] of originals) {
            const own = changes.filter(
                ({ folder }) => files.get(folder) === file
            );
            writeFileSync(file, changed(text, own));
        }
        const after = loader.load(path);
        const isFilled = layoutsOf(after, only).every(({ spaces }) =>
            spaces.every(
                (space) =>
                    !isOff(space) ||
                    space.spacers.some(({ world }) =>
                        notFilled.includes(world.part.id)
                    )
            )
        );
        if (isFilled) {
            return { resized, notFilled, ...shaftLayouts(after, only) };
        }
    } catch (error) {
        putBack();
        throw error;
    }
    putBack();
    return {
        resized: [],
        notFilled: [...resized.map(({ spacer }) => spacer), ...notFilled],
        ...shaftLayouts(assembly, only)
    };
}

function isOff({ spacers, left }: Space): boolean {
    return spacers.length > 0 && (left < -0.01 || left > LOOSE);
}

/** One change for each spacer's entry, whose copies all have to need the same. */
function fillsFor(layouts: readonly Layout[], units: Units) {
    const inMm = MM_IN[units];
    const wanted = layouts.flatMap(({ axle, spaces }) =>
        spaces.filter(isOff).map(({ before, after, spacers, left }) => {
            // The longest takes up the difference, and those past it move along
            const longest = spacers.reduce((most, row) =>
                row.to - row.from > most.to - most.from ? row : most
            );
            const others = spacers.filter((row) => row !== longest);
            const { length: count } = spacers;
            return { axle, before, after, others, longest, left, count };
        })
    );
    const changes: Change[] = [];
    const resized: Resized[] = [];
    const notFilled: string[] = [];
    const byEntry = Map.groupBy(
        wanted,
        ({ longest }) => longest.world.part.entry
    );
    for (const [entry, some] of byEntry) {
        const { entry: fields } = entry;
        const ids = some.map(({ longest }) => longest.world.part.id);
        const fits = some.map(({ axle, before, after, longest, count }) => {
            const from = before.to + TO_FIT / 2;
            const to = after.from - TO_FIT / 2;
            const way = Math.sign(dot(longest.world.at.z, axle.z));
            const shift = way > 0 ? from - longest.from : longest.to - to;
            return { long: to - from, shift, isAlone: count === 1 };
        });
        const [{ long, shift, isAlone }] = fits;
        const isSame = fits.every(
            (fit) =>
                Math.abs(fit.long - long) < 0.02 &&
                Math.abs(fit.shift - shift) < 0.02
        );
        const copies = layouts.flatMap(({ rows }) =>
            rows.filter(({ world }) => world.part.entry === entry)
        );
        const isPlain =
            "shape" in fields &&
            fields.shape === "shaft" &&
            fields.by === undefined;
        if (
            !isPlain ||
            !isAlone ||
            !isSame ||
            long < LEAST_GAP ||
            copies.length !== some.length
        ) {
            notFilled.push(...ids);
            continue;
        }
        const { part } = some[0].longest.world;
        const own = scale(
            unit(fields.zAxis ?? [0, 0, 1]),
            fields.flip ? -1 : 1
        );
        const at = add(fields.at ?? [0, 0, 0], scale(own, shift / inMm)).map(
            (value) => tidy(value, units)
        );
        changes.push(changeTo(part, ["length"], tidy(long / inMm, units)));
        const { at: before } = fields;
        if (before) {
            at.forEach((value, i) => {
                if (value !== before[i]) {
                    changes.push(changeTo(part, ["at", i], value));
                }
            });
        } else {
            changes.push(changeTo(part, ["at"], at));
        }
        resized.push({
            spacer: entry.id,
            was: length(fields.length * inMm, units),
            now: length(long, units)
        });
    }
    return { changes, resized, notFilled };
}

export function tidy(value: number, units: Units): number {
    return Number(value.toFixed(units === "in" ? 4 : 2)) + 0;
}

function told({ axle, rows, spaces }: Layout, units: Units) {
    const inside = rows.filter(({ world }) => !world.part.model.fastener);
    const from = Math.min(...inside.map((row) => row.from));
    const to = Math.max(...inside.map((row) => row.to));
    return {
        shaft: axle.world.part.id,
        length: length(axle.long, units),
        ...(inside.length > 0 && {
            flushLength: length(to - from, units),
            pastStart: length(from, units),
            pastEnd: length(axle.long - to, units)
        }),
        order: rows.map(({ world, from, to, isSpacer }) => ({
            part: world.part.id,
            from: length(from, units),
            to: length(to, units),
            ...(isBearing(world.part) && { isBearing: true }),
            ...(isSpacer && { isSpacer })
        })),
        spaces: spaces.map(({ before, after, room, spacers, left }) => ({
            between: [before.world.part.id, after.world.part.id],
            from: length(before.to, units),
            room: length(room, units),
            spacers: spacers.map(({ world }) => world.part.id),
            left: length(left, units)
        }))
    };
}

function layoutsOf(whole: Assembly, only?: string): Layout[] {
    const assembly = withoutPieces(whole);
    const at = assembly.placed("start");
    const worlds = assembly.parts.map((part, i) => worldOf(part, at[i]));
    const axles = worlds.flatMap(axleOf);
    const spacers = new Set(worlds.filter((world) => isSpacer(world, axles)));
    const found = axles
        .filter(({ world }) => {
            const { id, entry } = world.part;
            return only === undefined
                ? !spacers.has(world)
                : id === only || entry.id === only;
        })
        .map((axle): Layout => {
            const rows = rowsOn(axle, worlds, spacers);
            return { axle, rows, spaces: spacesIn(rows) };
        });
    if (only !== undefined && !found.length) {
        throw new PartsError(`There's no shaft or screw named ${only}`);
    }
    // A screw is only an axle if something turns on it
    return found.filter(
        ({ axle, rows }) =>
            only !== undefined ||
            (isShaft(axle.world)
                ? rows.filter(
                      ({ from, to }) =>
                          from + to > 0 && from + to < 2 * axle.long
                  ).length > 1
                : rows.some(({ world }) => isBearing(world.part)))
    );
}

/** The one shaft or screw with a name. */
export function axleNamed(worlds: readonly World[], name: string): Axle {
    const found = worlds
        .filter(({ part }) => part.id === name || part.entry.id === name)
        .flatMap(axleOf);
    if (found.length === 1) return found[0];
    throw new PartsError(
        found.length
            ? `There are ${found.length} of ${name}. Name one, as ${name}#1`
            : `There's no shaft or screw named ${name}`
    );
}

function axleOf(world: World): Axle[] {
    const { model } = world.part;
    if (isShaft(world)) {
        const { triangles } = model.geometry.mesh;
        let radius = 0;
        for (let i = 0; i < triangles.length; i += 3) {
            radius = Math.max(
                radius,
                Math.hypot(triangles[i], triangles[i + 1])
            );
        }
        const long = model.geometry.bounds[1][2];
        return [{ world, start: world.at.origin, z: world.at.z, radius, long }];
    }
    if (model.fastener !== "screw" || !world.shanks.length) return [];
    const longOf = ({ start, end }: World["shanks"][number]) =>
        norm(sub(end, start));
    const [shank] = world.shanks.toSorted((a, b) => longOf(b) - longOf(a));
    const long = longOf(shank);
    const z = unit(sub(shank.end, shank.start));
    return [{ world, start: shank.start, z, radius: shank.radius, long }];
}

function rowsOn(
    axle: Axle,
    worlds: readonly World[],
    spacers: ReadonlySet<World>
): Row[] {
    const box = grown(axle.world);
    return worlds
        .flatMap((world): Row[] => {
            // A screw goes into the shaft, or beside it
            if (world === axle.world) return [];
            if (world.part.model.fastener === "screw") return [];
            if (!near(world, box)) return [];
            const row = rowOn(axle, world);
            const isPast =
                row &&
                (row.to <= -PAST_END || row.from >= axle.long + PAST_END);
            return row && !isPast
                ? [{ ...row, isSpacer: spacers.has(world) }]
                : [];
        })
        .sort((a, b) => a.from + a.to - b.from - b.to);
}

/** Where a part is along an axle, if it goes around it. */
export function rowOn(
    { world: axle, start, z, radius }: Axle,
    world: World
): Row | undefined {
    const x = unit(sub(axle.at.x, scale(z, dot(axle.at.x, z))));
    const y: Vec3 = [
        z[1] * x[2] - z[2] * x[1],
        z[2] * x[0] - z[0] * x[2],
        z[0] * x[1] - z[1] * x[0]
    ];
    const { triangles } = world.part.model.geometry.mesh;
    let from = Infinity;
    let to = -Infinity;
    const angles: number[] = [];
    for (let i = 0; i < triangles.length; i += 3) {
        const p = sub(
            pointFrom(world.at, [
                triangles[i],
                triangles[i + 1],
                triangles[i + 2]
            ]),
            start
        );
        const along = dot(p, z);
        const out = sub(p, scale(z, along));
        if (norm(out) > radius + BESIDE) continue;
        from = Math.min(from, along);
        to = Math.max(to, along);
        angles.push(Math.atan2(dot(out, y), dot(out, x)));
    }
    return isAllAround(angles)
        ? { world, from, to, isSpacer: false }
        : undefined;
}

function spacesIn(rows: readonly Row[]): Space[] {
    const spaces: Space[] = [];
    let before: Row | undefined;
    let spacers: Row[] = [];
    for (const row of rows) {
        if (row.isSpacer) {
            spacers.push(row);
            continue;
        }
        // Inside what's before it, such as a bearing in a hub
        if (before && row.to <= before.to) continue;
        if (before) {
            const room = row.from - before.to;
            const filled = spacers.reduce(
                (sum, { from, to }) => sum + to - from,
                0
            );
            if (room > LEAST_GAP || spacers.length) {
                const left = room - filled;
                spaces.push({ before, after: row, room, spacers, left });
            }
        }
        before = row;
        spacers = [];
    }
    return spaces;
}

/** Whether points go around an axle: a part beside it is only on one side. */
function isAllAround(angles: number[]): boolean {
    if (angles.length < 3) return false;
    angles.sort((a, b) => a - b);
    const over = angles[0] + 2 * Math.PI - angles.at(-1)!;
    return angles.every(
        (angle, i) => (i ? angle - angles[i - 1] : over) < MOST_OPEN
    );
}

/** Its box, with room for what holds its ends. */
function grown({ box: [least, most] }: World): Pick<World, "box"> {
    return {
        box: [
            [least[0] - PAST_END, least[1] - PAST_END, least[2] - PAST_END],
            [most[0] + PAST_END, most[1] + PAST_END, most[2] + PAST_END]
        ]
    };
}

/** One sold as a spacer, or a round tube with a shaft or a screw through it. */
function isSpacer(world: World, axles: readonly Axle[]): boolean {
    const { part, at, holes } = world;
    if (SOLD.test(part.model.part ?? "")) return true;
    const { entry } = part.entry;
    if (!("shape" in entry) || entry.shape !== "shaft" || entry.moves) {
        return false;
    }
    if (!holes.length) return false;
    const long = part.model.geometry.bounds[1][2];
    const bore = Math.max(...holes.map(({ radius }) => radius));
    const middle = add(at.origin, scale(at.z, long / 2));
    return axles.some((axle) => {
        if (axle.world === world || axle.radius > bore + 0.1) return false;
        if (Math.abs(dot(axle.z, at.z)) < PARALLEL) return false;
        const away = sub(middle, axle.start);
        const along = dot(away, axle.z);
        return (
            along > 0 &&
            along < axle.long &&
            norm(sub(away, scale(axle.z, along))) < SAME_AXIS
        );
    });
}
