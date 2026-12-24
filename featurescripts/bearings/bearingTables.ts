/**
 * FRCDesign's library bearings, generated for FRCDesignApp: flanged, radial, X-contact, needle roller, V-groove, linear, and
 * thrust bearings, by vendor, type, bore, size, dimensions, and seal, FRC's (`FRC`) and FTC's (`FTC`, whose Part Studio ftcBearingTables.ts configures as a part
 * set of its own). Run `npm run fs -- gen` after editing.
 *
 * This is the source of three things, which must agree:
 *
 * - bearingTables.gen.fs: the enums and data the bearing feature builds from.
 * - The configuration of the Part Studio exposing it (`STUDIOS`), built by `fs build bearings` and released by
 *   `fs release bearings`: an input per feature parameter, laid out by `LookupTable` from what's made, so each
 *   input offers only what the vendor makes with the choices before it, and shows only where that's more than one.
 * - bearings.gen.json: the same catalog for FRCDesign, which inserts the studio with a configuration of these option
 *   ids. FRCDesign stores those configurations in documents, so never rename or remove a released option id; add new
 *   ones.
 *
 * What each vendor makes, and its part numbers, come from FRCDesign's own Flanged Radial Bearing and Radial Bearing
 * (vendor/frcdesign-bearings.json, a snapshot of their configurations from FRCDesign's public API), by each record's
 * Dimensions option, which names its bore, outer diameter, width, and seal, but for parts their vendors no longer sell
 * (`DISCONTINUED`). McMaster-Carr's come from vendor/mcmaster-bearings.json, transcribed by hand. Generic offers every
 * bearing any vendor makes, with the bearing's designation (FR8ZZ) as its part number where FRCDesign gives one.
 *
 * FTC's are goBILDA's (the only bearings in ConfigLib), REV's from its FTC catalog, and AndyMark's its store tags for
 * FTC, from their stores and STEP files (vendor/, measured for their flanges and bores).
 *
 * Flanges come from REV's drawings, AndyMark's listed specifications, and goBILDA's STEP files (vendor/), or else the
 * designation's standard dimensions. A bore is its shaft's nominal size: 13.75 mm and
 * 10.25 mm across a rounded hex's corners, as Robot shaft rounds its shafts.
 */

import { ConfiguredStudio, Input, type Location, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Enum, inch, mm, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyFormatG, pyRound, sortedByKey } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const SNAPSHOT_PATH = join(FOLDER, "vendor", "frcdesign-bearings.json");

// Refreshing vendor/frcdesign-bearings.json, which only `fetch` does: `fs gen` loads this file without it, and makes no
// requests
export const LIBRARY_API = "https://app.frcdesign.org/api";
const TYPES: Record<string, string> = { "Flanged Radial Bearing": "FLANGED", "Radial Bearing": "RADIAL" };
export const LIBRARY_PARTS = Object.keys(TYPES);

async function getJson(url: string): Promise<any> {
    const response = await fetch(url, { headers: { "User-Agent": "robot-code bearingTables.ts fetch" } });
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json();
}

/**
 * Writes the configurations of FRCDesignLib's Flanged Radial Bearing and Radial Bearing to
 * vendor/frcdesign-bearings.json, from FRCDesign's public API.
 */
export async function fetchLibrary(): Promise<void> {
    const version = (await getJson(`${LIBRARY_API}/library-version/library/frc-design-lib`)).version;
    const library = await getJson(`${LIBRARY_API}/library-data/library/frc-design-lib?v=${version}`);
    const [group] = Object.values<any>(library.groups).filter((group) => group.name === "Bearings & Bushings");
    const insertables = library.insertables;
    const parts = [];
    for (const insertableId of group.insertableOrder) {
        const insertable = insertables[insertableId];
        if (!LIBRARY_PARTS.includes(insertable.name)) continue;
        const configuration = await getJson(`${LIBRARY_API}/configuration/insertable/${insertableId}?v=${version}`);
        parts.push({
            insertableId,
            name: insertable.name,
            vendors: insertable.vendors,
            documentId: insertable.documentId,
            versionId: insertable.versionId,
            elementId: insertable.elementId,
            parameters: configuration.parameters,
            records: configuration.records
        });
    }
    const snapshot = {
        source: `${LIBRARY_API}/configuration/insertable/{id}?v=${version} (frc-design-lib, Bearings & Bushings group)`,
        parts
    };
    const fs = await import("node:fs");
    fs.writeFileSync(SNAPSHOT_PATH, jsonDumps(snapshot, 1) + "\n");
    console.log(`Wrote ${parts.length} parts to vendor/frcdesign-bearings.json.`);
}

const script = scriptArguments(import.meta.url);
if (script !== null) {
    if (script.join(" ") !== "fetch") {
        console.error("Usage: npx tsx bearingTables.ts fetch");
        process.exit(1);
    }
    await fetchLibrary();
    process.exit(0);
}

export const SNAPSHOT = JSON.parse(definitionFiles().readText(SNAPSHOT_PATH));

export const INCH = 0.0254;

const productPage = productPages(definitionFiles(), dirname(FOLDER));

type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");
const indexOf = (values: readonly string[], value: string): number => values.indexOf(value);

// Vendors, by how often FRCDesign's bearings are inserted from each

export const BearingVendor = new Enum(
    "BearingVendor",
    ["GENERIC", "WCP", "ANDYMARK", "REV", "THRIFTYBOT", "SWYFT", "SDS", "MCMASTER", "GOBILDA"],
    {
        GENERIC: "Generic",
        WCP: "WCP",
        ANDYMARK: "AndyMark",
        REV: "REV",
        THRIFTYBOT: "ThriftyBot",
        SWYFT: "Swyft",
        SDS: "SDS",
        MCMASTER: "McMaster-Carr",
        GOBILDA: "goBILDA"
    }
);
// FRCDesign's names for them, its Vendor options'
const VENDOR_NAMES: Record<string, string> = {
    Generic: "GENERIC",
    "West Coast Products": "WCP",
    AndyMark: "ANDYMARK",
    "REV Robotics": "REV",
    // VEX no longer sells bearings, so its records are left out
    "VEX Robotics": "VEX",
    "The Thrifty Bot": "THRIFTYBOT",
    "SWYFT Robotics": "SWYFT",
    "Swerve Drive Specialties": "SDS"
};

export const BearingType = new Enum("BearingType", ["FLANGED", "RADIAL", "X_CONTACT", "NEEDLE_ROLLER", "V_GROOVE", "LINEAR", "THRUST_BALL", "THRUST_NEEDLE"], {
    FLANGED: "Flanged",
    RADIAL: "Radial",
    X_CONTACT: "X-contact",
    NEEDLE_ROLLER: "Needle roller",
    V_GROOVE: "V-groove",
    LINEAR: "Linear",
    THRUST_BALL: "Thrust ball",
    THRUST_NEEDLE: "Thrust needle roller"
});

export const BearingBore = new Enum("BearingBore", ["HEX", "ROUNDED_HEX", "ROUND", "REX"], {
    HEX: "Hex",
    ROUNDED_HEX: "Rounded hex",
    ROUND: "Round",
    REX: "REX"
});

export const BearingSeal = new Enum("BearingSeal", ["SHIELDED", "SEALED", "OPEN"], { SHIELDED: "Shielded", SEALED: "Sealed", OPEN: "Open" });
// Which studio's bearings the feature builds from: each Part Studio fixes it, so an input it hides resolves to the one
// bearing that studio makes there, though another studio makes more
export const BearingCatalog = new Enum("BearingCatalog", ["FRC", "FRC_THRUST", "FTC"], {
    FRC: "FRC",
    FRC_THRUST: "FRC thrust",
    FTC: "FTC"
});
// Each bearing's material, as robotProperties.fs's constant and as Onshape names it: steel, but some of McMaster-Carr's
// 440C stainless
export const MATERIALS: Record<string, string> = { STEEL: "Steel", STAINLESS_STEEL: "Stainless Steel" };

// Sizes: a bore's nominal size, 1/2 in and 3/8 in first, then the rest from smallest

export class Size {
    constructor(
        readonly id: string,
        readonly name: string,
        /** Across a hex's or square's flats, or a round bore's diameter, in its unit */
        readonly value: number,
        readonly unit = "in"
    ) {}

    get meters(): number {
        return pyRound(this.value * (this.unit === "in" ? INCH : 0.001), 9);
    }
}

