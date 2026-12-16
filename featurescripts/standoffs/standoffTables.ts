/**
 * FRCDesign's library standoffs, generated for FRCDesignApp: #10-32 aluminum standoffs, tapped from both ends, read from
 * FRCDesign's hand-made standoffs (their records in `vendor/frcdesign-standoffs.json`, which
 * `npx tsx featurescripts/standoffs/standoffTables.ts fetch` refreshes). Each library part gives a vendor and size, and
 * its records the lengths and part numbers; `PROFILES` gives each one's shape and how deep it's tapped.
 *
 * The studio asks Vendor, then Size, then Length, each shown only where more than one is made with the choices before
 * it (`LookupTable`), as the bushings' are.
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
export const SNAPSHOT = join(FOLDER, "vendor", "frcdesign-standoffs.json");

/** The library parts read, by FRCDesign's name: each one's vendor, and its size where its Profile doesn't say. */
export const LIBRARY_PARTS: Record<string, [string, string | null]> = {
    '#10-32 Aluminum Standoff - 3/8" Hex (REV)': ["REV", "HEX_3_8"],
    '#10-32 Aluminum Standoff - 1/2" Hex (REV)': ["REV", "HEX_1_2"],
    '#10-32 Aluminum Standoff - 3/8" Hex (WCP)': ["WCP", "HEX_3_8"],
    '#10-32 Aluminum Standoff - 1/2" Hex (WCP)': ["WCP", "HEX_1_2"],
    '#10-32 Aluminum Standoff - 3/8" Hex (MCM)': ["MCMASTER", "HEX_3_8"],
    '#10-32 Aluminum Standoff - 1/4" (MCM)': ["MCMASTER", null],
    '#10-32 Aluminum Standoff - 7mm Round (SWYFT)': ["SWYFT", "ROUND_7_MM"]
};
// The 1/4 in standoffs' Profile option, to its size
const QUARTER_PROFILES: Record<string, string> = { Hex: "HEX_1_4", Round: "ROUND_1_4" };

if (scriptArguments(import.meta.url)?.join(" ") === "fetch") {
    await library.fetch(SNAPSHOT, Object.keys(LIBRARY_PARTS));
    process.exit();
}

export const INCH = 0.0254;

export const StandoffVendor = new Enum("StandoffVendor", ["REV", "WCP", "MCMASTER", "SWYFT"], {
    REV: "REV",
    WCP: "WCP",
    MCMASTER: "McMaster-Carr",
    SWYFT: "Swyft"
});
const VENDOR_NAMES: Record<string, string> = {
    REV: "REV Robotics",
    WCP: "West Coast Products",
    MCMASTER: "McMaster-Carr",
    SWYFT: "Swyft Robotics"
};

export const StandoffSize = new Enum("StandoffSize", ["HEX_3_8", "HEX_1_2", "HEX_1_4", "ROUND_1_4", "ROUND_7_MM"], {
    HEX_3_8: "3/8 in hex",
    HEX_1_2: "1/2 in hex",
    HEX_1_4: "1/4 in hex",
    ROUND_1_4: "1/4 in round",
    ROUND_7_MM: "7 mm round"
});
// How each size names itself in a part's name
const SIZE_NAMES: Record<string, string> = {
    HEX_3_8: '3/8" Hex',
    HEX_1_2: '1/2" Hex',
    HEX_1_4: '1/4" Hex',
    ROUND_1_4: '1/4" Round',
    ROUND_7_MM: "7mm Round"
};

/**
 * A standoff's cross section and taps, in inches: a hex's `acrossFlats`, the `diameter` a hex's corners are turned to or
 * a round one's, and how deep each end is tapped (undefined: through).
 */
export class Profile {
    constructor(
        readonly acrossFlats: number | undefined,
        readonly diameter: number | undefined,
        readonly tapDepth: number | undefined,
        readonly black: boolean
    ) {}
}

