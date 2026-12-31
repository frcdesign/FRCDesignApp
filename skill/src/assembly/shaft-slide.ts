import { actsAs, actsOf, axisOf, boundsOnAxis, ownAxisOf } from "./acts.ts";
import type { Part } from "./load.ts";
import type { RunPart } from "./runs.ts";
import type { Fastened } from "./fastened.ts";
import {
    add,
    dot,
    type Frame,
    inverse,
    pointFrom,
    scale,
    sub,
    type Vec3
} from "./frames.ts";
import { Groups } from "./groups.ts";
import { isCollar } from "./hardware.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import {
    besideAxis,
    isBearing,
    moved,
    near,
    PARALLEL,
    type World
} from "./world.ts";

/** How far a shaft can slide and still count as held, in millimeters: 1/8 in. Steps, so nothing thin is jumped over. */
const PLAY = [1, 2, 3.2];
const FARTHEST = Math.max(...PLAY);
/** How far off a shaft's axis what it goes through can be, in millimeters. */
const ON_SHAFT = 1;
/** How far from a shaft's end the head of a screw in it can be, in millimeters: 1/4 in, for a spacer that sticks out past it. */
const PAST_END = 6.4;

/** Shafts that can slide out of what they go through, found by sliding each and seeing what it runs into. */
export function checkShafts(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    welds: readonly (readonly string[])[],
    findings: Finding[]
): void {
    const { groups, isJoined } = joinedTo(worlds, fastened, welds);

    for (const shaft of worlds) {
        if (!isShaft(shaft)) continue;
        const own = groups.of(shaft);
        const supports = worlds.filter(
            (each) => !own.has(each) && isAround(each, shaft)
        );
        const holders = new Set(
            worlds.filter(
                (each) =>
                    !isBearing(each.part) &&
                    supports.some(
                        (support) =>
                            isBearing(support.part) && isIn(support, each)
                    )
            )
        );
        // What's bolted to them holds as they do, such as screws beside a bearing
        const holding = new Set(
            [...holders].flatMap((each) => [...groups.of(each)])
        );
        const riding = carriedBy(own, supports, worlds, groups);
        const isGround = (each: World) =>
            holders.has(each) ||
            holding.has(each) ||
            each.part.model.isStandIn ||
            (each.part.model.part === undefined &&
                !isShaft(each) &&
                isJoined.has(each));
        const isHeldUp = supports.some(
            (each) => isBearing(each.part) || isGround(each)
        );
        // Bolted to what its bearings are in, it can't slide in them
        const isBolted =
            holders.size > 0 && [...holders].every((each) => own.has(each));
        if (!isHeldUp || isBolted) continue;
        const loose = [
            { name: "start", way: -1 },
            { name: "end", way: 1 }
        ].flatMap(({ name, way }) => {
            const pushed = slid(
                worlds,
                riding,
                scale(axisOf(shaft).z, way),
                isGround,
                (each) => groups.of(each)
            );
            return pushed ? [{ name, pushed }] : [];
        });
        if (!loose.length) continue;
        const { id } = shaft.part;
        const bearings = loose
            .flatMap(({ pushed }) => pushed)
            .filter(({ part }) => isBearing(part))
            .map(({ part }) => part.id);
        const where =
            loose.length > 1 ? "either way" : `toward its ${loose[0].name}`;
        const fix = bearings.length
            ? `Turn ${listed(bearings)} around, or stop the shaft from outside. It pushes ${bearings.length > 1 ? "them" : "it"} out.`
            : "Stop it with a screw and washer in its end, an e-clip, a collar or spacers.";
        findings.push({
            check: "shaft-slide",
            severity: "warning",
            parts: [id],
            message: `${labelOf(id)} can slide out${loose.length > 1 ? " either way" : ""}.`,
            fix,
            inFile: `It slides ${where}`,
            atMm: axisOf(shaft).origin
        });
    }
}

/** What goes along with each part, as screws and `fixedTo` hold it, shafts among them, and which are held to another. */
export function joinedTo(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    welds: readonly (readonly string[])[]
): { groups: Groups<World>; isJoined: Set<World> } {
    const groups = new Groups<World>();
    const byId = new Map(worlds.map((world) => [world.part.id, world]));
    const isJoined = new Set<World>();
    for (const { screw, nuts, held } of fastened) {
        groups.join([screw, ...nuts, ...held]);
        if (held.length > 1) held.forEach((each) => isJoined.add(each));
    }
    for (const pair of welds) {
        const both = pair.map((id) => byId.get(id)!);
        groups.join(both);
        both.forEach((each) => isJoined.add(each));
    }

    const endScrews = worlds.filter(isEndScrew);
    const collars = worlds.filter(isCollar);
    for (const shaft of worlds.filter(isShaft)) {
        const inEnds = endScrews.filter((screw) => isInEnd(screw, shaft));
        const clamped = collars.filter((collar) => isClampedOn(collar, shaft));
        groups.join([shaft, ...inEnds, ...clamped]);
    }
    return { groups, isJoined };
}

function isEndScrew({ part }: World): boolean {
    return part.model.part === "hardware/shaftEndScrew";
}

