/**
 * Flex wheels, built by `buildFlexWheel` (flexWheel.fs): WCP's straight flex wheels, AndyMark's compliant wheels, The
 * Thrifty Bot's squish wheels, Swyft's intake wheels and REV's ION compliant wheels. Dimensions are in millimeters and
 * angles in degrees, each measured once off its vendor's STEP file.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number } from "../../../fs/src/cli/tables.ts";
import { hexBore, maxSplineBore, nubBore, roundBore } from "./common.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

/** A ring of windows evenly round the axis, the first turned `angle` from X. */
interface Ring {
    count: number;
    angle: number;
    /** The heights it's cut between: through each face not named. */
    bottom?: number;
    top?: number;
}

/** Windows between straight spokes `spoke` wide, from radius `inner` to `outer`, their corners filleted. */
interface StraightRing extends Ring {
    inner: number;
    outer: number;
    spoke: number;
    innerFillet: number;
    outerFillet: number;
}

/**
 * One side of a window, counterclockwise round it, and its fillet to the next: a line at `angle`, `offset` left of the
 * axis, the window on its left; or an arc, its center and radius, the window `inside` it or out.
 */
type Side = { angle: number; offset: number; fillet: number } | { arc: readonly [number, number, number]; inside: boolean; fillet: number };

/** Windows of any sides. `center` is how far out a point in the first is, along `angle`. */
interface SidedRing extends Ring {
    sides: readonly Side[];
    center: number;
}

interface FlexShape {
    diameter: number;
    /** Its diameter at its top, where its rim is drafted. */
    topDiameter?: number;
    /** Its width at its rim. */
    width: number;
    /** Its hub's width, stepped from the rest or, `drafted`, sloping to the rim's. */
    hub?: { diameter: number; width: number; drafted: boolean };
    /** Blades round a disc `floor` in radius, each `offset` left of the axis on its way out at `angle`. */
    fins?: { count: number; angle: number; floor: number; offset: number; thickness: number; fillet: number };
    /** An annulus cut into a face, between two heights: through the face where one isn't named. */
    counterbore?: { inner: number; outer: number; bottom?: number; top?: number };
    windows: readonly (StraightRing | SidedRing)[];
    bore: string;
}

/** A shape, the models it stands for, which differ only in durometer, and their vendor's volume and color. */
interface FlexModels {
    models: readonly string[];
    shape: FlexShape;
    volume: number;
    color?: string;
}

const HEX_1_2 = hexBore(12.75);
const HEX_1_2_STRETCH = hexBore(9.525);

// WCP

/** A hub WCP's wheels slope down from, a degree or three, to a narrower rim. */
const drafted = (diameter: number, width: number): FlexShape["hub"] => ({ diameter, width, drafted: true });

// Its 3 mm and 5 mm spoked wheels' windows
const WCP_1_625: StraightRing = { count: 6, angle: 30, inner: 13.91, outer: 16.65, spoke: 4, innerFillet: 1.3, outerFillet: 1.3 };
const WCP_2: StraightRing = { count: 6, angle: 30, inner: 13.916, outer: 21.396, spoke: 4, innerFillet: 1.523, outerFillet: 1.523 };
const WCP_12_SPOKE = { count: 12, angle: 15, inner: 16.905, spoke: 5, innerFillet: 2, outerFillet: 2 };

/** Windows between 12 spokes narrowing toward the rim, whose sides meet at the hub. */
const taperedRing = (sideAngle: number, offset: number, outer: number, center: number): SidedRing => ({
    count: 12,
    angle: 0,
    sides: [
        { arc: [0, 0, outer], inside: true, fillet: 1.588 },
        { angle: 180 + sideAngle, offset, fillet: 2.49 },
        { angle: -sideAngle, offset, fillet: 1.588 }
    ],
    center
});

