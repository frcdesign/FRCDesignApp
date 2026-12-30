/**
 * Custom sprockets, generated for FRCDesignApp: a #25 or #35 sprocket with any teeth and bore, and a hub or a circle of
 * holes, in one Part Studio whose configuration sets every parameter. Run `npm run fs -- gen` after editing. Every part is
 * the Custom vendor's.
 */

import { type Combination, ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, inch } from "../../fs/src/cli/tables.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { colorText, standardColor } from "../color/colorTables.ts";

const CHAINS: Record<string, { name: string; thickness: number }> = {
    ANSI_25: { name: "#25", thickness: 0.11 },
    ANSI_35: { name: "#35", thickness: 0.169 }
};
export const CustomSprocketChain = new Enum(
    "CustomSprocketChain",
    Object.keys(CHAINS),
    Object.fromEntries(Object.entries(CHAINS).map(([chain, { name }]) => [chain, name]))
);

// The first five are a shaft's size, with a fit on it. The next two are typed in
export const CustomSprocketBore = new Enum(
    "CustomSprocketBore",
    ["HEX_1_2_IN", "HEX_3_8_IN", "SPLINE_XS", "SPLINE_XL", "MAX_SPLINE", "ROUND", "HEX_CUSTOM", "NONE"],
    {
        HEX_1_2_IN: "1/2 in. hex",
        HEX_3_8_IN: "3/8 in. hex",
        SPLINE_XS: "SplineXS",
        SPLINE_XL: "SplineXL",
        MAX_SPLINE: "MAXSpline",
        ROUND: "Round",
        HEX_CUSTOM: "Custom hex",
        NONE: "None"
    }
);
const FITTED_BORES = CustomSprocketBore.values.slice(0, 5);

// Each bore as a sprocket's name says it
const BORE_NAMES: Record<string, string> = {
    HEX_1_2_IN: ", 1/2 in. hex bore",
    HEX_3_8_IN: ", 3/8 in. hex bore",
    SPLINE_XS: ", SplineXS bore",
    SPLINE_XL: ", SplineXL bore",
    MAX_SPLINE: ", MAXSpline bore",
    ROUND: ", round bore",
    HEX_CUSTOM: ", hex bore",
    NONE: ""
};

export const CustomSprocketMaterial = new Enum("CustomSprocketMaterial", ["PLA", "PETG", "ABS", "ONYX", "ALUMINUM", "STEEL"], {
    PLA: "PLA",
    PETG: "PETG",
    ABS: "ABS",
    ONYX: "Onyx",
    ALUMINUM: "Aluminum",
    STEEL: "Steel"
});
/** The materials' names in Onshape, by the names of customSprocket.fs's. */
const MATERIAL_NAMES: Record<string, string> = {
    PLA: "PLA",
    PETG: "PETG",
    ABS: "ABS",
    ONYX: "Onyx",
    ALUMINUM: "Aluminum - 6061",
    STEEL: "Steel"
};

// core/fit.fs's
const FITS = new Enum("Fit", ["FREE", "CLOSE", "NONE", "CUSTOM"], { FREE: "Free", CLOSE: "Close", NONE: "None", CUSTOM: "Custom" });

export const VENDOR = "Custom";

const list = (id: string, name: string, values: Enum, shownWhen?: Combination[]): Input =>
    new Input({
        id,
        name,
        parameter: id,
        options: values.values.map((value) => new Option({ id: value, name: values.names![value]!, value })),
        enumName: values.name,
        default: values.values[0],
        shownWhen
    });
const inches = (id: string, name: string, value: number, min: number, max: number, shownWhen?: Combination[]): Input =>
    new Input({ id, name, parameter: id, kind: "quantity", default: `${value} in`, min, max, unit: "in", shownWhen });

const checkbox = (id: string, name: string): Input => new Input({ id, name, parameter: id, kind: "boolean", default: "false" });

export const MIN_TEETH = 9;
export const MAX_TEETH = 120;

const HUBBED = [{ hub: "true" }];
const HOLED = [{ holes: "true" }];

