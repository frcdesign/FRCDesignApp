/** How much further an elevator's stages could go, and what stops them. */
import { dot, type Frame } from "./frames.ts";
import { isSolid } from "./hard-stop.ts";
import type { Assembly, Part } from "./load.ts";
import { sizeOfAmount } from "./motion.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, labelOf } from "./report.ts";
import type { StageSlide } from "./slide-overlap.ts";
import { isSame, length, near, type World, worldOf } from "./world.ts";

/** How far apart to look, in millimeters: 1/4 in. */
const STEP = 6.35;
/** Less than this is the rails at a stage's ends and their bumpers, in millimeters: 3 in. Assumed. */
const LARGE = 76;
/** How upright a slide is to be an elevator, as the cosine of its tilt: 45 degrees. */
const UPRIGHT = 0.7;

/** Stages that stop well before they're out of tube to slide along. */
export function checkUnusedTravel(
    assembly: Assembly,
    start: readonly World[],
    stages: readonly StageSlide[],
    findings: Finding[]
): void {
    const { motion, file, places } = assembly;
    for (const { joint, ends, unused } of stages) {
        const { mover: index, axis } = motion.joints[joint];
        const mover = motion.movers[index];
        if (mover.follows || !mover.range) continue;
        if (Math.abs(dot(axis, [0, 0, 1])) < UPRIGHT) continue;
        const followers = stages.filter(
            (each) =>
                motion.movers[motion.joints[each.joint].mover].follows
                    ?.mover === index
        );
        const { range } = mover;
        const name = labelOf(mover.id);
        unused.forEach((own, end) => {
            const far = Math.min(
                own,
                ...followers.map((each) => each.unused[end])
            );
            if (far < LARGE) return;
            const met = meetsFirst(ends[end], (past) =>
                assembly.movedTo({
                    ...amountsAt(end),
                    [mover.id]:
                        range[end] +
                        ((end ? 1 : -1) * past) / sizeOfAmount(mover)
                })
            );
            const [a, b] = met?.map(({ id }) => labelOf(id)) ?? [];
            findings.push({
                check: "unused-travel",
                severity: "consideration",
                parts: [
                    ...new Set([mover.id, ...(met ?? []).map(({ id }) => id)])
                ],
                message: `${name} leaves ${length(Math.round(far / STEP) * STEP, file.units)} of travel unused at the ${end ? "end" : "start"} of its range.`,
                fix: met
                    ? `Consider moving or shortening what's in the way: ${a} meets ${b}. Or use shorter tubes for the same travel, which are lighter.`
                    : "Consider letting it go further, as nothing is in the way. Or use shorter tubes for the same travel, which are lighter.",
                inFile: "Its moves.range, and the parts at the ends of its tubes"
            });

            /** What runs into what, where it goes past this end of its range. */
            function meetsFirst(
                at: readonly Frame[],
                framesAt: (past: number) => Frame[] | undefined
            ): [Part, Part] | undefined {
                const first = framesAt(STEP);
                if (!first) return undefined;
                const solid = start.flatMap((world, i) =>
                    isSolid(world, assembly, i)
                        ? [
                              {
                                  i,
                                  at: worldOf(world.part, at[i]),
                                  moves: !isSame(at[i], first[i])
                              }
                          ]
                        : []
                );
                const isJoined = new Map<string, boolean>();
                for (let past = STEP; past <= far; past += STEP) {
                    const frames = framesAt(past);
                    if (!frames) return undefined;
                    const now = solid.map(({ i, at, moves }) =>
                        moves ? worldOf(at.part, frames[i]) : at
                    );
                    for (const [m, one] of now.entries()) {
                        if (!solid[m].moves) continue;
                        for (const [n, other] of now.entries()) {
                            if (solid[n].moves && n <= m) continue;
                            if (jointOf(solid[m].i) === jointOf(solid[n].i))
                                continue;
                            if (!near(one, other)) continue;
                            const key = `${m} ${n}`;
                            if (isJoined.get(key)) continue;
                            if (!overlaps(one.placed, other.placed)) continue;
                            // What's in each other already is how they're put together
                            const isIn = overlaps(
                                solid[m].at.placed,
                                solid[n].at.placed
                            );
                            if (!isIn) return [one.part, other.part];
                            isJoined.set(key, true);
                        }
                    }
                }
                return undefined;
            }
        });
    }

    function jointOf(i: number): number | undefined {
        const place = places[i];
        return "at" in place ? place.joint : undefined;
    }

    /** Every stage at the same end of its range. */
    function amountsAt(end: number): Record<string, number> {
        return Object.fromEntries(
            stages.flatMap(({ joint }) => {
                const { id, range, follows } =
                    motion.movers[motion.joints[joint].mover];
                return range && !follows ? [[id, range[end]]] : [];
            })
        );
    }
}
