/**
 * Solid wheels and rollers with no hub or spokes, built by `buildRevolvedWheel` (revolvedWheel.fs): AndyMark's Sushi
 * rollers, The Thrifty Bot's 2 in solid wheel, and the polybelt rollers.
 */

import { mm } from "../../../fs/src/cli/tables.ts";
import { boreField, outlinePoints, round } from "./common.ts";
import type { WheelKind } from "./kind.ts";

export const REVOLVED: WheelKind = {
    id: "revolved",
    models: ["am/am-4541", "am/am-4590", "ttb/solid-2in", "am/am-5199", "am/am-5176", "ttb/TTB-0096"],
    fields(measured, wheel) {
        const half = measured.width / 2;
        // Its diameter at its faces: the widest point within a millimeter of them, past any round on their edges
        const edge = Math.max(...outlinePoints(measured.outline).filter(([, z]) => Math.abs(z) > half - 1).map(([x]) => x));
        return {
            diameter: mm(measured.diameter),
            width: mm(measured.width),
            edgeDiameter: mm(round(Math.min(2 * edge, measured.diameter))),
            bore: boreField(measured, wheel)
        };
    },
    tolerance: 0.02
};
