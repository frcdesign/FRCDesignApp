import type { Fastened } from "./fastened.ts";
import { dot, norm, scale, sub } from "./frames.ts";
import { Groups } from "./groups.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, listed } from "./report.ts";
import { isIn, isShaft, slid } from "./shaft-slide.ts";
import { byEntry, isBearing, moved, near, type World } from "./world.ts";

/** How far a bearing has to come out before it's out, in millimeters. */
const OUT = 1.5;
/** How far off one line two bearings can be and still share a shaft, in millimeters. */
const SAME_SHAFT = 0.5;

/** How far apart a shaft's bearings can be and still have plates too stiff to spread, in millimeters: 6 in. Assumed. */
const CLOSE = 152.4;

/**
 * Bearings held in only by their fit. Being trapped between plates counts as well, but not where they're far apart and
 * outside the frame: a hit spreads the ones at a shaft's ends, so each bearing there has to be held to its own.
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
        const along = worlds
            .filter((other) => other !== bearing && isBearing(other.part))
            .map((other) => alongShaft(bearing, other))
            .filter((distance) => distance !== undefined);
        const isEnd =
            along.every((distance) => distance > 0) ||
            along.every((distance) => distance < 0);
        const isApart =
            outside.has(bearing.part.id) &&
            isEnd &&
            along.every((distance) => Math.abs(distance) >= CLOSE);
        return [-1, 1].some((way) => {
            const push = scale(bearing.at.z, way);
            const out = moved(bearing, scale(push, OUT));
            const isStopped = [...holds].some(
                (each) => near(out, each) && overlaps(out.placed, each.placed)
            );
            if (isStopped) return false;
            return (
                isApart ||
                slid(worlds, new Set([bearing]), push, (each) =>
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
                ? `Put screws beside ${it} in tapped holes, with heads that overlap ${it}. Plates outside the frame bend when they're hit, and bearings pop out.`
                : `Consider screws beside ${it} in tapped holes, with heads that overlap ${it}. Lock nuts or a bearing hat work too.`,
            inFile: "A #10 screw 0.72 in from the middle of a 1.125 in bearing misses its flange. In thin plate use lock nuts instead, or the hats find bearing retention lists, then printed ones"
        });
    }
}

/** How far along its shaft another bearing is, if they share one. */
function alongShaft({ at }: World, other: World): number | undefined {
    const way = sub(other.at.origin, at.origin);
    const distance = dot(way, at.z);
    const off = sub(way, scale(at.z, distance));
    return norm(off) < SAME_SHAFT ? distance : undefined;
}
