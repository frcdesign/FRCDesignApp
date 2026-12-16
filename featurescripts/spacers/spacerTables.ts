/**
 * FRCDesign's library spacers, generated for FRCDesignApp: round spacers for screws and shafts, and hex shaft spacers,
 * read from FRCDesign's hand-made spacers (their records in `vendor/frcdesign-spacers.json`, which
 * `npx tsx featurescripts/spacers/spacerTables.ts fetch` refreshes). Each record's name gives its length, outer diameter
 * and material; its library part gives its vendor and bore (`LIBRARY_PARTS`).
 *
 * The studio asks Vendor, then Bore, Size, Material, Outer diameter, and Length, each shown only where more than one is
 * made with the choices before it (`LookupTable`), as the bushings' are.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import * as library from "../../fs/src/cli/library.ts";
import { Enum, inch, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound, sortedByKey } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const SNAPSHOT = join(FOLDER, "vendor", "frcdesign-spacers.json");

/** The library parts read, by FRCDesign's name: each one's vendor, bore, and size. */
export const LIBRARY_PARTS: Record<string, [string, string, string]> = {
    '#8 Aluminum Spacer (AM)': ["ANDYMARK", "ROUND", "NO_8"],
    '#10 Spacer (AM)': ["ANDYMARK", "ROUND", "NO_10"],
    '#10 Aluminum Spacer (WCP)': ["WCP", "ROUND", "NO_10"],
    '#10 Nylon Spacer (REV)': ["REV", "ROUND", "NO_10"],
    '#10 Aluminum Spacer (MCM)': ["MCMASTER", "ROUND", "NO_10"],
    '1/4" ID Aluminum Spacer (AM)': ["ANDYMARK", "ROUND", "IN_1_4"],
    '3/8" ID Spacer (AM)': ["ANDYMARK", "ROUND", "IN_3_8"],
    '1/2" ID Spacer (AM)': ["ANDYMARK", "ROUND", "IN_1_2"],
    '1/2" Hex Shaft Spacer (AM)': ["ANDYMARK", "HEX", "IN_1_2"],
    '1/2" Hex Shaft Spacer (WCP)': ["WCP", "HEX", "IN_1_2"],
    '1/2" Hex Shaft Spacer (REV)': ["REV", "HEX", "IN_1_2"],
    '1/2" Hex Shaft Spacer (TTB)': ["THRIFTYBOT", "HEX", "IN_1_2"],
    '1/2" Rounded Hex Shaft Spacer (Swyft)': ["SWYFT", "HEX", "IN_1_2"],
    '3/8" Hex Shaft Spacer (AM)': ["ANDYMARK", "HEX", "IN_3_8"],
    '3/8" Hex Shaft Spacer (WCP)': ["WCP", "HEX", "IN_3_8"],
    '3/8" Hex Shaft Spacer (Swyft)': ["SWYFT", "HEX", "IN_3_8"]
};

if (scriptArguments(import.meta.url)?.join(" ") === "fetch") {
    await library.fetch(SNAPSHOT, Object.keys(LIBRARY_PARTS));
    process.exit();
}

export const INCH = 0.0254;

export const SpacerVendor = new Enum("SpacerVendor", ["WCP", "REV", "ANDYMARK", "THRIFTYBOT", "SWYFT", "MCMASTER"], {
    WCP: "WCP",
    REV: "REV",
    ANDYMARK: "AndyMark",
    THRIFTYBOT: "ThriftyBot",
    SWYFT: "Swyft",
    MCMASTER: "McMaster-Carr"
});
const VENDOR_NAMES: Record<string, string> = {
    WCP: "West Coast Products",
    REV: "REV Robotics",
    ANDYMARK: "AndyMark",
    THRIFTYBOT: "The Thrifty Bot",
    SWYFT: "Swyft Robotics",
    MCMASTER: "McMaster-Carr"
};

export const SpacerBore = new Enum("SpacerBore", ["ROUND", "HEX"], { ROUND: "Round", HEX: "Hex" });