const WCP: FlexModels[] = [
    {
        models: ["wcp/WCP-1287", "wcp/WCP-1288", "wcp/WCP-1289"],
        shape: { diameter: 41.275, width: 12.37, hub: drafted(22.22, 12.7), windows: [WCP_1_625], bore: HEX_1_2 },
        volume: 12737
    },
    {
        models: ["wcp/WCP-1290", "wcp/WCP-1291", "wcp/WCP-1292"],
        shape: { diameter: 50.8, width: 12.202, hub: drafted(22.22, 12.7), windows: [WCP_2], bore: HEX_1_2 },
        volume: 15540
    },
    {
        models: ["wcp/WCP-1293", "wcp/WCP-1294", "wcp/WCP-1295"],
        shape: { diameter: 41.275, width: 25.07, hub: drafted(22.22, 25.4), windows: [WCP_1_625], bore: HEX_1_2 },
        volume: 25613
    },
    {
        models: ["wcp/WCP-1296", "wcp/WCP-1297", "wcp/WCP-1298"],
        shape: { diameter: 50.8, width: 24.902, hub: drafted(22.22, 25.4), windows: [WCP_2], bore: HEX_1_2 },
        volume: 31379
    },
    {
        models: ["wcp/WCP-1299", "wcp/WCP-1300", "wcp/WCP-1301"],
        shape: { diameter: 76.2, width: 24.78, hub: drafted(40.64, 25.4), windows: [{ ...WCP_12_SPOKE, outer: 33.102 }], bore: HEX_1_2 },
        volume: 72611
    },
    {
        models: ["wcp/WCP-1302", "wcp/WCP-1303", "wcp/WCP-1304"],
        shape: { diameter: 101.6, width: 24.336, hub: drafted(40.64, 25.4), windows: [{ ...WCP_12_SPOKE, outer: 45.856 }], bore: HEX_1_2 },
        volume: 100676
    },
    {
        models: ["wcp/WCP-1073", "wcp/WCP-1074", "wcp/WCP-1075"],
        shape: {
            diameter: 76.2,
            width: 24.734,
            hub: drafted(63.5, 25.4),
            windows: [{ count: 6, angle: 0, inner: 15.977, outer: 33.106, spoke: 5, innerFillet: 6.35, outerFillet: 3.175 }],
            bore: HEX_1_2
        },
        volume: 59778
    },
    {
        models: ["wcp/WCP-1281", "wcp/WCP-1282", "wcp/WCP-1283"],
        shape: {
            diameter: 41.275,
            width: 12.312,
            hub: drafted(18.6, 12.7),
            windows: [{ count: 6, angle: 30, inner: 9.482, outer: 16.658, spoke: 4, innerFillet: 1.588, outerFillet: 1.588 }],
            bore: HEX_1_2_STRETCH
        },
        volume: 10741
    },
    {
        models: ["wcp/WCP-1284", "wcp/WCP-1285", "wcp/WCP-1286"],
        shape: {
            diameter: 50.8,
            width: 12.144,
            hub: drafted(18.6, 12.7),
            windows: [{ count: 6, angle: 30, inner: 9.482, outer: 21.397, spoke: 4, innerFillet: 1.588, outerFillet: 1.588 }],
            bore: HEX_1_2_STRETCH
        },
        volume: 13529
    },
    {
        models: ["wcp/WCP-1358", "wcp/WCP-1359", "wcp/WCP-1360"],
        shape: { diameter: 76.2, width: 24.734, hub: drafted(60, 25.4), windows: [taperedRing(25.33, 8.376, 33.15, 28.884)], bore: roundBore(28) },
        volume: 76642
    },
    {
        models: ["wcp/WCP-1361", "wcp/WCP-1362", "wcp/WCP-1363"],
        shape: { diameter: 101.6, width: 24.734, hub: drafted(63.5, 25.4), windows: [taperedRing(19.256, 5.887, 45.808, 36.802)], bore: roundBore(28) },
        volume: 111532
    }
].map((entry) => ({ ...entry, color: "#404040" }));

// AndyMark

const AM_2 = {
    diameter: 50.782,
    topDiameter: 49.93,
    width: 12.7,
    windows: [{ count: 6, angle: 30, inner: 10.873, outer: 20.848, spoke: 4.318, innerFillet: 2.55, outerFillet: 2.53 }]
};
const AM_2_25 = {
    diameter: 57.15,
    width: 25.4,
    windows: [{ count: 6, angle: 30, inner: 14.534, outer: 24.043, spoke: 4.318, innerFillet: 2.548, outerFillet: 2.548 }]
};
const AM_3 = {
    diameter: 76.2,
    width: 25.4,
    windows: [{ count: 9, angle: -10, inner: 14.59, outer: 33.555, spoke: 4.318, innerFillet: 1.525, outerFillet: 1.584 }]
};
const AM_4_WINDOWS: StraightRing = { count: 11, angle: 90 / 11, inner: 25.361, outer: 45.943, spoke: 4.638, innerFillet: 1.59, outerFillet: 1.59 };
// Blind pockets round the hub, in the floor of a counterbore half the wheel deep
const AM_4_POCKETS: StraightRing = { count: 6, angle: 0, inner: 11.919, outer: 16.656, spoke: 2.804, innerFillet: 0.254, outerFillet: 0.254 };
const AM_4_COUNTERBORE = { inner: 11.541, outer: 17.034 };
const am4 = (pocketAngle: number, bore: string): FlexShape => ({
    diameter: 101.6,
    width: 25.4,
    counterbore: { ...AM_4_COUNTERBORE, bottom: 6.35 },
    windows: [AM_4_WINDOWS, { ...AM_4_POCKETS, angle: pocketAngle, bottom: -8.89 }],
    bore
});

