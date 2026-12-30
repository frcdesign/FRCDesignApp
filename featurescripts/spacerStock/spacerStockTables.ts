/**
 * AndyMark's hex spacer stock, generated for FRCDesignApp, cut to length (see spacerStock.md). Run `npm run fs -- gen` after
 * editing it.
 */

import { ConfiguredStudio, Input, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, type Key, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Enum, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId, VENDORS } from "../../fs/src/cli/vendors.ts";
import { dirname } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

const productPage = productPages(definitionFiles(), dirname(dirname(modulePath(import.meta.url))));

const SpacerStockVendor = vendorEnum("SpacerStockVendor", ["ANDYMARK"]);
const SpacerStockColor = new Enum("SpacerStockColor", ["SILVER", "RED", "GREEN", "PURPLE"], {
    SILVER: "Silver",
    RED: "Red",
    GREEN: "Green",
    PURPLE: "Purple"
});

/** How long the stock each is cut from comes, in inches. */
export const STOCK_LENGTH = 36;

/** A color of stock. */
export interface Stock {
    partNumber: string;
    name: string;
}

const STOCK = new KeyMap<Key, Stock>(
    keyOf,
    Object.entries({ SILVER: "am-3896-3", RED: "am-3896-3_red", GREEN: "am-3896-3_green", PURPLE: "am-3896-3_purple" }).map(
        ([color, partNumber]): [Key, Stock] => [["ANDYMARK", color], { partNumber, name: `0.5 in. Hex Aluminum Spacer Stock, ${SpacerStockColor.names![color]}` }]
    )
);

const propertiesOf = (key: Key, { name, partNumber }: Stock) => ({
    name,
    vendor: VENDORS[key[0] as VendorId].company,
    partNumber,
    url: productPage(key[0]!, partNumber)!
});

const INPUTS: Record<string, [string, Enum, string]> = {
    vendor: ["Vendor", SpacerStockVendor, "ANDYMARK"],
    color: ["Color", SpacerStockColor, "SILVER"]
};
const LOOKUP = new LookupTable(Object.keys(INPUTS), STOCK.keys());

export const STUDIOS: Record<string, ConfiguredStudio> = {
    spacerStock: new ConfiguredStudio({
        name: "spacerStock",
        feature: "librarySpacerStock",
        tab: "Spacer stock",
        inputs: [
            ...Object.entries(INPUTS).map(([id, [name, enumeration, fallback]]) => LOOKUP.input(listInput({ id, name, enumeration, default: fallback }))),
            new Input({ id: "length", name: "Length", parameter: "length", kind: "quantity", default: "1 in", min: 0.01, max: STOCK_LENGTH, unit: "in" })
        ],
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** One configuration of the studio: its inputs' options, and the stock it cuts. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly part: Stock
    ) {}

    get name(): string {
        return this.part.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, { ...propertiesOf(this.key, this.part), material: "Aluminum - 6005A" });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    spacerStock: new KeyMap(
        keyOf,
        STOCK.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUP.shown(key), key, part)])
    )
};

// Where the studio was last released: `fs release spacerStock` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const CONTENTS = [
    SpacerStockVendor,
    SpacerStockColor,
    new Code(
        `/** The spacer stock each vendor sells, by the feature's parameters in order. */\nexport const SPACER_STOCK = ${nested(
            STOCK.items().map(([key, part]): [Key, string] => [
                key,
                fsFields(Object.fromEntries(Object.entries(propertiesOf(key, part)).map(([field, value]) => [field, string(value)])))
            ]),
            Object.values(INPUTS).map(([, enumeration]) => enumeration)
        )};`
    )
];

// FRCDesign's manifest

export const EXPORTS = {
    "spacerStock.gen.json":
        jsonDumps(
            {
                source: "featurescripts/spacerStock/spacerStockTables.ts",
                studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
                vendors: vendorsManifest(SpacerStockVendor)
            },
            2
        ) + "\n"
};