export const STUDIOS: Record<string, ConfiguredStudio> = {
    customSprocket: new ConfiguredStudio({
        name: "customSprocket",
        feature: "customSprocket",
        tab: `Custom Sprocket (${VENDOR})`,
        inputs: [
            list("chain", "Chain", CustomSprocketChain),
            new Input({ id: "teeth", name: "Teeth", parameter: "teeth", kind: "variable", min: MIN_TEETH, max: MAX_TEETH, default: "24" }),
            list("boreType", "Bore type", CustomSprocketBore),
            inches("boreDiameter", "Bore diameter", 0.25, 0.03, 12, [{ boreType: "ROUND" }]),
            inches("hexWidth", "Hex width", 0.5, 0.03, 12, [{ boreType: "HEX_CUSTOM" }]),
            list("fit", "Fit", FITS, FITTED_BORES.map((boreType) => ({ boreType }))),
            inches("fitClearance", "Clearance", 0.01, -0.1, 0.1, FITTED_BORES.map((boreType) => ({ boreType, fit: "CUSTOM" }))),
            list("material", "Material", CustomSprocketMaterial),
            new Input({ id: "color", name: "Color", parameter: "color", kind: "text", default: colorText(standardColor("PRINTED_GREEN")) }),
            checkbox("hub", "Hub"),
            inches("hubDiameter", "Hub diameter", 1, 0.1, 24, HUBBED),
            inches("hubLength", "Hub length", 0.5, 0.1, 24, HUBBED),
            checkbox("holes", "Holes"),
            inches("holeCircle", "Hole circle", 1.25, 0.1, 24, HOLED),
            inches("holeDiameter", "Hole diameter", 0.201, 0.03, 12, HOLED),
            new Input({ id: "holeCount", name: "Hole count", parameter: "holeCount", kind: "variable", min: 1, max: 48, default: "6", shownWhen: HOLED })
        ],
        groups: [
            { name: "Hub", driver: "hub", inputs: ["hub", "hubDiameter", "hubLength"] },
            { name: "Holes", driver: "holes", inputs: ["holes", "holeCircle", "holeDiameter", "holeCount"] }
        ],
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** A sprocket's record: any teeth for its chain, in its bore type and material. */
export interface SprocketRecord {
    values: Combination;
    name: string;
}

export const RECORDS: Record<string, SprocketRecord[]> = {
    customSprocket: CustomSprocketChain.values.flatMap((chain) =>
        CustomSprocketBore.values.flatMap((boreType) =>
            CustomSprocketMaterial.values.map((material) => ({
                values: { chain, boreType, material },
                name: `${CHAINS[chain]!.name} ${CustomSprocketMaterial.names![material]} Sprocket${BORE_NAMES[boreType]} (${VENDOR})`
            }))
        )
    )
};

// Where the studio was last released: `fs release customSprockets` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const byValue = (doc: string, constant: string, values: Enum, texts: Record<string, string>): Code =>
    new Code(
        `/** ${doc} */\nexport const ${constant} = {\n` +
            values.values.map((value) => `    ${values.get(value)} : "${texts[value]}"`).join(",\n") +
            "\n};"
    );

export const CONTENTS = [
    CustomSprocketChain,
    CustomSprocketBore,
    CustomSprocketMaterial,
    new Code(
        "/** How thick each chain's sprockets are. */\nexport const SPROCKET_THICKNESSES = {\n" +
            Object.entries(CHAINS)
                .map(([chain, { thickness }]) => `    ${CustomSprocketChain.get(chain)} : ${inch(thickness)}`)
                .join(",\n") +
            "\n};"
    ),
    byValue("Each chain as a sprocket's name says it.", "SPROCKET_CHAIN_NAMES", CustomSprocketChain, CustomSprocketChain.names!),
    byValue("Each bore as a sprocket's name says it.", "SPROCKET_BORE_NAMES", CustomSprocketBore, BORE_NAMES),
    byValue("Each material as a sprocket's name says it.", "SPROCKET_MATERIAL_NAMES", CustomSprocketMaterial, CustomSprocketMaterial.names!),
    new Code(`/** Every custom sprocket's vendor. */\nexport const CUSTOM_SPROCKET_VENDOR = "${VENDOR}";`)
];

export const EXPORTS = {
    "customSprockets.gen.json":
        jsonDumps(
            {
                source: "featurescripts/customSprockets/customSprocketTables.ts",
                studios: Object.fromEntries(
                    Object.entries(STUDIOS).map(([name, studio]) => [
                        name,
                        {
                            ...studio.manifest(),
                            location: LOCATIONS[name] ?? null,
                            records: RECORDS[name]!.map((record) => ({
                                ...record,
                                vendor: VENDOR,
                                material: MATERIAL_NAMES[record.values.material!]
                            }))
                        }
                    ])
                )
            },
            2
        ) + "\n"
};
