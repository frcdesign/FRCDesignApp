/**
 * FRCDesign's library hardware the fasteners set doesn't make, generated for FRCDesignApp: shaft end screws, threaded
 * inserts, tube nuts and rod ends, and the cam followers camFollowerTables.ts offers beside the bearings. Run `npm run
 * fs -- gen` after editing it.
 *
 * Each vendor makes its own shape, so a part is its vendor's outline (`Outline`), measured from its STEP file (in
 * `vendor/`, but for those hardware.md says are too large), which hardware.fs revolves, cuts and threads. No studio but the cam followers' has a Generic vendor, as
 * no part here has a standard shape. The studios offer each input only where more than one is made with the choices
 * before it (`LookupTable`). FRCDesign stores configurations of these option ids in documents: never rename or remove
 * one.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Enum, inch, string } from "../../fs/src/cli/tables.ts";
import { dirname } from "../../fs/src/util/path.ts";
import { KeyMap, pyFormatG, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));

const productPage = productPages(definitionFiles(), dirname(FOLDER));

const VENDORS: Record<string, { name: string; vendor?: string }> = {
    GENERIC: { name: "Generic" },
    REV: { name: "REV", vendor: "REV Robotics" },
    WCP: { name: "WCP", vendor: "West Coast Products" },
    THRIFTYBOT: { name: "ThriftyBot", vendor: "The Thrifty Bot" },
    MCMASTER: { name: "McMaster-Carr", vendor: "McMaster-Carr" }
};

const enumOf = (name: string, names: Record<string, string>): Enum => new Enum(name, Object.keys(names), names);

export const HardwareVendor = enumOf("HardwareVendor", Object.fromEntries(Object.entries(VENDORS).map(([id, { name }]) => [id, name])));

interface Thread {
    name: string;
    threadsPerInch: number;
    major: number;
    /** std's ANSI_ExternalThreadTable's */
    minor: number;
    tapDrill: number;
}

export const THREADS: Record<string, Thread> = {
    NO_10_32: { name: "#10-32", threadsPerInch: 32, major: 0.19, minor: 0.1528, tapDrill: 0.159 },
    QUARTER_20: { name: "1/4-20", threadsPerInch: 20, major: 0.25, minor: 0.1894, tapDrill: 0.201 },
    QUARTER_28: { name: "1/4-28", threadsPerInch: 28, major: 0.25, minor: 0.2074, tapDrill: 0.213 },
    NO_4_40: { name: "#4-40", threadsPerInch: 40, major: 0.112, minor: 0.0814, tapDrill: 0.089 },
    NO_8_32: { name: "#8-32", threadsPerInch: 32, major: 0.164, minor: 0.1259, tapDrill: 0.136 }
};
export const HardwareThread = enumOf("HardwareThread", Object.fromEntries(Object.entries(THREADS).map(([id, { name }]) => [id, name])));
export const ThreadDirection = enumOf("ThreadDirection", { RIGHT: "Right-hand", LEFT: "Left-hand" });

// Outlines

/** A point in an outline: its diameter and height in inches, and, where an arc ends there, the arc's midpoint's. */
export type OutlinePoint = readonly [diameter: number, height: number, midDiameter?: number, midHeight?: number];
/** Half a part's section, closed, which its axis or bore is the inside of. */
export type Outline = readonly OutlinePoint[];

/** The end of an arc from `from` to `to`, about `center`, both ends and it as (radius, height). */
function arc([startRadius, startHeight]: [number, number], [endRadius, endHeight]: [number, number], [centerRadius, centerHeight]: [number, number]): OutlinePoint {
    const start = [startRadius - centerRadius, startHeight - centerHeight] as const;
    const end = [endRadius - centerRadius, endHeight - centerHeight] as const;
    const middle = [start[0] + end[0], start[1] + end[1]] as const;
    const scale = Math.hypot(...start) / Math.hypot(...middle);
    return [2 * endRadius, endHeight, 2 * (centerRadius + middle[0] * scale), centerHeight + middle[1] * scale];
}

const shifted = (outline: Outline, by: number): Outline =>
    outline.map(([diameter, height, midDiameter, midHeight]) =>
        midDiameter === undefined ? [diameter, height + by] : [diameter, height + by, midDiameter, midHeight! + by]
    );

// fasteners.fs's `TIP_CHAMFER`, which its threads start above
const TIP_CHAMFER = 0.07;

/** A threaded shank from `top` down to its tip on the axis. */
function shank(thread: string, top: number, tip: number): Outline {
    const { major } = THREADS[thread]!;
    const chamfer = TIP_CHAMFER * major;
    return [
        [major, top],
        [major, tip + chamfer],
        [major - 2 * chamfer, tip],
        [0, tip]
    ];
}

// The FeatureScript hardware.fs builds a part from, besides its properties
interface Shape {
    /** Revolved and joined into one */
    outlines: Outline[];
    /** An external thread: its tip below the origin, how far its shank runs up from it, and how far its threads do */
    externalThread?: { length: number; shank: number; threaded: number };
    /** A tapped bore: the height its threads start at, and how far they run up */
    internalThread?: { bottom: number; length: number };
    /** A hex socket down from `top` */
    socket?: { size: number; top: number; depth: number };
    /** A slot through its middle, which lets it expand */
    slot?: { width: number; bottom: number; top: number };
    /** The slots between the petals of the outlines after its first, each a round end `radius` from the axis */
    petals?: { count: number; slotWidth: number; radius: number };
    /** A rod end's eye, its faces `thickness` apart, and any wrench flats on the body under it */
    eye?: { center: number; thickness: number; bodyFlats?: number };
    /** Half the outline of an eye which stands on its body as a plate, as widths and heights */
    plate?: Outline;
    /** The ball in it, its bore across it */
    ball?: { diameter: number; width: number; bore: number };
    /** Its top's height, where a part sits on it apart from where it seats */
    top?: number;
    bottom?: number;
}

