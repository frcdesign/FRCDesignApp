/** Belt tables for robotBelt and robotPulley. Run `npm run fs -- gen` after editing. */

import { Enum, Node, Table, Value, inch, mm } from "../../../fs/src/cli/tables.ts";

export const BeltType = new Enum("BeltType", ["_2_MM_GT2", "_3_MM_GT2", "_3_MM_HTD", "_5_MM_HTD", "RT25"]);

// A custom belt's type: any but REV's RT25 (a closed set), the most common first. Stored in documents: never rename or
// remove one.
const CustomBeltType = new Enum("CustomBeltType", ["_5_MM_HTD", "_3_MM_GT2", "_3_MM_HTD", "_2_MM_GT2"], {
    _5_MM_HTD: "5mm HTD",
    _3_MM_GT2: "3mm GT2",
    _3_MM_HTD: "3mm HTD",
    _2_MM_GT2: "2mm GT2"
});

type BeltTypeName = "2mm GT2" | "3mm GT2" | "3mm HTD" | "5mm HTD" | "RT25";

const BELT_TYPES: Record<BeltTypeName, string> = {
    "2mm GT2": BeltType.get("_2_MM_GT2"),
    "3mm GT2": BeltType.get("_3_MM_GT2"),
    "3mm HTD": BeltType.get("_3_MM_HTD"),
    "5mm HTD": BeltType.get("_5_MM_HTD"),
    RT25: BeltType.get("RT25")
};

/** A belt of any type, width and teeth, or a width no supplier sells: the feature's own parameters give it. */
const CUSTOM = "Custom";

/** What Custom shows (`Value.shows`): the feature's custom belt parameters. */
const CUSTOM_BELT = "customBelt";

function mmWidths(...widths: number[]): Record<string, Record<string, string>> {
    return Object.fromEntries(widths.map((width) => [`${width} mm`, { beltWidth: mm(width) }]));
}

/** Each belt type's widths. */
const WIDTHS: Record<BeltTypeName, Record<string, Record<string, string>>> = {
    "2mm GT2": mmWidths(6),
    "3mm GT2": mmWidths(9),
    "3mm HTD": mmWidths(15),
    "5mm HTD": mmWidths(9, 15, 18),
    RT25: { "1/2 in.": { beltWidth: inch(0.5) } }
};

/**
 * WCP's rubber coated belts, whose backs are 4 mm outside their pitch line (their drawing, Web-Rubber Coated HTD Timing
 * Belts), where a 5mm HTD belt's is 1.16 mm.
 */
const RUBBER_COATED = "15 mm rubber coated";
const RUBBER_COATED_VALUES = { beltWidth: mm(15), backThickness: mm(4), rubberCoated: "true" };

/** A supplier's belts: by belt type, then width, their tooth counts. The first of each is the default. */
type Belts = Partial<Record<BeltTypeName, Record<string, number[]>>>;

const FRC_SUPPLIERS: Record<string, Belts> = {
    WCP: {
        "5mm HTD": {
            "9 mm": [
                30, 35, 40, 43, 44, 45, 50, 53, 55, 60, 64, 65, 70, 75, 80, 85, 90, 95, 100, 104, 105, 110, 115, 120,
                125, 130, 135, 140, 145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 210, 220, 225, 230, 240,
                250, 260, 270, 280, 290, 300
            ],
            "15 mm": [
                30, 35, 40, 44, 45, 50, 55, 60, 64, 65, 70, 75, 80, 85, 90, 95, 100, 104, 105, 110, 115, 120, 125, 130,
                135, 140, 145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 210, 220, 225, 230, 240, 250, 260,
                270, 280, 290, 300
            ],
            // docs.wcproducts.com's belts and pulleys: every 10 teeth from 30 to 300
            [RUBBER_COATED]: Array.from({ length: 28 }, (_, index) => 30 + index * 10)
        },
        "3mm GT2": {
            "9 mm": [
                45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 140, 150, 160, 170, 180,
                190, 200
            ]
        }
    },
    "The Thrifty Bot": {
        "5mm HTD": {
            "9 mm": [
                35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 135, 140, 145,
                150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 210, 220, 230, 240, 250, 260, 270, 280, 290, 300
            ],
            "15 mm": [
                35, 40, 45, 50, 55, 60, 64, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 135, 140,
                145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 210, 220, 230, 240, 250, 260, 270, 280, 290,
                300
            ]
        }
    },
    AndyMark: {
        "5mm HTD": {
            "9 mm": [
                30, 35, 40, 45, 48, 50, 55, 60, 64, 65, 70, 75, 80, 85, 90, 91, 93, 95, 100, 105, 106, 110, 115, 120,
                121, 125, 130, 135, 136, 140, 145, 150, 152, 160, 167, 170, 180, 190, 200, 225, 250
            ],
            "15 mm": [
                30, 35, 40, 45, 50, 55, 60, 64, 65, 70, 75, 78, 80, 85, 90, 95, 100, 104, 105, 107, 110, 115, 117, 120,
                125, 130, 131, 135, 140, 145, 150, 151, 160, 170, 180, 190, 200, 210, 220, 225, 230, 240, 250
            ]
        }
    },
    // REV's ION system
    REV: {
        RT25: {
            "1/2 in.": [
                32, 36, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 184, 192, 200,
                208, 216
            ]
        }
    }
};

