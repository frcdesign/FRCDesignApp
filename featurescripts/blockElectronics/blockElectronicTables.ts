/**
 * FRCDesign's block electronics, generated for FRCDesignApp: each device as a few plain shapes with its mounting
 * holes, for block CAD. The `electronics` set has some of them in more detail, with other origins.
 *
 * Outside sizes and holes are measured from FRCDesignLib's Block Electrical Component. What each shape is from is in
 * blockElectronics.md.
 */

import { ConfiguredStudio, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, fsMap, listInput } from "../../fs/src/cli/part-sets.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { VENDORS, type VendorId } from "../../fs/src/cli/vendors.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { listedPartNumber } from "../core/lib/pages.ts";

/** A device's mounting holes, along Z, in inches. */
export interface MountingHoles {
    diameter: number;
    /** Their centers, from the origin. */
    at: [number, number][];
    /** The screw its maker says they take. */
    screw?: string;
    /** How deep they go into its bottom, tapped. Without it, they go through. */
    tappedDepth?: number;
    /** How high the material round them stands, where that's less than the device. */
    wall?: number;
}

/** A rectangle from one corner to the other, a circle or a polygon, in inches from the device's middle. */
type Shape = { rectangle: [number, number, number, number]; radius?: number } | { circle: [number, number]; diameter: number } | { polygon: Point[] };
type Point = [number, number];

/** Shapes extruded between two heights above the device's bottom, in inches: joined on, or cut out once all are. */
interface Step {
    from: number;
    to: number;
    shapes: Shape[];
    cut: boolean;
}

export interface Device {
    /** Its option's, and its part's: FRCDesignLib's own. */
    name: string;
    /** Along X, Y and Z, in inches. Its top is centered on the origin. */
    size: [number, number, number];
    /** None stands past its size. */
    steps: Step[];
    /** Whether it stands on end: its steps are drawn lying down, their x along its Z, and extruded along its Y. */
    standing?: boolean;
    holes?: MountingHoles;
    /** What its housing is made of, a key of blockElectronics.fs's HOUSINGS. */
    housing: "plastic" | "whitePlastic" | "polycarbonate" | "aluminum";
    vendor: VendorId;
    partNumber: string;
    url: string;
    /** In kilograms. */
    mass: number;
}

const POUND = 0.45359237;

/** Centers `x` and `y` either side of the middle, in all four corners. */
const corners = (x: number, y: number): [number, number][] => [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y]
];

const add = (from: number, to: number, ...shapes: Shape[]): Step => ({ from, to, shapes, cut: false });
const cut = (from: number, to: number, ...shapes: Shape[]): Step => ({ from, to, shapes, cut: true });
const rectangle = (left: number, bottom: number, right: number, top: number, radius?: number): Shape => ({
    rectangle: [left, bottom, right, top],
    radius
});
/** A rectangle `x` and `y` either side of the middle. */
const centered = (x: number, y: number, radius?: number): Shape => rectangle(-x, -y, x, y, radius);
const circle = (x: number, y: number, diameter: number): Shape => ({ circle: [x, y], diameter });
const polygon = (...points: Point[]): Shape => ({ polygon: points });

/** A centered rectangle less a notch `dx` by `dy` at each corner, or cut straight across it. */
function cornered(x: number, y: number, dx: number, dy: number, notched: boolean): Shape {
    const corner = (sx: number, sy: number): Point[] => [
        [sx * x, sy * (y - dy)],
        ...(notched ? [[sx * (x - dx), sy * (y - dy)] as Point] : []),
        [sx * (x - dx), sy * y]
    ];
    return polygon(...corner(1, 1), ...corner(-1, 1).reverse(), ...corner(-1, -1), ...corner(1, -1).reverse());
}

/** A row of slots along X, each as wide and long as given, centered on `y`. */
const slots = (at: number[], y: number, width: number, length: number): Shape[] =>
    at.map((x) => rectangle(x - width / 2, y - length / 2, x + width / 2, y + length / 2));