interface Finish {
    /** robotProperties.fs's constants, and the material's name in Onshape */
    material: string;
    appearance: string;
    onshapeName: string;
}

const BLACK_STEEL: Finish = { material: "STEEL", appearance: "BLACK", onshapeName: "Steel" };
const STEEL: Finish = { material: "STEEL", appearance: "STEEL_GRAY", onshapeName: "Steel" };
const ZINC_STEEL: Finish = { material: "STEEL", appearance: "ZINC_COATED_STEEL", onshapeName: "Steel" };
const BRASS: Finish = { material: "BRASS", appearance: "BRASS_YELLOW", onshapeName: "Brass" };
const ALUMINUM: Finish = { material: "ALUMINUM", appearance: "BLACK", onshapeName: "Aluminum - 6061" };

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** A part its studio makes: the options choosing it, its vendor's first, and what it is. */
export interface Part {
    key: Key;
    name: string;
    partNumber?: string;
    thread: string;
    shape: Shape;
    finish: Finish;
    /** Whether FRCDesignApp's list puts its group under Common */
    common?: boolean;
}

const lengthId = (length: number): string => `IN_${pyFormatG(length).replaceAll(".", "_")}`;
/** e.g. 1/2 in, 1-1/4 in, or 0.31 in */
function lengthName(length: number): string {
    const whole = Math.floor(length);
    const part = length - whole;
    if (part === 0) return `${whole} in`;
    const denominator = [2, 4, 8].find((each) => Number.isInteger(part * each));
    if (denominator === undefined) return `${length} in`;
    const fraction = `${part * denominator}/${denominator} in`;
    return whole ? `${whole}-${fraction}` : fraction;
}

// Shaft end screws

export const ShaftEndScrewType = enumOf("ShaftEndScrewType", {
    V2: "V2",
    V1: "V1",
    HEAVY_DUTY: "Heavy duty",
    STANDARD: "Standard"
});

interface EndScrewHead {
    /** Its outline above the origin, from its top on the axis out and down to its underside's edge */
    outline: Outline;
    socket: { size: number; top: number; depth: number };
}

/** A flange with a flat-topped dome on it, the dome an arc centered on the axis. */
function domedHead(diameter: number, rim: number, height: number, domeRadius: number, belowTop: number, depth: number): EndScrewHead {
    const center = height - belowTop;
    const top = Math.sqrt(domeRadius ** 2 - belowTop ** 2);
    const edge = Math.sqrt(domeRadius ** 2 - (rim - center) ** 2);
    return {
        outline: [
            [0, height],
            [2 * top, height],
            arc([top, height], [edge, rim], [0, center]),
            [diameter, rim],
            [diameter, 0]
        ],
        socket: { size: 1 / 8, top: height, depth }
    };
}

export const END_SCREW_HEADS: Record<string, EndScrewHead> = {
    // REV-21-2805.STEP: a 0.6693 in rim, its underside's edge rounded, under a cone to a flat top
    V2: {
        outline: [
            [0, 0.15],
            [0.25, 0.15],
            [0.6693, 0.0394],
            [0.6693, 0.0295],
            arc([0.6693 / 2, 0.0295], [0.6693 / 2 - 0.0295, 0], [0.6693 / 2 - 0.0295, 0.0295])
        ],
        socket: { size: 5 / 32, top: 0.15, depth: 0.09 }
    },
    // REV-21-2056.STEP
    V1: domedHead(0.625, 0.0252, 0.101, 0.2147, 0.1926, 0.0707),
    // WCP-2397.step to WCP-2404.step, whose sockets stop level with the top of the rim
    HEAVY_DUTY: {
        outline: [
            [0, 0.118],
            [0.251, 0.118],
            [0.625, 0.0394],
            [0.625, 0.01],
            arc([0.3125, 0.01], [0.3025, 0], [0.3025, 0.01])
        ],
        socket: { size: 1 / 8, top: 0.118, depth: 0.0786 }
    },
    // WCP-1740.step and WCP-0571.step
    STANDARD: domedHead(0.625, 0.0394, 0.118, 0.2025, 0.1789, 0.0787)
};

// How far up a screw's threads run from its tip, for those partly threaded: 1 in (REV-21-3739.STEP, WCP-2401.step)
const END_SCREW_THREADS = 1;

// By vendor and type: each one's length, part number, and whether it's threaded its whole length
const END_SCREWS: [string, string, [length: number, partNumber: string, partlyThreaded?: boolean][]][] = [
    [
        "REV",
        "V2",
        [
            [0.5, "REV-21-2805"],
            [1.25, "REV-21-3738"],
            [1.75, "REV-21-3739", true],
            [2.75, "REV-21-3740", true],
            [3.75, "REV-21-3741", true]
        ]
    ],
    ["REV", "V1", [[0.5, "REV-21-2056"]]],
    [
        "WCP",
        "HEAVY_DUTY",
        [
            [0.25, "WCP-2397"],
            [0.5, "WCP-2398"],
            [1, "WCP-2399"],
            [1.5, "WCP-2400"],
            [2, "WCP-2401", true],
            [3, "WCP-2402", true],
            [4, "WCP-2403", true],
            [5, "WCP-2404", true]
        ]
    ],
    [
        "WCP",
        "STANDARD",
        [
            [0.25, "WCP-1740"],
            [0.5, "WCP-0571"]
        ]
    ]
];
// Those inserted 500 times or more in a year from FRCDesign's library (`fs cots`, to 2026-12-23)
const COMMON_END_SCREWS = new Set(["REV-21-2805", "WCP-2397"]);