/** Each size's name, and its bore in inches: a round bore's diameter, or a hex's nominal across its flats. */
export const SIZES: Record<string, [string, number]> = {
    NO_8: ["#8", 0.17],
    NO_10: ["#10", 0.196],
    IN_1_4: ["1/4 in", 0.25],
    IN_3_8: ["3/8 in", 0.375],
    IN_1_2: ["1/2 in", 0.5]
};
/** A hex bore, in inches: across its flats, and the diameter its corners are rounded to where they are. */
export class HexBore {
    constructor(
        readonly acrossFlats: number,
        readonly rounded?: number
    ) {}
}
// Each vendor's hex bores, by (vendor, size), measured from the Profile sketch of its tab in FRCDesignLib's spacers
// document (c4dcc85e670893bc8e75e785): sharp where it's a plain hexagon, rounded where a circle trims its corners
export const HEX_BORES = new KeyMap<readonly [string, string], HexBore>((key) => key.join("\u0000"), [
    // a0fe5a98ea2e56e86865e9d5, e61308fea2ab20cd1ca6df5a
    [["ANDYMARK", "IN_1_2"], new HexBore(0.501)],
    [["ANDYMARK", "IN_3_8"], new HexBore(0.376)],
    // 0383171bda5db2409b9b6f58, 6e2f0baa524c49b23be08886
    [["WCP", "IN_1_2"], new HexBore(0.51)],
    [["WCP", "IN_3_8"], new HexBore(0.385)],
    // feedaede8bde747e2e1111fa
    [["THRIFTYBOT", "IN_1_2"], new HexBore(0.51)],
    // d7cf478306805cac836721dc
    [["REV", "IN_1_2"], new HexBore(0.5, 0.54)],
    // b3f187177be976127f350315 and ad20941a6a7a99e34f00e24b model a round bore, so these are rounded as the bearings and
    // Robot shaft round them (spacers.md's Issues found)
    [["SWYFT", "IN_1_2"], new HexBore(0.5, 13.75 / 25.4)],
    [["SWYFT", "IN_3_8"], new HexBore(0.375, 10.25 / 25.4)]
]);

// Each material: its name, its FeatureScript material, and its appearance
export const MATERIALS: Record<string, [string, string, string]> = {
    ALUMINUM: ["Aluminum", "ALUMINUM", "MEDIUM_GRAY"],
    STEEL: ["Steel", "STEEL", "ZINC_COATED_STEEL"],
    BRASS: ["Brass", "SPACER_BRASS", "BRASS_YELLOW"],
    NYLON: ["Nylon", "NYLON", "WHITE"],
    ACETAL: ["Acetal", "ACETAL", "BLACK"],
    POLYCARBONATE: ["Polycarbonate", "POLYCARBONATE", "CLEAR"],
    POLYPROPYLENE: ["Polypropylene", "POLYPROPYLENE", "BLACK"]
};
export const SpacerMaterial = new Enum(
    "SpacerMaterial",
    Object.keys(MATERIALS),
    Object.fromEntries(Object.entries(MATERIALS).map(([id, [name]]) => [id, name]))
);

/** A length or diameter as a record spells it, like `1-1/8`, `1 1/8`, `.720`, or `20mm`: its value in inches, and its name. */
export class Size {
    constructor(
        readonly inches: number,
        readonly name: string,
        readonly id: string
    ) {}
}

export function parseSize(text: string, prefix: string): Size {
    const metric = /^([\d.]+)mm$/.exec(text);
    if (metric) {
        const value = Number(metric[1]);
        return new Size(value / 25.4, `${metric[1]} mm`, `MM_${metric[1]!.replace(".", "_")}`);
    }
    const spelled = text.replace(" ", "-").replace(/^\./, "0.");
    const match = /^(?:(\d+)-)?(?:(\d+)\/(\d+)|(\d+(?:\.\d+)?))$/.exec(spelled);
    if (!match) throw new Error(`Can't read the size ${text}`);
    const whole = Number(match[1] ?? 0);
    const value = match[4] !== undefined ? Number(match[4]) : whole + Number(match[2]) / Number(match[3]);
    return new Size(value, `${spelled} in`, `${prefix}_${spelled.replace(/[-/.]/g, "_")}`);
}

