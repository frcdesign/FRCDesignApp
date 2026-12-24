/**
 * FRCDesign's library bushings, generated for FRCDesignApp: flanged, sleeve, and thrust bushings. WCP's and ThriftyBot's
 * bronze and nylon ones, and REV's, come from FRCDesign's hand-made Flanged Bushing (its records in
 * `vendor/frcdesign-bushings.json`, which `npx tsx featurescripts/bushings/bushingTables.ts fetch` refreshes), each
 * flange from its vendor's STEP file, drawing, or store (`FLANGES`); WCP's printed ones and AndyMark's from their
 * drawings and stores; and McMaster-Carr's from its tables (`vendor/mcmaster-bushings.json`). VEX sells none.
 *
 * Generic offers every bushing a vendor does. The studio asks Vendor, then Type, Bore, Size, Material, and Dimensions
 * (outer diameter by width), each shown only where more than one is made with the choices before it (`LookupTable`), as
 * the bearings' are. FRCDesign stores configurations of these option ids in documents: never rename or remove one.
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

export const BushingVendor = new Enum("BushingVendor", ["GENERIC", "WCP", "THRIFTYBOT", "ANDYMARK", "REV", "MCMASTER"], {
    GENERIC: "Generic",
    WCP: "WCP",
    THRIFTYBOT: "ThriftyBot",
    ANDYMARK: "AndyMark",
    REV: "REV",
    MCMASTER: "McMaster-Carr"
});
// The vendors FRCDesign's records are read for, by its names: VEX's are left out
export const VENDORS: Record<string, string> = {
    Generic: "GENERIC",
    "West Coast Products": "WCP",
    "The Thrifty Bot": "THRIFTYBOT",
    "REV Robotics": "REV"
};
const VENDOR_NAMES: Record<string, string> = {
    WCP: "West Coast Products",
    THRIFTYBOT: "The Thrifty Bot",
    ANDYMARK: "AndyMark",
    REV: "REV Robotics",
    MCMASTER: "McMaster-Carr"
};

export const BushingType = new Enum("BushingType", ["FLANGED", "SLEEVE", "THRUST", "DRILL", "CONCENTRIC", "ECCENTRIC"], {
    FLANGED: "Flanged",
    SLEEVE: "Sleeve",
    THRUST: "Thrust",
    DRILL: "Drill",
    CONCENTRIC: "Concentric (for V-groove bearings)",
    ECCENTRIC: "Eccentric (for V-groove bearings)"
});

interface Material {
    name: string;
    /** robotProperties.fs's constants, and the material's name in Onshape */
    material: string;
    appearance: string;
    onshapeName: string;
}

const MATERIALS: Record<string, Material> = {
    BRONZE: { name: "Bronze", material: "BRONZE", appearance: "BRASS_YELLOW", onshapeName: "Bronze - SAE 841" },
    NYLON: { name: "Nylon", material: "NYLON", appearance: "BLACK", onshapeName: "Nylon 6/6" },
    PLASTIC: { name: "Plastic", material: "SLS_PLASTIC", appearance: "BLACK", onshapeName: "Plastic - SLS" },
    ACETAL: { name: "Acetal", material: "ACETAL", appearance: "BLACK", onshapeName: "Acetal" },
    IRON_COPPER: { name: "Iron-copper", material: "IRON_COPPER", appearance: "UNCOATED_STEEL_GRAY", onshapeName: "Iron-Copper - SAE 863" },
    STEEL: { name: "Steel", material: "STEEL", appearance: "STEEL_GRAY", onshapeName: "Steel" },
    ALUMINUM: { name: "Aluminum", material: "ALUMINUM", appearance: "MEDIUM_GRAY", onshapeName: "Aluminum - 6061" }
};
export const BushingMaterial = new Enum(
    "BushingMaterial",
    Object.keys(MATERIALS),
    Object.fromEntries(Object.entries(MATERIALS).map(([id, { name }]) => [id, name]))
);

