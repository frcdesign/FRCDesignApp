/**
 * FRCDesign's library swerve modules, generated for FRCDesignApp: each module one part, united from the parts its
 * `models/<vendor>-<model>.json` places, each part one of its vendor's in `parts/<vendor>.json`.
 *
 * A part is built from a few measured numbers (`swerveParts.fs`): a plate or block as its exact section layers, a
 * cylinder, a belt round two pulleys, a turned profile, one of the library's wheels, or the module's chosen motor
 * from the motor part set. Plates and blocks are measured from FRCDesign's STEP exports with
 * `fs/src/cli/measure-solids.ts`; gears, pulleys and belts are cylinders and bands. No STEP file is read here.
 *
 * The studio asks Vendor and Model, then the model's own options, each shown only where the model offers more than one
 * (`LookupTable`). A model's placements are rigid transforms, rows of `[R | t]` with `t` in inches, from its part's
 * frame into the feature's: the frame's outer corner at the origin, its top at z = 0, the module in +X +Y. A placement
 * with `when` is built only with the options it names, as the motor part set's operations are.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { Enum, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { MOTORS as MOTOR_SHAPES } from "../motorParts/motorPartTables.ts";
import { modelPart, type SwervePart } from "./lib/parts.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const MODELS_FOLDER = join(FOLDER, "models");
export const PARTS_FOLDER = join(FOLDER, "parts");

/** Rows of a rigid transform, `[R | t]`, `t` in inches. */
export type Rows = [number[], number[], number[]];
/** The options a placement is built with: each column it names, one of its values. */
export type When = Record<string, string[]>;

/** One of the vendor's parts, by name, placed. */
export interface Placement {
    part: string;
    transform: Rows;
    when?: When;
}

/** A height, in inches, for the options `when` names: the first that meets them holds. */
export interface Height {
    z: number;
    when?: When;
}

export interface Model {
    source: string;
    vendor: string;
    /** The vendor's full name, the part's Vendor property. */
    vendorName: string;
    model: string;
    /** The model as the dialog shows it. */
    modelName: string;
    name: string;
    /** How the dialog shows each option the model offers. */
    optionNames: Record<string, string>;
    /** Each column's options, in the order the dialog lists them. A motor's is the motor part set's `Motor` id. */
    options: Record<string, string[]>;
    /** Options for its motors other than the motor part set's defaults, by motor. */
    motorChoices?: Record<string, Record<string, string>>;
    steeringAxis: [number, number];
    /** The frame's face against the module. */
    frameFace: Height[];
    /** The floor, under the wheel. */
    floor: Height[];
    parts: Placement[];
    /** The vendor's part numbers: the first that meets the options holds. */
    partNumbers?: { partNumber: string; when?: When }[];
    /** Its published weight without motors, in pounds: the first that meets the options holds. */
    weights?: { pounds: number; when?: When }[];
}

export const COLUMNS = ["vendor", "model", "layout", "driveMotor", "steeringMotor", "wheel", "liftKit", "lPlate", "cornerBlocks", "mount", "controllerBracket"];
const OPTION_COLUMNS = COLUMNS.slice(2);

const files = definitionFiles();
export const MODELS: Model[] = files
    .walk(MODELS_FOLDER, ".json")
    .sort()
    .map((path) => JSON.parse(files.readText(path)) as Model);

/** Each vendor's parts, by name. */
export const PARTS: Record<string, Record<string, SwervePart>> = Object.fromEntries(
    MODELS.map((model) => model.vendor)
        .filter((vendor, i, all) => all.indexOf(vendor) === i)
        .map((vendor) => [vendor, JSON.parse(files.readText(join(PARTS_FOLDER, `${vendor.toLowerCase()}.json`))) as Record<string, SwervePart>])
);

/** The columns that are switches, by their names: their options are "false" and "true". */
const SWITCHES: Record<string, string> = { liftKit: "Lift kit", controllerBracket: "Motor controller bracket" };

const offered = (model: Model, column: string): string[] => model.options[column] ?? (column in SWITCHES ? ["false"] : ["NONE"]);

