/**
 * Tables for Robot bearing, Robot bearing retention and Robot bushing: the parts they declare for FRCDesignApp's Auto
 * Assembly.
 *
 * - Bearings and bushings are FRCDesign's bearings and bushings part sets' (`featurescripts/bearings/`,
 *   `featurescripts/bushings/`): every one their FRC studios offer, from their catalogs, by what the part is and then
 *   who makes it, by vendor first, each with its studio's configuration (its record's values) and the studio's location
 *   once the set is released. Before then, a part's product has no document, and the feature declares nothing.
 * - Bearing hats are FRCDesign's bearing hats part set's (`featurescripts/bearingHats/`): WCP's and TTB's, by the
 *   vendor, the bearing's outer diameter, style and centers, each with its studio's configuration and its sizes.
 * - Screws and nuts are the fasteners part set's #10-32s, by vendor first, each with its studio's configuration. A
 *   screw's Length can be Automatic, with no length in its configuration.
 */

import * as bearingSet from "../../bearings/bearingTables.ts";
import * as hatSet from "../../bearingHats/hatTables.ts";
import * as bushingSet from "../../bushings/bushingTables.ts";
import * as fastenerSet from "../../fasteners/fastenerTables.ts";
import type { Location } from "../../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../../fs/src/cli/definitions.ts";
import { Import } from "../../../fs/src/cli/gen.ts";
import { Enum, Node, Table, Value, inch } from "../../../fs/src/cli/tables.ts";
import { dirname, join } from "../../../fs/src/util/path.ts";
import { Fraction, KeyMap, pyFormatG, sortedByKey } from "../../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../../fs/src/util/text.ts";

const FEATURESCRIPTS = dirname(dirname(dirname(modulePath(import.meta.url))));
export const BEARING_SET = bearingSet;
export const BUSHING_SET = bushingSet;
export const HAT_SET = hatSet;
export const FASTENER_SET = fastenerSet;

type Key = readonly (string | boolean)[];
const keyOf = (key: Key): string => key.join("\u0000");
const startsWith = (key: Key, prefix: Key): boolean => prefix.every((value, index) => key[index] === value);

function product(location: Location | undefined, configuration: Record<string, string>, name: string): string {
    const entries = Object.entries(configuration)
        .map(([key, value]) => `${jsonDumps(key)} : ${jsonDumps(value)}`)
        .join(", ");
    return (
        `{ "documentId" : ${jsonDumps(location?.documentId ?? "")}, ` +
        `"elementId" : ${jsonDumps(location?.elementId ?? "")}, ` +
        `"configuration" : { ${entries} }, "name" : ${jsonDumps(name)} }`
    );
}

/** A part set's record: its configuration and its part's name. */
interface PartRecord {
    values: Record<string, string>;
    name: string;
}

/**
 * A part set's parts, by `levels` (its columns, in the order the feature asks them), in its enums' orders, leaving out a
 * level where a part has one option. Each names its enums by its parameter's name (the feature reads its sizes from the
 * set's tables) and its product: its studio, and its record's configuration.
 */
export function partSetNode(
    records: Record<string, KeyMap<readonly string[], PartRecord>>,
    locations: Record<string, Location>,
    columns: readonly string[],
    enums: Record<string, [string, Enum, string]>,
    levels: string[],
    defaults: Record<string, string>
): Node {
    const leaves = new KeyMap<Key, Record<string, string>>(keyOf);
    for (const [studio, studioRecords] of Object.entries(records)) {
        for (const [key, record] of studioRecords) {
            const values = Object.fromEntries(columns.map((column, index) => [column, key[index]!]));
            leaves.set(
                levels.map((level) => values[level]!),
                {
                    ...Object.fromEntries(columns.map((column) => [enums[column]![2], enums[column]![1].get(values[column]!)])),
                    product: product(locations[studio], record.values, record.name)
                }
            );
        }
    }
    const keys = leaves.keys();

    const level = (depth: number, prefix: Key): Node => {
        const column = levels[depth]!;
        const [name, enumeration] = enums[column]!;
        const options = enumeration.values.filter((value) =>
            keys.some((key) => startsWith(key, prefix) && key[depth] === value)
        );
        const values = options.map((option) => {
            const path = [...prefix, option];
            if (depth + 1 === levels.length) return new Value(enumeration.names![option]!, leaves.get(path)!);
            return new Value(enumeration.names![option]!, {}, collapse(depth + 1, path));
        });
        // The most inserted part's options, where they're offered (the set's own defaults)
        const defaultValue = options.includes(defaults[column]!) ? defaults[column]! : null;
        return new Node(column, values, {
            displayName: name,
            default: defaultValue ? enumeration.names![defaultValue]! : null
        });
    };

    const collapse = (depth: number, prefix: Key): Node => {
        // A level with one option is skipped: its one value stands for it
        let node = level(depth, prefix);
        while (node.entries.length === 1 && node.entries[0]!.next !== null) {
            prefix = [...prefix, keys.find((key) => startsWith(key, prefix))![depth]!];
            depth += 1;
            node = level(depth, prefix);
        }
        return node;
    };

    return level(0, []);
}

