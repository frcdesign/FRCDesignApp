/**
 * FRCDesign's library bushings, generated for FRCDesignApp: flanged bushings, from FRCDesign's hand-made Flanged Bushing
 * (its records in `vendor/frcdesign-bushings.json`, which `npx tsx featurescripts/bushings/bushingTables.ts fetch`
 * refreshes), with each flange as its vendor's STEP file, store, or FRCDesign's own model of it gives it (`FLANGES`,
 * sources in `vendor/`). WCP's and ThriftyBot's are offered (`VENDORS`); VEX no longer sells bushings, and REV sells one.
 *
 * Generic offers every bushing a vendor does. The studio asks Vendor, then Bore, Size, Material, and Dimensions (outer
 * diameter by width), each shown only where more than one is made with the choices before it (`LookupTable`), as the
 * bearings' are. Every vendor makes both bores and several sizes of each, so the bore and size always show.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import * as library from "../../fs/src/cli/library.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Enum, inch, mm, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyFormatG, pyRound, sortedByKey } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const SNAPSHOT = join(FOLDER, "vendor", "frcdesign-bushings.json");
export const LIBRARY_PART = "Flanged Bushing";

if (scriptArguments(import.meta.url)?.join(" ") === "fetch") {
    await library.fetch(SNAPSHOT, [LIBRARY_PART]);
    process.exit();
}

export const INCH = 0.0254;

const productPage = productPages(definitionFiles(), dirname(FOLDER));

export const BushingVendor = new Enum("BushingVendor", ["GENERIC", "WCP", "THRIFTYBOT"], {
    GENERIC: "Generic",
    WCP: "WCP",
    THRIFTYBOT: "ThriftyBot"
});
// The vendors offered, by FRCDesign's names: the rest's records (VEX's and REV's) are left out
export const VENDORS: Record<string, string> = { Generic: "GENERIC", "West Coast Products": "WCP", "The Thrifty Bot": "THRIFTYBOT" };
const VENDOR_NAMES: Record<string, string> = { WCP: "West Coast Products", THRIFTYBOT: "The Thrifty Bot" };

export const BushingMaterial = new Enum("BushingMaterial", ["BRONZE", "NYLON"], { BRONZE: "Bronze", NYLON: "Nylon" });
const MATERIALS: Record<string, [string, string]> = { BRONZE: ["BRONZE", "BRASS_YELLOW"], NYLON: ["NYLON", "BLACK"] };

export const BushingBore = new Enum("BushingBore", ["ROUNDED_HEX", "ROUND"], { ROUNDED_HEX: "Rounded hex", ROUND: "Round" });

// Nominal sizes, in inches: across a hex's flats, or a round bore's diameter
export const SIZES: Record<string, [string, number]> = {
    IN_1_2: ["1/2 in", 0.5],
    IN_3_8: ["3/8 in", 0.375],
    IN_1_4: ["1/4 in", 0.25],
    IN_3_4: ["3/4 in", 0.75],
    IN_7_8: ["7/8 in", 0.875],
    IN_1: ["1 in", 1.0]
};
// Rounded hex corners, as the bearings and Robot shaft round them
export const ROUNDED_DIAMETERS: Record<string, string> = { IN_1_2: mm(13.75), IN_3_8: mm(10.25) };

// FRCDesign's Dimensions options name a bushing's bore, size, outer diameter, width, and any step, flange, or material
const DIMENSIONS =
    /^(?:(?<hex>[\d/]+)" Rounded Hex ID|(?<round>[\d.]+)" ID) x (?<od>[\d.]+)" OD x (?<width>[\d.]+)" WD(?: \((?:(?<step>[\d.]+)" OD Step|(?<flange>[\d.]+)" OD Flange|(?<material>Bronze|Nylon))\))?$/;
const ROUND_SIZES = new Map([
    [0.25, "IN_1_4"],
    [0.375, "IN_3_8"],
    [0.5, "IN_1_2"],
    [0.75, "IN_3_4"],
    [0.875, "IN_7_8"],
    [1.0, "IN_1"]
]);
const HEX_SIZES: Record<string, string> = { "1/2": "IN_1_2", "3/8": "IN_3_8" };

/** A bushing's flange, in inches. */
export class Flange {
    constructor(
        readonly diameter: number,
        readonly thickness: number
    ) {}
}