const END_SCREW_PARTS: Part[] = END_SCREWS.flatMap(([vendor, type, screws]) =>
    screws.map(([length, partNumber, partlyThreaded]): Part => {
        const head = END_SCREW_HEADS[type]!;
        return {
            key: [vendor, type, lengthId(length)],
            name: `#10-32 x ${lengthName(length)} Shaft End Screw (${ShaftEndScrewType.names![type]})`,
            partNumber,
            thread: "NO_10_32",
            shape: {
                outlines: [[...head.outline, ...shank("NO_10_32", 0, -length)]],
                socket: head.socket,
                externalThread: { length, shank: length, threaded: partlyThreaded ? END_SCREW_THREADS : length }
            },
            finish: BLACK_STEEL,
            common: COMMON_END_SCREWS.has(partNumber)
        };
    })
);
const END_SCREW_LENGTHS = [...new Set(END_SCREWS.flatMap(([, , screws]) => screws.map(([length]) => length)))].sort((a, b) => a - b);
export const ShaftEndScrewLength = enumOf(
    "ShaftEndScrewLength",
    Object.fromEntries(END_SCREW_LENGTHS.map((length) => [lengthId(length), lengthName(length)]))
);

// Threaded inserts

export const InsertType = enumOf("InsertType", {
    HEAT_SET: "Heat set",
    EXPAND_FRONT: "Screw to expand, front side",
    EXPAND_BACK: "Screw to expand, back side",
    RIVET_NUT: "Rivet nut"
});

/** McMaster-Carr's straight heat set inserts, from FRCDesignLib's CAD of them: a lead-in below two knurled bands. */
const mcmasterInserts = (thread: string, leadIn: number, knurl: number, sizes: [length: number, partNumber: string][]): Part[] =>
    sizes.map(([length, partNumber]) => {
        const { name, tapDrill } = THREADS[thread]!;
        const neck = leadIn - length / 9;
        const down = (ninths: number): number => (-ninths * length) / 9;
        return {
            key: ["MCMASTER", "HEAT_SET", thread, lengthId(length)],
            name: `${name} x ${lengthName(length)} Heat Set Insert`,
            partNumber,
            thread,
            shape: {
                outlines: [
                    [
                        [tapDrill, 0],
                        [knurl, 0],
                        [knurl, down(3)],
                        [neck, down(3)],
                        [neck, down(4)],
                        [knurl, down(4)],
                        [knurl, down(7)],
                        [neck, down(7)],
                        [neck, down(8)],
                        [leadIn, down(8)],
                        [leadIn, -length],
                        [tapDrill, -length]
                    ]
                ],
                internalThread: { bottom: -length, length },
                bottom: -length
            },
            finish: BRASS
        };
    });

