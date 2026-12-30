/**
 * Chain tensioners, generated for FRCDesignApp: WCP's Spartan tensioners and cam, and the turnbuckles WCP, REV and The Thrifty
 * Bot sell, each built from a few dimensions measured once off its vendor's STEP file (see tensioners.md).
 *
 * The studio asks Vendor, then Tensioner, offering only what that vendor sells (`LookupTable`).
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, mm, number, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, VENDORS } from "../../fs/src/cli/vendors.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const TensionerVendor = vendorEnum("TensionerVendor", ["WCP", "REV", "THRIFTYBOT"]);
export const TensionerType = new Enum("TensionerType", ["SPARTAN_25", "SPARTAN_35", "TURNBUCKLE_25", "MINI_TURNBUCKLE_25", "TURNBUCKLE_35", "CAM"], {
    SPARTAN_25: "#25 Spartan",
    SPARTAN_35: "#35 Spartan",
    TURNBUCKLE_25: "#25 Turnbuckle",
    MINI_TURNBUCKLE_25: "#25 Mini Turnbuckle",
    TURNBUCKLE_35: "#35 Turnbuckle",
    CAM: "Cam"
});

export type Material = "ALUMINUM" | "STEEL";

interface Common {
    partNumber: string;
    name: string;
    material: Material;
    /** Its weight as its vendor publishes it, in grams: a store listing, or REV's product page's specifications. */
    grams: number;
}

/**
 * A Spartan tensioner, in mm: two blocks, their bases `gap` apart, each a rounded plate with a tooth up its middle and a
 * low tab at each end, pulled together by two screws and nuts.
 */
export interface Spartan extends Common {
    kind: "spartan";
    length: number;
    width: number;
    cornerRadius: number;
    base: number;
    gap: number;
    // The tooth, `toothDepth` across the block, and the slot down from its tip
    toothDepth: number;
    toothWidth: number;
    toothHeight: number;
    slotWidth: number;
    slotDepth: number;
    // The end tabs, from `tabStart` to the ends, `tabHeight` tall
    tabStart: number;
    tabHeight: number;
    holeSpacing: number;
    screwDiameter: number;
    headDiameter: number;
    headHeight: number;
    nutFlats: number;
    nutThickness: number;
}

/**
 * A turnbuckle, in mm, along its axis: a hex body; a threaded rod out of each end, through `nuts` jam nuts; and at each
 * rod's end a tab with a round end and a pin hole, which takes a chain link's place.
 */
export interface Turnbuckle extends Common {
    kind: "turnbuckle";
    bodyLength: number;
    bodyFlats: number;
    rodDiameter: number;
    // One nut sits on the +X side; two, one each side
    nuts: 1 | 2;
    nutFlats: number;
    nutThickness: number;
    nutColor: "BLACK" | "ZINC";
    // From the body or its nut to the tab
    standoff: number;
    tabWidth: number;
    tabThickness: number;
    tabLength: number;
    pinDiameter: number;
}

/**
 * A cam, in inches about its screw's hole: a spiral of notches, each rounded into the next, that bears on what it pushes,
 * with a hex to turn it by.
 */
export interface Cam extends Common {
    kind: "cam";
    thickness: number;
    height: number;
    hexFlats: number;
    /** Each arc along its edge, [x, y, midpoint x, midpoint y], and a straight run from the last back to the first */
    outline: readonly (readonly number[])[];
}

export type Tensioner = Spartan | Turnbuckle | Cam;

type XY = readonly [number, number];
const NOTCH_RADIUS = 0.0937;
const TOOTH_RADIUS = 0.0313;