const FTC_SUPPLIERS: Record<string, Belts> = {
    goBILDA: {
        // vendor/goBILDA-2mm-GT2-belts.md
        "2mm GT2": {
            "6 mm": [
                44, 68, 92, 108, 116, 132, 140, 156, 164, 180, 188, 204, 209, 212, 228, 233, 236, 252, 257, 276, 300,
                324
            ]
        },
        "3mm HTD": { "15 mm": [68, 84, 100, 116, 132, 148, 164, 180, 212, 228, 244, 260, 276, 292] },
        "5mm HTD": {
            "9 mm": [43, 45, 49, 53, 55, 59, 63, 64, 68, 72, 74, 76, 78, 82, 84, 85, 89, 92, 94, 97, 101, 104, 107, 112]
        }
    },
    // REV's FTC system
    REV: { "3mm GT2": { "9 mm": [55, 85, 105, 120, 145, 184, 210, 270] } }
};

// Both widths of double sided belt come in the same lengths from the same suppliers, only FRC's
const DOUBLE_BELT_TEETH = [100, 125, 150, 175, 200, 250, 300];
const DOUBLE_BELTS: Belts = { "5mm HTD": { "9 mm": DOUBLE_BELT_TEETH, "15 mm": DOUBLE_BELT_TEETH } };
const FRC_DOUBLE_SUPPLIERS = { WCP: DOUBLE_BELTS, "The Thrifty Bot": DOUBLE_BELTS };

function teethNode(teeth: number[]): Node {
    return new Node(
        "teeth",
        teeth.map((count) => new Value(`${count}T`, { beltTeeth: String(count) }))
    );
}

/** An option of `name`, whose choices are `values`: with one, its choice is left out (its own next is asked instead). */
function choice(name: string, values: Record<string, string>, level: string, displayName: string, choices: Value[]): Value {
    const only = choices[0]!;
    if (choices.length === 1) return new Value(name, { ...values, ...only.values }, only.next);
    return new Value(name, values, new Node(level, choices, { displayName }));
}

/**
 * Custom first (its belt is the feature's own parameters), then each supplier's belts, by type, width and teeth; the
 * first supplier by default. With `teeth` false, its sizes: a simple belt using the closest belt chooses its teeth from
 * the full table's, at the same path.
 */
function supplierNode(suppliers: Record<string, Belts>, teeth = true): Node {
    const entries = Object.entries(suppliers).map(([supplier, belts]) => {
        const types = (Object.entries(belts) as [BeltTypeName, Record<string, number[]>][]).map(([type, widths]) => {
            const sizes = Object.entries(widths).map(([width, counts]) => {
                const values = width === RUBBER_COATED ? RUBBER_COATED_VALUES : WIDTHS[type][width]!;
                return new Value(width, values, teeth ? teethNode(counts) : null);
            });
            return choice(type, { beltType: BELT_TYPES[type] }, "width", "Belt width", sizes);
        });
        return choice(supplier, {}, "beltType", "Belt type", types);
    });
    return new Node("supplier", [new Value(CUSTOM, {}, null, CUSTOM_BELT), ...entries], {
        displayName: "Belt supplier",
        default: Object.keys(suppliers)[0] ?? CUSTOM
    });
}

/**
 * What an open belt (cut to length, so no supplier) or a pulley is for: each type and its widths, then Custom. RT25,
 * a closed set, has one width.
 */
function typeNode(types: BeltTypeName[]): Node {
    const entries = types.map((type) => {
        const widths = Object.entries(WIDTHS[type]).map(([width, values]) => new Value(width, values));
        if (type !== "RT25") widths.push(new Value(CUSTOM, {}, null, CUSTOM_BELT));
        return choice(type, { beltType: BELT_TYPES[type] }, "width", "Belt width", widths);
    });
    return new Node("beltType", entries, { displayName: "Belt type" });
}

export const CONTENTS = [
    BeltType,
    CustomBeltType,
    new Table("frcBeltTable", supplierNode(FRC_SUPPLIERS)),
    new Table("ftcBeltTable", supplierNode(FTC_SUPPLIERS)),
    new Table("frcBeltSizeTable", supplierNode(FRC_SUPPLIERS, false)),
    new Table("ftcBeltSizeTable", supplierNode(FTC_SUPPLIERS, false)),
    new Table("frcDoubleBeltTable", supplierNode(FRC_DOUBLE_SUPPLIERS)),
    // No FTC supplier sells them: only custom ones
    new Table("ftcDoubleBeltTable", supplierNode({})),
    new Table("frcBeltTypeTable", typeNode(["5mm HTD", "3mm GT2", "RT25"])),
    new Table("ftcBeltTypeTable", typeNode(["2mm GT2", "3mm HTD", "5mm HTD", "3mm GT2"]))
];
