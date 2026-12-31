/**
 * FRCDesign's library tube plugs, generated for FRCDesignApp: WCP's, REV's, The Thrifty Bot's, Swyft's, SDS's and Last
 * Anvil's plugs for the end of box tube, each modeled from what its vendor publishes (`PLUGS`), and WCP's sleeves
 * (`SLEEVES`), which fit its 1/8 in wall plugs to thinner tube, and REV's internal supports (`SUPPORTS`).
 *
 * The studio asks Vendor, Dimensions and Wall, each offering only what's made with the choices above it, and shown only
 * where that's more than one (`LookupTable`). A plug for a thinner wall than its vendor machines it for comes with a
 * printed sleeve, and is built as one block filling that tube.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { VENDORS, type VendorId, vendorEnum } from "../../fs/src/cli/vendors.ts";
import { dirname } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

const FILES = definitionFiles();
const productPage = productPages(FILES, dirname(dirname(modulePath(import.meta.url))));

export const INCH = 0.0254;

export const TubePlugVendor = vendorEnum("TubePlugVendor", ["WCP", "REV", "THRIFTYBOT", "SWYFT", "SDS", "LAI"]);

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

/** The plug's finish, by robotProperties.fs's color. */
export type Appearance = "BLACK" | "LIGHT_GRAY";

export class Plug {
    constructor(
        readonly partNumber: string | undefined,
        /** The block's section, width by height, in inches. */
        readonly section: [number, number],
        readonly endHoles: EndHole[],
        readonly sideHoles: SideHole[],
        readonly appearance: Appearance,
        /** Sold for a thicker wall, with a printed sleeve for this one: the aluminum plug's section, in inches. */
        readonly core?: [number, number],
        readonly lightened = false,
        /** REV's: half its bottom pocket, width by height, in inches, and whether its corners are notched to clear a Classic MAXTube's. */
        readonly machined?: { pocket: [number, number]; notched: boolean }
    ) {}

    get sleeve(): boolean {
        return this.core !== undefined;
    }
}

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
    return [["WCP", tube, wall], new Plug(partNumber, fits(tube, wall, 0.01), ends[tube]!, sides(tube), "LIGHT_GRAY")];
}

function rev(tube: string, wall: string, partNumber: string, section: [number, number], pocket: [number, number]): [Key, Plug] {
    const [, width] = TUBES[tube]!;
    const machined = { pocket, notched: wall.startsWith("MAXTUBE") };
    return [["REV", tube, wall], new Plug(partNumber, section, endRow(width), sides(tube), "BLACK", undefined, false, machined)];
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
    return [["THRIFTYBOT", tube, wall], new Plug(partNumbers[tube], fits(tube, wall), ends[tube]!, sides(tube), "BLACK", core)];
}

function swyft(tube: string, wall: string, partNumber: string, { sleeve = false, lightened = false } = {}): [Key, Plug] {
    const [, width] = TUBES[tube]!;
    const ends = tube === "TUBE_1X1" ? five(0.375) : endRow(width);
    const core = sleeve ? fits(tube, "WALL_1_8") : undefined;
    return [["SWYFT", tube, wall], new Plug(partNumber, fits(tube, wall), ends, sides(tube), "BLACK", core, lightened)];
}

function sds(tube: string): [Key, Plug] {
    const [, width] = TUBES[tube]!;
    // Tapped through the 1 in direction only, so long screws pass through
    return [["SDS", tube, "WALL_1_16"], new Plug(undefined, fits(tube, "WALL_1_16"), endRow(width), sides(tube, ["Y"]), "LIGHT_GRAY")];
}

function lai(tube: string, wall: string, partNumber: string, section: [number, number]): [Key, Plug] {
    const ends = tube === "TUBE_1X1" ? five(0.375) : endRow(2);
    return [["LAI", tube, wall], new Plug(partNumber, section, ends, sides(tube), "LIGHT_GRAY")];
}