for (const model of MODELS) {
    for (const column of Object.keys(model.options)) {
        if (!OPTION_COLUMNS.includes(column)) throw new Error(`${model.model} offers ${column}, which isn't a column`);
    }
    for (const placement of model.parts) {
        if (PARTS[model.vendor]![placement.part] === undefined) throw new Error(`${model.model} places ${placement.part}, which parts/${model.vendor.toLowerCase()}.json lacks`);
        for (const [column, values] of Object.entries(placement.when ?? {})) {
            for (const value of values) {
                if (!offered(model, column).includes(value)) throw new Error(`${model.model} places ${placement.part} with ${column} ${value}, which it doesn't offer`);
            }
        }
    }
    for (const column of ["driveMotor", "steeringMotor"]) {
        for (const motor of offered(model, column)) {
            if (motor !== "NONE" && !MOTOR_SHAPES.some((shape) => shape.id === motor)) throw new Error(`${model.model}'s ${column} ${motor} isn't a library motor`);
        }
    }
}

// Configuration

/** Every value of a column, in the order models give them, `last` after them. */
function enumeration(name: string, column: string, last: string[] = []): Enum {
    const names: Record<string, string> = {};
    for (const model of MODELS) {
        const values = column === "vendor" ? [model.vendor] : column === "model" ? [model.model] : offered(model, column);
        for (const value of values) {
            const shown = column === "vendor" ? model.vendor : column === "model" ? model.modelName : model.optionNames[value];
            if (shown === undefined) throw new Error(`${model.model} doesn't name its option ${value}`);
            if (names[value] !== undefined && names[value] !== shown) throw new Error(`${model.model} names ${name} ${value} "${shown}", not "${names[value]}"`);
            names[value] = shown;
        }
    }
    const ordered = [...Object.keys(names).filter((value) => !last.includes(value)), ...last.filter((value) => value in names)];
    return new Enum(name, ordered, names);
}

export const SwerveVendor = enumeration("SwerveVendor", "vendor");
export const SwerveModel = enumeration("SwerveModel", "model");
export const SwerveLayout = enumeration("SwerveLayout", "layout", ["NONE"]);
export const SwerveDriveMotor = enumeration("SwerveDriveMotor", "driveMotor", ["NONE"]);
export const SwerveSteeringMotor = enumeration("SwerveSteeringMotor", "steeringMotor", ["NONE"]);
export const SwerveWheel = enumeration("SwerveWheel", "wheel", ["NONE"]);
export const SwerveLPlate = enumeration("SwerveLPlate", "lPlate", ["NONE"]);
export const SwerveCornerBlocks = enumeration("SwerveCornerBlocks", "cornerBlocks", ["NONE"]);
export const SwerveMount = enumeration("SwerveMount", "mount", ["NONE"]);
const SWITCH_NAMES: Record<string, string> = { false: "No", true: "Yes" };

const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", SwerveVendor],
    model: ["Model", SwerveModel],
    layout: ["Layout", SwerveLayout],
    driveMotor: ["Drive motor", SwerveDriveMotor],
    steeringMotor: ["Steering motor", SwerveSteeringMotor],
    wheel: ["Wheel", SwerveWheel],
    lPlate: ["L plate", SwerveLPlate],
    cornerBlocks: ["Corner blocks", SwerveCornerBlocks],
    mount: ["Mount", SwerveMount]
};

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

const product = (lists: string[][]): string[][] =>
    lists.reduce<string[][]>((keys, list) => keys.flatMap((key) => list.map((value) => [...key, value])), [[]]);

/** Every configuration, by (vendor, model, and each option): each model's options, every way they combine. */
export const MODULES = new KeyMap<Key, Model>(
    keyOf,
    MODELS.flatMap((model) =>
        product(OPTION_COLUMNS.map((column) => offered(model, column))).map((options): [Key, Model] => [[model.vendor, model.model, ...options], model])
    )
);