// Knurls are plain cylinders, their diameter over the knurl
export const INSERT_PARTS: Part[] = [
    {
        // WCP-0297.step: two knurled bands and two barbs, flush with the part it's set in
        key: ["WCP", "HEAT_SET", "NO_10_32", "IN_0_375"],
        name: "#10-32 x 3/8 in Heat Set Insert",
        partNumber: "WCP-0297",
        thread: "NO_10_32",
        shape: {
            outlines: [
                [
                    [0.199, 0],
                    [0.297, 0],
                    [0.297, -0.01],
                    [0.277, -0.01],
                    [0.277, -0.097],
                    [0.251, -0.097],
                    [0.251, -0.14],
                    [0.277, -0.14],
                    [0.277, -0.214],
                    [0.251, -0.227],
                    [0.251, -0.273],
                    [0.277, -0.273],
                    [0.251, -0.286],
                    [0.251, -0.362],
                    [0.277, -0.362],
                    [0.251, -0.375],
                    [0.199, -0.375],
                    [0.159, -0.355],
                    [0.159, -0.02]
                ]
            ],
            internalThread: { bottom: -0.355, length: 0.335 },
            bottom: -0.375
        },
        finish: BRASS
    },
    {
        // WCP-0470.step
        key: ["WCP", "EXPAND_FRONT", "NO_10_32", "IN_0_375"],
        name: "#10-32 x 3/8 in Front Side Screw to Expand Insert",
        partNumber: "WCP-0470",
        thread: "NO_10_32",
        shape: {
            outlines: [
                [
                    [0.199, 0.04],
                    [0.3121, 0.04],
                    [0.3121, 0],
                    [0.25, 0],
                    [0.25, -0.0787],
                    [0.262, -0.0787],
                    [0.262, -0.315],
                    [0.222, -0.335],
                    [0.159, -0.335],
                    [0.159, 0.02]
                ]
            ],
            slot: { width: 0.0394, bottom: -0.335, top: -0.0787 },
            internalThread: { bottom: -0.335, length: 0.355 },
            top: 0.04,
            bottom: -0.335
        },
        finish: BRASS
    },
    {
        // WCP-0469.step, whose slot stops short of both ends
        key: ["WCP", "EXPAND_BACK", "NO_10_32", "IN_0_375"],
        name: "#10-32 x 3/8 in Back Side Screw to Expand Insert",
        partNumber: "WCP-0469",
        thread: "NO_10_32",
        shape: {
            outlines: [
                [
                    [0.159, 0.04],
                    [0.3121, 0.04],
                    [0.3121, 0],
                    [0.25, 0],
                    [0.25, -0.03],
                    [0.262, -0.03],
                    [0.262, -0.2503],
                    [0.25, -0.2563],
                    [0.25, -0.315],
                    [0.2269, -0.335],
                    [0.199, -0.335],
                    [0.159, -0.315]
                ]
            ],
            slot: { width: 0.0394, bottom: -0.285, top: -0.03 },
            internalThread: { bottom: -0.315, length: 0.355 },
            top: 0.04,
            bottom: -0.335
        },
        finish: BRASS
    },
    {
        // TTB-0074.step
        key: ["THRIFTYBOT", "EXPAND_FRONT", "NO_10_32", "IN_0_375"],
        name: "#10-32 x 3/8 in Front Side Screw to Expand Insert",
        partNumber: "TTB-0074",
        thread: "NO_10_32",
        shape: {
            outlines: [
                [
                    [0.1963, 0.04],
                    [0.307, 0.04],
                    [0.312, 0.0375],
                    [0.312, 0.0025],
                    [0.307, 0],
                    [0.25, 0],
                    [0.25, -0.0256],
                    [0.257, -0.0256],
                    [0.262, -0.0281],
                    [0.262, -0.324],
                    [0.254, -0.335],
                    [0.1963, -0.335],
                    [0.159, -0.3164],
                    [0.159, 0.0214]
                ]
            ],
            slot: { width: 0.0394, bottom: -0.335, top: -0.0537 },
            internalThread: { bottom: -0.3164, length: 0.3378 },
            top: 0.04,
            bottom: -0.335
        },
        finish: BRASS
    },
    {
        // WCP-0305.step, as sold, before it's set
        key: ["WCP", "RIVET_NUT", "NO_10_32", "IN_0_61"],
        name: "#10-32 Rivet Nut (0.020 to 0.165 in grip)",
        partNumber: "WCP-0305",
        thread: "NO_10_32",
        shape: {
            outlines: [
                [
                    [0.253, 0.03],
                    [0.3507, 0.03],
                    [0.415, 0.015],
                    [0.415, 0],
                    [0.2963, 0],
                    [0.2963, -0.54],
                    [0.2163, -0.58],
                    [0.159, -0.58],
                    [0.159, -0.247],
                    [0.253, -0.2]
                ]
            ],
            internalThread: { bottom: -0.58, length: 0.333 },
            top: 0.03,
            bottom: -0.58
        },
        finish: ZINC_STEEL
    },
    {
        // WCP-0306.step
        key: ["WCP", "RIVET_NUT", "QUARTER_20", "IN_0_61"],
        name: "1/4-20 Rivet Nut (0.020 to 0.165 in grip)",
        partNumber: "WCP-0306",
        thread: "QUARTER_20",
        shape: {
            outlines: [
                [
                    [0.35, 0.03],
                    [0.4357, 0.03],
                    [0.5, 0.015],
                    [0.5, 0],
                    [0.39, 0],
                    [0.39, -0.54],
                    [0.31, -0.58],
                    [0.201, -0.58],
                    [0.201, -0.2745],
                    [0.35, -0.2]
                ]
            ],
            internalThread: { bottom: -0.58, length: 0.3055 },
            top: 0.03,
            bottom: -0.58
        },
        finish: ZINC_STEEL
    },
    ...mcmasterInserts("NO_4_40", 0.154, 0.186, [[0.135, "94459A250"], [0.17, "94459A260"], [0.226, "94459A270"]]),
    ...mcmasterInserts("NO_8_32", 0.218, 0.249, [[0.185, "94459A310"], [0.25, "94459A320"], [0.321, "94459A330"]]),
    ...mcmasterInserts("NO_10_32", 0.249, 0.28, [[0.25, "94459A340"], [0.31, "94459A350"], [0.375, "94459A360"]]),
    ...mcmasterInserts("QUARTER_20", 0.312, 0.342, [[0.312, "94459A370"], [0.375, "94459A380"], [0.5, "94459A390"]])
];
const INSERT_LENGTHS = [...new Set(INSERT_PARTS.map(({ key }) => key[3]!))].map((id) => Number(id.slice(3).replace("_", "."))).sort((a, b) => a - b);
export const InsertLength = enumOf("InsertLength", Object.fromEntries(INSERT_LENGTHS.map((length) => [lengthId(length), lengthName(length)])));

// Tube nuts

interface TubeNut {
    hub: number;
    length: number;
    /** A chamfer at each end of its bore */
    boreChamfer: number;
    /** Its two discs: the first's flat top below the hub's middle, as the opening is up, and the next's below that */
    disc: { diameter: number; first: number; spacing: number; bendStart: number; bendRadius: number };
    slots: { width: number; radius: number };
}

const DISC_THICKNESS = 0.026;
// WCP-0428.step to WCP-0431.step, and WCP-1187.step to WCP-1190.step, which only their bores tell apart
const WCP_TUBE_NUT = { hub: 0.47, length: 0.3937, boreChamfer: 0.01 };
const WCP_DISCS = { first: -0.1772, spacing: 0.3283 };
export const TUBE_NUTS: Record<string, Record<string, TubeNut>> = {
    WCP: {
        IN_0_625: {
            ...WCP_TUBE_NUT,
            disc: { ...WCP_DISCS, diameter: 0.6496, bendStart: 0.235, bendRadius: 0.0656 },
            slots: { width: 0.0787, radius: 0.2854 }
        },
        IN_0_75: {
            ...WCP_TUBE_NUT,
            disc: { ...WCP_DISCS, diameter: 0.82, bendStart: 0.2756, bendRadius: 0.2388 },
            slots: { width: 0.0787, radius: 0.3509 }
        },
        IN_0_875: {
            ...WCP_TUBE_NUT,
            disc: { ...WCP_DISCS, diameter: 0.9, bendStart: 0.2756, bendRadius: 0.4251 },
            slots: { width: 0.0787, radius: 0.3713 }
        },
        IN_1_125: {
            ...WCP_TUBE_NUT,
            disc: { ...WCP_DISCS, diameter: 1.18, bendStart: 0.3543, bendRadius: 0.5094 },
            slots: { width: 0.084, radius: 0.4722 }
        }
    },
    // REV-21-2382.STEP, and REV-21-2383.STEP, its left-hand one
    REV: {
        IN_0_625: {
            hub: 0.4,
            length: 0.5827,
            boreChamfer: 0,
            disc: { first: -0.2622, spacing: 0.4984, diameter: 0.75, bendStart: 0.23, bendRadius: 0.1804 },
            slots: { width: 0.0833, radius: 0.3025 }
        }
    }
};