/**
 * Every plug, by (vendor, dimensions, wall). Sources:
 * - WCP: https://docs.wcproducts.com/welcome/system-and-structure/tube-plugs, and its drawing, Web-WCP Tube Plugs
 * - REV: each part's drawing, https://www.revrobotics.com/content/docs/<part number>-DR.pdf, and its STEP file for its pocket and corners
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

    rev("TUBE_1X1", "MAXTUBE_CLASSIC", "REV-21-2712", [0.91, 0.91], [0.255, 0.255]),
    rev("TUBE_1X1", "WALL_1_16", "REV-21-3610", [0.87, 0.87], [0.255, 0.255]),
    rev("TUBE_1X1", "WALL_1_8", "REV-21-3611", [0.74, 0.74], [0.255, 0.255]),
    rev("TUBE_2X1", "MAXTUBE_CLASSIC_LIGHT", "REV-21-2711", [1.91, 0.91], [0.755, 0.255]),
    rev("TUBE_2X1", "MAXTUBE_CLASSIC", "REV-21-2710", [1.91, 0.74], [0.755, 0.17]),
    rev("TUBE_2X1", "WALL_1_16", "REV-21-3612", [1.87, 0.87], [0.732, 0.232]),
    rev("TUBE_2X1", "WALL_1_8", "REV-21-3613", [1.74, 0.74], [0.67, 0.17]),
    rev("TUBE_2X1", "WALL_3_16", "REV-21-3616", [1.62, 0.62], [0.62, 0.12]),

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

/** The plug's Vendor property. */
// SDS gives its plugs no part numbers
function plugPage([vendor]: Key, plug: Plug): string | undefined {
    return vendor === "SDS" ? "https://www.swervedrivespecialties.com/products/tube-plug" : productPage(vendor, plug.partNumber);
}

