/**
 * FRCDesign's library tube plugs, generated for FRCDesignApp: WCP's, REV's, The Thrifty Bot's, Swyft's, SDS's and Last
 * Anvil's plugs for the end of box tube, each modeled from what its vendor publishes (`PLUGS`).
 *
 * The studio asks Vendor, Dimensions and Wall, each offering only what's made with the choices above it, and shown only
 * where that's more than one (`LookupTable`). A plug for a thinner wall than its vendor machines it for comes with a
 * printed sleeve, and is built as one block filling that tube.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const INCH = 0.0254;

export const TubePlugVendor = new Enum("TubePlugVendor", ["WCP", "REV", "TTB", "SWYFT", "SDS", "LAI"], {
    WCP: "WCP",
    REV: "REV",
    TTB: "ThriftyBot",
    SWYFT: "Swyft",
    SDS: "SDS",
    LAI: "LAI"
});

// Each tube's outside, width by height, in inches
export const TUBES: Record<string, [string, number, number]> = {
    TUBE_1X1: ["1 x 1 in", 1, 1],
    TUBE_2X1: ["2 x 1 in", 2, 1],
    TUBE_1_5X1_5: ["1.5 x 1.5 in", 1.5, 1.5],
    TUBE_2X2: ["2 x 2 in", 2, 2]
};
export const TubePlugDimensions = new Enum(
    "TubePlugDimensions",
    Object.keys(TUBES),
    Object.fromEntries(Object.entries(TUBES).map(([id, [name]]) => [id, name]))
);

// Each wall's name and thickness, in inches, thinnest first. REV's Classic MAXTube is 0.04 in, but for the normal
// 2 x 1's broad sides, which are 1/8 in.
export const WALLS: Record<string, [string, number]> = {
    WALL_0_035: ["0.035 in", 0.035],
    MAXTUBE_CLASSIC_LIGHT: ["MAXTube Classic Light", 0.04],
    MAXTUBE_CLASSIC: ["MAXTube Classic", 0.04],
    VERSATUBE_0_05: ["VersaTube 0.05 in", 0.05],
    WALL_1_16: ["1/16 in", 0.0625],
    VERSATUBE_0_08: ["VersaTube 0.08 in", 0.08],
    WALL_3_32: ["3/32 in", 0.09375],
    VERSATUBE_0_1: ["VersaTube 0.1 in", 0.1],
    WALL_1_8: ["1/8 in", 0.125],
    WALL_3_16: ["3/16 in", 0.1875]
};
export const TubePlugWall = new Enum(
    "TubePlugWall",
    Object.keys(WALLS),
    Object.fromEntries(Object.entries(WALLS).map(([id, [name]]) => [id, name]))
);

/** The tube's inside, width by height, in inches. */
export function inside(tube: string, wall: string): [number, number] {
    const [, width, height] = TUBES[tube]!;
    const thickness = WALLS[wall]![1];
    const broad = wall === "MAXTUBE_CLASSIC" && tube === "TUBE_2X1" ? 0.125 : thickness;
    return [width - 2 * thickness, height - 2 * broad];
}

/** An end face hole: its center, in inches, and whether it's tapped #10-32 or a #10 clearance hole. */
export type EndHole = [number, number, boolean];
/** A hole across the block, through the walls square to `axis`, `offset` inches from the center along them. */
export type SideHole = ["X" | "Y", number];

/** A tapped hole at the center and four on a square `spacing` across. */
function five(spacing: number): EndHole[] {
    const s = spacing / 2;
    return [[0, 0, true], [-s, -s, true], [s, -s, true], [-s, s, true], [s, s, true]];
}

/** Tapped holes 0.5 in apart, centered, along a face `length` inches long: one on a 1 in face, three on a 2 in one. */
function row(length: number): number[] {
    const count = Math.round(length / 0.5) - 1;
    return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 0.5);
}

/** Holes 0.5 in apart, centered, along the X axis. */
function endRow(width: number): EndHole[] {
    return row(width).map((x): EndHole => [x, 0, true]);
}