/** The centers of WCP-0882's notches and teeth in turn, clockwise from its smallest radius to its largest. */
const CAM_CENTERS: readonly XY[] = [
    [-0.3435, 0.0004], [-0.2295, 0.0524], [-0.3385, 0.1124], [-0.2145, 0.1234], [-0.2975, 0.2174], [-0.1755, 0.1874], [-0.2245, 0.3024], [-0.1175,
    0.2374], [-0.1285, 0.3624], [-0.0455, 0.2684], [-0.0205, 0.3904], [0.0325, 0.2774], [0.0925, 0.3874], [0.1125, 0.2644], [0.1995, 0.3534], [0.1865,
    0.2294], [0.2935, 0.2934], [0.2505, 0.1764], [0.3695, 0.2114], [0.2995, 0.1084], [0.4245, 0.1134], [0.3315, 0.0304], [0.4535, 0.0054], [0.3445,
    -0.0546], [0.4575, -0.1056], [0.3375, -0.1406], [0.4375, -0.2156], [0.3125, -0.2236], [0.3945, -0.3186], [0.2705, -0.3006], [0.3305,
    -0.4106], [0.2135, -0.3676], [0.2505, -0.4876], [0.1425, -0.4226], [0.1555, -0.5476], [0.0635, -0.4636], [0.0525, -0.5876], [-0.0235,
    -0.4886], [-0.0575, -0.6086], [-0.1135, -0.4976], [-0.1685, -0.6096], [-0.2045, -0.4896], [-0.2785, -0.5906], [-0.2935, -0.4666], [-0.3835,
    -0.5536], [-0.3785, -0.4286], [-0.4815, -0.4986], [-0.4545, -0.3766], [-0.5685, -0.4276], [-0.4865, -0.3336]
];

/** The edge through each notch and tooth, which meet on the line between their centers. */
function camOutline(centers: readonly XY[]): number[][] {
    const radius = (index: number) => (index % 2 === 0 ? NOTCH_RADIUS : TOOTH_RADIUS);
    const toward = ([x, y]: XY, [toX, toY]: XY, distance: number): XY => {
        const scale = distance / Math.hypot(toX - x, toY - y);
        return [x + (toX - x) * scale, y + (toY - y) * scale];
    };
    const last = centers.length - 1;
    // The straight run touches the first notch on one side and the last tooth on the other
    const [first, end] = [centers[0]!, centers[last]!];
    const lean = Math.atan2(end[1] - first[1], end[0] - first[0]) - Math.asin((NOTCH_RADIUS + TOOTH_RADIUS) / Math.hypot(end[0] - first[0], end[1] - first[1]));
    const across: XY = [-Math.sin(lean), Math.cos(lean)];
    const meetings = centers.slice(1).map((center, index) => toward(centers[index]!, center, radius(index)));
    const starts: XY[] = [[first[0] + across[0] * NOTCH_RADIUS, first[1] + across[1] * NOTCH_RADIUS], ...meetings];
    const ends: XY[] = [...meetings, [end[0] - across[0] * TOOTH_RADIUS, end[1] - across[1] * TOOTH_RADIUS]];
    const arcs = centers.map((center, index) => {
        const [start, stop] = [starts[index]!, ends[index]!];
        return [...stop, ...toward(center, [(start[0] + stop[0]) / 2, (start[1] + stop[1]) / 2], radius(index))];
    });
    return [[...starts[0]!], ...arcs].map((point) => point.map((value) => Number(value.toFixed(5))));
}

/** (vendor, type) */
export type Key = readonly [string, string];
const keyOf = (key: Key): string => key.join("\u0000");

/** What WCP's #25 turnbuckles share. */
const WCP_25_ENDS = {
    rodDiameter: 4.826,
    nuts: 2,
    nutColor: "ZINC",
    nutFlats: 9.525,
    nutThickness: 3.175,
    tabWidth: 6.35,
    tabThickness: 5.207,
    pinDiameter: 2.388
} as const;

/** A socket head cap screw and a nylock nut, sized as the fasteners part set's (`fastenerTables.ts`). */
const NO_8_FASTENERS = { screwDiameter: 4.166, headDiameter: 6.858, headHeight: 4.166, nutFlats: 8.731, nutThickness: 5.953 } as const;
const NO_10_FASTENERS = { screwDiameter: 4.826, headDiameter: 7.925, headHeight: 4.826, nutFlats: 9.525, nutThickness: 5.953 } as const;

/**
 * Every tensioner, by (vendor, type), measured from its vendor's STEP file:
 * - WCP: `https://wcproducts.info/files/frc/cad/<part number>.step` (`.STEP` for WCP-2027)
 * - REV: `https://www.revrobotics.com/content/cad/<part number>.STEP`
 * - The Thrifty Bot: the STEP file its #25 Chain Tensioner page links, on Google Drive
 */