function company([vendor]: Key): string {
    return VENDORS[vendor as VendorId].company;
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

export const STUDIOS: Record<string, ConfiguredStudio> = {
    tubePlug: new ConfiguredStudio({
        name: "tubePlug",
        feature: "libraryTubePlug",
        inputs: COLUMNS.map((id, index) => {
            const [name, enumeration] = ENUMS[id]!;
            return TABLE.input(listInput({ id, name, enumeration, default: DEFAULTS[index]! }));
        }),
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

    get name(): string {
        return plugName(this.key, this.plug);
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, {
            name: this.name,
            vendor: company(this.key),
            partNumber: this.plug.partNumber || undefined,
            material: this.plug.sleeve ? SLEEVED_MATERIAL : "Aluminum - 6061",
            mass: publishedMass(this.plug),
            url: plugPage(this.key, this.plug)
        });
    }
}
export { Record_ as Record };

export const PLUG_RECORDS = new KeyMap<Key, Record_>(
    keyOf,
    PLUGS.items().map(([key, plug]): [Key, Record_] => [key, new Record_(TABLE.shown(key), key, plug)])
);
export const RECORDS: Record<string, KeyMap<Key, Record_ | SleeveRecord | SupportRecord>> = {
    tubePlug: PLUG_RECORDS
};

// Sleeves

interface Sleeve {
    partNumber: string;
    /** Half its outside, its cavity and its lip's opening, each width by height, in inches. */
    outside: [number, number];
    cavity: [number, number];
    opening: [number, number];
}

/** Half the outside of the 1/8 in wall plug each tube's sleeves take, less a little room. */
const CAVITIES: Record<string, [number, number]> = {
    TUBE_1X1: [0.3725, 0.3725],
    TUBE_2X1: [0.8725, 0.3725],
    TUBE_1_5X1_5: [0.62, 0.62],
    TUBE_2X2: [0.8725, 0.8725]
};

const sleeve = (tube: string, wall: string, partNumber: string, width: number, height: number, lip: number): [Key, Sleeve] => {
    const cavity = CAVITIES[tube]!;
    return [["WCP", tube, wall], { partNumber, outside: [width, height], cavity, opening: [pyRound(cavity[0] - lip, 4), pyRound(cavity[1] - lip, 4)] }];
};

/** WCP's sleeves, from their STEP files (https://wcproducts.info/files/frc/cad/<part number>.step). */
export const SLEEVES = new KeyMap<Key, Sleeve>(keyOf, [
    sleeve("TUBE_1X1", "MAXTUBE_CLASSIC", "WCP-0384", 0.4525, 0.4525, 0.0625),
    sleeve("TUBE_1X1", "WALL_1_16", "WCP-0383", 0.43, 0.43, 0.0625),
    sleeve("TUBE_1X1", "WALL_3_32", "WCP-0382", 0.3925, 0.3925, 0.0625),
    sleeve("TUBE_2X1", "VERSATUBE_0_05", "WCP-0380", 0.9425, 0.4425, 0.06),
    sleeve("TUBE_2X1", "WALL_1_16", "WCP-0379", 0.93, 0.43, 0.0675),
    sleeve("TUBE_2X1", "WALL_3_32", "WCP-0378", 0.895, 0.395, 0.06),
    sleeve("TUBE_1_5X1_5", "WALL_1_16", "WCP-0381", 0.6825, 0.6825, 0.0625),
    sleeve("TUBE_2X2", "WALL_1_16", "WCP-0377", 0.93, 0.93, 0.0675)
]);

const SLEEVE_TABLE = new LookupTable(COLUMNS, SLEEVES.keys());
const sleeveName = ([, tube, wall]: Key): string => `Tube Plug Sleeve (${TUBES[tube]![0]}, ${wallName(wall)})`;

class SleeveRecord {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly sleeve: Sleeve
    ) {}

    get name(): string {
        return sleeveName(this.key);
    }

    manifest(): Record<string, unknown> {
        const { partNumber } = this.sleeve;
        return partManifest(this.values, { name: this.name, vendor: company(this.key), partNumber, material: "ABS", url: productPage(this.key[0], partNumber) });
    }
}

STUDIOS.sleeve = new ConfiguredStudio({
    name: "sleeve",
    feature: "libraryTubePlugSleeve",
    inputs: COLUMNS.map((id, index) => {
        const [name, enumeration] = ENUMS[id]!;
        return SLEEVE_TABLE.input(listInput({ id, name, enumeration, default: DEFAULTS[index]! }));
    }),
    tab: "Tube Plug Sleeve",
    mateConnector: "mateConnector",
    bottomMateConnector: "bottomMateConnector"
});
export const SLEEVE_RECORDS = new KeyMap<Key, SleeveRecord>(
    keyOf,
    SLEEVES.items().map(([key, each]): [Key, SleeveRecord] => [key, new SleeveRecord(SLEEVE_TABLE.shown(key), key, each)])
);
RECORDS.sleeve = SLEEVE_RECORDS;

// Internal supports

interface Support {
    partNumber: string;
    /** Half its outside along each way across the tube, in inches. */
    outside: [number, number];
    /** Its end tabs' half widths, where it's rounded down to them, and the radius it's rounded to about its end holes */
    rounded?: { tabs: [number, number]; radius: number };
    /** A 1 x 1 in one's pockets: the middle one's half length, and where the outer ones start */
    pockets?: [number, number];
    appearance: Appearance | "MEDIUM_GRAY";
    /** As REV lists it */
    grams: number;
}

const MEDIUM_POCKETS: [number, number] = [0.29, 0.209];

/** REV's, from their STEP files, and their weights from https://www.revrobotics.com/maxtube-internal-supports/. */
export const SUPPORTS = new KeyMap<Key, Support>(keyOf, [
    [["REV", "TUBE_1X1", "MAXTUBE_CLASSIC"], { partNumber: "REV-21-2717", outside: [0.455, 0.455], rounded: { tabs: [0.1855, 0.1855], radius: 0.431 }, pockets: MEDIUM_POCKETS, appearance: "BLACK", grams: 5 }],
    // Its drawing and STEP file call it REV-21-3617
    [["REV", "TUBE_1X1", "WALL_1_16"], { partNumber: "REV-21-3717", outside: [0.4325, 0.4325], pockets: MEDIUM_POCKETS, appearance: "BLACK", grams: 5 }],
    [["REV", "TUBE_1X1", "WALL_1_8"], { partNumber: "REV-21-3618", outside: [0.37, 0.37], pockets: [0.246, 0.205], appearance: "MEDIUM_GRAY", grams: 4 }],
    [["REV", "TUBE_2X1", "MAXTUBE_CLASSIC_LIGHT"], { partNumber: "REV-21-2716", outside: [0.955, 0.455], rounded: { tabs: [0.1875, 0.186], radius: 0.4325 }, appearance: "BLACK", grams: 9 }],
    [["REV", "TUBE_2X1", "MAXTUBE_CLASSIC"], { partNumber: "REV-21-2715", outside: [0.955, 0.37], rounded: { tabs: [0.1875, 0.224], radius: 0.4325 }, appearance: "BLACK", grams: 9 }],
    [["REV", "TUBE_2X1", "WALL_1_16"], { partNumber: "REV-21-3619", outside: [0.9325, 0.4325], appearance: "BLACK", grams: 11 }],
    [["REV", "TUBE_2X1", "WALL_1_8"], { partNumber: "REV-21-3620", outside: [0.87, 0.37], appearance: "MEDIUM_GRAY", grams: 8 }],
    [["REV", "TUBE_2X1", "WALL_3_16"], { partNumber: "REV-21-3623", outside: [0.8075, 0.3075], appearance: "LIGHT_GRAY", grams: 7 }]
] as [Key, Support][]);

const SUPPORT_TABLE = new LookupTable(COLUMNS, SUPPORTS.keys());
const supportName = ([, tube, wall]: Key): string => `Tube Internal Support (${TUBES[tube]![0]}, ${wallName(wall)})`;
export const SUPPORT_MATERIAL = "Glass-Filled Nylon";

class SupportRecord {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly support: Support
    ) {}

    get name(): string {
        return supportName(this.key);
    }

    manifest(): Record<string, unknown> {
        const { partNumber, grams } = this.support;
        return partManifest(this.values, {
            name: this.name,
            vendor: company(this.key),
            partNumber,
            material: SUPPORT_MATERIAL,
            mass: grams / 1000,
            url: productPage(this.key[0], partNumber)
        });
    }
}

