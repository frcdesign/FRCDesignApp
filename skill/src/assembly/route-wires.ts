/** Routes wires from what they connect: finds where to tie them, and writes the ties into the files. */
import { readFileSync, writeFileSync } from "node:fs";
import { PartsError } from "../library.ts";
import { actsAs } from "./acts.ts";
import { type CablePlace, isCable, isLoop, widthOf } from "./cables.ts";
import { changed } from "./fix.ts";
import {
    dot,
    type Frame,
    inverse,
    pointFrom,
    scale,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import type { Assembly, Loader, Part } from "./load.ts";
import type { Position } from "./motion.ts";
import { bumperFolders } from "./names.ts";
import { overlap } from "./overlap.ts";
import { apart, boundsAt, type Group, groupOf, Room } from "./room.ts";
import { MM_IN } from "./shapes.ts";
import { spinsOf } from "./spins.ts";
import { givenPlaces, type TiePlace, tiePlaces } from "./tie-places.ts";
import { type End, type Leg, WireSearch, type Way } from "./wire-search.ts";
import { length } from "./world.ts";

interface RoutedWire {
    wire: string;
    length: string;
    /** Each tie and hole it goes through, in order. */
    through: string[];
}

export interface RouteReport {
    routed: RoutedWire[];
    newTies: number;
    /** Wires with no way, each with why. */
    left: { wire: string; why: string }[];
    /** Wires with nowhere to be tied between a device and something that moves apart from it, so they pull on it. */
    unheld: string[];
    /** Places wires were told to go through that are narrower than all of them together. */
    tight: { place: string; room: string; needed: string }[];
    /** What a routed wire still runs into. */
    touches: { wire: string; part: string }[];
}

/** What starts the names of the ties it adds, which it takes out again to route anew. */
const OWN = /^route\d+$/;
const MOST_ROUNDS = 16;
/** How many touches a wire with no way counts as. */
const LOST = 100;
/** How far out of its way a wire may look for ties. */
const DETOUR = 1.5;
const AROUND = 100;
/** How far a device's leads can go on their own to a place they were given, in millimeters. */
const LEAD = 115;
/** How far from a run as it was planned it can be drawn. */
const ON_RUN = 25;
/** How far into what it lies on a wire can be drawn, since a real one gives, in millimeters. */
const GRAZE = 1;
/** How near its own device's terminals a wire can touch it. */
const AT_DEVICE = 25;
const TURNS =
    /\b(gear|sprocket|pulley|wheel|roller|shaft|axle|pinion|belt|chain|hub|flywheel)s?\b/i;
const HOLDS =
    /\b(plate|gearbox|screw|bolt|standoff|collar|bracket|mount|block|motor|kraken|neo|falcon|tube)s?\b/i;

interface Reached {
    part: string;
    at: Vec3;
    wire: string;
    /** What it hangs between there, where it's loose. */
    between?: [Group, Group];
}

/** Routes the named wires, or every one with both ends and no way given yet. */
export function routeWires(
    loader: Loader,
    path: string,
    names: readonly string[]
): RouteReport {
    const files = new Map<string, string>();
    const edits = new Map<string, { at: string[]; to?: unknown }[]>();
    const before = loader.load(path);
    const wires = chosen(before, names);
    const pathOf = (folder: string) =>
        folder
            ? before.assemblies.find(({ id }) => `${id}/` === folder)!.path
            : path;
    const edit = (folder: string, at: string[], to?: unknown) => {
        const file = pathOf(folder);
        if (!files.has(file)) files.set(file, readFileSync(file, "utf8"));
        edits.set(file, [...(edits.get(file) ?? []), { at, to }]);
    };
    const write = () => {
        for (const [file, text] of files) {
            writeFileSync(file, changed(text, edits.get(file) ?? []));
        }
    };
    const restore = () => {
        for (const [file, text] of files) writeFileSync(file, text);
    };
    try {
        const stale = clear(before, wires, edit);
        write();
        const assembly = loader.load(path);
        const room = roomIn(assembly);
        const legs = wires.flatMap((wire) => legsOf(assembly, room, wire));
        const reached = legs.map(({ from, to }) =>
            room.groupsBetween(from.group, to.group)
        );
        const isNear = (point: Vec3, group: Group, spare: number) =>
            legs.some(({ from, to }, i) => {
                if (!reached[i].includes(group)) return false;
                const straight = apart(from.at, to.at);
                const around = apart(from.at, point) + apart(point, to.at);
                return around < DETOUR * straight + 2 * (AROUND + spare);
            });
        const places: TiePlace[] = [
            ...givenPlaces(room, isNear, (name) => OWN.test(name)),
            ...tiePlaces(room, isNear)
        ];
        const search = new WireSearch(room, places);
        const ways = new Map<Leg, Way | undefined>();
        const lay = (leg: Leg) => {
            const old = ways.get(leg);
            if (old) search.lay(leg, old, -1);
            const way = search.find(leg);
            ways.set(leg, way);
            if (way) search.lay(leg, way, 1);
        };
        // The thickest first, and then again beside the rest
        const inOrder = legs.toSorted(
            (a, b) =>
                b.width - a.width ||
                apart(b.from.at, b.to.at) - apart(a.from.at, a.to.at)
        );
        for (let pass = 0; pass < 3; pass++) inOrder.forEach(lay);
        const base = new Map([...edits].map(([file, own]) => [file, [...own]]));
        let best:
            | { count: number; edits: typeof edits; ways: typeof ways }
            | undefined;
        let touches: Blamed[] = [];
        for (let round = 0; round < MOST_ROUNDS; round++) {
            edits.clear();
            for (const [file, own] of base) edits.set(file, [...own]);
            put(assembly, places, ways, stale, edit);
            write();
            const drawn = loader.load(path);
            touches = blamed(touchedBy(drawn, room, wires), ways);
            const stuck = legs.filter((leg) => !ways.get(leg)).length;
            const count = touches.length + LOST * stuck;
            if (!best || count < best.count) {
                best = { count, edits: new Map(edits), ways: new Map(ways) };
            }
            if (!touches.length) break;
            const again = new Set<string>();
            for (const { runs } of touches) {
                for (const run of runs) {
                    if (!search.ban(run)) continue;
                    again.add(run);
                }
            }
            if (!again.size) break;
            const redone = inOrder.filter(
                (leg) =>
                    !ways.get(leg) ||
                    ways.get(leg)!.runs.some(({ key }) => again.has(key))
            );
            for (const leg of redone) {
                const old = ways.get(leg);
                lay(leg);
                if (!old || ways.get(leg)) continue;
                for (const { key } of old.runs) {
                    if (again.has(key)) search.allow(key);
                }
                lay(leg);
            }
        }
        edits.clear();
        for (const [file, own] of best!.edits) edits.set(file, own);
        write();
        const after = loader.load(path);
        touches = blamed(touchedBy(after, room, wires), best!.ways);
        return report(after, wires, best!.ways, touches, search.fullPlaces());
    } catch (error) {
        restore();
        throw error;
    }
}

interface Blamed extends Reached {
    runs: string[];
}

/** What's on the ways it chose, and the run to blame for each. Elsewhere, wires go where they were told. */
function blamed(
    touches: readonly Reached[],
    ways: ReadonlyMap<Leg, Way | undefined>
): Blamed[] {
    return touches.flatMap((touch) => {
        const near = [...ways]
            .filter(([leg]) => leg.wire === touch.wire)
            .flatMap(([, way]) => way?.runs ?? [])
            .filter(({ between }) => String(between) === String(touch.between))
            .map(({ key, line }) => ({
                key,
                off: Math.min(...line.map((point) => apart(point, touch.at)))
            }))
            .toSorted((a, b) => a.off - b.off)[0];
        return near && (touch.between || near.off < ON_RUN)
            ? [{ ...touch, runs: [near.key] }]
            : [];
    });
}

function cablesIn(assembly: Assembly): CablePlace[] {
    return assembly.parts.flatMap((part) =>
        isCable(part) && !part.stretch ? [part.cable] : []
    );
}

function chosen(assembly: Assembly, names: readonly string[]): string[] {
    const all = cablesIn(assembly).map(({ id }) => id);
    for (const name of names) {
        if (!all.includes(name)) {
            throw new PartsError(
                `There's no wire called ${name}. They are ${all.join(", ")}`
            );
        }
    }
    if (names.length) return [...names];
    return cablesIn(assembly)
        .filter(({ stops }) => stops.length === 2)
        .map(({ id }) => id);
}

const splitAt = (reference: string): [string, string] => {
    const at = reference.lastIndexOf(".");
    return [reference.slice(0, at), reference.slice(at + 1).split("#")[0]];
};

const folderOf = (id: string) => id.slice(0, id.lastIndexOf("/") + 1);

type Edit = (folder: string, at: string[], to?: unknown) => void;

/** Takes the ties it put in before off these wires, and out of the files where no other wire is on them. */
function clear(
    assembly: Assembly,
    wires: readonly string[],
    edit: Edit
): Map<string, string[]> {
    const own = (reference: string) => OWN.test(splitAt(reference)[1]);
    const through = new Map<string, string[]>();
    const kept = new Set<string>();
    for (const part of assembly.parts) {
        if (!isCable(part) || part.stretch) continue;
        const { entry, folder } = part.entry;
        const list = ("through" in entry && entry.through) || [];
        if (!Array.isArray(list)) continue;
        if (!wires.includes(part.cable.id)) {
            list.filter(own).forEach((each) => kept.add(folder + each));
            continue;
        }
        const left = list.filter((each: string) => !own(each));
        through.set(part.cable.id, left);
        if (left.length !== list.length) {
            edit(
                folder,
                ["cables", part.cable.id.slice(folder.length), "through"],
                left.length ? left : undefined
            );
        }
    }
    for (const { id, entry } of assembly.parts) {
        if (isCable({ id, entry } as Part) || id.includes("#")) continue;
        const names = "connectors" in entry.entry ? entry.entry.connectors : {};
        for (const name of Object.keys(names ?? {})) {
            if (!OWN.test(name) || kept.has(`${id}.${name}`)) continue;
            edit(entry.folder, [
                "parts",
                entry.id.slice(entry.folder.length),
                "connectors",
                name
            ]);
        }
    }
    return through;
}

/** What turns, slides past or is only there for a while isn't tied to. */
function roomIn(assembly: Assembly): Room {
    const { spins, loops } = spinsOf(assembly);
    const bumpers = bumperFolders(assembly);
    return new Room(
        assembly,
        (part) => {
            const name = `${part.id.slice(part.id.lastIndexOf("/") + 1)} ${part.model.name}`;
            return (
                spins.has(part) ||
                loops.has(part) ||
                "run" in part ||
                ["gear", "pulley", "sprocket", "wheel"].some((as) =>
                    actsAs(part, as as "gear")
                ) ||
                (TURNS.test(name) && !HOLDS.test(name))
            );
        },
        (part) =>
            isCable(part) ||
            isLoop(part) ||
            bumpers.some((folder) => part.id.startsWith(folder))
    );
}

/** A wire's way, cut at each place it has to go through. */
function legsOf(assembly: Assembly, room: Room, wire: string): Leg[] {
    const place = cablesIn(assembly).find(({ id }) => id === wire)!;
    const { stops } = place;
    const headed = stops.map((stop, i) => {
        if (i === 0 || i === stops.length - 1) return stop.along;
        const way = sub(stops[i + 1].at, stops[i - 1].at);
        return scale(stop.along, Math.sign(dot(stop.along, way)) || 1);
    });
    const ends = stops.map(
        ({ at, joint, through }, i): End => ({
            at,
            along: headed[i],
            group: joint,
            id: through ?? `${wire}:${i}`,
            isPort: !through,
            room: through ? room.around(joint).at(at) : Infinity
        })
    );
    const told = new Set(stops.flatMap(({ through }) => through ?? []));
    return ends.slice(1).flatMap((to, i) => {
        if (stops[i].isCarried && stops[i + 1].isCarried) return [];
        // Between two places it was given, it goes straight there
        if (!ends[i].isPort && !to.isPort) return [];
        const isMoving = ends[i].group !== to.group;
        const given = ends[i].isPort !== to.isPort;
        if (!isMoving && given && apart(ends[i].at, to.at) < LEAD) return [];
        return [
            {
                wire,
                index: i,
                from: ends[i],
                to,
                bend: place.wire.bend,
                width: widthOf(place.wire),
                folder: folderOf(wire),
                stops: told
            }
        ];
    });
}

/** Writes each tie used into the file its part is in, and each wire's way through them. */
function put(
    assembly: Assembly,
    places: readonly TiePlace[],
    ways: ReadonlyMap<Leg, Way | undefined>,
    given: ReadonlyMap<string, string[]>,
    edit: Edit
): void {
    const names = new Map<number, string>();
    const counts = new Map<string, number>();
    const at = assembly.placed("start");
    const nameOf = (index: number): string => {
        const known = names.get(index);
        if (known) return known;
        const {
            part: id,
            at: origin,
            up,
            run,
            across,
            thickness,
            given
        } = places[index];
        if (given) return `${id}.${given}`;
        const k = assembly.parts.findIndex((part) => part.id === id);
        const { entry } = assembly.parts[k];
        const own = within(inverse(at[k]), {
            origin,
            z: up,
            x: run,
            y: [0, 0, 0]
        });
        const mm = MM_IN[entry.units];
        const taken =
            ("connectors" in entry.entry && entry.entry.connectors) || {};
        let count = counts.get(id) ?? 0;
        do count++;
        while (`route${count}` in taken);
        counts.set(id, count);
        const name = `route${count}`;
        edit(
            entry.folder,
            ["parts", entry.id.slice(entry.folder.length), "connectors", name],
            {
                at: rounded(scale(own.origin, 1 / mm), 4),
                zAxis: rounded(own.z, 5),
                xAxis: rounded(own.x, 5),
                tie: {
                    across: rounded([across / mm], 3)[0],
                    thickness: rounded([thickness / mm], 3)[0],
                    holds: true
                }
            }
        );
        names.set(index, `${id}.${name}`);
        return names.get(index)!;
    };
    for (const [wire, through] of given) {
        const folder = folderOf(wire);
        const legs = [...ways.keys()].filter((leg) => leg.wire === wire);
        const whole = [0, ...through.map((_, i) => i + 1)].flatMap((i) => {
            // An energy chain is one name, but two places
            const ties = legs
                .filter((leg) => legPlace(leg, through, folder) === i)
                .flatMap((leg) => ways.get(leg)?.ties ?? [])
                .map(({ place }) => nameOf(place).slice(folder.length));
            return [...(i ? [through[i - 1]] : []), ...ties];
        });
        edit(
            folder,
            ["cables", wire.slice(folder.length), "through"],
            whole.length ? whole : undefined
        );
    }
}

/** How many of the places it was given come before a leg. */
function legPlace(
    { from }: Leg,
    through: readonly string[],
    folder: string
): number {
    if (from.isPort) return 0;
    const at = through.findIndex(
        (each) =>
            from.id === folder + each ||
            from.id === `${folder}${each}.from` ||
            from.id === `${folder}${each}.to`
    );
    return at + 1;
}

const rounded = (values: readonly number[], digits: number) =>
    values.map((value) => Number(value.toFixed(digits)) || 0);

/** What the wires run into as they're drawn, each wherever it and that can be beside each other. */
function touchedBy(
    assembly: Assembly,
    room: Room,
    wires: readonly string[]
): Reached[] {
    const { parts, places } = assembly;
    const cables = new Map(cablesIn(assembly).map((each) => [each.id, each]));
    const start = assembly.placed("start");
    const solids = Map.groupBy(room.solids, ({ group }) => group);
    const placed = new Map<Position, readonly Frame[]>();
    const framesAt = (position: Position) => {
        const known = placed.get(position) ?? assembly.framesAt(position);
        placed.set(position, known);
        return known;
    };
    /** Where a piece is as a group it isn't on sees it, and what takes that back to its own. */
    const seenBy = (i: number, group: Group): { at: Frame; back: Frame }[] => {
        const place = places[i];
        if (!("loop" in place)) {
            return room.between(groupOf(place), group).map((seen) => ({
                at: within(seen, start[i]),
                back: inverse(seen)
            }));
        }
        const [from, to] = place.loop.map(({ joint }) => joint);
        return room.positionsFor(from, to).map((position) => ({
            at: onGroup(position, group, framesAt(position)[i]),
            back: onGroup(position, to, jointIn(position, group))
        }));
    };
    const found = new Map<string, Reached>();
    parts.forEach((part, i) => {
        const wire = isCable(part)
            ? part.cable.id
            : isLoop(part)
              ? part.loop
              : undefined;
        if (wire === undefined || !wires.includes(wire)) return;
        const { stops, from, to, through, wire: kind } = cables.get(wire)!;
        const line = isCable(part) ? part.cable.line : undefined;
        const place = places[i];
        const between: Reached["between"] =
            "loop" in place
                ? [place.loop[0].joint, place.loop[1].joint]
                : undefined;
        for (const [group, held] of solids) {
            for (const { at, back } of seenBy(i, group)) {
                const [least, most] = boundsAt(part, at);
                for (const other of held) {
                    const key = `${wire} ${String(between)} ${other.part.id}`;
                    const [low, high] = other.bounds;
                    if (
                        found.has(key) ||
                        [0, 1, 2].some(
                            (axis) =>
                                low[axis] > most[axis] ||
                                high[axis] < least[axis]
                        )
                    ) {
                        continue;
                    }
                    // A loop's pieces are stretched, which only the second can be
                    const hit = overlap(
                        { mesh: other.part.model.geometry.mesh, at: other.at },
                        { mesh: part.model.geometry.mesh, at }
                    );
                    if (!hit) continue;
                    const point = pointFrom(back, hit);
                    const device = [from, to].indexOf(other.part.id);
                    const port = device < 0 ? undefined : stops.at(-device);
                    if (port && apart(point, port.at) < AT_DEVICE) continue;
                    if (
                        line &&
                        through.includes(other.part.id) &&
                        isGraze(
                            line.filter((each) => apart(each, point) < ON_RUN),
                            kind,
                            room.trianglesOf(other)
                        )
                    ) {
                        continue;
                    }
                    found.set(key, {
                        wire,
                        part: other.part.id,
                        at: point,
                        between
                    });
                }
            }
        }
    });
    return [...found.values()];
}

/** Whether a wire that hits what it's tied to is only lying on it. */
function isGraze(
    line: readonly Vec3[],
    wire: CablePlace["wire"],
    triangles: ReturnType<Room["trianglesOf"]>
): boolean {
    const radius = wire.conductor / 2;
    const most = widthOf(wire) / 2 + GRAZE;
    const gap = Math.min(
        ...line.map((point) => triangles.distance(point, 2 * most))
    );
    return gap >= radius - GRAZE && gap <= most;
}

const jointIn = ({ joints }: Position, group: Group): Frame =>
    group === undefined ? WORLD : joints[group];

function onGroup(position: Position, group: Group, at: Frame): Frame {
    return within(inverse(jointIn(position, group)), at);
}

function report(
    assembly: Assembly,
    wires: readonly string[],
    ways: ReadonlyMap<Leg, Way | undefined>,
    touches: readonly Reached[],
    full: ReturnType<WireSearch["fullPlaces"]>
): RouteReport {
    const { units } = assembly.file;
    const cables = cablesIn(assembly).filter(({ id }) => wires.includes(id));
    const used = new Set<string>();
    const routed: RoutedWire[] = [];
    const left: RouteReport["left"] = [];
    const nameOf = ({ isPort, id }: End) => (isPort ? "its device" : id);
    for (const { id, length: long, stops } of cables) {
        const ties = stops.flatMap(({ through }) =>
            through && OWN.test(splitAt(through)[1]) ? [through] : []
        );
        ties.forEach((each) => used.add(each));
        const stuck = [...ways].filter(
            ([{ wire }, way]) => wire === id && !way
        );
        for (const [{ from, to }] of stuck) {
            left.push({
                wire: id,
                why: `There's no way with room for it from ${nameOf(from)} to ${nameOf(to)}`
            });
        }
        if (stuck.length) continue;
        routed.push({
            wire: id,
            length: length(long, units),
            through: [
                ...new Set(
                    stops.flatMap(
                        ({ through, isCarried }) =>
                            (isCarried
                                ? through?.replace(/\.(from|to)$/, "")
                                : through) ?? []
                    )
                )
            ]
        });
    }
    const unheld = [...ways].flatMap(([{ wire, from, to }, way]) =>
        (way?.runs ?? []).some(
            ({ between, ...run }) =>
                between &&
                ((from.isPort && run.from === from.id) ||
                    (to.isPort && run.to === to.id))
        )
            ? [wire]
            : []
    );
    return {
        routed,
        newTies: used.size,
        left,
        unheld,
        tight: full.map(({ id, room, needed }) => ({
            place: id,
            room: length(room, units),
            needed: length(needed, units)
        })),
        touches: touches.map(({ wire, part }) => ({ wire, part }))
    };
}
