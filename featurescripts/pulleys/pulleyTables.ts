/**
 * FRCDesign's library timing pulleys, generated for FRCDesignApp: WCP's, AndyMark's, Last Anvil's, REV's and The Thrifty
 * Bot's HTD 5mm, GT2 3mm and RT25 pulleys, each built from a few dimensions measured from its vendor's STEP file (`Shape`).
 *
 * The studio asks Vendor, Belt, Bore, Teeth and Width, each shown only where more than one is made with the choices
 * before it (`LookupTable`). FRCDesign stores its configurations in documents, so never rename or remove a released
 * option id.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest, type Key } from "../../fs/src/cli/part-sets.ts";
import { Enum, inch, mm, number, string } from "../../fs/src/cli/tables.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { boreEnum } from "../core/lib/bores.ts";
import { listedPartNumber } from "../core/lib/pages.ts";

export const PulleyVendor = new Enum("PulleyVendor", ["WCP", "AM", "LAI", "REV", "TTB"], {
    WCP: "WCP",
    AM: "AndyMark",
    LAI: "LAI",
    REV: "REV",
    TTB: "ThriftyBot"
});
const VENDOR_NAMES: Record<string, string> = {
    WCP: "West Coast Products",
    AM: "AndyMark",
    LAI: "Last Anvil Innovations",
    REV: "REV Robotics",
    TTB: "The Thrifty Bot"
};
export const PulleyBelt = new Enum("PulleyBelt", ["HTD_5MM", "GT2_3MM", "RT25"], { HTD_5MM: "HTD 5mm", GT2_3MM: "GT2 3mm", RT25: "RT25" });
// Each belt's pitch, how far in from the pitch circle its pulleys' lands are, and their grooves' bottoms
// (robotPulleyCommon.fs's `getPulleyGroove`), in mm
const BELTS: Record<string, { pitch: number; land: number; tipDepth: number; tipSpread: number; tipRadius: number }> = {
    HTD_5MM: { pitch: 5, land: 0.5715, tipDepth: 0.8097, tipSpread: 0.3302, tipRadius: 1.1938 },
    GT2_3MM: { pitch: 3, land: 0.381, tipDepth: 0.29, tipSpread: 0, tipRadius: 0.925 },
    RT25: { pitch: 6.35, land: 0.5588, tipDepth: 0.6113, tipSpread: 0, tipRadius: 1.8017 }
};
export const PulleyBore = boreEnum("PulleyBore", ["SPLINE_XS", "HEX_1_2", "HEX_3_8", "HXL", "MAX_SPLINE", "FALCON", "KEY_8MM", "RS550", "RS775", "BEARING", "HUB"]);
export const PulleyMaterial = new Enum("PulleyMaterial", ["ALUMINUM", "PLASTIC"], { ALUMINUM: "Aluminum", PLASTIC: "Plastic" });
export const PulleyWidth = new Enum("PulleyWidth", ["MM_9", "MM_15", "MM_18", "MM_18_5", "MM_15_X2", "IN_5_16", "IN_1_2", "IN_1"], {
    MM_9: "9 mm",
    MM_15: "15 mm",
    MM_18: "18 mm",
    MM_18_5: "18.5 mm",
    MM_15_X2: "2x 15 mm",
    IN_5_16: "5/16 in",
    IN_1_2: "1/2 in",
    IN_1: "1 in"
});

// Shapes

/** A flange, `thickness` thick beyond the teeth: flat, or flared away from them by `rise` from `flatDiameter` to its rim. */
interface Flange {
    diameter: number;
    thickness: number;
    flatDiameter?: number;
    rise?: number;
}

/** Holes through the pulley, one at each angle (degrees about Z from +X), `radius` out. */
interface Holes {
    radius: number;
    diameter: number;
    angles: readonly number[];
    // A hex pocket for a nut in each end, a corner toward +X, down to `nutFloor` from the pulley's middle
    nutAcross?: number;
    nutFloor?: number;
}

/** Windows, each a sector of the annulus from `inner` to `outer`: cut through, or from each side down to `floor`. */
interface Windows {
    inner: number;
    outer: number;
    sweep: number;
    angles: readonly number[];
    floor?: number;
}

/** A pulley's dimensions, in mm: alike each side of its middle, which heights are from. */
export interface Shape {
    teethWidth: number;
    // Its teeth's tips cut back to this, where Robot pulley's are a sliver brepkit can't unite
    tipDiameter?: number;
    // None on a slice
    flange?: Flange;
    // Its faces inside the flange, from its axis out: each one's outer diameter and height
    faces?: readonly (readonly [diameter: number, height: number])[];
    holes?: readonly Holes[];
    windows?: readonly Windows[];
    // Its bore's size, where its bore alone (`BORE_FIELDS`) doesn't give it
    bore?: Record<string, number>;
}

/** Every `step` degrees, from `start`. */
const every = (step: number, start = 0): number[] => Array.from({ length: 360 / step }, (_, i) => start + i * step);

/** WCP's aluminum HTD flanges and hub, in mm, the same at both widths, from its drawings and STEP files. */
interface HtdShape {
    // 1 mm thick, flat out to `flatDiameter` on their outside, then flared by `flareAngle` (degrees)
    flangeDiameter: number;
    flatDiameter: number;
    flareAngle: number;
    hubDiameter: number;
    // Past the hub to the pulley's ends; without one the hub reaches them
    bossDiameter?: number;
    // A pocket in each side, from the boss out, down to a web between them
    pocketDiameter?: number;
}

const HTD_FLANGE_THICKNESS = 1;
// Past each flange, below a boss
const HTD_HUB_LENGTH = 0.75;
const HTD_WEB_THICKNESS = 3.175;
const SPLINE_XS_BOSS = 11.112;
const HEX_BOSS = 19.05;

const HTD_SHAPES: Record<number, HtdShape> = {
    12: { flangeDiameter: 23, flatDiameter: 20, flareAngle: 15, hubDiameter: 14 },
    14: { flangeDiameter: 26, flatDiameter: 21.5, flareAngle: 9.5, hubDiameter: 17, bossDiameter: SPLINE_XS_BOSS },
    15: { flangeDiameter: 28, flatDiameter: 24, flareAngle: 10, hubDiameter: 17.8, bossDiameter: SPLINE_XS_BOSS },
    16: { flangeDiameter: 29, flatDiameter: 24.5, flareAngle: 9.5, hubDiameter: 20, bossDiameter: SPLINE_XS_BOSS },
    18: { flangeDiameter: 32, flatDiameter: 27.5, flareAngle: 9.5, hubDiameter: 23, bossDiameter: SPLINE_XS_BOSS },
    20: { flangeDiameter: 36, flatDiameter: 31, flareAngle: 15, hubDiameter: 25, bossDiameter: SPLINE_XS_BOSS },
    24: { flangeDiameter: 42, flatDiameter: 38, flareAngle: 9.5, hubDiameter: 30.5, bossDiameter: SPLINE_XS_BOSS },
    30: { flangeDiameter: 51, flatDiameter: 46.6, flareAngle: 9.5, hubDiameter: 39, bossDiameter: SPLINE_XS_BOSS, pocketDiameter: 34.238 },
    36: { flangeDiameter: 60, flatDiameter: 56, flareAngle: 9.5, hubDiameter: 47, bossDiameter: SPLINE_XS_BOSS, pocketDiameter: 42.238 }
};
// The drawings' Inner Width and Overall Width: 0.405 in. and 9/16 in., 0.7175 in. and 7/8 in.
const HTD_WIDTHS: Record<string, { teeth: number; overall: number }> = {
    MM_9: { teeth: 10.2875, overall: 14.2875 },
    MM_15: { teeth: 18.225, overall: 22.225 }
};

