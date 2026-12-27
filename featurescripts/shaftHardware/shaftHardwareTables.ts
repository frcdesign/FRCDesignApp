/**
 * Shaft hardware, generated for FRCDesignApp: the hubs, shaft collars, spacers and blocks that go on or in a shaft,
 * from their vendors' drawings (see shaftHardware.md). So far it's what WCP sells for HXL, its 1-1/8 in. hex tube.
 *
 * Every studio asks Vendor first, then what tells its parts apart, offering only what that vendor sells
 * (`LookupTable`).
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, inch, mm, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, VENDORS } from "../../fs/src/cli/vendors.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const ShaftHardwareVendor = vendorEnum("ShaftHardwareVendor", ["WCP"]);

export const HubType = new Enum("HubType", ["MOTIONX", "ROLLER", "ROLLER_SLEEVE"], {
    MOTIONX: "MotionX hub",
    ROLLER: "Roller hub",
    ROLLER_SLEEVE: "Roller sleeve"
});
export const HubBore = new Enum("HubBore", ["HEX_1_2", "HXL", "ROUND_0_159", "ROUND_7_8", "ROUND_1_1_8"], {
    HEX_1_2: "1/2 in hex",
    HXL: "HXL",
    ROUND_0_159: "0.159 in round",
    ROUND_7_8: "7/8 in bearing",
    ROUND_1_1_8: "1-1/8 in bearing"
});
export const HubOutside = new Enum("HubOutside", ["HXL", "HEX_1", "ROUND_1_1_2"], {
    HXL: "HXL",
    HEX_1: "1 in hex",
    ROUND_1_1_2: "1-1/2 in round"
});
export const HubHoles = new Enum("HubHoles", ["TAPPED", "CLEARANCE", "NONE"], {
    TAPPED: "#10-32 tapped",
    CLEARANCE: "#10 clearance",
    NONE: "None"
});
export const CollarBore = new Enum("CollarBore", ["HXL"], { HXL: "HXL" });
export const CollarOutside = new Enum("CollarOutside", ["OD_2", "OD_2_1_2"], { OD_2: "2 in", OD_2_1_2: "2-1/2 in" });
export const SpacerBore = new Enum("SpacerBore", ["HXL"], { HXL: "HXL" });
export const SpacerOutside = new Enum("SpacerOutside", ["OD_35MM", "OD_2_1_2"], { OD_35MM: "35 mm", OD_2_1_2: "2-1/2 in" });
export const SpacerWidth = new Enum("SpacerWidth", ["IN_1_32", "IN_1_16", "IN_1_8", "IN_1_4", "IN_1_2"], {
    IN_1_32: "1/32 in",
    IN_1_16: "1/16 in",
    IN_1_8: "1/8 in",
    IN_1_4: "1/4 in",
    IN_1_2: "1/2 in"
});
export const ShaftBlockType = new Enum("ShaftBlockType", ["MOTION_BLOCK", "TUBE_MOUNT"], {
    MOTION_BLOCK: "Motion block",
    TUBE_MOUNT: "Box tube mount"
});
export const ShaftBlockBore = new Enum("ShaftBlockBore", ["HXL"], { HXL: "HXL" });

export type Material = "ALUMINUM" | "ALUMINUM_7075" | "SLS_PLASTIC";
/** `core/robotProperties.fs`'s names. */
const MATERIAL_NAMES: Record<Material, string> = {
    ALUMINUM: "Aluminum - 6061",
    ALUMINUM_7075: "Aluminum - 7075",
    SLS_PLASTIC: "Plastic - SLS"
};

/** #10 holes along a part's axis: the diameter of the circle they're on, and where on it, in degrees. */
export interface Holes {
    circle: number;
    angles: readonly number[];
    tapped: boolean;
}

/** One part: its properties, and its dimensions in inches. */
export interface Part {
    partNumber: string;
    name: string;
    material: Material;
    dimensions: Readonly<Record<string, number>>;
    holes?: readonly Holes[];
}

/** (vendor, ...the studio's other choices) */
export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");
const table = (entries: [Key, Part][]): KeyMap<Key, Part> => new KeyMap<Key, Part>(keyOf, entries);

// The MotionX pattern's holes that WCP's HXL parts share: three on each side of the HXL's corners
const MOTIONX_ANGLES = [60, 90, 120, 240, 270, 300];

