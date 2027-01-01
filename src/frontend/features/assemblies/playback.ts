import {
    amountsBetween,
    type Lift,
    wayOfLift
} from "../../../../skill/src/assembly/motion.ts";
import type { Moved } from "./assembly-stage";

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