/** A WCP aluminum HTD pulley: a 1/2 in. hex one is its SplineXS one with a bigger boss, but the 15T, which has none. */
function htdShape(teeth: number, bore: string, width: string): Shape {
    const shape = HTD_SHAPES[teeth]!;
    const hex = bore === "HEX_1_2";
    const boss = hex ? (teeth === 15 ? undefined : HEX_BOSS) : shape.bossDiameter;
    const { teeth: teethWidth, overall } = HTD_WIDTHS[width]!;
    const end = overall / 2;
    const hub = teethWidth / 2 + HTD_FLANGE_THICKNESS + HTD_HUB_LENGTH;
    const flare = (shape.flareAngle * Math.PI) / 180;
    // On the flange's inside, the bend is a little further out. brepkit can't unite one that grazes the teeth's tips
    const tips = (teeth * BELTS.HTD_5MM!.pitch) / Math.PI / 2 - BELTS.HTD_5MM!.land;
    const bend = Math.max(shape.flatDiameter / 2 + HTD_FLANGE_THICKNESS * Math.tan(flare / 2), tips + 0.5);
    return {
        teethWidth,
        flange: {
            diameter: shape.flangeDiameter,
            thickness: HTD_FLANGE_THICKNESS,
            flatDiameter: pyRound(2 * bend, 3),
            rise: pyRound((shape.flangeDiameter / 2 - bend) * Math.tan(flare), 3)
        },
        faces:
            boss === undefined
                ? [[shape.hubDiameter, end]]
                : [
                      [boss, end],
                      ...(shape.pocketDiameter === undefined ? [] : [[shape.pocketDiameter, HTD_WEB_THICKNESS / 2] as const]),
                      [shape.hubDiameter, hub]
                  ],
        ...(hex ? { bore: { across: 12.75 } } : {})
    };
}

// A #10 screw's clearance, as WCP molds its HXL pulleys' 2 in. bolt circle
const HXL_HOLES: Holes = { radius: 25.4, diameter: 4.978, angles: every(30) };
const HXL_OUTER_HOLES: Holes = { radius: 34.853, diameter: 4.978, angles: [60, 120, 240, 300] };
const HXL_RIM_HOLES: Holes = { radius: 50.8, diameter: 4.978, angles: every(60) };
const HXL_WINDOW = { inner: 19.858, outer: 30.942, sweep: 16.4, floor: 2.3 };
const HXL_LONG_WINDOW = { ...HXL_WINDOW, outer: 40.395, angles: [60, 120, 240, 300] };
// A slice's, between its ribs, down to a 2.5 mm web
const sliceWindows = (inner: number, outer: number, sweep: number): Windows => ({ inner, outer, sweep, angles: every(30, 15), floor: 1.25 });

/** WCP's molded HXL pulleys' flanges (the drawing's Outer Diameter), holes, and the windows in a 9 mm one's faces and a slice's. */
const HXL_SHAPES: Record<number, { flangeDiameter: number; holes: Holes[]; windows: Windows[]; slice: Windows[] }> = {
    30: { flangeDiameter: 50.8, holes: [], windows: [], slice: [] },
    36: { flangeDiameter: 60.325, holes: [], windows: [], slice: [sliceWindows(17.2, 23.534, 18)] },
    42: { flangeDiameter: 69.85, holes: [HXL_HOLES], windows: [], slice: [sliceWindows(17.2, 28.337, 11)] },
    48: {
        flangeDiameter: 79.375,
        holes: [HXL_HOLES],
        windows: [{ ...HXL_WINDOW, angles: every(60) }],
        slice: [sliceWindows(17.2, 32.966, 13)]
    },
    60: {
        flangeDiameter: 98.425,
        holes: [HXL_HOLES, HXL_OUTER_HOLES],
        windows: [{ ...HXL_WINDOW, angles: [0, 180] }, HXL_LONG_WINDOW],
        slice: [sliceWindows(17.2, 42.643, 13)]
    },
    72: {
        flangeDiameter: 117.475,
        holes: [HXL_HOLES, HXL_OUTER_HOLES, HXL_RIM_HOLES],
        windows: [{ ...HXL_WINDOW, angles: [0, 180] }, HXL_LONG_WINDOW],
        slice: [sliceWindows(17.2, 52.066, 13)]
    }
};
const HXL_FLANGE_THICKNESS = 1.5;

/** A WCP molded pulley: a 9 mm one has flanges and a counterbore each side, and a 5/16 in. slice neither. */
function hxlShape(teeth: number, width: string): Shape {
    const { flangeDiameter, holes, windows, slice } = HXL_SHAPES[teeth]!;
    if (width === "IN_5_16") return { teethWidth: 7.9375, holes, windows: slice };
    // The 48T is 0.5625 in. wide, the rest 0.5555 in.
    const teethWidth = teeth === 48 ? 11.2875 : 11.1125;
    return {
        teethWidth,
        flange: { diameter: flangeDiameter, thickness: HXL_FLANGE_THICKNESS },
        faces: [[35.052, teethWidth / 2 + HXL_FLANGE_THICKNESS - 1.592]],
        holes,
        windows
    };
}

const WCP_12T_FLANGE: Flange = { diameter: 23, thickness: 1, flatDiameter: 20.263, rise: 0.367 };
const WCP_GT2_16T_FLANGE: Flange = { diameter: 17.5, thickness: 1, flatDiameter: 15.45, rise: 0.367 };
// Robot pulley's are 0.013 mm wide, 10.7 mm across
const GT2_12T_TIP_DIAMETER = 10.6;
const WCP_GT2_12T_FLANGE: Flange = { diameter: 15, thickness: 1, flatDiameter: 12.95, rise: 0.367 };
const WCP_8MM_KEY = { diameter: 8.04, keyWidth: 2, keyHeight: 5.02 };
const WCP_GT2_HEX = { across: 12.802 };
const TTB_11T: Shape = { teethWidth: 18.5, flange: { diameter: 18.364, thickness: 1.588 } };
const laiShape = (diameter: number): Shape => ({
    teethWidth: 11,
    flange: { diameter, thickness: 1.375 },
    faces: [[20, 7.25]],
    bore: { across: 12.751 }
});
const laiReinforcedShape = (diameter: number): Shape => ({
    teethWidth: 11,
    flange: { diameter, thickness: 2 },
    faces: [[19.05, 7.9375]],
    bore: { across: 12.751 }
});