/** A MotionX hub: a 2-1/2 in. flange, and a boss 1/2 in. long (Web-HexTube MotionX Hubs.pdf). */
function motionXHub(partNumber: string, name: string, width: number, tapped: boolean, bore?: number): Part {
    return {
        partNumber,
        name: `${name} MotionX Hub (Aluminum, #10-32 ${tapped ? "Tapped" : "Clearance"})`,
        material: "ALUMINUM_7075",
        dimensions: { ...(bore ? { bore } : {}), flangeDiameter: 2.5, flangeWidth: width, length: 0.5, slotWidth: 0.214 },
        holes: [{ circle: 2, angles: [0, ...MOTIONX_ANGLES, 180], tapped }]
    };
}

/** A roller hub's flange, and its raised ring which a bearing's inner race sits on (Web-WCP-2095.pdf, Web-WCP-2097.pdf). */
const ROLLER_HUB = { bore: 0.502, flangeWidth: 0.062, length: 0.438, ringInside: 0.63, ringOutside: 0.75, ringHeight: 0.063 };
/** Where WCP names only "aluminum", or nothing, it's taken as 6061. */
const ROLLER_ALUMINUM: Material = "ALUMINUM"; // TODO: assumed

const HUBS = table([
    [["WCP", "MOTIONX", "ROUND_0_159", "HXL", "CLEARANCE"], motionXHub("WCP-2011", '.159" ID x HXL OD', 0.125, false, 0.159)],
    [["WCP", "MOTIONX", "HEX_1_2", "HXL", "CLEARANCE"], motionXHub("WCP-2012", '1/2" Hex ID x HXL OD', 0.125, false, 0.5)],
    [["WCP", "MOTIONX", "HEX_1_2", "HXL", "TAPPED"], motionXHub("WCP-2013", '1/2" Hex ID x HXL OD', 0.25, true, 0.5)],
    [["WCP", "MOTIONX", "HEX_1_2", "HEX_1", "TAPPED"], motionXHub("WCP-2014", '1/2" Hex ID x 1" Hex OD', 0.25, true, 0.5)],
    [["WCP", "MOTIONX", "HXL", "ROUND_1_1_2", "TAPPED"], motionXHub("WCP-2015", 'HXL Bore x 1-1/2" OD', 0.25, true)],
    [
        ["WCP", "ROLLER", "HEX_1_2", "HXL", "TAPPED"],
        {
            partNumber: "WCP-2095",
            name: '1/2" Hex ID x HXL OD Aluminum Roller Hub',
            material: ROLLER_ALUMINUM,
            dimensions: { flangeDiameter: 1.377, ...ROLLER_HUB, counterboreDiameter: 0.316, counterboreDepth: 0.19 },
            holes: [
                { circle: 0.875, angles: [0, 180], tapped: true },
                { circle: 0.875, angles: [60, 120, 240, 300], tapped: false }
            ]
        }
    ],
    [
        ["WCP", "ROLLER", "HEX_1_2", "HEX_1", "NONE"],
        {
            partNumber: "WCP-2097",
            name: '1/2" Hex ID x 1" Hex OD Aluminum Roller Hub',
            material: ROLLER_ALUMINUM,
            dimensions: { flangeDiameter: 1.249, ...ROLLER_HUB }
        }
    ],
    [
        ["WCP", "ROLLER_SLEEVE", "ROUND_7_8", "HEX_1", "TAPPED"],
        {
            partNumber: "WCP-2099",
            name: '7/8" ID x 1" Hex OD Aluminum Roller Sleeve',
            material: ROLLER_ALUMINUM,
            dimensions: {
                flangeDiameter: 1.377,
                flangeWidth: 0.25,
                length: 0.438,
                recessDiameter: 1.01,
                recessDepth: 0.063,
                seatDiameter: 0.875,
                seatDepth: 0.219,
                bore: 0.635,
                sideHoleDepth: 0.25
            }
        }
    ],
    [
        ["WCP", "ROLLER_SLEEVE", "ROUND_1_1_8", "HEX_1", "TAPPED"],
        {
            partNumber: "WCP-2100",
            name: '1-1/8" ID x 1" Hex OD Aluminum Roller Sleeve',
            material: ROLLER_ALUMINUM,
            dimensions: {
                flangeDiameter: 1.377,
                flangeWidth: 0.375,
                length: 0.438,
                recessDiameter: 1.25,
                recessDepth: 0.063,
                seatDiameter: 1.125,
                seatDepth: 0.25,
                bore: 0.635,
                sideHoleDepth: 0.25
            }
        }
    ]
]);

