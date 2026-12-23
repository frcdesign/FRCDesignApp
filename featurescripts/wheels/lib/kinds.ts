/** Every kind of wheel, each built by its own FeatureScript (see kind.ts). Every model the catalog lists is in one. */

import { COLSON } from "./colson.ts";
import { FLEX } from "./flex.ts";
import { FLYWHEEL } from "./flywheel.ts";
import type { WheelKind } from "./kind.ts";
import { MECANUM } from "./mecanum.ts";
import { MOLDED } from "./molded.ts";
import { OMNI } from "./omni.ts";
import { PERFORMANCE } from "./performance.ts";
import { PNEUMATIC } from "./pneumatic.ts";
import { REVOLVED } from "./revolved.ts";
import { STAR } from "./star.ts";
import { STEALTH } from "./stealth.ts";

export const KINDS: readonly WheelKind[] = [REVOLVED, FLEX, STAR, STEALTH, COLSON, FLYWHEEL, MOLDED, PERFORMANCE, PNEUMATIC, OMNI, MECANUM];

const BY_MODEL = new Map<string, WheelKind>();
for (const kind of KINDS) {
    for (const model of kind.models) {
        const other = BY_MODEL.get(model);
        if (other) throw new Error(`${model} is in both ${other.id} and ${kind.id}`);
        BY_MODEL.set(model, kind);
    }
}

/** The kind building `model`, if any lists it. */
export const kindOf = (model: string): WheelKind | undefined => BY_MODEL.get(model);
