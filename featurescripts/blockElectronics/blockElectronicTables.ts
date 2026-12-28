/**
 * FRCDesign's block electronics, generated for FRCDesignApp: each device as a few plain shapes with its mounting
 * holes, for block CAD, the size and color of its full-detail part.
 *
 * Where the `electronics` set has the device, its steps are that builder's numbers, in millimeters. The others are
 * measured from FRCDesignLib's full-detail part. blockElectronics.md says which is which.
 */

import { standardColor, type StandardColorEntry } from "../color/colorTables.ts";
import { ConfiguredStudio, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, fsMap, listInput } from "../../fs/src/cli/part-sets.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { VENDORS, type VendorId } from "../../fs/src/cli/vendors.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

// FRCDesignLib's color standards
const GENERAL_WHITE = standardColor("GENERAL_WHITE");
const LIGHT_GREY = standardColor("LIGHT_GREY");
const MEDIUM_GREY = standardColor("MEDIUM_GREY");
const DARK_GREY = standardColor("DARK_GREY");
const LIGHTER_BLACK = standardColor("LIGHTER_BLACK");
const GENERAL_BLACK = standardColor("GENERAL_BLACK");
const DARK_BLACK = standardColor("DARK_BLACK");
const RED = standardColor("RED");
const DARK_RED = standardColor("DARK_RED");
const REV_ORANGE = standardColor("REV_ORANGE");
const DARK_YELLOW = standardColor("DARK_YELLOW");
const YELLOWED_PLASTIC = standardColor("YELLOWED_PLASTIC");
const CAN_HIGH = standardColor("CAN_HIGH");
const CAN_LOW = standardColor("CAN_LOW");
const COLORS = [GENERAL_WHITE, LIGHT_GREY, MEDIUM_GREY, DARK_GREY, LIGHTER_BLACK, GENERAL_BLACK, DARK_BLACK, RED, DARK_RED, REV_ORANGE, DARK_YELLOW, YELLOWED_PLASTIC, CAN_HIGH, CAN_LOW];

/** A device's mounting holes, along Z, in inches. */
export interface MountingHoles {
    diameter: number;
    /** Their centers, from the origin. */
    at: Point[];
    /** The screw its maker says they take. */
    screw?: string;
    /** How deep they go into its bottom, tapped. Without it, they go through. */
    tappedDepth?: number;
    /** How high the material round them stands. */
    wall?: number;
}

/** A rectangle from one corner to the other, a circle or a polygon, in inches. */
type Shape = { rectangle: [number, number, number, number]; radius?: number } | { circle: Point; diameter: number } | { polygon: Point[] };
type Point = [number, number];

/** Shapes extruded from one place along an axis to another, in inches from the middle of the device's bottom. */
interface Step {
    /** Z if left out. A point across an axis is in the two directions after it: (x, y) across Z, (y, z) across X, (z, x) across Y. */
    along?: "X" | "Y";
    from: number;
    to: number;
    shapes: Shape[];
    /** Whether it's cut from the steps before it, rather than joined on. */
    cut: boolean;
    /** What its faces are, where that isn't the device's color. */
    color?: StandardColorEntry;
    /** How far along its axis each of its copies is, itself included, if it has any. */
    repeats?: number[];
}

export interface Device {
    /** Its option's: FRCDesignLib's own. */
    name: string;
    steps: Step[];
    /** Where the middle of its steps' bottom is. The highest point of them is level with the origin. */
    bottom: [number, number, number];
    /** Whether it stands on end: its steps' X is up its Z, and their Z along its Y. */
    standing?: boolean;
    holes?: MountingHoles;
    color: StandardColorEntry;
    /** A key of blockElectronics.fs's MATERIALS. */
    material: "ABS" | "POLYCARBONATE" | "ALUMINUM";
    vendor: VendorId;
    url: string;
    /** In kilograms. */
    mass: number;
}

const POUND = 0.45359237;

// Shapes

/** Centers `x` and `y` either side of the middle, in all four corners. */
const corners = (x: number, y: number): Point[] => [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y]
];

const rectangle = (left: number, bottom: number, right: number, top: number, radius?: number): Shape => ({
    rectangle: [left, bottom, right, top],
    radius
});
/** A rectangle `x` and `y` either side of the middle. */
const centered = (x: number, y: number, radius?: number): Shape => rectangle(-x, -y, x, y, radius);
const circle = (x: number, y: number, diameter: number): Shape => ({ circle: [x, y], diameter });
const polygon = (...points: Point[]): Shape => ({ polygon: points });

/** A cross as wide as `x` and `y`, its arms `armY` and `armX` either side of the middle. */
const cross = (x: number, y: number, armX: number, armY: number): Shape =>
    polygon(
        [x, armY],
        [armX, armY],
        [armX, y],
        [-armX, y],
        [-armX, armY],
        [-x, armY],
        [-x, -armY],
        [-armX, -armY],
        [-armX, -y],
        [armX, -y],
        [armX, -armY],
        [x, -armY]
    );
/** A centered rectangle less a notch `dx` by `dy` at each corner. */
const notched = (x: number, y: number, dx: number, dy: number): Shape => cross(x, y, x - dx, y - dy);

/** A rectangle with its corners cut off at 45 degrees. */
const chamfered = (left: number, bottom: number, right: number, top: number, by: number): Shape =>
    polygon(
        [left + by, bottom],
        [right - by, bottom],
        [right, bottom + by],
        [right, top - by],
        [right - by, top],
        [left + by, top],
        [left, top - by],
        [left, bottom + by]
    );

/** Slots `width` wide between two places along X, one centered on each Y in `at`. */
const slots = (at: number[], left: number, right: number, width: number): Shape[] =>
    at.map((y) => rectangle(left, y - width / 2, right, y + width / 2));
/** Rectangles in a row along X, one centered on each X in `at`. */
const boxes = (at: number[], y: number, width: number, length: number): Shape[] =>
    at.map((x) => rectangle(x - width / 2, y - length / 2, x + width / 2, y + length / 2));

// Steps