export const SIZES = [
    new Size("IN_1_2", "1/2 in", 0.5),
    new Size("IN_3_8", "3/8 in", 0.375),
    new Size("IN_3_16", "3/16 in", 0.1875),
    // REV's #10 clearance bearing (4.8 mm) and R166ZZEE (0.190 in)
    new Size("NO_10", "#10 (0.19 in)", 0.19),
    new Size("IN_1_4", "1/4 in", 0.25),
    new Size("IN_5_16", "5/16 in", 0.3125),
    new Size("IN_5_8", "5/8 in", 0.625),
    new Size("IN_3_4", "3/4 in", 0.75),
    new Size("IN_7_8", "7/8 in", 0.875),
    new Size("IN_1", "1 in", 1),
    new Size("IN_1_1_4", "1 1/4 in", 1.25),
    new Size("IN_1_1_2", "1 1/2 in", 1.5),
    new Size("IN_1_3_4", "1 3/4 in", 1.75),
    new Size("IN_2", "2 in", 2),
    new Size("IN_2_1_2", "2 1/2 in", 2.5),
    new Size("IN_3", "3 in", 3),
    new Size("IN_3_1_2", "3 1/2 in", 3.5),
    new Size("IN_4", "4 in", 4),
    new Size("IN_4_1_2", "4 1/2 in", 4.5),
    new Size("IN_5", "5 in", 5),
    new Size("IN_5_1_2", "5 1/2 in", 5.5),
    new Size("IN_6", "6 in", 6),
    new Size("IN_7", "7 in", 7),
    new Size("IN_7_1_2", "7 1/2 in", 7.5),
    new Size("IN_8", "8 in", 8),
    new Size("IN_9", "9 in", 9),
    new Size("IN_10", "10 in", 10),
    ...[4, 5, 6, 7, 8, 9, 10, 12, 15, 16, 17, 25, 30, 32, 35, 80, 120].map((value) => new Size(`MM_${value}`, `${value} mm`, value, "mm"))
];
export const SIZES_BY_ID: Record<string, Size> = Object.fromEntries(SIZES.map((size) => [size.id, size]));
export const BearingSize = new Enum(
    "BearingSize",
    SIZES.map((size) => size.id),
    Object.fromEntries(SIZES.map((size) => [size.id, size.name]))
);

// The diameter a rounded hex's corners are rounded to, as Robot shaft rounds its shafts
export const ROUNDED_DIAMETERS = new Map([
    [keyOf(["ROUNDED_HEX", "IN_1_2"]), mm(13.75)],
    [keyOf(["ROUNDED_HEX", "IN_3_8"]), mm(10.25)]
]);
// A bore across its flats where it isn't its size: goBILDA's 8 mm REX bearing's is a 7 mm hex, its corners unrounded
// (1611-0514-4008's STEP file)
export const BORE_FLATS = new Map([[keyOf(["REX", "MM_8"]), mm(7)]]);

// Dimensions: an outer diameter and width, like `1.125 in OD x 0.313 in`

export class Dimensions {
    constructor(
        readonly outerDiameter: string,
        readonly width: string,
        readonly unit = "in",
        /** R166ZZEE's inner race is `width` wide, its outer race this */
        readonly outerWidth: string | null = null
    ) {}

    /** e.g. OD_1_125_X_0_313, MM_16_X_5, or OD_0_375_X_0_156_EXTENDED */
    get id(): string {
        const prefix = this.unit === "mm" ? "MM" : "OD";
        const id = `${prefix}_${this.outerDiameter}_X_${this.width}`.replaceAll(".", "_");
        return this.outerWidth ? id + "_EXTENDED" : id;
    }

    /** e.g. 1.125 in OD x 0.313 in, or 0.375 in OD x 0.156 in (extended inner race) */
    get name(): string {
        const name = `${this.outerDiameter} ${this.unit} OD x ${this.width} ${this.unit}`;
        return this.outerWidth ? name + " (extended inner race)" : name;
    }

    /** Equal Dimensions have equal keys, as the Python dataclass's equality has it. */
    get key(): string {
        return keyOf([this.outerDiameter, this.width, this.unit, this.outerWidth ?? "\u0001"]);
    }

    meters(value: string): number {
        return pyRound(Number(value) * (this.unit === "in" ? INCH : 0.001), 9);
    }
}

// FRCDesign's Dimensions options, like `1/2" Rounded Hex ID x 1.125" OD x 0.313" WD`, `8mm ID x 0.875" OD x 0.281" WD`,
// or `0.375" ID x 0.875" OD x 0.219" WD (Unsealed)`
const DIMENSIONS_PATTERN =
    /^(?<bore>.+?) (?:ID|Bore) x (?<od>[\d.]+)(?<od_unit>"|mm) OD x (?<width>[\d.]+)(?<width_unit>"|mm) WD(?: \((?<note>Sealed|Unsealed|Extended Race)\))?$/;
const BORES: Record<string, [string, string]> = {
    '1/2" Rounded Hex': ["ROUNDED_HEX", "IN_1_2"],
    '3/8" Rounded Hex': ["ROUNDED_HEX", "IN_3_8"],
    '1/2" Hex': ["HEX", "IN_1_2"],
    '3/8" Hex': ["HEX", "IN_3_8"],
    "#10 Clearance": ["ROUND", "NO_10"],
    '0.188"': ["ROUND", "IN_3_16"],
    '0.190"': ["ROUND", "NO_10"],
    '0.250"': ["ROUND", "IN_1_4"],
    '0.375"': ["ROUND", "IN_3_8"],
    '0.500"': ["ROUND", "IN_1_2"],
    '0.625"': ["ROUND", "IN_5_8"],
    '0.750"': ["ROUND", "IN_3_4"]
};
// R166ZZEE's outer race, which FRCDesign leaves out (its standard R166's width)
const EXTENDED_OUTER_WIDTH = "0.125";
// FRCDesign's widths which aren't the vendor's: F126ZZ is 4 mm wide (am-3377)
const WIDTH_FIXES = new Map([[keyOf(["MM_6", "12", "8"]), "4"]]);

/** `0.500` as 0.5, `1` as 1, `6.3` as 6.3 */
function decimal(text: string): string {
    return pyFormatG(Number(text));
}

/** What a configuration makes, but its vendor: a bearing as FRCDesign's Dimensions option names it. */
export class Bearing {
    constructor(
        readonly type: string,
        readonly bore: string,
        readonly size: string,
        readonly dimensions: Dimensions,
        readonly seal: string
    ) {}

    get key(): [string, string, string, string, string] {
        return [this.type, this.bore, this.size, this.dimensions.id, this.seal];
    }
}

export function parseDimensions(type: string, text: string): Bearing {
    const match = DIMENSIONS_PATTERN.exec(text);
    if (!match) throw new Error(text);
    const groups = match.groups!;
    const metric = /^(\d+)mm$/.exec(groups.bore!);
    const [bore, size] = metric ? ["ROUND", `MM_${metric[1]}`] : BORES[groups.bore!]!;
    const unit = groups.od_unit === "mm" ? "mm" : "in";
    const outer = decimal(groups.od!);
    let width = decimal(groups.width!);
    if ((groups.width_unit === "mm") !== (unit === "mm")) throw new Error(text);
    width = WIDTH_FIXES.get(keyOf([size, outer, width])) ?? width;
    const note = groups.note;
    const extended = note === "Extended Race" ? EXTENDED_OUTER_WIDTH : null;
    const seal = note === "Sealed" ? "SEALED" : note === "Unsealed" ? "OPEN" : "SHIELDED";
    return new Bearing(type, bore, size, new Dimensions(outer, width, unit, extended), seal);
}

type Flange = [string, string];