/** The bearings set's FRC bearings, by vendor, type, bore, size, dimensions, and seal. */
export function bearingNode(): Node {
    const columns = BEARING_SET.COLUMNS;
    const defaultValues = ["GENERIC", "FLANGED", "ROUNDED_HEX", "IN_1_2", "OD_1_125_X_0_313", "SHIELDED"];
    const defaults = Object.fromEntries(columns.map((column, index) => [column, defaultValues[index]!]));
    // The rest lie on a face, run along a track, or need a housing of their own
    const pressed = BEARING_SET.FRC.records.bearing!.items().filter(([, { bearing }]) => ["FLANGED", "RADIAL"].includes(bearing.type));
    return partSetNode(
        { bearing: new KeyMap((key: readonly string[]) => keyOf(key), pressed) },
        BEARING_SET.LOCATIONS,
        columns,
        BEARING_SET.ENUMS,
        ["vendor", "type", "bore", "size", "dimensions", "seal"],
        defaults
    );
}

/**
 * The bushings set's bushings a shaft turns in which sit in a round bore, by vendor, type, bore, size, material, and
 * dimensions: flanged and sleeve ones, but none with a hex or a step outside.
 */
export function bushingNode(): Node {
    const columns = BUSHING_SET.COLUMNS;
    const pressed = BUSHING_SET.RECORDS.bushing!.items().filter(([, { bushing }]) => {
        const { isHex, step } = bushing.dimensions;
        return ["FLANGED", "SLEEVE"].includes(bushing.type) && !isHex && step === undefined;
    });
    const defaults = { type: "FLANGED", bore: "ROUNDED_HEX", size: "IN_1_2", material: "BRONZE", dimensions: "OD_0_75_X_0_313", vendor: "GENERIC" };
    return partSetNode(
        { bushing: new KeyMap((key: readonly string[]) => keyOf(key), pressed) },
        BUSHING_SET.LOCATIONS,
        columns,
        BUSHING_SET.ENUMS,
        ["vendor", "type", "bore", "size", "material", "dimensions"],
        defaults
    );
}

/**
 * The hats set's retention plates by vendor, then the bearing's outer diameter ("1.125 in"), style and centers, for
 * Robot bearing retention: each its product, the bearing's outer diameter, where its two screws go along X from the
 * bore, and the sizes a screw through it needs.
 */
export function hatNode(): Node {
    const location = HAT_SET.LOCATIONS.bearingHat;
    type Tree = Map<string, Tree | Value>;
    const tree: Tree = new Map();
    for (const [[vendor, type, style, , centers], record] of HAT_SET.RECORDS.bearingHat!.items()) {
        // A mount plate is what a bearing presses into, not what holds it at a bore's edge
        if (type !== "RETENTION") continue;
        const hat = record.hat;
        const path = [
            HAT_SET.BearingHatVendor.names![vendor!]!,
            `${pyFormatG(hat.outerDiameter)} in`,
            HAT_SET.BearingHatStyle.names![style!]!
        ];
        let level = tree;
        for (const name of path) {
            if (!level.has(name)) level.set(name, new Map());
            level = level.get(name) as Tree;
        }
        const [near, far] = hat.holes.filter((hole) => hole.screw);
        level.set(
            HAT_SET.BearingHatCenters.names![centers!]!,
            new Value(HAT_SET.BearingHatCenters.names![centers!]!, {
                product: product(location, record.values, hat.name),
                outerDiameter: inch(hat.outerDiameter),
                holeNear: inch(near!.x),
                holeFar: inch(far!.x),
                thickness: inch(hat.shape.thickness),
                holeDiameter: inch(hat.shape.holeDiameter)
            })
        );
    }
    const levels: [string, string, string][] = [
        ["vendor", "Vendor", "WCP"],
        ["bore", "Bore", "1.125 in"],
        ["style", "Style", "Center"],
        ["centers", "Center to center", "2 in"]
    ];
    // A level with one option is left out: its option's choices go straight to the level above
    const entry = (option: string, child: Tree | Value, depth: number): Value => {
        if (child instanceof Value) return new Value(option, child.values);
        if (child.size === 1) return entry(option, [...child.values()][0]!, depth + 1);
        return new Value(option, {}, node(child, depth));
    };
    const node = (level: Tree, depth: number): Node => {
        const [name, displayName, preferred] = levels[depth]!;
        return new Node(
            name,
            [...level].map(([option, child]) => entry(option, child, depth + 1)),
            { displayName, ...(level.has(preferred) ? { default: preferred } : {}) }
        );
    };
    return node(tree, 0);
}