/** (material, bore, size, outer diameter, width) */
export type Made = readonly [string, string, string, number, number];
const madeKey = (key: Made): string => JSON.stringify(key);

// By (material, bore, size, outer diameter, width), from each source in vendor/; Generic's of the same are the same
export const FLANGES = new KeyMap<Made, Flange>(madeKey, [
    // TTB-0266.stp
    [["BRONZE", "ROUNDED_HEX", "IN_3_8", 0.625, 0.375], new Flange(0.75, 0.0825)],
    // TTB-0267.stp
    [["BRONZE", "ROUNDED_HEX", "IN_1_2", 0.75, 0.333], new Flange(0.875, 0.083)],
    // TTB-0004, the Thrifty Bushing: "0.375 in overall width / 0.125 in thick flange, 0.75 in body outer diameter,
    // 0.875 in flange outer diameter" (its store's description)
    [["NYLON", "ROUNDED_HEX", "IN_1_2", 0.75, 0.375], new Flange(0.875, 0.125)],
    // TTB-0268.stp, TTB-0269.stp, TTB-0270.stp
    [["BRONZE", "ROUND", "IN_3_4", 1.125, 0.333], new Flange(1.225, 0.083)],
    [["BRONZE", "ROUND", "IN_7_8", 1.125, 0.333], new Flange(1.225, 0.083)],
    [["BRONZE", "ROUND", "IN_1", 1.125, 0.333], new Flange(1.225, 0.083)],
    // wcp-bushings.json: FRCDesign's models of WCP's, each 0.3125 in wide with a 0.0625 in flange
    [["BRONZE", "ROUNDED_HEX", "IN_1_2", 0.75, 0.313], new Flange(0.875, 0.0625)],
    [["BRONZE", "ROUNDED_HEX", "IN_3_8", 0.625, 0.313], new Flange(0.75, 0.0625)],
    [["BRONZE", "ROUND", "IN_1_4", 0.5, 0.313], new Flange(0.625, 0.0625)],
    [["BRONZE", "ROUND", "IN_3_8", 0.625, 0.313], new Flange(0.75, 0.0625)],
    [["BRONZE", "ROUND", "IN_1_2", 0.75, 0.313], new Flange(0.875, 0.0625)],
    [["BRONZE", "ROUND", "IN_3_4", 0.875, 0.313], new Flange(1.0, 0.0625)],
    [["BRONZE", "ROUND", "IN_1", 1.125, 0.313], new Flange(1.25, 0.0625)]
]);

export class Bushing {
    constructor(
        readonly material: string,
        readonly bore: string,
        readonly size: string,
        readonly outerDiameter: number,
        readonly width: number,
        readonly flange: Flange
    ) {}

    get dimensions(): string {
        return dimensionsId(this.outerDiameter, this.width, this.flange);
    }
}

function decimal(value: number): string {
    return pyFormatG(value);
}

export function dimensionsId(outer: number, width: number, _flange: Flange): string {
    return `OD_${decimal(outer).replace(".", "_")}_X_${decimal(width).replace(".", "_")}`;
}

export function dimensionsName(outer: number, width: number, _flange: Flange): string {
    return `${decimal(outer)} in OD x ${decimal(width)} in`;
}

/** A Dimensions option's material, bore, size, outer diameter, and width; null for one with a hex outside. */
export function parse(option: string, recordName: string): Made | null {
    const match = DIMENSIONS.exec(option);
    if (match === null) {
        if (option.includes("Hex OD")) return null;
        throw new Error(`Can't read ${option}.`);
    }
    const groups = match.groups!;
    const material = (groups.material || (recordName.includes("Nylon") ? "Nylon" : "Bronze")).toUpperCase();
    const [bore, size] = groups.hex
        ? ["ROUNDED_HEX", HEX_SIZES[groups.hex]!]
        : ["ROUND", ROUND_SIZES.get(Number(groups.round))!];
    return [material, bore, size, Number(groups.od), Number(groups.width)];
}

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

export class Stock {
    constructor(
        readonly partNumber: string | null,
        readonly url: string | null = null
    ) {}
}

/**
 * Every bushing an offered vendor's record names, and Generic's of the same, by (vendor, bore, size, material,
 * dimensions): Generic's of what only a vendor left out sold (VEX's nylon one, REV's stepped one) aren't.
 */
