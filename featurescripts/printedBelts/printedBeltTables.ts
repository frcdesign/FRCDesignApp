/**
 * 3D printed belts, generated for FRCDesignApp: closed loops of timing belt with Robot belt's teeth
 * (`released/belt/robotBeltCommon.fs`), built flat in one Part Studio whose configuration sets every parameter. Run
 * `npm run fs -- gen` after editing.
 *
 * FRC's and FTC's are one feature, each configured with its own belt types and widths (`FRC` and `FTC`), as a part
 * set of its own: this writes FRC's studio and manifest, `printedBelts.gen.json`, and ftcPrintedBeltTables.ts FTC's.
 * The studio asks Belt type, then Width where the type comes in more than one, Teeth (typed in), Back thickness and
 * Color. Every part is the Custom vendor's.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { Enum, mm } from "../../fs/src/cli/tables.ts";
import { basename } from "../../fs/src/util/path.ts";
import { KeyMap, pyIntOrFloat, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { BeltType } from "../released/belt/robotBeltTables.ts";

const BELT_TYPE_NAMES: Record<string, string> = {
    _2_MM_GT2: "2mm GT2",
    _3_MM_GT2: "3mm GT2",
    _3_MM_HTD: "3mm HTD",
    _5_MM_HTD: "5mm HTD",
    RT25: "RT25"
};
// Robot belt's types, named for the dialog: Robot belt's own enum has no names, as it's only ever a lookup table's value
export const PrintedBeltType = new Enum("PrintedBeltType", BeltType.values, BELT_TYPE_NAMES);
export const PrintedBeltCatalog = new Enum("PrintedBeltCatalog", ["FRC", "FTC"], { FRC: "FRC", FTC: "FTC" });

export const PITCHES_MM: Record<string, number> = { _2_MM_GT2: 2, _3_MM_GT2: 3, _3_MM_HTD: 3, _5_MM_HTD: 5, RT25: 6.35 };

// Typed in, so any count: the feature reports one too few for its belt type's teeth
export const MIN_TEETH = 10;
export const MAX_TEETH = 500;
export const DEFAULT_TEETH = 60;

/** A width a belt is printed in: its option id, the name shown, and its value. */
export class Width {
    constructor(
        readonly id: string,
        readonly name: string,
        readonly value: string,
        readonly mm: number
    ) {}
}

export const WIDTHS: Record<string, Width> = {
    MM_6: new Width("MM_6", "6 mm", "6 mm", 6),
    MM_9: new Width("MM_9", "9 mm", "9 mm", 9),
    MM_15: new Width("MM_15", "15 mm", "15 mm", 15),
    IN_0_5: new Width("IN_0_5", "1/2 in", "0.5 in", 12.7)
};

// From the land between the teeth to the back, the first default: multiples of a 0.4 mm nozzle's line, from the first
// at least 0.4 mm thicker than the molded belt's back (Robot belt's insideThickness + outsideThickness), and 3 lines
export const BACK_THICKNESSES_MM: Record<string, number[]> = {
    _2_MM_GT2: [1.2, 1.6, 2],
    _3_MM_GT2: [1.6, 2, 2.4],
    _3_MM_HTD: [1.6, 2, 2.4],
    RT25: [2, 2.4, 2.8],
    _5_MM_HTD: [2.4, 2.8, 3.2]
};
const ALL_BACK_THICKNESSES_MM = [...new Set(Object.values(BACK_THICKNESSES_MM).flat())].sort((a, b) => a - b);
export const backId = (thickness: number): string => `MM_${pyIntOrFloat(thickness).replace(".", "_")}`;

/** A color a belt is printed in: its option id, the name shown, and its RGB. */
export const COLORS: [string, string, [number, number, number]][] = [
    ["GREEN", "Green", [77, 209, 136]],
    ["BLACK", "Black", [55, 55, 55]],
    ["WHITE", "White", [255, 255, 255]],
    ["RED", "Red", [201, 2, 2]],
    ["BLUE", "Blue", [45, 93, 197]],
    ["ORANGE", "Orange", [254, 139, 0]],
    ["YELLOW", "Yellow", [255, 193, 14]]
];
export const PrintedBeltColor = new Enum(
    "PrintedBeltColor",
    COLORS.map(([id]) => id),
    Object.fromEntries(COLORS.map(([id, name]) => [id, name]))
);