// A record's name: its size and bore, any material, then its length, outer diameter, and any material
const RECORD =
    /^(?:#\d+|[\d/]+" (?:ID|Hex))(?: Shaft)? (?:(?<before>Aluminum|Nylon|Steel|Brass) )?Spacer \((?<length>[\d./ -]+)"? L,? (?<od>[\d./-]+mm|[\d./-]+)"? OD(?:, (?<after>Polycarbonate|Polypropylene|Acetal))?\)$/;

export class Spacer {
    constructor(
        readonly bore: string,
        readonly size: string,
        readonly material: string,
        readonly outerDiameter: Size,
        readonly length: Size
    ) {}
}

/** A record's spacer, from its name and its library part's bore and size. */
export function parse(recordName: string, partName: string, bore: string, size: string): Spacer {
    const match = RECORD.exec(recordName);
    if (match === null) throw new Error(`Can't read ${recordName}`);
    const groups = match.groups!;
    const material = (groups.before ?? groups.after ?? (partName.includes("Aluminum") ? "Aluminum" : undefined))?.toUpperCase();
    if (material === undefined) throw new Error(`${recordName} names no material`);
    return new Spacer(bore, size, material, parseSize(groups.od!, "OD"), parseSize(groups.length!, "IN"));
}

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

export class Stock {
    constructor(readonly partNumber: string | null) {}
}

/** Every spacer the library parts' records name, by (vendor, bore, size, material, outer diameter, length): the first of two the same. */
function catalog(): KeyMap<Key, [Spacer, Stock]> {
    const parts = library.load(definitionFiles(), SNAPSHOT);
    const found = new KeyMap<Key, [Spacer, Stock]>(keyOf);
    for (const [partName, [vendor, bore, size]] of Object.entries(LIBRARY_PARTS)) {
        for (const record of library.records(parts[partName]!)) {
            const spacer = parse(record.name, partName, bore, size);
            const key = [vendor, bore, size, spacer.material, spacer.outerDiameter.id, spacer.length.id];
            if (!found.has(key)) found.set(key, [spacer, new Stock(record.partNumber ?? null)]);
        }
    }
    return found;
}

export const SPACERS = catalog();

function sizesEnum(name: string, pick: (spacer: Spacer) => Size): Enum {
    const sizes = new Map(SPACERS.values().map(([spacer]) => [pick(spacer).id, pick(spacer)]));
    const sorted = sortedByKey([...sizes.values()], (size) => [size.inches]);
    return new Enum(name, sorted.map((size) => size.id), Object.fromEntries(sorted.map((size) => [size.id, size.name])));
}

export const SpacerSize = new Enum(
    "SpacerSize",
    Object.keys(SIZES).filter((id) => SPACERS.keys().some((key) => key[2] === id)),
    Object.fromEntries(Object.entries(SIZES).map(([id, [name]]) => [id, name]))
);
export const SpacerOuterDiameter = sizesEnum("SpacerOuterDiameter", (spacer) => spacer.outerDiameter);
export const SpacerLength = sizesEnum("SpacerLength", (spacer) => spacer.length);

export function spacerName(spacer: Spacer): string {
    const size = SIZES[spacer.size]![0];
    const bore = spacer.bore === "ROUND" ? (size.startsWith("#") ? size : `${size} ID`) : `${size} Hex`;
    return `${bore} ${MATERIALS[spacer.material]![0]} Spacer (${spacer.length.name} L, ${spacer.outerDiameter.name} OD)`;
}

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly name: string,
        readonly vendor: string,
        readonly stock: Stock,
        readonly spacer: Spacer
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.name,
            vendor: VENDOR_NAMES[this.vendor],
            ...(this.stock.partNumber ? { partNumber: this.stock.partNumber } : {}),
            material: MATERIALS[this.spacer.material]![0]
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "bore", "size", "material", "outerDiameter", "length"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", SpacerVendor],
    bore: ["Bore", SpacerBore],
    size: ["Size", SpacerSize],
    material: ["Material", SpacerMaterial],
    outerDiameter: ["Outer diameter", SpacerOuterDiameter],
    length: ["Length", SpacerLength]
};
// WCP's #10 aluminum spacer, 1/2 in long: FRCDesign's spacer studio's own
export const DEFAULTS = ["WCP", "ROUND", "NO_10", "ALUMINUM", "OD_3_8", "IN_1_2"];