const ANDYMARK: FlexModels[] = [
    { models: ["am/am-3462"], shape: { ...AM_2, bore: hexBore(10.796) }, volume: 15093 },
    { models: ["am/am-3571"], shape: { ...AM_2, bore: hexBore(7.938) }, volume: 15682 },
    { models: ["am/am-3572"], shape: { ...AM_2, windows: [{ ...AM_2.windows[0]!, angle: 0 }], bore: nubBore([[0, -8], [0, 8]]) }, volume: 15574 },
    { models: ["am/am-3949"], shape: { ...AM_2_25, bore: hexBore(12.7) }, volume: 39491 },
    { models: ["am/am-3950"], shape: { ...AM_2_25, bore: hexBore(9.525) }, volume: 41043 },
    { models: ["am/am-3945"], shape: { ...AM_3, bore: hexBore(12.7) }, volume: 58521 },
    { models: ["am/am-3946"], shape: { ...AM_3, bore: hexBore(9.525) }, volume: 60073 },
    { models: ["am/am-4537"], shape: { ...AM_3, bore: hexBore(5) }, volume: 61519 },
    { models: ["am/am-3480"], shape: am4(30, HEX_1_2), volume: 104174 },
    { models: ["am/am-3562"], shape: am4(0, hexBore(9.55)), volume: 105744 },
    {
        // Its counterbore is in its bottom
        models: ["am/am-3563"],
        shape: {
            diameter: 101.6,
            width: 25.4,
            counterbore: { ...AM_4_COUNTERBORE, top: -6.35 },
            windows: [AM_4_WINDOWS, { ...AM_4_POCKETS, angle: 30, top: 8.89 }],
            bore: nubBore([[0, -8], [-8, 0], [8, 0], [0, 8]])
        },
        volume: 105424
    }
];

// The Thrifty Bot

const THRIFTY_BOT: FlexModels[] = [
    {
        models: ["ttb/squish-2in"],
        shape: {
            diameter: 50.8,
            width: 12.7,
            windows: [{ count: 6, angle: 0, inner: 12.157, outer: 20.325, spoke: 5.08, innerFillet: 1.587, outerFillet: 1.587 }],
            bore: hexBore(9.5)
        },
        volume: 17523,
        color: "#BFBFBF"
    },
    {
        models: ["ttb/squish-3in"],
        shape: {
            diameter: 76.2,
            width: 25.4,
            windows: [{ count: 5, angle: -18, inner: 13.967, outer: 33.021, spoke: 5.08, innerFillet: 3.175, outerFillet: 3.175 }],
            bore: hexBore(12.878)
        },
        volume: 54120,
        color: "#000000"
    },
    {
        models: ["ttb/squish-4in"],
        shape: {
            diameter: 101.6,
            width: 25.4,
            windows: [{ count: 6, angle: 0, inner: 15.197, outer: 44.461, spoke: 6.35, innerFillet: 6.35, outerFillet: 6.35 }],
            bore: hexBore(12.878)
        },
        volume: 96536,
        color: "#000000"
    }
];

// Swyft: its fins, and the spokes inside them, are blades `thickness` thick swept round the axis, `offset` from it

interface Swept {
    diameter: number;
    count: number;
    offset: number;
    thickness: number;
    /** The fins' angle, and the radius of the disc they're on. */
    finAngle: number;
    floor: number;
    /** The spokes' angle, and the radius their windows reach. */
    spokes?: { angle: number; outer: number };
}