const add = (from: number, to: number, ...shapes: Shape[]): Step => ({ from, to, shapes, cut: false });
const cut = (from: number, to: number, ...shapes: Shape[]): Step => ({ from, to, shapes, cut: true });
const addAlong = (along: "X" | "Y", from: number, to: number, ...shapes: Shape[]): Step => ({ ...add(from, to, ...shapes), along });
const cutAlong = (along: "X" | "Y", from: number, to: number, ...shapes: Shape[]): Step => ({ ...cut(from, to, ...shapes), along });
const colored = (color: StandardColorEntry, step: Step): Step => ({ ...step, color });

function mapShape(shape: Shape, at: (point: Point) => Point, scale = 1): Shape {
    if ("circle" in shape) return { circle: at(shape.circle), diameter: shape.diameter * scale };
    if ("polygon" in shape) return { polygon: shape.polygon.map(at) };
    const [left, bottom, right, top] = shape.rectangle;
    const [a, b] = [at([left, bottom]), at([right, top])];
    const radius = shape.radius === undefined ? undefined : shape.radius * scale;
    return rectangle(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), radius);
}

/** Steps drawn in millimeters. */
const millimeters = (steps: Step[]): Step[] =>
    steps.map((step) => ({
        ...step,
        from: step.from / 25.4,
        to: step.to / 25.4,
        shapes: step.shapes.map((shape) => mapShape(shape, ([a, b]) => [a / 25.4, b / 25.4], 1 / 25.4))
    }));

/** `steps` turned clockwise, seen from above, by a number of quarter turns. */
function turned(steps: Step[], quarters = 1): Step[] {
    if (quarters === 0) return steps;
    const quarter = steps.map((step): Step => {
        const shapes = (at: (point: Point) => Point) => step.shapes.map((shape) => mapShape(shape, at));
        if (step.along === "X") return { ...step, along: "Y", from: -step.to, to: -step.from, shapes: shapes(([y, z]) => [z, y]) };
        if (step.along === "Y") return { ...step, along: "X", shapes: shapes(([z, x]) => [-x, z]) };
        return { ...step, shapes: shapes(([x, y]) => [y, -x]) };
    });
    return turned(quarter, quarters - 1);
}

/** `steps` moved along X. */
const moved = (by: number, steps: Step[]): Step[] =>
    steps.map((step) => {
        if (step.along === "X") return { ...step, from: step.from + by, to: step.to + by };
        const at = ([a, b]: Point): Point => (step.along === "Y" ? [a, b + by] : [a + by, b]);
        return { ...step, shapes: step.shapes.map((shape) => mapShape(shape, at)) };
    });

/** How far a cut goes past the outside. */
const PAST = 0.1;
/** How far a color stands out of what's round it, so joining them keeps its face apart: too little to see. */
const PROUD = 0.001;

/** An outline across its row, a little bigger, for the outputs of another color. */
function proud(points: Point[]): Point[] {
    const ys = points.map(([y]) => y);
    const middle = (Math.min(...ys) + Math.max(...ys)) / 2;
    const top = Math.max(...points.map(([, z]) => z));
    return points.map(([y, z]) => [y + Math.sign(y - middle) * PROUD, z > top / 2 ? z + PROUD : z]);
}

/** The Power Distribution Panel's outputs, across their row: the row toward +Y, then the other. */
const PDP_OUTPUT: Point[] = [
    [0.95, 0.3],
    [0.95, 1.24],
    [1.698, 1.24],
    [2.1, 0.88],
    [2.1, 0.69],
    [1.96, 0.53],
    [1.96, 0.3]
];
const PDP_OUTPUT_ACROSS = PDP_OUTPUT.map(([y, z]): Point => [-y, z]);
/** Where each row's six outputs of a color are, on both sides of its middle. */
const PDP_REPEATS = [0, 3.606].flatMap((half) => [0, 1, 2, 3, 4, 5].map((i) => half + i * 0.5906));

/** The rounded top of a battery terminal's cover, 0.706 in wide from `left`, its arcs in short lines. */
function coverTop(left: number): Point[] {
    const [width, radius, side] = [0.706, 0.27, 1.133];
    const arc = [0, 30, 60, 90].map((angle): Point => {
        const turn = (angle * Math.PI) / 180;
        return [side + radius * Math.sin(turn), radius * (1 - Math.cos(turn))];
    });
    return [
        [1, left],
        ...arc.map(([z, x]): Point => [z, left + x]),
        ...arc.map(([z, x]): Point => [z, left + width - x]).reverse(),
        [1, left + width]
    ];
}

/** How far AndyMark's panel is moved, from FRCDesignLib's part, to center its base. */
const AMPD_X = 0.2768;
/** AndyMark's outputs, across their row, with their levers: the row toward +Y, then the other. */
const AMPD_OUTPUT: Point[] = [
    [0.96, 0.2],
    [0.96, 1.01],
    [1.081, 1.121],
    [1.174, 1.165],
    [1.716, 1.418],
    [1.737, 1.373],
    [1.666, 1.209],
    [1.943, 0.813],
    [1.945, 0.2]
];
const AMPD_OUTPUT_ACROSS = AMPD_OUTPUT.map(([y, z]): Point => [0.006 - y, z]);
const AMPD_REPEATS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => i * 0.5905);
/** Its battery terminals and their levers, across Y. */
const AMPD_TERMINAL: Point[] = [
    [0.25, -4.902],
    [1.377, -4.902],
    [1.567, -4.631],
    [1.57, -4.62],
    [1.57, -3.807],
    [0.25, -3.807]
];
const AMPD_LEVER: Point[] = [
    [1.535, -5.067],
    [1.401, -4.954],
    [1.401, -4.893],
    [1.468, -4.797],
    [1.468, -4.245],
    [1.571, -4.245],
    [1.571, -5.054]
];

/** The low edges of the SystemCore's CAN and USB ports, in millimeters. */
const CAN_PORTS = [-8.2, 5.49, 19.2, 32.89, 46.6];
const USB_PORTS = [4.99, 16.16, 27.33, 38.49];

/** The CANandGyro's wires, from its power to its CAN low: the low edge of each. */
const GYRO_WIRES = [-0.2305, -0.0928, 0.045, 0.1828];

