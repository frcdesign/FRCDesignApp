/**
 * WCP's output shafts, their ends turned and drilled, and The Thrifty Bot's and WCP's bumper foam, cut to length, generated
 * for FRCDesignApp (see shaftsAndFoam.md). Run `npm run fs -- gen` after editing it.
 */

import { ConfiguredStudio, Input, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, type Key, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Enum, inch, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId, VENDORS } from "../../fs/src/cli/vendors.ts";
import { dirname } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

const productPage = productPages(definitionFiles(), dirname(dirname(modulePath(import.meta.url))));

const OutputShaftVendor = vendorEnum("OutputShaftVendor", ["WCP"]);
const OutputShaftEnd = new Enum("OutputShaftEnd", ["HEX", "ROUND"], { HEX: "Hex", ROUND: "1/2 in round" });
const OutputShaftLength = new Enum("OutputShaftLength", ["IN_4", "IN_6", "IN_8"], { IN_4: "4 in", IN_6: "6 in", IN_8: "8 in" });
const LiveAxleVendor = vendorEnum("LiveAxleVendor", ["WCP"]);
const LiveAxleLength = new Enum("LiveAxleLength", ["IN_1_25", "IN_3"], { IN_1_25: "1-1/4 in", IN_3: "3 in" });
const BumperFoamVendor = vendorEnum("BumperFoamVendor", ["THRIFTYBOT", "WCP"]);

interface Part {
    partNumber: string;
    name: string;
    /** In inches */
    dimensions: Record<string, number>;
}

const shaft = (inches: number, end: string, partNumber: string): [Key, Part] => [
    ["WCP", end, `IN_${inches}`],
    {
        partNumber,
        name: `${inches}" Long x 1/2" Rounded Hex Shaft (${end === "ROUND" ? '1/2" Round, ' : ""}1/2" Snapring Groove)`,
        dimensions: { length: inches, turned: end === "ROUND" ? 0.4375 : 0.125 }
    }
];
const OUTPUT_SHAFTS = [
    shaft(4, "HEX", "WCP-1367"),
    shaft(6, "HEX", "WCP-1368"),
    shaft(8, "HEX", "WCP-1369"),
    shaft(4, "ROUND", "WCP-1504"),
    shaft(6, "ROUND", "WCP-1505"),
    shaft(8, "ROUND", "WCP-1506")
];

/** `length` is from under its flange to its end, and `tapped` how deep it's drilled for its thread, where that isn't right through. */
const LIVE_AXLE_INSERTS: [Key, Part][] = [
    [["WCP", "IN_1_25"], { partNumber: "WCP-1397", name: '1-1/4" Long x 1/2" Hex OD Live Axle Insert', dimensions: { length: 1.4375 } }],
    [["WCP", "IN_3"], { partNumber: "WCP-1396", name: '3" Long x 1/2" Hex OD Live Axle Insert', dimensions: { length: 3.0625, tapped: 0.75 } }]
];

/** How long the foam comes, in inches. */
export const FOAM_LENGTH = 36;
const BUMPER_FOAM: [Key, Part][] = [
    [["THRIFTYBOT"], { partNumber: "TTB-0326", name: 'Thrifty Bumper Foam - 3lb Cross-Linked XPE (3" x 4.5")', dimensions: { thickness: 3, height: 4.5 } }],
    [["WCP"], { partNumber: "WCP-2497", name: 'Sharp Corner Crosslinked Polyethylene Bumper Foam (3lb, 2.5" x 5" x 36")', dimensions: { thickness: 2.5, height: 5 } }]
];