const swept = ({ diameter, count, offset, thickness, finAngle, floor, spokes }: Swept): FlexShape => {
    const pitch = 360 / count;
    const ring = (angle: number, outer: number): SidedRing => ({
        count,
        angle: angle + pitch,
        // From the spoke before the window, in its own direction, to the one after
        sides: [
            { angle: -pitch, offset: offset + thickness / 2, fillet: 1.27 },
            { arc: [0, 0, outer], inside: true, fillet: 1.27 },
            { angle: 180, offset: -(offset - thickness / 2), fillet: 1.27 }
        ],
        center: outer * 0.8
    });
    return {
        diameter,
        width: 12.7,
        fins: { count, angle: finAngle, floor, offset, thickness, fillet: 1.27 },
        windows: spokes ? [ring(spokes.angle, spokes.outer)] : [],
        bore: hexBore(12.7)
    };
};

const SWYFT: FlexModels[] = [
    {
        models: ["doc/swyft-1.5in"],
        shape: swept({ diameter: 38.1, count: 8, offset: 10.16, thickness: 2.54, finAngle: -9.91, floor: 13.934 }),
        volume: 7704
    },
    {
        models: ["doc/swyft-2.5in"],
        shape: swept({ diameter: 63.5, count: 10, offset: 10.16, thickness: 2.54, finAngle: -7.37, floor: 26.681, spokes: { angle: -7.376, outer: 24.141 } }),
        volume: 16341
    },
    {
        models: ["doc/swyft-3.5in"],
        shape: swept({ diameter: 88.9, count: 12, offset: 11.11, thickness: 3.175, finAngle: 11.188, floor: 39.386, spokes: { angle: -18.818, outer: 36.171 } }),
        volume: 31362
    },
    {
        models: ["doc/swyft-4.5in"],
        shape: swept({ diameter: 114.3, count: 12, offset: 13.335, thickness: 3.81, finAngle: 12.99, floor: 52.082, spokes: { angle: -17.017, outer: 48.264 } }),
        volume: 49374
    }
].map((entry) => ({ ...entry, color: "#373737" }));

// REV: windows between curved spokes, at the middle of their 5 degree draft, their outer sides running on into the rim's

const REV_2: FlexShape = {
    diameter: 50.8,
    width: 11.112,
    hub: { diameter: 18.26, width: 12.7, drafted: false },
    windows: [
        {
            count: 6,
            angle: -16.577,
            sides: [
                { arc: [0, 0, 20.771], inside: true, fillet: 0 },
                { arc: [9.73, -2.32, 10.88], inside: true, fillet: 1.244 },
                { arc: [0, 0, 14.048], inside: false, fillet: 1.249 },
                { arc: [2.873, -9.576, 14.343], inside: false, fillet: 1.244 }
            ],
            center: 17.055
        }
    ],
    bore: hexBore(12.704)
};
// Its hub is narrower than its rim, inside the counterbores in its faces
const REV_MAX_SPLINE_HUB = { diameter: 34.924, width: 20.638, drafted: false };

const REV: FlexModels[] = [
    { models: ["rev/REV-21-2029", "rev/REV-21-2030"], shape: REV_2, volume: 16206, color: "#C8C8C8" },
    { models: ["rev/REV-21-2031"], shape: REV_2, volume: 16206, color: "#202020" },
    {
        models: ["rev/REV-21-6555"],
        shape: {
            diameter: 50.994,
            width: 11.11,
            windows: [
                {
                    count: 12,
                    angle: 3.52,
                    sides: [
                        { arc: [0, 0, 23.021], inside: true, fillet: 0 },
                        { arc: [19.155, 1.054, 3.84], inside: true, fillet: 0.453 },
                        { arc: [0, 0, 20.3], inside: false, fillet: 1.5 },
                        { arc: [18.151, -6.201, 3.822], inside: false, fillet: 0.452 }
                    ],
                    center: 21.468
                }
            ],
            bore: maxSplineBore()
        },
        volume: 13027,
        color: "#75787B"
    },
    {
        models: ["rev/Compliant-Wheel-3in-MAXSpline"],
        shape: {
            diameter: 76.2,
            width: 23.812,
            hub: REV_MAX_SPLINE_HUB,
            windows: [
                {
                    count: 9,
                    angle: -16.989,
                    sides: [
                        { arc: [11.21, -14.885, 19.34], inside: false, fillet: 1.524 },
                        { arc: [0, 0, 33.781], inside: true, fillet: 0 },
                        { arc: [18.154, -4.196, 15.229], inside: true, fillet: 1.524 },
                        { arc: [0, 0, 24.418], inside: false, fillet: 1.524 }
                    ],
                    center: 28.675
                }
            ],
            bore: maxSplineBore()
        },
        volume: 64318
    },
    {
        models: ["rev/Compliant-Wheel-4in-MAXSpline"],
        shape: {
            diameter: 101.6,
            width: 23.812,
            hub: REV_MAX_SPLINE_HUB,
            windows: [
                {
                    count: 12,
                    angle: 12.13,
                    sides: [
                        { arc: [23.235, -21.023, 20.534], inside: false, fillet: 1.524 },
                        { arc: [0, 0, 46.239], inside: true, fillet: 0 },
                        { arc: [30.635, -6.584, 15.227], inside: true, fillet: 1.524 },
                        { arc: [0, 0, 24.334], inside: false, fillet: 1.524 }
                    ],
                    center: 35.967
                }
            ],
            bore: maxSplineBore()
        },
        volume: 99677
    }
];

