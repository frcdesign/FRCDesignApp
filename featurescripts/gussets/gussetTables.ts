/**
 * Gussets and corner brackets, generated for FRCDesignApp: the flat plates that join box tubes or hold a motor, and the
 * bent and extruded brackets that go in a corner (see gussets.md). Run `npm run fs -- gen` after editing it.
 *
 * Each is its vendor's CAD, measured. The studios ask Vendor first, then what tells its parts apart, offering only what
 * that vendor sells (`LookupTable`).
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { Decal } from "../../fs/src/cli/decal-art.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, type Key, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Arc } from "../../fs/src/cli/sketches.ts";
import { Enum, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId, VENDORS } from "../../fs/src/cli/vendors.ts";
import { dirname } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { maxSpline } from "../released/splineProfile/splineProfiles.ts";
import { PILLOW_BLOCK } from "./lib/pillowBlockArt.ts";

const productPage = productPages(definitionFiles(), dirname(dirname(modulePath(import.meta.url))));

export const GussetVendor = vendorEnum("GussetVendor", ["WCP", "THRIFTYBOT", "REV"]);

const SHAPES = {
    DEG_90: "90 degree",
    DEG_90_SHARP: "90 degree, sharp corner",
    DEG_90_ELEVATOR: "90 degree, elevator corner",
    DEG_90_LARGE: "Large 90 degree",
    T: "T",
    T_SHARP: "T, sharp corners",
    T_LARGE: "Large T",
    PLUS: "Plus",
    STRAIGHT: "Straight",
    JOINER: "Joiner",
    DEG_30: "30 degree",
    DEG_45: "45 degree",
    DEG_60: "60 degree",
    DEG_120: "120 degree",
    DEG_135: "135 degree",
    DEG_150: "150 degree",
    INTERNAL_SHALLOW: "Internal 3-4-5 shallow",
    INTERNAL_STEEP: "Internal 3-4-5 steep",
    EXTERNAL_SHALLOW: "External 3-4-5 shallow",
    EXTERNAL_STEEP: "External 3-4-5 steep"
};
type Shape = keyof typeof SHAPES;
export const GussetShape = new Enum("GussetShape", Object.keys(SHAPES), SHAPES);
export const GussetScrew = new Enum("GussetScrew", ["NO_10", "NO_8"], { NO_10: "#10", NO_8: "#8" });
type Screw = "NO_10" | "NO_8";
export const BracketType = new Enum("BracketType", ["LIGHT_DUTY", "INSIDE_CORNER", "CONE_MOUNT"], {
    LIGHT_DUTY: "Light duty",
    INSIDE_CORNER: "Inside corner",
    CONE_MOUNT: "Cone bumper mount"
});
const POSITIONS = [1, 2, 3, 7, 11, 15];
export const MaxPatternPositions = new Enum(
    "MaxPatternPositions",
    POSITIONS.map((count) => `POSITIONS_${count}`),
    Object.fromEntries(POSITIONS.map((count) => [`POSITIONS_${count}`, String(count)]))
);
const SPLINE_BRACKETS = {
    STACKED: "Stacked",
    T: "T",
    OFFSET: "Offset mount",
    PARALLEL: "Parallel top mount",
    MOTOR_FLAT: "Flat motor mount",
    MOTOR_BENT: "Bent motor mount",
    DOUBLE: "Double mount adapter",
    PILLOW_BLOCK: "Pillow block"
};
export const SplineBracketType = new Enum("SplineBracketType", Object.keys(SPLINE_BRACKETS), SPLINE_BRACKETS);

const PLATES = { MOTOR: "Motor", BEARING: "Bearing", BEARING_PAIR: "Two bearings" };
export const PlateType = new Enum("PlateType", Object.keys(PLATES), PLATES);

/** By the names of robotProperties.fs's constants, the materials' names in Onshape. */
const MATERIALS = { ALUMINUM: "Aluminum - 6061", ALUMINUM_5052: "Aluminum - 5052", ALUMINUM_6063: "Aluminum - 6063" };
type Material = keyof typeof MATERIALS;

type Point = readonly [x: number, y: number];
/** Counterclockwise, each with the radius it's rounded to, in inches */
type Corner = readonly [x: number, y: number, radius: number];

interface Part {
    partNumber: string;
    name: string;
    material: Material;
    screw: Screw;
    /** Its holes' diameter, in inches */
    hole: number;
    /** Anodized black, not left bare */
    black?: boolean;
}
export interface Gusset extends Part {
    thickness: number;
    corners: readonly Corner[];
    holes: readonly Point[];
    /** A slot along an arc about the corner hole, for a second screw at any angle in between, in degrees */
    slot?: { radius: number; from: number; to: number };
}
/** Its motor's or bearing's center is its corner hole, `center` across. */
export interface MotorPlate extends Gusset {
    center: number;
    /** Where a second one, as wide, is */
    second?: Point;
    /** Holes that open into it, so take no mark */
    openHoles: { hole: number; at: readonly Point[] };
    metricHoles: readonly { size: "M3" | "M4"; hole: number; at: readonly Point[] }[];
}
/** A plate cut out for REV's MAXSpline, by itself or bent as `type` is in gussets.fs. */
export interface SplinePlate extends Gusset {
    type: "PLATE" | "OFFSET" | "PARALLEL" | "MOTOR_BENT" | "PILLOW_BLOCK";
    /** Each cutout's center, and how far round from X its first tooth points, in degrees */
    splines: readonly { at: Point; turn: number }[];
    /** #10-32 */
    tappedHoles?: readonly Point[];
    /** Counterbored from the top, with a #10 screw's head flush */
    counterbored?: readonly Point[];
}
export interface Bracket extends Part {
    type: "LIGHT_DUTY" | "INSIDE_CORNER" | "CONE_MOUNT";
    /** A light duty one's, in inches. The others' shapes are in gussets.fs. */
    bent?: {
        width: number;
        thickness: number;
        /** How far each leg's hole is from the outer corner */
        holeAt: number;
        /** Its bend's outside radius */
        bend: number;
    };
}

const PITCH = 0.5;
const at = (x: number, y: number): Point => [Number(x.toFixed(4)) + 0, Number(y.toFixed(4)) + 0];