STUDIOS.support = new ConfiguredStudio({
    name: "support",
    feature: "libraryTubeSupport",
    inputs: COLUMNS.map((id, index) => {
        const [name, enumeration] = ENUMS[id]!;
        return SUPPORT_TABLE.input(listInput({ id, name, enumeration, default: id === "vendor" ? "REV" : DEFAULTS[index]! }));
    }),
    tab: "Tube Internal Support",
    mateConnector: "mateConnector"
});
export const SUPPORT_RECORDS = new KeyMap<Key, SupportRecord>(
    keyOf,
    SUPPORTS.items().map(([key, each]): [Key, SupportRecord] => [key, new SupportRecord(SUPPORT_TABLE.shown(key), key, each)])
);
RECORDS.support = SUPPORT_RECORDS;

// Where each studio was last released: `fs release tubePlugs` records it beside this file
export const LOCATIONS = readLocations(FILES, modulePath(import.meta.url));

// FeatureScript

function list(values: string[]): string {
    return "[" + values.join(", ") + "]";
}

function plugFields(key: Key, plug: Plug): string {
    return fsFields({
        width: inch(plug.section[0]),
        height: inch(plug.section[1]),
        endHoles: list(plug.endHoles.map(([x, y, tapped]) => list([inch(x), inch(y), String(tapped)]))),
        sideHoles: list(plug.sideHoles.map(([axis, offset]) => list([string(axis), inch(offset)]))),
        name: string(plugName(key, plug)),
        vendor: string(company(key)),
        ...(plug.partNumber ? { partNumber: string(plug.partNumber) } : {}),
        ...(plugPage(key, plug) ? { url: string(plugPage(key, plug)!) } : {}),
        ...(plug.machined ? { pocket: list(plug.machined.pocket.map(number)), notched: String(plug.machined.notched) } : {}),
        ...(plug.core ? { core: list(plug.core.map(inch)) } : {}),
        ...(publishedMass(plug) === undefined ? {} : { mass: `${number(publishedMass(plug)!)} * kilogram` }),
        appearance: string(plug.appearance)
    });
}

