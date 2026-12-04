/**
 * Chain tensioners, generated for FRCDesignApp: WCP's Spartan tensioners and the turnbuckles WCP, REV and The Thrifty
 * Bot sell, each built from a few dimensions measured once off its vendor's STEP file (see tensioners.md).
 *
 * The studio asks Vendor, then Tensioner, offering only what that vendor sells (`LookupTable`).
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { fsFields, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, mm, number, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, VENDORS } from "../../fs/src/cli/vendors.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const TensionerVendor = vendorEnum("TensionerVendor", ["WCP", "REV", "TTB"]);
export const TensionerType = new Enum("TensionerType", ["SPARTAN_25", "SPARTAN_35", "TURNBUCKLE_25", "MINI_TURNBUCKLE_25", "TURNBUCKLE_35"], {
    SPARTAN_25: "#25 Spartan",
    SPARTAN_35: "#35 Spartan",
    TURNBUCKLE_25: "#25 Turnbuckle",
    MINI_TURNBUCKLE_25: "#25 Mini Turnbuckle",
    TURNBUCKLE_35: "#35 Turnbuckle"
});

/** sRGB, 0 to 1 */
export type Rgb = readonly [number, number, number];
// Every block, body, rod and tab is black, as the vendors' photos show them; WCP's and The Thrifty Bot's nuts are zinc
const BLACK: Rgb = [0.2157, 0.2157, 0.2157];
const ZINC: Rgb = [0.8824, 0.9059, 0.9255];

export type Material = "ALUMINUM" | "STEEL";

/**
 * A Spartan tensioner, in mm: two blocks, their bases `gap` apart, each a rounded plate with a tooth up its middle and a
 * low tab at each end, pulled together by two screws through nylock nuts.
 */
export interface Spartan {
    kind: "spartan";
    partNumber: string;
    name: string;
    length: number;
    width: number;
    cornerRadius: number;
    base: number;
    gap: number;
    // The tooth, `toothDepth` across the block: its lower step, and its upper one, split by a slot `slot` wide
    toothDepth: number;
    toothWidth: number;
    toothHeight: number;
    tipWidth: number;
    tipHeight: number;
    slot: number;
    // The end tabs, from `tabStart` to the ends, `tabHeight` tall
    tabStart: number;
    tabHeight: number;
    holeDiameter: number;
    holeSpacing: number;
    // The fasteners part set's screw and nut
    screw: { size: string; length: string };
}

/**
 * A turnbuckle, in mm, along its axis: a hex body, turned round at its corners where `turnedDiameter` is set; a
 * threaded rod each side, through `nuts` jam nuts; and at each rod's end a neck, then a tab with a round end and a pin
 * hole, which takes a chain link's place.
 */
export interface Turnbuckle {
    kind: "turnbuckle";
    partNumber: string;
    name: string;
    material: Material;
    bodyLength: number;
    bodyFlats: number;
    turnedDiameter?: number;
    rodDiameter: number;
    // One nut sits on the +X side; two, one each side
    nuts: 1 | 2;
    nutFlats: number;
    nutThickness: number;
    // Black where the vendor blackens its nuts, as REV does; else zinc
    blackNuts?: true;
    // From the body or its nut to the tab
    standoff: number;
    neckDiameter: number;
    // Across the neck's flats, where it's narrower than its diameter
    neckThickness: number;
    neckLength: number;
    tabWidth: number;
    tabThickness: number;
    tabLength: number;
    pinDiameter: number;
}

export type Tensioner = Spartan | Turnbuckle;

/** (vendor, type) */
export type Key = readonly [string, string];
const keyOf = (key: Key): string => key.join("\u0000");