// Flanges, by size and dimensions: (diameter, thickness), in the dimensions' unit
export const FLANGES = new KeyMap<Key, Flange>(keyOf, [
    // REV-21-1916-DR.pdf (1/2 in rounded hex), and WCP-0785's and Swyft's BRG-0001 STEP files; AndyMark lists 1.225 to
    // 1.25 in x 0.061 to 0.062 in for its own
    ...["IN_1_2", "IN_3_8"].map((size): [Key, Flange] => [[size, "OD_1_125_X_0_313"], ["1.225", "0.063"]]),
    // REV-21-3197-DR.pdf
    ...["IN_1_2", "IN_3_8"].map((size): [Key, Flange] => [[size, "OD_1_X_0_281"], ["1.06", "0.06"]]),
    // REV-21-3199-DR.pdf (#10 clearance), and Swyft's BRG-0002 STEP file; AndyMark lists 0.967 to 0.975 in x 0.06 to
    // 0.065 in (am-4463, am-4489)
    ...["IN_1_2", "IN_3_8", "IN_1_4", "NO_10", "MM_8"].map((size): [Key, Flange] => [[size, "OD_0_875_X_0_281"], ["0.97", "0.06"]]),
    [["IN_3_8", "OD_0_875_X_0_219"], ["0.97", "0.062"]], // am-0027 (FR6)
    [["IN_3_16", "OD_0_5_X_0_196"], ["0.565", "0.042"]], // am-4459 (FR3ZZ)
    [["IN_1_4", "OD_0_5_X_0_188"], ["0.565", "0.042"]], // FR188ZZ's standard
    [["IN_1_4", "OD_0_625_X_0_196"], ["0.69", "0.042"]], // am-4461 (FR4ZZ)
    [["MM_5", "MM_11_X_4"], ["12.5", "0.8"]], // MF115ZZ's standard
    [["MM_5", "MM_13_X_4"], ["15", "1"]], // am-5469
    [["MM_5", "MM_16_X_5"], ["18", "1"]], // F625ZZ's standard
    [["MM_5", "MM_19_X_6"], ["22", "1.5"]], // F635ZZ's standard
    [["MM_6", "MM_12_X_4"], ["13.5", "0.8"]], // 1601-0412-0006's STEP file
    [["MM_6", "MM_14_X_5"], ["15", "1"]], // 1611-0514-0006's STEP file
    ...["MM_4", "MM_5"].map((size): [Key, Flange] => [[size, "MM_14_X_5"], ["16", "1"]]), // 1601-0014-0004's and -0005's STEP files
    [["MM_6", "MM_17_X_6"], ["19", "1"]], // am-4455
    // 1611-0514-0008's and -4008's STEP files, and Swyft's BRG-8mm-14mm-01
    [["MM_8", "MM_14_X_5"], ["15", "1"]],
    [["MM_8", "MM_16_X_6_3"], ["18", "1.3"]], // TTB-0006's STEP file
    [["MM_8", "MM_16_X_5"], ["18", "1.1"]], // W688AZZ's standard
    [["MM_8", "MM_19_X_6"], ["22", "1.5"]], // am-0931
    [["MM_8", "MM_22_X_7"], ["25", "1.5"]], // am-4457
    [["MM_9", "MM_17_X_5"], ["19", "1.1"]], // F689ZZ's standard
    [["MM_12", "MM_24_X_6"], ["26.5", "1.5"]], // F6901ZZ's standard
    [["MM_12", "MM_32_X_10"], ["34", "2.3"]], // 1601-1032-0012's STEP file
    [["MM_32", "MM_39_X_5"], ["41", "1"]], // 1601-0039-0032's STEP file
    [["MM_15", "MM_21_X_4"], ["22.5", "0.8"]], // am-5536
    [["MM_30", "MM_42_X_7"], ["45", "1.5"]], // WCP-0299's STEP file
    [["MM_35", "MM_47_X_7"], ["50", "1.5"]] // WCP-1471's STEP file; REV-29-3295's too
]);

// Flanges as each vendor's model has them, by vendor, size, and dimensions, where they differ from `FLANGES`
// (vendor/models: AndyMark's and REV's STEP files)
export const VENDOR_FLANGES = new KeyMap<Key, Flange>(keyOf, [
    // AndyMark's 1.125 in OD flanges are 1.225 in x 0.06 in (am-0030, am-0573, am-0692, am-2986), FR82RS's 1.25 in
    ...["IN_1_2", "IN_3_8"].map((size): [Key, Flange] => [["ANDYMARK", size, "OD_1_125_X_0_313"], ["1.225", "0.06"]]),
    [["ANDYMARK", "IN_3_8", "OD_0_875_X_0_281"], ["0.975", "0.062"]], // am-0028; am-4463's and am-4489's are within 0.01 in
    [["ANDYMARK", "IN_3_8", "OD_0_875_X_0_219"], ["0.972", "0.06"]], // am-0027
    [["ANDYMARK", "MM_6", "MM_12_X_4"], ["13.6", "0.8"]], // am-3377
    [["ANDYMARK", "MM_8", "MM_19_X_6"], ["22.1", "1.5"]], // am-0931
    [["ANDYMARK", "MM_8", "MM_22_X_7"], ["25", "1.5"]], // am-4457
    [["REV", "IN_1_2", "OD_1_X_0_281"], ["1.0625", "0.062"]], // REV-21-3197
    [["REV", "NO_10", "OD_0_875_X_0_281"], ["0.969", "0.0625"]], // REV-21-3199
    [["REV", "MM_8", "MM_12_X_3_5"], ["13.6", "0.8"]] // REV-49-1559
]);

/** A flanged bearing's flange: its diameter and thickness, in its dimensions' unit. */
export function flange(vendor: string, size: string, dimensions: string): Flange {
    const own = VENDOR_FLANGES.get([vendor, size, dimensions]);
    if (own !== undefined) return own;
    const standard = FLANGES.get([size, dimensions]);
    if (standard !== undefined) return standard;
    // A bearing only a vendor's own model or table gives, which Generic offers too, takes that vendor's flange
    const found = VENDOR_FLANGES.items().find(([key]) => key[1] === size && key[2] === dimensions);
    if (found === undefined) throw new Error(`No flange for ${size} ${dimensions}`);
    return found[1];
}

// Sections: a bearing which isn't two plain races, by type, size, and dimensions

export interface Section {
    /** From its bore to its outer diameter, then to its middle, across which it's symmetric: each its diameter and how far in
     * from its face, in its dimensions' unit */
    points: [number, number][];
    /** Which of the lines between them its shields or seals show in, by its first point */
    recess?: number;
}

/** A needle roller bearing's: its rollers, in from its ends, inside a shell whose lips are wider than its bore. */
function needleSection(bore: number, lips: number, outerDiameter: number): Section {
    // WCP-2114.STEP, WCP-0906.step, REV-21-2386.STEP and TTB-0081.step
    const inset = 0.0417;
    const corner = 0.01;
    return {
        points: [
            [bore, inset],
            [lips, inset],
            [lips, 0],
            [outerDiameter - 2 * corner, 0],
            [outerDiameter, corner]
        ],
        recess: 0
    };
}

/** A linear bearing's: a seal in from each end, `seal` from its inside to its outside, and a groove for a retaining ring. */
function linearSection(bore: number, outerDiameter: number, seal: [number, number, number], groove: [number, number, number]): Section {
    const [sealInside, sealOutside, inset] = seal;
    const [grooveDiameter, start, end] = groove;
    return {
        points: [
            [bore, 0],
            [sealInside, 0],
            [sealInside, inset],
            [sealOutside, inset],
            [sealOutside, 0],
            [outerDiameter, 0],
            [outerDiameter, start],
            [grooveDiameter, start],
            [grooveDiameter, end],
            [outerDiameter, end]
        ],
        recess: 2
    };
}

/** A V-groove bearing's: shields between its races' `shields`, then its rim and its groove. */
function grooveSection(bore: number, shields: [number, number, number], rim: [number, number][]): Section {
    const [inside, outside, inset] = shields;
    return {
        points: [[bore, 0], [inside, 0], [inside, inset], [outside, inset], [outside, 0], ...rim],
        recess: 2
    };
}

// goBILDA's V-groove bearings' shields, alike in both
const GOBILDA_SHIELDS: [number, number, number] = [5.2, 8.17, 0.29];
export const SECTIONS = new KeyMap<Key, Section>(keyOf, [
    [["NEEDLE_ROLLER", "IN_5_16", "OD_0_5_X_0_438"], needleSection(0.3125, 0.3438, 0.5)],
    [["NEEDLE_ROLLER", "IN_3_4", "OD_1_X_0_375"], needleSection(0.75, 0.7917, 1)],
    [["NEEDLE_ROLLER", "IN_3_4", "OD_1_X_0_5"], needleSection(0.75, 0.7917, 1)],
    [["NEEDLE_ROLLER", "IN_7_8", "OD_1_125_X_0_5"], needleSection(0.875, 0.9167, 1.125)],
    // WCP-0244.step, WCP-0245.step, WCP-1910.step and WCP-0246.step
    [["LINEAR", "IN_3_8", "OD_0_625_X_0_875"], linearSection(0.375, 0.625, [0.47, 0.52, 0.025], [0.588, 0.12, 0.16])],
    [["LINEAR", "IN_1_2", "OD_0_875_X_1_25"], linearSection(0.5, 0.875, [0.629, 0.729, 0.037], [0.838, 0.1465, 0.1925])],
    [["LINEAR", "IN_3_4", "OD_1_25_X_1_625"], linearSection(0.75, 1.25, [0.8125, 1.0937, 0.0394], [1.176, 0.2409, 0.2969])],
    [["LINEAR", "IN_1", "OD_1_5625_X_2_25"], linearSection(1, 1.5625, [1.242, 1.302, 0.067], [1.469, 0.248, 0.316])],
    // goBILDA's 1612 series' STEP files: no groove
    ...(
        [
            ["MM_6", "12", "35"],
            ["MM_8", "15", "24"],
            ["MM_8", "15", "45"],
            ["MM_12", "21", "30"],
            ["MM_12", "21", "57"]
        ] as const
    ).map(([size, outer, width]): [Key, Section] => [
        ["LINEAR", size, `MM_${outer}_X_${width}`],
        {
            points: [
                [SIZES_BY_ID[size]!.value, 0],
                [Number(outer), 0]
            ]
        }
    ]),
    [
        ["V_GROOVE", "IN_3_8", "OD_1_21_X_0_437"], // REV-29-1014.STEP
        grooveSection(0.375, [0.5, 0.9, 0.01], [
            [0.9992, 0],
            [1.21, 0.1053],
            [0.9835, 0.2185]
        ])
    ],
    [
        ["V_GROOVE", "MM_4", "MM_10_5_X_6"], // 1609-0610-0004.STEP
        grooveSection(4, GOBILDA_SHIELDS, [
            [10.5, 0],
            [10.5, 0.7],
            [8.68, 2.81]
        ])
    ],
    [
        ["V_GROOVE", "MM_4", "MM_13_X_6"], // 1609-0613-0004.STEP
        grooveSection(4, GOBILDA_SHIELDS, [
            [13, 0],
            [13, 0.8],
            [8.6, 3]
        ])
    ]
]);