/** A sleeve's lengths are plain inches, as blockShapes.fs takes them. */
function sleeveFields(key: Key, { partNumber, outside, cavity, opening }: Sleeve): string {
    const [, width, height] = TUBES[key[1]]!;
    return fsFields({
        outside: list(outside.map(number)),
        cavity: list(cavity.map(number)),
        opening: list(opening.map(number)),
        // Where its holes are along its width and its height
        across: list(row(width).map(number)),
        up: list(row(height).map(number)),
        name: string(sleeveName(key)),
        vendor: string(company(key)),
        partNumber: string(partNumber),
        url: string(productPage(key[0], partNumber)!)
    });
}

/** A support's outline at +x, from the bottom up, each [x, y] or [x, y, mx, my] of an arc, then its other end's. */
function supportLoop({ outside: [x, y], rounded }: Support): number[][] {
    if (rounded === undefined) return [];
    const { tabs, radius } = rounded;
    // About its end holes, which are 1/2 in in from a 2 in wide one's ends
    const center = x > 0.5 ? 0.5 : 0;
    const from: [number, number] = [x > 0.5 ? center + Math.sqrt(radius ** 2 - tabs[0] ** 2) : Math.sqrt(radius ** 2 - tabs[1] ** 2), tabs[0]];
    const angles = [Math.atan2(from[1], from[0] - center), Math.atan2(Math.min(y, Math.sqrt(radius ** 2 - tabs[1] ** 2)), tabs[1])];
    const on = (angle: number): [number, number] => [center + radius * Math.cos(angle), radius * Math.sin(angle)];
    const [start, middle, end] = [on(angles[0]!), on((angles[0]! + angles[1]!) / 2), on(angles[1]!)];
    const quarter = [[x, tabs[0]], start, [...end, ...middle], ...(end[1] < y - 1e-3 ? [[end[0], y]] : [])];
    const turn = (points: number[][], across: number, up: number): number[][] => points.map((point) => point.map((value, i) => value * (i % 2 === 0 ? across : up)));
    // Backward, each arc's middle goes with the point before it
    const back = (points: number[][]): number[][] =>
        [...points].reverse().map((point, i, all) => [...point.slice(0, 2), ...(i > 0 && all[i - 1]!.length === 4 ? all[i - 1]!.slice(2) : [])]);
    return [quarter, back(turn(quarter, -1, 1)), turn(quarter, -1, -1), back(turn(quarter, 1, -1))].flat().map((point) => point.map((value) => pyRound(value, 4) + 0));
}

function supportFields(key: Key, support: Support): string {
    const { partNumber, outside, pockets, appearance, grams } = support;
    const [, width] = TUBES[key[1]]!;
    return fsFields({
        outside: list(outside.map(number)),
        outline: list(supportLoop(support).map((point) => list(point.map(number)))),
        across: list(row(width).map(number)),
        ...(pockets === undefined ? {} : { pockets: list(pockets.map(number)) }),
        name: string(supportName(key)),
        vendor: string(company(key)),
        partNumber: string(partNumber),
        mass: `${number(grams / 1000)} * kilogram`,
        appearance: string(appearance),
        url: string(productPage(key[0], partNumber)!)
    });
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
    ),
    new Code(
        "/** The sleeves each vendor sells, by vendor, dimensions and wall, in inches. */\n" +
            "export const TUBE_PLUG_SLEEVES = " +
            nested(
                SLEEVES.items().map(([key, each]): [Key, string] => [key, sleeveFields(key, each)]),
                [TubePlugVendor, TubePlugDimensions, TubePlugWall]
            ) +
            ";"
    ),
    new Code(
        "/** The internal supports each vendor sells, by vendor, dimensions and wall, in inches. */\n" +
            "export const TUBE_SUPPORTS = " +
            nested(
                SUPPORTS.items().map(([key, each]): [Key, string] => [key, supportFields(key, each)]),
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
        studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
        vendors: vendorsManifest(TubePlugVendor),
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
