/**
 * WCP's gear racks, generated for FRCDesignApp, whole or cut to length (see gearRacks.md). Run `npm run fs -- gen` after
 * editing it.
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

const GearRackVendor = vendorEnum("GearRackVendor", ["WCP"]);
const GearRackPitch = new Enum("GearRackPitch", ["DP_20", "DP_10"], { DP_20: "20 DP", DP_10: "10 DP" });

/** How long both come, in inches. Every part of a tooth at each end is half a gap, so racks butt together. */
export const FULL_LENGTH = 35.5;

/** A rack: how many teeth it has, and its teeth's sizes from its pitch line, in inches, and pressure angle, in degrees. */
export interface Rack {
    partNumber: string;
    name: string;
    teeth: number;
    pressureAngle: number;
    addendum: number;
    dedendum: number;
}

const RACKS = new KeyMap<Key, Rack>(keyOf, [
    [
        ["WCP", "DP_20"],
        { partNumber: "WCP-0291", name: '20DP Gear Rack (35.5" L, #10-32 Clearance)', teeth: 226, pressureAngle: 14.5, addendum: 0.05, dedendum: 0.062 }
    ],
    [
        ["WCP", "DP_10"],
        { partNumber: "WCP-0543", name: '10DP Gear Rack (35.5" L, #10-32 Clearance)', teeth: 113, pressureAngle: 20, addendum: 0.1, dedendum: 0.12 }
    ]
]);

const propertiesOf = (key: Key, { name, partNumber }: Rack) => ({
    name,
    vendor: VENDORS[key[0] as VendorId].company,
    partNumber,
    url: productPage(key[0]!, partNumber)!
});

const INPUTS: Record<string, [string, Enum, string]> = {
    vendor: ["Vendor", GearRackVendor, "WCP"],
    pitch: ["Pitch", GearRackPitch, "DP_20"]
};
const LOOKUP = new LookupTable(Object.keys(INPUTS), RACKS.keys());

export const STUDIOS: Record<string, ConfiguredStudio> = {
    gearRack: new ConfiguredStudio({
        name: "gearRack",
        feature: "libraryGearRack",
        tab: "Gear rack",
        inputs: [
            ...Object.entries(INPUTS).map(([id, [name, enumeration, fallback]]) => LOOKUP.input(listInput({ id, name, enumeration, default: fallback }))),
            new Input({ id: "length", name: "Length", parameter: "length", kind: "quantity", default: `${FULL_LENGTH} in`, min: 0.5, max: FULL_LENGTH, unit: "in" })
        ],
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** One configuration of the studio: its inputs' options, and the rack it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly part: Rack
    ) {}

    get name(): string {
        return this.part.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, { ...propertiesOf(this.key, this.part), material: "Aluminum - 6061" });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    gearRack: new KeyMap(
        keyOf,
        RACKS.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUP.shown(key), key, part)])
    )
};

// Where the studio was last released: `fs release gearRacks` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const CONTENTS = [
    GearRackVendor,
    GearRackPitch,
    new Code(
        `/** The gear racks each vendor sells, by the feature's parameters in order. */\nexport const GEAR_RACKS = ${nested(
            RACKS.items().map(([key, part]): [Key, string] => {
                const { name, vendor, partNumber, url } = propertiesOf(key, part);
                return [
                    key,
                    fsFields({
                        teeth: String(part.teeth),
                        pressureAngle: `${part.pressureAngle} * degree`,
                        addendum: inch(part.addendum),
                        dedendum: inch(part.dedendum),
                        url: string(url),
                        name: string(name),
                        vendor: string(vendor),
                        partNumber: string(partNumber)
                    })
                ];
            }),
            Object.values(INPUTS).map(([, enumeration]) => enumeration)
        )};\n\n/** How long every rack comes. */\nexport const FULL_RACK_LENGTH = ${inch(FULL_LENGTH)};`
    )
];

// FRCDesign's manifest

export const EXPORTS = {
    "gearRacks.gen.json":
        jsonDumps(
            {
                source: "featurescripts/gearRacks/gearRackTables.ts",
                studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
                vendors: vendorsManifest(GearRackVendor)
            },
            2
        ) + "\n"
};