/** Whether a screw is on a shaft's axis, with the underside of its head by one of its ends. */
function isInEnd(screw: World, shaft: World): boolean {
    const along = placeOn(screw, shaft);
    if (along === undefined) return false;
    const { long } = shaftSize(shaft);
    return Math.min(Math.abs(along), Math.abs(along - long)) < PAST_END;
}

/** Whether a collar is on a shaft. Its bore can be hex, which isn't a hole, so its axis tells. */
function isClampedOn(collar: World, shaft: World): boolean {
    const along = placeOn(collar, shaft);
    return along !== undefined && along > 0 && along < shaftSize(shaft).long;
}

/** How far along a shaft a part on the same axis is, in millimeters. */
function placeOn({ at: { origin, z } }: World, shaft: World) {
    const { at } = shaftSize(shaft);
    const away = sub(origin, at.origin);
    const along = dot(away, at.z);
    const isOn =
        Math.hypot(...sub(away, scale(at.z, along))) < ON_SHAFT &&
        Math.abs(dot(z, at.z)) > PARALLEL;
    return isOn ? along : undefined;
}

/** All that goes along with a shaft that's joined to more than itself: the bearings in it, and what turns in those. */
function carriedBy(
    own: ReadonlySet<World>,
    supports: readonly World[],
    worlds: readonly World[],
    groups: Groups<World>
): Set<World> {
    const riding = new Set(own);
    const others = new Set(
        worlds.filter(({ part }) => isBearing(part) || isRun(part))
    );
    [...supports, ...own].forEach((each) => others.delete(each));
    let found = 0;
    while (found !== riding.size) {
        found = riding.size;
        for (const each of others) {
            const { part } = each;
            const isRiding = isRun(part)
                ? part.around.every((one) =>
                      [...riding].some((world) => world.part === one.part)
                  )
                : [...riding].some((one) => isIn(each, one));
            if (!isRiding) continue;
            others.delete(each);
            groups.of(each).forEach((one) => riding.add(one));
            if (isRun(part)) continue;
            for (const shaft of worlds) {
                if (!isShaft(shaft) || !isAround(each, shaft)) continue;
                groups.of(shaft).forEach((one) => riding.add(one));
            }
        }
    }
    return riding;
}

function isRun(part: Part): part is RunPart {
    return "run" in part;
}

/** Each bearing with a shaft through it. */
export function shaftsInBearings(worlds: readonly World[]): [World, World][] {
    const shafts = worlds.filter(isShaft);
    return worlds
        .filter(({ part }) => isBearing(part))
        .flatMap((bearing) =>
            shafts
                .filter((shaft) => isAround(bearing, shaft))
                .map((shaft): [World, World] => [bearing, shaft])
        );
}

export function isShaft({ part }: World): boolean {
    const { entry } = part.entry;
    return (
        ("shape" in entry && entry.shape === "shaft") ||
        actsAs(part, "shaft") !== undefined
    );
}

export interface ShaftSize {
    /** Along its Z, from its start. */
    at: Frame;
    /** In millimeters, as the rest are. */
    long: number;
    /** How wide it is at its narrowest. */
    across: number;
    /** How far out its corners are. */
    radius: number;
}

const measured = new WeakMap<Part, Omit<ShaftSize, "at">>();

/** Where a shaft goes and its size, whichever way it was drawn. */
export function shaftSize({ part, at }: World): ShaftSize {
    let size = measured.get(part);
    if (!size) {
        size = sizeAlong(part);
        measured.set(part, size);
    }
    return { ...size, at: axisOf({ part, at }) };
}

function sizeAlong(part: Part): Omit<ShaftSize, "at"> {
    const { triangles } = part.model.geometry.mesh;
    const own = ownAxisOf(part);
    const back = own && inverse(own);
    const low = [Infinity, Infinity];
    const high = [-Infinity, -Infinity];
    let [long, radius] = [0, 0];
    for (let i = 0; i < triangles.length; i += 3) {
        const [a, b, c] = triangles.subarray(i, i + 3);
        const [x, y, z] = back ? pointFrom(back, [a, b, c]) : [a, b, c];
        [x, y].forEach((value, k) => {
            low[k] = Math.min(low[k], value);
            high[k] = Math.max(high[k], value);
        });
        long = Math.max(long, z);
        radius = Math.max(radius, Math.hypot(x, y));
    }
    return {
        long,
        radius,
        across: Math.min(high[0] - low[0], high[1] - low[1])
    };
}

/** The parts of some sets that turn with a shaft, and how far along it each is. */
export function turnedBy(
    shaft: World,
    worlds: readonly World[],
    sets: RegExp
): { part: Part; at: number }[] {
    const {
        at: { origin, z },
        long
    } = shaftSize(shaft);
    return worlds.flatMap((world) => {
        const {
            model,
            entry: { entry }
        } = world.part;
        const made =
            actsOf(world.part.entry)?.as ??
            ("shape" in entry ? entry.shape : "");
        if (!sets.test(model.part ?? `${made}s/`)) return [];
        const own = axisOf(world);
        const at = besideAxis(
            {
                radius: 0,
                start: own.origin,
                end: add(own.origin, own.z)
            },
            origin,
            z
        );
        if (!at || at.offset > 0.5 || at.to < 0 || at.from > long) return [];
        // One with a round bore turns on a bearing, not with the shaft, unless a hex insert is pressed into it
        const isLoose =
            world.holes.some((hole) => {
                const beside = besideAxis(hole, origin, z);
                return beside !== undefined && beside.offset < 0.5;
            }) &&
            !worlds.some(
                (each) =>
                    each.part.model.part === "shaftHardware/printInsert" &&
                    isIn(each, world)
            );
        return isLoose ? [] : [{ part: world.part, at: at.from }];
    });
}