/** buildSparkMax's outline, in millimeters. */
const SPARK_MAX_OUTLINE: Point[] = [
    [-32.63, -17.25],
    [32.63, -17.25],
    [34.63, -15.25],
    [34.63, -10],
    [31.07, -7.5],
    [31.07, 7.5],
    [34.63, 10],
    [34.63, 15.25],
    [32.63, 17.25],
    [-32.63, 17.25],
    [-34.63, 15.25],
    [-34.63, 10],
    [-31.07, 7.5],
    [-31.07, -7.5],
    [-34.63, -10],
    [-34.63, -15.25]
];

/** An Ethernet port of the radio's `from` its low edge, in millimeters across X. */
const radioPort = (from: number): Shape =>
    polygon(
        [from, 7.8],
        [from + 11.8, 7.8],
        [from + 11.8, 14.6],
        [from + 8.9, 14.6],
        [from + 8.9, 18.5],
        [from + 2.9, 18.5],
        [from + 2.9, 14.6],
        [from, 14.6]
    );

/** Vivid-Hosting's VH-109, buildRadio's: both versions have the same housing. It stands with its power up. */
const RADIO: Pick<Device, "steps" | "bottom" | "standing" | "color" | "material"> = {
    steps: millimeters([
        add(0, 30, centered(57.47, 27, 3.9)),
        // What holds it down hooks into these
        cut(26.25, 31, ...[-38.5, 38.5].flatMap((x) => [rectangle(x - 3.5, -28, x + 3.5, -23.4), rectangle(x - 3.5, 23.4, x + 3.5, 28)])),
        // Its Ethernet ports
        cutAlong("X", -58.47, -45.47, radioPort(1.3), radioPort(-13.4)),
        cutAlong("X", 45.47, 58.47, radioPort(-4.9), radioPort(-19.4)),
        // Its power connector's levers, then its lights
        colored(GENERAL_WHITE, addAlong("X", 56.47, 59.67, rectangle(10.5, 10.6, 13.2, 13.6), rectangle(14.2, 10.6, 16.9, 13.6))),
        colored(CAN_LOW, add(29, 30.05, rectangle(-18.4, -24.1, 13.6, -18.8)))
    ]),
    bottom: [0, -15 / 25.4, -59.67 / 25.4],
    standing: true,
    color: LIGHTER_BLACK,
    material: "ABS"
};

