import type { Fastened } from "./fastened.ts";
import { scale } from "./frames.ts";
import { Groups } from "./groups.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, listed } from "./report.ts";
import { isIn, isShaft, slid } from "./shaft-slide.ts";
import { byEntry, isBearing, moved, near, type World } from "./world.ts";

/** How far a bearing has to come out before it's out, in millimeters. */
const OUT = 1.5;

/**
 * Bearings held in only by their fit. Inside the frame, being trapped between plates counts as well. Outside it, a hit
 * bends the plates apart, so each has to be held to its own.
 */
export function checkRetention(
    worlds: readonly World[],
    outside: ReadonlySet<string>,
    fastened: readonly Fastened[],
    welds: readonly (readonly string[])[],
    findings: Finding[]
): void {
    const groups = new Groups<World>();
    const byId = new Map(worlds.map((world) => [world.part.id, world]));
    for (const { screw, nuts, held } of fastened) {
        const still = held.filter((each) => !isShaft(each));
        if (still.length) groups.join([...still, screw, ...nuts]);
    }
    for (const pair of welds) {
        const both = pair.map((id) => byId.get(id)!);
        if (!both.some(isShaft)) groups.join(both);
    }
    const loose = worlds.filter((bearing) => {
        if (!isBearing(bearing.part)) return false;
        const plate = worlds.find(
            (each) =>
                !isBearing(each.part) &&
                !each.part.model.fastener &&
                !isShaft(each) &&
                isIn(bearing, each)
        );
        if (!plate) return false;
        const holds = groups.of(plate);
        const isOut = outside.has(bearing.part.id);
        return [-1, 1].some((way) => {
            const along = scale(bearing.at.z, way);
            const out = moved(bearing, scale(along, OUT));
            const isStopped = [...holds].some(
                (each) => near(out, each) && overlaps(out.placed, each.placed)
            );
            if (isStopped) return false;
            return (
                isOut ||
                slid(worlds, new Set([bearing]), along, (each) =>
                    holds.has(each)
                ) !== undefined
            );
        });
    });
    for (const parts of byEntry(loose)) {
        const ids = parts.map(({ part }) => part.id);
        const isOut = ids.some((id) => outside.has(id));
        const it = ids.length > 1 ? "them" : "it";
        findings.push({
            check: "bearing-retention",
            severity: isOut ? "warning" : "consideration",
            parts: ids,
            message: `Only a tight fit holds ${listed(ids)} in.`,
            fix: isOut
                ? `Put screws beside ${it}, with heads and lock nuts that overlap ${it}. Plates outside the frame bend when they're hit, and bearings pop out.`
                : `Consider screws beside ${it}, with heads and lock nuts that overlap ${it}. Tapped holes or a bearing hat work too.`,
            inFile: "A #10 screw 0.72 in from the middle of a 1.125 in bearing misses its flange. Tapped holes are next best, then the hats find bearing retention lists, then printed ones"
        });
    }
}
