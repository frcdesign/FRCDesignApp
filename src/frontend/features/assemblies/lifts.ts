import { type Lift, liftsOf } from "../../../../skill/src/assembly/motion.ts";
import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";

/** Each continuous elevator's stages, worked out from its cords. */
export function liftsIn({
    motion,
    parts
}: Pick<AssemblyScene, "motion" | "parts">): Lift[] {
    if (!motion) return [];
    return liftsOf(
        motion,
        parts.map(({ place }) => place)
    );
}
