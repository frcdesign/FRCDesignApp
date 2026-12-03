/**
 * Every kind of wheel, each built by its own FeatureScript (see kind.ts). A model no kind lists is built by
 * `buildSlicedWheel` (slicedWheel.fs), from its reduction.
 */

import { FLEX } from "./flex.ts";
import { FLYWHEEL } from "./flywheel.ts";
import type { WheelKind } from "./kind.ts";
import { MECANUM } from "./mecanum.ts";
import { MOLDED } from "./molded.ts";
import { OMNI } from "./omni.ts";
import { REVOLVED } from "./revolved.ts";
import { STAR } from "./star.ts";
import { STEALTH } from "./stealth.ts";

export const KINDS: readonly WheelKind[] = [REVOLVED, FLEX, STAR, STEALTH, FLYWHEEL, MOLDED, OMNI, MECANUM];

const BY_MODEL = new Map<string, WheelKind>();
for (const kind of KINDS) {
    for (const model of kind.models) {
        const other = BY_MODEL.get(model);
        if (other) throw new Error(`${model} is in both ${other.id} and ${kind.id}`);
        BY_MODEL.set(model, kind);
    }
}

/** The kind building `model`, or none for one still built from its reduction. */
export const kindOf = (model: string): WheelKind | undefined => BY_MODEL.get(model);