/**
 * A tube nut's shape, its petals bent up toward the tube's end, which its highest point is flush with: they slide in
 * past the wall, and dig into it when it's pulled out.
 */
function tubeNutShape(nut: TubeNut, thread: string): Shape {
    const bore = THREADS[thread]!.tapDrill;
    const { diameter, first, spacing, bendStart, bendRadius } = nut.disc;
    const outerRadius = bendRadius + DISC_THICKNESS;
    // The end of a petal is square to it
    const bend = Math.asin((diameter / 2 - bendStart) / outerRadius);

    // From the bottom of the disc's flat, its bend's center above; its petals are straight, as the slots cut them cleanly
    const disc = (bottom: number): Outline => {
        const on = (radius: number, angle: number): OutlinePoint => [
            2 * (bendStart + radius * Math.sin(angle)),
            bottom + outerRadius - radius * Math.cos(angle)
        ];
        return [
            [bore + 0.05, bottom],
            ...[0, bend].map((angle) => on(outerRadius, angle)),
            ...[bend, 0].map((angle) => on(bendRadius, angle)),
            [bore + 0.05, bottom + DISC_THICKNESS]
        ];
    };
    const half = nut.length / 2;
    const chamfer = nut.boreChamfer;
    const hub: Outline = [
        [bore + 2 * chamfer, half],
        [nut.hub, half],
        [nut.hub, -half],
        [bore + 2 * chamfer, -half],
        ...(chamfer
            ? ([
                  [bore, chamfer - half],
                  [bore, half - chamfer]
              ] as Outline)
            : [])
    ];
    const discs = [disc(first), disc(first + spacing)];
    const top = Math.max(half, ...discs.flatMap((each) => each.map(([, height]) => height)));
    return {
        outlines: [hub, ...discs].map((outline) => shifted(outline, -top)),
        petals: { count: 6, slotWidth: nut.slots.width, radius: nut.slots.radius },
        internalThread: { bottom: chamfer - half - top, length: nut.length - 2 * chamfer },
        bottom: Math.min(-half, first) - top
    };
}

const TUBE_DIAMETERS: Record<string, string> = { IN_0_625: "5/8 in", IN_0_75: "3/4 in", IN_0_875: "7/8 in", IN_1_125: "1-1/8 in" };
export const TubeDiameter = enumOf("TubeDiameter", TUBE_DIAMETERS);

const TUBE_NUT_NUMBERS: [string, string, string, string, string][] = [
    ["REV", "NO_10_32", "IN_0_625", "RIGHT", "REV-21-2382"],
    ["REV", "NO_10_32", "IN_0_625", "LEFT", "REV-21-2383"],
    ["WCP", "NO_10_32", "IN_0_625", "RIGHT", "WCP-1187"],
    ["WCP", "NO_10_32", "IN_0_75", "RIGHT", "WCP-1188"],
    ["WCP", "NO_10_32", "IN_0_875", "RIGHT", "WCP-1189"],
    ["WCP", "NO_10_32", "IN_1_125", "RIGHT", "WCP-1190"],
    ["WCP", "QUARTER_20", "IN_0_625", "RIGHT", "WCP-0428"],
    ["WCP", "QUARTER_20", "IN_0_75", "RIGHT", "WCP-0429"],
    ["WCP", "QUARTER_20", "IN_0_875", "RIGHT", "WCP-0430"],
    ["WCP", "QUARTER_20", "IN_1_125", "RIGHT", "WCP-0431"]
];

const TUBE_NUT_PARTS = TUBE_NUT_NUMBERS.map(
    ([vendor, thread, tube, direction, partNumber]): Part => ({
        key: [vendor, thread, tube, direction],
        name: `${THREADS[thread]!.name} Tube Nut (${TUBE_DIAMETERS[tube]} ID tube${direction === "LEFT" ? ", left-hand" : ""})`,
        partNumber,
        thread,
        shape: tubeNutShape(TUBE_NUTS[vendor]![tube]!, thread),
        // REV's left-hand one is black, to tell it apart (its store's description)
        finish: direction === "LEFT" ? BLACK_STEEL : ZINC_STEEL
    })
);

// Rod ends

interface RodEnd {
    eyeDiameter: number;
    thickness: number;
    /** The eye's center above the origin */
    center: number;
    /** Across where its neck starts to flare out to the eye */
    neckWidth: number;
    neck: number;
    ball: { diameter: number; width: number; bore: number };
}

/** A rod end's outline from its eye's top on the axis, down an arc touching both the eye and its neck's side, to its neck. */
function eyeOutline({ eyeDiameter, center, neckWidth, neck }: RodEnd): Outline {
    const radius = eyeDiameter / 2;
    const half = neckWidth / 2;
    const flare = (half ** 2 + (center - neck) ** 2 - radius ** 2) / (2 * (radius - half));
    const flareCenter: [number, number] = [half + flare, neck];
    const distance = radius + flare;
    const touch: [number, number] = [(flareCenter[0] * radius) / distance, center - ((center - neck) * radius) / distance];
    return [
        [0, center + radius],
        arc([0, center + radius], [radius, center], [0, center]),
        arc([radius, center], touch, [0, center]),
        arc(touch, [half, neck], flareCenter)
    ];
}