// The first model's first options, unless it's SDS's MK5n, as it ships for Krakens, on 2 in tall tube with its L plate under it
const PREFERRED = ["SDS", "SDS_MK5N", "A", "KRAKEN_X60", "KRAKEN_X44", "MOLDED_SPIKE_GRIP", "false", "BELOW_FRAME", "NONE", "NONE", "false"];

export const TABLE = new LookupTable(COLUMNS, MODULES.keys());

/** An input, defaulting to `preferred` where it shows that, and otherwise to its first option shown. */
function input(id: string, preferred: string): Input {
    let spec: Input;
    if (id in SWITCHES) {
        const options = ["false", "true"].map((value) => new Option({ id: value, name: SWITCH_NAMES[value]!, value }));
        spec = new Input({ id, name: SWITCHES[id]!, parameter: id, options, kind: "switch" });
    } else {
        const [name, values] = ENUMS[id]!;
        const options = values.values.map((value) => new Option({ id: value, name: values.names![value]!, value }));
        spec = new Input({ id, name, parameter: id, options, enumName: values.name });
    }
    const made = TABLE.input(spec);
    const chosen = made.options.some((option) => option.id === preferred) ? preferred : made.options[0]!.id;
    return made.fixed ? TABLE.input(spec.replace({ default: chosen })) : made.replace({ default: chosen });
}

export const FRAME_MATE_CONNECTOR = "mateConnector";

export const STUDIOS = {
    swerveModule: new ConfiguredStudio({
        name: "swerveModule",
        feature: "librarySwerveModule",
        inputs: COLUMNS.map((id, index) => input(id, PREFERRED[index]!)),
        tab: "Swerve Module",
        mateConnector: FRAME_MATE_CONNECTOR,
        bottomMateConnector: "bottomMateConnector"
    })
};

/** A configuration's part name: its model's, and its layout where the model offers more than one. */
function partName(model: Model, layout: string): string {
    return offered(model, "layout").length > 1 ? `${model.name} (${model.optionNames[layout]})` : model.name;
}

/** One configuration of the studio: its inputs' options, and the module it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly model: Model
    ) {}

    manifest(): Record<string, unknown> {
        return { values: this.values, name: partName(this.model, this.key[2]!), vendor: this.model.vendorName };
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    swerveModule: new KeyMap(
        keyOf,
        MODULES.items().map(([key, model]): [Key, Record_] => [key, new Record_(TABLE.shown(key), key, model)])
    )
};

// Where the studio was last released: `fs release swerve` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const column = (name: string): Enum => ENUMS[name]![1];

/** `when` as FeatureScript: each column it names, to its values as enum values, or booleans for a switch. */
function whenCode(when: When | undefined): string {
    if (when === undefined) return "undefined";
    const entries = Object.entries(when).map(([name, values]) => {
        const items = values.map((value) => (name in SWITCHES ? value : column(name).get(value)));
        return `${string(name)} : [${items.join(", ")}]`;
    });
    return `{ ${entries.join(", ")} }`;
}

const heightsCode = (heights: Height[]): string =>
    `[${heights.map((height) => `{ "z" : ${number(height.z)} * inch, "when" : ${whenCode(height.when)} }`).join(", ")}]`;

const rowsCode = (rows: Rows): string => `[${rows.map((row) => `[${row.map(number).join(", ")}]`).join(", ")}]`;