/** Holes across every face, 0.5 in apart, square to `axes`. */
function sides(tube: string, axes: readonly ("X" | "Y")[] = ["X", "Y"]): SideHole[] {
    const [, width, height] = TUBES[tube]!;
    return axes.flatMap((axis) => row(axis === "X" ? height : width).map((offset): SideHole => [axis, offset]));
}

/** sRGB, 0 to 255 */
export type Rgb = readonly [number, number, number];
export const BLACK_ANODIZE: Rgb = [55, 55, 55];
export const CLEAR_ALUMINUM: Rgb = [230, 230, 230];

export class Plug {
    constructor(
        readonly partNumber: string | undefined,
        /** The block's section, width by height, in inches. */
        readonly section: [number, number],
        readonly endHoles: EndHole[],
        readonly sideHoles: SideHole[],
        readonly color: Rgb,
        /** Sold for a thicker wall, with a printed sleeve for this one: the aluminum plug's section, in inches. */
        readonly core?: [number, number],
        readonly lightened = false
    ) {}

    get sleeve(): boolean {
        return this.core !== undefined;
    }
}

// Every plug is 0.75 in long, its side holes 0.5 in into the tube, as each vendor's drawings or pages have them
export const LENGTH = 0.75;
export const SIDE_HOLE_DEPTH = 0.5;
// The block's corners, rounded to sit past the tube's inside corners
export const CORNER_RADIUS = 0.06;
// What a plug's section leaves of the tube's inside, where its vendor doesn't publish it: Last Anvil's and The Thrifty
// Bot's, 0.0075 in a side
const CLEARANCE = 0.015;

function fits(tube: string, wall: string, clearance = CLEARANCE): [number, number] {
    const [width, height] = inside(tube, wall);
    return [pyRound(width - clearance, 4), pyRound(height - clearance, 4)];
}

/** (vendor, dimensions, wall) */
export type Key = readonly [string, string, string];
const keyOf = (key: Key): string => key.join("\u0000");

function wcp(tube: string, wall: string, partNumber: string): [Key, Plug] {
    const ends: Record<string, EndHole[]> = {
        TUBE_1X1: five(0.375),
        TUBE_1_5X1_5: five(0.5),
        // Three along the center, and four on the 0.25 in rows each side, as WCP's diagram draws them
        TUBE_2X1: [...endRow(2), [-0.25, -0.25, true], [0.25, -0.25, true], [-0.25, 0.25, true], [0.25, 0.25, true]],
        TUBE_2X2: five(1)
    };
    // WCP calls its fit slip to light press
    return [["WCP", tube, wall], new Plug(partNumber, fits(tube, wall, 0.005), ends[tube]!, sides(tube), CLEAR_ALUMINUM)];
}

function rev(tube: string, wall: string, partNumber: string, section: [number, number]): [Key, Plug] {
    const [, width] = TUBES[tube]!;
    return [["REV", tube, wall], new Plug(partNumber, section, endRow(width), sides(tube), BLACK_ANODIZE)];
}

function thriftyBot(tube: string, wall: string): [Key, Plug] {
    const partNumbers: Record<string, string> = { TUBE_1X1: "TTB-0259", TUBE_2X1: "TTB-0260", TUBE_2X2: "TTB-0261" };
    const ends: Record<string, EndHole[]> = {
        // Tapped at the center and on one diagonal, clearance on the other
        TUBE_1X1: [[0, 0, true], [-0.188, -0.188, true], [0.188, 0.188, true], [-0.188, 0.188, false], [0.188, -0.188, false]],
        TUBE_2X1: endRow(2),
        TUBE_2X2: [-0.5, 0, 0.5].flatMap((y) => endRow(2).map(([x]): EndHole => [x, y, true]))
    };
    const core = wall === "WALL_1_8" ? undefined : fits(tube, "WALL_1_8");
    return [["TTB", tube, wall], new Plug(partNumbers[tube], fits(tube, wall), ends[tube]!, sides(tube), BLACK_ANODIZE, core)];
}

