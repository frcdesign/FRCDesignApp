/**
 * AndyMark's 4 in Performance wheels, built by `buildPerformanceWheel` (performanceWheel.fs): an aluminum hub dished
 * from below, with a plain tread. Lengths are in millimeters, measured once off each model, and heights are from the
 * middle of the wheel's width.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, string } from "../../../fs/src/cli/tables.ts";
import type { ModelSize, WheelKind } from "./kind.ts";
import { cutFields, type Cut } from "./molded.ts";

interface PerformanceWheel extends ModelSize {
    /** The height of its top face, which a hex hub's boss rises from. */
    top: number;
    boss?: number;
    /** The height of its web's underside. */
    web: number;
    /** The middle of its tread's width. */
    treadCenter: number;
    bore: { shape: "hex" | "round"; across: number };
    /** The seat for its bearing's flange, in the web's underside. */
    flange?: { diameter: number; depth: number };
}

const RIM_DIAMETER = 93.98;
const TREAD_WIDTH = 25.4;
const DISH = { diameter: 83.82, fillet: 11.43 };
const CUTS: Cut[] = [
    { shape: "round", count: 6, angle: 0, radius: 23.812, diameter: 4.04, screw: "10_32" },
    { shape: "window", count: 6, angle: 30, inner: 19.05, outer: 42.23, spoke: 4.76, innerFillet: 3.5, outerFillet: 5, boss: { radius: 23.812, diameter: 8.76 } }
];

const WHEELS: Record<string, PerformanceWheel> = {
    "doc/am-perf-4in-hex": { diameter: 101.6, width: 31.75, top: 12.7, boss: 19.05, web: -3.175, treadCenter: -1.588, bore: { shape: "hex", across: 12.7 }, volume: 99014.262 },
    "doc/am-perf-4in-bearing": { diameter: 101.6, width: 28.575, top: 14.288, web: -1.588, treadCenter: 0, bore: { shape: "round", across: 28.575 }, flange: { diameter: 31.75, depth: 1.588 }, volume: 90350.779 }
};

export const PERFORMANCE: WheelKind = {
    id: "performance",
    models: Object.keys(WHEELS),
    sizes: WHEELS,
    fields({ model }) {
        const wheel = WHEELS[model]!;
        return {
            diameter: mm(wheel.diameter),
            top: mm(wheel.top),
            ...(wheel.boss && { bossDiameter: mm(wheel.boss) }),
            web: mm(wheel.web),
            rimDiameter: mm(RIM_DIAMETER),
            treadWidth: mm(TREAD_WIDTH),
            treadCenter: mm(wheel.treadCenter),
            dishDiameter: mm(DISH.diameter),
            dishFillet: mm(DISH.fillet),
            ...(wheel.flange && { flange: fsFields({ diameter: mm(wheel.flange.diameter), depth: mm(wheel.flange.depth) }) }),
            bore: fsFields({ shape: string(wheel.bore.shape), across: mm(wheel.bore.across) }),
            cuts: "[" + CUTS.map(cutFields).join(", ") + "]"
        };
    },
    tolerance: 0.015
};