/** How far a cut goes past the outside. */
const PAST = 0.1;

/** A Vivid-Hosting radio, lying with its label up and its power toward +X: its Ethernet ports and mounting notches. */
function radioSteps(length: number, width: number, height: number): Step[] {
    const [x, y] = [length / 2, width / 2];
    const notches = [-1.516, 1.516].flatMap((at) => [
        rectangle(at - 0.138, -y - PAST, at + 0.138, -y + 0.142),
        rectangle(at - 0.138, y - 0.142, at + 0.138, y + PAST)
    ]);
    return [
        add(0, height, centered(x, y, 0.154)),
        cut(height - 0.148, height + PAST, ...notches),
        cut(
            0.307,
            0.728,
            rectangle(-x - PAST, 0.051, -x + 0.47, 0.516),
            rectangle(-x - PAST, -0.528, -x + 0.47, -0.063),
            rectangle(x - 0.47, -0.193, x + PAST, 0.272),
            rectangle(x - 0.47, -0.764, x + PAST, -0.299),
            rectangle(x - 0.15, 0.4, x + PAST, 0.68)
        )
    ];
}

export const DEVICES: Record<string, Device> = {
    POWER_DISTRIBUTION_HUB: {
        name: "Power Distribution Hub (PDH)",
        size: [8.875, 4.375, 1.5625],
        steps: [
            add(0, 0.25, centered(4.4375, 2.1875)),
            add(0, 0.707, cornered(4.4375, 2.1875, 0.472, 0.357, true)),
            // Its outputs
            add(
                0,
                1.2,
                rectangle(-2.178, 1.27, 0.827, 2.1875),
                rectangle(0.906, 1.27, 3.931, 2.1875),
                rectangle(-2.178, -2.1875, 0.827, -1.27),
                rectangle(0.906, -2.1875, 3.931, -1.27)
            ),
            // Its CAN terminals
            add(0, 0.925, rectangle(-4.26, 0.57, -3.74, 1.18)),
            // Its battery terminals, what's round them, and their levers
            add(0, 1.063, rectangle(-4.4375, -1.6, -3.1, -0.5)),
            add(
                0,
                1.5625,
                polygon(
                    [-4.4375, -0.354],
                    [-4.4375, -0.52],
                    [-3.189, -0.52],
                    [-3.189, -1.587],
                    [-4.4375, -1.587],
                    [-4.4375, -1.831],
                    [-3.965, -1.831],
                    [-3.965, -2.154],
                    [-2.178, -2.154],
                    [-2.178, 0.524],
                    [-3.15, 0.524],
                    [-3.15, -0.354]
                ),
                rectangle(-4.4375, -0.95, -3.26, -0.59),
                rectangle(-4.4375, -1.517, -3.26, -1.157)
            ),
// Its breakers' slots
            cut(
                0.315,
                0.707 + PAST,
                ...slots([-1.752, -1.161, -0.571, 0.02, 0.61, 1.319, 1.909, 2.5, 3.091, 3.681], 0.593, 0.102, 0.63),
                ...slots([-1.913, -1.323, -0.732, -0.142, 0.449, 1.157, 1.748, 2.339, 2.929, 3.52], -0.593, 0.102, 0.63)
            )
        ],
        // REV's product page
        holes: { wall: 0.25, diameter: 0.19685, screw: "#10", at: corners(4.25, 2) },
        housing: "plastic",
        vendor: "REV",
        partNumber: "REV-11-1850",
        url: "https://www.revrobotics.com/rev-11-1850/",
        // REV's product page
        mass: 0.517
    },
    POWER_DISTRIBUTION_PANEL_2_0: {
        name: "Power Distribution Panel (PDP) 2.0",
        size: [9.25, 4.12, 1.44],
        steps: [
            add(0, 0.3, centered(4.625, 2.06)),
            add(0, 0.7, cornered(4.625, 2.06, 0.46, 0.5, true)),
            // Its outputs, their wire side lower
            add(0, 1.05, rectangle(-3.33, 1.6, 4.1, 2.06), rectangle(-3.33, -2.06, 4.1, -1.6)),
            add(0, 1.44, rectangle(-3.33, 0.96, 4.1, 1.65), rectangle(-3.33, -1.65, 4.1, -0.96)),
            // Its battery studs
            add(0, 0.82, circle(-3.76, 1, 0.4), circle(-4.02, -1.1, 0.4)),
// Its breakers' slots
            cut(0.4, 0.7 + PAST, ...slots([-2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1, 2.8, 3.5], 0.45, 0.2, 0.5), ...slots([-2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1, 2.8, 3.5], -0.45, 0.2, 0.5))
        ],
        holes: { wall: 0.3, diameter: 0.196, at: corners(4.375, 1.81) },
        housing: "plastic",
        vendor: "WCP",
        partNumber: "WCP-1690",
        url: "https://wcproducts.com/products/wcp-1690",
        // CTRE's product page, without its breakers
        mass: 1.2 * POUND
    },
    ANDYMARK_POWER_DISTRIBUTION: {
        name: "AndyMark Power Distribution (AMPD)",
        size: [9.271, 4.021, 1.57],
        steps: [
            add(0, 0.25, cornered(4.6355, 2.0105, 0.2, 0.2, false)),
            add(0, 0.7, cornered(4.6355, 2.0105, 0.2, 0.2, false)),
            // Its outputs, then its battery terminals and their levers
            add(0, 1.2, rectangle(-3.2, 1.15, 3.9, 1.95), rectangle(-3.2, -1.95, 3.9, -1.15)),
            add(0, 1.25, rectangle(-4.6355, -1.15, -3.5, -0.05)),
            add(0, 1.57, rectangle(-4.6355, -0.56, -3.65, -0.12), rectangle(-4.6355, -1.08, -3.65, -0.64)),
            // Round its mounting holes
            cut(
                0.25,
                0.7 + PAST,
                rectangle(-3.98, 1.5, -3.46, 2.0105 + PAST),
                rectangle(-3.98, -2.0105 - PAST, -3.46, -1.5),
                rectangle(4, 1.5, 4.6355 + PAST, 2.0105 + PAST),
                rectangle(4, -2.0105 - PAST, 4.6355 + PAST, -1.5)
            ),
// Its breakers' slots
            cut(0.4, 0.7 + PAST, ...slots([-2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1, 2.8, 3.5], 0.5, 0.25, 0.7), ...slots([-2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1, 2.8, 3.5], -0.5, 0.25, 0.7))
        ],
        // AndyMark's product page. They're off center.
        holes: { wall: 0.25,
            diameter: 0.196,
            screw: "#10",
            at: [
                [-3.7232, -1.75],
                [4.2768, -1.75],
                [4.2768, 1.75],
                [-3.7232, 1.75]
            ]
        },
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-5754",
        url: "https://andymark.com/products/ampd-andymark-power-distribution",
        // AndyMark's product page
        mass: 1.25 * POUND
    },
    MINI_POWER_MODULE: {
        name: "Mini Power Module (MPM)",
        size: [3.375, 1.875, 1.161],
        steps: [
            add(0, 0.25, cornered(1.6875, 0.9375, 0.133, 0.133, false)),
            // Its sides slope in toward its top
            add(0, 0.4, centered(1.311, 0.9)),
            add(0, 0.669, centered(1.311, 0.65), centered(1.6875, 0.555)),
            // Its outputs, then its battery terminals and their levers
            add(0, 0.732, rectangle(-0.52, -0.878, 1.193, -0.343)),
            add(0, 0.95, rectangle(-1.594, -0.325, -0.74, 0.325)),
            add(0, 1.161, rectangle(-1.6875, 0.035, -0.85, 0.3), rectangle(-1.6875, -0.3, -0.85, -0.035)),
// Its fuses' slots
            cut(0.276, 0.669 + PAST, ...slots([1.043, 0.491, -0.06], 0.159, 0.189, 0.48), ...slots([0.767, 0.216, -0.335], 0.353, 0.189, 0.48))
        ],
        // REV's product page
        holes: { wall: 0.25, diameter: 0.19685, screw: "#10", at: corners(1.5, 0.75) },
        housing: "plastic",
        vendor: "REV",
        partNumber: "REV-11-1956",
        url: "https://www.revrobotics.com/rev-11-1956/",
        // TODO: weigh one: electronicTables.ts's estimate, as REV's page says too little
        mass: 0.057
    },
    MAIN_BREAKER: {
        name: "Main Breaker",
        size: [1.9, 2.89, 1.74],
        steps: [
            add(0, 0.426, centered(0.95, 1.445, 0.17)),
            add(0, 1.161, centered(0.95, 0.77, 0.1)),
            // Between its studs and its mounting holes
            add(0, 0.84, centered(0.087, 1.378)),
            add(0, 0.69, circle(0.525, 1.115, 0.453), circle(-0.525, -1.115, 0.453)),
            add(0, 0.889, circle(0.525, 1.115, 0.236), circle(-0.525, -1.115, 0.236)),
            // Its reset lever, then its trip button
            add(0, 1.342, rectangle(-0.59, -0.413, 0.157, 0)),
            add(0, 1.534, centered(0.908, 0.281, 0.25)),
            add(0, 1.74, rectangle(0.268, -0.118, 0.685, 0.118, 0.1))
        ],
        holes: { wall: 0.426,
            diameter: 0.26,
            at: [
                [-0.525, 1.115],
                [0.525, -1.115]
            ]
        },
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-0282a",
        url: "https://andymark.com/products/surface-mount-120-amp-breaker-by-eaton-bussmann",
        // AndyMark's product page
        mass: 0.24 * POUND
    },
    ROBORIO: {
        name: "RoboRio 1.0/2.0",
        size: [5.637, 5.754, 1.3665],
        steps: [
            add(0, 0.823, centered(2.8185, 2.877, 0.25)),
            // Its power connector, and its USB and Ethernet ports with its SD card's slot
            add(0, 1.15, rectangle(2.03, 1.58, 2.7, 1.86)),
            add(0, 1.267, rectangle(1.86, -1.27, 2.76, 1.3)),
            add(0, 1.3665, rectangle(1.86, 0.3, 2.76, 0.65)),
            // Its buttons
            add(0, 0.89, circle(-2.48, -1.72, 0.25), circle(-2.48, -2.17, 0.25)),
            // DIO, PWM, MXP, relays, analog inputs and SPI
            cut(
                0.55,
                0.823 + PAST,
                rectangle(-2.2, 2.37, 0.85, 2.7),
                rectangle(-2.2, -2.7, 0.85, -2.37),
                rectangle(-1.33, -1.02, -0.93, 1.02),
                rectangle(-2.65, 0.06, -2.28, 1.27),
                rectangle(-2.65, -1.27, -2.28, -0.03),
                rectangle(1.86, -1.89, 2.68, -1.52)
            )
        ],
        // NI's user manual
        holes: { diameter: 0.089, screw: "#4", at: corners(2.5, 2), tappedDepth: 0.157 },
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-3000a",
        url: "https://andymark.com/products/ni-roborio-2-0",
        // NI's specifications of the roboRIO 2.0. The 1.0's is 5 g less.
        mass: 0.335
    },
    SYSTEM_CORE: {
        name: "SystemCore",
        size: [2.815, 5.33465, 1.1],
        steps: [
            add(0, 0.891, centered(1.4075, 2.6673, 0.118)),
            // The rims of its CAN, Smart I/O and I2C ports
            add(
                0,
                0.955,
                rectangle(-1.318, -0.372, -0.93, 2.143),
                rectangle(0.837, -2.015, 1.328, -0.249),
                rectangle(0.449, 1.91, 1.041, 2.517)
            ),
            // Its USB ports, then its Ethernet port
            add(0, 1.08, rectangle(0.587, 0.138, 1.268, 1.847)),
            add(0, 1.1, rectangle(-0.689, 1.627, 0.193, 2.606)),
            cut(
                0.6,
                1.1 + PAST,
                ...[0.203, 0.643, 1.083, 1.515].map((y) => rectangle(0.65, y, 1.2, y + 0.265)),
                rectangle(-0.481, 2.124, -0.015, 2.495),
                ...[-0.307, 0.216, 0.756, 1.295, 1.835].map((y) => rectangle(-1.253, y, -0.995, y + 0.244)),
                ...[-1.951, -1.669, -1.387, -1.104, -0.822, -0.54].map((y) => rectangle(0.9, y, 1.265, y + 0.2)),
                rectangle(0.513, 1.974, 0.977, 2.453),
                // Its power
                rectangle(-1.246, -1.638, -0.803, -1.368)
            ),
            // Its display
            cut(0.8285, 0.891 + PAST, rectangle(-0.57, -1.268, 0.095, 0.0925))
        ],
        holes: { wall: 0.891, diameter: 0.1772, at: corners(1.2598, 2.5197) },
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-6000",
        url: "https://andymark.com/products/limelight-systemcore",
        // Limelight's alpha specification
        mass: 0.215
    },
    RADIO_2_0: {
        name: "Robot Radio (VH-109 V2) 2.0",
        size: [2.126, 1.181, 4.525],
        steps: radioSteps(4.525, 2.126, 1.181),
        standing: true,
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-5583b",
        url: "https://andymark.com/products/vivid-hosting-vh-109-frc-radio-v2",
        // TODO: weigh one: AndyMark's shipping weight
        mass: 0.194
    },
    RADIO_1_0: {
        name: "Robot Radio (VH-109) 1.0",
        size: [2.05, 1.26, 4.69],
        steps: radioSteps(4.69, 2.05, 1.26),
        standing: true,
        housing: "plastic",
        vendor: "WCP",
        partNumber: "WCP-1538",
        url: "https://wcproducts.com/products/frc-radio",
        // Vivid-Hosting's drawing
        mass: 0.4 * POUND
    },
    PIGEON_2_0: {
        name: "Pigeon 2.0",
        size: [1.77, 1.77, 0.5],
        steps: [
            add(0, 0.5, centered(0.885, 0.885, 0.295)),
            // Its label, sunk to show
            cut(0.4375, 0.5 + PAST, polygon([-0.42, -0.76], [0.76, -0.76], [0.76, 0.42], [0.42, 0.42], [0.42, 0.76], [-0.76, 0.76], [-0.76, -0.42], [-0.42, -0.42])
            ),
            // Where its wires leave
            cut(0.1, 0.26, rectangle(-0.885 - PAST, -0.36, -0.76, -0.05), rectangle(-0.885 - PAST, 0.075, -0.76, 0.32))
        ],
        // CTRE's guide
        holes: { wall: 0.5,
            diameter: 0.1285,
            screw: "#4",
            at: [
                [-0.569, -0.569],
                [0.569, 0.569]
            ]
        },
        housing: "polycarbonate",
        vendor: "WCP",
        partNumber: "WCP-1521",
        url: "https://wcproducts.com/products/wcp-1521",
        // CTRE's guide, with its wires
        mass: 0.03039
    },
    CANANDGYRO: {
        name: "CANandGyro",
        size: [1.45669, 1.3937, 0.70472],
        steps: [
            add(0, 0.70472, centered(0.72834, 0.69685, 0.18)),
            // Round its mounting holes
            cut(
                0.47,
                0.70472 + PAST,
                rectangle(-0.72834 - PAST, -0.69685 - PAST, -0.36, -0.36, 0.12),
                rectangle(0.36, 0.36, 0.72834 + PAST, 0.69685 + PAST, 0.12)
            ),
            // Its CAN and power connector
            cut(0.12, 0.4, rectangle(0.6, -0.3, 0.72834 + PAST, 0.42))
        ],
        holes: { wall: 0.47,
            diameter: 0.1695,
            at: [
                [-0.5, -0.5],
                [0.5, 0.5]
            ]
        },
        housing: "plastic",
        vendor: "REDUX",
        partNumber: "boron-canandgyro",
        url: "https://shop.reduxrobotics.com/products/boron-canandgyro",
        // Redux's documentation
        mass: 0.017
    },
    CANIVORE: {
        name: "CANivore",
        size: [2.2548, 1.55, 0.75],
        steps: [
            add(0, 0.75, rectangle(-1.1274, -0.775, 1.0426, 0.775, 0.28)),
            // Its CAN connector
            add(0.3, 0.6, rectangle(0.9, -0.27, 1.1274, 0.27)),
            // Its label, sunk to show
            cut(0.6875, 0.75 + PAST, polygon([-1.01, -0.655], [0.61, -0.655], [0.61, -0.29], [0.92, -0.29], [0.92, 0.655], [-0.61, 0.655], [-0.61, 0.29], [-1.01, 0.29])
            )
        ],
        holes: { wall: 0.6875, diameter: 0.1285, at: corners(0.8, 0.45) },
        housing: "plastic",
        vendor: "WCP",
        partNumber: "WCP-1522",
        url: "https://wcproducts.com/products/wcp-1522",
        // CTRE's guide, without its cables
        mass: 0.03289
    },
    SPARK_MAX: {
        name: "SparkMax",
        size: [2.72638, 1.35827, 0.98228],
        steps: [
            add(
                0,
                0.98228,
                polygon(
                    [-1.2846, -0.67913],
                    [1.2846, -0.67913],
                    [1.36319, -0.6004],
                    [1.36319, -0.3937],
                    [1.2232, -0.2953],
                    [1.2232, 0.2953],
                    [1.36319, 0.3937],
                    [1.36319, 0.6004],
                    [1.2846, 0.67913],
                    [-1.2846, 0.67913],
                    [-1.36319, 0.6004],
                    [-1.36319, 0.3937],
                    [-1.2232, 0.2953],
                    [-1.2232, -0.2953],
                    [-1.36319, -0.3937],
                    [-1.36319, -0.6004]
                )
            ),
            // Its zip ties' notches
            cut(
                0.86,
                0.98228 + PAST,
                ...[-0.984, 0.748].flatMap((x) => [
                    rectangle(x, -0.67913 - PAST, x + 0.236, -0.45),
                    rectangle(x, 0.45, x + 0.236, 0.67913 + PAST)
                ])
            ),
            // Its data port, then its USB and encoder ports
            cut(0.63, 0.98228 + PAST, rectangle(0.476, -0.256, 0.693, 0.256), rectangle(1.146, -0.276, 1.36319 + PAST, 0.276)),
            cut(0.561, 0.98228 + PAST, rectangle(-1.36319 - PAST, -0.457, -1.184, 0.476))
        ],
        housing: "whitePlastic",
        vendor: "REV",
        partNumber: "REV-11-2158",
        url: "https://www.revrobotics.com/rev-11-2158/",
        // REV's product page
        mass: 0.1133
    },
    TALON_FXS: {
        name: "Talon FXS",
        // With its mounting plate
        size: [4.5, 1.43, 1.025],
        steps: [
            // Its mounting plate
            add(0, 0.113, cornered(2.25, 0.715, 0.6, 0.515, false)),
            add(0, 0.8, centered(1.5275, 0.715, 0.25)),
            // Its cover, then its power terminals
            add(0, 1.025, rectangle(-1.5275, -0.715, 0.61, 0.715, 0.25)),
            add(0, 0.88, circle(0.985, 0.4, 0.3), circle(0.985, -0.4, 0.3)),
// Its motor terminals
            cut(0.86, 1.025 + PAST, circle(-0.146, 0.4, 0.25), circle(-0.146, -0.4, 0.25), circle(0.229, 0, 0.25))
        ],
        // CTRE's guide
        holes: { wall: 0.113,
            diameter: 0.21,
            screw: "#10",
            at: [
                [-2, 0],
                [2, 0]
            ]
        },
        housing: "aluminum",
        vendor: "WCP",
        partNumber: "WCP-1692",
        url: "https://wcproducts.com/products/wcp-1692",
        // CTRE's guide, with its mounting plate
        mass: 0.3 * POUND
    },
    NOVA: {
        name: "Nova",
        size: [2.17924, 2.147, 0.7607],
        steps: [
            add(0, 0.7607, circle(0, 0, 2.147)),
            // Its hall sensor connector toward +X, and its CAN connector, each in a pocket
            add(0.35, 0.7607, centered(1.08962, 0.25)),
            cut(
                0.45,
                0.7607 + PAST,
                ...[1, -1].map((side) =>
                    polygon(
                        [side * 1.2, 0.33],
                        [side * 0.76, 0.33],
                        [side * 0.76, -0.33],
                        [side * 1.2, -0.33],
                        [side * 1.2, -0.25],
                        [side * 0.83, -0.25],
                        [side * 0.83, 0.25],
                        [side * 1.2, 0.25]
                    )
                ),
                // Its data port
                rectangle(0.31, -0.7, 0.51, -0.33)
            )
        ],
        holes: {
            diameter: 0.1065,
            at: [
                [0, -0.9449],
                [0, 0.9449]
            ]
        },
        housing: "plastic",
        vendor: "THRIFTYBOT",
        partNumber: "TTB-0100",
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

/** What a device's part is sold as. */
const listing = ({ name, vendor, partNumber, url }: Device) => ({
    name,
    vendor: VENDORS[vendor].company as string,
    partNumber: listedPartNumber(vendor, partNumber),
    url
});

const vector = (values: number[]) => `vector(${values.map((value) => number(Number(value.toFixed(5)))).join(", ")}) * inch`;

function shapeFields(shape: Shape): string {
    if ("circle" in shape) return fsFields({ center: vector(shape.circle), diameter: inch(shape.diameter) });
    if ("polygon" in shape) return fsFields({ points: `[${shape.polygon.map(vector).join(", ")}]` });
    const [left, bottom, right, top] = shape.rectangle;
    return fsFields({ low: vector([left, bottom]), high: vector([right, top]), radius: inch(shape.radius ?? 0) });
}

const stepFields = ({ from, to, shapes, cut }: Step): string =>
    fsFields({ from: inch(from), to: inch(to), cut: String(cut), shapes: `[${shapes.map(shapeFields).join(", ")}]` });

function deviceFields(device: Device): string {
    const { size, steps, standing, holes, housing, mass } = device;
    const properties = {
        ...Object.fromEntries(Object.entries(listing(device)).map(([key, value]) => [key, string(value)])),
        housing: string(housing),
        mass: `${number(Number(mass.toPrecision(6)))} * kilogram`
    };
    return fsFields({
        size: vector(size),
        steps: `[${steps.map(stepFields).join(", ")}]`,
        ...(standing && { standing: "true" }),
        ...(holes && {
            holes: fsFields({
                diameter: inch(holes.diameter),
                at: `[${holes.at.map(vector).join(", ")}]`,
                ...(holes.screw && { screw: string(holes.screw) }),
                ...(holes.tappedDepth && { tappedDepth: inch(holes.tappedDepth) }),
                wall: inch(holes.wall ?? size[2])
            })
        }),
        properties: fsFields(properties)
    });
}

export const CONTENTS = [
    BlockElectronicDevice,
    new Code(
        "/** Each device's size, its top centered on the origin, what it's built from, its mounting holes, and its properties. */\n" +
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