function catalog(): KeyMap<Key, [Bushing, Stock]> {
    const part = library.load(definitionFiles(), SNAPSHOT)[LIBRARY_PART]!;
    const sold = new KeyMap<[Made, string], string | null>(([made, vendor]) => madeKey(made) + "\u0000" + vendor);
    const generic = new KeyMap<Made, string | null>(madeKey);
    for (const record of library.records(part)) {
        const vendor = VENDORS[record.options.Vendor!];
        const parsed = parse(record.options.Dimensions!, record.name);
        if (vendor === undefined || parsed === null) continue;
        if (vendor === "GENERIC") generic.set(parsed, record.partNumber ?? null);
        else sold.set([parsed, vendor], record.partNumber ?? null);
    }
    const offered = new Set(sold.keys().map(([made]) => madeKey(made)));
    const found = new KeyMap<Key, [Bushing, Stock]>(keyOf);

    const add = (key: Made, vendor: string, partNumber: string | null): void => {
        const flange = FLANGES.get(key);
        if (flange === undefined) throw new Error(`No source gives the flange of ${jsonDumps(key)}`);
        const bushing = new Bushing(...key, flange);
        found.set([vendor, bushing.bore, bushing.size, bushing.material, bushing.dimensions], [
            bushing,
            new Stock(partNumber, productPage(vendor, partNumber) ?? null)
        ]);
    };

    for (const [key, partNumber] of generic) {
        if (offered.has(madeKey(key))) add(key, "GENERIC", partNumber);
    }
    for (const [[key, vendor], partNumber] of sold) add(key, vendor, partNumber);
    return found;
}

export const BUSHINGS = catalog();
// The sizes offered, 1/2 in and 3/8 in first, as the bearings' are
export const BushingSize = new Enum(
    "BushingSize",
    Object.keys(SIZES).filter((id) => BUSHINGS.keys().some((key) => key[2] === id)),
    Object.fromEntries(Object.entries(SIZES).map(([id, [name]]) => [id, name]))
);
const DIMENSION_VALUES: [number, number, Flange][] = sortedByKey(
    new KeyMap<[number, number, Flange], [number, number, Flange]>(
        ([outer, width, flange]) => JSON.stringify([outer, width, flange.diameter, flange.thickness]),
        BUSHINGS.values().map(([bushing]): [[number, number, Flange], [number, number, Flange]] => {
            const value: [number, number, Flange] = [bushing.outerDiameter, bushing.width, bushing.flange];
            return [value, value];
        })
    ).values(),
    ([outer, width]) => [outer, width]
);
export const BushingDimensions = new Enum(
    "BushingDimensions",
    DIMENSION_VALUES.map((value) => dimensionsId(...value)),
    Object.fromEntries(DIMENSION_VALUES.map((value) => [dimensionsId(...value), dimensionsName(...value)]))
);