/** Whether a shaft goes through a part: a bearing's bore can be hex, so its own axis tells. */
function isAround(world: World, shaft: World): boolean {
    const { part, holes } = world;
    const {
        at: { origin, z },
        long: end,
        across
    } = shaftSize(shaft);
    const radius = across / 2;
    const isWithin = (from: number, to: number) =>
        Math.min(to, end) - Math.max(from, 0) > 0.1;
    if (isBearing(part)) {
        const at = axisOf(world);
        const away = sub(at.origin, origin);
        const depth = dot(away, z);
        const off = sub(away, scale(z, depth));
        const way = dot(at.z, z);
        const [low, high] = boundsOnAxis(part).map(
            (corner) => depth + corner[2] * Math.sign(way)
        );
        return (
            Math.abs(way) > PARALLEL &&
            Math.hypot(...off) < ON_SHAFT &&
            isWithin(Math.min(low, high), Math.max(low, high))
        );
    }
    if (!isNearby(world, shaft)) return false;
    return holes.some((hole) => {
        if (hole.radius <= radius * 0.8) return false;
        const beside = besideAxis(hole, origin, z);
        return (
            beside !== undefined &&
            beside.offset < ON_SHAFT &&
            isWithin(beside.from, beside.to)
        );
    });
}

/** Whether two parts are near enough for one's axis to be on the other's. */
function isNearby({ box: [least, most] }: World, { box }: World): boolean {
    return least.every(
        (value, i) =>
            value <= box[1][i] + ON_SHAFT && box[0][i] <= most[i] + ON_SHAFT
    );
}

/** Whether a bearing is in one of a part's holes. */
export function isIn(bearing: World, world: World): boolean {
    if (!isNearby(bearing, world)) return false;
    const { origin, z } = axisOf(bearing);
    const [low, high] = boundsOnAxis(bearing.part);
    return world.holes.some((hole) => {
        if (hole.radius >= high[0] * 1.2) return false;
        const beside = besideAxis(hole, origin, z);
        return (
            beside !== undefined &&
            beside.offset < ON_SHAFT &&
            Math.min(beside.to, high[2]) - Math.max(beside.from, low[2]) > 0.1
        );
    });
}

/** Whether all of one part is behind another but for a sliver, as two that touch are when they're drawn a little into each other. */
function isBehind(world: World, other: World, way: Vec3): boolean {
    const { high } = reachAlong(world, way);
    return high - reachAlong(other, way).low < PLAY[0];
}

/** How far a part reaches along a direction, from where to where, in millimeters. */
export function reachAlong({ part, at }: World, way: Vec3) {
    const { triangles } = part.model.geometry.mesh;
    const [x, y, z] = [dot(at.x, way), dot(at.y, way), dot(at.z, way)];
    const start = dot(at.origin, way);
    let [low, high] = [Infinity, -Infinity];
    for (let i = 0; i < triangles.length; i += 3) {
        const to =
            start +
            triangles[i] * x +
            triangles[i + 1] * y +
            triangles[i + 2] * z;
        low = Math.min(low, to);
        high = Math.max(high, to);
    }
    return { low, high };
}

/** What parts sliding together push ahead of them, with what's joined to it, or undefined if they run into something that holds. */
export function slid(
    worlds: readonly World[],
    own: ReadonlySet<World>,
    way: Vec3,
    isGround: (each: World) => boolean,
    joined: (each: World) => Iterable<World> = (each) => [each]
): World[] | undefined {
    const moving = new Set(own);
    let pushing = [...own];
    while (pushing.length) {
        const pushed = new Set<World>();
        for (const each of pushing) {
            for (const distance of PLAY) {
                const now = moved(each, scale(way, distance));
                for (const other of worlds) {
                    if (moving.has(other) || pushed.has(other)) continue;
                    if (!near(now, other)) continue;
                    if (!overlaps(now.placed, other.placed)) continue;
                    // Already in it, such as a shaft in a part drawn with a smaller bore. An end screw's head only starts in what it holds
                    const isAgainst =
                        (isEndScrew(each) && distance === FARTHEST) ||
                        isBehind(each, other, way);
                    if (!isAgainst && overlaps(each.placed, other.placed))
                        continue;
                    for (const one of joined(other)) {
                        if (isGround(one)) return undefined;
                        if (!moving.has(one)) pushed.add(one);
                    }
                }
            }
        }
        pushing = [...pushed];
        pushing.forEach((each) => moving.add(each));
    }
    return [...moving].filter((each) => !own.has(each));
}