/** A split clamping collar: two halves, held together by a #10 screw each side (Web-WCP-2207.pdf, Web-WCP-2208.pdf). */
function collar(partNumber: string, od: string, outside: number, screwSpacing: number, holes: Holes): Part {
    return {
        partNumber,
        name: `HXL Bore x ${od}" OD Clamping Shaft Collar (Split)`,
        material: "ALUMINUM", // TODO: assumed
        dimensions: {
            outside,
            width: 0.5,
            gap: 0.063,
            screwSpacing,
            screwDiameter: 0.19,
            counterboreDiameter: 0.196,
            counterboreDepth: 0.063,
            // TODO: assumed: its drawing leaves out where its screws go in and come out
            screwHeadDiameter: 0.33,
            screwHeadEnd: 0.44,
            screwKey: 5 / 32,
            screwEnd: 0.35,
            screwHoleDiameter: 0.159
        },
        holes: [holes]
    };
}

const COLLARS = table([
    [["WCP", "HXL", "OD_2"], collar("WCP-2207", "2", 2, 1.5, { circle: 1.5, angles: [90, 270], tapped: true })],
    [["WCP", "HXL", "OD_2_1_2"], collar("WCP-2208", "2-1/2", 2.5, 2, { circle: 2, angles: MOTIONX_ANGLES, tapped: true })]
]);

const SPACER_WIDTHS: Record<string, [string, number]> = {
    IN_1_32: ["1/32", 1 / 32],
    IN_1_16: ["1/16", 1 / 16],
    IN_1_8: ["1/8", 1 / 8],
    IN_1_4: ["1/4", 1 / 4],
    IN_1_2: ["1/2", 1 / 2]
};

function spacers(first: number, outside: string, title: string, diameter: number, holes?: Holes): [Key, Part][] {
    return Object.entries(SPACER_WIDTHS).map(([id, [label, width]], index): [Key, Part] => [
        ["WCP", "HXL", outside, id],
        {
            partNumber: `WCP-${first + index}`,
            name: `${label}" WD x HXL Bore x ${title}`,
            material: "SLS_PLASTIC", // TODO: assumed
            dimensions: { outside: diameter, width },
            ...(holes ? { holes: [holes] } : {})
        }
    ]);
}

const SPACERS = table([
    ...spacers(2186, "OD_35MM", "35mm OD Spacer", 35 / 25.4),
    // TODO: assumed: its holes are where WCP's 2-1/2 in. HXL collar has them
    ...spacers(2191, "OD_2_1_2", '2-1/2" OD MotionX Spacer', 2.5, { circle: 2, angles: MOTIONX_ANGLES, tapped: false })
]);

const BLOCKS = table([
    [
        ["WCP", "MOTION_BLOCK", "HXL"],
        {
            partNumber: "WCP-2023",
            name: '2" HXL Bore Motion Block (Centered)',
            material: "ALUMINUM", // TODO: assumed
            // Web-WCP-2023.pdf, and the bearing recess's depth from WCP's docs
            dimensions: {
                width: 2,
                height: 2.75,
                thickness: 0.25,
                padHeight: 0.125,
                tubeHeight: 2.005,
                padGap: 1.005,
                recessDiameter: 1.38,
                recessDepth: 0.0625
            },
            holes: [{ circle: 2, angles: MOTIONX_ANGLES, tapped: true }]
        }
    ],
    [
        ["WCP", "TUBE_MOUNT", "HXL"],
        {
            partNumber: "WCP-2392",
            name: 'HXL Bore to 2" x 1" x 0.125" Box Tube (#10-32 Tapped)',
            material: "ALUMINUM", // TODO: assumed
            // Web-WCP-2392.pdf
            dimensions: { width: 2, thickness: 1, boreHeight: 1, plugWidth: 1.74, plugThickness: 0.74, plugLength: 1.25 },
            holes: [{ circle: 1.5, angles: [30, 90, 150, 210, 270, 330], tapped: true }]
        }
    ]
]);

export const productUrl = (partNumber: string): string => `https://wcproducts.com/products/${partNumber.toLowerCase()}`;

// Studios

interface StudioSpec {
    feature: string;
    tab: string;
    parts: KeyMap<Key, Part>;
    /** Each choice's label, enum and default, in the order of the parts' keys. */
    inputs: Readonly<Record<string, readonly [string, Enum, string]>>;
}

const VENDOR_INPUT = ["Vendor", ShaftHardwareVendor, "WCP"] as const;