/** `count` holes in a line from the corner hole, or from the `first` after it, `angle` degrees from X. */
function row(angle: number, count: number, first = 0): Point[] {
    const turn = (angle * Math.PI) / 180;
    return Array.from({ length: count }, (_, index) => at((first + index) * PITCH * Math.cos(turn), (first + index) * PITCH * Math.sin(turn)));
}

/** Rows of holes along X, one above another, each from `from` to `to`. */
function rows(...spans: [from: number, to: number][]): Point[] {
    return spans.flatMap(([from, to], index) => Array.from({ length: (to - from) / PITCH + 1 }, (_, each) => at(from + each * PITCH, index * PITCH)));
}

// Gussets: each has its corner's hole at the origin, one leg along X, and any other counterclockwise of it

/** 2.5 mm, every vendor's */
const THICKNESS = 0.0984;

type Corners = [number, number][];
/** Each corner's radius, by its place, where it isn't the usual one */
type Radii = Record<number, number>;

/** WCP's and REV's differ only in how their corners are cut: rounded to 1/4 in, or chamfered. */
const gussetOf =
    (vendor: VendorId, rounded: number, hole: number) =>
    (shape: Shape, partNumber: string, title: string, corners: Corners, holes: Point[], radii: Radii | number = {}): { key: Key; part: Gusset } => ({
        key: [vendor, shape, "NO_10"],
        part: {
            partNumber,
            name: `${title} Gusset (#10, 0.098" Thick)`,
            material: "ALUMINUM_5052",
            screw: "NO_10",
            hole,
            thickness: THICKNESS,
            corners: corners.map(([x, y], index): Corner => [x, y, typeof radii === "number" ? radii : (radii[index] ?? rounded)]),
            holes,
            // For a second screw anywhere up to its other leg's
            ...(shape === "DEG_30" ? { slot: { radius: PITCH, from: 0, to: 30 } } : {})
        }
    });
const wcp = gussetOf("WCP", 0.25, 0.196);
const rev = gussetOf("REV", 0, 5 / 25.4);

/** Its pages say 6061, but for TTB-0041's. */
const thrifty = (shape: Shape, screw: Screw, partNumber: string, title: string, corners: Corners, holes: Point[], rest: Partial<Gusset> & { radius?: number } = {}): { key: Key; part: Gusset } => {
    const { radius = 4 / 25.4, ...others } = rest;
    // The corners between two legs are cut square
    const isInner = ([x, y]: [number, number]) => Math.abs(x) === 0.5 && y === 0.5;
    return {
        key: ["THRIFTYBOT", shape, screw],
        part: {
            partNumber,
            name: `${title} Gusset (${screw === "NO_10" ? "#10" : "#8"}, 0.098" Thick)`,
            material: "ALUMINUM",
            screw,
            hole: screw === "NO_10" ? 5 / 25.4 : 0.163,
            thickness: THICKNESS,
            corners: corners.map(([x, y]): Corner => [x, y, isInner([x, y]) ? 0 : radius]),
            holes,
            ...others
        }
    };
};

const L_CORNERS: Corners = [[-0.5, -0.5], [2.25, -0.5], [2.25, 0.5], [0.5, 0.5], [0.5, 2.25], [-0.5, 2.25]];
const T_CORNERS: Corners = [[-1.75, -0.5], [1.75, -0.5], [1.75, 0.5], [0.5, 0.5], [0.5, 2.75], [-0.5, 2.75], [-0.5, 0.5], [-1.75, 0.5]];

const JOINER_HOLES = rows([-1.5, 1.5], [-1.5, 1.5], [-1.5, 1.5]).map(([x, y]) => at(x, y - PITCH));
// A 3-4-5 triangle's angles
const SHALLOW = 36.8699;
const STEEP = 53.1301;

