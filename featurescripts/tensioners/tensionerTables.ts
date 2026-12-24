/**
 * Chain tensioners, generated for FRCDesignApp: WCP's Spartan tensioners and the turnbuckles WCP, REV and The Thrifty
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
export const TensionerType = new Enum("TensionerType", ["SPARTAN_25", "SPARTAN_35", "TURNBUCKLE_25", "MINI_TURNBUCKLE_25", "TURNBUCKLE_35"], {
    SPARTAN_25: "#25 Spartan",
    SPARTAN_35: "#35 Spartan",
    TURNBUCKLE_25: "#25 Turnbuckle",
    MINI_TURNBUCKLE_25: "#25 Mini Turnbuckle",
    TURNBUCKLE_35: "#35 Turnbuckle"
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

export type Tensioner = Spartan | Turnbuckle;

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
    // Lengths, but for these
    const { kind, partNumber, name, material, grams, ...rest } = tensioner;
    const dimensions = Object.entries(rest).map(([field, value]): [string, string] => {
        if (typeof value === "string") return [field, string(value)];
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

