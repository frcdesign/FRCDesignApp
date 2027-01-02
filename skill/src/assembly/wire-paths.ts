/**
 * Paths that wires share, drawn once as a few points. Where their zip ties go, how wide each is and which way each wire
 * goes are worked out from them, every time the assembly is read.
 */
import { PartsError } from "../library.ts";
import { contactOf, isCable, widthOf, wirePlaces } from "./cables.ts";
import { isLink } from "./energy-chains.ts";
import {
    type AssemblyFile,
    type Cable,
    FINDS_WAY,
    type PartEntry,
    type Units,
    type WirePath
} from "./file.ts";
import { type FlatSide, flatSideOf, type Rib } from "./flat-side.ts";
import {
    add,
    cross,
    directionFrom,
    dot,
    type Frame,
    norm,
    pointFrom,
    scale,
    sub,
    unit,
    type Vec3
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { framesOf, type Held } from "./motion.ts";
import { eachFile } from "./names.ts";
import type { Operations, Wire } from "./operations.ts";
import { Room } from "./room.ts";
import { MM_IN } from "./shapes.ts";

type Point = [number, number];
type Joint = number | undefined;
type On = Extract<PartEntry, { shape: "plate" | "tube" }>;
type Ties = NonNullable<On["ties"]>;
type Connectors = NonNullable<PartEntry["connectors"]>;

/** What its paths add to one file: zip ties by what they're on, and where each wire goes. */
export interface Wired {
    ties: Map<string, Ties>;
    /** Its zip ties on what it doesn't drill: around a rib, or only around its wires. */
    bands: Map<string, Connectors>;
    through: Map<string, string[]>;
}

/** A path as it came out. */
export interface WirePathPlace {
    id: string;
    /** What its line is on, where it's drawn on something, and which side. */
    on?: { part: string } & Pick<WirePath, "face" | "under">;
    /** In the axes of what it's on, or the robot's, in millimeters. */
    line: Vec3[];
    /** What's through it, in order. */
    places: string[];
    wires: string[];
}

/** A wire that no path takes all the way, and the end that none comes near, if that's why. */
export interface Unreached {
    id: string;
    end?: "from" | "to";
}

export interface WirePaths {
    paths: WirePathPlace[];
    unreached: Unreached[];
}

const INCH = 25.4;
/** Between one zip tie and the next along a path, at most and at least, in millimeters. */
const MOST_SPAN = 4.5 * INCH;
const LEAST_SPAN = 1.5 * INCH;
/** The same at least, for how far a wire bends. */
const SPAN_FOR_BEND = 2.2;
/** From a tie to where paths meet, and to a hole that wires have to come straight out of. */
const TO_JOIN = 0.8 * INCH;
const TO_HOLE = 1.7 * INCH;
const TO_END = 0.15 * INCH;
/** From a tie to something higher, for how much higher that is. */
const PER_CLIMB = 2.2;
/** What a path's corners are rounded to, or as much as there's room for. */
const CORNER = 1.2 * INCH;
const CORNER_PIECES = 8;
/** How near another path one has to end to join it. */
const JOINS = 0.3 * INCH;
/** Something a path goes through is on its way while it's no higher off what the path is on. */
const LOW = 1.5 * INCH;
/** How far a wire goes by itself from a path to what it's for. */
const REACH = 6 * INCH;
const DIAMETER = 0.19 * INCH;
/** A hole's, where its file doesn't say. */
const SCREW = 0.2;
/** Between wires, and how much wider a tie is than what's in it. */
const GAP = 0.3;
const SPARE = 0.1 * INCH;
const LEAST_ACROSS = 0.35 * INCH;
/** How wide wires are together in a hole, for their widths squared. */
const PACKED = 1.2;
/** How wide a bundle is at most, for its wires' widths squared. */
const BUNDLED = 2.1;
/** How far along its path a tie is moved to where its holes are clear, and how clear that is. */
const MOVES = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1].map(
    (each) => each * INCH
);
const CLEAR = 2.5;
/** How far along its path a tie is moved to a rib, and how far each time. */
const TO_RIB = 1.4 * INCH;
const RIB_STEP = 1.5;
/** From the middle of a tie's hole to the plate's edge. */
const EDGE = 0.25 * INCH;

/** What each inch off the paths counts as, and each radian a wire turns. */
const OFF_PATH = 2.5;
const PER_TURN = 1.2;
/** What a bend with no room, turning back, or going through something counts as, in inches. */
const AWFUL = 15;
const TURNS_BACK = 2.6;
/** How much room a bend needs, for how far the wire bends and turns: between ties, and by a terminal. */
const TIED_ROOM = 1.15;
const FREE_ROOM = 2;
/** Further than this, a wire goes straight to its other end only where no path takes it. */
const DIRECT = 3 * INCH;
/** How near something it ends in a wire may be, in millimeters, and how far into something else, for how thick it is. */
const BY_END = INCH;
const INSIDE = 0.45;
/** Between the points it's looked at, no more than what it goes through is thick. */
const LOOK = 3;
/** How many ways a wire is tried. */
const TRIES = 8;

interface Surface {
    part: Part;
    /** None for an imported part, which isn't drilled. */
    entry?: On;
    flat?: FlatSide;
    joint: Joint;
    /** The part's own axes. */
    at: Frame;
    /** Names it: the part and its side. */
    key: string;
    face?: WirePath["face"];
    under?: boolean;
    /** Where its `[0, 0]` is, which way it faces, and its two axes, in the part's. */
    origin: Vec3;
    out: Vec3;
    u: Vec3;
    v: Vec3;
    /** A plate's. */
    thickness?: number;
}

/** Something a path goes through by name. */
interface Place {
    name: string;
    at: Vec3;
    /** The line a wire runs along there. */
    way: Vec3;
    /** What it lies on faces this way. */
    up?: Vec3;
    joint: Joint;
    /** A hole's, in millimeters. */
    opening?: number;
}

type Places = ReturnType<typeof wirePlaces>;
type HeldAt = (from: string, folder: string, reference: string) => Held[];