// REV's RT25 16T is the same at both widths but for its length
const revRt25Shape = (teethWidth: number): Shape => ({
    teethWidth,
    flange: { diameter: 34.27, thickness: 1, flatDiameter: 32.23, rise: 0.296 },
    faces: [
        [18.9, teethWidth / 2 + 2.203],
        [23.73, teethWidth / 2 + 1.568]
    ],
    bore: { across: 12.7 }
});

// The bolt circles REV's plastic pulleys have by tooth count, and the holes 0.5 in. either side of two of the 2 in. one's.
// All are turned 30 degrees from its drawings, so the bore is as every MAXSpline part's
const MAX_SPLINE_CIRCLES: Record<number, readonly number[]> = { 24: [], 32: [25.4], 40: [25.4], 48: [25.4, 38.1], 56: [25.4, 38.1], 64: [25.4, 38.1, 50.8] };
const ROW_ANGLES = [33.4349, 86.5651, 213.4349, 266.5651];
const RT25_WIDTHS: Record<string, { teeth: number; overall: number }> = {
    IN_1_2: { teeth: 14.2875, overall: 17.4625 },
    IN_1: { teeth: 26.9875, overall: 30.1625 }
};
const RT25_FLANGES: Record<number, number> = { 24: 50.439, 32: 66.609, 40: 82.779, 48: 98.95, 56: 115.12, 64: 131.29 };

/** One of REV's RT25 plastic pulleys: two molded halves, with a spacer between them in the wide one. */
function maxSplineShape(teeth: number, width: string): Shape {
    const { teeth: teethWidth, overall } = RT25_WIDTHS[width]!;
    // The 32T has no room for nuts
    const nuts = teeth === 32 ? {} : { nutAcross: 9.8, nutFloor: overall / 2 - 5.08 };
    const holes = MAX_SPLINE_CIRCLES[teeth]!.map((radius): Holes => ({ radius, diameter: 5, angles: every(60), ...nuts }));
    if (teeth >= 40) holes.push({ radius: 28.398, diameter: 5, angles: ROW_ANGLES, ...nuts });
    return { teethWidth, flange: { diameter: RT25_FLANGES[teeth]!, thickness: (overall - teethWidth) / 2 }, holes };
}

// AndyMark's 24T and 42T plastic ones, from its pages' dimensions, and the rest scaled off its photos: a ring between ribs in
// each side of the 24T, and the 42T's windows
// TODO: measure them, or their STEP files
const AM_24T: Shape = {
    teethWidth: 10.4,
    flange: { diameter: 42, thickness: 1.8 },
    windows: [{ inner: 12.6, outer: 15.8, sweep: 38, angles: every(45), floor: 2 }]
};
const AM_42T_HOLES: Holes = { radius: 23.8125, diameter: 5.08, angles: every(60, 30) };
const AM_42T_WINDOWS: Windows = { inner: 19.5, outer: 27, sweep: 22, angles: every(60) };

/** Every other pulley's shape, by part number, from its STEP file but where it says otherwise. */
const SHAPES: Record<string, Shape> = {
    "WCP-1017": { teethWidth: 14.94, flange: WCP_12T_FLANGE, faces: [[14, 9.525]] },
    "WCP-1018": { teethWidth: 27.508, flange: WCP_12T_FLANGE, faces: [[14, 15.869]] },
    "WCP-0319": { teethWidth: 26.5, flange: WCP_12T_FLANGE, faces: [[14, 15.05]] },
    "WCP-0076": { teethWidth: 11, flange: WCP_12T_FLANGE, faces: [[14, 7.25]], bore: WCP_8MM_KEY },
    "WCP-0077": { teethWidth: 18.5, flange: WCP_12T_FLANGE, faces: [[14, 11]], bore: WCP_8MM_KEY },
    "WCP-1659": {
        teethWidth: 10.2875,
        flange: { diameter: 32, thickness: 1, flatDiameter: 28.75, rise: 0.362 },
        faces: [
            [SPLINE_XS_BOSS, 7.144],
            [23, 6.794]
        ],
        bore: WCP_8MM_KEY
    },
    "WCP-1178": { teethWidth: 15, flange: WCP_GT2_16T_FLANGE, faces: [[11.6, 9.525]] },
    "WCP-1179": { teethWidth: 27.508, flange: WCP_GT2_16T_FLANGE, faces: [[11.6, 15.869]] },
    "WCP-0603": { teethWidth: 15, flange: WCP_GT2_16T_FLANGE, faces: [[11.6, 9.525]] },
    "WCP-0318": { teethWidth: 26.04, flange: WCP_GT2_16T_FLANGE, faces: [[11.6, 15.075]] },
    "WCP-0662": { teethWidth: 10.668, flange: { diameter: 25.4, thickness: 1, flatDiameter: 22.97, rise: 0.434 }, faces: [[17.78, 7.9375]], bore: WCP_GT2_HEX },
    "WCP-0663": { teethWidth: 10.668, flange: { diameter: 39, thickness: 1, flatDiameter: 35.58, rise: 0.549 }, faces: [[17.78, 7.9375]], bore: WCP_GT2_HEX },
    "WCP-0664": {
        teethWidth: 10.668,
        flange: { diameter: 51, thickness: 1, flatDiameter: 47.89, rise: 0.501 },
        faces: [
            [17.78, 7.9375],
            [33.782, 2.381],
            [39, 7.144]
        ],
        bore: WCP_GT2_HEX
    },
    "WCP-0665": {
        teethWidth: 10.668,
        flange: { diameter: 61, thickness: 1, flatDiameter: 57.62, rise: 0.543 },
        faces: [
            [17.78, 7.9375],
            [43.79, 2.381],
            [49, 7.144]
        ],
        bore: WCP_GT2_HEX
    },
    "WCP-0614": { teethWidth: 13.5, tipDiameter: GT2_12T_TIP_DIAMETER, flange: WCP_GT2_12T_FLANGE, faces: [[8, 8.75]], bore: { diameter: 3.136 } },
    "WCP-0616": { teethWidth: 13.5, tipDiameter: GT2_12T_TIP_DIAMETER, flange: WCP_GT2_12T_FLANGE, faces: [[8, 9.75]], bore: { diameter: 4.96 } },
    "REV-21-1908": {
        teethWidth: 11.88, tipDiameter: GT2_12T_TIP_DIAMETER,
        flange: { diameter: 15, thickness: 1.5, flatDiameter: 12.91, rise: 0.35 },
        faces: [[8, 7.9375]],
        bore: { diameter: 3.15 }
    },
    "REV-21-1909": {
        teethWidth: 21.4,
        flange: { diameter: 20, thickness: 1.5, flatDiameter: 17.9, rise: 0.35 },
        faces: [[11.6, 12.7]],
        bore: { diameter: 8, keyWidth: 2, keyHeight: 5 }
    },
    "REV-21-2201": {
        teethWidth: 14.288,
        flange: { diameter: 26.188, thickness: 1, flatDiameter: 24.14, rise: 0.297 },
        faces: [
            [16.5, 9.347],
            [17.55, 8.712]
        ],
        bore: { across: 12.7 }
    },
    "REV-21-2205": revRt25Shape(14.288),
    "REV-21-2206": revRt25Shape(26.988),
    "am-4625": {
        teethWidth: 9.5,
        flange: { diameter: 41.275, thickness: 0.787 },
        faces: [
            [19.05, 6.35],
            [28.575, 6.147]
        ],
        bore: { across: 12.7 }
    },
    "am-4626": {
        teethWidth: 18.5,
        flange: { diameter: 41.275, thickness: 0.787 },
        faces: [
            [19.05, 11.1125],
            [28.575, 10.647]
        ],
        bore: { across: 12.7 }
    },
    "am-4960": {
        teethWidth: 8.992,
        flange: { diameter: 23.876, thickness: 0.762, flatDiameter: 18.64, rise: 0.506 },
        faces: [[15.876, 6.35]],
        bore: { across: 9.55 }
    },
    // Two halves, for two belts, its teeth and flanges past its hub's ends; its holes are the 1.875 in. bolt circle
    "am-2361a": {
        teethWidth: 33.02,
        flange: { diameter: 66.9925, thickness: 2.159 },
        faces: [[55.5, 14.148]],
        holes: [{ radius: 23.8125, diameter: 4.9, angles: every(60, 30) }],
        windows: [{ inner: 16.06, outer: 25.215, sweep: 22.4, angles: every(60) }],
        bore: { diameter: 24.333 }
    },
    "am-3402": { ...AM_24T, bore: { across: 9.55 } },
    "am-3403": { ...AM_24T, bore: { across: 12.7 } },
    // Two halves, a bearing's pocket in each end, over a 0.95 in. bore
    "am-2234b": {
        teethWidth: 17.272,
        flange: { diameter: 74.168, thickness: 2.159 },
        // TODO: measure one: the pockets' depth, 1/4 in, is assumed
        faces: [[28.575, 4.445]],
        holes: [AM_42T_HOLES],
        windows: [AM_42T_WINDOWS],
        bore: { diameter: 24.13 }
    },
    "am-2813": { teethWidth: 15, holes: [AM_42T_HOLES], windows: [AM_42T_WINDOWS], bore: { diameter: 24.511 } },
    "TTB-0061": { ...TTB_11T, bore: { diameter: 8.025, keyWidth: 2.108, keyHeight: 5.08 } },
    "TTB-0062": TTB_11T,
    "TTB-0125": TTB_11T,
    // The 1.875 in. and 2 in. bolt circles
    "TTB-0128": {
        teethWidth: 18.5,
        flange: { diameter: 79.25, thickness: 2.095 },
        holes: [
            { radius: 23.8125, diameter: 5.106, angles: every(60) },
            { radius: 25.4, diameter: 5.106, angles: every(60, 30) }
        ],
        bore: { diameter: 28.6 }
    },
    "240107": laiShape(32.152),
    "240108": laiShape(41.702),
    "240109": laiShape(51.252),
    "240110": laiShape(60.802),
    "240328": laiReinforcedShape(41.702),
    "240329": laiReinforcedShape(51.252),
    "240330": laiReinforcedShape(60.802)
};

