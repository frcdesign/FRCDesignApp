import {
    amountsBetween,
    type Lift,
    wayOfLift
} from "../../../../skill/src/assembly/motion.ts";
import type { Moved, Playing } from "./assembly-stage";
import { isKnown, type Timed } from "./real-time";

/** The longest anything plays for, from its first stop to its last. */
const MOST_SECONDS = 10;
/** How long what goes both ways stays at each end as fast as it really goes, to see it stop. */
const REST_SECONDS = 0.5;

/** Times what it usually takes, or as fast as it really goes. */
export type Speed = number | "real";

/** How what plays gets from one end to the other. */
interface Pace {
    seconds: number;
    /** How far through its stops it is once some of that has passed, both from 0 to 1. */
    partAt: (share: number) => number;
    shareAt: (part: number) => number;
    /** How long it then stays there. */
    rest: number;
}

/** How long to take over some steps, each this long where there are few. */
export function secondsOver(steps: number, each: number): number {
    return Math.min(each * steps, MOST_SECONDS);
}

/** What's played at the speed someone picked, which is the usual one where how fast it really goes isn't known. */
export function paceOf(
    { seconds, real }: Playing,
    speed: Speed,
    isBack: boolean
): Pace {
    if (speed !== "real" || !isKnown(real)) {
        return {
            seconds: seconds / (speed === "real" ? 1 : speed),
            partAt: eased,
            shareAt: uneased,
            rest: 0
        };
    }
    const times = isBack ? real.back : real.there;
    const whole = times[times.length - 1].seconds;
    return {
        seconds: whole,
        partAt: (share) => between(times, "seconds", share * whole, "part"),
        shareAt: (part) => between(times, "part", part, "seconds") / whole,
        rest: REST_SECONDS
    };
}

/** What one is where the other has got to this, between the nearest two. */
function between(
    times: readonly Timed[],
    from: keyof Timed,
    value: number,
    to: keyof Timed
): number {
    const next = times.findIndex((each) => each[from] >= value);
    if (next < 0) return times[times.length - 1][to];
    if (next === 0) return times[0][to];
    const [a, b] = [times[next - 1], times[next]];
    const some = (value - a[from]) / (b[from] - a[from]);
    return a[to] + (b[to] - a[to]) * some;
}

/** Slow at both ends, from 0 to 1. */
export function eased(part: number): number {
    return part * part * (3 - 2 * part);
}

/** What `eased` makes this of. */
export function uneased(part: number): number {
    return 0.5 - Math.sin(Math.asin(1 - 2 * part) / 3);
}

/** How far each driver is some of the way, from 0 to 1, through the stops. */
export function amountsAt(
    stops: readonly Moved[],
    part: number,
    lifts?: readonly Lift[]
): Moved {
    const along = part * (stops.length - 1);
    const i = Math.min(Math.floor(along), stops.length - 2);
    // One stop is held
    if (i < 0) return stops[0];
    return amountsBetween(stops[i], stops[i + 1], along - i, lifts);
}

/** How far through the stops, from 0 to 1, comes nearest to these amounts. */
export function partOf(
    allStops: readonly Moved[],
    allAmounts: Moved,
    lifts: readonly Lift[] = []
): number {
    // A lift's stages take turns, so only its height goes evenly
    const even = lifts.filter((lift) =>
        allStops.every((to, i) => {
            const from = allStops[i - 1] ?? to;
            const isStill = lift.every(
                ({ id }) => (to[id] ?? 0) === (from[id] ?? 0)
            );
            return isStill || wayOfLift(lift, from, to) !== 0;
        })
    );
    const stops = allStops.map((stop) => withHeights(stop, even));
    const amounts = withHeights(allAmounts, even);
    // A slide's inches and a turn's degrees count the same, by how far each goes
    const spans = idsOf(stops).flatMap((id): [string, number][] => {
        const each = stops.map((stop) => stop[id] ?? 0);
        const span = Math.max(...each) - Math.min(...each);
        return span > 0 ? [[id, span]] : [];
    });
    let best = { gap: Infinity, along: 0 };
    for (const [i, to] of stops.entries()) {
        if (i === 0) continue;
        const from = stops[i - 1];
        const steps = spans.map(([id, span]) => ({
            step: ((to[id] ?? 0) - (from[id] ?? 0)) / span,
            gone: ((amounts[id] ?? 0) - (from[id] ?? 0)) / span
        }));
        const size = steps.reduce((sum, { step }) => sum + step ** 2, 0);
        const across = steps.reduce(
            (sum, { step, gone }) => sum + step * gone,
            0
        );
        const some = size ? Math.min(1, Math.max(0, across / size)) : 0;
        const gap = steps.reduce(
            (sum, { step, gone }) => sum + (gone - step * some) ** 2,
            0
        );
        if (gap < best.gap - 1e-9) best = { gap, along: i - 1 + some };
    }
    return stops.length > 1 ? best.along / (stops.length - 1) : 0;
}

/** With how high each lift is in place of how far each of its stages is. */
function withHeights(amounts: Moved, lifts: readonly Lift[]): Moved {
    const rest = { ...amounts };
    for (const lift of lifts) {
        let height = 0;
        for (const { id, size } of lift) {
            height += (amounts[id] ?? 0) * size;
            delete rest[id];
        }
        rest[lift[0].id] = height;
    }
    return rest;
}

function idsOf(stops: readonly Moved[]): string[] {
    return [...new Set(stops.flatMap((stop) => Object.keys(stop)))];
}