export const DEVICES: Record<string, Device> = {
    POWER_DISTRIBUTION_HUB: {
        name: "Power Distribution Hub (PDH)",
        // buildPowerDistributionHub's
        steps: turned(
            millimeters([
                add(0, 6.35, centered(55.56, 112.71)),
                add(0, 17.96, notched(55.56, 112.71, 9.06, 12)),
                // Its breakers' and fuses' slots
                cut(
                    8,
                    20,
                    ...slots([93.5, 78.5, 63.5, 48.5, 33.5, 15.5, 0.5, -14.5, -29.5, -44.5], -23.06, -7.07, 2.58),
                    ...slots([89.4, 74.4, 59.4, 44.4, 29.4, 11.4, -3.6, -18.6, -33.6, -48.6], 7.07, 23.06, 2.58),
                    ...slots([-62.3, -76.3], -28.89, -16.69, 4.8),
                    ...slots([-69.3, -83.3], -34.31, -22.11, 4.8)
                ),
                // What's round its battery terminals, with its display. Its side slopes down to its edge.
                add(
                    0,
                    39.69,
                    polygon(
                        [-13.3, -55.31],
                        [-13.3, -80],
                        [9, -82],
                        [9, -112.71],
                        [46.5, -112.71],
                        [46.5, -100.71],
                        [54.71, -100.71],
                        [54.71, -55.31]
                    )
                ),
                cutAlong("Y", -113, -55, polygon([33.6, 54.71], [39.69, 46.2], [41, 46.2], [41, 57], [33.6, 57])),
                cut(12, 41, rectangle(13.2, -120, 40.3, -81)),
                // Its outputs, every other one positive, and their levers
                add(0, 27, ...[-53.06, 32.26].flatMap((x) => [rectangle(x, 23, x + 20.8, 99.85), rectangle(x, -54.8, x + 20.8, 21)])),
                colored(
                    RED,
                    add(
                        11,
                        27.2,
                        ...[0, 15, 30, 45, 60].flatMap((y) => [
                            rectangle(-53.2, 31.5 + y, -32.1, 38.8 + y),
                            rectangle(-53.2, -44.6 + y, -32.1, -37.3 + y),
                            rectangle(32.1, 30.8 + y, 53.2, 38.1 + y),
                            rectangle(32.1, -45.3 + y, 53.2, -38 + y)
                        ])
                    )
                ),
                colored(
                    REV_ORANGE,
                    add(
                        26,
                        30.49,
                        rectangle(-55.96, 24.49, -34.26, 99.09),
                        rectangle(-55.96, -53.51, -34.26, 21.09),
                        rectangle(34.26, 23.79, 55.96, 98.39),
                        rectangle(34.26, -54.21, 55.96, 20.39)
                    )
                ),
                // Its battery terminals and their levers
                colored(DARK_BLACK, add(10, 36, rectangle(26.4, -110.22, 40, -81.5))),
                colored(RED, add(10, 36.2, rectangle(13.4, -110.3, 26.5, -81.4))),
                colored(REV_ORANGE, add(34, 39.72, rectangle(14.4, -114.41, 23.5, -82.8, 2), rectangle(29.4, -114.41, 38.5, -82.8, 2))),
                // Its CAN bus's power, then its CAN terminals
                colored(RED, add(11, 18.8, rectangle(-53.23, -87.31, -41.06, -56.61))),
                colored(REV_ORANGE, add(17, 19.59, rectangle(-53.6, -86.4, -45.5, -59))),
                colored(CAN_HIGH, add(16, 23.5, rectangle(-30.04, -108.16, -14.54, -95.1))),
                colored(CAN_LOW, add(16.5, 23.7, rectangle(-25.6, -108.3, -22.2, -95), rectangle(-18.6, -108.3, -15.2, -95)))
            ])
        ),
        bottom: [0, 0, -39.72 / 25.4],
        // REV's product page
        holes: { wall: 0.25, diameter: 0.19685, screw: "#10", at: corners(4.25, 2) },
        color: LIGHTER_BLACK,
        material: "ABS",
        vendor: "REV",
        url: "https://www.revrobotics.com/rev-11-1850/",
        // REV's product page
        mass: 0.517
    },
    POWER_DISTRIBUTION_PANEL_2_0: {
        name: "Power Distribution Panel (PDP) 2.0",
        steps: [
            add(0, 0.32, centered(4.625, 2.06)),
            add(0, 0.76, notched(4.625, 2.06, 0.5, 0.538)),
            // What its battery terminals stand on
            colored(RED, add(0.6, 0.76 + PROUD, polygon([-4.485, -0.03], [-4.485, -1.52], [-4.123, -1.52], [-4.123, -1.92], [-3.483, -1.92], [-3.483, -0.03]))),
            // Its battery terminals' covers
            colored(
                GENERAL_BLACK,
                add(
                    0.753,
                    1.133,
                    ...[
                        [0, 0],
                        [0.523, 2.094]
                    ].map(([x, y]) =>
                        polygon(
                            [-4.646 + x!, -0.1 + y!],
                            [-3.94 + x!, -0.1 + y!],
                            [-3.94 + x!, -1.21 + y!],
                            [-4.128 + x!, -1.402 + y!],
                            [-4.448 + x!, -1.402 + y!],
                            [-4.646 + x!, -1.21 + y!]
                        )
                    )
                )
            ),
            colored(GENERAL_BLACK, addAlong("Y", -1.2, -0.1, polygon(...coverTop(-4.646)))),
            colored(GENERAL_BLACK, addAlong("Y", 0.894, 1.994, polygon(...coverTop(-4.123)))),
            // Its breakers
            colored(
                GENERAL_BLACK,
                add(
                    0.7,
                    1.44,
                    ...boxes([3.443, 2.852, 2.261, 1.67, 1.079, 0.488, -0.164, -0.755, -1.346, -1.937, -2.528, -3.119], 0.47, 0.406, 0.84),
                    ...boxes([3.71, 3.119, 2.528, 1.937, 1.346, 0.755, 0.106, -0.53, -1.076, -1.667, -2.258, -2.849], -0.47, 0.406, 0.84)
                )
            ),
            // Under its outputs' wire sides
            cut(0.34, 1, rectangle(-3.343, 1.5, 3.933, 2.2), rectangle(-3.343, -2.2, 3.933, -1.5)),
            // Its outputs, every other one positive
            colored(DARK_BLACK, addAlong("X", -3.279, 3.933, polygon(...PDP_OUTPUT))),
            colored(DARK_BLACK, addAlong("X", -3.343, 3.869, polygon(...PDP_OUTPUT_ACROSS))),
            colored(RED, {
                ...addAlong("X", -3.278, -2.985, polygon(...proud(PDP_OUTPUT))),
                repeats: PDP_REPEATS
            }),
            colored(RED, {
                ...addAlong("X", -2.984, -2.691, polygon(...proud(PDP_OUTPUT_ACROSS))),
                repeats: PDP_REPEATS
            })
        ],
        bottom: [0, 0, -1.44],
        holes: { wall: 0.32, diameter: 0.196, at: corners(4.375, 1.81) },
        color: LIGHTER_BLACK,
        material: "ABS",
        vendor: "WCP",
        url: "https://wcproducts.com/products/wcp-1690",
        // CTRE's product page, without its breakers
        mass: 1.2 * POUND
    },
    ANDYMARK_POWER_DISTRIBUTION: {
        name: "AndyMark Power Distribution (AMPD)",
        steps: moved(AMPD_X, [
            add(0, 0.3, chamfered(-4.912, -2.0105, 4.359, 2.0105, 0.106)),
            add(0, 0.698, chamfered(-4.888, -1.986, 4.334, 1.986, 0.086)),
            // Under its outputs' wire sides, then round its mounting holes
            cut(0.3, 1, rectangle(-3.598, 1.5, 3.664, 2.2), rectangle(-3.558, -2.2, 3.704, -1.5)),
            cut(
                0.448,
                1,
                ...[-4, 4].flatMap((x) => [
                    rectangle(x - 0.19, 1.531, x + 0.19, 2.2),
                    rectangle(x - 0.19, -2.2, x + 0.19, -1.531)
                ])
            ),
            // Its breakers
            colored(
                GENERAL_BLACK,
                add(
                    0.6,
                    1.3876,
                    ...boxes([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => -3.3362 + 0.59 * i), 0.4644, 0.406, 0.84),
                    ...boxes([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => -3.047 + 0.59 * i), -0.4581, 0.406, 0.84)
                )
            ),
            // Its outputs, every other one positive
            colored(DARK_BLACK, addAlong("X", -3.544, 3.584, polygon(...AMPD_OUTPUT))),
            colored(DARK_BLACK, addAlong("X", -3.477, 3.651, polygon(...AMPD_OUTPUT_ACROSS))),
            colored(RED, {
                ...addAlong("X", -3.502, -3.207, polygon(...proud(AMPD_OUTPUT))),
                repeats: AMPD_REPEATS
            }),
            colored(RED, {
                ...addAlong("X", -3.182, -2.887, polygon(...proud(AMPD_OUTPUT_ACROSS))),
                repeats: AMPD_REPEATS
            }),
            // Its battery terminals, then their levers
            colored(
                RED,
                addAlong("Y", 0.0565, 0.468, polygon(...AMPD_TERMINAL.map(([z, x]): Point => [z + PROUD, x + Math.sign(x + 4.35) * PROUD])))
            ),
            colored(DARK_BLACK, addAlong("Y", -0.379, 0.0565, polygon(...AMPD_TERMINAL))),
            colored(RED, addAlong("Y", 0.08, 0.426, polygon(...AMPD_LEVER))),
            colored(DARK_BLACK, addAlong("Y", -0.314, 0.033, polygon(...AMPD_LEVER)))
        ]),
        bottom: [0, 0, -1.571],
        // They're off center
        holes: {
            wall: 0.448,
            diameter: 0.201,
            screw: "#10",
            at: [
                [-3.7232, -1.75],
                [4.2768, -1.75],
                [4.2768, 1.75],
                [-3.7232, 1.75]
            ]
        },
        color: LIGHTER_BLACK,
        material: "ABS",
        vendor: "ANDYMARK",
        url: "https://andymark.com/products/ampd-andymark-power-distribution",
        // AndyMark's product page
        mass: 1.25 * POUND
    },
    MINI_POWER_MODULE: {
        name: "Mini Power Module (MPM)",
        // buildMiniPowerModule's
        steps: turned(
            millimeters([
                add(0, 6.35, chamfered(-23.81, -42.86, 23.81, 42.86, 3.38)),
                addAlong("Y", -33.3, 33.3, polygon([0, -23.6], [10.1, -23.5], [17, -16.6], [17, 16.6], [10.1, 23.5], [0, 23.6])),
                add(0, 17 + PROUD * 25.4, centered(14.1, 42.86)),
                // Its fuses' slots
                cut(7, 18, ...slots([26.48, 12.48, -1.53], -10.15, 2.05, 4.8), ...slots([19.48, 5.48, -8.52], -15.06, -2.86, 4.8)),
                // Its outputs, then its battery terminals, and their levers
                colored(RED, add(6.5, 17.8, rectangle(8.7, -13.2, 22, 30.3))),
                colored(DARK_BLACK, add(6, 25.8, rectangle(-0.4, -40.36, 8.25, -19.2))),
                colored(RED, add(6, 26, rectangle(-8.25, -40.5, -0.3, -18.8))),
                colored(REV_ORANGE, add(16, 18.6, rectangle(13.5, -11.9, 22.3, 29.5))),
                colored(REV_ORANGE, add(24, 29.5, rectangle(-7.65, -43.26, -0.55, -21.6, 1.5), rectangle(-0.15, -43.26, 6.95, -21.6, 1.5)))
            ])
        ),
        bottom: [0, 0, -29.5 / 25.4],
        // REV's product page
        holes: { wall: 0.25, diameter: 0.19685, screw: "#10", at: corners(1.5, 0.75) },
        color: LIGHTER_BLACK,
        material: "ABS",
        vendor: "REV",
        url: "https://www.revrobotics.com/rev-11-1956/",
        // TODO: weigh one: electronicTables.ts's estimate, as REV's page says too little
        mass: 0.057
    },
    MAIN_BREAKER: {
        name: "Main Breaker",
        steps: turned([
            add(0, 0.4, centered(1.445, 0.95, 0.2)),
            // Between its feet
            cut(-PAST, 0.2, cross(1.6, 1.1, 0.835, 0.245)),
            add(0.3, 1.09, centered(0.775, 0.95, 0.15)),
            // The ribs between its studs and its mounting holes
            addAlong("Y", -0.05, 0.05, polygon([0.3, -1.44], [0.4, -1.44], [0.75, -1.095], [0.75, 1.095], [0.4, 1.44], [0.3, 1.44])),
            // Its ridge, whose sides slope in to its top
            add(1, 1.29, centered(0.255, 0.95, 0.25)),
            addAlong("Y", -0.695, 0.695, polygon([1.2, -0.255], [1.29, -0.255], [1.44, -0.155], [1.44, 0.155], [1.29, 0.255], [1.2, 0.255])),
            add(1.2, 1.44, centered(0.155, 0.85, 0.15)),
            // Its reset lever, its trip button and its studs
            colored(
                DARK_YELLOW,
                add(1, 1.29 - PROUD, polygon([0.1, -0.695], [0.255, -0.695], [0.642, -0.025], [0.631, 0.016], [0.531, 0.073], [0.49, 0.062], [0.1, -0.614]))
            ),
            colored(DARK_RED, add(1.3, 1.74, rectangle(-0.085, 0.395, 0.085, 0.695, 0.08))),
            colored(MEDIUM_GREY, add(0.3, 0.75 - PROUD, circle(-1.115, 0.525, 0.26), circle(1.115, -0.525, 0.26)))
        ]),
        bottom: [0, 0, -1.74],
        // Bussmann's sheet
        holes: {
            wall: 0.4,
            diameter: 0.26,
            at: [
                [-0.525, 1.115],
                [0.525, -1.115]
            ]
        },
        color: LIGHTER_BLACK,
        material: "ABS",
        vendor: "ANDYMARK",
        url: "https://andymark.com/products/surface-mount-120-amp-breaker-by-eaton-bussmann",
        // AndyMark's product page
        mass: 0.24 * POUND
    },
    ROBORIO: {
        name: "RoboRio 1.0/2.0",
        steps: turned([
            add(0, 0.823, centered(2.8795, 2.8186, 0.3)),
            // Its USB and Ethernet ports, its SD card's slot, and the ramps under their plugs' tabs
            add(0, 1.076, rectangle(-1.275, 1.856, -0.69, 2.733)),
            add(0, 1.367, rectangle(-0.63, 1.856, -0.33, 2.733)),
            add(0, 1.202, rectangle(-0.7, 1.856, 0.432, 2.733)),
            add(0, 1.126, rectangle(0.4, 1.856, 1.275, 2.733)),
            add(0, 0.896, rectangle(-1.138, 1.425, -0.816, 1.9), rectangle(0.816, 1.425, 1.138, 1.9)),
            cut(
                0.733,
                1.5,
                rectangle(-1.167, 2.177, -0.693, 2.628),
                rectangle(-0.204, 2.058, 0.32, 2.278),
                rectangle(-0.204, 2.394, 0.32, 2.613),
                rectangle(0.53, 1.948, 1.18, 2.629)
            ),
            // DIO, PWM, MXP, relays, analog inputs, RS-232, I2C and SPI
            colored(
                DARK_BLACK,
                add(
                    0.7,
                    0.823 + PROUD,
                    rectangle(-2.713, -2.222, -2.372, 0.818),
                    rectangle(-2.713, 0.928, -2.372, 1.268),
                    rectangle(-2.713, 1.38, -2.272, 1.72),
                    rectangle(2.372, -2.178, 2.713, 0.862),
                    rectangle(-1.013, -1.34, 1.033, -0.944),
                    rectangle(-2.171, -2.66, -1.83, -2.32),
                    rectangle(-1.268, -2.66, -0.027, -2.314),
                    rectangle(0.032, -2.66, 1.274, -2.314),
                    rectangle(1.53, 1.855, 1.918, 2.679)
                )
            ),
            // Its CAN and power connectors, and its buttons
            colored(DARK_BLACK, add(0.7, 0.922, rectangle(-2.695, 1.89, -2.36, 2.193))),
            colored(DARK_BLACK, add(0.7, 1.095, rectangle(-1.802, 1.988, -1.574, 2.669))),
            colored(DARK_BLACK, add(0.7, 1.174, rectangle(-1.877, 2.19, -1.442, 2.466))),
            colored(GENERAL_WHITE, add(0.8, 0.997, rectangle(-2.559, 1.92, -2.438, 2.026), rectangle(-2.559, 2.058, -2.438, 2.164))),
            colored(GENERAL_WHITE, add(0.7, 0.823 + PROUD, circle(1.763, -2.5, 0.19), circle(2.163, -2.5, 0.19)))
        ]),
        bottom: [0, 0, -1.367],
        // Their depth is from NI's user manual
        holes: { diameter: 0.089, screw: "#4", at: corners(2.5, 2), tappedDepth: 0.157 },
        color: DARK_GREY,
        material: "ABS",
        vendor: "ANDYMARK",
        url: "https://andymark.com/products/ni-roborio-2-0",
        // NI's specifications of the roboRIO 2.0. The 1.0's is 5 g less.
        mass: 0.335
    },
    SYSTEM_CORE: {
        name: "SystemCore",
        // buildSystemCore's
        steps: turned(
            millimeters([
                add(0, 22.68, centered(67.75, 35.75, 3)),
                add(22, 23.18, centered(67.2, 35.2, 3)),
                // Round its USB and Ethernet ports, then its others
                add(22, 28.13, rectangle(3.5, -32.21, 46.92, -14.91, 1.5), rectangle(41.32, -4.9, 66.18, 17.5, 1.5)),
                add(
                    22,
                    24.18,
                    ...CAN_PORTS.map((x) => rectangle(x - 1.25, 23.61, x + 7.84, 33.48)),
                    rectangle(-64.24, -26.61, -55.25, -16.84),
                    rectangle(-43.8, 18.59, -32.55, 33.85),
                    rectangle(-29.24, 22.84, -13.24, 33.84, 2.5)
                ),
                add(22, 24.68, rectangle(-51.17, -33.74, -6.33, -21.26), rectangle(47.78, -26.43, 63.94, -11.41)),
                colored(MEDIUM_GREY, add(20, 28.62, rectangle(43.43, -2.8, 64.08, 15.39))),
                cut(
                    14,
                    30,
                    ...CAN_PORTS.map((x) => rectangle(x, 24.85, x + 6.6, 32.24)),
                    ...[-49.97, -42.8, -35.63, -28.46, -21.29, -14.12].map((x) => rectangle(x, -32.54, x + 6.6, -22.46)),
                    ...USB_PORTS.map((x) => rectangle(x, -30.72, x + 6.94, -16.4)),
                    rectangle(48.98, -25.25, 55.58, -12.63),
                    rectangle(56.15, -25.25, 62.75, -12.63),
                    rectangle(-63.05, -25.41, -56.45, -18.03),
                    rectangle(-41.6, 20.4, -34.75, 31.65),
                    polygon([53.96, 0.38], [60.6, 0.38], [60.6, 3.1], [63.36, 3.1], [63.36, 9.5], [60.6, 9.5], [60.6, 12.22], [53.96, 12.22])
                ),
                // Its display and lights
                colored(DARK_BLACK, add(22, 23.18 + PROUD * 25.4, rectangle(-23.03, -0.11, 0.05, 12.19))),
                colored(GENERAL_WHITE, add(22, 23.18 + PROUD * 25.4, ...[-0.11, 4.49, 9.09].map((y) => rectangle(-29.91, y, -24.53, y + 3.1))))
            ]),
            3
        ),
        bottom: [0, 0, -28.62 / 25.4],
        holes: { wall: 0.9126, diameter: 0.1772, at: corners(1.2598, 2.5197) },
        color: LIGHTER_BLACK,
        material: "ABS",
        vendor: "ANDYMARK",
        url: "https://andymark.com/products/limelight-systemcore",
        // Limelight's alpha specification
        mass: 0.215
    },
    RADIO_2_0: {
        name: "Robot Radio (VH-109 V2) 2.0",
        ...RADIO,
        vendor: "ANDYMARK",
        url: "https://andymark.com/products/vivid-hosting-vh-109-frc-radio-v2",
        // TODO: weigh one: AndyMark's shipping weight
        mass: 0.194
    },
    RADIO_1_0: {
        name: "Robot Radio (VH-109) 1.0",
        ...RADIO,
        vendor: "WCP",
        url: "https://wcproducts.com/products/frc-radio",
        // Vivid-Hosting's drawing
        mass: 0.4 * POUND
    },
    PIGEON_2_0: {
        name: "Pigeon 2.0",
        // buildPigeon's
        steps: turned(
            millimeters([
                add(0, 12.954 - PROUD * 25.4, centered(22.479, 22.479, 7.5)),
                // Where its wires leave
                addAlong("Y", 20, 24.6, rectangle(2.5, -9.1, 6.5, -1.3), rectangle(2.5, 1.9, 6.5, 8.2)),
                // Its label
                colored(
                    DARK_BLACK,
                    add(
                        12,
                        12.954,
                        polygon(
                            [-19.3, -19.3],
                            [10.7, -19.3],
                            [10.7, -10.7],
                            [19.3, -10.7],
                            [19.3, 19.3],
                            [-10.7, 19.3],
                            [-10.7, 10.7],
                            [-19.3, 10.7]
                        )
                    )
                ),
                // Its screws' heads
                cut(9.398, 14, circle(-14.478, 14.478, 4.826), circle(14.478, -14.478, 4.826))
            ]),
            3
        ),
        bottom: [0, 0, -12.954 / 25.4],
        // CTRE's guide
        holes: {
            wall: 0.37,
            diameter: 0.1285,
            screw: "#4",
            at: [
                [-0.57, -0.57],
                [0.57, 0.57]
            ]
        },
        color: LIGHTER_BLACK,
        material: "POLYCARBONATE",
        vendor: "WCP",
        url: "https://wcproducts.com/products/wcp-1521",
        // CTRE's guide, with its wires
        mass: 0.03039
    },
    CANANDGYRO: {
        name: "CANandGyro",
        steps: [
            add(0, 0.7049, centered(0.6969, 0.7284, 0.157)),
            // Over its mounting holes, then its USB port
            cut(0.5, 1, rectangle(0.3335, 0.3385, 1, 1, 0.157), rectangle(-1, -1, -0.332, -0.3275, 0.157)),
            cut(0.2244, 0.3932, rectangle(0.64, -0.046, 1, 0.306)),
            // Its CAN and power connector
            colored(LIGHT_GREY, add(0.3956, 0.5218, ...GYRO_WIRES.map((y) => rectangle(-0.7504, y, -0.6, y + 0.1104)))),
            // What each wire is, on its label
            ...[RED, DARK_BLACK, CAN_HIGH, CAN_LOW].map((color, i) =>
                colored(color, add(0.6, 0.7049 + PROUD, rectangle(-0.653, GYRO_WIRES[i]! - 0.006, -0.304, GYRO_WIRES[i]! + 0.1164)))
            )
        ],
        bottom: [0, 0, -0.7049],
        holes: {
            wall: 0.5,
            diameter: 0.1695,
            at: [
                [-0.499, -0.494],
                [0.501, 0.506]
            ]
        },
        color: GENERAL_WHITE,
        material: "ABS",
        vendor: "REDUX",
        url: "https://shop.reduxrobotics.com/products/boron-canandgyro",
        // Redux's documentation
        mass: 0.017
    },
    CANIVORE: {
        name: "CANivore",
        steps: [
            add(0, 0.7602 - PROUD, centered(1.0851, 0.7751, 0.275)),
            // Its USB port, then its screws' heads
            cut(0.267, 0.435, rectangle(-1.2, -0.176, -1.02, 0.176)),
            cut(0.41, 1, circle(-0.8, 0.45, 0.19), circle(0.8, -0.45, 0.19)),
            // Its CAN connector
            colored(DARK_BLACK, add(0.3045, 0.6394, rectangle(0.9, -0.2911, 1.0912, 0.2879))),
            colored(GENERAL_WHITE, add(0.4384, 0.5646, ...[-0.2635, -0.1257, 0.0121, 0.1499].map((y) => rectangle(1, y, 1.1704, y + 0.1104)))),
            // Its label
            colored(
                DARK_BLACK,
                add(
                    0.7,
                    0.7602,
                    polygon([-0.95, -0.64], [0.65, -0.64], [0.65, -0.3], [0.95, -0.3], [0.95, 0.64], [-0.65, 0.64], [-0.65, 0.3], [-0.95, 0.3])
                )
            )
        ],
        bottom: [0, 0, -0.7602],
        holes: {
            wall: 0.41,
            diameter: 0.1285,
            at: [
                [-0.8, 0.45],
                [0.8, -0.45]
            ]
        },
        color: MEDIUM_GREY,
        material: "ABS",
        vendor: "WCP",
        url: "https://wcproducts.com/products/wcp-1522",
        // CTRE's guide, without its cables
        mass: 0.03289
    },
    SPARK_MAX: {
        name: "SparkMax",
        // buildSparkMax's
        steps: millimeters([
            colored(LIGHTER_BLACK, add(0, 10.5, polygon(...SPARK_MAX_OUTLINE))),
            add(10, 24.95, polygon(...SPARK_MAX_OUTLINE.map(([x, y]): Point => [x * 0.99, y * 0.98]))),
            // Its zip ties' notches
            ...[-25, 19].map((x) =>
                cutAlong("X", x, x + 6, polygon([-11.37, 24.95], [-17.5, 21.41], [-17.5, 26], [-11.37, 26]), polygon([11.37, 24.95], [11.37, 26], [17.5, 26], [17.5, 21.41]))
            ),
            // Its data port, then its USB and encoder ports, and over its motor wires
            cut(16, 26, rectangle(12.1, -6.5, 17.6, 6.5)),
            cut(14.25, 26, rectangle(-36, -11.6, -30.07, 12.1)),
            cut(18.2, 26, rectangle(29.1, -7, 36, 7)),
            // Its label
            colored(DARK_BLACK, add(24, 25, rectangle(-13, -10.5, 8, 10.5)))
        ]),
        bottom: [0, 0, -25 / 25.4],
        color: GENERAL_WHITE,
        material: "ABS",
        vendor: "REV",
        url: "https://www.revrobotics.com/rev-11-2158/",
        // REV's product page
        mass: 0.1133
    },
    TALON_FXS: {
        name: "Talon FXS",
        steps: [
            // Its mounting plate, its ends' arcs in short lines
            add(
                0,
                0.126,
                polygon(
                    ...[
                        [1, 1],
                        [-1, 1],
                        [-1, -1],
                        [1, -1]
                    ].flatMap(([sx, sy]) => {
                        const end = [
                            [2.25, 0.008],
                            [2.212, 0.199],
                            [2.104, 0.362],
                            [1.897, 0.569],
                            [1.734, 0.677],
                            [1.543, 0.715]
                        ].map(([x, y]): Point => [sx! * x!, sy! * y!]);
                        return sx! * sy! > 0 ? end : end.reverse();
                    })
                )
            ),
            add(0, 0.705, rectangle(-1.5309, -0.715, 1.5275, 0.715, 0.265)),
            // Its cover, then the openings over its power terminals and for its label
            colored(LIGHT_GREY, add(0.7, 0.985, rectangle(-1.529, -0.714, 1.5265, 0.714, 0.265))),
            cut(0.86, 1, rectangle(-2, -0.39, -1.122, 0.39)),
            cut(0.95, 1, chamfered(-0.742, -0.635, 1.447, 0.635, 0.12)),
            // Its label, its data port's cover, then its power and motor terminals
            colored(DARK_BLACK, add(0.9, 0.976, chamfered(-0.742, -0.635, 1.447, 0.635, 0.12))),
            colored(LIGHT_GREY, add(0.9, 1.025, rectangle(0.586, -0.304, 0.836, -0.044), rectangle(1.046, 0.044, 1.296, 0.304))),
            colored(LIGHT_GREY, add(0.9, 1.045, rectangle(0.786, -0.304, 1.096, 0.304))),
            colored(MEDIUM_GREY, add(0.8, 0.928, circle(-1.26, 0.15, 0.213), circle(-1.26, -0.15, 0.213))),
            colored(
                MEDIUM_GREY,
                add(0.8, 1.0687, circle(0.14, 0.4, 0.262), circle(0.14, 0, 0.262), circle(0.14, -0.4, 0.262), circle(-0.96, 0.4, 0.262), circle(-0.96, -0.4, 0.262))
            )
        ],
        bottom: [0, 0, -1.0687],
        // CTRE's guide
        holes: {
            wall: 0.126,
            diameter: 0.21,
            screw: "#10",
            at: [
                [-2, 0],
                [2, 0]
            ]
        },
        color: LIGHTER_BLACK,
        material: "ALUMINUM",
        vendor: "WCP",
        url: "https://wcproducts.com/products/wcp-1692",
        // CTRE's guide, with its mounting plate
        mass: 0.3 * POUND
    },
    NOVA: {
        name: "Nova",
        steps: moved(-0.029, [
            add(0, 0.761, circle(0.004, 0, 2.2)),
            // Its flat sides, then round its connectors and its button
            cut(-PAST, 1, rectangle(-1.2, 1.0735, 1.2, 1.3), rectangle(-1.2, -1.3, 1.2, -1.0735), rectangle(1.086, -0.5, 1.3, 0.5), rectangle(-1.3, -0.5, -1.095, 0.5)),
            cut(0.535, 1, rectangle(0.6963, -0.3136, 1.3, 0.3126), rectangle(-1.3, -0.2349, -0.7435, 0.2338)),
            cut(0.6, 1, rectangle(-0.556, 0.411, -0.348, 0.619)),
            // Its hall sensor connector, its CAN connector and its button
            colored(YELLOWED_PLASTIC, add(0.5, 0.7458, rectangle(0.6963, -0.3126, 0.9957, 0.3116), rectangle(-1.0429, -0.2339, -0.7435, 0.2328))),
            colored(YELLOWED_PLASTIC, add(0.5, 0.8578, rectangle(-0.523, 0.458, -0.381, 0.572)))
        ]),
        bottom: [0, 0, -0.8578],
        holes: {
            wall: 0.761,
            diameter: 0.1065,
            at: [
                [0, -0.9449],
                [0, 0.9449]
            ]
        },
        color: LIGHTER_BLACK,
        material: "ABS",
        vendor: "THRIFTYBOT",
        url: "https://www.thethriftybot.com/products/thrifty-nova",
        // The Thrifty Bot's product page
        mass: 0.21 * POUND
    }
};