// REV-21-2596.STEP, and REV-21-2597.STEP, its left-hand one: a stud
const REV_ROD_END: RodEnd = {
    eyeDiameter: 0.625,
    thickness: 0.2344,
    center: 0.5,
    neckWidth: 0.19,
    neck: 0,
    ball: { diameter: 0.4374, width: 0.3125, bore: 0.1969 }
};
const REV_STUD = 0.75;

interface TappedRodEnd extends RodEnd {
    partNumber: string;
    body: number;
    bodyFlats: number;
    depth: number;
}

// WCP-0019.step and WCP-0020.step: tapped bodies. Their eyes stand on their bodies as plates, narrow enough to land on
// them, where the models' are turned with the body and cut flat
const WCP_ROD_ENDS: Record<string, TappedRodEnd> = {
    NO_10_32: {
        partNumber: "WCP-0019",
        eyeDiameter: 0.625,
        thickness: 0.25,
        center: 1.0625,
        neckWidth: 0.3,
        neck: 0.7091,
        ball: { diameter: 0.437, width: 0.3125, bore: 0.1875 },
        body: 0.406,
        bodyFlats: 0.312,
        depth: 0.5
    },
    QUARTER_28: {
        partNumber: "WCP-0020",
        eyeDiameter: 0.75,
        thickness: 0.2812,
        center: 1.3125,
        neckWidth: 0.36,
        neck: 0.8755,
        ball: { diameter: 0.5, width: 0.375, bore: 0.25 },
        body: 0.469,
        bodyFlats: 0.375,
        depth: 0.6875
    }
};
// How far a plate goes down into its body, to be one with it
const PLATE_ROOT = 0.1;

const ROD_END_PARTS: Part[] = [
    ...(["RIGHT", "LEFT"] as const).map(
        (direction): Part => ({
            key: ["REV", "NO_10_32", direction],
            name: `#10-32 Male Rod End (${ThreadDirection.names![direction]})`,
            partNumber: direction === "RIGHT" ? "REV-21-2596" : "REV-21-2597",
            thread: "NO_10_32",
            shape: {
                outlines: [[...eyeOutline(REV_ROD_END), ...shank("NO_10_32", 0, -REV_STUD).slice(1)]],
                eye: { center: REV_ROD_END.center, thickness: REV_ROD_END.thickness },
                ball: REV_ROD_END.ball,
                externalThread: { length: REV_STUD, shank: REV_STUD, threaded: REV_STUD }
            },
            finish: STEEL
        })
    ),
    ...Object.entries(WCP_ROD_ENDS).map(([thread, rodEnd]): Part => {
        const bore = THREADS[thread]!.tapDrill;
        const { center, thickness, neck, neckWidth, body, bodyFlats, depth, ball, partNumber } = rodEnd;
        return {
            key: ["WCP", thread, "RIGHT"],
            name: `${THREADS[thread]!.name} Female Rod End`,
            partNumber,
            thread,
            shape: {
                outlines: [
                    [
                        [0, neck],
                        [body, neck],
                        [body, 0],
                        [bore, 0],
                        [bore, depth],
                        [0, depth]
                    ]
                ],
                plate: [...eyeOutline(rodEnd), [neckWidth, neck - PLATE_ROOT], [0, neck - PLATE_ROOT]],
                eye: { center, thickness, bodyFlats },
                ball,
                internalThread: { bottom: 0, length: depth }
            },
            finish: ALUMINUM
        };
    })
];

// Cam followers

/** A cam follower's head above the origin, where its stud's shoulder seats: its roller over an end washer. */
function camFollowerHead(roller: number, bottom: number, top: number): Outline {
    const round = 0.03;
    const radius = roller / 2;
    return [
        [0, top],
        [roller - 2 * round, top],
        arc([radius - round, top], [radius, top - round], [radius - round, top - round]),
        [roller, bottom + round],
        arc([radius, bottom + round], [radius - round, bottom], [radius - round, bottom + round]),
        [0.5313, bottom],
        [0.5313, 0.0098],
        [0.5116, 0]
    ];
}

// WCP-2073.STEP: a 5/8 in roller, on a stud stepped down to its thread
const WCP_CAM_FOLLOWER: Shape = {
    outlines: [
        [
            ...camFollowerHead(0.625, 0.0312, 0.4687),
            [0.248, 0],
            [0.248, -0.3027],
            [0.2283, -0.3125],
            [0.142, -0.3125],
            [0.142, -0.3716],
            [0.144, -0.3716],
            [0.19, -0.3946],
            ...shank("NO_10_32", -0.3946, -0.6875).slice(1)
        ]
    ],
    socket: { size: 1 / 8, top: 0.4687, depth: 0.088 },
    externalThread: { length: 0.6875, shank: 0.2929, threaded: 0.2929 }
};
// SDS's, which it doesn't sell alone or publish: the standard 5/8 in stud cam follower, as McGill's CF 5/8 SB is listed
// (a 0.625 x 0.4375 in roller, a 0.25 x 0.75 in stud threaded 1/4-28 for 5/16 in, 1.22 in overall)
// TODO: measure SDS's own; its socket and edges are WCP's
const INCH_CAM_FOLLOWER: Shape = {
    outlines: [[...camFollowerHead(0.625, 0.0325, 0.47), ...shank("QUARTER_28", 0, -0.75)]],
    socket: { size: 1 / 8, top: 0.47, depth: 0.088 },
    externalThread: { length: 0.75, shank: 0.75, threaded: 0.3125 }
};