// By (vendor, size)
export const PROFILES = new KeyMap<readonly string[], Profile>((key) => key.join("\u0000"), [
    // REV-21-2062, 2066 and 2068's models: 3/8 in hex turned to 0.4036 in, a 0.159 in bore through; its drawing
    // (10-32-Standoffs-DR.pdf) calls the bore #10-32, with no depth, and the finish black anodized
    [["REV", "HEX_3_8"], new Profile(0.375, 0.4036, undefined, true)],
    // REV-21-2809, 2810 and 2813's models: 1/2 in hex turned to 0.541 in, a 0.159 in bore through
    [["REV", "HEX_1_2"], new Profile(0.5, 0.541, undefined, true)],
    // WCP publishes no tap depth: 1/2 in, as the common #10-32 standoffs are
    [["WCP", "HEX_3_8"], new Profile(0.375, undefined, 0.5, false)],
    [["WCP", "HEX_1_2"], new Profile(0.5, undefined, 0.5, false)],
    // McMaster-Carr's 91780A and 93330A: no tap depth read, 3/8 in
    [["MCMASTER", "HEX_3_8"], new Profile(0.375, undefined, 0.375, false)],
    [["MCMASTER", "HEX_1_4"], new Profile(0.25, undefined, 0.375, false)],
    [["MCMASTER", "ROUND_1_4"], new Profile(undefined, 0.25, 0.375, false)],
    // FRCDesign's model of Swyft's: 7 mm round, tapped 3/4 in
    [["SWYFT", "ROUND_7_MM"], new Profile(undefined, 7 / 25.4, 0.75, false)]
]);

/** A length option's value in inches: `3/4"`, `1-1/4"`, `1 1/8"`, `3.5"`. */
export function parseLength(option: string): number {
    const match = /^(?:(\d+)[- ])?(\d+)\/(\d+)"$|^([\d.]+)"$/.exec(option.trim());
    if (match === null) throw new Error(`Can't read the length ${option}.`);
    if (match[4] !== undefined) return Number(match[4]);
    return Number(match[1] ?? 0) + Number(match[2]) / Number(match[3]);
}

/** A length's whole inches and 32nds, where it's a whole number of them. */
function fraction(length: number): [number, number, number] | undefined {
    const thirtySeconds = Math.round(length * 32);
    if (Math.abs(thirtySeconds - length * 32) > 1e-6) return undefined;
    let [numerator, denominator] = [thirtySeconds % 32, 32];
    while (numerator > 0 && numerator % 2 === 0) [numerator, denominator] = [numerator / 2, denominator / 2];
    return [Math.floor(thirtySeconds / 32), numerator, denominator];
}

export function lengthId(length: number): string {
    const parts = fraction(length);
    if (parts === undefined) return `IN_${String(pyRound(length, 4)).replace(".", "_")}`;
    const [whole, numerator, denominator] = parts;
    return ["IN", ...(whole ? [String(whole)] : []), ...(numerator ? [String(numerator), String(denominator)] : [])].join("_");
}

export function lengthName(length: number): string {
    const parts = fraction(length);
    if (parts === undefined) return `${pyRound(length, 4)} in`;
    const [whole, numerator, denominator] = parts;
    const part = numerator ? `${numerator}/${denominator}` : "";
    return `${whole && part ? `${whole}-${part}` : whole ? whole : part} in`;
}

export class Standoff {
    constructor(
        readonly size: string,
        readonly length: number,
        readonly profile: Profile
    ) {}

    /** Whether it's tapped through: by its vendor, or where its taps meet. */
    get tappedThrough(): boolean {
        return this.profile.tapDepth === undefined || 2 * this.profile.tapDepth >= this.length - 1e-9;
    }
}

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** Every standoff the library parts' records name, by (vendor, size, length), with its part number. */
function catalog(): KeyMap<Key, [Standoff, string | null]> {
    const parts = library.load(definitionFiles(), SNAPSHOT);
    const found = new KeyMap<Key, [Standoff, string | null]>(keyOf);
    for (const [name, [vendor, partSize]] of Object.entries(LIBRARY_PARTS)) {
        for (const record of library.records(parts[name]!)) {
            if (record.options["Custom Length"] === "true" || record.options.Length === "Custom") continue;
            const size = partSize ?? QUARTER_PROFILES[record.options.Profile!]!;
            const length = parseLength(record.options.Length!);
            const profile = PROFILES.get([vendor, size]);
            if (profile === undefined) throw new Error(`No profile for ${vendor}'s ${size}`);
            found.set([vendor, size, lengthId(length)], [new Standoff(size, length, profile), record.partNumber ?? null]);
        }
    }
    const order = (key: Key): number[] => [
        StandoffVendor.values.indexOf(key[0]!),
        StandoffSize.values.indexOf(key[1]!),
        found.get(key)![0].length
    ];
    return new KeyMap(keyOf, sortedByKey(found.items(), ([key]) => order(key)));
}

