import { actsOf, axisOf, boundsOnAxis } from "./acts.ts";
import type { Part } from "./load.ts";
import type { RunPart } from "./runs.ts";
import type { Fastened } from "./fastened.ts";
import { add, dot, scale, sub, type Vec3 } from "./frames.ts";
import { Groups } from "./groups.ts";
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
/** How far off a shaft's axis what it goes through can be, in millimeters. */
const ON_SHAFT = 1;

/** Shafts that can slide out of what they go through, found by sliding each and seeing what it runs into. */
export function checkShafts(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    welds: readonly (readonly string[])[],
    findings: Finding[]
): void {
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
                scale(shaft.at.z, way),
                isGround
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
            atMm: shaft.at.origin
        });
    }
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
    return "shape" in entry && entry.shape === "shaft";
}

/** The parts of some sets that turn with a shaft, and how far along it each is. */
export function turnedBy(
    shaft: World,
    worlds: readonly World[],
    sets: RegExp
): { part: Part; at: number }[] {
    const { origin, z } = shaft.at;
    const long = shaft.part.model.geometry.bounds[1][2];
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
        // One with a round bore turns on a bearing, not with the shaft
        const isLoose = world.holes.some((hole) => {
            const beside = besideAxis(hole, origin, z);
            return beside !== undefined && beside.offset < 0.5;
        });
        return isLoose ? [] : [{ part: world.part, at: at.from }];
    });
}

/** Whether a shaft goes through a part: a bearing's bore can be hex, so its own axis tells. */
function isAround(world: World, shaft: World): boolean {
    const { part, holes } = world;
    const { origin, z } = shaft.at;
    const [, [radius, , end]] = shaft.part.model.geometry.bounds;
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

/** What parts sliding together push ahead of them, or undefined if they run into something that holds. */
export function slid(
    worlds: readonly World[],
    own: ReadonlySet<World>,
    way: Vec3,
    isGround: (each: World) => boolean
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
                    // Already in it, such as a shaft in a part drawn with a smaller bore
                    if (overlaps(each.placed, other.placed)) continue;
                    if (isGround(other)) return undefined;
                    pushed.add(other);
                }
            }
        }
        pushing = [...pushed];
        pushing.forEach((each) => moving.add(each));
    }
    return [...moving].filter((each) => !own.has(each));
}
