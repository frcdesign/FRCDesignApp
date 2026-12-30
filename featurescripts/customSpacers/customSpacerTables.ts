/**
 * Custom spacers, generated for FRCDesignApp: a round spacer of any size with a round, hex or spline bore, in one Part
 * Studio whose configuration sets every parameter. Run `npm run fs -- gen` after editing. Every part is the Custom
 * vendor's.
 */

import { type Combination, ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum } from "../../fs/src/cli/tables.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { colorText, standardColor } from "../color/colorTables.ts";

// The five fitted ones are a shaft's size, with a fit on it. The Falcon's (and Kraken's) is one size, and the others typed in
export const CustomSpacerBore = new Enum(
    "CustomSpacerBore",
    ["HEX_1_2_IN", "ROUND", "HEX_3_8_IN", "SPLINE_XS", "SPLINE_XL", "MAX_SPLINE", "FALCON", "HEX_CUSTOM"],
    {
        HEX_1_2_IN: "1/2 in. hex",
        ROUND: "Round",
        HEX_3_8_IN: "3/8 in. hex",
        SPLINE_XS: "SplineXS",
        SPLINE_XL: "SplineXL",
        MAX_SPLINE: "MAXSpline",
        FALCON: "Falcon spline",
        HEX_CUSTOM: "Custom hex"
    }
);
const FITTED_BORES = CustomSpacerBore.values.filter((bore) => !["ROUND", "FALCON", "HEX_CUSTOM"].includes(bore));

// Each bore as a spacer's name says it (`customSpacerName`)
const BORE_NAMES: Record<string, string> = {
    HEX_1_2_IN: "1/2 in. hex bore",
    ROUND: "round bore",
    HEX_3_8_IN: "3/8 in. hex bore",
    SPLINE_XS: "SplineXS bore",
    SPLINE_XL: "SplineXL bore",
    MAX_SPLINE: "MAXSpline bore",
    FALCON: "Falcon spline bore",
    HEX_CUSTOM: "hex bore"
};

export const CustomSpacerMaterial = new Enum("CustomSpacerMaterial", ["PLA", "PETG", "ABS", "ONYX", "ACETAL", "ALUMINUM"], {
    PLA: "PLA",
    PETG: "PETG",
    ABS: "ABS",
    ONYX: "Onyx",
    ACETAL: "Acetal",
    ALUMINUM: "Aluminum"
});
/** The materials' names in Onshape, by the names of customSpacer.fs's. */
const MATERIAL_NAMES: Record<string, string> = {
    PLA: "PLA",
    PETG: "PETG",
    ABS: "ABS",
    ONYX: "Onyx",
    ACETAL: "Acetal",
    ALUMINUM: "Aluminum - 6061"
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

export const STUDIOS: Record<string, ConfiguredStudio> = {
    customSpacer: new ConfiguredStudio({
        name: "customSpacer",
        feature: "customSpacer",
        tab: `Custom Spacer (${VENDOR})`,
        inputs: [
            list("boreType", "Bore type", CustomSpacerBore),
            inches("boreDiameter", "Bore diameter", 0.25, 0.03, 12, [{ boreType: "ROUND" }]),
            inches("hexWidth", "Hex width", 0.5, 0.03, 12, [{ boreType: "HEX_CUSTOM" }]),
            list("fit", "Fit", FITS, FITTED_BORES.map((boreType) => ({ boreType }))),
            inches("fitClearance", "Clearance", 0.01, -0.1, 0.1, FITTED_BORES.map((boreType) => ({ boreType, fit: "CUSTOM" }))),
            inches("outside", "Outside", 0.75, 0.05, 24),
            inches("length", "Length", 1, 0.01, 48),
            inches("gap", "Snap-on gap", 0, 0, 24),
            list("material", "Material", CustomSpacerMaterial),
            new Input({ id: "color", name: "Color", parameter: "color", kind: "text", default: colorText(standardColor("PRINTED_GREEN")) })
        ],
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** A spacer's record: any size of its bore type and material. */
export interface SpacerRecord {
    values: Combination;
    name: string;
}

export const RECORDS: Record<string, SpacerRecord[]> = {
    customSpacer: CustomSpacerBore.values.flatMap((boreType) =>
        CustomSpacerMaterial.values.map((material) => ({
            values: { boreType, material },
            name: `${CustomSpacerMaterial.names![material]} Spacer, ${BORE_NAMES[boreType]} (${VENDOR})`
        }))
    )
};

// Where the studio was last released: `fs release customSpacers` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const byValue = (doc: string, constant: string, values: Enum, texts: Record<string, string>): Code =>
    new Code(
        `/** ${doc} */\nexport const ${constant} = {\n` +
            values.values.map((value) => `    ${values.get(value)} : "${texts[value]}"`).join(",\n") +
            "\n};"
    );

export const CONTENTS = [
    CustomSpacerBore,
    CustomSpacerMaterial,
    byValue("Each bore as a spacer's name says it.", "SPACER_BORE_NAMES", CustomSpacerBore, BORE_NAMES),
    byValue("Each material as a spacer's name says it.", "SPACER_MATERIAL_NAMES", CustomSpacerMaterial, CustomSpacerMaterial.names!),
    new Code(`/** Every custom spacer's vendor. */\nexport const CUSTOM_SPACER_VENDOR = "${VENDOR}";`)
];

export const EXPORTS = {
    "customSpacers.gen.json":
        jsonDumps(
            {
                source: "featurescripts/customSpacers/customSpacerTables.ts",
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