export const STANDOFFS = catalog();
const LENGTHS = [...new Set(STANDOFFS.values().map(([standoff]) => standoff.length))].sort((a, b) => a - b);
export const StandoffLength = new Enum(
    "StandoffLength",
    LENGTHS.map(lengthId),
    Object.fromEntries(LENGTHS.map((length) => [lengthId(length), lengthName(length)]))
);

export function standoffName(standoff: Standoff): string {
    return `#10-32 Aluminum Standoff (${SIZE_NAMES[standoff.size]}, ${lengthName(standoff.length).replace(" in", '"')} L)`;
}

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly name: string,
        readonly vendor: string,
        readonly partNumber: string | null,
        readonly standoff: Standoff
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.name,
            vendor: VENDOR_NAMES[this.vendor],
            ...(this.partNumber ? { partNumber: this.partNumber } : {}),
            material: "Aluminum - 6061"
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "size", "length"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", StandoffVendor],
    size: ["Size", StandoffSize],
    length: ["Length", StandoffLength]
};
// REV's 1 in 3/8 in hex standoff
export const DEFAULTS = ["REV", "HEX_3_8", "IN_1"];

export const TABLE = new LookupTable(COLUMNS, STANDOFFS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    standoff: new ConfiguredStudio({
        name: "standoff",
        feature: "libraryStandoff",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Standoff",
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    standoff: new KeyMap(
        keyOf,
        STANDOFFS.items().map(([key, [standoff, partNumber]]): [Key, Record_] => [
            key,
            new Record_(TABLE.shown(key), standoffName(standoff), key[0]!, partNumber, standoff)
        ])
    )
};

// Where the studio was last released: `fs release standoffs` records it beside this file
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

function standoffFields(key: Key, standoff: Standoff, partNumber: string | null): string {
    const profile = standoff.profile;
    return fields({
        length: inch(standoff.length),
        ...(profile.acrossFlats !== undefined ? { acrossFlats: inch(profile.acrossFlats) } : {}),
        ...(profile.diameter !== undefined ? { diameter: inch(profile.diameter) } : {}),
        ...(standoff.tappedThrough ? {} : { tapDepth: inch(profile.tapDepth!) }),
        name: string(standoffName(standoff)),
        vendor: string(VENDOR_NAMES[key[0]!]!),
        ...(partNumber ? { partNumber: string(partNumber) } : {}),
        material: "ALUMINUM",
        appearance: profile.black ? "BLACK" : "MEDIUM_GRAY"
    });
}

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    StandoffVendor,
    StandoffSize,
    StandoffLength,
    new Code(
        "/** The #10-32 thread every standoff is tapped with, as the fasteners' table gives it. */\n" +
            "export const STANDOFF_THREAD = " +
            fields({
                name: string("#10-32"),
                threadPitch: "inch / 32",
                majorDiameter: inch(0.19),
                minorDiameter: inch(0.1528),
                tapDrillDiameter: inch(0.159)
            }) +
            ";"
    ),
    new Code(
        "/** What each vendor makes, by vendor, size, and length: its cross section, how deep each end is tapped (none:" +
            " through), and its properties. */\nexport const STANDOFFS = " +
            nested(
                STANDOFFS.items().map(([key, [standoff, partNumber]]): [Key, string] => [key, standoffFields(key, standoff, partNumber)]),
                [StandoffVendor, StandoffSize, StandoffLength]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/standoffs/standoffTables.ts",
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
        vendors: StandoffVendor.values.map((id) => ({ id, name: StandoffVendor.names![id] })),
        standoffs: STANDOFFS.items().map(([[vendor, size, length], [standoff, partNumber]]) => ({
            vendor,
            size,
            length,
            lengthMeters: pyRound(standoff.length * INCH, 9),
            thread: "#10-32",
            ...(partNumber ? { partNumber } : {})
        }))
    };
}

export const EXPORTS = { "standoffs.gen.json": jsonDumps(manifest(), 2) + "\n" };