/** WCP's #25 turnbuckle ends: a round neck cut to the tab's thickness, then a 1/4 in tab. */
const WCP_25_ENDS = {
    rodDiameter: 4.826,
    nuts: 2,
    nutFlats: 9.525,
    nutThickness: 3.175,
    neckDiameter: 9,
    neckThickness: 5.207,
    neckLength: 0.794,
    tabWidth: 6.35,
    tabThickness: 5.207,
    pinDiameter: 2.388
} as const;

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
            name: "#25 Spartan Chain Tensioner",
            length: 33.592,
            width: 8,
            cornerRadius: 3,
            base: 5.5,
            gap: 9.525,
            toothDepth: 5.206,
            toothWidth: 6.35,
            toothHeight: 3.175,
            tipWidth: 5.5,
            tipHeight: 3.175,
            slot: 0,
            tabStart: 12.033,
            tabHeight: 3.175,
            holeDiameter: 4.496,
            holeSpacing: 15.208,
            screw: { size: "NO_8_32", length: "IN_1" }
        }
    ],
    [
        ["WCP", "SPARTAN_35"],
        {
            kind: "spartan",
            partNumber: "WCP-0052",
            name: "#35 Spartan Chain Tensioner",
            length: 38.354,
            width: 11,
            cornerRadius: 3,
            base: 8.5,
            gap: 15.875,
            toothDepth: 7.5,
            toothWidth: 9.525,
            toothHeight: 3.175,
            tipWidth: 8.98,
            tipHeight: 6.35,
            slot: 1.658,
            tabStart: 14.414,
            tabHeight: 3.175,
            holeDiameter: 5.106,
            holeSpacing: 19.176,
            screw: { size: "NO_10_32", length: "IN_1_5" }
        }
    ],
    [
        ["WCP", "TURNBUCKLE_25"],
        {
            kind: "turnbuckle",
            partNumber: "WCP-0247",
            name: "#25 Chain Turnbuckle",
            material: "ALUMINUM",
            bodyLength: 30.163,
            bodyFlats: 9.525,
            turnedDiameter: 10.236,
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
            name: "#25 Chain Mini Turnbuckle",
            material: "ALUMINUM",
            bodyLength: 15.875,
            bodyFlats: 9.525,
            turnedDiameter: 10.236,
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
            name: "#35 Chain Turnbuckle V2",
            material: "ALUMINUM",
            bodyLength: 30.163,
            bodyFlats: 12.7,
            turnedDiameter: 13.716,
            rodDiameter: 7.938,
            nuts: 2,
            nutFlats: 12.7,
            nutThickness: 4.763,
            standoff: 0.794,
            neckDiameter: 12,
            neckThickness: 12,
            neckLength: 0.794,
            tabWidth: 8.84,
            tabThickness: 7.29,
            tabLength: 9.182,
            pinDiameter: 3.69
        }
    ],
    [
        ["REV", "TURNBUCKLE_25"],
        {
            kind: "turnbuckle",
            partNumber: "REV-21-2617",
            blackNuts: true,
            name: "#25 Chain Turnbuckle",
            material: "ALUMINUM",
            bodyLength: 31.75,
            bodyFlats: 9.525,
            turnedDiameter: 10.25,
            rodDiameter: 4.826,
            nuts: 1,
            nutFlats: 9.525,
            nutThickness: 3.175,
            standoff: 4.763,
            neckDiameter: 3.86,
            neckThickness: 3.86,
            neckLength: 0.794,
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
            blackNuts: true,
            name: "#35 Chain Turnbuckle",
            material: "STEEL",
            bodyLength: 38.1,
            bodyFlats: 9.525,
            turnedDiameter: 10.25,
            rodDiameter: 6,
            nuts: 1,
            nutFlats: 9.525,
            nutThickness: 3.175,
            standoff: 0.203,
            neckDiameter: 3.86,
            neckThickness: 3.86,
            neckLength: 1,
            tabWidth: 7.81,
            tabThickness: 7.46,
            tabLength: 8.668,
            pinDiameter: 3.496
        }
    ],
    [
        ["TTB", "TURNBUCKLE_25"],
        {
            kind: "turnbuckle",
            partNumber: "ELEV-DRIVE-007",
            name: "#25 Chain Tensioner",
            material: "STEEL",
            bodyLength: 25.4,
            bodyFlats: 9.525,
            rodDiameter: 6.35,
            nuts: 2,
            nutFlats: 9.525,
            nutThickness: 3.175,
            standoff: 0.794,
            neckDiameter: 9,
            neckThickness: 9,
            neckLength: 0.794,
            tabWidth: 6.35,
            tabThickness: 5.207,
            tabLength: 6.35,
            pinDiameter: 2.388
        }
    ]
]);