export const CAM_FOLLOWER_PARTS: Part[] = [
    ...["GENERIC", "WCP"].map(
        (vendor): Part => ({
            key: [vendor, "NO_10_32"],
            name: "5/8 in OD Cam Follower (#10-32 x 11/16 in)",
            ...(vendor === "WCP" ? { partNumber: "WCP-2073" } : {}),
            thread: "NO_10_32",
            shape: WCP_CAM_FOLLOWER,
            finish: BLACK_STEEL
        })
    ),
    {
        key: ["GENERIC", "QUARTER_28"],
        name: "5/8 in OD Cam Follower (1/4-28 x 3/4 in)",
        thread: "QUARTER_28",
        shape: INCH_CAM_FOLLOWER,
        finish: BLACK_STEEL
    }
];

// Studios

/** One configuration of a studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        /** The inputs its configuration hides, each the one option it's made in, for FRCDesignApp's list to show. */
        readonly locked: Record<string, string>,
        readonly part: Part,
        /** Whether its studio has a connector on its parts' tops, which this one's seat stands for */
        readonly seatsAtTop: boolean
    ) {}

    get vendor(): string | undefined {
        return VENDORS[this.part.key[0]!]!.vendor;
    }

    get url(): string | undefined {
        const { key, partNumber } = this.part;
        return key[0] === "MCMASTER" ? `https://www.mcmaster.com/${partNumber}/` : productPage(key[0]!, partNumber);
    }

    manifest(): Record<string, unknown> {
        const { name, partNumber, finish, common } = this.part;
        return {
            values: this.values,
            ...(Object.keys(this.locked).length ? { locked: this.locked } : {}),
            ...(common ? { common: true } : {}),
            name,
            ...(this.vendor ? { vendor: this.vendor } : {}),
            ...(partNumber ? { partNumber } : {}),
            ...(this.url ? { url: this.url } : {}),
            material: finish.onshapeName,
            ...(this.seatsAtTop ? { topMateConnector: SEAT_MATE_CONNECTOR } : {})
        };
    }
}
export { Record_ as Record };

export const SEAT_MATE_CONNECTOR = "mateConnector";

interface KindFields {
    /** Its studio's key, its feature, and its FeatureScript table's name, with what that says of each part */
    name: string;
    feature: string;
    table: string;
    describes: string;
    tab: string;
    /** Each input's id, name, and options, Vendor first, and the parameter it configures where that isn't its id */
    inputs: [id: string, name: string, options: Enum, parameter?: string][];
    defaults: Key;
    parts: Part[];
    connectors?: { topMateConnector?: string; bottomMateConnector?: string };
}

/** A studio, everything it makes, and the FeatureScript table its feature reads. */
export class Kind {
    readonly studio: ConfiguredStudio;
    readonly records: KeyMap<Key, Record_>;

    constructor(readonly fields: KindFields) {
        const { inputs, parts, defaults, connectors } = fields;
        const orderOf = (key: Key): number[] => inputs.map(([, , options], index) => options.values.indexOf(key[index]!));
        const sorted = [...parts].sort((a, b) => {
            const [first, second] = [orderOf(a.key), orderOf(b.key)];
            const at = first.findIndex((value, index) => value !== second[index]);
            return at < 0 ? 0 : first[at]! - second[at]!;
        });
        const made = new LookupTable(
            inputs.map(([id]) => id),
            sorted.map((part) => part.key)
        );
        this.studio = new ConfiguredStudio({
            name: fields.name,
            feature: fields.feature,
            tab: fields.tab,
            inputs: inputs.map(([id, name, options, parameter = id], index) =>
                made.input(
                    new Input({
                        id,
                        name,
                        parameter,
                        options: options.values.map((value) => new Option({ id: value, name: options.names![value]!, value })),
                        enumName: options.name,
                        default: defaults[index]!
                    })
                )
            ),
            mateConnector: SEAT_MATE_CONNECTOR,
            ...connectors,
            made
        });
        this.records = new KeyMap(
            keyOf,
            sorted.map((part): [Key, Record_] => [
                part.key,
                new Record_(
                    made.shown(part.key),
                    made.locked(part.key),
                    part,
                    connectors?.topMateConnector !== undefined && part.shape.top === undefined
                )
            ])
        );
    }

    code(): Code {
        const { table, describes, inputs } = this.fields;
        const enums = inputs.map(([, , options]) => options);
        const rows = this.records.items().map(([key, record]): [Key, string] => [key, partFields(record)]);
        return new Code(`/** ${describes} */\nexport const ${table} = ${nested(rows, enums)};`);
    }

    manifest(location: unknown): Record<string, unknown> {
        return { ...this.studio.manifest(), location: location ?? null, records: this.records.values().map((record) => record.manifest()) };
    }
}

const VENDOR_INPUT: KindFields["inputs"][number] = ["vendor", "Vendor", HardwareVendor];
const THREAD_INPUT: KindFields["inputs"][number] = ["thread", "Thread", HardwareThread];