export const BushingBore = new Enum("BushingBore", ["ROUNDED_HEX", "ROUND"], { ROUNDED_HEX: "Rounded hex", ROUND: "Round" });

type Unit = "in" | "mm";

export class Size {
    constructor(
        readonly name: string,
        /** Across a hex's flats, or a round bore's diameter, in its unit */
        readonly value: number,
        readonly unit: Unit = "in",
        /** What a part's name calls it, where that isn't `name` */
        readonly partName = name
    ) {}
}

// Nominal sizes, 1/2 in and 3/8 in first, then the rest from smallest, metric last
export const SIZES: Record<string, Size> = {
    IN_1_2: new Size("1/2 in", 0.5),
    IN_3_8: new Size("3/8 in", 0.375),
    IN_0_159: new Size("0.159 in", 0.159),
    IN_3_16: new Size("3/16 in", 0.1875),
    IN_0_191: new Size("0.191 in", 0.191),
    IN_0_196: new Size("0.196 in", 0.196),
    IN_1_4: new Size("1/4 in", 0.25),
    IN_0_257: new Size("0.257 in (1/4 in clearance)", 0.257, "in", "0.257 in"),
    IN_5_16: new Size("5/16 in", 0.3125),
    // AndyMark's Robits bushing, round, which a 3/8 in hex turns in
    IN_0_425: new Size("0.425 in (3/8 in hex)", 0.425, "in", "0.425 in"),
    IN_3_4: new Size("3/4 in", 0.75),
    IN_7_8: new Size("7/8 in", 0.875),
    IN_1: new Size("1 in", 1.0),
    IN_1_1_4: new Size("1 1/4 in", 1.25),
    IN_1_1_2: new Size("1 1/2 in", 1.5),
    IN_2: new Size("2 in", 2),
    IN_2_1_2: new Size("2 1/2 in", 2.5),
    IN_3: new Size("3 in", 3),
    ...Object.fromEntries([5, 6, 8, 10, 12, 16].map((value) => [`MM_${value}`, new Size(`${value} mm`, value, "mm")]))
};
// Rounded hex corners, as the bearings and Robot shaft round them
export const ROUNDED_DIAMETERS: Record<string, string> = { IN_1_2: mm(13.75), IN_3_8: mm(10.25) };

/** A bushing's flange, in its dimensions' unit. */
export class Flange {
    constructor(
        readonly diameter: number,
        readonly thickness: number,
        /** Of a hex, `diameter` across its flats */
        readonly isHex = false
    ) {}
}

/** The outside of a bushing: its outer diameter, or across its flats where it's a hex, by its overall width. */
export class Dimensions {
    constructor(
        readonly outer: number,
        readonly width: number,
        readonly unit: Unit = "in",
        readonly isHex = false,
        /** The diameter of the step between its body and its flange */
        readonly step?: number
    ) {}

    /** e.g. OD_0_75_X_0_313, MM_16_X_1_5, HEX_0_5_X_0_313, or OD_1_X_0_563_STEPPED */
    get id(): string {
        const prefix = this.isHex ? "HEX" : this.unit === "mm" ? "MM" : "OD";
        const id = `${prefix}_${pyFormatG(this.outer)}_X_${pyFormatG(this.width)}`.replaceAll(".", "_");
        return this.step === undefined ? id : `${id}_STEPPED`;
    }

    /** e.g. 0.75 in OD x 0.313 in */
    get name(): string {
        const outside = this.isHex ? "hex OD" : "OD";
        const name = `${pyFormatG(this.outer)} ${this.unit} ${outside} x ${pyFormatG(this.width)} ${this.unit}`;
        return this.step === undefined ? name : `${name} (${pyFormatG(this.step)} ${this.unit} OD step)`;
    }
}

