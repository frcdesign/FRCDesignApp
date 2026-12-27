/**
 * Solid wheels and rollers with no hub or spokes, built by `buildRevolvedWheel` (revolvedWheel.fs): AndyMark's Sushi
 * rollers, The Thrifty Bot's 1 and 2 in solid wheels, and the polybelt rollers. Lengths are in millimeters, measured once off
 * each vendor's STEP file.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, string } from "../../../fs/src/cli/tables.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

interface RevolvedWheel extends ModelSize {
    /** Its diameter at its faces, where it's crowned. */
    edgeDiameter?: number;
    bore: { shape: "hex" | "round"; across: number };
}

const ANDYMARK_ROLLER = { diameter: 24.664, width: 50.8, edgeDiameter: 21.144, color: "#CAD1EE" };

const WHEELS: Record<string, RevolvedWheel> = {
    "am/am-4541": { diameter: 25.4, width: 25.4, bore: { shape: "hex", across: 12.7 }, volume: 9322.467, color: "#404040" },
    "am/am-4590": { diameter: 25.4, width: 25.4, bore: { shape: "hex", across: 9.524 }, volume: 10874.674 },
    "am/am-4592": { diameter: 25.4, width: 25.4, bore: { shape: "hex", across: 5 }, volume: 12320.444, color: "#404040" },
    "ttb/solid-1in": { diameter: 25.4, width: 25.4, bore: { shape: "hex", across: 12.878 }, volume: 9222.43, color: "#0F0F0F" },
    "ttb/solid-2in": { diameter: 50.8, width: 25.4, bore: { shape: "hex", across: 12.878 }, volume: 47833.54, color: "#0F0F0F" },
    "am/am-5199": { ...ANDYMARK_ROLLER, bore: { shape: "hex", across: 9.524 }, volume: 17954.47 },
    "am/am-5176": { ...ANDYMARK_ROLLER, bore: { shape: "hex", across: 12.7 }, volume: 14850.054 },
    "ttb/TTB-0096": { diameter: 41.097, width: 73.025, edgeDiameter: 37.308, bore: { shape: "round", across: 32.186 }, volume: 31373.035, color: "#BFBFBF" }
};

export const REVOLVED: WheelKind = {
    id: "revolved",
    models: Object.keys(WHEELS),
    sizes: WHEELS,
    fields({ model }) {
        const wheel = WHEELS[model]!;
        return {
            diameter: mm(wheel.diameter),
            width: mm(wheel.width),
            edgeDiameter: mm(wheel.edgeDiameter ?? wheel.diameter),
            bore: fsFields({ shape: string(wheel.bore.shape), across: mm(wheel.bore.across) })
        };
    },
    tolerance: 0.02
};