const SPECS: Record<string, StudioSpec> = {
    hub: {
        feature: "libraryShaftHub",
        tab: "Hub",
        parts: HUBS,
        inputs: {
            vendor: VENDOR_INPUT,
            hubType: ["Type", HubType, "MOTIONX"],
            bore: ["Bore", HubBore, "HEX_1_2"],
            outside: ["Outside", HubOutside, "HXL"],
            holes: ["Holes", HubHoles, "TAPPED"]
        }
    },
    collar: {
        feature: "libraryShaftCollar",
        tab: "Shaft collar",
        parts: COLLARS,
        inputs: { vendor: VENDOR_INPUT, bore: ["Bore", CollarBore, "HXL"], outside: ["Outside", CollarOutside, "OD_2"] }
    },
    spacer: {
        feature: "libraryShaftSpacer",
        tab: "Shaft spacer",
        parts: SPACERS,
        inputs: {
            vendor: VENDOR_INPUT,
            bore: ["Bore", SpacerBore, "HXL"],
            outside: ["Outside", SpacerOutside, "OD_35MM"],
            width: ["Width", SpacerWidth, "IN_1_8"]
        }
    },
    block: {
        feature: "libraryShaftBlock",
        tab: "Shaft block",
        parts: BLOCKS,
        inputs: { vendor: VENDOR_INPUT, blockType: ["Type", ShaftBlockType, "MOTION_BLOCK"], bore: ["Bore", ShaftBlockBore, "HXL"] }
    }
};

const LOOKUPS = Object.fromEntries(
    Object.entries(SPECS).map(([name, { inputs, parts }]) => [name, new LookupTable(Object.keys(inputs), parts.keys())])
);

export const STUDIOS: Record<string, ConfiguredStudio> = Object.fromEntries(
    Object.entries(SPECS).map(([name, { feature, tab, inputs }]) => [
        name,
        new ConfiguredStudio({
            name,
            feature,
            tab,
            inputs: Object.entries(inputs).map(([id, [label, enumeration, fallback]]) =>
                LOOKUPS[name]!.input(listInput({ id, name: label, enumeration, default: fallback }))
            ),
            mateConnector: "mateConnector",
            topMateConnector: "topMateConnector",
            bottomMateConnector: "bottomMateConnector"
        })
    ])
);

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
        return partManifest(this.values, {
            name: this.name,
            vendor: VENDORS[this.key[0] as keyof typeof VENDORS].company,
            partNumber: this.part.partNumber,
            material: MATERIAL_NAMES[this.part.material],
            url: productUrl(this.part.partNumber)
        });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = Object.fromEntries(
    Object.entries(SPECS).map(([name, { parts }]) => [
        name,
        new KeyMap(
            keyOf,
            parts.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUPS[name]!.shown(key), key, part)])
        )
    ])
);

// Where each studio was last released: `fs release shaftHardware` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const holesFields = ({ circle, angles, tapped }: Holes): string =>
    `{ "circle" : ${inch(circle)}, "angles" : [${angles.join(", ")}], "tapped" : ${tapped} }`;

function partFields(key: Key, { partNumber, name, material, dimensions, holes }: Part): string {
    const lengths = Object.entries(dimensions).map(([field, value]): [string, string] => [
        field,
        value === 35 / 25.4 ? mm(35) : inch(value)
    ]);
    return fsFields({
        ...Object.fromEntries(lengths),
        holes: `[${(holes ?? []).map(holesFields).join(", ")}]`,
        material: string(material),
        url: string(productUrl(partNumber)),
        name: string(name),
        vendor: string(VENDORS[key[0] as keyof typeof VENDORS].company),
        partNumber: string(partNumber)
    });
}

function partsTable(constant: string, doc: string, name: string): Code {
    const { parts, inputs } = SPECS[name]!;
    const entries = parts.items().map(([key, part]): [Key, string] => [key, partFields(key, part)]);
    const enums = Object.values(inputs).map(([, enumeration]) => enumeration);
    return new Code(`/** ${doc} */\nexport const ${constant} = ${nested(entries, enums)};`);
}

export const CONTENTS = [
    ShaftHardwareVendor,
    HubType,
    HubBore,
    HubOutside,
    HubHoles,
    CollarBore,
    CollarOutside,
    SpacerBore,
    SpacerOutside,
    SpacerWidth,
    ShaftBlockType,
    ShaftBlockBore,
    partsTable("SHAFT_HUBS", "The hubs each vendor sells, by the hub feature's parameters in order.", "hub"),
    partsTable("SHAFT_COLLARS", "The shaft collars each vendor sells, by the collar feature's parameters in order.", "collar"),
    partsTable("SHAFT_SPACERS", "The shaft spacers each vendor sells, by the spacer feature's parameters in order.", "spacer"),
    partsTable("SHAFT_BLOCKS", "The shaft blocks each vendor sells, by the block feature's parameters in order.", "block")
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studios and records. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/shaftHardware/shaftHardwareTables.ts",
        studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
        vendors: vendorsManifest(ShaftHardwareVendor)
    };
}

export const EXPORTS = { "shaftHardware.gen.json": jsonDumps(manifest(), 2) + "\n" };