export class Bushing {
    constructor(
        readonly type: string,
        readonly bore: string,
        readonly size: string,
        readonly material: string,
        readonly dimensions: Dimensions,
        /** A flanged bushing's, and all but a sleeve's and a thrust bushing's */
        readonly flange?: Flange,
        /** Its body's tip's and its flange's top's */
        readonly chamfer?: number,
        /** How far its bore is off its axis */
        readonly eccentricity?: number
    ) {}

    /** What a configuration chooses it by, but its vendor. */
    get key(): Key {
        return [this.type, this.bore, this.size, this.material, this.dimensions.id];
    }
}

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

export class Stock {
    constructor(
        readonly partNumber?: string,
        readonly url?: string,
        /** robotProperties.fs's constant, where the part isn't its material's usual color */
        readonly appearance?: string
    ) {}
}

type Bushings = KeyMap<Key, [Bushing, Stock]>;

// FRCDesign's Dimensions options name a bushing's bore, size, outer diameter, width, and any step, flange, or material
const DIMENSIONS =
    /^(?:(?<hex>[\d/]+)" Rounded Hex ID|(?<round>[\d.]+)" ID) x (?:(?<od>[\d.]+)" OD|(?<hexOd>1\/2)" Hex OD) x (?<width>[\d.]+)" WD(?: \((?:(?<step>[\d.]+)" OD Step|(?<flange>[\d.]+)" OD Flange|(?<material>Bronze|Nylon))\))?$/;
const HEX_SIZES: Record<string, string> = { "1/2": "IN_1_2", "3/8": "IN_3_8" };

function roundSize(diameter: number): string {
    return Object.keys(SIZES).find((id) => SIZES[id]!.unit === "in" && SIZES[id]!.value === diameter)!;
}

// By bore, size, material, and dimensions, from each source in vendor/: the flanges of FRCDesign's records' bushings
export const FLANGES = new KeyMap<Key, Flange>(keyOf, [
    // TTB-0266.stp
    [["ROUNDED_HEX", "IN_3_8", "BRONZE", "OD_0_625_X_0_375"], new Flange(0.75, 0.0825)],
    // TTB-0267.stp
    [["ROUNDED_HEX", "IN_1_2", "BRONZE", "OD_0_75_X_0_333"], new Flange(0.875, 0.083)],
    // TTB-0004, the Thrifty Bushing: "0.375 in overall width / 0.125 in thick flange, 0.75 in body outer diameter,
    // 0.875 in flange outer diameter" (its store's description)
    [["ROUNDED_HEX", "IN_1_2", "NYLON", "OD_0_75_X_0_375"], new Flange(0.875, 0.125)],
    // TTB-0268.stp, TTB-0269.stp, TTB-0270.stp
    [["ROUND", "IN_3_4", "BRONZE", "OD_1_125_X_0_333"], new Flange(1.225, 0.083)],
    [["ROUND", "IN_7_8", "BRONZE", "OD_1_125_X_0_333"], new Flange(1.225, 0.083)],
    [["ROUND", "IN_1", "BRONZE", "OD_1_125_X_0_333"], new Flange(1.225, 0.083)],
    // wcp-bushings.json: FRCDesign's models of WCP's, each 0.3125 in wide with a 0.0625 in flange
    [["ROUNDED_HEX", "IN_1_2", "BRONZE", "OD_0_75_X_0_313"], new Flange(0.875, 0.0625)],
    [["ROUNDED_HEX", "IN_3_8", "BRONZE", "OD_0_625_X_0_313"], new Flange(0.75, 0.0625)],
    [["ROUND", "IN_1_4", "BRONZE", "OD_0_5_X_0_313"], new Flange(0.625, 0.0625)],
    [["ROUND", "IN_3_8", "BRONZE", "OD_0_625_X_0_313"], new Flange(0.75, 0.0625)],
    [["ROUND", "IN_1_2", "BRONZE", "OD_0_75_X_0_313"], new Flange(0.875, 0.0625)],
    [["ROUND", "IN_3_4", "BRONZE", "OD_0_875_X_0_313"], new Flange(1.0, 0.0625)],
    [["ROUND", "IN_1", "BRONZE", "OD_1_125_X_0_313"], new Flange(1.25, 0.0625)],
    // WCP's drawing of WCP-0567
    [["ROUND", "IN_3_8", "BRONZE", "HEX_0_5_X_0_313"], new Flange(0.625, 0.0625)],
    // REV-21-2396.STEP
    [["ROUND", "IN_3_4", "BRONZE", "OD_1_X_0_563_STEPPED"], new Flange(1.225, 0.0625)]
]);
// How much of a stepped bushing its step is, under its flange (REV-21-2396.STEP)
const STEP_THICKNESS = 0.125;

