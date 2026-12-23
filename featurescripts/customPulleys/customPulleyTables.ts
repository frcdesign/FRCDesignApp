/**
 * Custom timing pulleys, generated for FRCDesignApp: Robot pulley's teeth, with flanges, a bore and bosses, built flat
 * in one Part Studio whose configuration sets every parameter. Run `npm run fs -- gen` after editing.
 *
 * FRC's and FTC's are one feature, each configured with its own belt types, bores, units and defaults (`FRC` and
 * `FTC`), as a part set of its own: this writes FRC's studio and manifest, `customPulleys.gen.json`, and
 * ftcCustomPulleyTables.ts FTC's. Every part is the Custom vendor's.
 */

import { type Combination, ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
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

export const PulleyBore = new Enum("PulleyBore", ["ROUND", "HEX", "SPLINE_XS", "SPLINE_XL", "MAX_SPLINE"], {
    ROUND: "Round",
    HEX: "Hex",
    SPLINE_XS: "SplineXS",
    SPLINE_XL: "SplineXL",
    MAX_SPLINE: "MAXSpline"
});

// Each bore as a pulley's name says it (`pulleyName`)
const BORE_NAMES: Record<string, string> = {
    ROUND: "round bore",
    HEX: "hex bore",
    SPLINE_XS: "SplineXS bore",
    SPLINE_XL: "SplineXL bore",
    MAX_SPLINE: "MAXSpline bore"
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
    /** Belt types and bore types offered, the default first */
    types: string[];
    bores: string[];
    color: string;
    ranges: Record<
        | "width"
        | "profileOffset"
        | "flangeHeight"
        | "flangeWidth"
        | "flangeAngle"
        | "boreDiameter"
        | "hexWidth"
        | "boreOffset"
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

/** A pulley's name, as the feature names it (`pulleyName`), less its teeth and width. `boreType` is undefined with no bore. */
export function recordName(beltType: string, boreType?: string): string {
    return `${BELT_TYPE_NAMES[beltType]} Pulley${boreType === undefined ? "" : `, ${BORE_NAMES[boreType]}`} (${VENDOR})`;
}

/** One part set's studio, and its records: what FRCDesign indexes. */
export class Catalog {
    readonly studios: Record<string, ConfiguredStudio>;
    readonly records: Record<string, PulleyRecord[]>;

    constructor(readonly spec: CatalogSpec) {
        const { types, bores, ranges } = spec;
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
        const list = (id: string, name: string, values: Enum, offered: string[], shownWhen?: Combination[]): Input =>
            new Input({
                id,
                name,
                parameter: id,
                options: offered.map((value) => new Option({ id: value, name: values.names![value]!, value })),
                enumName: values.name,
                default: offered[0],
                shownWhen
            });
        const checkbox = (id: string, name: string, checked: boolean, shownWhen?: Combination[]): Input =>
            new Input({ id, name, parameter: id, kind: "boolean", default: String(checked), shownWhen });

        const bored = [{ bore: "true" }];
        const boredBy = (boreType: string): Combination => ({ bore: "true", boreType });
        const boredAnd = (id: string): Combination[] => [{ bore: "true", [id]: "true" }];
        const chamfered = ["ROUND", "HEX"].map(boredBy);
        const flanged = [{ flanges: "true" }];
        this.studios = {
            customPulley: new ConfiguredStudio({
                name: "customPulley",
                feature: "customPulley",
                inputs: [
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
                    typed("width", "Width", ranges.width),
                    typed("profileOffset", "Profile offset", ranges.profileOffset),
                    new Input({ id: "color", name: "Color", parameter: "color", kind: "text", default: spec.color }),
                    checkbox("flanges", "Flanges", true),
                    typed("flangeHeight", "Flange height", ranges.flangeHeight, flanged),
                    typed("flangeWidth", "Flange width", ranges.flangeWidth, flanged),
                    typed("flangeAngle", "Flange angle", ranges.flangeAngle, flanged),
                    checkbox("bore", "Bore", true),
                    list("boreType", "Bore type", PulleyBore, bores, bored),
                    typed("boreDiameter", "Bore diameter", ranges.boreDiameter, [boredBy("ROUND")]),
                    typed("hexWidth", "Hex width", ranges.hexWidth, [boredBy("HEX")]),
                    typed("boreOffset", "Bore offset", ranges.boreOffset, bored),
                    checkbox("boreChamfer", "Bore chamfer", true, chamfered),
                    typed("chamferDistance", "Chamfer distance", ranges.chamferDistance, chamfered.map((each) => ({ ...each, boreChamfer: "true" }))),
                    checkbox("frontBoss", "Front boss", false, bored),
                    typed("frontBossWall", "Front boss wall", ranges.bossWall, boredAnd("frontBoss")),
                    typed("frontBossHeight", "Front boss height", ranges.bossHeight, boredAnd("frontBoss")),
                    checkbox("backBoss", "Back boss", false, bored),
                    typed("backBossWall", "Back boss wall", ranges.bossWall, boredAnd("backBoss")),
                    typed("backBossHeight", "Back boss height", ranges.bossHeight, boredAnd("backBoss"))
                ],
                groups: [
                    { name: "Flanges", driver: "flanges", inputs: ["flanges", "flangeHeight", "flangeWidth", "flangeAngle"] },
                    { name: "Bore", driver: "bore", inputs: ["bore", "boreType", "boreDiameter", "hexWidth", "boreOffset", "boreChamfer", "chamferDistance"] },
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
    types: ["_5_MM_HTD", "_3_MM_GT2", "RT25"],
    bores: ["HEX", "ROUND", "SPLINE_XS", "SPLINE_XL", "MAX_SPLINE"],
    color: colorText(standardColor("PRINTED_GREEN")),
    ranges: {
        width: [0.375, 0.125, 4, "in"],
        profileOffset: [0, -0.03, 0.03, "in"],
        flangeHeight: [0.04, 0.01, 0.5, "in"],
        flangeWidth: [0.0625, 0.01, 0.25, "in"],
        flangeAngle: [25, 0, 60, "deg"],
        boreDiameter: [0.375, 0.125, 6, "in"],
        hexWidth: [0.375, 0.125, 6, "in"],
        boreOffset: [0, -0.05, 0.05, "in"],
        chamferDistance: [0.015, 0.005, 0.25, "in"],
        bossWall: [0.125, 0.03, 2, "in"],
        bossHeight: [0.0625, 0.01, 4, "in"]
    }
});
export const FTC = new Catalog({
    types: ["_5_MM_HTD", "_3_MM_HTD", "_2_MM_GT2", "_3_MM_GT2"],
    bores: ["ROUND", "HEX"],
    color: colorText(standardColor("PRINTED_GREEN")),
    ranges: {
        width: [10, 3, 100, "mm"],
        profileOffset: [0, -0.75, 0.75, "mm"],
        flangeHeight: [1.5, 0.25, 12, "mm"],
        flangeWidth: [1, 0.25, 6, "mm"],
        flangeAngle: [30, 0, 60, "deg"],
        boreDiameter: [14, 3, 150, "mm"],
        hexWidth: [7.15, 3, 150, "mm"],
        boreOffset: [0, -1.25, 1.25, "mm"],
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
    PulleyBore,
    new Code(
        "/** Robot belt's type for each, whose teeth a pulley fits. */\nexport const BELT_TYPES = {\n" +
            PulleyBeltType.values.map((value) => `    ${PulleyBeltType.get(value)} : ${BeltType.get(value)}`).join(",\n") +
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
