/**
 * 80/20's 10 series corner brackets, for its 1 in T-slot extrusion, generated for FRCDesignApp (see tslotBrackets.md). Run
 * `npm run fs -- gen` after editing it.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, type Key, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, number, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId, VENDORS } from "../../fs/src/cli/vendors.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

const TSlotBracketVendor = vendorEnum("TSlotBracketVendor", ["EIGHTY_TWENTY"]);

export type BracketType = "GUSSET" | "INSIDE_CORNER";
export const TSlotBracketType = new Enum("TSlotBracketType", ["GUSSET", "INSIDE_CORNER"], { GUSSET: "Gusset", INSIDE_CORNER: "Inside corner" });

/** How many extrusions wide a bracket is, and how many its legs reach along each of the two it joins. */
type Size = readonly [width: number, leg: number, otherLeg: number];
const SIZES: Size[] = [
    [1, 1, 1],
    [1, 2, 1],
    [1, 2, 2],
    [1, 3, 3],
    [2, 1, 1],
    [2, 2, 1],
    [2, 2, 2],
    [2, 3, 3],
    [3, 1, 1],
    [3, 2, 2],
    [3, 3, 3]
];
const idOf = (size: Size): string => `SIZE_${size.join("X")}`;
export const TSlotBracketSize = new Enum(
    "TSlotBracketSize",
    SIZES.map(idOf),
    Object.fromEntries(SIZES.map((size) => [idOf(size), `${size.join(" x ")} in`]))
);

/** A bracket. */
export interface Bracket {
    partNumber: string;
    name: string;
    type: BracketType;
    size: Size;
    /** What 80/20's page says it weighs, in pounds, where that's been read */
    weight?: number;
}

const BRACKETS = new KeyMap<Key, Bracket>(
    keyOf,
    (
        [
            ["GUSSET", [1, 1, 1], "4132", 0.035],
            ["GUSSET", [1, 2, 2], "4136", 0.078],
            ["GUSSET", [2, 1, 1], "4134", 0.077],
            ["GUSSET", [2, 2, 2], "4138", 0.17],
            ["INSIDE_CORNER", [1, 1, 1], "4119", 0.025],
            ["INSIDE_CORNER", [1, 2, 1], "4176", 0.039],
            ["INSIDE_CORNER", [1, 2, 2], "4115"],
            ["INSIDE_CORNER", [1, 3, 3], "4013", 0.083],
            ["INSIDE_CORNER", [2, 1, 1], "4113"],
            ["INSIDE_CORNER", [2, 2, 1], "4175", 0.085],
            ["INSIDE_CORNER", [2, 2, 2], "4114"],
            ["INSIDE_CORNER", [2, 3, 3], "4014", 0.177],
            ["INSIDE_CORNER", [3, 1, 1], "4015", 0.083],
            ["INSIDE_CORNER", [3, 2, 2], "4016", 0.178],
            ["INSIDE_CORNER", [3, 3, 3], "4017", 0.271]
        ] satisfies [BracketType, Size, string, number?][]
    ).map(([type, size, partNumber, weight]): [Key, Bracket] => {
        const title = type === "GUSSET" ? "Inside Corner Gusset" : "Inside Corner Bracket";
        const holes = size[0] * (size[1] + size[2]);
        return [
            ["EIGHTY_TWENTY", type, idOf(size)],
            { partNumber, name: `10 Series ${holes} Hole ${title} (${size.join(" x ")} in)`, type, size, ...(weight === undefined ? {} : { weight }) }
        ];
    })
);

const propertiesOf = (key: Key, { name, partNumber }: Bracket) => ({
    name,
    vendor: VENDORS[key[0] as VendorId].company,
    partNumber,
    url: `https://8020.net/${partNumber}.html`
});

const INPUTS: Record<string, [string, Enum, string]> = {
    vendor: ["Vendor", TSlotBracketVendor, "EIGHTY_TWENTY"],
    bracketType: ["Type", TSlotBracketType, "GUSSET"],
    size: ["Size", TSlotBracketSize, "SIZE_1X1X1"]
};
const LOOKUP = new LookupTable(Object.keys(INPUTS), BRACKETS.keys());

export const STUDIOS: Record<string, ConfiguredStudio> = {
    tslotBracket: new ConfiguredStudio({
        name: "tslotBracket",
        feature: "libraryTSlotBracket",
        tab: "T-slot bracket",
        inputs: Object.entries(INPUTS).map(([id, [name, enumeration, fallback]]) => LOOKUP.input(listInput({ id, name, enumeration, default: fallback }))),
        mateConnector: "mateConnector"
    })
};

/** One configuration of the studio: its inputs' options, and the bracket it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly part: Bracket
    ) {}

    get name(): string {
        return this.part.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, { ...propertiesOf(this.key, this.part), material: "Aluminum - 6063" });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    tslotBracket: new KeyMap(
        keyOf,
        BRACKETS.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUP.shown(key), key, part)])
    )
};

// Where the studio was last released: `fs release tslotBrackets` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript: its sizes are numbers of inches, as blockShapes.fs takes them

const partFields = (key: Key, part: Bracket): string =>
    fsFields({
        width: String(part.size[0]),
        legs: `[${part.size[1]}, ${part.size[2]}]`,
        ...(part.weight === undefined ? {} : { mass: `${number(part.weight)} * pound` }),
        ...Object.fromEntries(Object.entries(propertiesOf(key, part)).map(([field, value]) => [field, string(value)]))
    });

export const CONTENTS = [
    TSlotBracketVendor,
    TSlotBracketType,
    TSlotBracketSize,
    new Code(
        `/** The T-slot brackets each vendor sells, by the feature's parameters in order. */\nexport const TSLOT_BRACKETS = ${nested(
            BRACKETS.items().map(([key, part]): [Key, string] => [key, partFields(key, part)]),
            Object.values(INPUTS).map(([, enumeration]) => enumeration)
        )};`
    )
];

// FRCDesign's manifest

export const EXPORTS = {
    "tslotBrackets.gen.json":
        jsonDumps(
            {
                source: "featurescripts/tslotBrackets/tslotBracketTables.ts",
                studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
                vendors: vendorsManifest(TSlotBracketVendor)
            },
            2
        ) + "\n"
};