/** The bushing a record's Dimensions option names; undefined where nothing gives its flange. */
export function parse(option: string, recordName: string): Bushing | undefined {
    const match = DIMENSIONS.exec(option);
    if (match === null) throw new Error(`Can't read ${option}.`);
    const groups = match.groups!;
    const material = (groups.material || (recordName.includes("Nylon") ? "Nylon" : "Bronze")).toUpperCase();
    const [bore, size] = groups.hex ? ["ROUNDED_HEX", HEX_SIZES[groups.hex]!] : ["ROUND", roundSize(Number(groups.round))];
    const dimensions = new Dimensions(
        groups.hexOd ? 0.5 : Number(groups.od),
        Number(groups.width),
        "in",
        groups.hexOd !== undefined,
        groups.step ? Number(groups.step) : undefined
    );
    const flange = FLANGES.get([bore, size, material, dimensions.id]);
    return flange && new Bushing("FLANGED", bore, size, material, dimensions, flange);
}

/** The offered vendors' bushings in FRCDesign's records, Generic's among them. */
function libraryBushings(): Bushings {
    const bushings: Bushings = new KeyMap(keyOf);
    for (const record of library.records(library.load(definitionFiles(), SNAPSHOT)[LIBRARY_PART]!)) {
        const vendor = VENDORS[record.options.Vendor!];
        if (vendor === undefined) continue;
        const bushing = parse(record.options.Dimensions!, record.name);
        if (bushing === undefined) {
            // Generic's of what only VEX sold
            if (vendor === "GENERIC") continue;
            throw new Error(`No source gives the flange of ${record.options.Dimensions}`);
        }
        bushings.set([vendor, ...bushing.key], [bushing, new Stock(record.partNumber, productPage(vendor, record.partNumber))]);
    }
    return bushings;
}

// WCP's printed bushings, from its drawing of them ("Plastic Bushings", 2026-11-12): each one's part number, bore, size,
// outer diameter (or across its hex's flats), width, and flange. A 10.25 or 13.75 mm bore is a rounded hex's.
const WCP_PLASTIC: [string, string, string, number, number, number, number, "HEX"?][] = [
    ["WCP-1001", "ROUND", "IN_7_8", 1, 0.375, 1.25, 0.125],
    ["WCP-1002", "ROUND", "IN_3_4", 1.125, 0.375, 1.375, 0.125],
    ["WCP-2468", "ROUND", "MM_16", 0.875, 0.375, 1.125, 0.125],
    ["WCP-2469", "ROUND", "IN_7_8", 1.125, 0.375, 1.375, 0.125],
    ["WCP-2470", "ROUND", "IN_1_1_4", 1.5, 0.375, 1.75, 0.125],
    ["WCP-2471", "ROUND", "IN_1_1_2", 1.75, 0.375, 2, 0.125],
    ["WCP-2472", "ROUND", "IN_2", 2.25, 0.375, 2.5, 0.125],
    ["WCP-2473", "ROUND", "IN_2_1_2", 2.75, 0.375, 3, 0.125],
    ["WCP-2474", "ROUND", "IN_3", 3.25, 0.375, 3.5, 0.125],
    ["WCP-2048", "ROUND", "IN_1", 1.125, 0.375, 1.25, 0.125, "HEX"],
    ["WCP-2049", "ROUND", "IN_7_8", 1.125, 0.375, 1.25, 0.125, "HEX"],
    ["WCP-2050", "ROUND", "IN_3_4", 1.125, 0.375, 1.25, 0.125, "HEX"],
    ["WCP-2458", "ROUND", "IN_3_8", 1, 0.5, 1.25, 0.125, "HEX"],
    ["WCP-2459", "ROUNDED_HEX", "IN_3_8", 1, 0.5, 1.25, 0.125, "HEX"],
    ["WCP-2460", "ROUND", "IN_1_2", 1, 0.5, 1.25, 0.125, "HEX"],
    ["WCP-2461", "ROUNDED_HEX", "IN_1_2", 1, 0.5, 1.25, 0.125, "HEX"],
    ["WCP-2462", "ROUND", "MM_16", 1, 0.5, 1.25, 0.125, "HEX"],
    ["WCP-2463", "ROUND", "IN_3_4", 1, 0.5, 1.25, 0.125, "HEX"]
];

