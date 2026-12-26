/**
 * AndyMark's 6 in pneumatic wheel on its plastic hub, built by `buildPneumaticWheel` (pneumaticWheel.fs). Lengths are in
 * millimeters, measured once off its model. Both its faces are alike, and heights are from its middle.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, string } from "../../../fs/src/cli/tables.ts";
import type { ModelSize, WheelKind } from "./kind.ts";
import { cutFields, type Cut } from "./molded.ts";

interface PneumaticWheel extends ModelSize {
    bore: number;
    /** The bearing's seat in each face. */
    bearing: { diameter: number; depth: number };
    hubDiameter: number;
    webWidth: number;
    /** Its rim, flaring from its inside to a lip each side of the tire. */
    rim: { innerDiameter: number; width: number; lipDiameter: number };
    /** The tire's width where it meets the rim, and the corner its shoulder turns at into its crown. */
    tire: { width: number; innerDiameter: number; shoulderDiameter: number; shoulderWidth: number };
    cuts: Cut[];
}

const WHEELS: Record<string, PneumaticWheel> = {
    "doc/am-pneu-6in-plastic": {
        diameter: 152.4,
        width: 55.626,
        bore: 24.06,
        bearing: { diameter: 28.24, depth: 10.033 },
        hubDiameter: 63.9,
        webWidth: 26.42,
        rim: { innerDiameter: 82.4, width: 42.69, lipDiameter: 103.34 },
        tire: { width: 35.56, innerDiameter: 101.95, shoulderDiameter: 135.32, shoulderWidth: 26.8 },
        cuts: [
            { shape: "hex", count: 6, angle: 0, floor: 19.88, radius: 23.812, across: 9.7, turn: 30 },
            { shape: "round", count: 6, angle: 0, radius: 23.812, diameter: 5.08, screw: "clearance" },
            { shape: "window", count: 6, angle: 30, inner: 17.4, outer: 41, spoke: 6.9, innerFillet: 2.5, outerFillet: 2, boss: { radius: 23.812, diameter: 16.4 } }
        ],
        // Its model's 434016.535, and the air in its tire, which is built solid
        volume: 434016.535 + 36900
    }
};

export const PNEUMATIC: WheelKind = {
    id: "pneumatic",
    models: Object.keys(WHEELS),
    sizes: WHEELS,
    fields({ model }) {
        const wheel = WHEELS[model]!;
        const { rim, tire } = wheel;
        return {
            diameter: mm(wheel.diameter),
            bearingDiameter: mm(wheel.bearing.diameter),
            bearingDepth: mm(wheel.bearing.depth),
            hubDiameter: mm(wheel.hubDiameter),
            webWidth: mm(wheel.webWidth),
            rim: fsFields({ innerDiameter: mm(rim.innerDiameter), width: mm(rim.width), lipDiameter: mm(rim.lipDiameter) }),
            tire: fsFields({
                width: mm(tire.width),
                innerDiameter: mm(tire.innerDiameter),
                shoulderDiameter: mm(tire.shoulderDiameter),
                shoulderWidth: mm(tire.shoulderWidth)
            }),
            bore: fsFields({ shape: string("round"), across: mm(wheel.bore) }),
            cuts: "[" + wheel.cuts.map(cutFields).join(", ") + "]"
        };
    },
    tolerance: 0.02
};