function swyft(tube: string, wall: string, partNumber: string, { sleeve = false, lightened = false } = {}): [Key, Plug] {
    const [, width] = TUBES[tube]!;
    const ends = tube === "TUBE_1X1" ? five(0.375) : endRow(width);
    const core = sleeve ? fits(tube, "WALL_1_8") : undefined;
    return [["SWYFT", tube, wall], new Plug(partNumber, fits(tube, wall), ends, sides(tube), BLACK_ANODIZE, core, lightened)];
}

function sds(tube: string): [Key, Plug] {
    const [, width] = TUBES[tube]!;
    // Tapped through the 1 in direction only, so long screws pass through
    return [["SDS", tube, "WALL_1_16"], new Plug(undefined, fits(tube, "WALL_1_16"), endRow(width), sides(tube, ["Y"]), CLEAR_ALUMINUM)];
}

function lai(tube: string, wall: string, partNumber: string, section: [number, number]): [Key, Plug] {
    const ends = tube === "TUBE_1X1" ? five(0.375) : endRow(2);
    return [["LAI", tube, wall], new Plug(partNumber, section, ends, sides(tube), CLEAR_ALUMINUM)];
}

/**
 * Every plug, by (vendor, dimensions, wall). Sources:
 * - WCP: https://docs.wcproducts.com/welcome/system-and-structure/tube-plugs (no section published)
 * - REV: each part's drawing, https://www.revrobotics.com/content/docs/<part number>-DR.pdf
 * - The Thrifty Bot: https://cdn.shopify.com/s/files/1/0795/8446/1099/files/TTB-0259-61.pdf
 * - Swyft: https://swyftrobotics.com/structure/swyft-tube-endcaps (no drawings; holes from its photos)
 * - SDS: https://www.swervedrivespecialties.com/products/tube-plug (no drawings; laid out as Last Anvil's)
 * - Last Anvil: each part's drawing, linked from https://lastanvil.com/products/1-x-1-x-0-0625-end-cap
 */