// AndyMark's its store sells and gives every size of: am-5021's and am-1725's from their drawings, am-0603's from its page
const ANDYMARK: [Bushing, string, string][] = [
    [
        new Bushing("FLANGED", "ROUND", "IN_0_425", "ACETAL", new Dimensions(0.6875, 0.5), new Flange(0.875, 0.25)),
        "am-5021",
        "0-425-in-id-0-688-in-od-robits-flanged-bushing-for-0-375-in-hex-shaft"
    ],
    [
        new Bushing("FLANGED", "ROUND", "IN_7_8", "IRON_COPPER", new Dimensions(1.125, 1.25), new Flange(1.5, 0.125)),
        "am-1725",
        "0-875-in-id-1-125-in-od-bushing"
    ],
    [
        new Bushing("SLEEVE", "ROUND", "IN_1_4", "STEEL", new Dimensions(0.315, 0.25)),
        "am-0603",
        "0-25-in-id-0-25-in-long-self-lubricated-bushing"
    ]
];

// Drill bushings, which press into a jig: WCP-0320.step to WCP-0322.step, and TTB-0016's three STEP files
const DRILL = new Dimensions(0.375, 0.435);
const drill = (size: string): Bushing => new Bushing("DRILL", "ROUND", size, "STEEL", DRILL, new Flange(0.4724, 0.06), 0.02);
const thriftyDrill = (size: string): Bushing =>
    new Bushing("DRILL", "ROUND", size, "STEEL", new Dimensions(0.3125, 0.5), new Flange(0.4219, 0.125));
// What REV's V-groove bearings turn on, a screw through them: REV-21-1030.STEP and REV-21-1029.STEP
const vGroove = (type: string, eccentricity?: number): Bushing =>
    new Bushing(type, "ROUND", "IN_0_257", "ALUMINUM", new Dimensions(0.375, 0.812), new Flange(0.499, 0.375, true), undefined, eccentricity);
const SPECIALTY: [string, Bushing, string][] = [
    ["WCP", drill("IN_0_159"), "WCP-0320"],
    ["WCP", drill("IN_0_196"), "WCP-0321"],
    ["WCP", drill("IN_1_4"), "WCP-0322"],
    ["THRIFTYBOT", thriftyDrill("IN_0_159"), "TTB-0016-5/32"],
    ["THRIFTYBOT", thriftyDrill("IN_0_191"), "TTB-0016-3/16"],
    ["THRIFTYBOT", thriftyDrill("MM_5"), "TTB-0016-No.10"],
    ["REV", vGroove("CONCENTRIC"), "REV-21-1030"],
    ["REV", vGroove("ECCENTRIC", 0.04), "REV-21-1029"]
];

