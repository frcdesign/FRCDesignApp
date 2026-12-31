import type { Vec3 } from "./frames.ts";
import { overlaps, SHRINK } from "./overlap.ts";
import { moved, near, type World } from "./world.ts";

/** What's this close to a part, or runs into it. */
export function closeTo(
    world: World,
    worlds: readonly World[],
    mm: number
): readonly World[] {
    const ways = [0, 1, 2].flatMap((axis) =>
        // Parts have to be further into each other than this to overlap
        [mm + SHRINK, -mm - SHRINK].map((by) => {
            const way: Vec3 = [0, 0, 0];
            way[axis] = by;
            return moved(world, way);
        })
    );
    return worlds.filter(
        (other) =>
            other !== world &&
            ways.some(
                (now) => near(now, other) && overlaps(now.placed, other.placed)
            )
    );
}