interface StudioSpec {
    feature: string;
    tab: string;
    material: string;
    constant: string;
    doc: string;
    parts: KeyMap<Key, Part>;
    inputs: Record<string, [string, Enum, string]>;
    lengths?: Input;
}
const SPECS: Record<string, StudioSpec> = {
    outputShaft: {
        feature: "libraryOutputShaft",
        tab: "Output shaft",
        material: "Aluminum - 7075",
        constant: "OUTPUT_SHAFTS",
        doc: "The output shafts each vendor sells",
        parts: new KeyMap(keyOf, OUTPUT_SHAFTS),
        inputs: {
            vendor: ["Vendor", OutputShaftVendor, "WCP"],
            end: ["End", OutputShaftEnd, "HEX"],
            length: ["Length", OutputShaftLength, "IN_4"]
        }
    },
    liveAxleInsert: {
        feature: "libraryLiveAxleInsert",
        tab: "Live axle insert",
        material: "Aluminum - 7075",
        constant: "LIVE_AXLE_INSERTS",
        doc: "The live axle inserts each vendor sells",
        parts: new KeyMap(keyOf, LIVE_AXLE_INSERTS),
        inputs: { vendor: ["Vendor", LiveAxleVendor, "WCP"], length: ["Length", LiveAxleLength, "IN_1_25"] }
    },
    bumperFoam: {
        feature: "libraryBumperFoam",
        tab: "Bumper foam",
        material: "Cross-linked polyethylene foam",
        constant: "BUMPER_FOAM",
        doc: "The bumper foam each vendor sells",
        parts: new KeyMap(keyOf, BUMPER_FOAM),
        inputs: { vendor: ["Vendor", BumperFoamVendor, "THRIFTYBOT"] },
        lengths: new Input({ id: "length", name: "Length", parameter: "length", kind: "quantity", default: "30 in", min: 0.1, max: FOAM_LENGTH, unit: "in" })
    }
};
const LOOKUPS = Object.fromEntries(Object.entries(SPECS).map(([name, { inputs, parts }]) => [name, new LookupTable(Object.keys(inputs), parts.keys())]));

const propertiesOf = (key: Key, { name, partNumber }: Part) => ({
    name,
    vendor: VENDORS[key[0] as VendorId].company,
    partNumber,
    url: productPage(key[0]!, partNumber)!
});

export const STUDIOS: Record<string, ConfiguredStudio> = Object.fromEntries(
    Object.entries(SPECS).map(([name, { feature, tab, inputs, lengths }]) => [
        name,
        new ConfiguredStudio({
            name,
            feature,
            tab,
            inputs: [
                ...Object.entries(inputs).map(([id, [label, enumeration, fallback]]) =>
                    LOOKUPS[name]!.input(listInput({ id, name: label, enumeration, default: fallback }))
                ),
                ...(lengths ? [lengths] : [])
            ],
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
        readonly part: Part,
        readonly material: string
    ) {}

    get name(): string {
        return this.part.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, { ...propertiesOf(this.key, this.part), material: this.material });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = Object.fromEntries(
    Object.entries(SPECS).map(([name, { parts, material }]) => [
        name,
        new KeyMap(
            keyOf,
            parts.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUPS[name]!.shown(key), key, part, material)])
        )
    ])
);

// Where each studio was last released: `fs release shaftsAndFoam` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const CONTENTS = [
    OutputShaftVendor,
    OutputShaftEnd,
    OutputShaftLength,
    LiveAxleVendor,
    LiveAxleLength,
    BumperFoamVendor,
    ...Object.values(SPECS).map(
        ({ constant, doc, parts, inputs }) =>
            new Code(
                `/** ${doc}, by the feature's parameters in order. */\nexport const ${constant} = ${nested(
                    parts.items().map(([key, part]): [Key, string] => [
                        key,
                        fsFields({
                            ...Object.fromEntries(Object.entries(part.dimensions).map(([field, value]) => [field, inch(value)])),
                            ...Object.fromEntries(Object.entries(propertiesOf(key, part)).map(([field, value]) => [field, string(value)]))
                        })
                    ]),
                    Object.values(inputs).map(([, enumeration]) => enumeration)
                )};`
            )
    )
];

// FRCDesign's manifest

export const EXPORTS = {
    "shaftsAndFoam.gen.json":
        jsonDumps(
            {
                source: "featurescripts/shaftsAndFoam/shaftsAndFoamTables.ts",
                studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
                vendors: vendorsManifest(BumperFoamVendor)
            },
            2
        ) + "\n"
};