interface McmasterRow {
    type: string;
    material: string;
    size: string;
    outerDiameter: number;
    width: number;
    unit: Unit;
    flangeDiameter?: number;
    flangeThickness?: number;
    partNumber: string;
    price: number;
}

/** McMaster-Carr's, from vendor/mcmaster-bushings.json: of those only their flanges tell apart, the cheapest. */
function mcmasterBushings(): Bushings {
    const snapshot = JSON.parse(definitionFiles().readText(join(FOLDER, "vendor", "mcmaster-bushings.json")));
    const bushings: Bushings = new KeyMap(keyOf);
    const rows = sortedByKey(snapshot.bushings as McmasterRow[], (row) => [row.price]);
    for (const row of rows) {
        const flange = row.flangeDiameter && row.flangeThickness ? new Flange(row.flangeDiameter, row.flangeThickness) : undefined;
        if ((row.type === "FLANGED") !== (flange !== undefined)) throw new Error(`${row.partNumber}'s flange`);
        const bushing = new Bushing(row.type, "ROUND", row.size, row.material, new Dimensions(row.outerDiameter, row.width, row.unit), flange);
        const key = ["MCMASTER", ...bushing.key];
        if (bushings.has(key)) continue;
        // Its plain nylon is white, its MDS-filled black
        const appearance = row.partNumber.startsWith("6389K") ? "WHITE" : undefined;
        bushings.set(key, [bushing, new Stock(row.partNumber, `https://www.mcmaster.com/${row.partNumber}/`, appearance)]);
    }
    return bushings;
}

/** Every vendor's bushings, and Generic's: each one any vendor sells. */
function catalog(): Bushings {
    const listed = libraryBushings();
    const sold: Bushings = new KeyMap(
        keyOf,
        listed.items().filter(([key]) => key[0] !== "GENERIC")
    );
    for (const [part, bore, size, outer, width, flange, thickness, hex] of WCP_PLASTIC) {
        const dimensions = new Dimensions(outer, width, "in", hex !== undefined);
        const bushing = new Bushing("FLANGED", bore, size, "PLASTIC", dimensions, new Flange(flange, thickness));
        sold.set(["WCP", ...bushing.key], [bushing, new Stock(part, `https://wcproducts.com/products/${part.toLowerCase()}`)]);
    }
    for (const [bushing, part, page] of ANDYMARK) {
        sold.set(["ANDYMARK", ...bushing.key], [bushing, new Stock(part, `https://andymark.com/products/${page}`)]);
    }
    for (const [vendor, bushing, part] of SPECIALTY) sold.set([vendor, ...bushing.key], [bushing, new Stock(part, productPage(vendor, part))]);
    for (const [key, made] of mcmasterBushings()) sold.set(key, made);

    const all: Bushings = new KeyMap(keyOf, sold.items());
    for (const [key, [bushing]] of sold) {
        const generic = ["GENERIC", ...key.slice(1)];
        if (!all.has(generic)) all.set(generic, [bushing, listed.get(generic)?.[1] ?? new Stock()]);
    }
    const ordered = [BushingVendor.values, BushingType.values, BushingBore.values, Object.keys(SIZES), BushingMaterial.values];
    return new KeyMap(
        keyOf,
        sortedByKey(all.items(), ([key, [{ dimensions }]]) => [
            ...ordered.map((values, index) => values.indexOf(key[index]!)),
            ...dimensionsOrder(dimensions)
        ])
    );
}

function dimensionsOrder(dimensions: Dimensions): unknown[] {
    return [dimensions.unit === "mm", dimensions.isHex, dimensions.outer, dimensions.width, dimensions.step !== undefined];
}