// What each vendor makes, from FRCDesign's records

export class Stock {
    constructor(
        readonly partNumber: string | null = null,
        readonly url: string | null = null,
        /** A key of MATERIALS */
        readonly material = "STEEL"
    ) {}
}

/** A record's options in its part's configuration, by parameter name, the defaults where it has none. */
function optionNames(part: any, record: any): Record<string, string> {
    const chosen = new Map<string, string>();
    for (const entry of (record.configurationKey as string).split(";")) {
        if (!entry) continue;
        const index = entry.indexOf("=");
        chosen.set(entry.slice(0, index), entry.slice(index + 1));
    }
    const names: Record<string, string> = {};
    for (const parameter of part.parameters) {
        for (const option of parameter.options) {
            if (option.id === (chosen.get(parameter.id) ?? parameter.default)) names[parameter.name] = option.name;
        }
    }
    return names;
}

/** A Generic record's part number where it's a designation, like FR8ZZ-HexHD; FRCDesign gives some a name */
function designationOf(partNumber: string | null | undefined): string | null {
    return partNumber && /^[A-Za-z0-9-]+$/.test(partNumber) ? partNumber : null;
}

/** By vendor, then what's made */
export type Bearings = KeyMap<Key, [Bearing, Stock]>;
const bearingsMap = (entries: Iterable<[Key, [Bearing, Stock]]> = []): Bearings => new KeyMap(keyOf, entries);

function order([key, [bearing]]: [Key, [Bearing, Stock]]): unknown[] {
    const [vendor, type, bore, size, , seal] = key as string[];
    const dimensions = bearing.dimensions;
    return [
        indexOf(BearingVendor.values, vendor!),
        indexOf(BearingType.values, type!),
        indexOf(BearingBore.values, bore!),
        indexOf(BearingSize.values, size!),
        dimensions.meters(dimensions.outerDiameter),
        dimensions.meters(dimensions.width),
        indexOf(BearingSeal.values, seal!)
    ];
}

// Parts FRCDesign's records offer which their vendors no longer sell: AndyMark's store tags these Discontinued, and WCP's
// lists neither of its own (checked 2026-11-16). VEX sells no bearings at all.
export const DISCONTINUED = new Set([
    ...[
        "am-0027", "am-0029", "am-0031", "am-0936", "am-2095", "am-4149", "am-4455", "am-4459", "am-4462", "am-4464",
        "am-4466", "am-4467", "am-4468", "am-4469"
    ].map((part) => keyOf(["ANDYMARK", part])),
    keyOf(["WCP", "WCP-0782"]),
    keyOf(["WCP", "217-5830"])
]);
export const DISCONTINUED_VENDORS = new Set(["VEX"]);

/**
 * FRCDesign's vendors' records but the discontinued, and the standard bearings FRCDesign's Generic records name, by
 * their designations. A Generic record with no designation is a vendor's own bearing (a rounded hex, say), Generic's only
 * while a vendor sells it.
 */
function frcVendorBearings(): [Bearings, KeyMap<Key, [Bearing, string]>] {
    const stocked = bearingsMap();
    const standard = new KeyMap<Key, [Bearing, string]>(keyOf);
    for (const part of SNAPSHOT.parts) {
        const type = TYPES[part.name]!;
        for (const record of part.records) {
            const options = optionNames(part, record);
            const vendor = VENDOR_NAMES[options.Vendor!]!;
            const partNumber: string | null = record.partNumber ?? null;
            if (DISCONTINUED_VENDORS.has(vendor) || DISCONTINUED.has(keyOf([vendor, String(partNumber)]))) continue;
            if (vendor === "GENERIC") {
                const designation = designationOf(partNumber);
                if (designation !== null) {
                    const bearing = parseDimensions(type, options.Dimensions!);
                    standard.set(bearing.key, [bearing, designation]);
                }
                continue;
            }
            const bearing = parseDimensions(type, options.Dimensions!);
            stocked.set([vendor, ...bearing.key], [bearing, new Stock(partNumber, productPage(vendor, partNumber) ?? record.url ?? null)]);
        }
    }
    return [stocked, standard];
}

export const [FRC_VENDOR_BEARINGS, STANDARD_BEARINGS] = frcVendorBearings();

type StoreRow = [string, string, string, string, string, string, string, string];

// FTC's: goBILDA's, by type, bore, size, outer diameter and width (mm), and seal, each its SKU and page. Its titles name
// only its 12 mm non-flanged bearing sealed; the rest are taken as shielded
export const GOBILDA_STORE = "https://www.gobilda.com";
const GOBILDA: StoreRow[] = [
    ["FLANGED", "ROUND", "MM_4", "14", "5", "SHIELDED", "1601-0014-0004", "/4mm-id-flanged-ball-bearing-14mm-od-5mm-thickness-2-pack/"],
    ["FLANGED", "ROUND", "MM_5", "14", "5", "SHIELDED", "1601-0014-0005", "/5mm-id-flanged-ball-bearing-14mm-od-5mm-thickness-2-pack/"],
    ["FLANGED", "ROUND", "MM_6", "12", "4", "SHIELDED", "1601-0412-0006", "/6mm-id-flanged-ball-bearing-12mm-od-4mm-thickness-2-pack/"],
    ["FLANGED", "ROUND", "MM_6", "14", "5", "SHIELDED", "1611-0514-0006", "/1611-series-flanged-ball-bearing-6mm-id-x-14mm-od-5mm-thickness-2-pack/"],
    ["FLANGED", "ROUND", "MM_8", "14", "5", "SHIELDED", "1611-0514-0008", "/1611-series-flanged-ball-bearing-8mm-id-x-14mm-od-5mm-thickness-2-pack/"],
    ["FLANGED", "REX", "MM_8", "14", "5", "SHIELDED", "1611-0514-4008", "/1611-series-flanged-ball-bearing-8mm-rex-id-x-14mm-od-5mm-thickness-2-pack/"],
    ["FLANGED", "ROUND", "MM_12", "32", "10", "SHIELDED", "1601-1032-0012", "/12mm-id-flanged-ball-bearing-32mm-od-10mm-thickness/"],
    ["FLANGED", "ROUND", "MM_32", "39", "5", "SHIELDED", "1601-0039-0032", "/32mm-id-flanged-ball-bearing-39mm-od-5mm-thickness/"],
    ["RADIAL", "ROUND", "MM_4", "10", "4", "SHIELDED", "1600-0410-0004", "/4mm-id-non-flanged-ball-bearing-10mm-od-4mm-thickness-2-pack/"],
    ["RADIAL", "ROUND", "MM_4", "16", "4", "SHIELDED", "1600-0416-0004", "/4mm-id-non-flanged-ball-bearing-16mm-od-4mm-thickness-2-pack/"],
    ["RADIAL", "ROUND", "MM_6", "16", "4", "SHIELDED", "1600-0416-0006", "/6mm-id-non-flanged-ball-bearing-16mm-od-4mm-thickness-2-pack/"],
    ["RADIAL", "ROUND", "MM_8", "22", "7", "SHIELDED", "1600-0722-0008", "/1600-series-non-flanged-ball-bearing-8mm-id-x-22mm-od-7mm-thickness-2-pack/"],
    ["RADIAL", "ROUND", "MM_12", "32", "10", "SEALED", "1626-1032-0012", "/12mm-id-non-flanged-ball-bearing-sealed-32mm-od-10mm-thickness-2-pack/"],
    ["RADIAL", "ROUND", "MM_120", "136", "8", "SHIELDED", "1600-0001-0120", "/120mm-non-flanged-ball-bearing-136mm-od-8mm-thickness/"]
];