/** A model's options, its placements and its heights, as `swerve.fs` reads them. */
function modelCode(model: Model): string {
    const options = OPTION_COLUMNS.map((name) => {
        const values = offered(model, name).map((value) => (name in SWITCHES ? `(${value})` : column(name).get(value)));
        return `            ${string(name)} : { ${values.map((value) => `${value} : true`).join(", ")} }`;
    });
    const motors = [...new Set(["driveMotor", "steeringMotor"].flatMap((name) => offered(model, name)).filter((motor) => motor !== "NONE"))];
    const motorChoices = motors.map((motor) => {
        const shape = MOTOR_SHAPES.find((each) => each.id === motor)!;
        const chosen = { ...Object.fromEntries((shape.inputs ?? []).map((each) => [each.id, each.default])), ...model.motorChoices?.[motor] };
        const choices = Object.entries(chosen).map(([id, value]) => {
            const spec = shape.inputs!.find((each) => each.id === id)!;
            return `${string(id)} : ${spec.kind === "boolean" ? value : `Motor${id[0]!.toUpperCase()}${id.slice(1)}.${value}`}`;
        });
        return `            ${string(motor)} : { "motor" : Motor.${motor}${choices.map((each) => ", " + each).join("")} }`;
    });
    const placements = model.parts.map(
        (placement) => `            { "part" : ${string(placement.part)}, "transform" : ${rowsCode(placement.transform)}, "when" : ${whenCode(placement.when)} }`
    );
    const names = offered(model, "layout").map((layout) => `${column("layout").get(layout)} : ${string(partName(model, layout))}`);
    return [
        "{",
        `        "vendorId" : ${column("vendor").get(model.vendor)},`,
        `        "vendor" : ${string(model.vendorName)},`,
        `        "names" : { ${names.join(", ")} },`,
        `        "options" : {\n${options.join(",\n")}\n        },`,
        `        "motors" : {\n${motorChoices.join(",\n")}\n        },`,
        `        "steeringAxis" : [${model.steeringAxis.map(number).join(", ")}],`,
        `        "frameFace" : ${heightsCode(model.frameFace)},`,
        `        "floor" : ${heightsCode(model.floor)},`,
        `        "partNumbers" : [${(model.partNumbers ?? []).map((each) => `{ "partNumber" : ${string(each.partNumber)}, "when" : ${whenCode(each.when)} }`).join(", ")}],`,
        `        "weights" : [${(model.weights ?? []).map((each) => `{ "mass" : ${number(each.pounds)} * pound, "when" : ${whenCode(each.when)} }`).join(", ")}],`,
        `        "parts" : [\n${placements.join(",\n")}\n        ]`,
        "    }"
    ].join("\n");
}

export const CONTENTS = [
    new Import("motorParts/motorPartTables.gen.fs"),
    SwerveVendor,
    SwerveModel,
    SwerveLayout,
    SwerveDriveMotor,
    SwerveSteeringMotor,
    SwerveWheel,
    SwerveLPlate,
    SwerveCornerBlocks,
    SwerveMount,
    new Code(
        "/** Each vendor's parts, by vendor and name, lengths in millimeters (see swerveTables.ts). */\nexport const SWERVE_PARTS = {\n" +
            Object.entries(PARTS)
                .map(([vendor, parts]) => {
                    const entries = Object.entries(parts).map(([name, part]) => `        ${string(name)} : ${modelPart(part, `${vendor}'s ${name}`)}`);
                    return `    ${column("vendor").get(vendor)} : {\n${entries.join(",\n")}\n    }`;
                })
                .join(",\n") +
            "\n};"
    ),
    new Code(
        "/** Each model, by model: its options, the motors they choose, and its parts placed (see swerveTables.ts). */\nexport const SWERVE_MODELS = {\n" +
            MODELS.map((model) => `    ${column("model").get(model.model)} : ${modelCode(model)}`).join(",\n") +
            "\n};"
    ),
    new Code(
        "/** Each vendor's models. */\nexport const SWERVE_VENDOR_MODELS = {\n" +
            SwerveVendor.values
                .map((vendor) => {
                    const models = MODELS.filter((model) => model.vendor === vendor).map((model) => column("model").get(model.model));
                    return `    ${column("vendor").get(vendor)} : [${models.join(", ")}]`;
                })
                .join(",\n") +
            "\n};"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/swerve/swerveTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                { ...studio.manifest(), location: LOCATIONS[name] ?? null, records: RECORDS[name]!.values().map((record) => record.manifest()) }
            ])
        ),
        vendors: SwerveVendor.values.map((id) => ({ id, name: MODELS.find((model) => model.vendor === id)!.vendorName })),
        models: MODELS.map((model) => ({ vendor: model.vendor, model: model.model, name: model.name }))
    };
}

export const EXPORTS = { "swerve.gen.json": jsonDumps(manifest(), 2) + "\n" };
