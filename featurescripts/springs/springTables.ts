/**
 * Constant force springs, generated for FRCDesignApp: WCP's and AndyMark's, coiled with their free end pulled out as far
 * as asked (see springs.md). Run `npm run fs -- gen` after editing it. The Thrifty Bot's go with its elevator parts.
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

const SpringVendor = vendorEnum("SpringVendor", ["WCP", "ANDYMARK"]);
const SpringWidth = new Enum("SpringWidth", ["IN_1_2", "IN_5_8", "IN_3_4", "IN_1", "IN_1_1_4"], {
    IN_1_2: "1/2 in",
    IN_5_8: "5/8 in",
    IN_3_4: "3/4 in",
    IN_1: "1 in",
    IN_1_1_4: "1-1/4 in"
});

/** A spring, in inches: a strip coiled on itself, solid but for its middle. */
export interface Spring {
    partNumber: string;
    name: string;
    width: number;
    thickness: number;
    /** How far it pulls out */
    extension: number;
    coilOutside: number;
    coilInside: number;
    /** From its free end to its hole's center */
    holeAt: number;
}

const wcp = (partNumber: string, width: number, title: string, pounds: number): Spring => ({
    partNumber,
    name: `${title}" Width, ${pounds} lbs Constant Force Spring (48" Extension)`,
    width,
    thickness: 0.0095,
    extension: 48,
    coilOutside: 1.0196,
    coilInside: 0.67,
    holeAt: 0.375
});
const andymark = (partNumber: string, width: number, coilInside: number, coilOutside: number): Spring => ({
    partNumber,
    name: `${width} in. Wide 30 in. Long Constant Force Spring`,
    width,
    thickness: 0.008,
    extension: 30,
    coilOutside,
    coilInside,
    holeAt: 0.375 // TODO: assumed
});

export const SPRINGS = new KeyMap<Key, Spring>(keyOf, [
    [["WCP", "IN_1_2"], wcp("WCP-0438", 0.5, "0.50", 4)],
    [["WCP", "IN_3_4"], wcp("WCP-0439", 0.75, "0.75", 6)],
    [["WCP", "IN_1"], wcp("WCP-0440", 1, "1", 8)],
    [["WCP", "IN_1_1_4"], wcp("WCP-0441", 1.25, "1.25", 10)],
    // Its page's outside, 0.6 in, can't hold 30 in of strip: this is what its length and inside make
    [["ANDYMARK", "IN_1_2"], andymark("am-4666", 0.5, 0.588, 0.807)],
    [["ANDYMARK", "IN_5_8"], andymark("am-4657", 0.625, 0.61, 0.83)]
]);

/** The hole every one's free end has, for a #10 screw. */
const HOLE = 0.196;
/** How far the free end is out at least, to keep its hole clear of the coil. */
const SHORTEST = 0.75;

const propertiesOf = (key: Key, { name, partNumber }: Spring) => ({
    name,
    vendor: VENDORS[key[0] as VendorId].company,
    partNumber,
    url: productPage(key[0]!, partNumber)!
});

const INPUTS: Record<string, [string, Enum, string]> = {
    vendor: ["Vendor", SpringVendor, "WCP"],
    width: ["Width", SpringWidth, "IN_1_2"]
};
const LOOKUP = new LookupTable(Object.keys(INPUTS), SPRINGS.keys());

export const STUDIOS: Record<string, ConfiguredStudio> = {
    constantForceSpring: new ConfiguredStudio({
        name: "constantForceSpring",
        feature: "libraryConstantForceSpring",
        tab: "Constant force spring",
        inputs: [
            ...Object.entries(INPUTS).map(([id, [name, enumeration, fallback]]) => LOOKUP.input(listInput({ id, name, enumeration, default: fallback }))),
            new Input({ id: "extension", name: "Extension", parameter: "extension", kind: "quantity", default: "0.75 in", min: SHORTEST, max: 48, unit: "in" })
        ],
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** One configuration of the studio: its inputs' options, and the spring it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly part: Spring
    ) {}

    get name(): string {
        return this.part.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, { ...propertiesOf(this.key, this.part), material: "Stainless Steel" });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    constantForceSpring: new KeyMap(
        keyOf,
        SPRINGS.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUP.shown(key), key, part)])
    )
};

// Where the studio was last released: `fs release springs` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const CONTENTS = [
    SpringVendor,
    SpringWidth,
    new Code(
        `/** The constant force springs each vendor sells, by the feature's parameters in order. */\nexport const SPRINGS = ${nested(
            SPRINGS.items().map(([key, part]): [Key, string] => {
                const { width, thickness, extension, coilOutside, coilInside, holeAt } = part;
                return [
                    key,
                    fsFields({
                        ...Object.fromEntries(Object.entries({ width, thickness, extension, coilOutside, coilInside, holeAt }).map(([field, value]) => [field, inch(value)])),
                        hole: inch(HOLE),
                        ...Object.fromEntries(Object.entries(propertiesOf(key, part)).map(([field, value]) => [field, string(value)]))
                    })
                ];
            }),
            Object.values(INPUTS).map(([, enumeration]) => enumeration)
        )};`
    )
];

// FRCDesign's manifest

export const EXPORTS = {
    "springs.gen.json":
        jsonDumps(
            {
                source: "featurescripts/springs/springTables.ts",
                studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
                vendors: vendorsManifest(SpringVendor)
            },
            2
        ) + "\n"
};