export const KINDS = {
    shaftEndScrew: new Kind({
        name: "shaftEndScrew",
        feature: "hardwareShaftEndScrew",
        table: "SHAFT_END_SCREWS",
        describes: "The shaft end screws, by vendor, type, and length.",
        tab: "Shaft End Screw",
        inputs: [VENDOR_INPUT, ["type", "Type", ShaftEndScrewType, "screwType"], ["length", "Length", ShaftEndScrewLength]],
        // The most used, 10,458 times in a year
        defaults: ["REV", "V2", "IN_0_5"],
        parts: END_SCREW_PARTS
    }),
    insert: new Kind({
        name: "insert",
        feature: "hardwareInsert",
        table: "INSERTS",
        describes: "The threaded inserts, by vendor, type, thread, and length.",
        tab: "Threaded Insert",
        inputs: [VENDOR_INPUT, ["type", "Type", InsertType, "insertType"], THREAD_INPUT, ["length", "Length", InsertLength]],
        defaults: ["WCP", "HEAT_SET", "NO_10_32", "IN_0_375"],
        parts: INSERT_PARTS,
        connectors: { topMateConnector: "topMateConnector", bottomMateConnector: "bottomMateConnector" }
    }),
    tubeNut: new Kind({
        name: "tubeNut",
        feature: "hardwareTubeNut",
        table: "TUBE_NUTS",
        describes: "The tube nuts, by vendor, thread, the inside diameter of the tube they press into, and their thread's direction.",
        tab: "Tube Nut",
        inputs: [VENDOR_INPUT, THREAD_INPUT, ["tube", "Tube ID", TubeDiameter, "tubeDiameter"], ["direction", "Thread direction", ThreadDirection, "threadDirection"]],
        defaults: ["WCP", "NO_10_32", "IN_0_625", "RIGHT"],
        parts: TUBE_NUT_PARTS,
        connectors: { bottomMateConnector: "bottomMateConnector" }
    }),
    rodEnd: new Kind({
        name: "rodEnd",
        feature: "hardwareRodEnd",
        table: "ROD_ENDS",
        describes: "The rod ends, by vendor, thread, and their thread's direction.",
        tab: "Rod End",
        inputs: [VENDOR_INPUT, THREAD_INPUT, ["direction", "Thread direction", ThreadDirection, "threadDirection"]],
        defaults: ["REV", "NO_10_32", "RIGHT"],
        parts: ROD_END_PARTS
    })
};

export const CAM_FOLLOWER = new Kind({
    name: "camFollower",
    feature: "hardwareCamFollower",
    table: "CAM_FOLLOWERS",
    describes: "The cam followers, by vendor and thread.",
    tab: "Cam Follower",
    inputs: [VENDOR_INPUT, THREAD_INPUT],
    defaults: ["GENERIC", "NO_10_32"],
    parts: CAM_FOLLOWER_PARTS
});

export const STUDIOS = Object.fromEntries(Object.entries(KINDS).map(([name, kind]) => [name, kind.studio]));
export const RECORDS = Object.fromEntries(Object.entries(KINDS).map(([name, kind]) => [name, kind.records]));

// Where the studios were last released: `fs release hardware` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const PAD = "    ";

function fields(values: Record<string, string>): string {
    return "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

function nested(table: [Key, string][], enums: Enum[], indent = 0): string {
    const groups = new Map<string, [Key, string][]>();
    for (const [key, value] of table) {
        if (!groups.has(key[0]!)) groups.set(key[0]!, []);
        groups.get(key[0]!)!.push([key.slice(1), value]);
    }
    const pad = " ".repeat(indent);
    const entries = [...groups].map(
        ([first, rest]) =>
            `${pad}${PAD}${enums[0]!.get(first)} : ` +
            (enums.length === 1 ? rest.find(([key]) => key.length === 0)![1] : nested(rest, enums.slice(1), indent + 4))
    );
    return "{\n" + entries.join(",\n") + `\n${pad}}`;
}

const inches = (value: number): string => inch(pyRound(value, 4));
const lengths = (values: Record<string, number>): string =>
    fields(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, key === "count" ? String(value) : inches(value)])));

function outlineCode(outline: Outline): string {
    return `[${outline.map((point) => `[${point.map((value) => pyFormatG(pyRound(value!, 4))).join(", ")}]`).join(", ")}]`;
}

function shapeFields(shape: Shape): Record<string, string> {
    const { outlines, plate, top, bottom, ...cuts } = shape;
    return {
        outlines: `[${outlines.map(outlineCode).join(", ")}]`,
        ...(plate ? { plate: outlineCode(plate) } : {}),
        ...Object.fromEntries(Object.entries(cuts).map(([key, value]) => [key, lengths(value as Record<string, number>)])),
        ...(top === undefined ? {} : { top: inches(top) }),
        ...(bottom === undefined ? {} : { bottom: inches(bottom) })
    };
}

function partFields(record: Record_): string {
    const { part, vendor, url } = record;
    return fields({
        thread: HardwareThread.get(part.thread),
        ...shapeFields(part.shape),
        name: string(part.name),
        ...(vendor ? { vendor: string(vendor) } : {}),
        ...(part.partNumber ? { partNumber: string(part.partNumber) } : {}),
        ...(url ? { url: string(url) } : {}),
        material: part.finish.material,
        appearance: part.finish.appearance
    });
}

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    HardwareVendor,
    HardwareThread,
    ThreadDirection,
    ShaftEndScrewType,
    ShaftEndScrewLength,
    InsertType,
    InsertLength,
    TubeDiameter,
    new Code(
        "/** Each thread, as the fasteners' sizes give theirs. */\nexport const HARDWARE_THREADS = {\n" +
            Object.entries(THREADS)
                .map(
                    ([id, { name, threadsPerInch, major, minor, tapDrill }]) =>
                        `${PAD}${HardwareThread.get(id)} : ` +
                        fields({
                            name: string(name),
                            threadPitch: `inch / ${threadsPerInch}`,
                            majorDiameter: inch(major),
                            minorDiameter: inch(minor),
                            tapDrillDiameter: inch(tapDrill)
                        })
                )
                .join(",\n") +
            "\n};"
    ),
    ...[...Object.values(KINDS), CAM_FOLLOWER].map((kind) => kind.code())
];

// FRCDesign's manifest

export function manifest(kinds: Record<string, Kind>, locations: Record<string, unknown>, source: string): Record<string, unknown> {
    return {
        source: `featurescripts/hardware/${source}`,
        studios: Object.fromEntries(Object.entries(kinds).map(([name, kind]) => [name, kind.manifest(locations[name])]))
    };
}

export const EXPORTS = { "hardware.gen.json": jsonDumps(manifest(KINDS, LOCATIONS, "hardwareTables.ts"), 2) + "\n" };