const IDS = Object.keys(DEVICES);

export const BlockElectronicDevice = new Enum(
    "BlockElectronicDevice",
    IDS,
    Object.fromEntries(IDS.map((id) => [id, DEVICES[id]!.name]))
);

export const STUDIOS = {
    blockElectronic: new ConfiguredStudio({
        name: "blockElectronic",
        feature: "blockElectronic",
        inputs: [listInput({ id: "device", name: "Electrical Component", enumeration: BlockElectronicDevice, default: IDS[0]! })],
        tab: "Block Electrical Component",
        mateConnector: "mateConnector"
    })
};

export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

/** What a device's part is. It has no part number: the real device's would find two parts. */
const listing = ({ name, vendor, url }: Device) => ({ name: `${name} (Block)`, vendor: VENDORS[vendor].company as string, url });

const vector = (values: number[]) => `vector(${values.map((value) => number(Number(value.toFixed(5)))).join(", ")}) * inch`;

function shapeFields(shape: Shape): string {
    if ("circle" in shape) return fsFields({ center: vector(shape.circle), diameter: inch(shape.diameter) });
    if ("polygon" in shape) return fsFields({ points: `[${shape.polygon.map(vector).join(", ")}]` });
    const [left, bottom, right, top] = shape.rectangle;
    return fsFields({ low: vector([left, bottom]), high: vector([right, top]), radius: inch(shape.radius ?? 0) });
}