const FLEX_MODELS = [...WCP, ...ANDYMARK, ...THRIFTY_BOT, ...SWYFT, ...REV];
const SHAPES: Record<string, FlexShape> = Object.fromEntries(FLEX_MODELS.flatMap(({ models, shape }) => models.map((model) => [model, shape])));

const overallWidth = (shape: FlexShape): number => Math.max(shape.width, shape.hub?.width ?? 0);

const SIZES: Record<string, ModelSize> = Object.fromEntries(
    FLEX_MODELS.flatMap(({ models, shape, volume, color }) =>
        models.map((model) => [model, { diameter: shape.diameter, width: overallWidth(shape), volume, ...(color ? { color } : {}) }])
    )
);

// FeatureScript

// How far past a face a cut runs, so its end isn't on it
const PAST_FACE = 1;

const degrees = (value: number): string => `${number(Math.round(value * 1000) / 1000)} * degree`;
const list = (values: readonly string[]): string => "[" + values.join(", ") + "]";
const lengths = (values: Record<string, number>): Record<string, string> => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, mm(value)]));

function heights(cut: { bottom?: number; top?: number }, shape: FlexShape): Record<string, string> {
    const past = overallWidth(shape) / 2 + PAST_FACE;
    return lengths({ bottom: cut.bottom ?? -past, top: cut.top ?? past });
}

function sideField(side: Side): string {
    if ("arc" in side) return fsFields({ arc: list(side.arc.map(number)), inside: String(side.inside), fillet: number(side.fillet) });
    return fsFields({ angle: degrees(side.angle), offset: number(side.offset), fillet: number(side.fillet) });
}

/** A ring of windows, as `cutWindowRing` (flexWheel.fs) takes it. */
function ringField(ring: StraightRing | SidedRing, shape: FlexShape): string {
    const shared = { count: String(ring.count), angle: degrees(ring.angle), ...heights(ring, shape) };
    if ("sides" in ring) return fsFields({ ...shared, sides: list(ring.sides.map(sideField)), center: number(ring.center) });
    const { inner, outer, spoke, innerFillet, outerFillet } = ring;
    return fsFields({ ...shared, ...lengths({ inner, outer, spoke, innerFillet, outerFillet }) });
}

export const FLEX: WheelKind = {
    id: "flex",
    models: Object.keys(SHAPES),
    sizes: SIZES,
    fields(_measured, wheel) {
        const shape = SHAPES[wheel.model]!;
        const { hub, fins, counterbore } = shape;
        return {
            diameter: mm(shape.diameter),
            ...(shape.topDiameter === undefined ? {} : { topDiameter: mm(shape.topDiameter) }),
            width: mm(shape.width),
            ...(hub === undefined ? {} : { hub: fsFields({ ...lengths({ diameter: hub.diameter, width: hub.width }), drafted: String(hub.drafted) }) }),
            ...(fins === undefined
                ? {}
                : {
                      fins: fsFields({
                          count: String(fins.count),
                          angle: degrees(fins.angle),
                          ...lengths({ floor: fins.floor, offset: fins.offset, thickness: fins.thickness, fillet: fins.fillet })
                      })
                  }),
            ...(counterbore === undefined
                ? {}
                : { counterbore: fsFields({ ...lengths({ inner: counterbore.inner, outer: counterbore.outer }), ...heights(counterbore, shape) }) }),
            windows: list(shape.windows.map((ring) => ringField(ring, shape))),
            bore: shape.bore
        };
    },
    tolerance: 0.02
};
