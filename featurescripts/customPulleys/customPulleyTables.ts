/**
 * Custom timing pulleys, generated for FRCDesignApp: Robot pulley's teeth, with flanges, a bore and bosses, built flat
 * in one Part Studio whose configuration sets every parameter. Run `npm run fs -- gen` after editing.
 *
 * FRC's and FTC's are one feature, each configured with its own belt types, bores, units and defaults (`FRC` and
 * `FTC`), as a part set of its own: this writes FRC's studio and manifest, `customPulleys.gen.json`, and
 * ftcCustomPulleyTables.ts FTC's. Every part is the Custom vendor's.
 */

import { type Combination, ConfiguredStudio, Input, type InputFields, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { Enum } from "../../fs/src/cli/tables.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { colorText, standardColor } from "../color/colorTables.ts";
import { BeltType } from "../released/belt/robotBeltTables.ts";

const BELT_TYPE_NAMES: Record<string, string> = {
    _2_MM_GT2: "2mm GT2",
    _3_MM_GT2: "3mm GT2",
    _3_MM_HTD: "3mm HTD",
    _5_MM_HTD: "5mm HTD",
    RT25: "RT25"
};
// Robot belt's types, named for the dialog: Robot belt's own enum has no names, as it's only ever a lookup table's value
export const PulleyBeltType = new Enum("PulleyBeltType", BeltType.values, BELT_TYPE_NAMES);

// The belts each type comes in, by width, as Robot pulley has them (`frcBeltTypeTable`, `ftcBeltTypeTable`): a pulley's
// own width follows from its belt's, unless it's custom
export const PulleyBeltWidth = new Enum("PulleyBeltWidth", ["_6_MM", "_9_MM", "_15_MM", "_18_MM", "_1_2_IN", "CUSTOM"], {
    _6_MM: "6 mm",
    _9_MM: "9 mm",
    _15_MM: "15 mm",
    _18_MM: "18 mm",
    _1_2_IN: "1/2 in.",
    CUSTOM: "Custom"
});
const BELT_WIDTHS: Record<string, string> = {
    _6_MM: "6 * millimeter",
    _9_MM: "9 * millimeter",
    _15_MM: "15 * millimeter",
    _18_MM: "18 * millimeter",
    _1_2_IN: "0.5 * inch"
};
const TYPE_WIDTHS: Record<string, string[]> = {
    _2_MM_GT2: ["_6_MM"],
    _3_MM_GT2: ["_9_MM"],
    _3_MM_HTD: ["_15_MM"],
    _5_MM_HTD: ["_9_MM", "_15_MM", "_18_MM"],
    RT25: ["_1_2_IN"]
};

// Robot pulley's, and a custom one
export const PulleyFlangeSize = new Enum("PulleyFlangeSize", ["SMALL", "MEDIUM", "LARGE", "CUSTOM"], {
    SMALL: "Small",
    MEDIUM: "Medium",
    LARGE: "Large",
    CUSTOM: "Custom"
});

// The first five are a shaft's size, with a fit on it; the last two are the size typed in
export const PulleyBore = new Enum(
    "PulleyBore",
    ["HEX_1_2_IN", "HEX_3_8_IN", "SPLINE_XS", "SPLINE_XL", "MAX_SPLINE", "ROUND", "HEX_CUSTOM"],
    {
        HEX_1_2_IN: "1/2 in. hex",
        HEX_3_8_IN: "3/8 in. hex",
        SPLINE_XS: "SplineXS",
        SPLINE_XL: "SplineXL",
        MAX_SPLINE: "MAXSpline",
        ROUND: "Round",
        HEX_CUSTOM: "Custom hex"
    }
);
const FITTED_BORES = ["HEX_1_2_IN", "HEX_3_8_IN", "SPLINE_XS", "SPLINE_XL", "MAX_SPLINE"];
const CHAMFERED_BORES = ["HEX_1_2_IN", "HEX_3_8_IN", "ROUND", "HEX_CUSTOM"];

// core/fit.fs's
const FITS = new Enum("Fit", ["FREE", "CLOSE", "NONE", "CUSTOM"], { FREE: "Free", CLOSE: "Close", NONE: "None", CUSTOM: "Custom" });

// Each bore as a pulley's name says it (`pulleyName`)
const BORE_NAMES: Record<string, string> = {
    HEX_1_2_IN: "1/2 in. hex bore",
    HEX_3_8_IN: "3/8 in. hex bore",
    SPLINE_XS: "SplineXS bore",
    SPLINE_XL: "SplineXL bore",
    MAX_SPLINE: "MAXSpline bore",
    ROUND: "round bore",
    HEX_CUSTOM: "hex bore"
};

export const MIN_TEETH = 8;
export const MAX_TEETH = 300;
export const DEFAULT_TEETH = 24;

export const VENDOR = "Custom";

// `PLASTIC` in core/robotProperties.fs
export const MATERIAL = "Onyx";

/** A length or angle typed in: its default, and its range, all in `unit`. */
export type Range = readonly [value: number, min: number, max: number, unit: string];

export interface CatalogSpec {
    /** `UnitSystem`: what its standard widths and flanges are in */
    units: "IMPERIAL" | "METRIC";
    /** Belt types offered, the default first */
    types: string[];
    bores: string[];
    defaultBore: string;
    color: string;
    ranges: Record<
        | "width"
        | "profileOffset"
        | "flangeHeight"
        | "flangeWidth"
        | "flangeAngle"
        | "boreDiameter"
        | "hexWidth"
        | "fitClearance"
        | "chamferDistance"
        | "bossWall"
        | "bossHeight",
        Range
    >;
}

/** A pulley's record: any size of its belt type and bore type, or with no bore. */
export interface PulleyRecord {
    values: Combination;
    name: string;
}

/** A pulley's name, as the feature names it (`pulleyName`), less its teeth. `boreType` is undefined with no bore. */
export function recordName(beltType: string, boreType?: string): string {
    return `${BELT_TYPE_NAMES[beltType]} Pulley${boreType === undefined ? "" : `, ${BORE_NAMES[boreType]}`} (${VENDOR})`;
}

/** One part set's studio, and its records: what FRCDesign indexes. */
export class Catalog {
    readonly studios: Record<string, ConfiguredStudio>;
    readonly records: Record<string, PulleyRecord[]>;

    constructor(readonly spec: CatalogSpec) {
        const { types, bores, ranges } = spec;
        const fitted = bores.filter((bore) => FITTED_BORES.includes(bore));
        const typed = (id: string, name: string, range: Range, shownWhen?: Combination[]): Input =>
            new Input({
                id,
                name,
                parameter: id,
                kind: "quantity",
                default: `${range[0]} ${range[3]}`,
                min: range[1],
                max: range[2],
                unit: range[3],
                shownWhen
            });
        const list = (id: string, name: string, values: Enum, offered: string[], fields: Partial<InputFields> = {}): Input =>
            new Input({
                id,
                name,
                parameter: id,
                options: offered.map((value) => new Option({ id: value, name: values.names![value]!, value })),
                enumName: values.name,
                default: offered[0],
                ...fields
            });
        const checkbox = (id: string, name: string, checked: boolean, shownWhen?: Combination[]): Input =>
            new Input({ id, name, parameter: id, kind: "boolean", default: String(checked), shownWhen });

        const bored = [{ bore: "true" }];
        const boredBy = (boreType: string): Combination => ({ bore: "true", boreType });
        const boredAnd = (id: string): Combination[] => [{ bore: "true", [id]: "true" }];
        const chamfered = bores.filter((bore) => CHAMFERED_BORES.includes(bore)).map(boredBy);
        const customFlanged = [{ flanges: "true", flangeSize: "CUSTOM" }];
        const widths = PulleyBeltWidth.values.filter((width) => width === "CUSTOM" || types.some((type) => TYPE_WIDTHS[type]!.includes(width)));
        this.studios = {
            customPulley: new ConfiguredStudio({
                name: "customPulley",
                feature: "customPulley",
                inputs: [
                    new Input({
                        id: "unitSystem",
                        name: "Unit system",
                        parameter: "unitSystem",
                        options: [new Option({ id: spec.units, name: spec.units, value: spec.units })],
                        enumName: "UnitSystem"
                    }),
                    list("beltType", "Belt type", PulleyBeltType, types),
                    new Input({
                        id: "teeth",
                        name: "Teeth",
                        parameter: "teeth",
                        kind: "variable",
                        min: MIN_TEETH,
                        max: MAX_TEETH,
                        default: String(DEFAULT_TEETH)
                    }),
                    list("beltWidth", "Belt width", PulleyBeltWidth, widths, {
                        default: TYPE_WIDTHS[types[0]!]![0],
                        options: widths.map(
                            (width) =>
                                new Option({
                                    id: width,
                                    name: PulleyBeltWidth.names![width]!,
                                    value: width,
                                    shownWhen:
                                        width === "CUSTOM"
                                            ? undefined
                                            : types.filter((type) => TYPE_WIDTHS[type]!.includes(width)).map((beltType) => ({ beltType }))
                                })
                        )
                    }),
                    typed("width", "Width", ranges.width, [{ beltWidth: "CUSTOM" }]),
                    typed("profileOffset", "Profile offset", ranges.profileOffset),
                    new Input({ id: "color", name: "Color", parameter: "color", kind: "text", default: spec.color }),
                    checkbox("flanges", "Flanges", true),
                    list("flangeSize", "Flange size", PulleyFlangeSize, PulleyFlangeSize.values, { shownWhen: [{ flanges: "true" }] }),
                    typed("flangeHeight", "Flange height", ranges.flangeHeight, customFlanged),
                    typed("flangeWidth", "Flange width", ranges.flangeWidth, customFlanged),
                    typed("flangeAngle", "Flange angle", ranges.flangeAngle, customFlanged),
                    checkbox("bore", "Bore", true),
                    list("boreType", "Bore type", PulleyBore, bores, { default: spec.defaultBore, shownWhen: bored }),
                    typed("boreDiameter", "Bore diameter", ranges.boreDiameter, [boredBy("ROUND")]),
                    typed("hexWidth", "Hex width", ranges.hexWidth, [boredBy("HEX_CUSTOM")]),
                    ...(fitted.length
                        ? [
                              list("fit", "Fit", FITS, FITS.values, { shownWhen: fitted.map(boredBy) }),
                              typed("fitClearance", "Clearance", ranges.fitClearance, fitted.map((bore) => ({ ...boredBy(bore), fit: "CUSTOM" })))
                          ]
                        : [
                              // Its bores are all the size typed in: the feature still needs both parameters
                              list("fit", "Fit", FITS, ["NONE"]),
                              new Input({
                                  id: "fitClearance",
                                  name: "Clearance",
                                  parameter: "fitClearance",
                                  kind: "length",
                                  options: [new Option({ id: "NONE", name: "None", value: "0 mm" })]
                              })
                          ]),
                    checkbox("entranceChamfer", "Entrance chamfer", true, chamfered),
                    typed("chamferDistance", "Chamfer distance", ranges.chamferDistance, chamfered.map((each) => ({ ...each, entranceChamfer: "true" }))),
                    checkbox("frontBoss", "Front boss", false, bored),
                    typed("frontBossWall", "Front boss wall", ranges.bossWall, boredAnd("frontBoss")),
                    typed("frontBossHeight", "Front boss height", ranges.bossHeight, boredAnd("frontBoss")),
                    checkbox("backBoss", "Back boss", false, bored),
                    typed("backBossWall", "Back boss wall", ranges.bossWall, boredAnd("backBoss")),
                    typed("backBossHeight", "Back boss height", ranges.bossHeight, boredAnd("backBoss"))
                ],
                groups: [
                    { name: "Flanges", driver: "flanges", inputs: ["flanges", "flangeSize", "flangeHeight", "flangeWidth", "flangeAngle"] },
                    { name: "Bore", driver: "bore", inputs: ["bore", "boreType", "boreDiameter", "hexWidth", ...(fitted.length ? ["fit", "fitClearance"] : [])] },
                    { name: "Entrance chamfer", driver: "entranceChamfer", inputs: ["entranceChamfer", "chamferDistance"] },
                    { name: "Front boss", driver: "frontBoss", inputs: ["frontBoss", "frontBossWall", "frontBossHeight"] },
                    { name: "Back boss", driver: "backBoss", inputs: ["backBoss", "backBossWall", "backBossHeight"] }
                ],
                tab: `Custom Pulley (${VENDOR})`,
                mateConnector: "mateConnector"
            })
        };
        this.records = {
            customPulley: types.flatMap((beltType) => [
                ...bores.map((boreType) => ({ values: { beltType, ...boredBy(boreType) }, name: recordName(beltType, boreType) })),
                { values: { beltType, bore: "false" }, name: recordName(beltType) }
            ])
        };
    }

    /** What reads the set outside Onshape: its studio and records. */
    manifest(locations: Record<string, unknown>, source: string): Record<string, unknown> {
        return {
            source: `featurescripts/customPulleys/${source}`,
            studios: Object.fromEntries(
                Object.entries(this.studios).map(([name, studio]) => [
                    name,
                    {
                        ...studio.manifest(),
                        location: locations[name] ?? null,
                        records: this.records[name]!.map((record) => ({ ...record, vendor: VENDOR, material: MATERIAL }))
                    }
                ])
            )
        };
    }
}

// The defaults and ranges are FRCDesignLib's and ConfigLib's custom pulleys', where they have the input
export const FRC = new Catalog({
    units: "IMPERIAL",
    types: ["_5_MM_HTD", "_3_MM_GT2", "RT25"],
    bores: PulleyBore.values,
    defaultBore: "HEX_3_8_IN",
    color: colorText(standardColor("PRINTED_GREEN")),
    ranges: {
        width: [0.375, 0.125, 4, "in"],
        profileOffset: [0, -0.03, 0.03, "in"],
        flangeHeight: [0.04, 0.01, 0.5, "in"],
        flangeWidth: [0.0625, 0.01, 0.25, "in"],
        flangeAngle: [25, 0, 60, "deg"],
        boreDiameter: [0.375, 0.125, 6, "in"],
        hexWidth: [0.375, 0.125, 6, "in"],
        fitClearance: [0.005, -0.1, 0.1, "in"],
        chamferDistance: [0.015, 0.005, 0.25, "in"],
        bossWall: [0.125, 0.03, 2, "in"],
        bossHeight: [0.0625, 0.01, 4, "in"]
    }
});
export const FTC = new Catalog({
    units: "METRIC",
    types: ["_5_MM_HTD", "_3_MM_HTD", "_2_MM_GT2", "_3_MM_GT2"],
    bores: ["ROUND", "HEX_CUSTOM"],
    defaultBore: "ROUND",
    color: colorText(standardColor("PRINTED_GREEN")),
    ranges: {
        width: [10, 3, 100, "mm"],
        profileOffset: [0, -0.75, 0.75, "mm"],
        flangeHeight: [1.5, 0.25, 12, "mm"],
        flangeWidth: [1, 0.25, 6, "mm"],
        flangeAngle: [30, 0, 60, "deg"],
        boreDiameter: [14, 3, 150, "mm"],
        hexWidth: [7.15, 3, 150, "mm"],
        fitClearance: [0.1, -2.5, 2.5, "mm"],
        chamferDistance: [0.4, 0.1, 6, "mm"],
        bossWall: [3, 0.75, 50, "mm"],
        bossHeight: [1.5, 0.25, 100, "mm"]
    }
});

export const STUDIOS = FRC.studios;
export const RECORDS = FRC.records;

// Where the studio was last released: `fs release customPulleys` records it beside this file, FTC's beside
// ftcCustomPulleyTables.ts
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

export const CONTENTS = [
    new Import("released/belt/robotBeltTables.gen.fs"),
    PulleyBeltType,
    PulleyBeltWidth,
    PulleyFlangeSize,
    PulleyBore,
    new Code(
        "/** Robot belt's type for each, whose teeth a pulley fits. */\nexport const BELT_TYPES = {\n" +
            PulleyBeltType.values.map((value) => `    ${PulleyBeltType.get(value)} : ${BeltType.get(value)}`).join(",\n") +
            "\n};"
    ),
    new Code(
        "/** Each standard belt's width. */\nexport const BELT_WIDTHS = {\n" +
            Object.entries(BELT_WIDTHS)
                .map(([width, value]) => `    ${PulleyBeltWidth.get(width)} : ${value}`)
                .join(",\n") +
            "\n};"
    ),
    new Code(
        "/** Each bore as a pulley's name says it. */\nexport const BORE_NAMES = {\n" +
            Object.entries(BORE_NAMES)
                .map(([bore, name]) => `    ${PulleyBore.get(bore)} : "${name}"`)
                .join(",\n") +
            "\n};"
    ),
    new Code(`/** Every custom pulley's vendor. */\nexport const CUSTOM_PULLEY_VENDOR = "${VENDOR}";`)
];

export const EXPORTS = {
    "customPulleys.gen.json": jsonDumps(FRC.manifest(LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