const GUSSETS = [
    wcp("DEG_90_SHARP", "WCP-1060", "90 Degree Sharp Corner", [[-0.5, -0.5], [2.245, -0.5], [2.245, 0.5], [0.5, 0.5], [0.5, 2.245], [-0.5, 2.245]], [...row(0, 5), ...row(90, 4, 1)], { 3: 0 }),
    wcp("DEG_90", "WCP-1061", "90 Degree", [[-0.5, -0.5], [2.245, -0.5], [2.245, 0.5], [0.5, 2.245], [-0.5, 2.245]], [...row(0, 5), ...row(90, 4, 1), [1, 1]]),
    wcp("DEG_90_ELEVATOR", "WCP-1409", "90 Degree Elevator Corner", [[-0.1875, -0.1875], [2.245, -0.1875], [2.245, 0.5], [0.5, 0.5], [0.5, 2.245], [-0.1875, 2.245]], [...row(0, 5), ...row(90, 4, 1)], 0.125),
    wcp("T_SHARP", "WCP-1069", "T Sharp Corner", [[-1.745, -0.5], [1.745, -0.5], [1.745, 0.5], [0.5, 0.5], [0.5, 2.245], [-0.5, 2.245], [-0.5, 0.5], [-1.745, 0.5]], [...rows([-1.5, 1.5]), ...row(90, 4, 1)], { 3: 0, 6: 0 }),
    wcp("T", "WCP-1070", "T", [[-1.745, -0.5], [1.745, -0.5], [1.745, 0.5], [0.5, 2.245], [-0.5, 2.245], [-1.745, 0.5]], [...rows([-1.5, 1.5]), ...row(90, 4, 1), [-1, 1], [1, 1]]),
    wcp("T_LARGE", "WCP-1562", "2\" T", [[-2.245, -0.5], [2.245, -0.5], [2.245, 0.6015], [0.6015, 2.245], [-0.6015, 2.245], [-2.245, 0.6015]], [...rows([-2, 2], [-2, 2], [-1.5, 1.5], [-1, 1], [-0.5, 0.5])], 0.1181),
    wcp("PLUS", "WCP-1071", "Plus", [[-2.245, -0.5], [-0.5, -0.5], [-0.5, -2.245], [0.5, -2.245], [0.5, -0.5], [2.245, -0.5], [2.245, 0.5], [0.5, 0.5], [0.5, 2.245], [-0.5, 2.245], [-0.5, 0.5], [-2.245, 0.5]], [...rows([-2, 2]), ...row(90, 4, 1), ...row(270, 4, 1)]),
    wcp("STRAIGHT", "WCP-1072", "Straight", [[-1.745, -0.5], [1.745, -0.5], [1.745, 0.5], [-1.745, 0.5]], [...rows([-1.5, 1.5])]),
    wcp("JOINER", "WCP-1256", "Joiner", [[-2, -1], [2, -1], [2, 1], [-2, 1]], [...JOINER_HOLES]),
    wcp("DEG_30", "WCP-1057", "30 Degree", [[-0.1197, -0.5], [3.245, -0.5], [3.245, 0.5], [1.866, 0.5], [3.0603, 1.1895], [2.5603, 2.0555], [-0.3536, 0.3732]], [...row(0, 1), ...row(0, 5, 2), ...row(30, 5, 2)]),
    wcp("DEG_45", "WCP-1058", "45 Degree", [[-0.0581, -0.5], [2.745, -0.5], [2.745, 0.5], [1.2071, 0.5], [2.2946, 1.5875], [1.5875, 2.2946], [-0.3946, 0.3125]], [...row(0, 6), ...row(45, 5, 1)]),
    wcp("DEG_60", "WCP-1059", "60 Degree", [[0.0058, -0.5], [2.745, -0.5], [2.745, 0.5], [0.866, 0.5], [1.8055, 2.1272], [0.9395, 2.6272], [-0.4301, 0.255]], [...row(0, 6), ...row(60, 5, 1)]),
    wcp("DEG_120", "WCP-1062", "120 Degree", [[-0.2887, -0.5], [2.245, -0.5], [2.245, 0.5], [0.2887, 0.5], [-0.6895, 2.1942], [-1.5555, 1.6942]], [...row(0, 5), ...row(120, 4, 1)], { 3: 0.799 }),
    wcp("DEG_135", "WCP-1063", "135 Degree", [[-1.941, 1.2339], [-0.2071, -0.5], [2.245, -0.5], [2.245, 0.5], [0.2071, 0.5], [-1.2339, 1.941]], [...row(0, 5), ...row(135, 4, 1)], { 4: 1.3107 }),
    wcp("DEG_150", "WCP-1064", "150 Degree", [[-2.1942, 0.6895], [-0.134, -0.5], [2.245, -0.5], [2.245, 0.5], [0.134, 0.5], [-1.6942, 1.5555]], [...row(0, 5), ...row(150, 4, 1)], { 4: 2.299 }),
    wcp("INTERNAL_SHALLOW", "WCP-1065", "Internal 3-4-5 Shallow", [[-0.0916, -0.5], [3.245, -0.5], [3.245, 0.5], [1.5, 0.5], [2.896, 1.547], [2.296, 2.347], [-0.3733, 0.345]], [...row(0, 7), ...row(SHALLOW, 6, 1)]),
    wcp("INTERNAL_STEEP", "WCP-1066", "Internal 3-4-5 Steep", [[-0.0239, -0.5], [2.745, -0.5], [2.745, 0.5], [1, 0.5], [2.047, 1.896], [1.247, 2.496], [-0.4144, 0.2809]], [...row(0, 6), ...row(STEEP, 5, 1)]),
    wcp("EXTERNAL_SHALLOW", "WCP-1067", "External 3-4-5 Shallow", [[-2.096, 0.947], [-0.1667, -0.5], [2.245, -0.5], [2.245, 0.5], [0.1667, 0.5], [-1.496, 1.747]], [...row(0, 5), ...row(180 - SHALLOW, 4, 1)], { 4: 1.75 }),
    wcp("EXTERNAL_STEEP", "WCP-1068", "External 3-4-5 Steep", [[-0.25, -0.5], [2.245, -0.5], [2.245, 0.5], [0.25, 0.5], [-0.947, 2.096], [-1.747, 1.496]], [...row(0, 5), ...row(180 - STEEP, 4, 1)], { 3: 1 }),

    rev("DEG_90_SHARP", "REV-21-2295", "90 Degree Sharp Corner", [[-0.5, -0.25], [-0.25, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [0.5, 0.5], [0.5, 1.99], [0.25, 2.24], [-0.25, 2.24], [-0.5, 1.99]], [...row(0, 5), ...row(90, 4, 1)]),
    rev("DEG_90", "REV-21-2296", "90 Degree", [[-0.5, -0.25], [-0.25, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [0.25, 2.24], [-0.25, 2.24], [-0.5, 1.99]], [...rows([0, 2], [0, 1.5], [0, 1], [0, 0.5], [0, 0])]),
    rev("T_SHARP", "REV-21-2328", "T Sharp Corner", [[-1.74, -0.25], [-1.49, -0.5], [1.49, -0.5], [1.74, -0.25], [1.74, 0.25], [1.49, 0.5], [0.5, 0.5], [0.5, 1.99], [0.25, 2.24], [-0.25, 2.24], [-0.5, 1.99], [-0.5, 0.5], [-1.49, 0.5], [-1.74, 0.25]], [...rows([-1.5, 1.5]), ...row(90, 4, 1)]),
    rev("T", "REV-21-2329", "T", [[-1.74, -0.25], [-1.49, -0.5], [1.49, -0.5], [1.74, -0.25], [1.74, 0.25], [0.5, 1.49], [0.5, 1.99], [0.25, 2.24], [-0.25, 2.24], [-0.5, 1.99], [-0.5, 1.49], [-1.74, 0.25]], [...rows([-1.5, 1.5], [-1, 1], [-0.5, 0.5], [0, 0], [0, 0])], { 5: 0.125, 10: 0.125 }),
    rev("STRAIGHT", "REV-21-2302", "180 Degree", [[-1.74, -0.25], [-1.49, -0.5], [1.49, -0.5], [1.74, -0.25], [1.74, 0.25], [1.49, 0.5], [-1.49, 0.5], [-1.74, 0.25]], [...rows([-1.5, 1.5])]),
    rev("DEG_30", "REV-21-2291", "30 Degree", [[-0.1145, -0.5], [3.49, -0.5], [3.74, -0.25], [3.74, 0.25], [3.3639, 1.6535], [3.1139, 2.0865], [2.7724, 2.178], [-0.3492, 0.3758]], [...row(0, 1), ...row(0, 6, 2), ...row(30, 6, 2)]),
    rev("DEG_45", "REV-21-2292", "45 Degree", [[-0.0527, -0.5], [2.99, -0.5], [3.24, -0.25], [3.24, 0.25], [2.99, 0.5], [2.1682, 0.5], [1.8867, 1.1796], [2.4678, 1.7607], [2.4678, 2.1142], [2.1142, 2.4678], [1.7607, 2.4678], [-0.3908, 0.3163]], [...row(0, 7), ...row(45, 6, 1)], { 5: 0.125, 6: 0.125 }),
    rev("DEG_60", "REV-21-2293", "60 Degree", [[0.0115, -0.5], [2.49, -0.5], [2.74, -0.25], [2.74, 0.25], [2.49, 0.5], [1.5774, 0.5], [1.2217, 1.116], [1.678, 1.9064], [1.5865, 2.2479], [1.1535, 2.4979], [0.812, 2.4064], [-0.4272, 0.26]], [...row(0, 6), ...row(60, 5, 1)], { 5: 0.125, 6: 0.125 }),
    rev("DEG_120", "REV-21-2298", "120 Degree", [[-0.366, -0.366], [-0.134, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-0.562, 1.9734], [-0.9035, 2.0649], [-1.3365, 1.8149], [-1.428, 1.4734]], [...row(0, 5), ...row(120, 4, 1)]),
    rev("DEG_135", "REV-21-2299", "135 Degree", [[-0.2832, -0.4239], [-0.0995, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-1.0536, 1.7607], [-1.4071, 1.7607], [-1.7607, 1.4071], [-1.7607, 1.0536]], [...row(0, 5), ...row(135, 4, 1)]),
    rev("DEG_150", "REV-21-2300", "150 Degree", [[-1.9734, 0.562], [-0.193, -0.4659], [-0.0658, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-1.4734, 1.428], [-1.8149, 1.3365], [-2.0649, 0.9035]], [...row(0, 5), ...row(150, 4, 1)]),
    rev("INTERNAL_SHALLOW", "REV-21-2316", "Internal 3-4-5 Shallow", [[-0.0863, -0.5], [2.99, -0.5], [3.24, -0.25], [3.24, 0.25], [2.99, 0.5], [2.2208, 0.5], [2.0766, 0.9325], [2.692, 1.394], [2.742, 1.744], [2.442, 2.144], [2.092, 2.194], [-0.3691, 0.3482]], [...row(0, 7), ...row(SHALLOW, 6, 1)], { 5: 0.125, 6: 0.125 }),
    rev("INTERNAL_STEEP", "REV-21-2317", "Internal 3-4-5 Steep", [[-0.0183, -0.5], [2.49, -0.5], [2.74, -0.25], [2.74, 0.25], [2.49, 0.5], [1.618, 0.5], [1.3708, 0.9944], [1.894, 1.692], [1.844, 2.042], [1.444, 2.342], [1.094, 2.292], [-0.411, 0.2853]], [...row(0, 6), ...row(STEEP, 5, 1)], { 5: 0.125, 6: 0.125 }),
    rev("EXTERNAL_SHALLOW", "REV-21-2320", "External 3-4-5 Shallow", [[-1.892, 0.794], [-0.2351, -0.4487], [-0.0811, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-1.292, 1.594], [-1.642, 1.544], [-1.942, 1.144]], [...row(0, 5), ...row(180 - SHALLOW, 4, 1)]),
    rev("EXTERNAL_STEEP", "REV-21-2319", "External 3-4-5 Steep", [[-0.3292, -0.3944], [-0.118, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-0.794, 1.892], [-1.144, 1.942], [-1.544, 1.642], [-1.594, 1.292]], [...row(0, 5), ...row(180 - STEEP, 4, 1)]),

    thrifty("T_SHARP", "NO_10", "TTB-0083", "T", T_CORNERS, [...rows([-1.5, 1.5]), ...row(90, 4, 2)]),
    thrifty("T_SHARP", "NO_8", "TTB-0012", "T", T_CORNERS, [...rows([-1.5, 1.5]), ...row(90, 5, 1)], { radius: 0 }),
    thrifty("DEG_90_SHARP", "NO_10", "TTB-0082", "L", L_CORNERS, [...row(0, 1), ...row(0, 3, 2), ...row(90, 3, 2)]),
    thrifty("DEG_90_SHARP", "NO_8", "TTB-0007", "L", L_CORNERS, [...row(0, 5), ...row(90, 4, 1)], { radius: 0 }),
    thrifty(
        "DEG_90_ELEVATOR",
        "NO_8",
        "TTB-0041",
        "90 Degree Elevator",
        [[-0.188, -0.188], [2.25, -0.188], [2.25, 0.5], [0.5, 0.5], [0.5, 2.25], [-0.188, 2.25]],
        [...row(0, 5), ...row(90, 4, 1)],
        { radius: 0.125, material: "ALUMINUM_5052" }
    ),
    thrifty("DEG_90_LARGE", "NO_10", "TTB-0088", "Big L", [[-0.5, -0.5], [2.25, -0.5], [2.25, 0.5], [0.5, 2.25], [-0.5, 2.25]], rows([0, 2], [0, 2], [0, 1.5], [0, 1], [0, 0.5])),
    thrifty(
        "T_LARGE",
        "NO_10",
        "TTB-0089",
        "Big T",
        [[-2.25, -0.5], [2.25, -0.5], [2.25, 0.5], [0.5, 2.25], [-0.5, 2.25], [-2.25, 0.5]],
        rows([-2, 2], [-2, 2], [-1.5, 1.5], [-1, 1], [-0.5, 0.5]),
        { radius: 0.125 }
    ),
    thrifty("JOINER", "NO_10", "TTB-0086", "Joiner", [[-2, -1], [2, -1], [2, 1], [-2, 1]], JOINER_HOLES, { hole: 0.201 }),
    thrifty("DEG_45", "NO_10", "TTB-0084", "45 Degree", [[-0.1376, -0.5], [2.75, -0.5], [2.75, 0.5], [1.2071, 0.5], [2.2981, 1.591], [1.591, 2.2981], [-0.4508, 0.2563]], [...row(0, 6), ...row(45, 5, 1)]),
    thrifty("DEG_135", "NO_10", "TTB-0085", "135 Degree", [[-0.2071, -0.5], [2.25, -0.5], [2.25, 0.5], [-1.2374, 1.9445], [-1.9445, 1.2374]], [...row(0, 5), ...row(135, 4, 1)])
];

// Motor plates

/** Holes on a circle `diameter` across, in inches, at each of `angles` in degrees. */
const onCircle = (diameter: number, angles: readonly number[]): Point[] =>
    angles.map((angle) => at((diameter / 2) * Math.cos((angle * Math.PI) / 180), (diameter / 2) * Math.sin((angle * Math.PI) / 180)));

/** The Thrifty Bot's 4 mm plates, from their STEP files. Its two megaplates share an outline and two rows of holes for a tube. */
const thriftyPlate = (type: string, partNumber: string, name: string, plate: Pick<MotorPlate, "center" | "corners" | "holes"> & Partial<MotorPlate>): { key: Key; part: MotorPlate } => ({
    key: ["THRIFTYBOT", type],
    part: {
        partNumber,
        name: `${name} (#10, 0.157" Thick)`,
        material: "ALUMINUM",
        black: true,
        screw: "NO_10",
        hole: 5 / 25.4,
        thickness: 4 / 25.4,
        openHoles: { hole: 3.4 / 25.4, at: [] },
        metricHoles: [],
        ...plate
    }
});
const MEGAPLATE_CORNERS = ([[-1, -2.275], [1, -2.275], [1, 0.225], [0.8677, 0.975], [-0.8677, 0.975], [-1, 0.225]] as const).map(([x, y]): Corner => [x, y, 3 / 25.4]);
const MEGAPLATE_ROWS = [-1.775, -1.275].flatMap((y) => Array.from({ length: 7 }, (_, index) => at(index / 4 - 0.75, y)));

const MOTOR_PLATES: { key: Key; part: MotorPlate }[] = [
    {
        key: ["WCP", "MOTOR"],
        part: {
            partNumber: "WCP-1410",
            name: 'Universal Motor Plate (#10, 0.118" Thick)',
            material: "ALUMINUM_5052",
            screw: "NO_10",
            hole: 0.196,
            thickness: 3 / 25.4,
            corners: [[-1.25, -2.25, 0.125], [1.25, -2.25, 0.125], [1.25, 1.25, 0.125], [-1.25, 1.25, 0.125]],
            holes: [...onCircle(2, [0, 45, 90, 135, 180, 225, 270, 315]), ...onCircle(1.5, [0, 180]), ...rows([-1, 1], [-1, 1]).map(([x, y]) => at(x, y - 1.75))],
            center: 0.875,
            openHoles: { hole: 0.134, at: onCircle(25 / 25.4, [0, 180]) },
            metricHoles: [
                { size: "M3", hole: 0.134, at: onCircle(32 / 25.4, [30, 90, 150, 210, 270, 330]) },
                { size: "M4", hole: 0.177, at: onCircle(29 / 25.4, [60, 120, 240, 300]) }
            ]
        }
    },
    {
        key: ["REV", "MOTOR"],
        part: {
            partNumber: "REV-21-2804",
            name: 'Universal Motor Bracket (#10, 0.188" Thick)',
            material: "ALUMINUM",
            black: true,
            screw: "NO_10",
            hole: 0.196,
            thickness: 0.1875,
            corners: ([[-1, -3], [1, -3], [1.25, -2.75], [1.25, 1], [1, 1.25], [-1, 1.25], [-1.25, 1], [-1.25, -2.75]] as const).map(([x, y]): Corner => [x, y, 3 / 25.4]),
            holes: [
                ...onCircle(2, [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330]),
                ...onCircle(1.375, [120, 300]),
                ...[-2.5, -2, -1.5].flatMap((y) => Array.from({ length: 9 }, (_, index) => at(index / 4 - 1, y)))
            ],
            center: 23.5 / 25.4,
            openHoles: { hole: 3.4 / 25.4, at: onCircle(25 / 25.4, [0, 180]) },
            metricHoles: [
                { size: "M3", hole: 3.4 / 25.4, at: onCircle(32 / 25.4, [30, 90, 150, 210, 270, 330]) },
                { size: "M4", hole: 4.5 / 25.4, at: onCircle(29 / 25.4, [60, 240]) }
            ]
        }
    },
    // Its STEP file still has #8 holes for its tube, which its page says are #10 since January 2025
    thriftyPlate("MOTOR", "TTB-0035", "Motor Megaplate", {
        hole: 0.201,
        corners: MEGAPLATE_CORNERS,
        holes: [...onCircle(2, [45, 225]), ...MEGAPLATE_ROWS],
        center: 0.874,
        openHoles: { hole: 3.4 / 25.4, at: onCircle(24.9 / 25.4, [0, 180]) },
        metricHoles: [
            { size: "M3", hole: 3.4 / 25.4, at: onCircle(32 / 25.4, [30, 90, 150, 210, 270, 330]) },
            { size: "M4", hole: 4.5 / 25.4, at: [...onCircle(29 / 25.4, [120, 300]), ...onCircle(2, [135, 315])] }
        ]
    }),
    thriftyPlate("BEARING", "TTB-0042", "Bearing Megaplate", {
        corners: MEGAPLATE_CORNERS,
        holes: [...onCircle(2, [45, 135, 225, 315]), at(-0.74, 0), at(0.74, 0), ...MEGAPLATE_ROWS],
        center: 1.1254
    }),
    thriftyPlate("BEARING_PAIR", "TTB-0102", '2" Vertical Mount Plate', {
        corners: [[-1, -1.25, 0.25], [3, -1.25, 0.25], [3, 1.25, 0.25], [-1, 1.25, 0.25]],
        holes: [...[0, 2].flatMap((x) => onCircle(1.875, [45, 135, 225, 315]).map(([dx, dy]) => at(x + dx, dy))), ...[-0.5, 0, 0.5, 1.5, 2, 2.5].flatMap((x) => [at(x, -1), at(x, 1)])],
        center: 1.126,
        second: [2, 0]
    })
];

// REV's MAXSpline plates and brackets: the first cutout is at the origin

/** 3 mm */
const SPLINE_THICKNESS = 3 / 25.4;
const SPLINE_HOLE = 5 / 25.4;
/** How far a MAX Pattern plate's holes are from its edge */
const EDGE = 0.24;

const sharp = (corners: Corners): Corner[] => corners.map(([x, y]): Corner => [x, y, 0]);
const column = (x: number, ys: readonly number[]): Point[] => ys.map((y) => at(x, y));
const across = (y: number, xs: readonly number[]): Point[] => xs.map((x) => at(x, y));

const splinePlate = (partNumber: string, name: string, part: Partial<SplinePlate> & Pick<SplinePlate, "corners" | "holes">): SplinePlate => ({
    partNumber,
    name,
    material: "ALUMINUM_5052",
    screw: "NO_10",
    hole: SPLINE_HOLE,
    thickness: SPLINE_THICKNESS,
    type: "PLATE",
    splines: [{ at: [0, 0], turn: 0 }],
    ...part
});

const MAX_PATTERN_NUMBERS: Record<number, string> = { 1: "REV-21-2860", 2: "REV-21-2861", 3: "REV-21-2862", 7: "REV-21-2866", 11: "REV-21-2870", 15: "REV-21-2874" };
const MAX_PATTERN_PLATES = POSITIONS.map((count): { key: Key; part: SplinePlate } => {
    const start = -1 - EDGE;
    const end = 2 * count - 1 + EDGE;
    const centers = Array.from({ length: count }, (_, index) => 2 * index);
    return {
        key: ["REV", `POSITIONS_${count}`],
        part: splinePlate(MAX_PATTERN_NUMBERS[count]!, `MAX Pattern Plate (${count} Position${count === 1 ? "" : "s"}, 0.118" Thick)`, {
            material: "ALUMINUM",
            corners: sharp([[start + 0.25, -1], [end - 0.25, -1], [end, -0.75], [end, 0.75], [end - 0.25, 1], [start + 0.25, 1], [start, 0.75], [start, -0.75]]),
            holes: [-1, ...centers.map((x) => x + 1)].flatMap((x) => column(x, [-0.5, 0, 0.5])),
            splines: centers.map((x) => ({ at: at(x, 0), turn: 0 }))
        })
    };
});

/** The corners at +x, from the bottom up, and their mirror image. */
const mirrored = (right: Corners, radii: Radii = {}): Corner[] => {
    const rounded = right.map(([x, y], index): Corner => [x, y, radii[index] ?? 0]);
    return [...rounded, ...rounded.map(([x, y, radius]): Corner => [-x, y, radius]).reverse()];
};
/** An ear of REV-21-2859's, over a cutout at `x`, its corners in the order they're met leaving `side`'s right. */
const ear = (x: number, side: 1 | -1): Corner[] =>
    ([[0.4004, 1, 5 / 25.4], [0.2515, 1.2574, 0], [0.1777, 1.3, 0], [-0.1777, 1.3, 0], [-0.2515, 1.2574, 0], [-0.4004, 1, 5 / 25.4]] as const).map(([dx, y, radius]): Corner => [x + side * dx, side * y, radius]);

const MAX_PATTERN_T_HOLES = [...[-1, 1].flatMap((x) => column(x, [-0.5, 0, 0.5])), ...[1.5, 3.5].flatMap((y) => across(y, [-0.5, 0, 0.5]))];
const SPLINE_BRACKET_PARTS: { key: Key; part: SplinePlate }[] = (
    [
        [
            "STACKED",
            splinePlate("REV-21-2350", "MAXSpline Bracket (Stacked)", {
                corners: mirrored([[0.99, -1], [1.24, -0.75], [1.24, 2.75], [0.99, 3]]),
                holes: [...[-1, 1].flatMap((x) => column(x, [-0.5, 0, 0.5, 1, 1.5, 2, 2.5])), ...across(1, [-0.5, 0, 0.5])],
                splines: [{ at: [0, 0], turn: 0 }, { at: [0, 2], turn: 0 }]
            })
        ],
        [
            "T",
            splinePlate("REV-21-2353", "MAXSpline Bracket (MAX Pattern T)", {
                corners: mirrored([[0.99, -1], [1.24, -0.75], [1.24, 0.75], [1, 1.5], [1, 3.49], [0.75, 3.74]]),
                holes: MAX_PATTERN_T_HOLES,
                splines: [{ at: [0, 0], turn: 0 }, { at: [0, 2.5], turn: 30 }]
            })
        ],
        [
            "MOTOR_FLAT",
            splinePlate("REV-21-2360", "MAXSpline Bracket (Motor Mount - Flat)", {
                corners: mirrored([[0.3148, -1.24], [1.0748, -2], [1.49, -2], [1.74, -1.75], [1.74, -0.7612], [1.0244, 0.7292], [0.5136, 1.24]], { 0: 0.1201 }),
                holes: [...onCircle(2, [0, 45, 90, 135, 180, 225, 270, 315]), ...across(-1.5, [-1.5, -1, 1, 1.5])]
            })
        ],
        [
            "MOTOR_BENT",
            splinePlate("REV-21-2361", "MAXSpline Bracket (Motor Mount - Bent)", {
                type: "MOTOR_BENT",
                corners: mirrored([[1.74, -1], [1.74, -0.7612], [1.0244, 0.7292], [0.5136, 1.24]]),
                holes: onCircle(2, [0, 45, 90, 135, 180])
            })
        ],
        [
            "OFFSET",
            splinePlate("REV-21-2351", "MAXSpline Bracket (Offset Mount)", { type: "OFFSET", corners: [], holes: [-1, 1].flatMap((y) => across(y, [-0.5, 0, 0.5])), splines: [{ at: [0, 0], turn: 30 }] })
        ],
        ["PARALLEL", splinePlate("REV-21-2352", "MAXSpline Bracket (Parallel Top Mount)", { type: "PARALLEL", corners: [], holes: [] })],
        [
            "DOUBLE",
            splinePlate("REV-21-2859", "MAX Pattern Double Mount Adapter", {
                material: "ALUMINUM",
                black: true,
                thickness: 0.25,
                corners: [
                    ...sharp([[-1.24, 0.95], [-1.24, -0.95], [-1.19, -1]]),
                    ...ear(0, -1),
                    ...ear(2, -1),
                    ...sharp([[3.19, -1], [3.24, -0.95], [3.24, 0.95], [3.19, 1]]),
                    ...ear(2, 1),
                    ...ear(0, 1),
                    ...sharp([[-1.19, 1]])
                ],
                holes: [],
                tappedHoles: [-1, 1, 3].flatMap((x) => column(x, [-0.5, 0, 0.5])),
                counterbored: [0, 2].flatMap((x) => column(x, [-1, 1])),
                splines: [{ at: [0, 0], turn: 0 }, { at: [2, 0], turn: 0 }]
            })
        ],
        [
            "PILLOW_BLOCK",
            splinePlate("REV-21-2750", "MAXSpline Pillow Block", { type: "PILLOW_BLOCK", material: "ALUMINUM", black: true, thickness: 0.5, corners: [], holes: [] })
        ]
    ] as const
).map(([type, part]) => ({ key: ["REV", type], part }));

// Brackets

const lightDuty = (vendor: VendorId, screw: Screw, partNumber: string, hole: number, rest: Partial<Bracket> & Pick<Bracket, "bent">): { key: Key; part: Bracket } => ({
    key: [vendor, "LIGHT_DUTY", screw],
    part: {
        partNumber,
        name: `90 Degree Mounting Bracket (${screw === "NO_10" ? "#10" : "#8"})`,
        material: "ALUMINUM_5052", // TODO: assumed for WCP's
        type: "LIGHT_DUTY",
        screw,
        hole,
        ...rest
    }
});
const WCP_BENT = { width: 0.75, thickness: 0.06, holeAt: 0.5, bend: 0.12 };

const BRACKETS = [
    {
        key: ["WCP", "CONE_MOUNT", "NO_10"],
        // TODO: its material is assumed
        part: { partNumber: "WCP-1576", name: "Cone Bumper Mount Bracket", material: "ALUMINUM_5052", type: "CONE_MOUNT", screw: "NO_10", hole: 0.196 }
    } satisfies { key: Key; part: Bracket },
    lightDuty("WCP", "NO_10", "WCP-0697", 0.196, { bent: WCP_BENT }),
    lightDuty("WCP", "NO_8", "WCP-0340", 0.169, { bent: WCP_BENT }),
    lightDuty("THRIFTYBOT", "NO_8", "TTB-0019", 0.163, { bent: { width: 1, thickness: 1.5 / 25.4, holeAt: 0.5, bend: 0.1216 } }),
    {
        key: ["REV", "INSIDE_CORNER", "NO_10"],
        part: { partNumber: "REV-21-1203", name: '1" Inside Corner Bracket', material: "ALUMINUM_6063", type: "INSIDE_CORNER", screw: "NO_10", hole: 0.221 }
    } satisfies { key: Key; part: Bracket }
];

// Studios

function table<T extends Part>(parts: readonly { key: Key; part: T }[]): KeyMap<Key, T> {
    const made = new KeyMap<Key, T>(keyOf, parts.map(({ key, part }): [Key, T] => [key, part]));
    if (made.keys().length !== parts.length) throw new Error("Two parts have the same choices");
    return made;
}

const SPECS = {
    gusset: {
        feature: "libraryGusset",
        tab: "Gusset",
        parts: table<Gusset>(GUSSETS),
        inputs: {
            vendor: ["Vendor", GussetVendor, "WCP"],
            shape: ["Shape", GussetShape, "DEG_90_SHARP"],
            screw: ["Screw", GussetScrew, "NO_10"]
        }
    },
    motorPlate: {
        feature: "libraryMotorPlate",
        tab: "Motor plate",
        parts: table<MotorPlate>(MOTOR_PLATES),
        inputs: { vendor: ["Vendor", GussetVendor, "WCP"], plateType: ["Type", PlateType, "MOTOR"] }
    },
    maxPatternPlate: {
        feature: "libraryMaxPatternPlate",
        tab: "MAX Pattern plate",
        parts: table<SplinePlate>(MAX_PATTERN_PLATES),
        inputs: { vendor: ["Vendor", GussetVendor, "REV"], positions: ["Positions", MaxPatternPositions, "POSITIONS_3"] }
    },
    splineBracket: {
        feature: "librarySplineBracket",
        tab: "MAXSpline bracket",
        parts: table<SplinePlate>(SPLINE_BRACKET_PARTS),
        inputs: { vendor: ["Vendor", GussetVendor, "REV"], bracketType: ["Type", SplineBracketType, "STACKED"] }
    },
    bracket: {
        feature: "libraryBracket",
        tab: "Corner bracket",
        parts: table<Bracket>(BRACKETS),
        inputs: {
            vendor: ["Vendor", GussetVendor, "WCP"],
            bracketType: ["Type", BracketType, "LIGHT_DUTY"],
            screw: ["Screw", GussetScrew, "NO_10"]
        }
    }
} satisfies Record<string, { feature: string; tab: string; parts: KeyMap<Key, Part>; inputs: Record<string, [string, Enum, string]> }>;

const studioOf = (name: keyof typeof SPECS): { studio: ConfiguredStudio; records: KeyMap<Key, Record_> } => {
    const { feature, tab, inputs } = SPECS[name];
    const parts: KeyMap<Key, Part> = SPECS[name].parts;
    const lookup = new LookupTable(Object.keys(inputs), parts.keys());
    const studio = new ConfiguredStudio({
        name,
        feature,
        tab,
        inputs: Object.entries(inputs).map(([id, [label, enumeration, fallback]]) =>
            lookup.input(listInput({ id, name: label as string, enumeration: enumeration as Enum, default: fallback as string }))
        ),
        mateConnector: "mateConnector"
    });
    return { studio, records: new KeyMap(keyOf, parts.items().map(([key, part]): [Key, Record_] => [key, new Record_(lookup.shown(key), key, part)])) };
};

function propertiesOf([vendor]: Key, { partNumber, name }: Part): { name: string; vendor: string; partNumber: string; url: string } {
    const url = productPage(vendor!, partNumber);
    if (url === undefined) throw new Error(`${vendor}'s store has no page for ${partNumber}`);
    return { name, vendor: VENDORS[vendor as VendorId].company, partNumber, url };
}

/** One configuration of a studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly part: Part
    ) {}

    get name(): string {
        return this.part.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, { ...propertiesOf(this.key, this.part), material: MATERIALS[this.part.material] });
    }
}
export { Record_ as Record };

const BUILT = (Object.keys(SPECS) as (keyof typeof SPECS)[]).map((name) => [name, studioOf(name)] as const);
export const STUDIOS: Record<string, ConfiguredStudio> = Object.fromEntries(BUILT.map(([name, { studio }]) => [name, studio]));
export const RECORDS: Record<string, KeyMap<Key, Record_>> = Object.fromEntries(BUILT.map(([name, { records }]) => [name, records]));

// Where each studio was last released: `fs release gussets` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript: its numbers are inches, as blockShapes.fs takes them

const list = (values: readonly (number | string)[]): string => `[${values.join(", ")}]`;

const shared = (key: Key, part: Part): Record<string, string> => {
    const { name, vendor, partNumber, url } = propertiesOf(key, part);
    return {
        hole: String(part.hole),
        size: string(part.screw === "NO_10" ? "#10" : "#8"),
        material: string(part.material),
        ...(part.black ? { black: "true" } : {}),
        url: string(url),
        name: string(name),
        vendor: string(vendor),
        partNumber: string(partNumber)
    };
};

const gussetFields = (key: Key, part: Gusset, others: Record<string, string> = {}): string =>
    fsFields({
        ...others,
        thickness: String(part.thickness),
        corners: list(part.corners.map(([x, y]) => list([x, y]))),
        radii: list(part.corners.map(([, , radius]) => Number(radius.toFixed(4)))),
        holes: list(part.holes.map(list)),
        ...(part.slot === undefined ? {} : { slot: fsFields({ radius: String(part.slot.radius), from: String(part.slot.from), to: String(part.slot.to) }) }),
        ...shared(key, part)
    });

const motorPlateFields = (key: Key, part: MotorPlate): string =>
    gussetFields(key, part, {
        center: String(part.center),
        ...(part.second === undefined ? {} : { second: list(part.second) }),
        openHoles: fsFields({ hole: String(part.openHoles.hole), at: list(part.openHoles.at.map(list)) }),
        metricHoles: list(part.metricHoles.map((each) => fsFields({ size: string(each.size), hole: String(each.hole), at: list(each.at.map(list)) })))
    });

const splinePlateFields = (key: Key, part: SplinePlate): string =>
    gussetFields(key, part, {
        kind: string(part.type),
        splines: list(part.splines.map(({ at: center, turn }) => fsFields({ at: list(center), turn: String(turn) }))),
        tappedHoles: list((part.tappedHoles ?? []).map(list)),
        counterbored: list((part.counterbored ?? []).map(list))
    });

/** The MAXSpline cutout about the origin, a tooth on X, as blockShapes.fs takes a loop. */
function splineLoop(): string {
    const EPSILON = 1e-6;
    const left = maxSpline(0) as Arc[];
    // Its arcs, one after another counterclockwise, each reached from the last one's end
    const loop: Arc[] = [left.shift()!];
    while (left.length > 0) {
        const { end } = loop.at(-1)!;
        const next = left.findIndex((arc) => [arc.start, arc.end].some((point) => point.sub(end).length < EPSILON));
        const [arc] = left.splice(next, 1);
        loop.push(arc!.start.sub(end).length < EPSILON ? arc! : arc!.reversed());
    }
    return list(loop.map(({ mid, end }) => list([end.x, end.y, mid.x, mid.y].map((value) => Number(value.toFixed(6)) + 0))));
}

const bracketFields = (key: Key, part: Bracket): string =>
    fsFields({
        kind: string(part.type),
        ...(part.bent === undefined ? {} : { bent: fsFields(Object.fromEntries(Object.entries(part.bent).map(([field, value]) => [field, String(value)]))) }),
        ...shared(key, part)
    });

const partsTable = <T extends Part>(constant: string, doc: string, spec: { parts: KeyMap<Key, T>; inputs: Record<string, unknown[]> }, fields: (key: Key, part: T) => string): Code =>
    new Code(
        `/** ${doc} */\nexport const ${constant} = ${nested(
            spec.parts.items().map(([key, part]): [Key, string] => [key, fields(key, part)]),
            Object.values(spec.inputs).map(([, enumeration]) => enumeration as Enum)
        )};`
    );

// Its lettering reads up it
const PILLOW_BLOCK_DECAL = new Decal(PILLOW_BLOCK, { place: ([across, up]) => [-up, across] });

export const CONTENTS = [
    GussetVendor,
    GussetShape,
    GussetScrew,
    BracketType,
    MaxPatternPositions,
    SplineBracketType,
    PlateType,
    new Code(`/** The pillow block's lettering, from its cutout's middle. */\nexport const PILLOW_BLOCK_LABEL = ${PILLOW_BLOCK_DECAL.placement()};`),
    new Code(`/** REV's MAXSpline cutout, a tooth along X, in inches. */\nexport const MAX_SPLINE = ${splineLoop()};`),
    partsTable("GUSSETS", "The gussets each vendor sells, by the gusset feature's parameters in order, in inches.", SPECS.gusset, (key, part) => gussetFields(key, part)),
    partsTable("MOTOR_PLATES", "The motor plates each vendor sells, in inches.", SPECS.motorPlate, motorPlateFields),
    partsTable("MAX_PATTERN_PLATES", "The MAX Pattern plates each vendor sells, by the feature's parameters in order, in inches.", SPECS.maxPatternPlate, splinePlateFields),
    partsTable("SPLINE_BRACKETS", "The MAXSpline brackets each vendor sells, by the feature's parameters in order, in inches.", SPECS.splineBracket, splinePlateFields),
    partsTable("BRACKETS", "The corner brackets each vendor sells, by the bracket feature's parameters in order, in inches.", SPECS.bracket, bracketFields)
];

// FRCDesign's manifest

export const EXPORTS = {
    "gussets.gen.json":
        jsonDumps(
            {
                source: "featurescripts/gussets/gussetTables.ts",
                studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
                vendors: vendorsManifest(GussetVendor)
            },
            2
        ) + "\n",
    "pillowBlock.png": PILLOW_BLOCK_DECAL.png
};