export const PLUGS = new KeyMap<Key, Plug>(keyOf, [
    wcp("TUBE_1X1", "WALL_1_16", "WCP-2066"),
    wcp("TUBE_1X1", "WALL_3_32", "WCP-2065"),
    wcp("TUBE_1X1", "WALL_1_8", "WCP-2064"),
    wcp("TUBE_2X1", "WALL_1_16", "WCP-2069"),
    wcp("TUBE_2X1", "WALL_3_32", "WCP-2068"),
    wcp("TUBE_2X1", "WALL_1_8", "WCP-2067"),
    wcp("TUBE_1_5X1_5", "WALL_1_16", "WCP-2071"),
    wcp("TUBE_1_5X1_5", "WALL_1_8", "WCP-2070"),
    wcp("TUBE_2X2", "WALL_1_16", "WCP-2109"),
    wcp("TUBE_2X2", "WALL_3_32", "WCP-2108"),
    wcp("TUBE_2X2", "WALL_1_8", "WCP-2107"),

    rev("TUBE_1X1", "MAXTUBE_CLASSIC", "REV-21-2712", [0.91, 0.91]),
    rev("TUBE_1X1", "WALL_1_16", "REV-21-3610", [0.87, 0.87]),
    rev("TUBE_1X1", "WALL_1_8", "REV-21-3611", [0.74, 0.74]),
    rev("TUBE_2X1", "MAXTUBE_CLASSIC_LIGHT", "REV-21-2711", [1.91, 0.91]),
    rev("TUBE_2X1", "MAXTUBE_CLASSIC", "REV-21-2710", [1.91, 0.74]),
    rev("TUBE_2X1", "WALL_1_16", "REV-21-3612", [1.87, 0.87]),
    rev("TUBE_2X1", "WALL_1_8", "REV-21-3613", [1.74, 0.74]),
    rev("TUBE_2X1", "WALL_3_16", "REV-21-3616", [1.62, 0.62]),

    thriftyBot("TUBE_1X1", "MAXTUBE_CLASSIC"),
    thriftyBot("TUBE_1X1", "WALL_1_16"),
    thriftyBot("TUBE_1X1", "WALL_1_8"),
    thriftyBot("TUBE_2X1", "MAXTUBE_CLASSIC_LIGHT"),
    thriftyBot("TUBE_2X1", "MAXTUBE_CLASSIC"),
    thriftyBot("TUBE_2X1", "VERSATUBE_0_05"),
    thriftyBot("TUBE_2X1", "WALL_1_16"),
    thriftyBot("TUBE_2X1", "VERSATUBE_0_08"),
    thriftyBot("TUBE_2X1", "VERSATUBE_0_1"),
    thriftyBot("TUBE_2X1", "WALL_1_8"),
    thriftyBot("TUBE_2X2", "WALL_1_16"),
    thriftyBot("TUBE_2X2", "WALL_1_8"),

    swyft("TUBE_1X1", "MAXTUBE_CLASSIC", "SR-TUBEBLOCK-01", { sleeve: true }),
    swyft("TUBE_1X1", "WALL_1_16", "SR-TUBEBLOCK-01", { sleeve: true }),
    swyft("TUBE_1X1", "WALL_1_8", "SR-TUBEBLOCK-01"),
    swyft("TUBE_2X1", "WALL_0_035", "SR-TUBEBLOCK-13", { lightened: true }),
    swyft("TUBE_2X1", "WALL_1_16", "SR-TUBEBLOCK-12", { lightened: true }),
    swyft("TUBE_2X1", "WALL_1_8", "SR-TUBEBLOCK-11"),

    sds("TUBE_1X1"),
    sds("TUBE_2X1"),

    lai("TUBE_1X1", "WALL_1_16", "240102", [0.86, 0.86]),
    lai("TUBE_1X1", "WALL_1_8", "240103", [0.735, 0.735]),
    lai("TUBE_2X1", "WALL_1_16", "240104", [1.86, 0.86]),
    lai("TUBE_2X1", "WALL_1_8", "240105", [1.735, 0.735])
]);

/**
 * Each plug's weight as its vendor publishes it, in kilograms, by part number: REV's MAXTube Endcaps page
 * (https://www.revrobotics.com/MAXTube-Endcaps/). No other vendor publishes one.
 */
const PUBLISHED_GRAMS: Record<string, number> = {
    "REV-21-2712": 15,
    "REV-21-3610": 19,
    "REV-21-3611": 12,
    "REV-21-2711": 31,
    "REV-21-2710": 29,
    "REV-21-3612": 36,
    "REV-21-3613": 30,
    "REV-21-3616": 24
};

export function publishedMass(plug: Plug): number | undefined {
    const grams = plug.partNumber === undefined ? undefined : PUBLISHED_GRAMS[plug.partNumber];
    return grams === undefined ? undefined : grams / 1000;
}

/** The wall as a plug's name says it: `1/16 in Wall`, or a named tube's own name. */
function wallName(wall: string): string {
    const name = WALLS[wall]![0];
    return wall.startsWith("WALL_") ? `${name} Wall` : name;
}

export function plugName([, tube, wall]: Key, plug: Plug): string {
    const kind = plug.sleeve ? "Tube Plug with Sleeve" : plug.lightened ? "Lightened Tube Plug" : "Tube Plug";
    return `${kind} (${TUBES[tube]![0]}, ${wallName(wall)})`;
}

// A sleeved plug's material, as tubePlugs.fs names it
export const SLEEVED_MATERIAL = "Aluminum - 6061 and PLA";

export const COLUMNS = ["vendor", "dimensions", "wall"];
const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", TubePlugVendor],
    dimensions: ["Dimensions", TubePlugDimensions],
    wall: ["Wall", TubePlugWall]
};
// WCP's 2 x 1 in plug for 1/16 in wall, the most used tube
export const DEFAULTS = ["WCP", "TUBE_2X1", "WALL_1_16"];

