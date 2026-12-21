/**
 * 3D printed belts, generated for FRCDesignApp: closed loops of timing belt with Robot belt's teeth
 * (`released/belt/robotBeltCommon.fs`), built flat in one Part Studio whose configuration sets every parameter. Run
 * `npm run fs -- gen` after editing.
 *
 * FRC's and FTC's are one feature, each configured with its own belt types and widths (`FRC` and `FTC`), as a part
 * set of its own: this writes FRC's studio and manifest, `printedBelts.gen.json`, and ftcPrintedBeltTables.ts FTC's.
 * The studio asks Belt type, then Width where the type comes in more than one, Teeth, and Back thickness.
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

// A belt's pitch length, in mm: from a loop around two small pulleys to the largest that prints flat on a 256 mm bed
export const MIN_LENGTH_MM = 120;
export const MAX_LENGTH_MM = 650;

/** The tooth counts offered for a belt type: every count whose pitch length is in range. */
export function teethRange(beltType: string): number[] {
    const pitch = PITCHES_MM[beltType]!;
    const counts: number[] = [];
    for (let teeth = Math.ceil(MIN_LENGTH_MM / pitch); teeth * pitch <= MAX_LENGTH_MM; teeth++) counts.push(teeth);
    return counts;
}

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

// From the land between the teeth to the back: 3, 4 and 5 lines of a 0.4 mm nozzle, all thicker than a real belt's but
// 5mm HTD's (1.73 mm)
export const BACK_THICKNESSES_MM = [1.2, 1.6, 2];
export const backId = (thickness: number): string => `MM_${pyIntOrFloat(thickness).replace(".", "_")}`;

/** (belt type, width, teeth, back thickness), each its option's id */
export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** A printed belt's name, as the feature names it (`printedBeltName`). */
export function beltName(beltType: string, widthMm: number, teeth: number, backMm: number): string {
    const width = pyIntOrFloat(pyRound(widthMm, 2));
    return `${teeth}T ${BELT_TYPE_NAMES[beltType]} Printed Belt (${width} mm wide, ${pyIntOrFloat(backMm)} mm back)`;
}

// `TPU` in core/robotProperties.fs
export const MATERIAL = "TPU 95A";

/** One configuration of the studio: its inputs' options, and the belt it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly name: string
    ) {}

    manifest(): Record<string, unknown> {
        return { values: this.values, name: this.name, material: MATERIAL };
    }
}
export { Record_ as Record };

export const COLUMNS = ["beltType", "width", "teeth", "backThickness"];
export const SEAT_MATE_CONNECTOR = "mateConnector";

export interface CatalogSpec {
    /** Its `PrintedBeltCatalog`, which the feature looks its widths up in */
    catalog: string;
    /** Each belt type offered, most used first, with the widths it's printed in */
    types: [string, string[]][];
    defaults: [string, string, string, string];
}

/** One part set's studio, laid out from the belts it offers, and its records: what FRCDesign indexes. */
export class Catalog {
    readonly table: LookupTable;
    readonly studios: Record<string, ConfiguredStudio>;
    readonly records: Record<string, KeyMap<Key, Record_>>;
    readonly belts: Key[] = [];

    constructor(readonly spec: CatalogSpec) {
        for (const [beltType, widths] of spec.types) {
            for (const width of widths) {
                for (const teeth of teethRange(beltType)) {
                    for (const back of BACK_THICKNESSES_MM) this.belts.push([beltType, width, `T_${teeth}`, backId(back)]);
                }
            }
        }
        this.table = new LookupTable(COLUMNS, this.belts);
        const types = spec.types.map(([beltType]) => beltType);
        const allTeeth = [...new Set(types.flatMap(teethRange))].sort((a, b) => a - b);
        const specs = [
            new Input({
                id: "beltType",
                name: "Belt type",
                parameter: "beltType",
                options: types.map((id) => new Option({ id, name: BELT_TYPE_NAMES[id]!, value: id })),
                enumName: PrintedBeltType.name,
                default: spec.defaults[0]
            }),
            new Input({
                id: "width",
                name: "Width",
                parameter: "width",
                kind: "length",
                options: Object.values(WIDTHS).map((width) => new Option(width)),
                default: spec.defaults[1]
            }),
            new Input({
                id: "teeth",
                name: "Teeth",
                parameter: "teeth",
                kind: "integer",
                options: allTeeth.map((teeth) => new Option({ id: `T_${teeth}`, name: String(teeth), value: String(teeth) })),
                default: spec.defaults[2]
            }),
            new Input({
                id: "backThickness",
                name: "Back thickness",
                parameter: "backThickness",
                kind: "length",
                options: BACK_THICKNESSES_MM.map(
                    (back) => new Option({ id: backId(back), name: `${pyIntOrFloat(back)} mm`, value: `${pyIntOrFloat(back)} mm` })
                ),
                default: spec.defaults[3]
            })
        ];
        this.studios = {
            printedBelt: new ConfiguredStudio({
                name: "printedBelt",
                feature: "printedBelt",
                inputs: [
                    ...specs.map((input) => this.table.input(input)),
                    // Fixed, so never shown: the feature's set to it on insertion
                    new Input({
                        id: "catalog",
                        name: "Catalog",
                        parameter: "catalog",
                        options: [new Option({ id: spec.catalog, name: spec.catalog, value: spec.catalog })],
                        enumName: PrintedBeltCatalog.name
                    })
                ],
                tab: "Printed Belt",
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

    /** What reads the set outside Onshape: its studio and records, and each belt type's widths and tooth counts. */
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
            belts: this.spec.types.map(([beltType, widths]) => {
                const teeth = teethRange(beltType);
                return {
                    beltType,
                    pitch: pyRound(PITCHES_MM[beltType]! / 1000, 9),
                    widths: widths.map((width) => pyRound(WIDTHS[width]!.mm / 1000, 9)),
                    minTeeth: teeth[0],
                    maxTeeth: teeth[teeth.length - 1]
                };
            }),
            backThicknesses: BACK_THICKNESSES_MM.map((back) => pyRound(back / 1000, 9))
        };
    }
}

function recordName([beltType, width, teeth, back]: Key): string {
    const thickness = BACK_THICKNESSES_MM.find((each) => backId(each) === back)!;
    return beltName(beltType!, WIDTHS[width!]!.mm, Number(teeth!.slice(2)), thickness);
}

// Robot belt's widths for each: FRC's 5mm HTD comes in 9 and 15 mm, from WCP, AndyMark and The Thrifty Bot; FTC's are
// goBILDA's and REV's
export const FRC = new Catalog({
    catalog: "FRC",
    types: [
        ["_5_MM_HTD", ["MM_9", "MM_15"]],
        ["_3_MM_GT2", ["MM_9"]],
        ["RT25", ["IN_0_5"]]
    ],
    defaults: ["_5_MM_HTD", "MM_9", "T_60", "MM_1_6"]
});
export const FTC = new Catalog({
    catalog: "FTC",
    types: [
        ["_5_MM_HTD", ["MM_9"]],
        ["_3_MM_HTD", ["MM_15"]],
        ["_2_MM_GT2", ["MM_6"]],
        ["_3_MM_GT2", ["MM_9"]]
    ],
    defaults: ["_5_MM_HTD", "MM_9", "T_60", "MM_1_6"]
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
    )
];

export const EXPORTS = {
    "printedBelts.gen.json": jsonDumps(FRC.manifest(LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