/** Somewhere along a path: a tie, something it goes through, or where another path joins. */
interface Stop extends Omit<Place, "name"> {
    path: LaidPath;
    kind: "tie" | "place" | "join";
    /** What a wire names to go through it. */
    name?: string;
    /** How far along its path it is. */
    along: number;
    /** Which of the path's spots it is, where it's one. */
    spot?: number;
    /** What a tie that isn't through holes goes around. */
    rib?: Rib;
    next: { to: Stop; by: number }[];
}

interface LaidPath {
    id: string;
    name: string;
    path: WirePath;
    surface?: Surface;
    line: Point[];
    /** How far along the line each of its points is. */
    far: number[];
    stops: Stop[];
    wires: Set<string>;
}

interface Hole {
    at: Point;
    radius: number;
}

interface Routed {
    id: string;
    folder: string;
    cable: Cable;
    wire: Wire;
    from: WireEnd;
    to: WireEnd;
}

interface WireEnd {
    at: Vec3;
    /** The way the wire goes there. */
    along: Vec3;
    joint: Joint;
}

/** Whether a wire goes on by itself to the first thing it's through. */
function findsWay({ through }: Cable): boolean {
    return through?.[0] === FINDS_WAY;
}

/** What a wire is through by name. */
function namedThrough(cable: Cable): string[] {
    const { through = [] } = cable;
    return findsWay(cable) ? through.slice(1) : through;
}

export function hasWirePaths(
    assembly: Pick<Assembly, "file" | "assemblies">
): boolean {
    return eachFile(assembly).some(
        ({ file }) =>
            file.wirePaths ?? Object.values(file.cables ?? {}).some(findsWay)
    );
}

/**
 * Where everything on an assembly's paths goes, given it with none of its wires drawn: what each file gains by its
 * folder, and how its paths came out.
 */
export function wirePathsOf(
    assembly: Assembly,
    heldAt: HeldAt,
    operations: Operations
): WirePaths & { wired: Map<string, Wired> } {
    const files = eachFile(assembly);
    const places = wirePlaces(files, heldAt, assembly.positionIn("start"));
    const laid = files.flatMap(({ file, folder }) =>
        Object.entries(file.wirePaths ?? {}).map(([name, path]) =>
            layPath(assembly, places, {
                name,
                folder,
                path,
                units: file.units
            })
        )
    );
    const wires = files.flatMap(({ file, folder }) =>
        Object.entries(file.cables ?? {}).flatMap(([name, cable]) =>
            !findsWay(cable) &&
            (cable.through ||
                !cable.to ||
                !laid.some(({ stops, surface }) =>
                    [surface?.part.id, ...stops.map(({ name }) => name)].some(
                        (name) => name?.startsWith(folder)
                    )
                ))
                ? []
                : [wireIn(assembly, places, operations, folder, name, cable)]
        )
    );
    joinPlaces(laid);
    for (const path of laid) joinTo(path, laid);
    for (const path of laid) tieDown(path, wires);
    checkOwnNames(laid);

    const on = new Set(laid.flatMap(({ surface }) => surface?.part.id ?? []));
    const room = new Room(assembly, ({ id }) => on.has(id));
    const loads = new Map<string, Wire[]>();
    for (const { file, folder } of files) {
        for (const cable of Object.values(file.cables ?? {})) {
            for (const name of namedThrough(cable)) {
                const load = loads.get(folder + name) ?? [];
                loads.set(folder + name, [...load, wireOf(cable, operations)]);
            }
        }
    }
    const wired = new Map<string, Wired>();
    const wiredIn = (folder: string) => {
        const found = wired.get(folder) ?? {
            ties: new Map<string, Ties>(),
            bands: new Map<string, Connectors>(),
            through: new Map<string, string[]>()
        };
        wired.set(folder, found);
        return found;
    };
    const unreached: Unreached[] = [];
    const stops = laid.flatMap((path) => path.stops);
    const kept = new Set(laid.flatMap(({ path }) => path.for ?? []));
    // The thickest first and then the longest, as they have the fewest ways to go
    const inOrder = wires.toSorted(
        (a, b) =>
            b.wire.conductor - a.wire.conductor ||
            norm(sub(b.from.at, b.to.at)) - norm(sub(a.from.at, a.to.at))
    );
    for (const wire of inOrder) {
        const canUse = (stop: Stop) =>
            stop.kind !== "join" &&
            stop.name!.startsWith(wire.folder) &&
            (stop.path.path.for?.includes(wire.cable.wire) ??
                !kept.has(wire.cable.wire)) &&
            fits(stop, wire.wire, loads.get(stop.name!) ?? []);
        const way = roomyWay(
            wire,
            stops.filter(canUse),
            canUse,
            room,
            operations
        );
        const named = namedThrough(wire.cable);
        const setThrough = (names: readonly string[]) =>
            wiredIn(wire.folder).through.set(
                wire.id.slice(wire.folder.length),
                names
                    .map((name) => name.slice(wire.folder.length))
                    .filter((name) => !named.includes(name))
                    .concat(named)
            );
        if (!way) {
            if (named.length) setThrough([]);
            unreached.push({
                id: wire.id,
                end: (["from", "to"] as const).find(
                    (end) =>
                        !stops.some(
                            (stop) => canUse(stop) && isInReach(wire[end], stop)
                        )
                )
            });
            continue;
        }
        const names = [...new Set(way.map(({ name }) => name!))];
        setThrough(names);
        for (const stop of way) stop.path.wires.add(wire.id);
        for (const name of names) {
            loads.set(name, [...(loads.get(name) ?? []), wire.wire]);
        }
    }

    const drilled = new Map<string, Hole[]>();
    for (const stop of stops) {
        const load = stop.kind === "tie" && loads.get(stop.name!);
        if (!load) continue;
        const { surface } = stop.path;
        const { part, key, face, under, flat } = surface!;
        if (flat) {
            const { bands } = wiredIn(part.entry.folder);
            const name = part.entry.id.slice(part.entry.folder.length);
            bands.set(name, {
                ...bands.get(name),
                [stop.name!.slice(part.entry.id.length + 1)]: bandAt(stop, flat)
            });
            continue;
        }
        const across = Math.max(bundled(load) + SPARE, LEAST_ACROSS);
        const taken = drilled.get(key) ?? holesOn(surface!);
        const { at, angle, holes } = clearPlace(stop, across, taken, room);
        drilled.set(key, [...taken, ...holes]);
        const mm = MM_IN[part.entry.units];
        const rounded = (value: number, places = 3) =>
            Number(value.toFixed(places)) + 0;
        const { ties } = wiredIn(part.entry.folder);
        const name = part.entry.id.slice(part.entry.folder.length);
        ties.set(name, {
            ...ties.get(name),
            [stop.name!.slice(part.entry.id.length + 1)]: {
                at: [
                    [
                        rounded(at[0] / mm),
                        rounded(at[1] / mm),
                        rounded((angle * 180) / Math.PI, 1)
                    ]
                ],
                across: rounded(across / mm),
                diameter: rounded(DIAMETER / mm),
                ...(face && { face }),
                ...(under && { under })
            }
        });
    }
    return {
        wired,
        unreached,
        paths: laid.map(({ id, surface, line, stops, wires }) => ({
            id,
            on: surface && {
                part: surface.part.id,
                face: surface.face,
                under: surface.under
            },
            line: surface
                ? line.map((point) => ownPointOn(surface, point))
                : stops.map(({ at }) => at),
            places: [
                ...new Set(
                    stops.flatMap(({ name }) =>
                        name && loads.has(name) ? [name] : []
                    )
                )
            ],
            wires: [...wires]
        }))
    };
}

