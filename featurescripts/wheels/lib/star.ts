/**
 * Star and flap wheels, built by `buildStarWheel` (starWheel.fs): straight tapered teeth round a hub, as WCP's star and
 * 2 tooth flex wheels, AndyMark's compliant stars, REV's flap wheels and the Entrapption star. Lengths are in
 * millimeters, measured once off each vendor's STEP file.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

interface Teeth {
    count: number;
    /** The teeth's flanks run straight from `rootToothWidth` apart at `rootRadius` to `tipToothWidth` at `tipRadius`. */
    rootRadius: number;
    tipRadius: number;
    rootToothWidth: number;
    tipToothWidth: number;
    rootFillet: number;
    tipFillet: number;
    /** Along the axis, at the hub and at the tip. */
    toothThickness: number;
    tipThickness: number;
}

interface StarWheel extends ModelSize, Teeth {
    /** How far out the wheel is its full width. */
    hubRadius: number;
    /** Round the bore, in each face. */
    recess?: { radius: number; depth: number };
    bore: { shape: "hex" | "round"; across: number } | { shape: "maxSpline" };
}

const hex = (across: number) => ({ shape: "hex", across }) as const;

const WCP_COLORS = { soft: "#404040", hard: "#4C4C4C" };

const WCP_6_TOOTH: StarWheel = {
    diameter: 76.2,
    width: 12.7,
    count: 6,
    rootRadius: 15.872,
    tipRadius: 38.1,
    rootToothWidth: 10.636,
    tipToothWidth: 5.331,
    rootFillet: 2.999,
    tipFillet: 3,
    hubRadius: 33.954,
    toothThickness: 11.66,
    tipThickness: 11.66,
    bore: hex(12.746),
    volume: 21386.69,
    color: WCP_COLORS.soft
};

const WCP_9_TOOTH: StarWheel = {
    diameter: 125.162,
    width: 12.7,
    count: 9,
    rootRadius: 20.537,
    tipRadius: 63.502,
    rootToothWidth: 10.264,
    tipToothWidth: 5.694,
    rootFillet: 2.999,
    tipFillet: 3,
    hubRadius: 26.989,
    toothThickness: 12.189,
    tipThickness: 10.199,
    bore: hex(12.748),
    volume: 50543,
    color: WCP_COLORS.hard
};

const WCP_9_TOOTH_ROUND: StarWheel = {
    ...WCP_9_TOOTH,
    hubRadius: 26.998,
    toothThickness: 12.28,
    tipThickness: 10.249,
    bore: { shape: "round", across: 27.996 },
    volume: 44699.2
};

const WCP_2_TOOTH: StarWheel = {
    diameter: 127,
    width: 12.7,
    count: 2,
    rootRadius: 15.874,
    tipRadius: 63.5,
    rootToothWidth: 10.756,
    tipToothWidth: 5.688,
    rootFillet: 25.399,
    tipFillet: 3,
    hubRadius: 27.001,
    toothThickness: 12.12,
    tipThickness: 10.531,
    bore: hex(12.726),
    volume: 18178.1,
    color: WCP_COLORS.hard
};

const ANDYMARK_3_INCH: StarWheel = {
    diameter: 76.2,
    width: 12.7,
    count: 6,
    rootRadius: 15.785,
    tipRadius: 38.1,
    rootToothWidth: 9.208,
    tipToothWidth: 4.38,
    rootFillet: 3.265,
    tipFillet: 2.449,
    hubRadius: 10.252,
    toothThickness: 10.16,
    tipThickness: 10.16,
    bore: hex(9.524),
    volume: 16884.537
};

const ANDYMARK_5_INCH: StarWheel = {
    diameter: 127.177,
    width: 12.7,
    count: 8,
    rootRadius: 22.32,
    tipRadius: 63.589,
    rootToothWidth: 8.641,
    tipToothWidth: 2.527,
    rootFillet: 6.258,
    tipFillet: 1.359,
    hubRadius: 11.217,
    toothThickness: 10.16,
    tipThickness: 10.16,
    bore: hex(9.514),
    volume: 34751.391
};

const ENTRAPPTION: StarWheel = {
    diameter: 120.65,
    width: 12.7,
    count: 10,
    rootRadius: 19.635,
    tipRadius: 60.325,
    rootToothWidth: 9.432,
    tipToothWidth: 2.932,
    rootFillet: 2.063,
    tipFillet: 1.585,
    hubRadius: 60.325,
    toothThickness: 12.7,
    tipThickness: 12.7,
    bore: hex(10.794),
    volume: 46253.253
};