export const BUSHINGS = catalog();
export const BushingSize = new Enum(
    "BushingSize",
    Object.keys(SIZES).filter((id) => BUSHINGS.keys().some((key) => key[3] === id)),
    Object.fromEntries(Object.entries(SIZES).map(([id, size]) => [id, size.name]))
);
const ALL_DIMENSIONS = sortedByKey(
    new Map(BUSHINGS.values().map(([{ dimensions }]) => [dimensions.id, dimensions])).values(),
    dimensionsOrder
);
export const BushingDimensions = new Enum(
    "BushingDimensions",
    ALL_DIMENSIONS.map((dimensions) => dimensions.id),
    Object.fromEntries(ALL_DIMENSIONS.map((dimensions) => [dimensions.id, dimensions.name]))
);

export function bushingName(bushing: Bushing): string {
    const bore = bushing.bore === "ROUNDED_HEX" ? "Rounded Hex" : "Round";
    const material = MATERIALS[bushing.material]!.name;
    const kind = {
        FLANGED: `Flanged ${material}`,
        SLEEVE: `${material} Sleeve`,
        THRUST: `${material} Thrust`,
        DRILL: `${material} Drill`,
        CONCENTRIC: `${material} Concentric`,
        ECCENTRIC: `${material} Eccentric`
    }[bushing.type]!;
    return `${SIZES[bushing.size]!.partName} ${bore} ${kind} Bushing (${bushing.dimensions.name})`;
}

