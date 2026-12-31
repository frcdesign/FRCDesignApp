import { axisOf, boundsOnAxis } from "./acts.ts";
import type { Fastened } from "./fastened.ts";
import type { Units } from "./file.ts";
import { touches } from "./floating.ts";
import { add, dot, norm, pointFrom, scale, sub, type Vec3 } from "./frames.ts";
import type { Assembly } from "./load.ts";
import { isWheel } from "./names.ts";
import type { Power } from "./power.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import {
    isIn,
    isShaft,
    reachAlong,
    shaftSize,
    turnedBy
} from "./shaft-slide.ts";
import { MM_IN } from "./shapes.ts";
import {
    besideAxis,
    isBearing,
    length,
    near,
    type World,
    worldsIn
} from "./world.ts";

/** What puts a sideways load on what it's on. */
export const LOADED = /^(gears|pulleys|sprockets|customPulleys|wheels|hubs)\//;
/** How hard a belt, chain or game piece is taken to pull on what a screw holds, in newtons: 50 lb. Assumed. */
const PULL = 222;
/** Half of what bends an alloy steel screw for good, in megapascals. */
const MOST_STRESS = 450;
/** Threads this deep, in screw widths, where its name doesn't say how many it has. */
const THREAD_DEEP = 0.1;
/** How far off an axis something on it can be, in millimeters. */
const ON_AXIS = 1;

/** Shafts with something on them that pulls sideways, held at one place. */
export function checkSupport(
    worlds: readonly World[],
    turning: readonly (readonly [World, World])[],
    power: Power,
    findings: Finding[]
): void {
    for (const shaft of worlds.filter(isShaft)) {
        const loads = turnedBy(shaft, worlds, LOADED);
        if (!loads.length) continue;
        const { at, long, across } = shaftSize(shaft);
        const isAround = (world: World) =>
            world.holes.some((hole) => {
                const beside = besideAxis(hole, at.origin, at.z);
                return (
                    beside !== undefined &&
                    beside.offset < ON_AXIS &&
                    hole.radius > across * 0.4 &&
                    // As wide as a bearing's, which may not be drawn
                    hole.radius < across * 1.25 &&
                    Math.min(beside.to, long) - Math.max(beside.from, 0) > 0.1
                );
            });
        const bearings = turning
            .filter(([, each]) => each === shaft)
            .map(([bearing]) => bearing);
        const driving = new Set(power.turningOn(shaft).map(({ part }) => part));
        const others = worlds.filter(
            (each) =>
                each !== shaft &&
                !isBearing(each.part) &&
                !isShaft(each) &&
                !isCentered(each, at.origin, at.z) &&
                (driving.has(each.part) ||
                    (near(each, shaft) && isAround(each)))
        );
        const held = [
            ...bearings,
            // What a bearing is in is one place with it
            ...others.filter(
                (each) => !bearings.some((bearing) => isIn(bearing, each))
            )
        ];
        if (held.length !== 1) continue;
        const [only] = held;
        findings.push({
            check: "shaft-support",
            severity: "warning",
            parts: [shaft.part.id, only.part.id],
            message: `${labelOf(shaft.part.id)} is only held by ${labelOf(only.part.id)}.`,
            fix: `Hold it at a second place, as far from the first as there's room for. With one, ${listed(loads.map(({ part }) => part.id))} can tip it.`
        });
    }
}

/** Screws that hold a roller or pulley so far out that they could bend. */
export function checkScrewOverhang(
    fastened: readonly Fastened[],
    units: Units,
    findings: Finding[]
): void {
    for (const { screw, held, radius, tip } of fastened) {
        const { origin } = screw.at;
        const axis = scale(screw.at.z, -1);
        const isElsewhere = (each: World) =>
            fastened.some(
                (other) => other.screw !== screw && other.held.includes(each)
            );
        // Tapped for the screw's tip, it's not just on it
        const isPast = (each: World) =>
            isShaft(each) &&
            reachAlong(each, axis).high - dot(origin, axis) > tip + ON_AXIS;
        const around = held.filter(
            (each) =>
                isCentered(each, origin, axis) &&
                !isElsewhere(each) &&
                !isPast(each)
        );
        const loads = loadsOn(
            // One off its axis is bolted down by several
            held.filter((each) => isCentered(each, origin, axis)),
            around
        );
        if (!loads.length) continue;
        const bearings = loads.filter(({ part }) => isBearing(part));
        const supports = held.filter(
            (each) =>
                !loads.includes(each) &&
                !around.includes(each) &&
                !bearings.some((bearing) => isIn(bearing, each))
        );
        const spans = supports.map((each) => spanOn(each, origin, axis));
        const middle = middleOf(loads, origin, axis);
        const before = spans.filter(({ to }) => to <= middle);
        const after = spans.filter(({ from }) => from >= middle);
        const isHeldThere = before.length + after.length < spans.length;
        if (!spans.length || isHeldThere) continue;
        if (before.length && after.length) continue;
        const out = Math.min(
            ...before.map(({ to }) => middle - to),
            ...after.map(({ from }) => from - middle)
        );
        const root = rootOf(screw, radius);
        const stress = (32 * PULL * out) / (Math.PI * root ** 3);
        if (stress <= MOST_STRESS) continue;
        const most = (MOST_STRESS * Math.PI * root ** 3) / (32 * PULL);
        const nearest = supports.reduce((a, b) => {
            const [one, other] = [a, b].map((each) => {
                const { from, to } = spanOn(each, origin, axis);
                return Math.max(from - middle, middle - to);
            });
            return other < one ? b : a;
        });
        findings.push({
            check: "screw-overhang",
            severity: "consideration",
            parts: [
                screw.part.id,
                nearest.part.id,
                ...loads.map(({ part }) => part.id)
            ],
            message: `${labelOf(screw.part.id)} could bend, as it's only held at one end.`,
            fix: `Consider a plate at its other end too, a wider screw, or moving what's on it closer. That's ${length(out, units)} from ${labelOf(nearest.part.id)}, and a screw this wide is good for about ${length(most, units)}. This is a rough estimate, and assumes a 50 lb pull.`
        });
    }
}

