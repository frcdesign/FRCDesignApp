/** Shafts, and what's on them, found by where they are, since a part from CAD doesn't say it's one. */
import { actsOf, axisOf } from "./acts.ts";
import {
    add,
    dot,
    type Frame,
    pointFrom,
    scale,
    sub,
    turnedAbout
} from "./frames.ts";
import { holds } from "./overlap.ts";
import { isInBore } from "./turned.ts";
import { isBearing, near, type World } from "./world.ts";

/** The library's sets of parts that go on shafts. */
const ON_SHAFTS =
    /^(gears|sprockets|(customP|p)ulleys|wheels|shaftHardware|shaftSpacers|customSpacers|shaftCollars)\//;
/** How far from the middle a round part's own can be, in millimeters. */
const OFF_CENTER = 1.5;
/** How far past a shaft's surface what's on it is looked for, in millimeters. */
const CLEARANCE = 1;
/** The biggest shaft's radius looked for, in millimeters: 1.25 in. */
const WIDEST = 32;
const DIRECTIONS = Array.from({ length: 12 }, (_, i) => i * 30);

interface Shaft {
    world: World;
    /** Along its Z. */
    axis: Frame;
    isInBearing: boolean;
}

function shaftsIn(worlds: readonly World[]): Shaft[] {
    const found = new Map<World, Shaft>();
    for (const hub of worlds) {
        const { part } = hub;
        const isHeld = isBearing(part);
        if (
            !isHeld &&
            !actsOf(part.entry) &&
            !ON_SHAFTS.test(part.model.part ?? "")
        ) {
            continue;
        }
        for (const world of worlds) {
            if (world === hub || world.part.model.fastener) continue;
            const known = found.get(world);
            if (known && (known.isInBearing || !isHeld)) continue;
            if (!near(hub, world) || !isInBore(hub, world)) continue;
            found.set(world, { world, axis: axisOf(hub), isInBearing: isHeld });
        }
    }
    return [...found.values()];
}

/** Whether a part is held by being a shaft in a bearing, or round and on a shaft. */
export function heldByShafts(
    worlds: readonly World[]
): (world: World) => boolean {
    let shafts: Shaft[] | undefined;
    return (world) => {
        shafts ??= shaftsIn(worlds);
        return shafts.some((shaft) =>
            shaft.world === world
                ? shaft.isInBearing
                : near(shaft.world, world) && isOn(shaft, world)
        );
    };
}

function isOn({ world: shaft, axis }: Shaft, world: World): boolean {
    const [least, most] = world.box;
    const middle = scale(add(least, most), 0.5);
    const away = sub(middle, axis.origin);
    const isCentered = [axis.x, axis.y].every(
        (across) => Math.abs(dot(away, across)) < OFF_CENTER
    );
    if (!isCentered) return false;
    const along = dot(away, axis.z);
    const around = DIRECTIONS.filter((degrees) => {
        const { x } = turnedAbout("z", degrees);
        const spot = (radius: number) =>
            pointFrom(axis, [x[0] * radius, x[1] * radius, along]);
        for (let radius = WIDEST; radius > 0; radius -= CLEARANCE / 2) {
            if (!holds(shaft.placed, spot(radius))) continue;
            return holds(world.placed, spot(radius + CLEARANCE));
        }
        return false;
    });
    // A keyway or set screw can take some of it away
    return around.length > DIRECTIONS.length * 0.7;
}