export const TENSIONERS = new KeyMap<Key, Tensioner>(keyOf, [
    [
        ["WCP", "SPARTAN_25"],
        {
            kind: "spartan",
            partNumber: "WCP-0051",
            grams: 18,
            name: "#25 Spartan Chain Tensioner",
            material: "ALUMINUM",
            length: 33.592,
            width: 8,
            cornerRadius: 3,
            base: 5.5,
            gap: 9.525,
            toothDepth: 5.206,
            toothWidth: 6.35,
            toothHeight: 6.35,
            slotWidth: 0,
            slotDepth: 0,
            tabStart: 12.033,
            tabHeight: 3.175,
            holeSpacing: 15.208,
            ...NO_8_FASTENERS
        }
    ],
    [
        ["WCP", "SPARTAN_35"],
        {
            kind: "spartan",
            partNumber: "WCP-0052",
            grams: 38,
            name: "#35 Spartan Chain Tensioner",
            material: "ALUMINUM",
            length: 38.354,
            width: 11,
            cornerRadius: 3,
            base: 8.5,
            gap: 15.875,
            toothDepth: 7.5,
            toothWidth: 9.525,
            toothHeight: 9.525,
            slotWidth: 1.658,
            slotDepth: 6.35,
            tabStart: 14.414,
            tabHeight: 3.175,
            holeSpacing: 19.176,
            ...NO_10_FASTENERS
        }
    ],
    [
        ["WCP", "TURNBUCKLE_25"],
        {
            kind: "turnbuckle",
            partNumber: "WCP-0247",
            grams: 15,
            name: "#25 Chain Turnbuckle",
            material: "ALUMINUM",
            bodyLength: 30.163,
            bodyFlats: 9.525,
            ...WCP_25_ENDS,
            standoff: 0.794,
            tabLength: 6.35
        }
    ],
    [
        ["WCP", "MINI_TURNBUCKLE_25"],
        {
            kind: "turnbuckle",
            partNumber: "WCP-2027",
            // Estimated from its pieces, steel but for its body: WCP's listing has only a placeholder, 5 g
            grams: 12,
            name: "#25 Chain Mini Turnbuckle",
            material: "ALUMINUM",
            bodyLength: 15.875,
            bodyFlats: 9.525,
            ...WCP_25_ENDS,
            standoff: 4.604,
            tabLength: 5.557
        }
    ],
    [
        ["WCP", "TURNBUCKLE_35"],
        {
            kind: "turnbuckle",
            partNumber: "WCP-0963",
            grams: 29,
            name: "#35 Chain Turnbuckle V2",
            material: "ALUMINUM",
            bodyLength: 30.163,
            bodyFlats: 12.7,
            rodDiameter: 7.938,
            nuts: 2,
            nutColor: "ZINC",
            nutFlats: 12.7,
            nutThickness: 4.763,
            standoff: 0.794,
            tabWidth: 8.84,
            tabThickness: 7.29,
            tabLength: 9.182,
            pinDiameter: 3.69
        }
    ],
    [
        ["WCP", "CAM"],
        {
            kind: "cam",
            partNumber: "WCP-0882",
            // From its STEP file's volume, in aluminum
            grams: 6,
            name: "WCP Cam",
            material: "ALUMINUM", // TODO: assumed
            thickness: 0.25,
            height: 0.4375,
            hexFlats: 0.375,
            outline: camOutline(CAM_CENTERS)
        }
    ],
    [
        ["REV", "TURNBUCKLE_25"],
        {
            kind: "turnbuckle",
            partNumber: "REV-21-2617",
            grams: 14,
            name: "#25 Chain Turnbuckle",
            material: "ALUMINUM",
            bodyLength: 31.75,
            bodyFlats: 9.525,
            rodDiameter: 4.826,
            nuts: 1,
            nutColor: "BLACK",
            nutFlats: 9.525,
            nutThickness: 3.175,
            standoff: 4.763,
            tabWidth: 5.892,
            tabThickness: 4.445,
            tabLength: 6.121,
            pinDiameter: 2.329
        }
    ],
    [
        ["REV", "TURNBUCKLE_35"],
        {
            kind: "turnbuckle",
            partNumber: "REV-21-3705",
            grams: 33,
            name: "#35 Chain Turnbuckle",
            material: "STEEL",
            bodyLength: 38.1,
            bodyFlats: 9.525,
            rodDiameter: 6,
            nuts: 1,
            nutColor: "BLACK",
            nutFlats: 9.525,
            nutThickness: 3.175,
            standoff: 0.203,
            tabWidth: 7.81,
            tabThickness: 7.46,
            tabLength: 8.668,
            pinDiameter: 3.496
        }
    ],
    [
        ["THRIFTYBOT", "TURNBUCKLE_25"],
        {
            kind: "turnbuckle",
            partNumber: "ELEV-DRIVE-007",
            grams: 45,
            name: "#25 Chain Tensioner",
            material: "STEEL",
            bodyLength: 25.4,
            bodyFlats: 9.525,
            rodDiameter: 6.35,
            nuts: 2,
            nutColor: "ZINC",
            nutFlats: 9.525,
            nutThickness: 3.175,
            standoff: 0.794,
            tabWidth: 6.35,
            tabThickness: 5.207,
            tabLength: 6.35,
            pinDiameter: 2.388
        }
    ]
]);

