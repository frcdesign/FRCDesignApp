/**
 * FRCDesign's library bearing hats, generated for FRCDesignApp: every bearing hat WCP and The Thrifty Bot sell
 * (`vendor/store-hats.json`). WCP's come from FRCDesign's Bearing Retention Hat (WCP)'s records
 * (`vendor/frcdesign-hats.json`, which `npx tsx featurescripts/bearingHats/hatTables.ts fetch` refreshes); TTB's from
 * their STEP files.
 *
 * The studio asks Vendor, Style, Bearing size and Center to center, each shown only where more than one is made with
 * the choices before it (`LookupTable`).
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import * as library from "../../fs/src/cli/library.ts";
import { Enum, inch, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyFormatG, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const SNAPSHOT = join(FOLDER, "vendor", "frcdesign-hats.json");
export const LIBRARY_PART = "Bearing Retention Hat (WCP)";

if (scriptArguments(import.meta.url)?.join(" ") === "fetch") {
    await library.fetch(SNAPSHOT, [LIBRARY_PART]);
    process.exit();
}

export const INCH = 0.0254;

export const BearingHatVendor = new Enum("BearingHatVendor", ["WCP", "THRIFTYBOT"], { WCP: "WCP", THRIFTYBOT: "ThriftyBot" });
const VENDOR_NAMES: Record<string, string> = { WCP: "West Coast Products", THRIFTYBOT: "The Thrifty Bot" };
// Where the bearing sits: between its mounting holes, or past them
export const BearingHatStyle = new Enum("BearingHatStyle", ["CENTER", "END"], { CENTER: "Center", END: "End" });
// By the bearing's outer diameter it retains
export const BearingHatSize = new Enum("BearingHatSize", ["OD_1_125", "OD_0_875"], { OD_1_125: "1.125 in", OD_0_875: "0.875 in" });
export const SIZES: Record<string, number> = { OD_1_125: 1.125, OD_0_875: 0.875 };
// Its mounting holes' spacing
export const BearingHatCenters = new Enum("BearingHatCenters", ["IN_2", "IN_1_5", "IN_1_25", "IN_0_5"], {
    IN_2: "2 in",
    IN_1_5: "1.5 in",
    IN_1_25: "1.25 in",
    IN_0_5: "0.5 in"
});
export const CENTERS: Record<string, number> = { IN_2: 2.0, IN_1_5: 1.5, IN_1_25: 1.25, IN_0_5: 0.5 };

/** A plate's dimensions, in inches. */
export interface Shape {
    thickness: number;
    // Past the bearing's outer diameter, all round: its outline's radius about the bore
    rim: number;
    // Round each mounting hole that has one
    lobeRadius: number;
    holeDiameter: number;
    // Through
    boreDiameter: number;
    // From the face it sits on, for the bearing's flange
    counterbore?: { diameter: number; depth: number };
}

// WCP publishes none of its plates' dimensions, so these are estimates to confirm against FRCDesignLib's model: Robot
// bearing's standard hat's outline, as thick as WCP-0328's listed 0.012 lb of 6061 makes it.
const wcpShape = (outerDiameter: number): Shape => ({
    thickness: 0.09,
    rim: 0.125,
    lobeRadius: 0.25,
    holeDiameter: 0.201,
    boreDiameter: outerDiameter - 0.125
});

// Measured from TTB's STEP files (vendor/TTB-0059.stp, vendor/TTB-0101.stp)
const TTB_BORE = { thickness: 0.125, rim: 0.1255, boreDiameter: 1.126, counterbore: { diameter: 1.235, depth: 0.065 } };

export class Hat {
    constructor(
        readonly vendor: string,
        readonly style: string,
        readonly size: string,
        readonly centers: string,
        readonly name: string,
        readonly partNumber: string | undefined,
        readonly shape: Shape,
        // Each mounting hole's distance along X from the bore's center, and whether it has a lobe
        readonly holes: readonly { x: number; lobe: boolean }[]
    ) {}

    get outerDiameter(): number {
        return SIZES[this.size]!;
    }
}

const centerHoles = (centers: number) => [
    { x: -centers / 2, lobe: true },
    { x: centers / 2, lobe: true }
];