// The bushings FRCDesignApp's list puts first, by type, bore, size, material, and dimensions: those inserted 100 times or
// more in a year from FRCDesign's library, every vendor's uses summed (`fs cots`, to 2026-12-23)
export const COMMON = new Set(
    [
        ["FLANGED", "ROUNDED_HEX", "IN_1_2", "BRONZE", "OD_0_75_X_0_313"], // 1,309
        ["FLANGED", "ROUND", "IN_1_4", "BRONZE", "OD_0_5_X_0_313"], // 316
        ["FLANGED", "ROUNDED_HEX", "IN_3_8", "BRONZE", "OD_0_625_X_0_313"], // 161
        ["FLANGED", "ROUND", "IN_1", "BRONZE", "OD_1_125_X_0_313"], // 141
        ["FLANGED", "ROUND", "IN_3_8", "BRONZE", "OD_0_625_X_0_313"], // 107
        ["FLANGED", "ROUND", "IN_3_8", "BRONZE", "HEX_0_5_X_0_313"], // 105
        ["FLANGED", "ROUND", "IN_3_4", "BRONZE", "OD_1_X_0_563_STEPPED"] // 105
    ].map(keyOf)
);

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly name: string,
        readonly vendor: string,
        readonly stock: Stock,
        readonly bushing: Bushing,
        /** The inputs its configuration hides, each the one option it's made in, for FRCDesignApp's list to show. */
        readonly locked: Record<string, string> = {},
        /** Whether FRCDesignApp's list puts its group under Common. */
        readonly common = false
    ) {}

    manifest(): Record<string, unknown> {
        const vendor = VENDOR_NAMES[this.vendor];
        return {
            values: this.values,
            ...(Object.keys(this.locked).length ? { locked: this.locked } : {}),
            ...(this.common ? { common: true } : {}),
            name: this.name,
            ...(vendor ? { vendor } : {}),
            ...(this.stock.partNumber ? { partNumber: this.stock.partNumber } : {}),
            ...(this.stock.url ? { url: this.stock.url } : {}),
            material: MATERIALS[this.bushing.material]!.onshapeName,
            // A sleeve's top is where it seats: one connector, which its studio's top connector stands for
            ...(this.bushing.type === "SLEEVE" ? { topMateConnector: SEAT_MATE_CONNECTOR } : {})
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "type", "bore", "size", "material", "dimensions"];
export const ENUMS: Record<string, [string, Enum, string]> = {
    vendor: ["Vendor", BushingVendor, "vendor"],
    type: ["Type", BushingType, "bushingType"],
    material: ["Material", BushingMaterial, "material"],
    bore: ["Bore", BushingBore, "bore"],
    size: ["Size", BushingSize, "size"],
    dimensions: ["Dimensions", BushingDimensions, "dimensions"]
};
export const SEAT_MATE_CONNECTOR = "mateConnector";
// The most used: FRCDesign's 1/2 in rounded hex bronze bushing, WCP's; Dimensions shows where a size comes in more than
// one, and its default is one of those
export const DEFAULTS = ["GENERIC", "FLANGED", "ROUNDED_HEX", "IN_1_2", "BRONZE", "OD_0_75_X_0_313"];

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
            new Record_(
                TABLE.shown(key),
                bushingName(bushing),
                key[0]!,
                stock,
                bushing,
                TABLE.locked(key),
                COMMON.has(keyOf(key.slice(1)))
            )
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

const length = (value: number, unit: Unit): string => (unit === "in" ? inch(value) : mm(value));

function bushingFields(key: Key, { dimensions, flange, chamfer, eccentricity, material: id }: Bushing, name: string, stock: Stock): string {
    const { material, appearance } = MATERIALS[id]!;
    const vendor = VENDOR_NAMES[key[0]!];
    const { unit, step } = dimensions;
    return fields({
        outerDiameter: length(dimensions.outer, unit),
        width: length(dimensions.width, unit),
        ...(dimensions.isHex ? { hexOutside: "true" } : {}),
        ...(step ? { stepDiameter: length(step, unit), stepThickness: length(STEP_THICKNESS, unit) } : {}),
        ...(flange ? { flangeDiameter: length(flange.diameter, unit), flangeThickness: length(flange.thickness, unit) } : {}),
        ...(flange?.isHex ? { hexFlange: "true" } : {}),
        ...(chamfer ? { chamfer: length(chamfer, unit) } : {}),
        ...(eccentricity ? { eccentricity: length(eccentricity, unit) } : {}),
        name: string(name),
        ...(vendor ? { vendor: string(vendor) } : {}),
        ...(stock.partNumber ? { partNumber: string(stock.partNumber) } : {}),
        ...(stock.url ? { url: string(stock.url) } : {}),
        material,
        appearance: stock.appearance ?? appearance
    });
}

function boreFields(bore: string, size: string): string {
    const value = length(SIZES[size]!.value, SIZES[size]!.unit);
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
    BushingType,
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
        "/** What each vendor makes, by vendor, type, bore, size, material, and dimensions: each bushing's sizes, any" +
            " flange or step, and its properties. An `outerDiameter` is across the flats where `hexOutside`, a `flangeDiameter`" +
            " where `hexFlange`. */\nexport const BUSHINGS = " +
            nested(
                BUSHINGS.items().map(([key, [bushing, stock]]): [Key, string] => [key, bushingFields(key, bushing, bushingName(bushing), stock)]),
                [BushingVendor, BushingType, BushingBore, BushingSize, BushingMaterial, BushingDimensions]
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
        bushings: BUSHINGS.items().map(([[vendor, type, bore, size, material, dimensions], [bushing, stock]]) => {
            const meters = (value: number, unit: Unit): number => pyRound(value * (unit === "in" ? INCH : 0.001), 9);
            const { outer, width, unit, isHex } = bushing.dimensions;
            return {
                vendor,
                type,
                material,
                bore,
                size,
                boreSize: meters(SIZES[size!]!.value, SIZES[size!]!.unit),
                dimensions,
                outerDiameter: meters(outer, unit),
                ...(isHex ? { hexOutside: true } : {}),
                width: meters(width, unit),
                ...(bushing.flange ? { flangeDiameter: meters(bushing.flange.diameter, unit) } : {}),
                ...(stock.partNumber ? { partNumber: stock.partNumber } : {}),
                ...(stock.url ? { url: stock.url } : {})
            };
        })
    };
}

export const EXPORTS = { "bushings.gen.json": jsonDumps(manifest(), 2) + "\n" };