export function bushingName(bushing: Bushing): string {
    const bore = bushing.bore === "ROUNDED_HEX" ? "Rounded Hex" : "Round";
    const material = bushing.material === "NYLON" ? "Nylon" : "Bronze";
    const dimensions = dimensionsName(bushing.outerDiameter, bushing.width, bushing.flange);
    return `${SIZES[bushing.size]![0]} ${bore} Flanged ${material} Bushing (${dimensions})`;
}

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly name: string,
        readonly vendor: string,
        readonly stock: Stock,
        readonly bushing: Bushing,
        /** The inputs its configuration hides, each the one option it's made in, for FRCDesignApp's list to show. */
        readonly locked: Record<string, string> = {}
    ) {}

    manifest(): Record<string, unknown> {
        const vendor = VENDOR_NAMES[this.vendor];
        return {
            values: this.values,
            ...(Object.keys(this.locked).length ? { locked: this.locked } : {}),
            name: this.name,
            ...(vendor ? { vendor } : {}),
            ...(this.stock.partNumber ? { partNumber: this.stock.partNumber } : {}),
            ...(this.stock.url ? { url: this.stock.url } : {}),
            material: this.bushing.material === "NYLON" ? "Nylon 6/6" : "Bronze - SAE 841"
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "bore", "size", "material", "dimensions"];
export const ENUMS: Record<string, [string, Enum, string]> = {
    vendor: ["Vendor", BushingVendor, "vendor"],
    material: ["Material", BushingMaterial, "material"],
    bore: ["Bore", BushingBore, "bore"],
    size: ["Size", BushingSize, "size"],
    dimensions: ["Dimensions", BushingDimensions, "dimensions"]
};
export const SEAT_MATE_CONNECTOR = "mateConnector";
// The most used: FRCDesign's 1/2 in rounded hex bronze bushing, WCP's; Dimensions shows where a size comes in more than
// one, and its default is one of those
export const DEFAULTS = ["GENERIC", "ROUNDED_HEX", "IN_1_2", "BRONZE", "OD_0_75_X_0_313"];

export const TABLE = new LookupTable(COLUMNS, BUSHINGS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration, parameter] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    bushing: new ConfiguredStudio({
        name: "bushing",
        feature: "libraryBushing",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Bushing",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector",
        made: TABLE
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    bushing: new KeyMap(
        keyOf,
        BUSHINGS.items().map(([key, [bushing, stock]]): [Key, Record_] => [
            key,
            new Record_(TABLE.shown(key), bushingName(bushing), key[0]!, stock, bushing, TABLE.locked(key))
        ])
    )
};

// Where the studio was last released: `fs parts bushings --release` records it beside this file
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

function bushingFields(key: Key, bushing: Bushing, stock: Stock): string {
    const flange = bushing.flange;
    const [material, appearance] = MATERIALS[bushing.material]!;
    const vendor = VENDOR_NAMES[key[0]!];
    return fields({
        outerDiameter: inch(bushing.outerDiameter),
        width: inch(bushing.width),
        flangeDiameter: inch(flange.diameter),
        flangeThickness: inch(flange.thickness),
        name: string(bushingName(bushing)),
        ...(vendor ? { vendor: string(vendor) } : {}),
        ...(stock.partNumber ? { partNumber: string(stock.partNumber) } : {}),
        ...(stock.url ? { url: string(stock.url) } : {}),
        material,
        appearance
    });
}

function boreFields(bore: string, size: string): string {
    const value = inch(SIZES[size]![1]);
    if (bore === "ROUND") return fields({ diameter: value });
    return fields({ acrossFlats: value, diameter: ROUNDED_DIAMETERS[size]! });
}

const BORE_SIZES: Key[] = sortedByKey(
    new KeyMap<Key, Key>(
        keyOf,
        BUSHINGS.values().map(([bushing]): [Key, Key] => [[bushing.bore, bushing.size], [bushing.bore, bushing.size]])
    ).keys(),
    (key) => [BushingBore.values.indexOf(key[0]!), Object.keys(SIZES).indexOf(key[1]!)]
);

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    BushingVendor,
    BushingMaterial,
    BushingBore,
    BushingSize,
    BushingDimensions,
    new Code(
        "/** Each bore's shape: a round bore's `diameter`, or a rounded hex's `acrossFlats` and the `diameter` its corners" +
            " are rounded to. */\nexport const BUSHING_BORES = " +
            nested(
                BORE_SIZES.map((key): [Key, string] => [key, boreFields(key[0]!, key[1]!)]),
                [BushingBore, BushingSize]
            ) +
            ";"
    ),
    new Code(
        "/** What each vendor makes, by vendor, bore, size, material, and dimensions: each bushing's sizes, its flange, and its" +
            " properties. */\nexport const BUSHINGS = " +
            nested(
                BUSHINGS.items().map(([key, [bushing, stock]]): [Key, string] => [key, bushingFields(key, bushing, stock)]),
                [BushingVendor, BushingBore, BushingSize, BushingMaterial, BushingDimensions]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/bushings/bushingTables.ts",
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
        vendors: BushingVendor.values.map((id) => ({ id, name: BushingVendor.names![id] })),
        bushings: BUSHINGS.items().map(([[vendor, bore, size, material, dimensions], [bushing, stock]]) => ({
            vendor,
            material,
            bore,
            size,
            boreSize: pyRound(SIZES[size!]![1] * INCH, 9),
            dimensions,
            outerDiameter: pyRound(bushing.outerDiameter * INCH, 9),
            width: pyRound(bushing.width * INCH, 9),
            flangeDiameter: pyRound(bushing.flange.diameter * INCH, 9),
            ...(stock.partNumber ? { partNumber: stock.partNumber } : {})
        }))
    };
}

export const EXPORTS = { "bushings.gen.json": jsonDumps(manifest(), 2) + "\n" };