// REV's for FTC, from its FTC catalog's Bearings, Shafts, & Spacers: its flanged ball bearing. Its Through Bore Bearings
// are acetal bushings, its pulley bearings V-grooved, and its end cap bearings caps, so none is a bearing here.
export const REV_STORE = "https://www.revrobotics.com";
const REV_FTC: StoreRow[] = [["FLANGED", "ROUND", "MM_8", "12", "3.5", "SHIELDED", "REV-49-1559-PK10", "/rev-49-1559-pk10/"]];
// AndyMark's for FTC: those its store tags for FTC (All FTC Parts, and its Robits line's bearings), but its V-grooved
// pulley bearing (am-4836)
export const ANDYMARK_STORE = "https://andymark.com/products";
const ANDYMARK_FTC: StoreRow[] = [
    ["FLANGED", "ROUND", "MM_5", "11", "4", "SHIELDED", "am-5606", "/5-mm-id-11-mm-od-shielded-flanged-bearing-mf115zz"],
    ["FLANGED", "ROUND", "MM_6", "12", "4", "SHIELDED", "am-3377", "/6-mm-id-12-mm-od-shielded-flanged-bearing-f126zz"],
    ["FLANGED", "ROUND", "MM_15", "21", "4", "SHIELDED", "am-5536", "/15-mm-id-21-mm-od-shielded-flanged-bearing-f6702zz"],
    ["RADIAL", "ROUND", "MM_5", "13", "4", "SHIELDED", "am-4724", "/5-mm-id-13-mm-od-shielded-bearing-695zz"]
];
// goBILDA's thrust ball bearings, their two washers included, from its store: 1613-0516-0008's is 15.5 mm OD there, its
// STEP file's 15.72 mm
const GOBILDA_THRUST: StoreRow[] = [
    ["THRUST_BALL", "ROUND", "MM_6", "14", "5", "OPEN", "1613-0514-0006", "/1613-series-thrust-ball-bearing-6mm-id-x-14mm-od-5mm-thickness/"],
    ["THRUST_BALL", "ROUND", "MM_8", "15.5", "5", "OPEN", "1613-0516-0008", "/8mm-id-thrust-ball-bearing-15-5mm-od-5mm-thickness/"],
    ["THRUST_BALL", "ROUND", "MM_12", "21", "5", "OPEN", "1613-0521-0012", "/12mm-id-thrust-ball-bearing-12mm-id-x-21mm-od-5mm-thickness/"]
];
// goBILDA's V-groove bearings, its 1609 series, and linear ones, its 1612
const GOBILDA_MOTION: StoreRow[] = [
    ["V_GROOVE", "ROUND", "MM_4", "10.5", "6", "SHIELDED", "1609-0610-0004", "/1609-series-v-groove-bearing-4mm-id-x-10-5mm-od-6mm-thickness-2-pack/"],
    ["V_GROOVE", "ROUND", "MM_4", "13", "6", "SHIELDED", "1609-0613-0004", "/1609-series-v-groove-bearing-4mm-id-x-13mm-od-6mm-thickness-2-pack/"],
    ["LINEAR", "ROUND", "MM_6", "12", "35", "OPEN", "1612-0612-0035", "/6mm-id-linear-ball-bearing-12mm-od-35mm-length-2-pack/"],
    ["LINEAR", "ROUND", "MM_8", "15", "24", "OPEN", "1612-0815-0024", "/8mm-id-linear-ball-bearing-15mm-od-24mm-length-2-pack/"],
    ["LINEAR", "ROUND", "MM_8", "15", "45", "OPEN", "1612-0815-0045", "/8mm-id-linear-ball-bearing-15mm-od-45mm-length-2-pack/"],
    ["LINEAR", "ROUND", "MM_12", "21", "30", "OPEN", "1612-1221-0030", "/12mm-id-linear-ball-bearing-21mm-od-30mm-length-2-pack/"],
    ["LINEAR", "ROUND", "MM_12", "21", "57", "OPEN", "1612-1221-0057", "/12mm-id-linear-ball-bearing-21mm-od-57mm-length-2-pack/"]
];
const FTC_STORES: [string, [StoreRow[], string]][] = [
    ["GOBILDA", [[...GOBILDA, ...GOBILDA_MOTION, ...GOBILDA_THRUST], GOBILDA_STORE]],
    ["REV", [REV_FTC, REV_STORE]],
    ["ANDYMARK", [ANDYMARK_FTC, ANDYMARK_STORE]]
];
export const METRIC = new Set(SIZES.filter((size) => size.unit === "mm").map((size) => size.id));

/** FTC's vendors' metric bearings, and AndyMark's 3/8 in hex Robits bearing (am-4489), which FRC's catalog has too. */
function ftcStoreBearings(): Bearings {
    const bearings = bearingsMap();
    for (const [vendor, [parts, store]] of FTC_STORES) {
        for (const [type, bore, size, outer, width, seal, sku, page] of parts) {
            const bearing = new Bearing(type, bore, size, new Dimensions(outer, width, "mm"), seal);
            bearings.set([vendor, ...bearing.key], [bearing, new Stock(sku, store + page)]);
        }
    }
    const robits = ["ANDYMARK", "FLANGED", "HEX", "IN_3_8", "OD_0_875_X_0_281", "SEALED"];
    bearings.set(robits, FRC_VENDOR_BEARINGS.get(robits)!);
    return bearings;
}

export const FTC_STORE_BEARINGS = ftcStoreBearings();

// FRC's vendors' thrust bearings, from their stores: WCP's ball one, its two washers included, and AndyMark's needle-roller
// cage, whose washers are sold separately
const FRC_THRUST_BEARINGS: Bearings = bearingsMap(
    (
        [
            [
                "WCP",
                new Bearing("THRUST_BALL", "ROUND", "MM_8", new Dimensions("16", "5", "mm"), "OPEN"),
                new Stock("WCP-0040", "https://wcproducts.com/products/wcp-0040")
            ],
            [
                "ANDYMARK",
                new Bearing("THRUST_NEEDLE", "ROUND", "IN_5_16", new Dimensions("0.75", "0.078"), "OPEN"),
                new Stock("am-2345", `${ANDYMARK_STORE}/thrust-bearing-needle-roller-5-16-in-id-3-4-in-od-5-64-in-thick`)
            ]
        ] as [string, Bearing, Stock][]
    ).map(([vendor, bearing, stock]) => [[vendor, ...bearing.key], [bearing, stock]])
);