const wcpName = (size: string, centers: string): string =>
    `${pyFormatG(SIZES[size]!)}" OD Bearing Retention Plate (${pyFormatG(CENTERS[centers]!)}" C-C)`;

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** Every hat made, by (vendor, style, size, centers): WCP's from FRCDesign's records, TTB's from their STEP files. */
function catalog(): KeyMap<Key, Hat> {
    const byValue = new Map<number, string>([
        ...Object.entries(SIZES).map(([size, value]): [number, string] => [value, size]),
        ...Object.entries(CENTERS).map(([centers, value]): [number, string] => [value, centers])
    ]);
    const found = new KeyMap<Key, Hat>(keyOf);
    for (const record of library.records(library.load(definitionFiles(), SNAPSHOT)[LIBRARY_PART]!)) {
        const match = OPTION.exec(record.options.Configuration!);
        if (match === null) throw new Error(`Can't read ${jsonDumps(record)}`);
        const size = byValue.get(Number(match[1]))!;
        const centers = byValue.get(Number(match[2]))!;
        found.set(
            ["WCP", "CENTER", size, centers],
            new Hat("WCP", "CENTER", size, centers, wcpName(size, centers), record.partNumber ?? undefined, wcpShape(SIZES[size]!), centerHoles(CENTERS[centers]!))
        );
    }
    found.set(
        ["THRIFTYBOT", "CENTER", "OD_1_125", "IN_2"],
        new Hat("THRIFTYBOT", "CENTER", "OD_1_125", "IN_2", '1.125" OD Bearing Retention Hat (2" C-C)', "TTB-0059",
            { ...TTB_BORE, lobeRadius: 0.2205, holeDiameter: 0.191 }, centerHoles(2))
    );
    found.set(
        ["THRIFTYBOT", "END", "OD_1_125", "IN_0_5"],
        new Hat("THRIFTYBOT", "END", "OD_1_125", "IN_0_5", '1.125" OD Inline Bearing Hat', "TTB-0101",
            { ...TTB_BORE, lobeRadius: 0.181, holeDiameter: 0.1969 }, [
                { x: 1, lobe: false },
                { x: 1.5, lobe: true }
            ])
    );
    return found;
}

// FRCDesign's Configuration options: `1.125" Bore, 2" C-C`
const OPTION = /^([\d.]+)" Bore, ([\d.]+)" C-C$/;

export const HATS = catalog();

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly hat: Hat
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.hat.name,
            vendor: VENDOR_NAMES[this.hat.vendor],
            ...(this.hat.partNumber ? { partNumber: this.hat.partNumber } : {}),
            material: "Aluminum - 6061"
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "style", "size", "centers"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", BearingHatVendor],
    style: ["Style", BearingHatStyle],
    size: ["Bearing size", BearingHatSize],
    centers: ["Center to center", BearingHatCenters]
};
export const SEAT_MATE_CONNECTOR = "mateConnector";
// The most used: WCP's 1.125 in plate at 2 in centers
export const DEFAULTS = ["WCP", "CENTER", "OD_1_125", "IN_2"];

export const TABLE = new LookupTable(COLUMNS, HATS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    bearingHat: new ConfiguredStudio({
        name: "bearingHat",
        feature: "libraryBearingHat",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Bearing Hat",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    bearingHat: new KeyMap(
        keyOf,
        HATS.items().map(([key, hat]): [Key, Record_] => [key, new Record_(TABLE.shown(key), hat)])
    )
};

// Where the studio was last released: `fs parts bearingHats --release` records it beside this file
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

function hatFields(hat: Hat): string {
    const shape = hat.shape;
    const holes = hat.holes.map((hole) => `{ "x" : ${inch(hole.x)}, "lobe" : ${hole.lobe} }`).join(", ");
    return fields({
        outerDiameter: inch(hat.outerDiameter),
        centers: inch(CENTERS[hat.centers]!),
        holes: `[${holes}]`,
        thickness: inch(shape.thickness),
        rim: inch(shape.rim),
        lobeRadius: inch(shape.lobeRadius),
        holeDiameter: inch(shape.holeDiameter),
        boreDiameter: inch(shape.boreDiameter),
        ...(shape.counterbore
            ? { counterboreDiameter: inch(shape.counterbore.diameter), counterboreDepth: inch(shape.counterbore.depth) }
            : {}),
        name: string(hat.name),
        vendor: string(VENDOR_NAMES[hat.vendor]!),
        ...(hat.partNumber ? { partNumber: string(hat.partNumber) } : {})
    });
}

export const CONTENTS = [
    BearingHatVendor,
    BearingHatStyle,
    BearingHatSize,
    BearingHatCenters,
    new Code(
        "/** What each vendor makes, by vendor, style, size and centers: each plate's sizes and properties (see" +
            " hatTables.ts for which are estimates). */\nexport const BEARING_HATS = " +
            nested(
                HATS.items().map(([key, hat]): [Key, string] => [key, hatFields(hat)]),
                [BearingHatVendor, BearingHatStyle, BearingHatSize, BearingHatCenters]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/bearingHats/hatTables.ts",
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
        vendors: BearingHatVendor.values.map((id) => ({ id, name: BearingHatVendor.names![id] })),
        hats: HATS.items().map(([[vendor, style, size, centers], hat]) => ({
            vendor,
            style,
            size,
            centers,
            outerDiameter: pyRound(hat.outerDiameter * INCH, 9),
            centerDistance: pyRound(CENTERS[centers!]! * INCH, 9),
            thickness: pyRound(hat.shape.thickness * INCH, 9),
            ...(hat.partNumber ? { partNumber: hat.partNumber } : {})
        }))
    };
}

export const EXPORTS = { "bearingHats.gen.json": jsonDumps(manifest(), 2) + "\n" };