/** What pulls on a screw it's on: bearings, wheels and pulleys, or else whatever is wider than the spacers beside it. */
function loadsOn(on: readonly World[], around: readonly World[]): World[] {
    const known = on.filter(
        ({ part }) =>
            isBearing(part) ||
            isWheel(part) ||
            LOADED.test(part.model.part ?? "")
    );
    if (known.length) return known;
    const wide = around.map(({ part }) => {
        const [low, high] = boundsOnAxis(part);
        return high[0] - low[0];
    });
    return around.filter((_, i) => wide[i] > Math.min(...wide) + ON_AXIS);
}

/** Screws and rivets through one part, that hold nothing else to it. */
export function checkAlone(
    assembly: Assembly,
    worlds: readonly World[],
    alone: readonly Pick<Fastened, "screw" | "nuts" | "held">[],
    findings: Finding[]
): void {
    const isRobot = assembly.file.limits?.frame !== undefined;
    for (const { screw, nuts, held } of alone) {
        const [only] = held;
        // What goes in the room left on it can be in the assembly this one goes in
        if (!isRobot && hasRoom(screw, nuts, only)) continue;
        // A stop only touches what it stops in some poses
        const isHolding = assembly.poses.some((pose) =>
            holdsAnother(
                worldsIn(assembly, worlds, pose),
                [screw, ...nuts],
                only
            )
        );
        if (isHolding) continue;
        findings.push({
            check: "screw-alone",
            severity: "warning",
            parts: [screw.part.id, only.part.id],
            message: `${labelOf(screw.part.id)} only goes through ${labelOf(only.part.id)}.`,
            fix: "Put it through what it should hold as well, or leave it out.",
            atMm: screw.at.origin
        });
    }
}

/** Whether there's a gap between a screw's head and its nut that what it's through doesn't fill. */
function hasRoom(screw: World, nuts: readonly World[], only: World): boolean {
    // How much a rivet is made to hold isn't drawn
    if (screw.part.model.fastener === "rivet") return true;
    const { origin } = screw.at;
    const axis = scale(screw.at.z, -1);
    const { from, to } = spanOn(only, origin, axis);
    const ends = nuts.map(
        (nut) => reachAlong(nut, axis).low - dot(origin, axis)
    );
    return from > ON_AXIS || ends.some((end) => end - to > ON_AXIS);
}

/** Whether a screw's head, its nut, or a washer there touches something it doesn't go through, such as a bearing or a rope. */
function holdsAnother(
    worlds: readonly World[],
    fasteners: readonly World[],
    only: World
): boolean {
    const now = (each: World) =>
        worlds.find(({ part }) => part === each.part) ?? each;
    const own = fasteners.map(now);
    const plate = now(only);
    const others = worlds.filter(
        (each) => each !== plate && !own.includes(each)
    );
    const washers = others.filter(
        (each) =>
            each.part.model.fastener !== undefined &&
            own.some((one) => touches(one, each))
    );
    const holding = [...own, ...washers];
    return others.some(
        (each) =>
            each.part.model.fastener === undefined &&
            holding.some((one) => touches(one, each))
    );
}

/** Whether a part is round about an axis, as a spacer or pulley on it is. */
function isCentered({ part, at }: World, origin: Vec3, axis: Vec3): boolean {
    if ("shape" in part.entry.entry && part.entry.entry.shape === "plate") {
        return false;
    }
    const [low, high] = part.model.geometry.bounds;
    const middle = pointFrom(
        at,
        low.map((value, i) => (value + high[i]) / 2) as Vec3
    );
    const away = sub(middle, origin);
    return norm(sub(away, scale(axis, dot(away, axis)))) < ON_AXIS;
}

/** From where to where along an axis a part holds a screw on it, in millimeters. */
function spanOn(world: World, origin: Vec3, axis: Vec3) {
    const holes = world.holes.flatMap((hole) => {
        const beside = besideAxis(hole, origin, axis);
        return beside && beside.offset < ON_AXIS ? [beside] : [];
    });
    if (!holes.length) {
        const { low, high } = reachAlong(world, axis);
        const start = dot(origin, axis);
        return { from: low - start, to: high - start };
    }
    return {
        from: Math.min(...holes.map(({ from }) => from)),
        to: Math.max(...holes.map(({ to }) => to))
    };
}

/** How far along an axis the middle of some parts on it is, in millimeters. */
function middleOf(parts: readonly World[], origin: Vec3, axis: Vec3): number {
    const places = parts.map((each) => {
        const [low, high] = boundsOnAxis(each.part);
        const at = axisOf(each);
        const middle = add(at.origin, scale(at.z, (low[2] + high[2]) / 2));
        return dot(sub(middle, origin), axis);
    });
    return places.reduce((sum, each) => sum + each, 0) / places.length;
}

/** How wide a screw is at the bottom of its thread, in millimeters. */
function rootOf({ part }: World, radius: number): number {
    const [, perInch] = /-(\d+)$/.exec(part.model.thread ?? "") ?? [];
    return perInch
        ? 2 * radius - (1.2269 * MM_IN.in) / Number(perInch)
        : 2 * radius * (1 - 2 * THREAD_DEEP);
}