/** (belt type, width, back thickness), each its option's id */
export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

export const VENDOR = "Custom";

/** A printed belt's name, as the feature names it (`printedBeltName`), and with no teeth as its record. */
export function beltName(beltType: string, widthMm: number, backMm: number, teeth?: number): string {
    const width = pyIntOrFloat(pyRound(widthMm, 2));
    const count = teeth === undefined ? "" : `${teeth}T `;
    return `${count}${BELT_TYPE_NAMES[beltType]} Printed Belt, ${width} mm wide, ${pyIntOrFloat(backMm)} mm back (${VENDOR})`;
}

// `TPU` in core/robotProperties.fs
export const MATERIAL = "TPU 95A";

/** One configuration of the studio, any teeth and color: its inputs' options, and the belt it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly name: string
    ) {}

    manifest(): Record<string, unknown> {
        return { values: this.values, name: this.name, vendor: VENDOR, material: MATERIAL };
    }
}
export { Record_ as Record };

export const COLUMNS = ["beltType", "width", "backThickness"];
export const SEAT_MATE_CONNECTOR = "mateConnector";

export interface CatalogSpec {
    /** Its `PrintedBeltCatalog`, which the feature looks its widths up in */
    catalog: string;
    /** Each belt type offered, most used first, with the widths it's printed in */
    types: [string, string[]][];
}

/**
 * One part set's studio, laid out from the belts it offers, and its records: what FRCDesign indexes. A record has no
 * teeth or color, so it names every belt of its type, width and back.
 */
export class Catalog {
    readonly table: LookupTable;
    readonly studios: Record<string, ConfiguredStudio>;
    readonly records: Record<string, KeyMap<Key, Record_>>;
    readonly belts: Key[] = [];

    constructor(readonly spec: CatalogSpec) {
        for (const [beltType, widths] of spec.types) {
            for (const width of widths) {
                for (const back of BACK_THICKNESSES_MM[beltType]!) this.belts.push([beltType, width, backId(back)]);
            }
        }
        this.table = new LookupTable(COLUMNS, this.belts);
        const types = spec.types.map(([beltType]) => beltType);
        const [defaultType, defaultWidths] = spec.types[0]!;
        const table = [
            new Input({
                id: "beltType",
                name: "Belt type",
                parameter: "beltType",
                options: types.map((id) => new Option({ id, name: BELT_TYPE_NAMES[id]!, value: id })),
                enumName: PrintedBeltType.name,
                default: defaultType
            }),
            new Input({
                id: "width",
                name: "Width",
                parameter: "width",
                kind: "length",
                options: Object.values(WIDTHS).map((width) => new Option(width)),
                default: defaultWidths[0]
            }),
            new Input({
                id: "backThickness",
                name: "Back thickness",
                parameter: "backThickness",
                kind: "length",
                options: ALL_BACK_THICKNESSES_MM.map(
                    (back) => new Option({ id: backId(back), name: `${pyIntOrFloat(back)} mm`, value: `${pyIntOrFloat(back)} mm` })
                ),
                default: backId(BACK_THICKNESSES_MM[defaultType]![0]!)
            })
        ].map((input) => this.table.input(input));
        this.studios = {
            printedBelt: new ConfiguredStudio({
                name: "printedBelt",
                feature: "printedBelt",
                inputs: [
                    table[0]!,
                    table[1]!,
                    new Input({
                        id: "teeth",
                        name: "Teeth",
                        parameter: "teeth",
                        kind: "variable",
                        min: MIN_TEETH,
                        max: MAX_TEETH,
                        default: String(DEFAULT_TEETH)
                    }),
                    table[2]!,
                    new Input({
                        id: "color",
                        name: "Color",
                        parameter: "color",
                        options: COLORS.map(([id, name]) => new Option({ id, name, value: id })),
                        enumName: PrintedBeltColor.name
                    }),
                    // Fixed, so never shown: the feature's set to it on insertion
                    new Input({
                        id: "catalog",
                        name: "Catalog",
                        parameter: "catalog",
                        options: [new Option({ id: spec.catalog, name: spec.catalog, value: spec.catalog })],
                        enumName: PrintedBeltCatalog.name
                    })
                ],
                tab: `Printed Belt (${VENDOR})`,
                mateConnector: SEAT_MATE_CONNECTOR
            })
        };
        this.records = {
            printedBelt: new KeyMap(
                keyOf,
                this.belts.map((key): [Key, Record_] => [key, new Record_(this.table.shown(key), recordName(key))])
            )
        };
    }