// Where FRCDesign's fasteners part set released its studios, for the screws and nuts Robot bearing retention declares
export const FASTENER_STUDIOS = JSON.parse(
    definitionFiles().readText(join(FEATURESCRIPTS, "fasteners", "fastenerTables.studios.json"))
) as { documentId: string; elements: Record<string, string> };
// The size of Robot bearing retention's holes
export const SCREW_SIZE = "NO_10_32";

function studio(element: string): Location {
    return { documentId: FASTENER_STUDIOS.documentId, elementId: FASTENER_STUDIOS.elements[element]! };
}

/**
 * A node per level (its key, display name and enum) of `keys`, in its enum's order, skipping a level with one option;
 * `leaf` makes the last level's node from the keys under it.
 */
function levelsNode(keys: Key[], depth: number, levels: [string, string, Enum][], leaf: (keys: Key[]) => Node): Node {
    if (depth === levels.length) return leaf(keys);
    const [column, displayName, enumeration] = levels[depth]!;
    const options = enumeration.values.filter((value) => keys.some((key) => key[depth] === value));
    if (options.length === 1) return levelsNode(keys, depth + 1, levels, leaf);
    return new Node(
        column,
        options.map(
            (option) =>
                new Value(
                    enumeration.names![option]!,
                    {},
                    levelsNode(
                        keys.filter((key) => key[depth] === option),
                        depth + 1,
                        levels,
                        leaf
                    )
                )
        ),
        { displayName }
    );
}

/**
 * The fasteners set's #10-32 screws, by vendor, head and finish, then Automatic (no length, for Auto Assembly to
 * choose) or a length each is made in. Each is its product (the Screw studio, in its record's configuration), and its
 * sizes, to draw it by.
 */
export function screwNode(): Node {
    const made = FASTENER_SET.SCREW_RECORDS.items().filter(
        ([key]) => key[1] === SCREW_SIZE && !key[5] && !FASTENER_SET.SPECIALTY_HEADS.has(key[2] as string)
    );
    const location = studio("screw");
    const records = new KeyMap<Key, fastenerSet.Record>(
        keyOf,
        made.map(([[vendor, , head, finish, length], record]): [Key, fastenerSet.Record] => [[vendor!, head!, finish!, length!], record])
    );
    const keys = records.keys();

    const configuration = (key: Key, length: boolean): Record<string, string> => {
        // Every input, the hidden ones too: Auto Assembly takes a missing one as its default, not as the one made
        const [vendor, head, finish, sizeLength] = key as string[];
        const record = records.get(key)!;
        return {
            vendor: vendor!,
            size: SCREW_SIZE,
            head: head!,
            finish: finish!,
            ...(length ? { length: sizeLength! } : {}),
            ...(length && "fullyThreaded" in record.values ? { fullyThreaded: record.values.fullyThreaded! } : {})
        };
    };

    const lengths = (under: Key[]): Node => {
        const sorted = sortedByKey(under, (key) => [FASTENER_SET.ScrewLength.values.indexOf(key[3] as string)]);
        const first = records.get(sorted[0]!)!;
        const head = FASTENER_SET.HEADS[SCREW_SIZE]![under[0]![1] as string]!;
        const sizes = {
            headDiameter: inch(head.diameter),
            headHeight: inch(head.height),
            ...(head.countersunk ? { countersunk: "true" } : {})
        };
        // #10-32s are made in inch lengths alone
        const inchLengths = FASTENER_SET.LENGTHS.filter((each) => each instanceof Fraction);
        const lengthOf = new Map(inchLengths.map((each) => [FASTENER_SET.lengthId(each), each.toNumber()]));
        const values = [
            new Value("Automatic", {
                product: product(location, configuration(sorted[0]!, false), first.name.replace(/ x \S+ in/g, "")),
                ...sizes
            }),
            ...sorted.map(
                (key) =>
                    new Value(FASTENER_SET.ScrewLength.names![key[3] as string]!, {
                        product: product(location, configuration(key, true), records.get(key)!.name),
                        ...sizes,
                        length: inch(lengthOf.get(key[3] as string)!)
                    })
            )
        ];
        return new Node("length", values, { displayName: "Length", default: "Automatic" });
    };

    const node = levelsNode(
        keys,
        0,
        [
            ["vendor", "Vendor", FASTENER_SET.FastenerVendor],
            ["head", "Head", FASTENER_SET.ScrewHead],
            ["finish", "Finish", FASTENER_SET.ScrewFinish]
        ],
        lengths
    );
    node.default = FASTENER_SET.FastenerVendor.names!.GENERIC!;
    for (const value of node.entries) {
        if (value.next !== null && value.next.name === "head") value.next.default = FASTENER_SET.ScrewHead.names!.BUTTON!;
    }
    return node;
}