export const TABLE = new LookupTable(COLUMNS, SPACERS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    spacer: new ConfiguredStudio({
        name: "spacer",
        feature: "librarySpacer",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Spacer",
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    spacer: new KeyMap(
        keyOf,
        SPACERS.items().map(([key, [spacer, stock]]): [Key, Record_] => [
            key,
            new Record_(TABLE.shown(key), spacerName(spacer), key[0]!, stock, spacer)
        ])
    )
};

// Where the studio was last released: `fs release spacers` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function fields(values: Record<string, string>): string {
    return "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

function nested(table: [Key, string][], enums: Enum[], indent = 0): string {
    const groups = new Map<string, [Key, string][]>();
    for (const [key, value] of table) {
        if (!groups.has(key[0]!)) groups.set(key[0]!, []);
        groups.get(key[0]!)!.push([key.slice(1), value]);
    }
    const pad = " ".repeat(indent);
    const entries = [...groups].map(
        ([first, rest]) =>
            `${pad}    ${enums[0]!.get(first)} : ` +
            (enums.length === 1 ? rest.find(([key]) => key.length === 0)![1] : nested(rest, enums.slice(1), indent + 4))
    );
    return "{\n" + entries.join(",\n") + `\n${pad}}`;
}

function spacerFields(key: Key, spacer: Spacer, stock: Stock): string {
    const [, material, appearance] = MATERIALS[spacer.material]!;
    return fields({
        boreShape: boreFields(key[0]!, spacer.bore, spacer.size),
        outerDiameter: inch(pyRound(spacer.outerDiameter.inches, 6)),
        length: inch(pyRound(spacer.length.inches, 6)),
        name: string(spacerName(spacer)),
        vendor: string(VENDOR_NAMES[key[0]!]!),
        ...(stock.partNumber ? { partNumber: string(stock.partNumber) } : {}),
        material,
        appearance
    });
}

function boreFields(vendor: string, bore: string, size: string): string {
    if (bore === "ROUND") return fields({ diameter: inch(SIZES[size]![1]) });
    const hex = HEX_BORES.get([vendor, size]);
    if (hex === undefined) throw new Error(`No source gives ${vendor}'s ${size} hex bore`);
    return fields({
        acrossFlats: inch(hex.acrossFlats),
        ...(hex.rounded === undefined ? {} : { diameter: inch(pyRound(hex.rounded, 6)) })
    });
}

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    SpacerVendor,
    SpacerBore,
    SpacerSize,
    SpacerMaterial,
    SpacerOuterDiameter,
    SpacerLength,
    new Code(
        "// Materials robotProperties.fs has none of\n" +
            'export const SPACER_BRASS = material("Brass", 8.5 * gram / centimeter ^ 3);\n' +
            'export const POLYCARBONATE = material("Polycarbonate", 1.2 * gram / centimeter ^ 3);\n' +
            'export const POLYPROPYLENE = material("Polypropylene", 0.905 * gram / centimeter ^ 3);\n' +
            "export const CLEAR = color(225 / 255, 235 / 255, 240 / 255, 0.6);"
    ),
    new Code(
        "/**\n * What each vendor makes, by vendor, bore, size, material, outer diameter, and length: each spacer's bore" +
            " (`boreShape`:\n * a round bore's `diameter`, or a hex's `acrossFlats` and any `diameter` its corners are rounded to)," +
            " sizes, and\n * properties.\n */\nexport const SPACERS = " +
            nested(
                SPACERS.items().map(([key, [spacer, stock]]): [Key, string] => [key, spacerFields(key, spacer, stock)]),
                [SpacerVendor, SpacerBore, SpacerSize, SpacerMaterial, SpacerOuterDiameter, SpacerLength]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/spacers/spacerTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: LOCATIONS[name] ?? null,
                    records: RECORDS[name]!.values().map((record) => record.manifest())
                }
            ])
        ),
        vendors: SpacerVendor.values.map((id) => ({ id, name: SpacerVendor.names![id] })),
        spacers: SPACERS.items().map(([[vendor, bore, size, material, outerDiameter, length], [spacer, stock]]) => ({
            vendor,
            bore,
            size,
            material,
            outerDiameter: pyRound(spacer.outerDiameter.inches * INCH, 9),
            length: pyRound(spacer.length.inches * INCH, 9),
            outerDiameterId: outerDiameter,
            lengthId: length,
            ...(stock.partNumber ? { partNumber: stock.partNumber } : {})
        }))
    };
}

export const EXPORTS = { "spacers.gen.json": jsonDumps(manifest(), 2) + "\n" };