// Catalog

const VARIANT_NAMES = { REINFORCED: "Reinforced", LONG: "Long", EXTENSION: "Extension" };

/** A pulley as its vendor's page lists it. */
interface Spec {
    vendor: string;
    belt: string;
    bore: string;
    teeth: number;
    material: string;
    width: string;
    partNumber: string;
    name: string;
    url: string;
    // Where a vendor makes two of the same teeth, bore and width: the other
    variant?: keyof typeof VARIANT_NAMES;
    // In grams, where its vendor publishes none and the real one is hollow, where its solid isn't
    estimatedMass?: number;
}

const WCP_GT2 = "https://wcproducts.com/products/gt2-timing-pulleys-belts";
const WCP_HTD = "https://wcproducts.com/products/htd-timing-pulleys";
const AM = "https://andymark.com/products/";
const TTB = "https://www.thethriftybot.com/products/";
const LAI = "https://lastanvil.com/products/";

// Every pulley but WCP's HTD 5mm families, which are below
const OTHER_PULLEYS: Spec[] = [
    ...(
        [
            [24, "WCP-0662"],
            [36, "WCP-0663"],
            [48, "WCP-0664"],
            [60, "WCP-0665"]
        ] as const
    ).map(([teeth, partNumber]) => ({
        vendor: "WCP", belt: "GT2_3MM", bore: "HEX_1_2", teeth, material: "ALUMINUM", width: "MM_9", partNumber,
        name: `${teeth}t x 9mm Wide Aluminum Pulley (GT2 3mm, 1/2" Hex Bore)`, url: WCP_GT2
    })),
    { vendor: "WCP", belt: "GT2_3MM", bore: "SPLINE_XS", teeth: 16, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-1178", name: "16t x 9mm Wide Aluminum Pulley (GT2 3mm, 8mm SplineXS Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "SPLINE_XS", teeth: 16, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-1179", name: "16t x 15mm Wide Aluminum Pulley (GT2 3mm, 8mm SplineXS Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "FALCON", teeth: 16, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-0603", name: "16t x 9mm Wide Aluminum Pulley (GT2 3mm, Falcon Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "FALCON", teeth: 16, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-0318", name: "16t x 15mm Wide Aluminum Pulley (GT2 3mm, Falcon Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "RS550", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-0614", name: "12t x 9mm Wide Aluminum Pulley (GT2 3mm, RS550 Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "RS775", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-0616", name: "12t x 9mm Wide Aluminum Pulley (GT2 3mm, RS775 Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "HTD_5MM", bore: "KEY_8MM", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-0076", name: "12t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", url: WCP_HTD },
    { vendor: "WCP", belt: "HTD_5MM", bore: "KEY_8MM", teeth: 12, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-0077", name: "12t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", url: WCP_HTD },
    { vendor: "WCP", belt: "HTD_5MM", bore: "KEY_8MM", teeth: 18, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-1659", name: "18t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", url: WCP_HTD },
    { vendor: "WCP", belt: "HTD_5MM", bore: "SPLINE_XS", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-1017", name: "12t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", url: WCP_HTD, variant: "LONG" },
    { vendor: "WCP", belt: "HTD_5MM", bore: "SPLINE_XS", teeth: 12, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-1018", name: "12t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", url: WCP_HTD, variant: "LONG" },
    { vendor: "WCP", belt: "HTD_5MM", bore: "FALCON", teeth: 12, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-0319", name: "12t x 15mm Wide Aluminum Pulley (HTD 5mm, Falcon Bore)", url: WCP_HTD },
    { vendor: "REV", belt: "GT2_3MM", bore: "RS550", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "REV-21-1908", name: "GT2 3mm 550 Motor Pinion Pulley - 12 Tooth", url: "https://www.revrobotics.com/550-motor-pinions/" },
    { vendor: "REV", belt: "GT2_3MM", bore: "KEY_8MM", teeth: 16, material: "ALUMINUM", width: "MM_15", partNumber: "REV-21-1909", name: "GT2 3mm NEO Pinion Pulley - 8mm Keyed - 16T", url: "https://www.revrobotics.com/neo-pinions/" },
    ...(
        [
            [12, "IN_1_2", "REV-21-2201"],
            [16, "IN_1_2", "REV-21-2205"],
            [16, "IN_1", "REV-21-2206"]
        ] as const
    ).map(([teeth, width, partNumber]) => ({
        vendor: "REV", belt: "RT25", bore: "HEX_1_2", teeth, material: "ALUMINUM", width, partNumber,
        name: `RT25 Aluminum Pulley - 1/2in Hex - ${width === "IN_1" ? "1in" : "1/2in"} Width - ${teeth} Tooth`, url: "https://www.revrobotics.com/RT25-Pulleys/"
    })),
    { vendor: "AM", belt: "HTD_5MM", bore: "HEX_1_2", teeth: 24, material: "ALUMINUM", width: "MM_9", partNumber: "am-4625", name: "24 Tooth 0.5 in. Hex Bore 5 mm HTD 9 mm Wide Aluminum Pulley", url: `${AM}24-tooth-0-5-in-hex-bore-5-mm-htd-9-mm-wide-aluminum-pulley` },
    { vendor: "AM", belt: "HTD_5MM", bore: "HEX_1_2", teeth: 24, material: "ALUMINUM", width: "MM_18", partNumber: "am-4626", name: "24 Tooth 0.5 in. Hex Bore 5 mm HTD 18 mm Wide Aluminum Pulley", url: `${AM}24-tooth-0-5-in-hex-bore-5-mm-htd-18-mm-wide-aluminum-pulley` },
    ...(
        [
            ["HEX_3_8", "am-3402", "0.375"],
            ["HEX_1_2", "am-3403", "0.500"]
        ] as const
    ).map(([bore, partNumber, across]) => ({
        vendor: "AM", belt: "HTD_5MM", bore, teeth: 24, material: "PLASTIC", width: "MM_9", partNumber,
        name: `24T Plastic HTD Pulley, ${across} in. Hex`, url: `${AM}24t-plastic-htd-pulleys`
    })),
    { vendor: "AM", belt: "HTD_5MM", bore: "BEARING", teeth: 42, material: "PLASTIC", width: "MM_15", partNumber: "am-2234b", name: "42 Tooth 5 mm HTD 15 mm Wide Bearing Bore Pulley", url: `${AM}42-tooth-5-mm-htd-15-mm-wide-bearing-bore-pulley` },
    { vendor: "AM", belt: "HTD_5MM", bore: "BEARING", teeth: 42, material: "PLASTIC", width: "MM_15", partNumber: "am-2813", name: "42 Tooth HTD Pulley Extension", url: `${AM}42-tooth-htd-pulley-extension`, variant: "EXTENSION" },
    { vendor: "AM", belt: "HTD_5MM", bore: "HUB", teeth: 39, material: "PLASTIC", width: "MM_15_X2", partNumber: "am-2361a", name: "39 Tooth HTD Plastic Pulley Kit", url: `${AM}39-tooth-htd-plastic-pulley-kit` },
    { vendor: "AM", belt: "HTD_5MM", bore: "HEX_3_8", teeth: 14, material: "PLASTIC", width: "MM_9", partNumber: "am-4960", name: "14 Tooth 0.375 in. Hex Bore HTD Pulley", url: `${AM}14-tooth-0-375-in-hex-bore-htd-pulley` },
    { vendor: "TTB", belt: "HTD_5MM", bore: "KEY_8MM", teeth: 11, material: "ALUMINUM", width: "MM_18_5", partNumber: "TTB-0061", name: "11 Tooth HTD 8mm Keyed Motor Output Pulley", url: `${TTB}qty-1-11-tooth-htd-8mm-keyed-motor-output-pulley` },
    { vendor: "TTB", belt: "HTD_5MM", bore: "FALCON", teeth: 11, material: "ALUMINUM", width: "MM_18_5", partNumber: "TTB-0062", name: "11 Tooth HTD Falcon Motor Output Pulley", url: `${TTB}qty-1-11-tooth-htd-falcon-motor-output-pulley` },
    { vendor: "TTB", belt: "HTD_5MM", bore: "SPLINE_XS", teeth: 11, material: "ALUMINUM", width: "MM_18_5", partNumber: "TTB-0125", name: "18.5mm Wide 11 Tooth Spline XS Pulley", url: `${TTB}kraken-spline-pulleys` },
    { vendor: "TTB", belt: "HTD_5MM", bore: "BEARING", teeth: 48, material: "ALUMINUM", width: "MM_18_5", partNumber: "TTB-0128", name: "48 Tooth HTD Pulley - Bearing / Hub Bore", url: `${TTB}qty-1-48-tooth-htd-pulley-bearing-hub-bore` },
    ...(
        [
            [18, "240107"],
            [24, "240108"],
            [30, "240109"],
            [36, "240110"]
        ] as const
    ).map(([teeth, partNumber]) => ({
        vendor: "LAI", belt: "HTD_5MM", bore: "HEX_1_2", teeth, material: "ALUMINUM", width: "MM_9", partNumber,
        name: `${teeth}T Pulley HTD 5mm - 9mm Wide`, url: `${LAI}pulley-htd-5-mm`
    })),
    ...(
        [
            [24, "240328"],
            [30, "240329"],
            [36, "240330"]
        ] as const
    ).map(([teeth, partNumber]) => ({
        vendor: "LAI", belt: "HTD_5MM", bore: "HEX_1_2", teeth, material: "ALUMINUM", width: "MM_9", partNumber,
        name: `${teeth}T Pulley RHTD 5mm`, url: `${LAI}reinforced-htd-pulley-5mm`, variant: "REINFORCED" as const
    }))
];
/** One pulley a vendor sells, and everything it's built from. */
export class Pulley {
    constructor(
        readonly spec: Spec,
        readonly shape: Shape
    ) {}

    get key(): Key {
        const { vendor, belt, bore, width } = this.spec;
        return [vendor, belt, bore, this.teethOption, width];
    }

    /** Its teeth, material and variant, as `T24_ALUMINUM_REINFORCED`. */
    get teethOption(): string {
        const { teeth, material, variant } = this.spec;
        return `T${teeth}_${material}${variant ? `_${variant}` : ""}`;
    }

    get teethName(): string {
        const { teeth, material, variant } = this.spec;
        return `${teeth}T ${PulleyMaterial.names![material]}${variant ? ` (${VARIANT_NAMES[variant]})` : ""}`;
    }

    get pitchDiameter(): number {
        return (this.spec.teeth * BELTS[this.spec.belt]!.pitch) / Math.PI;
    }

    get rootDiameter(): number {
        const { land, tipDepth, tipSpread, tipRadius } = BELTS[this.spec.belt]!;
        const tipCenter = Math.sqrt((this.pitchDiameter / 2 - land - tipDepth) ** 2 - tipSpread ** 2);
        return 2 * (tipCenter - tipRadius);
    }

    /** From its middle to its ends. */
    get halfWidth(): number {
        const { teethWidth, flange, faces = [] } = this.shape;
        return Math.max(teethWidth / 2 + (flange ? flange.thickness + (flange.rise ?? 0) : 0), ...faces.map(([, height]) => height));
    }
}

// WCP's HTD 5mm families, as its pages list them: each tooth count's 9 mm and 15 mm pulleys
const SPLINE_XS_PART_NUMBERS: [number, string, string][] = [
    [12, "WCP-2576", "WCP-2577"],
    [14, "WCP-1801", "WCP-1803"],
    [15, "WCP-2253", "WCP-2258"],
    [16, "WCP-1802", "WCP-1804"],
    [18, "WCP-1634", "WCP-1805"],
    [20, "WCP-2254", "WCP-2259"],
    [24, "WCP-2255", "WCP-2260"],
    [30, "WCP-2256", "WCP-2261"],
    [36, "WCP-2257", "WCP-2262"]
];
const HEX_PART_NUMBERS: [number, string, string][] = [
    [15, "WCP-1420", "WCP-0562"],
    [18, "WCP-0563", "WCP-0991"],
    [20, "WCP-1754", "WCP-1755"],
    [24, "WCP-0564", "WCP-0992"],
    [30, "WCP-0565", "WCP-0993"],
    [36, "WCP-0990", "WCP-0994"]
];
// Each tooth count's 9 mm pulley and its slice
const HXL_PART_NUMBERS: [number, string, string][] = [
    [30, "WCP-2036", "WCP-2037"],
    [36, "WCP-2038", "WCP-2039"],
    [42, "WCP-2040", "WCP-2041"],
    [48, "WCP-2042", "WCP-2043"],
    [60, "WCP-2044", "WCP-2045"],
    [72, "WCP-2046", "WCP-2047"]
];

// Each tooth count's kit, which makes either width, and its halves' and spacer's volumes in its STEP file, in cubic inches
const MAX_SPLINE_KITS: [teeth: number, partNumber: string, half: number, spacer: number][] = [
    [24, "REV-25-2224", 0.3939, 0.5815],
    [32, "REV-25-2236", 0.8497, 1.1907],
    [40, "REV-25-2248", 1.3921, 1.9926],
    [48, "REV-25-2260", 1.9233, 2.6296],
    [56, "REV-25-2272", 2.4148, 3.1679],
    [64, "REV-25-2284", 3.0081, 4.0647]
];
// TODO: weigh one: 30% glass-filled nylon's usual density, in grams per cubic inch, its screws left out
const GLASS_FILLED_NYLON = 1.36 * 16.387;

const FAMILIES = [
    { bore: "SPLINE_XS", rows: SPLINE_XS_PART_NUMBERS, wide: "MM_15", boreName: "8mm SplineXS Bore", url: "https://wcproducts.com/products/splinexs-htd-timing-pulleys" },
    { bore: "HEX_1_2", rows: HEX_PART_NUMBERS, wide: "MM_15", boreName: '1/2" Hex Bore', url: WCP_HTD },
    { bore: "HXL", rows: HXL_PART_NUMBERS, wide: "IN_5_16", boreName: "HXL Bore", url: "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys" }
];
const WIDTH_LABELS: Record<string, string> = { MM_9: "9mm", MM_15: "15mm", IN_5_16: '5/16"' };

const ALL_PULLEYS: Pulley[] = [
    ...FAMILIES.flatMap(({ bore, rows, wide, boreName, url }) =>
        rows.flatMap(([teeth, ...partNumbers]) =>
            [["MM_9", partNumbers[0]] as const, [wide, partNumbers[1]] as const].map(([width, partNumber]) => {
                const molded = bore === "HXL";
                const kind = `${molded ? "Plastic" : "Aluminum"} Pulley${width === "IN_5_16" ? " Slice" : ""}`;
                const name = `${teeth}t x ${WIDTH_LABELS[width]} Wide ${kind} (HTD 5mm, ${boreName})`;
                const spec = { vendor: "WCP", belt: "HTD_5MM", bore, teeth, material: molded ? "PLASTIC" : "ALUMINUM", width, partNumber, name, url };
                return new Pulley(spec, molded ? hxlShape(teeth, width) : htdShape(teeth, bore, width));
            })
        )
    ),
    ...MAX_SPLINE_KITS.flatMap(([teeth, partNumber, half, spacer]) =>
        Object.keys(RT25_WIDTHS).map((width) => {
            const estimatedMass = pyRound((2 * half + (width === "IN_1" ? spacer : 0)) * GLASS_FILLED_NYLON, 0);
            const name = `RT25 Plastic Pulley Kit - MAXSpline - ${teeth} Tooth`;
            const spec = { vendor: "REV", belt: "RT25", bore: "MAX_SPLINE", teeth, material: "PLASTIC", width, partNumber, name, url: "https://www.revrobotics.com/RT25-Pulleys/", estimatedMass };
            return new Pulley(spec, maxSplineShape(teeth, width));
        })
    ),
    ...OTHER_PULLEYS.map((spec) => new Pulley(spec, SHAPES[spec.partNumber]!))
];

const teethSorted = [...ALL_PULLEYS].sort(
    ({ spec: a }, { spec: b }) =>
        a.teeth - b.teeth ||
        PulleyMaterial.values.indexOf(a.material) - PulleyMaterial.values.indexOf(b.material) ||
        Number(!!a.variant) - Number(!!b.variant)
);
export const PulleyTeeth = new Enum(
    "PulleyTeeth",
    [...new Set(teethSorted.map((pulley) => pulley.teethOption))],
    Object.fromEntries(ALL_PULLEYS.map((pulley) => [pulley.teethOption, pulley.teethName]))
);

const KEY_ENUMS = [PulleyVendor, PulleyBelt, PulleyBore, PulleyTeeth, PulleyWidth];
/** Every pulley, by vendor, belt, bore, teeth (and material) and width, in the order of their enums. */
export const PULLEYS = new KeyMap<Key, Pulley>(
    keyOf,
    [...ALL_PULLEYS]
        .sort((a, b) => KEY_ENUMS.reduce((found, { values }, i) => found || values.indexOf(a.key[i]!) - values.indexOf(b.key[i]!), 0))
        .map((pulley): [Key, Pulley] => [pulley.key, pulley])
);
if (PULLEYS.size !== ALL_PULLEYS.length) throw new Error("Two pulleys have the same configuration");

/**
 * Each pulley's weight as its vendor's page gives it, by part number: WCP's and AndyMark's in pounds, Last Anvil's in
 * ounces. REV, The Thrifty Bot and AndyMark's 14T (am-4960) publish none.
 */
const PUBLISHED_WEIGHTS: Record<string, string> = {
    "240107": "0.54 * ounce",
    "240108": "1.18 * ounce",
    "240109": "2.00 * ounce",
    "240110": "3.05 * ounce",
    "240328": "1.37 * ounce",
    "240329": "2.29 * ounce",
    "240330": "3.34 * ounce",
    "am-2234b": "0.12 * pound",
    "am-2361a": "0.32 * pound",
    "am-2813": "0.082 * pound",
    // Its page gives one for both
    "am-3402": "0.03 * pound",
    "am-3403": "0.03 * pound",
    "am-4625": "0.074 * pound",
    "am-4626": "0.119 * pound",
    "WCP-0076": "0.010 * pound",
    "WCP-0077": "0.019 * pound",
    "WCP-0318": "0.023 * pound",
    "WCP-0319": "0.028 * pound",
    "WCP-0562": "0.038 * pound",
    "WCP-0563": "0.038 * pound",
    "WCP-0564": "0.070 * pound",
    "WCP-0565": "0.094 * pound",
    "WCP-0603": "0.010 * pound",
    "WCP-0614": "0.010 * pound",
    "WCP-0616": "0.009 * pound",
    "WCP-0662": "0.016 * pound",
    "WCP-0663": "0.051 * pound",
    "WCP-0664": "0.080 * pound",
    "WCP-0665": "0.120 * pound",
    "WCP-0990": "0.113 * pound",
    "WCP-0991": "0.050 * pound",
    "WCP-0992": "0.100 * pound",
    "WCP-0993": "0.119 * pound",
    "WCP-0994": "0.163 * pound",
    "WCP-1017": "0.018 * pound",
    "WCP-1018": "0.029 * pound",
    "WCP-1178": "0.011 * pound",
    "WCP-1179": "0.018 * pound",
    "WCP-1420": "0.020 * pound",
    "WCP-1634": "0.039 * pound",
    "WCP-1659": "0.039 * pound",
    "WCP-1754": "0.044 * pound",
    "WCP-1755": "0.067 * pound",
    "WCP-1801": "0.021 * pound",
    "WCP-1802": "0.030 * pound",
    "WCP-1803": "0.032 * pound",
    "WCP-1804": "0.046 * pound",
    "WCP-1805": "0.061 * pound",
    "WCP-2036": "0.030 * pound",
    "WCP-2037": "0.017 * pound",
    "WCP-2038": "0.047 * pound",
    "WCP-2039": "0.025 * pound",
    "WCP-2040": "0.069 * pound",
    "WCP-2041": "0.037 * pound",
    "WCP-2042": "0.093 * pound",
    "WCP-2043": "0.049 * pound",
    "WCP-2044": "0.150 * pound",
    "WCP-2045": "0.083 * pound",
    "WCP-2046": "0.212 * pound",
    "WCP-2047": "0.114 * pound",
    "WCP-2253": "0.026 * pound",
    "WCP-2254": "0.050 * pound",
    "WCP-2255": "0.077 * pound",
    "WCP-2256": "0.074 * pound",
    "WCP-2257": "0.103 * pound",
    "WCP-2258": "0.039 * pound",
    "WCP-2259": "0.077 * pound",
    "WCP-2260": "0.119 * pound",
    "WCP-2261": "0.105 * pound",
    "WCP-2262": "0.147 * pound",
    "WCP-2576": "0.014 * pound",
    "WCP-2577": "0.021 * pound"
};

const MATERIALS: Record<string, string> = { aluminum: "Aluminum - 6061", polycarbonate: "Polycarbonate", nylon12: "Nylon 12", nylon: "Nylon 6/6" };

/** What it's made of: aluminum, AndyMark's black polycarbonate, REV's nylon, or WCP's laser sintered nylon. */
function materialOf({ spec }: Pulley): string {
    if (spec.material !== "PLASTIC") return "aluminum";
    return { AM: "polycarbonate", REV: "nylon" }[spec.vendor] ?? "nylon12";
}

/** One configuration of the studio: its inputs' options, and the pulley it makes. */
class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly pulley: Pulley
    ) {}

    get name(): string {
        return this.pulley.spec.name;
    }

    manifest(): Record<string, unknown> {
        const { vendor, partNumber, url } = this.pulley.spec;
        return partManifest(this.values, {
            name: this.name,
            vendor: VENDOR_NAMES[vendor],
            partNumber: listedPartNumber(vendor, partNumber),
            url,
            material: MATERIALS[materialOf(this.pulley)]
        });
    }
}

export const COLUMNS = ["vendor", "belt", "bore", "teeth", "width"];
const INPUT_NAMES = ["Vendor", "Belt", "Bore", "Teeth", "Width"];
// The most used: WCP's 24T, 9 mm wide, 1/2 in. hex pulley
const DEFAULTS = ["WCP", "HTD_5MM", "HEX_1_2", "T24_ALUMINUM", "MM_9"];

export const TABLE = new LookupTable(COLUMNS, PULLEYS.keys());

// Pulleys without teeth

export const PlainPulleyType = new Enum("PlainPulleyType", ["BELT_IDLER", "WINCH_SPOOL"], { BELT_IDLER: "Belt idler", WINCH_SPOOL: "Winch spool" });
export const PlainPulleyLength = new Enum("PlainPulleyLength", ["IN_7_8", "IN_1_3_16", "IN_1_11_16"], {
    IN_7_8: "7/8 in",
    IN_1_3_16: "1-3/16 in",
    IN_1_11_16: "1-11/16 in"
});

/** A pulley without teeth, its dimensions in inches, from its vendor's STEP file. */
interface PlainPulley {
    partNumber: string;
    name: string;
    url: string;
    length: number;
    /** Half its section: points (radius, height) from its bottom up. */
    outline: readonly (readonly [number, number])[];
    /** Its hex bore, across flats. */
    across: number;
    /** Two holes opposite each other in its bottom flange, to tie a rope through. */
    holes?: { circle: number; diameter: number };
    clear: boolean;
}

const IDLER_FLANGE = 0.0625;
const beltIdler: PlainPulley = {
    partNumber: "WCP-1472",
    name: '.732" OD x .875" WD Belt Idler Pulley (1/2" Hex Bore)',
    url: "https://wcproducts.com/products/wcp-1472",
    length: 0.875,
    outline: [
        [0.53125, 0],
        [0.53125, IDLER_FLANGE],
        [0.366, IDLER_FLANGE],
        [0.366, 0.875 - IDLER_FLANGE],
        [0.53125, 0.875 - IDLER_FLANGE],
        [0.53125, 0.875]
    ],
    across: 0.502,
    clear: false
};

function winchSpool(partNumber: string, stages: number, length: number): PlainPulley {
    const [hub, flange, chamfer] = [0.375, 0.8125, 0.06];
    const upper = length - 0.3125;
    return {
        partNumber,
        name: `Climber in a Box Winch Spool Pulley (${stages} Stage)`,
        url: `${AM}climber-in-a-box-winch-spool-pulley`,
        length,
        outline: [
            [hub - chamfer, 0],
            [hub, chamfer],
            [hub, 0.1875],
            [flange, 0.1875],
            [flange, 0.3125],
            [hub, 0.3125],
            [hub, upper],
            [flange, upper],
            [flange, upper + 0.125],
            [hub, upper + 0.125],
            [hub, length - chamfer],
            [hub - chamfer, length]
        ],
        across: 0.505,
        holes: { circle: 1.125, diameter: 0.25 },
        clear: true
    };
}

export const PLAIN_PULLEYS = new KeyMap<Key, PlainPulley>(keyOf, [
    [["WCP", "BELT_IDLER", "IN_7_8"], beltIdler],
    [["AM", "WINCH_SPOOL", "IN_1_3_16"], winchSpool("am-4647_1500", 1, 1.1875)],
    [["AM", "WINCH_SPOOL", "IN_1_11_16"], winchSpool("am-4647_2000", 2, 1.6875)]
]);
const PLAIN_INPUTS: [id: string, name: string, enumeration: Enum, fallback: string][] = [
    ["vendor", "Vendor", PulleyVendor, "WCP"],
    ["pulleyType", "Type", PlainPulleyType, "BELT_IDLER"],
    ["length", "Length", PlainPulleyLength, "IN_1_3_16"]
];
const PLAIN_TABLE = new LookupTable(PLAIN_INPUTS.map(([id]) => id), PLAIN_PULLEYS.keys());

class PlainRecord {
    constructor(
        readonly values: Record<string, string>,
        readonly vendor: string,
        readonly pulley: PlainPulley
    ) {}

    get name(): string {
        return this.pulley.name;
    }

    manifest(): Record<string, unknown> {
        const { partNumber, url } = this.pulley;
        return partManifest(this.values, { name: this.name, vendor: VENDOR_NAMES[this.vendor], partNumber, url, material: MATERIALS.aluminum });
    }
}

function plainPulleyFields([vendor]: Key, { partNumber, name, url, length, outline, across, holes, clear }: PlainPulley): string {
    return fsFields({
        length: inch(length),
        outline: list(outline.map(([radius, height]) => `vector(${inch(radius)}, ${inch(pyRound(height, 4))})`)),
        across: inch(across),
        ...(holes ? { holes: fsFields(Object.fromEntries(Object.entries(holes).map(([field, value]) => [field, inch(value)]))) } : {}),
        name: string(name),
        vendor: string(VENDOR_NAMES[vendor!]!),
        partNumber: string(partNumber),
        url: string(url),
        clear: String(clear)
    });
}

export const STUDIOS = {
    pulley: new ConfiguredStudio({
        name: "pulley",
        feature: "libraryPulley",
        inputs: COLUMNS.map((id, i) => TABLE.input(listInput({ id, name: INPUT_NAMES[i]!, enumeration: KEY_ENUMS[i]!, default: DEFAULTS[i]! }))),
        tab: "Pulley",
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    }),
    plainPulley: new ConfiguredStudio({
        name: "plainPulley",
        feature: "libraryPlainPulley",
        inputs: PLAIN_INPUTS.map(([id, name, enumeration, fallback]) => PLAIN_TABLE.input(listInput({ id, name, enumeration, default: fallback }))),
        tab: "Toothless pulley",
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_ | PlainRecord>> = {
    pulley: new KeyMap(
        keyOf,
        PULLEYS.items().map(([key, pulley]): [Key, Record_] => [key, new Record_(TABLE.shown(key), pulley)])
    ),
    plainPulley: new KeyMap(
        keyOf,
        PLAIN_PULLEYS.items().map(([key, pulley]): [Key, PlainRecord] => [key, new PlainRecord(PLAIN_TABLE.shown(key), key[0]!, pulley)])
    )
};

// Where the studio was last released: `fs release pulleys` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const list = (values: readonly string[]): string => `[${values.join(", ")}]`;
const lengths = (values: Record<string, number>): Record<string, string> =>
    Object.fromEntries(Object.entries(values).map(([name, value]) => [name, mm(value)]));
const degrees = (values: readonly number[]): string => list(values.map((value) => `${number(value)} * degree`));

const BORE_SHAPES: Record<string, string> = {
    SPLINE_XS: "splineXs",
    HEX_1_2: "hex",
    HEX_3_8: "hex",
    HXL: "hxl",
    MAX_SPLINE: "maxSpline",
    FALCON: "falcon",
    KEY_8MM: "keyed",
    RS550: "round",
    RS775: "round",
    BEARING: "round",
    HUB: "round"
};

function pulleyFields(pulley: Pulley): string {
    const { spec, shape } = pulley;
    const { flange, faces = [], holes = [], windows = [] } = shape;
    const mass = PUBLISHED_WEIGHTS[spec.partNumber] ?? (spec.estimatedMass === undefined ? undefined : `${number(spec.estimatedMass)} * gram`);
    return fsFields({
        teeth: number(spec.teeth),
        belt: PulleyBelt.get(spec.belt),
        rootDiameter: mm(pyRound(pulley.rootDiameter, 3)),
        teethHalfWidth: mm(shape.teethWidth / 2),
        ...(shape.tipDiameter ? { tipDiameter: mm(shape.tipDiameter) } : {}),
        halfWidth: mm(pyRound(pulley.halfWidth, 4)),
        ...(flange ? { flange: fsFields(lengths({ ...flange })) } : {}),
        faces: list(faces.map(([diameter, height]) => fsFields(lengths({ diameter, height: pyRound(height, 4) })))),
        ...(holes.length
            ? { holes: list(holes.map(({ angles, ...sizes }) => fsFields({ ...lengths(sizes), angles: degrees(angles) }))) }
            : {}),
        ...(windows.length
            ? {
                  windows: list(
                      windows.map(({ angles, sweep, ...sizes }) =>
                          fsFields({ ...lengths(sizes), sweep: `${number(sweep)} * degree`, angles: degrees(angles) })
                      )
                  )
              }
            : {}),
        bore: fsFields({ shape: string(BORE_SHAPES[spec.bore]!), ...lengths(shape.bore ?? {}) }),
        name: string(spec.name),
        vendor: string(VENDOR_NAMES[spec.vendor]!),
        partNumber: string(listedPartNumber(spec.vendor, spec.partNumber)),
        url: string(spec.url),
        ...(mass !== undefined ? { mass } : {}),
        material: string(materialOf(pulley)),
        // AndyMark's aluminum pulleys are clear anodized; the rest black
        clear: String(spec.vendor === "AM" && spec.material === "ALUMINUM")
    });
}

export const CONTENTS = [
    ...KEY_ENUMS,
    PlainPulleyType,
    PlainPulleyLength,
    new Code(
        "/** What each vendor makes, by vendor, belt, bore, teeth and width: each pulley's sizes and properties. */\n" +
            `export const PULLEYS = ${nested(PULLEYS.items(), KEY_ENUMS, pulleyFields)};`
    ),
    new Code(
        "/** The pulleys without teeth each vendor makes, by vendor, type and length. */\n" +
            `export const PLAIN_PULLEYS = ${nested(
                PLAIN_PULLEYS.items().map(([key, pulley]): [Key, string] => [key, plainPulleyFields(key, pulley)]),
                PLAIN_INPUTS.map(([, , enumeration]) => enumeration)
            )};`
    )
];

// FRCDesign's manifest

const meters = (millimeters: number): number => pyRound(millimeters / 1000, 9);

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/pulleys/pulleyTables.ts",
        studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
        vendors: vendorsManifest(PulleyVendor),
        pulleys: PULLEYS.items().map(([[vendor, belt, bore, teeth, width], pulley]) => ({
            vendor,
            belt,
            bore,
            teeth,
            material: pulley.spec.material,
            toothCount: pulley.spec.teeth,
            width,
            pitchDiameter: meters(pulley.pitchDiameter),
            ...(pulley.shape.flange ? { flangeDiameter: meters(pulley.shape.flange.diameter) } : {}),
            overallWidth: meters(2 * pulley.halfWidth),
            partNumber: pulley.spec.partNumber,
            url: pulley.spec.url
        }))
    };
}

export const EXPORTS = { "pulleys.gen.json": jsonDumps(manifest(), 2) + "\n" };
