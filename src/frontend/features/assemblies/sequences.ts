import type { SceneSequence } from "../../../../skill/src/assembly/scene.ts";
import type { Moved, Playing } from "./assembly-stage";
import { secondsOver } from "./playback";

/** From one step to the next, in seconds: long enough to see what moves. */
const STEP_SECONDS = 1.25;
/** What rounding an amount can add. */
const NEAR = 1e-3;

/** Some steps in a row in one pose, and how far along the first of them is. */
interface SequencePose {
    pose: string;
    at: Moved;
}

export function playSequence({ stops, steps }: SceneSequence): Playing {
    return {
        stops,
        seconds: secondsOver(steps.length - 1, STEP_SECONDS),
        // Nothing unscores, or climbs down the way it went up
        isOneWay: true
    };
}

/** The pose a sequence is in, or on its way to. */
export function poseIn(
    { steps, mover }: SceneSequence,
    amounts: Moved
): string {
    const along = (amounts[mover] ?? 1) - 1;
    const step = Math.ceil(along - NEAR);
    return steps[Math.min(Math.max(step, 0), steps.length - 1)];
}

/** Each pose a sequence goes through, to go to. */
export function posesOf({ steps, stops }: SceneSequence): SequencePose[] {
    const between = (stops.length - 1) / (steps.length - 1);
    return steps.flatMap((pose, i) =>
        pose === steps[i - 1] ? [] : [{ pose, at: stops[i * between] }]
    );
}