export const TABLE = new LookupTable(COLUMNS, PLUGS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    tubePlug: new ConfiguredStudio({
        name: "tubePlug",
        feature: "libraryTubePlug",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Tube Plug",
        mateConnector: "mateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly plug: Plug
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: plugName(this.key, this.plug),
            vendor: TubePlugVendor.names![this.key[0]],
            ...(this.plug.partNumber ? { partNumber: this.plug.partNumber } : {}),
            material: this.plug.sleeve ? SLEEVED_MATERIAL : "Aluminum - 6061",
            ...(publishedMass(this.plug) === undefined ? {} : { mass: publishedMass(this.plug) })
        };
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    tubePlug: new KeyMap(
        keyOf,
        PLUGS.items().map(([key, plug]): [Key, Record_] => [key, new Record_(TABLE.shown(key), key, plug)])
    )
};

// Where the studio was last released: `fs release tubePlugs` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function fields(values: Record<string, string>): string {
    return "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

function list(values: string[]): string {
    return "[" + values.join(", ") + "]";
}

function plugFields(key: Key, plug: Plug): string {
    return fields({
        width: inch(plug.section[0]),
        height: inch(plug.section[1]),
        length: inch(LENGTH),
        cornerRadius: inch(CORNER_RADIUS),
        endHoles: list(plug.endHoles.map(([x, y, tapped]) => list([inch(x), inch(y), String(tapped)]))),
        sideHoles: list(plug.sideHoles.map(([axis, offset]) => list([string(axis), inch(offset)]))),
        sideHoleDepth: inch(SIDE_HOLE_DEPTH),
        name: string(plugName(key, plug)),
        vendor: string(TubePlugVendor.names![key[0]]!),
        ...(plug.partNumber ? { partNumber: string(plug.partNumber) } : {}),
        ...(plug.core ? { core: list(plug.core.map(inch)) } : {}),
        ...(publishedMass(plug) === undefined ? {} : { mass: `${number(publishedMass(plug)!)} * kilogram` }),
        color: list(plug.color.map((c) => number(Math.round((c / 255) * 1e4) / 1e4)))
    });
}

function nested(table: [Key, string][], enums: Enum[], indent = 0): string {
    const groups = new Map<string, [Key, string][]>();
    for (const [key, value] of table) {
        if (!groups.has(key[0]!)) groups.set(key[0]!, []);
        groups.get(key[0]!)!.push([key.slice(1) as unknown as Key, value]);
    }
    const pad = " ".repeat(indent);
    const entries = [...groups].map(
        ([first, rest]) =>
            `${pad}    ${enums[0]!.get(first)} : ` +
            (enums.length === 1 ? rest[0]![1] : nested(rest, enums.slice(1), indent + 4))
    );
    return "{\n" + entries.join(",\n") + `\n${pad}}`;
}

export const CONTENTS = [
    TubePlugVendor,
    TubePlugDimensions,
    TubePlugWall,
    new Code(
        "/** What each vendor makes, by vendor, dimensions, and wall: each plug's block, its holes, and its properties. */\n" +
            "export const TUBE_PLUGS = " +
            nested(
                PLUGS.items().map(([key, plug]): [Key, string] => [key, plugFields(key, plug)]),
                [TubePlugVendor, TubePlugDimensions, TubePlugWall]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/tubePlugs/tubePlugTables.ts",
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
        vendors: TubePlugVendor.values.map((id) => ({ id, name: TubePlugVendor.names![id] })),
        tubePlugs: PLUGS.items().map(([[vendor, dimensions, wall], plug]) => ({
            vendor,
            dimensions,
            wall,
            width: pyRound(plug.section[0] * INCH, 9),
            height: pyRound(plug.section[1] * INCH, 9),
            ...(plug.partNumber ? { partNumber: plug.partNumber } : {})
        }))
    };
}

export const EXPORTS = { "tubePlugs.gen.json": jsonDumps(manifest(), 2) + "\n" };