    /** What reads the set outside Onshape: its studio and records, and each belt type's widths and backs. */
    manifest(locations: Record<string, unknown>, source: string): Record<string, unknown> {
        return {
            source: `featurescripts/printedBelts/${source}`,
            studios: Object.fromEntries(
                Object.entries(this.studios).map(([name, studio]) => [
                    name,
                    {
                        ...studio.manifest(),
                        location: locations[name] ?? null,
                        records: this.records[name]!.values().map((record) => record.manifest())
                    }
                ])
            ),
            belts: this.spec.types.map(([beltType, widths]) => ({
                beltType,
                pitch: pyRound(PITCHES_MM[beltType]! / 1000, 9),
                widths: widths.map((width) => pyRound(WIDTHS[width]!.mm / 1000, 9)),
                backThicknesses: BACK_THICKNESSES_MM[beltType]!.map((back) => pyRound(back / 1000, 9))
            })),
            teeth: { min: MIN_TEETH, max: MAX_TEETH, default: DEFAULT_TEETH }
        };
    }
}

function recordName([beltType, width, back]: Key): string {
    const thickness = ALL_BACK_THICKNESSES_MM.find((each) => backId(each) === back)!;
    return beltName(beltType!, WIDTHS[width!]!.mm, thickness);
}

// Robot belt's widths for each: FRC's 5mm HTD comes in 9 and 15 mm, from WCP, AndyMark and The Thrifty Bot; FTC's are
// goBILDA's and REV's
export const FRC = new Catalog({
    catalog: "FRC",
    types: [
        ["_5_MM_HTD", ["MM_9", "MM_15"]],
        ["_3_MM_GT2", ["MM_9"]],
        ["RT25", ["IN_0_5"]]
    ]
});
export const FTC = new Catalog({
    catalog: "FTC",
    types: [
        ["_5_MM_HTD", ["MM_9"]],
        ["_3_MM_HTD", ["MM_15"]],
        ["_2_MM_GT2", ["MM_6"]],
        ["_3_MM_GT2", ["MM_9"]]
    ]
});

export const STUDIOS = FRC.studios;
export const RECORDS = FRC.records;

// Where the studio was last released: `fs release printedBelts` records it beside this file, FTC's beside
// ftcPrintedBeltTables.ts
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function widthsCode(catalog: Catalog): string {
    const entries = catalog.spec.types.map(
        ([beltType, widths]) => `        ${PrintedBeltType.get(beltType)} : [${widths.map((width) => mm(WIDTHS[width]!.mm)).join(", ")}]`
    );
    return `    ${PrintedBeltCatalog.get(catalog.spec.catalog)} : {\n${entries.join(",\n")}\n    }`;
}

export const CONTENTS = [
    new Import("released/belt/robotBeltTables.gen.fs"),
    PrintedBeltType,
    PrintedBeltCatalog,
    PrintedBeltColor,
    new Code(
        "/** Robot belt's type for each, whose teeth a printed belt has. */\nexport const BELT_TYPES = {\n" +
            PrintedBeltType.values.map((value) => `    ${PrintedBeltType.get(value)} : ${BeltType.get(value)}`).join(",\n") +
            "\n};"
    ),
    new Code(
        "/** The widths each catalog prints each belt type in: the width input shows only where there's more than one. */\n" +
            "export const PRINTED_BELT_WIDTHS = {\n" +
            [FRC, FTC].map(widthsCode).join(",\n") +
            "\n};"
    ),
    new Code(`/** Every printed belt's vendor. */\nexport const PRINTED_BELT_VENDOR = "${VENDOR}";`),
    new Code(
        "/** Each color's appearance. */\nexport const PRINTED_BELT_COLORS = {\n" +
            COLORS.map(
                ([id, , rgb]) => `    ${PrintedBeltColor.get(id)} : color(${rgb.map((channel) => `${channel} / 255`).join(", ")})`
            ).join(",\n") +
            "\n};"
    )
];

export const EXPORTS = {
    "printedBelts.gen.json": jsonDumps(FRC.manifest(LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