// FRC's vendors' other bearings, from their stores: by type, size, outer diameter, width, seal, vendor, and part number
type FrcRow = [string, string, string, string, string, string, string];
const FRC_ROWS: FrcRow[] = [
    ["X_CONTACT", "IN_1", "1.375", "0.188", "SHIELDED", "WCP", "WCP-1868"],
    ["X_CONTACT", "IN_1_1_2", "1.875", "0.188", "SHIELDED", "WCP", "WCP-1869"],
    ["X_CONTACT", "IN_1_3_4", "2.125", "0.188", "SHIELDED", "WCP", "WCP-1870"],
    ["X_CONTACT", "IN_2", "2.5", "0.25", "SHIELDED", "WCP", "WCP-1871"],
    ["X_CONTACT", "IN_2_1_2", "3", "0.25", "SHIELDED", "WCP", "WCP-1503"],
    ["X_CONTACT", "IN_2_1_2", "3.125", "0.313", "SHIELDED", "WCP", "WCP-1111"],
    ["X_CONTACT", "IN_3", "3.5", "0.25", "SHIELDED", "WCP", "WCP-0357"],
    ["X_CONTACT", "IN_3", "3.5", "0.25", "SEALED", "WCP", "WCP-0887"],
    ["X_CONTACT", "IN_3_1_2", "4", "0.25", "SHIELDED", "WCP", "WCP-0037"],
    ["X_CONTACT", "IN_3_1_2", "4", "0.25", "SEALED", "WCP", "WCP-0896"],
    ["X_CONTACT", "IN_4", "4.5", "0.25", "SHIELDED", "WCP", "WCP-0216"],
    ["X_CONTACT", "IN_4_1_2", "5", "0.25", "SHIELDED", "WCP", "WCP-1557"],
    ["X_CONTACT", "IN_5", "5.5", "0.25", "SHIELDED", "WCP", "WCP-2499"],
    ["X_CONTACT", "IN_6", "6.5", "0.25", "SHIELDED", "WCP", "WCP-0302"],
    ["X_CONTACT", "IN_7", "7.5", "0.25", "SHIELDED", "WCP", "WCP-2500"],
    ["X_CONTACT", "IN_8", "8.5", "0.25", "SHIELDED", "WCP", "WCP-0337"],
    ["X_CONTACT", "IN_9", "9.5", "0.25", "SHIELDED", "WCP", "WCP-2501"],
    ["X_CONTACT", "IN_10", "10.5", "0.25", "SHIELDED", "WCP", "WCP-1045"],
    // SDS's, which AndyMark sells
    ["X_CONTACT", "IN_3_1_2", "4", "0.25", "SHIELDED", "ANDYMARK", "am-5231"],
    ["X_CONTACT", "IN_2_1_2", "3", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0039"],
    ["X_CONTACT", "IN_2_1_2", "3", "0.25", "SEALED", "THRIFTYBOT", "TTB-0115"],
    ["X_CONTACT", "IN_3", "3.5", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0026"],
    ["X_CONTACT", "IN_3", "3.5", "0.25", "SEALED", "THRIFTYBOT", "TTB-0114"],
    ["X_CONTACT", "IN_3_1_2", "4", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0003"],
    ["X_CONTACT", "IN_3_1_2", "4", "0.25", "SEALED", "THRIFTYBOT", "TTB-0050"],
    ["X_CONTACT", "IN_4", "4.5", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0091"],
    ["X_CONTACT", "IN_4_1_2", "5", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0467"],
    ["X_CONTACT", "IN_5", "5.5", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0468"],
    ["X_CONTACT", "IN_5_1_2", "6", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0329"],
    ["X_CONTACT", "IN_6", "6.5", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0328"],
    ["X_CONTACT", "IN_7", "7.5", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0327"],
    ["X_CONTACT", "IN_7_1_2", "8", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0362"],
    ["X_CONTACT", "IN_8", "8.5", "0.25", "SHIELDED", "THRIFTYBOT", "TTB-0363"],
    ["NEEDLE_ROLLER", "IN_5_16", "0.5", "0.438", "OPEN", "WCP", "WCP-2114"],
    ["NEEDLE_ROLLER", "IN_3_4", "1", "0.375", "OPEN", "WCP", "WCP-0906"],
    ["NEEDLE_ROLLER", "IN_3_4", "1", "0.375", "OPEN", "THRIFTYBOT", "TTB-0099"],
    ["NEEDLE_ROLLER", "IN_3_4", "1", "0.5", "OPEN", "REV", "REV-21-2386"],
    ["NEEDLE_ROLLER", "IN_7_8", "1.125", "0.5", "OPEN", "THRIFTYBOT", "TTB-0081"],
    ["V_GROOVE", "IN_3_8", "1.21", "0.437", "SHIELDED", "REV", "REV-29-1014"],
    ["LINEAR", "IN_3_8", "0.625", "0.875", "OPEN", "WCP", "WCP-0244"],
    ["LINEAR", "IN_1_2", "0.875", "1.25", "OPEN", "WCP", "WCP-0245"],
    ["LINEAR", "IN_3_4", "1.25", "1.625", "OPEN", "WCP", "WCP-1910"],
    ["LINEAR", "IN_1", "1.5625", "2.25", "OPEN", "WCP", "WCP-0246"]
];
const FRC_STORE_BEARINGS: Bearings = bearingsMap(
    FRC_ROWS.map(([type, size, outer, width, seal, vendor, partNumber]) => {
        const bearing = new Bearing(type, "ROUND", size, new Dimensions(outer, width), seal);
        return [[vendor, ...bearing.key], [bearing, new Stock(partNumber, productPage(vendor, partNumber) ?? null)]];
    })
);

// McMaster-Carr's, from vendor/mcmaster-bearings.json, the rows transcribed so far: a row joins once it has its part
// number, and a flanged one its flange, which its own table gives
export const MCMASTER_SNAPSHOT = JSON.parse(definitionFiles().readText(join(FOLDER, "vendor", "mcmaster-bearings.json")));

export function mcmasterUrl(partNumber: string): string {
    return `https://www.mcmaster.com/${partNumber}/`;
}

// A bearing costing more, which no other vendor sells, is one teams don't buy: McMaster-Carr's tables are full of them
export const MCMASTER_MAX_PRICE = 20;

/**
 * McMaster-Carr's bearings: of each, its cheapest row, and none over `MCMASTER_MAX_PRICE` that's not in `sold`, the
 * bearings other vendors sell.
 */
function mcmasterBearings(sold: Set<string>): Bearings {
    const bearings = bearingsMap();
    const prices = new Map<string, number>();
    for (const row of MCMASTER_SNAPSHOT.bearings) {
        const part: string = row.partNumber;
        const dimensions = new Dimensions(row.outerDiameter, row.width, row.unit);
        const bearing = new Bearing(row.type, row.bore, row.size, dimensions, row.seal);
        if (row.type === "FLANGED" && !(row.flangeDiameter && row.flangeThickness)) throw new Error(`${part} needs its flange`);
        const key = ["MCMASTER", ...bearing.key];
        // Where it sells a bearing more than one way (steel or stainless, or another ABEC rating), the cheapest
        if (
            (row.price > MCMASTER_MAX_PRICE && !sold.has(keyOf(bearing.key))) ||
            (bearings.has(key) && row.price >= prices.get(keyOf(key))!)
        ) {
            continue;
        }
        prices.set(keyOf(key), row.price);
        bearings.set(key, [bearing, new Stock(part, mcmasterUrl(part), row.material)]);
    }
    return bearings;
}

export const MCMASTER_BEARINGS = mcmasterBearings(
    new Set([...FRC_VENDOR_BEARINGS.keys(), ...FTC_STORE_BEARINGS.keys()].map((key) => keyOf(key.slice(1))))
);
for (const row of MCMASTER_SNAPSHOT.bearings) {
    const id = new Dimensions(row.outerDiameter, row.width, row.unit).id;
    if (row.type === "FLANGED" && MCMASTER_BEARINGS.has(["MCMASTER", row.type, row.bore, row.size, id, row.seal])) {
        VENDOR_FLANGES.set(["MCMASTER", row.size, id], [row.flangeDiameter, row.flangeThickness]);
    }
}

/**
 * FRCDesign's vendors', McMaster-Carr's, and Generic's: every standard bearing FRCDesign's Generic records name, and
 * every bearing any vendor makes.
 */
function frcBearings(): Bearings {
    const stocked = bearingsMap([...FRC_VENDOR_BEARINGS, ...FRC_STORE_BEARINGS, ...FRC_THRUST_BEARINGS, ...MCMASTER_BEARINGS]);
    const designations = new KeyMap<Key, string>(keyOf, STANDARD_BEARINGS.items().map(([key, [, designation]]) => [key, designation]));
    const made = new KeyMap<Key, Bearing>(keyOf, stocked.items().map(([key, [bearing]]) => [key.slice(1), bearing]));
    for (const [key, [bearing]] of STANDARD_BEARINGS) made.set(key, bearing);
    for (const [key, bearing] of made) stocked.set(["GENERIC", ...key], [bearing, new Stock(designations.get(key) ?? null)]);
    return bearingsMap(sortedByKey(stocked.items(), order));
}

/** FTC's vendors', and McMaster-Carr's metric ones. */
function ftcBearings(): Bearings {
    const bearings = bearingsMap([
        ...FTC_STORE_BEARINGS,
        ...MCMASTER_BEARINGS.items().filter(([key]) => METRIC.has(key[3]!))
    ]);
    return bearingsMap(sortedByKey(bearings.items(), order));
}

export const FRC_BEARINGS = frcBearings();
export const FTC_BEARINGS = ftcBearings();
// Every bearing either set makes, which the feature's tables hold
export const BEARINGS = bearingsMap([...FRC_BEARINGS, ...FTC_BEARINGS]);
const uniqueDimensions = new Map<string, Dimensions>();
for (const [bearing] of BEARINGS.values()) uniqueDimensions.set(bearing.dimensions.key, bearing.dimensions);
const ALL_DIMENSIONS = sortedByKey(uniqueDimensions.values(), (dimensions) => [
    dimensions.unit === "mm",
    dimensions.meters(dimensions.outerDiameter),
    dimensions.meters(dimensions.width),
    dimensions.outerWidth !== null
]);
export const DIMENSIONS = new Map(ALL_DIMENSIONS.map((dimensions) => [dimensions.id, dimensions]));
export const BearingDimensions = new Enum(
    "BearingDimensions",
    [...DIMENSIONS.keys()],
    Object.fromEntries([...DIMENSIONS].map(([id, dimensions]) => [id, dimensions.name]))
);

// What each part is called and sold as: the feature sets these, and FRCDesignApp indexes the same records

const BORE_WORDS: Record<string, string> = { HEX: "Hex", ROUNDED_HEX: "Rounded Hex", ROUND: "Round", REX: "REX" };
const TYPE_WORDS: Record<string, string> = {
    FLANGED: "Flanged Bearing",
    RADIAL: "Radial Bearing",
    X_CONTACT: "X-Contact Bearing",
    NEEDLE_ROLLER: "Needle Roller Bearing",
    V_GROOVE: "V-Groove Bearing",
    LINEAR: "Linear Bearing",
    THRUST_BALL: "Thrust Ball Bearing",
    THRUST_NEEDLE: "Thrust Needle Roller Bearing"
};
const SIZE_WORDS: Record<string, string> = { NO_10: "0.19 in" };

/** Whether a type takes a load along its shaft, lying on a face. */
export function isThrust(type: string): boolean {
    return type.startsWith("THRUST");
}

/** Whether a type's name says its seal: the others come one way. */
function saysSeal(type: string): boolean {
    return ["FLANGED", "RADIAL", "X_CONTACT"].includes(type);
}

/** Whether a type seats at its top, all of it in its bore. */
function seatsAtTop(type: string): boolean {
    return type !== "FLANGED" && !isThrust(type);
}

/**
 * e.g. `1/2 in Rounded Hex Flanged Bearing (1.125 in OD x 0.313 in)`, with any seal but shields after its dimensions:
 * `3/8 in Round Radial Bearing (0.875 in OD x 0.281 in, Sealed)`.
 */
export function bearingName(bearing: Bearing): string {
    const size = SIZE_WORDS[bearing.size] ?? SIZES_BY_ID[bearing.size]!.name;
    const described = [bearing.dimensions.name, ...(bearing.seal === "SHIELDED" || !saysSeal(bearing.type) ? [] : [BearingSeal.names![bearing.seal]!])];
    return `${size} ${BORE_WORDS[bearing.bore]} ${TYPE_WORDS[bearing.type]} (${described.join(", ")})`;
}

/** The name a part's Vendor property says; Generic parts have none. */
export function vendorName(vendor: string): string | null {
    return vendor === "GENERIC" ? null : BearingVendor.names![vendor]!;
}

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly name: string,
        readonly vendor: string,
        readonly stock: Stock,
        readonly bearing: Bearing,
        /** The inputs its configuration hides, each the one option it's made in, for FRCDesignApp's list to show. */
        readonly locked: Record<string, string> = {},
        /** Whether FRCDesignApp's list puts its group under Common. */
        readonly common: boolean = false
    ) {}

    fields(): Record<string, string> {
        const vendor = vendorName(this.vendor);
        return {
            name: string(this.name),
            ...(vendor ? { vendor: string(vendor) } : {}),
            ...Object.fromEntries(Object.entries(stockFields(this.stock)).map(([key, value]) => [key, string(value)])),
            material: this.stock.material,
            // Every bearing's races in one steel grey, as WCP's models have them
            appearance: "STEEL_GRAY"
        };
    }

    manifest(): Record<string, unknown> {
        const vendor = vendorName(this.vendor);
        return {
            values: this.values,
            ...(Object.keys(this.locked).length ? { locked: this.locked } : {}),
            ...(this.common ? { common: true } : {}),
            name: this.name,
            ...(vendor ? { vendor } : {}),
            ...stockFields(this.stock),
            material: MATERIALS[this.stock.material],
            // An unflanged bearing's top is where it seats: one connector, which its studio's top connector stands for
            ...(seatsAtTop(this.bearing.type) ? { topMateConnector: SEAT_MATE_CONNECTOR } : {})
        };
    }
}
export { Record_ as Record };

function stockFields(stock: Stock): Record<string, string> {
    const fields: Record<string, string> = {};
    if (stock.partNumber) fields.partNumber = stock.partNumber;
    if (stock.url) fields.url = stock.url;
    return fields;
}

// Each set's studio: a lookup table of what's made (see `LookupTable`), each input offering what's made with the choices
// before it, and hidden where that's one thing

export const COLUMNS = ["vendor", "type", "bore", "size", "dimensions", "seal"];
export const ENUMS: Record<string, [string, Enum, string]> = {
    vendor: ["Vendor", BearingVendor, "vendor"],
    type: ["Type", BearingType, "bearingType"],
    bore: ["Bore", BearingBore, "bore"],
    size: ["Size", BearingSize, "size"],
    dimensions: ["Dimensions", BearingDimensions, "dimensions"],
    seal: ["Seal", BearingSeal, "seal"]
};

export const SEAT_MATE_CONNECTOR = "mateConnector";

// The bearings FRCDesignApp's list puts first, by type, bore, size, and dimensions: those inserted 1,000 times or more in
// a year from each library (`fs cots`, its vendors' uses summed: FRCDesign's to 2026-11-16, ConfigLib's to 2026-12-23)
export const FRC_COMMON = new Set(
    [
        ["FLANGED", "ROUNDED_HEX", "IN_1_2", "OD_1_125_X_0_313"],
        ["FLANGED", "HEX", "IN_1_2", "OD_1_125_X_0_313"],
        ["FLANGED", "ROUNDED_HEX", "IN_3_8", "OD_0_875_X_0_281"],
        ["FLANGED", "ROUNDED_HEX", "IN_1_2", "OD_1_X_0_281"],
        ["FLANGED", "HEX", "IN_3_8", "OD_1_125_X_0_313"],
        ["FLANGED", "HEX", "IN_3_8", "OD_0_875_X_0_281"],
        ["RADIAL", "ROUND", "IN_3_8", "OD_0_875_X_0_281"],
        ["RADIAL", "ROUND", "IN_1_4", "OD_0_5_X_0_188"],
        ["RADIAL", "ROUNDED_HEX", "IN_1_2", "OD_1_125_X_0_313"]
    ].map(keyOf)
);
export const FTC_COMMON = new Set(
    [
        ["FLANGED", "ROUND", "MM_8", "MM_14_X_5"], // 2,014
        ["FLANGED", "REX", "MM_8", "MM_14_X_5"] // 1,683
    ].map(keyOf)
);

/**
 * A Part Studio of a part set: its name in the definition, its tab's, which of the set's bearings it offers, and its
 * inputs' defaults.
 */
export interface StudioSpec {
    name: string;
    tab: string;
    /** Its `BearingCatalog`, which the feature looks its bearings up in */
    catalog: string;
    offers: (key: Key) => boolean;
    defaults: [string, string, string, string, string, string];
}

/**
 * One part set's studios, each laid out from the bearings it offers, and their records: what FRCDesign indexes. Each
 * bearing is in one studio.
 *
 * @param common The bearings most teams use, by type, bore, size, and dimensions.
 * @param vendors The vendors' order in its studios, most used first, where it isn't the enum's own.
 */
export class Catalog {
    readonly tables: Record<string, LookupTable> = {};
    readonly studios: Record<string, ConfiguredStudio> = {};
    readonly records: Record<string, KeyMap<Key, Record_>> = {};
    /** Each studio's `BearingCatalog` */
    readonly catalogs: Record<string, string> = {};
    readonly vendors: string[];

    constructor(
        readonly bearings: Bearings,
        specs: StudioSpec[],
        common: Set<string>,
        vendors: string[] | null = null
    ) {
        this.vendors = vendors ?? [];
        for (const spec of specs) {
            const offered = bearings.items().filter(([key]) => spec.offers(key));
            const table = new LookupTable(COLUMNS, offered.map(([key]) => key));
            this.tables[spec.name] = table;
            this.studios[spec.name] = new ConfiguredStudio({
                name: spec.name,
                feature: "libraryBearing",
                inputs: [
                    ...COLUMNS.map((id, index) => this.list(table, id, ...ENUMS[id]!, spec.defaults[index]!)),
                    // Fixed, so never shown: the feature's set to it on insertion
                    new Input({
                        id: "catalog",
                        name: "Catalog",
                        parameter: "catalog",
                        options: [new Option({ id: spec.catalog, name: BearingCatalog.names![spec.catalog]!, value: spec.catalog })],
                        enumName: BearingCatalog.name
                    })
                ],
                tab: spec.tab,
                mateConnector: SEAT_MATE_CONNECTOR,
                topMateConnector: "topMateConnector",
                bottomMateConnector: "bottomMateConnector",
                made: table
            });
            this.catalogs[spec.name] = spec.catalog;
            this.records[spec.name] = new KeyMap(
                keyOf,
                offered.map(([key, [bearing, stock]]): [Key, Record_] => [
                    key,
                    new Record_(
                        table.shown(key),
                        bearingName(bearing),
                        key[0]!,
                        stock,
                        bearing,
                        table.locked(key),
                        common.has(keyOf(key.slice(1, 5)))
                    )
                ])
            );
        }
        const studied = new Set(Object.values(this.records).flatMap((records) => records.keys().map(keyOf)));
        if (studied.size !== bearings.size || bearings.keys().some((key) => !studied.has(keyOf(key)))) {
            throw new Error("Each bearing is in exactly one studio");
        }
    }

    private list(table: LookupTable, id: string, name: string, enumeration: Enum, parameter: string, defaultValue: string): Input {
        const order = enumeration === BearingVendor ? this.vendors : [];
        const values = [...order, ...enumeration.values.filter((value) => !order.includes(value))];
        const options = values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
        return table.input(new Input({ id, name, parameter, options, enumName: enumeration.name, default: defaultValue }));
    }
}

// The defaults are what's inserted most from each library: FRCDesign's Generic 1/2 in rounded hex flanged bearing,
// 1.125 in OD, and of its thrust bearings, the 8 x 16 x 5 mm ball one; and ConfigLib's goBILDA 8 mm round flanged bearing,
// 14 mm OD. ConfigLib has goBILDA's alone, so FTC's vendors are goBILDA's first. FTC's are few enough for one studio.
export const FRC = new Catalog(
    FRC_BEARINGS,
    [
        {
            name: "bearing",
            tab: "Bearing",
            catalog: "FRC",
            offers: (key) => !isThrust(key[1]!),
            defaults: ["GENERIC", "FLANGED", "ROUNDED_HEX", "IN_1_2", "OD_1_125_X_0_313", "SHIELDED"]
        },
        {
            name: "thrustBearing",
            tab: "Thrust Bearing",
            catalog: "FRC_THRUST",
            offers: (key) => isThrust(key[1]!),
            defaults: ["GENERIC", "THRUST_BALL", "ROUND", "MM_8", "MM_16_X_5", "OPEN"]
        }
    ],
    FRC_COMMON
);
export const FTC = new Catalog(
    FTC_BEARINGS,
    [{ name: "bearing", tab: "Bearing", catalog: "FTC", offers: () => true, defaults: ["GOBILDA", "FLANGED", "ROUND", "MM_8", "MM_14_X_5", "SHIELDED"] }],
    FTC_COMMON,
    ["GOBILDA", "REV", "ANDYMARK", "MCMASTER"]
);

export const STUDIOS = FRC.studios;
export const RECORDS = FRC.records;
// Every part either set makes, by its key, which the feature's tables hold
export const ALL_RECORDS = new KeyMap<Key, Record_>(
    keyOf,
    [FRC, FTC].flatMap((catalog) => Object.values(catalog.records).flatMap((records) => records.items()))
);

// The catalogs (`BearingCatalog`) making each bearing, by its key, which the feature filters its table by
export const CATALOGS = new KeyMap<Key, string[]>(keyOf, []);
for (const catalog of [FRC, FTC]) {
    for (const [name, records] of Object.entries(catalog.records)) {
        for (const key of records.keys()) CATALOGS.set(key, [...(CATALOGS.get(key) ?? []), catalog.catalogs[name]!]);
    }
}

// Where the studio was last released: `fs release bearings` records it beside this file, FTC's beside
// ftcBearingTables.ts
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function length(value: string | number, unit: string): string {
    return unit === "in" ? inch(pyRound(Number(value), 6)) : mm(pyRound(Number(value), 6));
}

function map(entries: [string, string][], indent: number): string {
    const pad = " ".repeat(indent);
    return "{\n" + entries.map(([key, value]) => `${pad}    ${key} : ${value}`).join(",\n") + `\n${pad}}`;
}

function fields(values: Record<string, string>): string {
    return "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

/** A map of maps, keyed by each level's enum, from a table keyed by tuples of their values. */
function nested<T>(table: [Key, T][], enums: Enum[], render: (value: T) => string, indent = 4): string {
    const groups = new Map<string, [Key, T][]>();
    for (const [key, value] of table) {
        if (!groups.has(key[0]!)) groups.set(key[0]!, []);
        groups.get(key[0]!)!.push([key.slice(1), value]);
    }
    const entries = [...groups].map(([first, rest]): [string, string] => [
        enums[0]!.get(first),
        enums.length === 1 ? render(rest.find(([key]) => key.length === 0)![1]) : nested(rest, enums.slice(1), render, indent + 4)
    ]);
    return map(entries, indent);
}

function boreFields(bore: string, size: string): string {
    const spec = SIZES_BY_ID[size]!;
    const value = BORE_FLATS.get(keyOf([bore, size])) ?? length(spec.value, spec.unit);
    const result: Record<string, string> = bore === "ROUND" ? { diameter: value } : { acrossFlats: value };
    const rounded = ROUNDED_DIAMETERS.get(keyOf([bore, size]));
    if (rounded !== undefined) result.diameter = rounded;
    return fields(result);
}

function bearingFields([bearing, record, catalogs]: [Bearing, Record_, string[]]): string {
    const dimensions = bearing.dimensions;
    const unit = dimensions.unit;
    const result: Record<string, string> = {
        outerDiameter: length(dimensions.outerDiameter, unit),
        width: length(dimensions.width, unit)
    };
    if (dimensions.outerWidth) result.outerWidth = length(dimensions.outerWidth, unit);
    if (bearing.type === "FLANGED") {
        const [diameter, thickness] = flange(record.vendor, bearing.size, dimensions.id);
        result.flangeDiameter = length(diameter, unit);
        result.flangeThickness = length(thickness, unit);
    }
    const section = SECTIONS.get([bearing.type, bearing.size, dimensions.id]);
    if (section !== undefined) {
        const points = section.points.map(([diameter, inset]) => `[${length(diameter, unit)}, ${length(inset, unit)}]`);
        result.section = `[${points.join(", ")}]`;
        if (section.recess !== undefined) result.sectionRecess = String(section.recess);
    }
    return fields({ ...result, ...record.fields(), catalogs: `[${catalogs.map((each) => BearingCatalog.get(each)).join(", ")}]` });
}

const BORE_SIZES = new KeyMap<Key, Key>(keyOf, BEARINGS.values().map(([bearing]): [Key, Key] => [[bearing.bore, bearing.size], [bearing.bore, bearing.size]]));

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    BearingVendor,
    BearingType,
    BearingBore,
    BearingSize,
    BearingDimensions,
    BearingSeal,
    BearingCatalog,
    new Code(
        "/** Each bore's shape: a round bore's `diameter`, or a hex's `acrossFlats`, with its corners rounded to" +
            " `diameter` where they are. */\nexport const BEARING_BORES = " +
            nested(
                sortedByKey(BORE_SIZES.keys(), (key) => [indexOf(BearingBore.values, key[0]!), indexOf(BearingSize.values, key[1]!)]).map(
                    (key): [Key, Key] => [key, key]
                ),
                [BearingBore, BearingSize],
                (key) => boreFields(key[0]!, key[1]!),
                0
            ) +
            ";"
    ),
    new Code(
        "/** What each vendor makes, by vendor, type, bore, size, dimensions, and seal: each bearing's dimensions, a" +
            " flanged one's flange, the `section` of one that isn't two plain races, its properties, and the catalogs (studios) making it. */\nexport const BEARINGS = " +
            nested(
                BEARINGS.items().map(([key, [bearing]]): [Key, [Bearing, Record_, string[]]] => [
                    key,
                    [bearing, ALL_RECORDS.get(key)!, CATALOGS.get(key)!]
                ]),
                [BearingVendor, BearingType, BearingBore, BearingSize, BearingDimensions, BearingSeal],
                bearingFields,
                0
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** A part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(
    catalog: Catalog = FRC,
    locations: Record<string, Location> = LOCATIONS,
    source = "bearingTables.ts"
): Record<string, unknown> {
    return {
        source: `featurescripts/bearings/${source}`,
        studios: Object.fromEntries(
            Object.entries(catalog.studios).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: locations[name] ?? null,
                    records: catalog.records[name]!.values().map((record) => record.manifest())
                }
            ])
        ),
        vendors: BearingVendor.values
            .filter((id) => catalog.bearings.keys().some((key) => key[0] === id))
            .map((id) => ({ id, name: BearingVendor.names![id] })),
        bearings: catalog.bearings.items().map(([key, [bearing, stock]]) => {
            const [vendor, type, bore, size, dimensions, seal] = key as string[];
            return {
                vendor,
                type,
                bore,
                size,
                boreSize: SIZES_BY_ID[size!]!.meters,
                dimensions,
                outerDiameter: bearing.dimensions.meters(bearing.dimensions.outerDiameter),
                width: bearing.dimensions.meters(bearing.dimensions.width),
                ...(type === "FLANGED"
                    ? { flangeDiameter: bearing.dimensions.meters(flange(vendor!, size!, dimensions!)[0]) }
                    : {}),
                seal,
                ...stockFields(stock)
            };
        })
    };
}

export const EXPORTS = { "bearings.gen.json": jsonDumps(manifest(), 2) + "\n" };