const REV_4_INCH: StarWheel = {
    diameter: 101.6,
    width: 12.7,
    count: 2,
    rootRadius: 12.699,
    tipRadius: 50.8,
    rootToothWidth: 4.791,
    tipToothWidth: 4.741,
    rootFillet: 23.727,
    tipFillet: 2.381,
    hubRadius: 8.736,
    toothThickness: 11.173,
    tipThickness: 11.173,
    bore: hex(12.692),
    volume: 8980.388
};

const REV_6_INCH: StarWheel = {
    diameter: 158.75,
    width: 24.013,
    count: 6,
    rootRadius: 25.396,
    tipRadius: 79.375,
    rootToothWidth: 16.448,
    tipToothWidth: 6.38,
    rootFillet: 9.821,
    tipFillet: 3.5,
    recess: { radius: 17.709, depth: 1.688 },
    hubRadius: 30.899,
    toothThickness: 23.81,
    tipThickness: 23.81,
    bore: { shape: "maxSpline" },
    volume: 115980.732
};

const WHEELS: Record<string, StarWheel> = {
    "wcp/WCP-2204": WCP_6_TOOTH,
    "wcp/WCP-2205": WCP_6_TOOTH,
    "wcp/WCP-2206": WCP_6_TOOTH,
    "wcp/WCP-1811": { ...WCP_2_TOOTH, color: WCP_COLORS.soft },
    "wcp/WCP-1812": WCP_2_TOOTH,
    "wcp/WCP-1813": WCP_2_TOOTH,
    "wcp/WCP-1356": WCP_9_TOOTH_ROUND,
    "wcp/WCP-0406": WCP_9_TOOTH_ROUND,
    "wcp/WCP-1357": WCP_9_TOOTH_ROUND,
    "wcp/WCP-2088": { ...WCP_9_TOOTH, color: WCP_COLORS.soft },
    "wcp/WCP-2089": WCP_9_TOOTH,
    "wcp/WCP-2090": WCP_9_TOOTH,
    "doc/entrapption-5in": ENTRAPPTION,
    "am/am-5740": {
        ...ANDYMARK_3_INCH,
        diameter: 76.183,
        rootRadius: 15.782,
        tipRadius: 38.092,
        rootToothWidth: 9.204,
        tipToothWidth: 4.37,
        rootFillet: 3.262,
        tipFillet: 2.452,
        hubRadius: 10.82,
        bore: hex(12.7),
        volume: 16108.433
    },
    "am/am-5709": ANDYMARK_3_INCH,
    "am/am-5123": { ...ANDYMARK_5_INCH, hubRadius: 11.214, bore: hex(12.688), volume: 33975.287 },
    "am/am-5124": ANDYMARK_5_INCH,
    "rev/REV-21-6567": REV_6_INCH,
    "rev/REV-21-6568": REV_6_INCH,
    "rev/REV-21-2704": REV_4_INCH
};

export const STAR: WheelKind = {
    id: "star",
    models: Object.keys(WHEELS),
    sizes: WHEELS,
    fields(_measured, { model }) {
        const wheel = WHEELS[model]!;
        const { recess, bore } = wheel;
        return {
            count: number(wheel.count),
            // With an odd count, two teeth straddle X, as the vendors' models have them
            angle: wheel.count % 2 === 0 ? "0 * degree" : "90 * degree",
            rootRadius: mm(wheel.rootRadius),
            tipRadius: mm(wheel.tipRadius),
            rootToothWidth: mm(wheel.rootToothWidth),
            tipToothWidth: mm(wheel.tipToothWidth),
            rootFillet: mm(wheel.rootFillet),
            tipFillet: mm(wheel.tipFillet),
            width: mm(wheel.width),
            ...(recess ? { recessRadius: mm(recess.radius), recessDepth: mm(recess.depth) } : {}),
            hubRadius: mm(wheel.hubRadius),
            toothThickness: mm(wheel.toothThickness),
            tipThickness: mm(wheel.tipThickness),
            bore: fsFields({ shape: string(bore.shape), ...("across" in bore ? { across: mm(bore.across) } : {}) })
        };
    },
    tolerance: 0.03
};