/** A tensioner's product page. */
export function productUrl([vendor]: Key, { partNumber }: Tensioner): string {
    switch (vendor) {
        case "WCP":
            return `https://wcproducts.com/products/${partNumber.toLowerCase()}`;
        case "REV":
            return `https://www.revrobotics.com/${partNumber.toLowerCase()}/`;
        default:
            return "https://www.thethriftybot.com/products/qty-1-25-chain-tensioner";
    }
}

export const COLUMNS = ["vendor", "tensioner"];
const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", TensionerVendor],
    tensioner: ["Tensioner", TensionerType]
};
export const DEFAULTS = ["WCP", "TURNBUCKLE_25"];

export const TABLE = new LookupTable(COLUMNS, TENSIONERS.keys());

export const STUDIOS = {
    tensioner: new ConfiguredStudio({
        name: "tensioner",
        feature: "libraryTensioner",
        inputs: COLUMNS.map((id, index) => {
            const [name, enumeration] = ENUMS[id]!;
            return TABLE.input(listInput({ id, name, enumeration, default: DEFAULTS[index]! }));
        }),
        tab: "Tensioner",
        mateConnector: "mateConnector"
    })
};

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly tensioner: Tensioner
    ) {}

    get name(): string {
        return this.tensioner.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, {
            name: this.name,
            vendor: VENDORS[this.key[0] as keyof typeof VENDORS].company,
            partNumber: this.tensioner.partNumber,
            material: this.tensioner.material === "ALUMINUM" ? "Aluminum - 6061" : "Steel",
            mass: this.tensioner.grams / 1000,
            url: productUrl(this.key, this.tensioner)
        });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    tensioner: new KeyMap(
        keyOf,
        TENSIONERS.items().map(([key, tensioner]): [Key, Record_] => [key, new Record_(TABLE.shown(key), key, tensioner)])
    )
};

// Where the studio was last released: `fs release tensioners` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function tensionerFields(key: Key, tensioner: Tensioner): string {
    // Lengths, but for these, and a cam's plain inches
    const { kind, partNumber, name, material, grams, ...rest } = tensioner;
    const dimensions = Object.entries(rest).map(([field, value]): [string, string] => {
        if (typeof value === "string") return [field, string(value)];
        if (typeof value === "object") return [field, `[${value.map((point: readonly number[]) => `[${point.join(", ")}]`).join(", ")}]`];
        if (kind === "cam") return [field, String(value)];
        return [field, field === "nuts" ? String(value) : mm(value)];
    });
    return fsFields({
        kind: string(kind),
        ...Object.fromEntries(dimensions),
        material: string(material),
        mass: `${number(grams)} * gram`,
        url: string(productUrl(key, tensioner)),
        name: string(name),
        vendor: string(VENDORS[key[0] as keyof typeof VENDORS].company),
        partNumber: string(partNumber)
    });
}

export const CONTENTS = [
    TensionerVendor,
    TensionerType,
    new Code(
        "/** What each vendor sells, by vendor and type: each tensioner's dimensions and properties. */\n" +
            "export const TENSIONERS = " +
            nested(
                TENSIONERS.items().map(([key, tensioner]): [Key, string] => [key, tensionerFields(key, tensioner)]),
                [TensionerVendor, TensionerType]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/tensioners/tensionerTables.ts",
        studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
        vendors: vendorsManifest(TensionerVendor),
        tensioners: TENSIONERS.items().map(([[vendor, tensioner], { partNumber, kind }]) => ({ vendor, tensioner, kind, partNumber }))
    };
}

export const EXPORTS = { "tensioners.gen.json": jsonDumps(manifest(), 2) + "\n" };