/** A Spartan's blocks: aluminum, as WCP's listed weights make them. */
export const SPARTAN_MATERIAL: Material = "ALUMINUM";

/**
 * Each tensioner's weight as its vendor publishes it, in grams, by part number: WCP's and The Thrifty Bot's store
 * listings, and REV's product pages' specifications. WCP-2027's listing gives 5 g, its store's placeholder: its parts
 * weigh more, so it has none.
 */
export const PUBLISHED_GRAMS: Record<string, number> = {
    "WCP-0051": 18,
    "WCP-0052": 38,
    "WCP-0247": 15,
    "WCP-0963": 29,
    "REV-21-2617": 14,
    "REV-21-3705": 33,
    "ELEV-DRIVE-007": 45
};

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

// Tensioner shows even for The Thrifty Bot's one, so it's plain which it is
export const TABLE = new LookupTable(COLUMNS, TENSIONERS.keys(), { alwaysShown: ["tensioner"] });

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
        const material = this.tensioner.kind === "spartan" ? SPARTAN_MATERIAL : this.tensioner.material;
        return partManifest(this.values, {
            name: this.name,
            vendor: VENDORS[this.key[0] as keyof typeof VENDORS].company,
            partNumber: this.tensioner.partNumber,
            material: material === "ALUMINUM" ? "Aluminum - 6061" : "Steel",
            mass: PUBLISHED_GRAMS[this.tensioner.partNumber] === undefined ? undefined : PUBLISHED_GRAMS[this.tensioner.partNumber]! / 1000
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

function color(rgb: Rgb): string {
    return "[" + rgb.map(number).join(", ") + "]";
}

function tensionerFields(key: Key, tensioner: Tensioner): string {
    const [vendor] = key;
    const grams = PUBLISHED_GRAMS[tensioner.partNumber];
    const common = {
        url: string(productUrl(key, tensioner)),
        ...(grams === undefined ? {} : { mass: `${number(grams)} * gram` }),
        name: string(tensioner.name),
        vendor: string(VENDORS[vendor as keyof typeof VENDORS].company),
        partNumber: string(tensioner.partNumber)
    };
    if (tensioner.kind === "spartan") {
        const { screw } = tensioner;
        return fsFields({
            kind: string("spartan"),
            ...Object.fromEntries(
                (
                    [
                        "length", "width", "cornerRadius", "base", "gap", "toothWidth", "toothHeight", "tipWidth", "tipHeight",
                        "toothDepth", "slot", "tabStart", "tabHeight", "holeDiameter", "holeSpacing"
                    ] as const
                ).map((field) => [field, mm(tensioner[field])])
            ),
            screw: `{ "vendor" : FastenerVendor.WCP, "size" : FastenerSize.${screw.size}, "head" : ScrewHead.SOCKET, "finish" : ScrewFinish.BLACK, "length" : ScrewLength.${screw.length} }`,
            nut: `{ "vendor" : FastenerVendor.MCMASTER, "size" : FastenerSize.${screw.size}, "nutType" : NutType.NYLOCK, "finish" : NutFinish.ZINC_PLATED }`,
            material: string(SPARTAN_MATERIAL),
            color: color(BLACK),
            ...common
        });
    }
    return fsFields({
        kind: string("turnbuckle"),
        ...Object.fromEntries(
            (
                [
                    "bodyLength", "bodyFlats", "rodDiameter", "nutFlats", "nutThickness", "standoff", "neckDiameter", "neckThickness",
                    "neckLength", "tabWidth", "tabThickness", "tabLength", "pinDiameter"
                ] as const
            ).map((field) => [field, mm(tensioner[field])])
        ),
        ...(tensioner.turnedDiameter === undefined ? {} : { turnedDiameter: mm(tensioner.turnedDiameter) }),
        nuts: String(tensioner.nuts),
        material: string(tensioner.material),
        color: color(BLACK),
        nutColor: color(tensioner.blackNuts ? BLACK : ZINC),
        ...common
    });
}

export const CONTENTS = [
    new Import("fasteners/fastenerTables.gen.fs"),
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