/**
 * The fasteners set's #10-32 nuts, by vendor, type and finish. Each is its product (the Nut studio, in its record's
 * configuration), and its sizes, to draw it by.
 */
export function nutNode(): Node {
    const records = new KeyMap<Key, fastenerSet.Record>(
        keyOf,
        FASTENER_SET.NUT_RECORDS.items()
            .filter(([key]) => key[1] === SCREW_SIZE)
            .map(([[vendor, , type, finish], record]): [Key, fastenerSet.Record] => [[vendor!, type!, finish!], record])
    );
    const location = studio("nut");

    const leaf = (keys: Key[]): Record<string, string> => {
        const [vendor, type, finish] = keys[0] as string[];
        // Every input, as a screw's
        const configuration = { vendor: vendor!, size: SCREW_SIZE, type: type!, finish: finish! };
        const nut = FASTENER_SET.nutDimensions(vendor!, SCREW_SIZE, type!);
        return {
            product: product(location, configuration, records.get(keys[0]!)!.name),
            acrossFlats: inch(FASTENER_SET.measure(nut.acrossFlats)),
            height: inch(FASTENER_SET.measure(nut.height)),
            sides: type === "SQUARE" ? "4" : "6"
        };
    };

    const level = (keys: Key[], depth: number, levels: [string, string, Enum][]): Node => {
        const [column, displayName, enumeration] = levels[depth]!;
        const options = enumeration.values.filter((value) => keys.some((key) => key[depth] === value));
        if (options.length === 1 && depth + 1 < levels.length) return level(keys, depth + 1, levels);
        const values = options.map((option) => {
            const under = keys.filter((key) => key[depth] === option);
            const single = levels
                .slice(depth + 1)
                .every((_, offset) => new Set(under.map((key) => key[depth + 1 + offset])).size === 1);
            if (depth + 1 === levels.length || single) return new Value(enumeration.names![option]!, leaf(under));
            return new Value(enumeration.names![option]!, {}, level(under, depth + 1, levels));
        });
        return new Node(column, values, { displayName });
    };

    const node = level(records.keys(), 0, [
        ["vendor", "Vendor", FASTENER_SET.FastenerVendor],
        ["type", "Type", FASTENER_SET.NutType],
        ["finish", "Finish", FASTENER_SET.NutFinish]
    ]);
    node.default = FASTENER_SET.FastenerVendor.names!.MCMASTER!;
    for (const value of node.entries) {
        if (value.next?.name === "type") value.next.default = FASTENER_SET.NutType.names!.NYLOCK!;
    }
    return node;
}

export const CONTENTS = [
    // The sets' enums, which their parts' entries name
    new Import("bearings/bearingTables.gen.fs"),
    new Table("robotBearingTable", bearingNode()),
    new Import("bushings/bushingTables.gen.fs"),
    new Table("bushingTable", bushingNode()),
    new Table("hatTable", hatNode()),
    new Table("screwTable", screwNode()),
    new Table("nutTable", nutNode())
];