const stepFields = ({ along, from, to, shapes, cut, color, repeats }: Step): string =>
    fsFields({
        ...(along && { along: string(along) }),
        from: inch(from),
        to: inch(to),
        cut: String(cut),
        ...(color && { color: color.value }),
        ...(repeats && { repeats: `[${repeats.map(inch).join(", ")}]` }),
        shapes: `[${shapes.map(shapeFields).join(", ")}]`
    });

function deviceFields(device: Device): string {
    const { steps, bottom, standing, holes, color, material, mass } = device;
    const properties = {
        ...Object.fromEntries(Object.entries(listing(device)).map(([key, value]) => [key, string(value)])),
        material: string(material),
        mass: `${number(Number(mass.toPrecision(6)))} * kilogram`
    };
    return fsFields({
        steps: `[${steps.map(stepFields).join(", ")}]`,
        bottom: vector(bottom),
        ...(standing && { standing: "true" }),
        color: color.value,
        ...(holes && {
            holes: fsFields({
                diameter: inch(holes.diameter),
                at: `[${holes.at.map(vector).join(", ")}]`,
                ...(holes.screw && { screw: string(holes.screw) }),
                ...(holes.tappedDepth && { tappedDepth: inch(holes.tappedDepth) }),
                ...(holes.wall && { wall: inch(holes.wall) })
            })
        }),
        properties: fsFields(properties)
    });
}

const channels = (hex: string) => [0, 2, 4].map((at) => number(Number((parseInt(hex.slice(at, at + 2), 16) / 255).toFixed(4)))).join(", ");

export const CONTENTS = [
    BlockElectronicDevice,
    new Code(`// FRCDesignLib's color standards\n${COLORS.map(({ value, hex }) => `const ${value} = color(${channels(hex)}); // #${hex}`).join("\n")}`),
    new Code(
        "/** Each device's steps, in the order they're joined on or cut out, its color, its mounting holes and its properties. */\n" +
            `export const BLOCK_ELECTRONICS = ${fsMap(IDS.map((id) => [BlockElectronicDevice.get(id), deviceFields(DEVICES[id]!)] as const))};`
    )
];

/** The part set's manifest: its studio, where it was last released, and a record for each device. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/blockElectronics/blockElectronicTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: LOCATIONS[name] ?? null,
                    records: IDS.map((id) => ({ values: { device: id }, ...listing(DEVICES[id]!) }))
                }
            ])
        )
    };
}

export const EXPORTS = { "blockElectronics.gen.json": jsonDumps(manifest(), 2) + "\n" };
