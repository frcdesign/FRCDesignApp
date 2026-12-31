import { isMockup } from "./category.ts";
import { scale, type Vec3 } from "./frames.ts";
import { Groups } from "./groups.ts";
import type { Assembly } from "./load.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, labelOf } from "./report.ts";
import { moved, near, type World } from "./world.ts";

/** Parts this near each other touch, in millimeters: models leave out glue, tape and washers. */
const TOUCH = 1;

/** Where a part is moved to see what it touches: not at all, then toward each side and corner. */
const NUDGES: Vec3[] = [
    [0, 0, 0],
    ...[1, -1].flatMap((way): Vec3[] => [
        [way, 0, 0],
        [0, way, 0],
        [0, 0, way]
    ]),
    ...[1, -1].flatMap((x) =>
        [1, -1].flatMap((y) => [1, -1].map((z): Vec3 => [x, y, z]))
    )
];

/** Whether two parts touch, or are drawn almost touching. */
export function touches(a: World, b: World): boolean {
    return (
        near(grown(a), b) &&
        NUDGES.some((nudge) =>
            overlaps(a.placed, moved(b, scale(nudge, TOUCH)).placed)
        )
    );
}

/** Parts that touch each other but none of the rest. */
export function floatingIn(
    worlds: readonly World[],
    runs: Assembly["runs"] = []
): World[][] {
    const solid = worlds.filter(
        ({ part }) => part.model.geometry.mesh.triangles.length
    );
    const groups = new Groups<World>();
    // One without its tensioner hangs clear of what it goes around
    for (const run of runs) {
        const on = new Set(run.around.map(({ part }) => part));
        groups.join(
            solid.filter(({ part }) => on.has(part) || part.entry === run.entry)
        );
    }
    let pairs = solid.flatMap((a, i) => {
        const wide = grown(a);
        return solid
            .slice(0, i)
            .filter((b) => near(wide, b))
            .map((b) => [a, b] as const);
    });
    for (const nudge of NUDGES) {
        pairs = pairs.filter(([a, b]) => groups.of(a) !== groups.of(b));
        for (const [a, b] of pairs) {
            if (groups.of(a) === groups.of(b)) continue;
            const nudged = moved(b, scale(nudge, TOUCH));
            if (overlaps(a.placed, nudged.placed)) groups.join([a, b]);
        }
    }
    const [largest, ...others] = [
        ...new Set(solid.map((world) => groups.of(world)))
    ].toSorted((a, b) => b.size - a.size);
    // As big as the rest, it's one of several that another assembly holds, such as braces
    return others
        .filter(({ size }) => size < largest.size / 2 || size === 1)
        .map((group) => [...group]);
}

function grown({ box: [least, most] }: World): Pick<World, "box"> {
    return {
        box: [
            least.map((value) => value - TOUCH) as Vec3,
            most.map((value) => value + TOUCH) as Vec3
        ]
    };
}

/** Parts drawn where nothing reaches them. */
export function checkFloating(
    { runs }: Assembly,
    worlds: readonly World[],
    findings: Finding[]
): void {
    const told = findings
        .filter(({ check }) => check === "loose-part")
        .flatMap(({ parts }) => parts);
    const isIn = (id: string, each: string) =>
        id === each || id.startsWith(`${each}/`);
    for (const group of floatingIn(worlds, runs)) {
        // A mockup still counts as what holds a real part
        const ids = group
            .filter(({ part }) => !isMockup(part))
            .map(({ part }) => part.id);
        if (!ids.length) continue;
        if (ids.some((id) => told.some((each) => isIn(id, each)))) continue;
        const [first, ...others] = ids;
        findings.push({
            check: "loose-part",
            severity: "consideration",
            parts: ids,
            message: others.length
                ? `${labelOf(first)} and ${others.length} more touch nothing else.`
                : `${labelOf(first)} touches nothing.`,
            fix: "Check that it's in the right place, and that what holds it is there."
        });
    }
}