/** A file with what its paths add to it. */
export function withWirePaths(
    file: AssemblyFile,
    { ties, bands, through }: Wired
): AssemblyFile {
    const parts = { ...file.parts };
    for (const [name, added] of bands) {
        const entry = parts[name];
        parts[name] = {
            ...entry,
            connectors: { ...entry.connectors, ...added }
        };
    }
    for (const [name, added] of ties) {
        const entry = parts[name] as On;
        parts[name] = { ...entry, ties: { ...entry.ties, ...added } } as On;
    }
    const cables = { ...file.cables };
    for (const [name, places] of through) {
        cables[name] = { ...cables[name], through: places };
    }
    return { ...file, parts, ...(file.cables && { cables }) };
}

/** Widens the ties that paths made and hold more than they were made for. Whether there were any. */
export function widenTies(
    wired: ReadonlyMap<string, Wired>,
    { parts }: Pick<Assembly, "parts">
): boolean {
    let isWider = false;
    for (const part of parts) {
        if (!isCable(part) || part.stretch) continue;
        for (const { tie, width } of part.cable.crowded) {
            const [id, name] = tie.split(/[.#]/);
            const slash = id.lastIndexOf("/") + 1;
            const made = wired.get(id.slice(0, slash))?.ties;
            const own = made?.get(id.slice(slash))?.[name];
            if (!own) continue;
            const mm = parts.find((each) => each.id === id)!.entry.units;
            own.across = Number(((width + SPARE / 2) / MM_IN[mm]).toFixed(3));
            isWider = true;
        }
    }
    return isWider;
}

/** With only the conductor it's for, where it's for one. */
function wireOf({ wire, gauge, conductor }: Cable, operations: Operations) {
    const pair = operations.wire(wire, gauge);
    return conductor ? { ...pair, colors: pair.colors.slice(0, 1) } : pair;
}

function wireIn(
    { assemblies, file: top }: Assembly,
    places: Places,
    operations: Operations,
    folder: string,
    name: string,
    cable: Cable
): Routed {
    const id = folder + name;
    const at = (own: string, folder: string, cable: Cable, to: string) => {
        const { held, at } = places.endAt(own, folder, cable.conductor, to);
        return { at: at.origin, along: at.z, joint: held[0].joint };
    };
    const into = cable.to?.endsWith(".joint") && cable.to.slice(0, -6);
    const wire = wireOf(cable, operations);
    const from = at(id, folder, cable, cable.from);
    if (findsWay(cable)) {
        const [next, after] = namedThrough(cable);
        const held = places.oneAt(id, folder, next);
        const { origin, x, z } = places.frameOf(held);
        const isHole = places.openingOf(folder + next) !== undefined;
        const run = isHole ? z : x;
        const then =
            after && places.frameOf(places.oneAt(id, folder, after)).origin;
        const isBack = then && dot(run, sub(then, origin)) < 0;
        const to = {
            at: isHole
                ? origin
                : add(origin, scale(z, wire.conductor / 2 + GAP)),
            along: isBack ? run : scale(run, -1),
            joint: held.joint
        };
        return { id, folder, cable, wire, from, to };
    }
    if (!into) {
        return {
            id,
            folder,
            cable,
            wire,
            from,
            to: at(id, folder, cable, cable.to!)
        };
    }
    // Where the other wire leaves the joint: as far past its last tie as it says
    const slash = (folder + into).lastIndexOf("/") + 1;
    const inner = (folder + into).slice(0, slash);
    const file =
        inner === ""
            ? top
            : assemblies.find(({ id }) => `${id}/` === inner)?.file;
    const other = file?.cables?.[(folder + into).slice(slash)];
    if (!other) {
        throw new PartsError(
            `${id} plugs into ${cable.to}, but ${folder + into} is no wire that ends in a joint`
        );
    }
    const leaves = at(folder + into, inner, other, other.from);
    const through = namedThrough(other);
    const last = through.at(-1);
    let joint = {
        at: leaves.at,
        way: leaves.along,
        up: [0, 0, 1] as Vec3,
        joint: leaves.joint
    };
    if (last) {
        const held = places.oneAt(folder + into, inner, last);
        const tie = places.frameOf(held);
        const isHole = places.openingOf(inner + last) !== undefined;
        const run = isHole ? tie.z : tie.x;
        const before = through.at(-2);
        const came = before
            ? places.frameOf(places.oneAt(folder + into, inner, before)).origin
            : leaves.at;
        const isOnly = findsWay(other) && !before;
        const sign = isOnly
            ? 1
            : Math.sign(dot(run, sub(tie.origin, came))) || 1;
        joint = {
            at: isHole
                ? tie.origin
                : add(tie.origin, scale(tie.z, wire.conductor / 2 + GAP)),
            way: scale(run, sign),
            up: isHole ? [0, 0, 1] : tie.z,
            joint: held.joint
        };
    }
    const slack = (other.slack ?? 2) * MM_IN[file.units];
    // In the back of its own half
    const side = scale(joint.way, cable.beside ? -1 : 1);
    return {
        id,
        folder,
        cable,
        wire,
        from,
        to: {
            at: add(
                add(joint.at, scale(joint.way, slack)),
                contactOf(other, cable, joint.way, joint.up)
            ),
            along: side,
            joint: joint.joint
        }
    };
}

/** What a path is on, and how its `[x, y]` is laid out there. */
function surfaceOf(
    { parts, places, placed }: Assembly,
    id: string,
    folder: string,
    { on, face, under }: WirePath
): Surface | undefined {
    if (!on) return undefined;
    const i = parts.findIndex((each) => each.id === folder + on);
    const part = parts.at(i);
    const entry = i < 0 ? undefined : part!.entry.entry;
    const isDrilled =
        entry &&
        "shape" in entry &&
        (entry.shape === "plate" || entry.shape === "tube");
    const flat = isDrilled
        ? undefined
        : entry && flatSideOf(part!.model.geometry.mesh, under);
    if (!isDrilled && !flat) {
        throw new PartsError(
            `${id} is on ${on}, which isn't ${i < 0 ? "a part" : "a plate or a tube"}`
        );
    }
    const own = {
        part: part!,
        joint: (places[i] as Held).joint,
        at: placed("start")[i]
    };
    if (flat) {
        const { origin, out, u, v, thickness } = flat;
        const key = `${part!.id}${under ? " under" : ""}`;
        return { ...own, flat, key, under, origin, out, u, v, thickness };
    }
    if (!isDrilled) return undefined;
    if (entry.shape === "plate") {
        const top = entry.thickness * MM_IN[part!.entry.units];
        return {
            ...own,
            entry,
            key: `${part!.id}${under ? " under" : ""}`,
            under,
            origin: [0, 0, under ? 0 : top],
            out: [0, 0, under ? -1 : 1],
            u: [1, 0, 0],
            v: [0, 1, 0],
            thickness: top
        };
    }
    if (!face) throw new PartsError(`${id} needs the face of ${on} it's on`);
    const sign = face.startsWith("+") ? 1 : -1;
    const isUp = face.endsWith("z");
    const half = part!.model.geometry.bounds[1][isUp ? 2 : 1];
    const out: Vec3 = isUp ? [0, 0, sign] : [0, sign, 0];
    return {
        ...own,
        entry,
        key: `${part!.id} ${face}`,
        face,
        origin: scale(out, half),
        out,
        u: [1, 0, 0],
        v: isUp ? [0, 1, 0] : [0, 0, 1]
    };
}

function ownPointOn({ origin, u, v }: Surface, [x, y]: Point): Vec3 {
    return add(origin, add(scale(u, x), scale(v, y)));
}

function pointOn(surface: Surface, point: Point): Vec3 {
    return pointFrom(surface.at, ownPointOn(surface, point));
}

/** Where a point is over what a path is on, and how far off it. */
function over({ at, origin, out, u, v }: Surface, point: Vec3) {
    const from = sub(point, at.origin);
    const own = sub(
        [dot(from, at.x), dot(from, at.y), dot(from, at.z)],
        origin
    );
    const here: Point = [dot(own, u), dot(own, v)];
    return { here, high: Math.abs(dot(own, out)) };
}

/** A path's line and what it goes through, before its ties. */
function layPath(
    assembly: Assembly,
    places: Places,
    {
        name,
        folder,
        path,
        units
    }: { name: string; folder: string; path: WirePath; units: Units }
): LaidPath {
    const id = folder + name;
    const surface = surfaceOf(assembly, id, folder, path);
    const laid: LaidPath = {
        id,
        name,
        path,
        surface,
        line: [],
        far: [],
        stops: [],
        wires: new Set()
    };
    type Spot = { here: Point } | { named: Place };
    const spots = path.at.flatMap((spot, i): Spot[] => {
        if (typeof spot !== "string") {
            const mm = MM_IN[units];
            return [{ here: [spot[0] * mm, spot[1] * mm] }];
        }
        const named = placesNamed(assembly, places, id, folder, spot, path.at);
        if (named.length < 2) return named.map((each) => ({ named: each }));
        // In through the nearer one
        const beside = path.at[i ? i - 1 : 1];
        const near =
            typeof beside === "string"
                ? placesNamed(assembly, places, id, folder, beside, path.at)[0]
                      .at
                : pointOn(surface!, [
                      beside[0] * MM_IN[units],
                      beside[1] * MM_IN[units]
                  ]);
        const [a, b] = named.map(({ at }) => norm(sub(at, near)));
        return (a <= b === i > 0 ? named : named.toReversed()).map((each) => ({
            named: each
        }));
    });
    const stopAt = (place: Place, along: number): Stop => ({
        ...place,
        path: laid,
        kind: "place",
        next: [],
        along
    });
    if (!surface) {
        let along = 0;
        for (const [i, spot] of spots.entries()) {
            const { named } = spot as { named: Place };
            const before = laid.stops.at(i - 1);
            if (before && i) along += norm(sub(named.at, before.at));
            laid.stops.push(stopAt(named, along));
        }
        return laid;
    }
    const corners = spots.map((spot) =>
        "here" in spot ? spot.here : over(surface, spot.named.at).here
    );
    const put = (point: Point) => {
        const last = laid.line.at(-1);
        laid.far.push(last ? laid.far.at(-1)! + apart(last, point) : 0);
        laid.line.push(point);
    };
    spots.forEach((spot, i) => {
        const [before, here, after] = [
            corners[i - 1],
            corners[i],
            corners[i + 1]
        ];
        if ("here" in spot && i > 0 && after) {
            rounded(before, here, after).forEach(put);
            return;
        }
        put(here);
        if (!("named" in spot)) return;
        const { named } = spot;
        laid.stops.push({
            ...stopAt(named, laid.far.at(-1)!),
            spot: i,
            up: named.up ?? directionFrom(surface.at, surface.out)
        });
    });
    return laid;
}

/** Everywhere a name in a path is: one place, a tube's two walls for a hole through both, or an energy chain's ends. */
function placesNamed(
    { parts, positionIn }: Assembly,
    places: Places,
    id: string,
    folder: string,
    reference: string,
    all: WirePath["at"]
): Place[] {
    const name = folder + reference;
    const chain = parts.filter(isLink).find((part) => part.chain.id === name);
    if (chain) {
        const { ends } = chain.chain;
        return ends.slice(0, 2).map((held) => {
            const at = framesOf(held, positionIn("start"))[0];
            return { at: at.origin, way: at.x, joint: held.joint, name };
        });
    }
    const placeAt = (reference: string): Place => {
        const held = places.oneAt(id, folder, reference);
        const at = places.frameOf(held);
        const opening = places.openingOf(folder + reference);
        return {
            at: at.origin,
            way: opening ? at.z : at.x,
            up: opening ? undefined : at.z,
            joint: held.joint,
            name: folder + reference,
            opening
        };
    };
    const own = placeAt(reference);
    const [part, hole] = reference.split(".");
    const entry = parts.find((each) => each.id === folder + part)?.entry.entry;
    const isThrough =
        own.opening &&
        entry &&
        "shape" in entry &&
        entry.shape === "tube" &&
        entry.holes?.[hole.split("#")[0]]?.through;
    const back = reference.replace(/(#\d+)?$/, ".back$1");
    if (!isThrough || reference.includes(".back") || all.includes(back)) {
        return [own];
    }
    return [own, placeAt(back)];
}

const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const toward = (a: Point, b: Point, by: number): Point => {
    const far = apart(a, b) || 1;
    return [
        a[0] + ((b[0] - a[0]) * by) / far,
        a[1] + ((b[1] - a[1]) * by) / far
    ];
};

/** A corner's points, as a curve that leaves half of each side for the next. */
function rounded(before: Point, corner: Point, after: Point): Point[] {
    const room = Math.min(
        CORNER,
        apart(before, corner) / 2,
        apart(after, corner) / 2
    );
    const [a, b] = [toward(corner, before, room), toward(corner, after, room)];
    return Array.from({ length: CORNER_PIECES + 1 }, (_, i) => {
        const t = i / CORNER_PIECES;
        return [0, 1].map(
            (k) =>
                (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * corner[k] + t * t * b[k]
        ) as Point;
    });
}

/** Where a path is that far along it, and which way it's going. */
function alongPath(
    { line, far }: LaidPath,
    along: number
): { at: Point; angle: number } {
    const end = Math.max(0, Math.min(along, far.at(-1)!));
    let i = far.findIndex(
        (each, k) => k > 0 && each > far[k - 1] && end <= each + 1e-6
    );
    if (i < 0) i = far.length - 1;
    const [a, b] = [line[i - 1], line[i]];
    return {
        at: toward(a, b, end - far[i - 1]),
        angle: Math.atan2(b[1] - a[1], b[0] - a[0])
    };
}

/** How far a point is from a straight, and how far along that it's nearest. */
function toSegment(point: Point, a: Point, b: Point) {
    const long = apart(a, b);
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const dot = (point[0] - a[0]) * dx + (point[1] - a[1]) * dy;
    const along = long ? Math.max(0, Math.min(dot / long, long)) : 0;
    return { by: apart(point, toward(a, b, along)), along };
}

function nearestOn({ line, far }: LaidPath, point: Point) {
    return line
        .slice(1)
        .map((to, i) => {
            const { by, along } = toSegment(point, line[i], to);
            return { by, along: far[i] + along };
        })
        .reduce((a, b) => (b.by < a.by ? b : a));
}

function stopOn(path: LaidPath, along: number, kind: Stop["kind"]): Stop {
    const surface = path.surface!;
    const { at, angle } = alongPath(path, along);
    const { u, v, out } = surface;
    return {
        path,
        at: pointOn(surface, at),
        way: directionFrom(
            surface.at,
            add(scale(u, Math.cos(angle)), scale(v, Math.sin(angle)))
        ),
        up: directionFrom(surface.at, out),
        joint: surface.joint,
        kind,
        next: [],
        along
    };
}

function link(a: Stop, b: Stop, by: number): void {
    a.next.push({ to: b, by });
    b.next.push({ to: a, by });
}

/** Joins paths that go through the same thing. */
function joinPlaces(laid: readonly LaidPath[]): void {
    const keyOf = ({ name, at }: Stop) =>
        `${name} ${at.map((each) => each.toFixed(1)).join()}`;
    for (const [first, ...rest] of Map.groupBy(
        laid.flatMap(({ stops }) => stops),
        keyOf
    ).values()) {
        for (const stop of rest) link(first, stop, 0);
    }
}

/** Joins a path to those its ends are on. */
function joinTo(path: LaidPath, all: readonly LaidPath[]): void {
    if (!path.surface) return;
    const others = all.filter((each) => each !== path);
    const isNamed = (end: number) => typeof path.path.at.at(end) === "string";
    for (const end of [0, -1]) {
        if (isNamed(end)) continue;
        const along = path.far.at(end)!;
        const { at } = alongPath(path, along);
        for (const other of others) {
            if (other.surface?.key !== path.surface.key) continue;
            const near = nearestOn(other, at);
            if (near.by > JOINS) continue;
            const own = stopOn(path, along, "join");
            const there = stopOn(other, near.along, "join");
            path.stops.push(own);
            other.stops.push(there);
            link(own, there, near.by);
        }
    }
}

/** Something ties keep `room` from, along a path. */
interface Mark {
    along: number;
    room: number;
    spot?: number;
    /** Whether the path leaves what it's on there. */
    isHigh?: boolean;
}

/** Puts a zip tie every so far along a path, clear of where others join it and of the holes it goes through. */
function tieDown(path: LaidPath, wires: readonly Routed[]): void {
    const { surface, far, name } = path;
    if (!surface) {
        linkUp(path);
        return;
    }
    const long = far.at(-1)!;
    const bends = wires.flatMap(({ cable, wire }) =>
        path.path.for?.includes(cable.wire) ? [wire.bend] : []
    );
    const least = Math.max(LEAST_SPAN, SPAN_FOR_BEND * Math.max(0, ...bends));
    const marks = path.stops.toSorted((a, b) => a.along - b.along);
    const ends: Mark[] = [
        { along: 0, room: TO_END },
        ...marks.map(({ along, kind, opening, at, spot }) => {
            const { high } = over(surface, at);
            const room = Math.max(
                least,
                opening ? TO_HOLE : 0,
                surface.flat ? PER_CLIMB * high : 0
            );
            return {
                along,
                spot,
                room: kind === "join" ? TO_JOIN : room,
                isHigh: kind === "place" && high > LOW
            };
        }),
        { along: long, room: TO_END }
    ];
    const found: number[] = [];
    ends.slice(1).forEach((to, i) => {
        const from = ends[i];
        const isEnd = i === 0 || i === ends.length - 2;
        if (to.along - from.along < 1 || from.isHigh || to.isHigh) return;
        // Nothing was drawn between them
        if (from.spot !== undefined && to.spot === from.spot + 1) return;
        const [low, high] = [from.along + from.room, to.along - to.room];
        const middle = (low + high) / 2;
        const count = Math.ceil((high - low) / MOST_SPAN);
        if (high < low) {
            if (isEnd || to.along - from.along > 2 * TO_JOIN) {
                found.push(
                    i === 0
                        ? Math.min(from.along + TO_END, to.along)
                        : i === ends.length - 2
                          ? Math.max(to.along - TO_END, from.along)
                          : (from.along + to.along) / 2
                );
            }
        } else if ((high - low) / Math.max(count, 1) < least) {
            found.push(i === 0 ? low : i === ends.length - 2 ? high : middle);
        } else {
            for (let k = 0; k <= count; k++) {
                found.push(low + ((high - low) * k) / count);
            }
        }
    });
    const ties = surface.flat
        ? onRibs(path, surface.flat, found, ends)
        : found.map((along) => ({ along, rib: undefined }));
    ties.forEach(({ along, rib }, i) =>
        path.stops.push({
            ...stopOn(path, along, "tie"),
            ...(rib && { at: pointOn(surface, rib.at), rib }),
            name: `${surface.part.id}.${name}${i + 1}`
        })
    );
    linkUp(path);
}

/** Moves ties to the nearest ribs along their path. One with none near it only holds its wires together. */
function onRibs(
    path: LaidPath,
    flat: FlatSide,
    found: readonly number[],
    marks: readonly Mark[]
): { along: number; rib?: Rib }[] {
    const long = path.far.at(-1)!;
    /** Whether it has come nearer something than it may. */
    const isNear = (to: number, from: number) =>
        marks.some(({ along, room }) => {
            const by = Math.abs(to - along);
            return by < room && by < Math.abs(from - along);
        });
    const moved = found
        .toSorted((a, b) => a - b)
        .map((along) => {
            for (let by = 0; by <= TO_RIB; by += RIB_STEP) {
                for (const to of by ? [along - by, along + by] : [along]) {
                    if (to < 0 || to > long || isNear(to, along)) continue;
                    const { at, angle } = alongPath(path, to);
                    const rib = flat.ribAt(at, angle);
                    if (rib) return { along: to, rib };
                }
            }
            return { along };
        });
    return moved.filter(
        ({ along }, i) => !i || along - moved[i - 1].along > TO_JOIN
    );
}

/** A tie's connector on a part that isn't drilled, in its file's units. */
function bandAt(
    { path, along, rib }: Stop,
    { thickness, out, u, v, origin }: FlatSide
): Connectors[string] {
    const { part } = path.surface!;
    const mm = MM_IN[part.entry.units];
    const { at, angle } = alongPath(path, along);
    const inFile = (point: Vec3) =>
        point.map((value) => Number((value / mm).toFixed(3)) + 0) as Vec3;
    const axis = (way: Vec3) =>
        way.map((value) => Number(value.toFixed(6)) + 0) as Vec3;
    const [x, y] = rib?.at ?? at;
    const isTurnedOver = dot(cross(u, v), out) < 0;
    return {
        at: inFile(add(origin, add(scale(u, x), scale(v, y)))),
        zAxis: axis(out),
        xAxis: axis(add(scale(u, Math.cos(angle)), scale(v, Math.sin(angle)))),
        ...(rib && {
            tie: {
                across: Number((rib.across / mm).toFixed(3)),
                thickness: Number((thickness / mm).toFixed(3)),
                turn: isTurnedOver ? -rib.turn : rib.turn
            }
        })
    };
}

function linkUp(path: LaidPath): void {
    path.stops.sort((a, b) => a.along - b.along);
    path.stops
        .slice(1)
        .forEach((stop, i) =>
            link(path.stops[i], stop, norm(sub(stop.at, path.stops[i].at)))
        );
}

function checkOwnNames(laid: readonly LaidPath[]): void {
    const seen = new Map<string, string>();
    for (const { id, surface, stops } of laid) {
        for (const { kind, name } of stops) {
            if (kind !== "tie") continue;
            const own = name!.slice(surface!.part.entry.id.length + 1);
            const other = seen.get(name!);
            const { entry, part } = surface!;
            if (
                other ||
                entry?.ties?.[own] ||
                part.entry.entry.connectors?.[own]
            ) {
                throw new PartsError(
                    `${id} ties wires down at ${name}, which ${other ?? "a zip tie"} already has. Name that path something else`
                );
            }
            seen.set(name!, id);
        }
    }
}

/** How wide each conductor of a wire is, with the space beside it. */
function roundsOf({ conductor, colors }: Wire): number[] {
    return Array<number>(colors.length).fill(conductor + GAP);
}

function fits({ opening }: Stop, wire: Wire, load: readonly Wire[]): boolean {
    if (!opening) return true;
    const area = [...load, wire].reduce(
        (sum, each) => sum + (widthOf(each) + GAP) ** 2,
        0
    );
    return PACKED * Math.sqrt(area) <= opening;
}

/** How wide wires are in a zip tie: side by side, or piled up once there are many. */
function bundled(load: readonly Wire[]): number {
    const widths = load.flatMap(roundsOf);
    const flat = widths.reduce((sum, width) => sum + width, 0);
    const area = widths.reduce((sum, width) => sum + width ** 2, 0);
    return Math.min(flat, BUNDLED * Math.sqrt(area));
}

/** The holes already in what a path is on, as far as its ties have to keep off them. */
function holesOn(surface: Surface): Hole[] {
    const { part, entry } = surface;
    const mm = MM_IN[part.entry.units];
    const holes = entry?.holes as
        | Record<string, { diameter: number }>
        | undefined;
    return [...part.model.connectors].flatMap(([name, frames]) => {
        if (entry?.ties?.[name]) return [];
        const [word] = name.split(".");
        const diameter = (holes?.[word]?.diameter ?? SCREW) * mm;
        return frames.flatMap(({ origin }) => {
            const { here, high } = over(surface, pointFrom(surface.at, origin));
            // A plate's are through both its faces
            return high > (surface.thickness ?? 0) + 0.5
                ? []
                : [{ at: here, radius: diameter / 2 }];
        });
    });
}

/** Where a tie goes: on its path, moved along it where something is in its holes' way. */
function clearPlace(
    { path, along }: Stop,
    across: number,
    taken: readonly Hole[],
    room: Room
): { at: Point; angle: number; holes: Hole[] } {
    const surface = path.surface!;
    const radius = DIAMETER / 2;
    const long = path.far.at(-1)!;
    const placed = MOVES.map((by) => {
        const moved = Math.max(0, Math.min(along + by, long));
        const { at, angle } = alongPath(path, moved);
        const half = (across + DIAMETER) / 2;
        const holes = [half, -half].map(
            (off): Hole => ({
                at: [
                    at[0] - Math.sin(angle) * off,
                    at[1] + Math.cos(angle) * off
                ],
                radius
            })
        );
        const sides = surface.thickness ? [1, -surface.thickness - 1] : [1];
        const isClear = holes.every(
            ({ at }) =>
                isOn(surface, at) &&
                taken.every(
                    (other) =>
                        apart(at, other.at) > radius + other.radius + CLEAR
                ) &&
                sides.every(
                    (off) =>
                        room.around(
                            surface.joint,
                            add(
                                pointOn(surface, at),
                                scale(
                                    directionFrom(surface.at, surface.out),
                                    off
                                )
                            )
                        ) >
                        radius + CLEAR / 2
                )
        );
        return { at, angle, holes, isClear };
    });
    return placed.find(({ isClear }) => isClear) ?? placed[0];
}

/** Whether a tie's hole has plate around it, as far as its file says: inside its corners, and out of what's cut out of it. */
function isOn({ part, entry }: Surface, at: Point): boolean {
    if (entry?.shape !== "plate") return true;
    const mm = MM_IN[part.entry.units];
    const point: Point = [at[0] / mm, at[1] / mm];
    const isIn = (corners: readonly Point[]) =>
        corners.reduce((isInside, [x, y], i) => {
            const [a, b] = corners.at(i - 1)!;
            const isCrossed =
                y > point[1] !== b > point[1] &&
                point[0] < ((a - x) * (point[1] - y)) / (b - y) + x;
            return isCrossed ? !isInside : isInside;
        }, false);
    const isClearOf = (corners: readonly Point[]) =>
        corners.every(
            (corner, i) =>
                toSegment(point, corners.at(i - 1)!, corner).by * mm > EDGE
        );
    const { outline, cutouts = [] } = entry;
    return [outline, ...cutouts.map((cutout) => cutout.outline)].every(
        (corners, i) =>
            !isCorners(corners) ||
            (isIn(corners) === (i === 0) && isClearOf(corners))
    );
}

function isCorners(outline: unknown): outline is Point[] {
    return (
        Array.isArray(outline) &&
        outline.every(
            (each) => Array.isArray(each) && typeof each[0] === "number"
        )
    );
}

function isInReach({ at, joint }: WireEnd, stop: Stop): boolean {
    return joint === stop.joint && norm(sub(stop.at, at)) < REACH;
}

/** A wire at a stop, going one way along its line there or the other. */
interface Headed {
    at: Vec3;
    along: Vec3;
    up?: Vec3;
}

/** The turn between two ways, in radians, as it looks along what the wire lies on. */
function turnOf(a: Vec3, b: Vec3, up?: Vec3): number {
    const flat = (way: Vec3) => (up ? sub(way, scale(up, dot(way, up))) : way);
    const [p, q] = [flat(a), flat(b)];
    // Straight into what it lies on, it can lie down any way
    if (norm(p) < 0.3 || norm(q) < 0.3) return 0.4;
    return Math.acos(Math.max(-1, Math.min(1, dot(unit(p), unit(q)))));
}

/** What a wire's turns from one place to the next count as, in inches, and far more where it has no room for them. */
function turning(
    from: Headed,
    to: Headed,
    { bend }: Wire,
    room: number
): number {
    const between = sub(to.at, from.at);
    const by = norm(between);
    const up = from.up ?? to.up;
    const turn =
        by < 1
            ? turnOf(from.along, to.along, up)
            : turnOf(from.along, unit(between), up) +
              turnOf(unit(between), to.along, up);
    return (
        PER_TURN * turn +
        (by >= 1 && by < room * bend * turn ? AWFUL : 0) +
        (turn > TURNS_BACK ? AWFUL : 0)
    );
}

/** A place a wire goes through, and which way along its line there. */
interface Step {
    stop: Stop;
    sign: 1 | -1;
}

const hopOf = (from?: Stop, to?: Stop) =>
    JSON.stringify([from, to].map((stop) => stop && [stop.name, stop.at]));

/**
 * Those of a wire's hops that it has no room to bend in, or that go through something: its first and last, on its own
 * between a path and its ends, and those into holes. Only routing it can tell. Between ties it goes as its path is drawn.
 */
function badHops(
    { wire, from, to }: Routed,
    way: readonly Step[],
    room: Room,
    operations: Operations
): string[] {
    const poseOf = ({ stop, sign }: Step) => ({
        at: stop.up
            ? add(stop.at, scale(stop.up, wire.conductor / 2 + GAP))
            : stop.at,
        along: scale(stop.way, sign)
    });
    const end = { at: to.at, along: scale(to.along, -1) };
    const [first, last] = [way.at(0), way.at(-1)];
    const hops =
        first && last
            ? [
                  {
                      a: from,
                      b: poseOf(first),
                      hop: hopOf(undefined, first.stop)
                  },
                  { a: poseOf(last), b: end, hop: hopOf(last.stop) }
              ]
            : [{ a: from, b: end, hop: hopOf() }];
    const intoHoles = way.slice(1).flatMap((to, i) => {
        const from = way[i];
        const isHole = Boolean(from.stop.opening || to.stop.opening);
        if (!isHole || from.stop.joint !== to.stop.joint) return [];
        const { problems } = operations.wireRoute(
            poseOf(from),
            [],
            poseOf(to),
            wire.bend
        );
        return problems.length ? [hopOf(from.stop, to.stop)] : [];
    });
    const isInside = (point: Vec3, joint: Joint) =>
        norm(sub(point, from.at)) > BY_END &&
        norm(sub(point, to.at)) > BY_END &&
        room.around(joint, point) < wire.conductor * INSIDE;
    const alone = hops.flatMap(({ a, b, hop }) => {
        const { legs, problems } = operations.wireRoute(a, [], b, wire.bend);
        const joint = a === from ? from.joint : to.joint;
        const isBad =
            problems.length > 0 ||
            sampled(legs[0]).some((point) => isInside(point, joint));
        return isBad ? [hop] : [];
    });
    return [...alone, ...intoHoles];
}

/** Points along a line. */
function sampled(line: readonly Vec3[]): Vec3[] {
    return line.slice(1).flatMap((to, i) => {
        const by = sub(to, line[i]);
        const count = Math.ceil(norm(by) / LOOK);
        return Array.from({ length: count }, (_, k) =>
            add(line[i], scale(by, k / count))
        );
    });
}

/** A wire's way, tried and changed until it has room all along, or as much as it's found in a few tries. */
function roomyWay(
    wire: Routed,
    usable: readonly Stop[],
    canUse: (stop: Stop) => boolean,
    room: Room,
    operations: Operations
): Stop[] | undefined {
    const spoiled = new Map<string, number>();
    let best: { bad: number; way: Step[] } | undefined;
    for (let i = 0; i < TRIES; i++) {
        const way = wayFor(wire, usable, canUse, spoiled);
        if (!way) return undefined;
        const bad = badHops(wire, way, room, operations);
        if (!best || bad.length < best.bad) best = { bad: bad.length, way };
        if (!bad.length) break;
        for (const hop of bad) {
            spoiled.set(hop, (spoiled.get(hop) ?? 0) + AWFUL);
        }
    }
    return best!.way.map(({ stop }) => stop);
}

/** The stops a wire goes through, in order: the shortest way with the fewest turns. None where it can't get there. */
function wayFor(
    { wire, from, to }: Routed,
    usable: readonly Stop[],
    canUse: (stop: Stop) => boolean,
    /** What hops count as on top, by `hopOf`. */
    spoiled: ReadonlyMap<string, number>
): Step[] | undefined {
    interface State extends Step {
        cost: number;
        before?: State;
    }
    const extra = (a?: Stop, b?: Stop) =>
        spoiled.size ? (spoiled.get(hopOf(a, b)) ?? 0) : 0;
    const states = new Map<Stop, State[]>();
    const open = new Set<State>();
    const headed = ({ stop, sign }: Pick<State, "stop" | "sign">): Headed => ({
        at: stop.at,
        along: scale(stop.way, sign),
        up: stop.up
    });
    const reach = (stop: Stop, sign: 1 | -1, cost: number, before?: State) => {
        const own = states.get(stop) ?? [];
        states.set(stop, own);
        const known = own.find((each) => each.sign === sign);
        if (known && known.cost <= cost) return;
        if (known) Object.assign(known, { cost, before });
        else {
            const state = { stop, sign, cost, before };
            own.push(state);
            open.add(state);
        }
    };
    const offPath = (a: Headed, b: Headed) =>
        (OFF_PATH * norm(sub(b.at, a.at))) / INCH +
        turning(a, b, wire, FREE_ROOM);
    const last: Headed = { at: to.at, along: scale(to.along, -1) };
    for (const stop of usable) {
        if (!isInReach(from, stop)) continue;
        for (const sign of [1, -1] as const) {
            const first = headed({ stop, sign });
            reach(stop, sign, offPath(from, first) + extra(undefined, stop));
        }
    }
    let best: { cost: number; before?: State } | undefined;
    if (from.joint === to.joint && norm(sub(to.at, from.at)) < REACH) {
        best = {
            cost:
                offPath(from, last) +
                extra() +
                (norm(sub(to.at, from.at)) > DIRECT ? 10 * AWFUL : 0)
        };
    }
    while (open.size) {
        const state = [...open].reduce((a, b) => (b.cost < a.cost ? b : a));
        open.delete(state);
        if (best && state.cost >= best.cost) break;
        const here = headed(state);
        if (isInReach(to, state.stop)) {
            const cost = state.cost + offPath(here, last) + extra(state.stop);
            if (!best || cost < best.cost) best = { cost, before: state };
        }
        for (const { stop, by } of onwardFrom(state.stop)) {
            if (!canUse(stop)) continue;
            for (const sign of [1, -1] as const) {
                const cost =
                    state.cost +
                    by / INCH +
                    turning(here, headed({ stop, sign }), wire, TIED_ROOM) +
                    extra(state.stop, stop);
                reach(stop, sign, cost, state);
            }
        }
    }
    if (!best) return undefined;
    const way: Step[] = [];
    for (let state = best.before; state; state = state.before) {
        way.unshift(state);
    }
    return way;
}

/** The next places a wire can be from one, past any that only join paths. */
function onwardFrom(start: Stop): { stop: Stop; by: number }[] {
    const found = new Map<Stop, number>();
    const seen = new Map<Stop, number>([[start, 0]]);
    const queue = [start];
    while (queue.length) {
        const stop = queue.shift()!;
        for (const { to, by } of stop.next) {
            const sum = seen.get(stop)! + by;
            if (sum >= (seen.get(to) ?? Infinity)) continue;
            seen.set(to, sum);
            if (to.kind === "join") queue.push(to);
            else found.set(to, sum);
        }
    }
    return [...found].map(([stop, by]) => ({ stop, by }));
}
