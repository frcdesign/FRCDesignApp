/**
 * FRCDesign's library fasteners, generated for FRCDesignApp: screws, washers, nuts, and retainers for FRC, and FTC's
 * metric ones (`FTC`, whose Part Studios ftcFastenerTables.ts configures as a part set of their own). Retainers go on
 * shafts, so they're released with the shafts: retainerTables.ts and ftcRetainerTables.ts configure their studios
 * (`RETAINER_KINDS`) as part sets of their own. Run `npm run fs -- gen` after editing.
 *
 * This is the source of three things, which must agree:
 *
 * - fastenerTables.gen.fs: the enums and data the screw, washer, and nut features build from.
 * - The configurations of the Part Studios exposing those features, one per kind (`STUDIOS`), which
 *   `fs build fasteners` (in the backend, as `<Part> (TEST)`) and `fs release fasteners` (in FRCDesignLib's
 *   Fasteners document)
 *   build: an input per feature parameter, laid out from what's made by `LookupTable`'s rules (see
 *   docs/featurescripts/fs-cli.md's "Configured Part Studios"): Length shows only the lengths the chosen vendor makes
 *   in the chosen size, head, and finish, and only where there's more than one.
 * - fasteners.gen.json: the same catalog for FRCDesign, with each studio's configuration as Onshape answers it, which
 *   picks a fastener for each hole and inserts its studio with a configuration of these option ids. FRCDesign stores
 *   those configurations in documents, so never rename or remove a released option id (as with enums stored in
 *   documents); add new ones.
 *
 * What each vendor makes, and its part numbers, come from:
 *
 * - McMaster-Carr's screws, nuts and rivets: its tables (vendor/mcmaster-inch.json). A screw's Fully threaded shows only
 *   where a length is sold both ways, and is partly threaded otherwise.
 * - WCP's and AndyMark's screws, and WCP's, AndyMark's and REV's nuts and rivets: their stores (`STORES`,
 *   `INCH_VENDOR_NUTS`, `STORE_RIVETS`; featurescripts/stores, which `fs stores sync` refreshes).
 * - REV's screws, and every washer: FRCDesign's own Fasteners group (vendor/frcdesign-fasteners.json, a snapshot of its
 *   configurations from FRCDesign's public API, which `npx tsx featurescripts/fasteners/fastenerTables.ts fetch`
 *   refreshes).
 * - Shoulder screws: McMaster-Carr's tables (vendor/mcmaster-shoulder-screws.json), and REV's, WCP's and AndyMark's, listed
 *   here (`VENDOR_SHOULDER_SCREWS`; docs/featurescripts/shoulder-screws.md). Generic has none.
 * - Generic's have no part numbers, and are everything any vendor makes, which `fs gen` checks: every screw length in every
 *   finish made in its size and head, besides black and stainless; every nut and washer, besides SAE washers; and rivets
 *   in every size, head, and material, in grips of its own as long as vendors'.
 *
 * Each part has one mate connector, where it seats: FRCDesign fastens a screw or nut to the top edge of the washer it
 * sits on, or to the hole's own edge, so any washer goes under any screw or nut of its size.
 *
 * FTC's metric parts come from McMaster-Carr's tables (vendor/mcmaster-metric.json), goBILDA's and REV's stores and
 * models, and AndyMark's store; docs/featurescripts/ftc-fasteners.md has how each was measured and chosen.
 *
 * Dimensions are nominal (ASME B18.3 screws, SAE washers, hex and nylon-insert lock nuts; ISO 4762, 7380 and 10642 for
 * FTC's): close enough to check fit and clearance, not to make the parts. Clearance holes are std's
 * (`ANSI_V2ClearanceHoleTable`), and tap drills std's 75% engagement ones.
 */

import { discontinuedParts, loadStore, productPages, type StoreSnapshot } from "../../fs/src/cli/stores.ts";
import { ConfiguredStudio, Input, type Location, LookupTable, Option, type OptionRange, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code, Constant, Import } from "../../fs/src/cli/gen.ts";
import { Enum, inch, mm, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { Fraction, KeyMap, pyFormatG, pyIntOrFloat, pyRound, sortedByKey } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const SNAPSHOT_PATH = join(FOLDER, "vendor", "frcdesign-fasteners.json");

export const INCH = 0.0254;

type Key = readonly string[];
const keyOf = (key: readonly unknown[]): string => key.map(String).join("\u0000");
const indexOf = (values: readonly string[], value: string): number => values.indexOf(value);
const readJson = (path: string): any => JSON.parse(definitionFiles().readText(path));

// Vendors, sizes, and heads

export const FastenerVendor = new Enum("FastenerVendor", ["GENERIC", "MCMASTER", "GOBILDA", "REV", "WCP", "ANDYMARK"], {
    GENERIC: "Generic",
    MCMASTER: "McMaster-Carr",
    GOBILDA: "goBILDA",
    REV: "REV",
    WCP: "WCP",
    ANDYMARK: "AndyMark"
});
// FRCDesign's vendor codes
export const VENDOR_CODES: Record<string, string> = { MCM: "MCMASTER", REV: "REV", WCP: "WCP", AM: "ANDYMARK" };

export class Size {
    readonly unit = "in";
    // A standard socket head's threads run 2D plus this from its tip (ASTM A574)
    readonly threadAllowance = 0.5;

    constructor(
        readonly id: string,
        readonly name: string,
        /** As in std's hole tables */
        readonly holeTableSize: string,
        readonly threadsPerInch: number,
        readonly majorDiameter: number,
        readonly tapDrillDiameter: number,
        readonly closeClearanceDiameter: number,
        readonly freeClearanceDiameter: number,
        /** An external thread's, as std's ANSI_ExternalThreadTable has it */
        readonly minorDiameter: number
    ) {}

    get pitch(): number {
        return 1 / this.threadsPerInch;
    }
}

/** In millimeters, as std's ISO hole tables have it; FTC's. */
export class MetricSize {
    readonly unit = "mm";
    // A standard socket head's threads run 2D plus this from its tip (ISO 4762)
    readonly threadAllowance = 12;

    constructor(
        readonly id: string,
        readonly name: string,
        readonly holeTableSize: string,
        readonly pitch: number,
        readonly majorDiameter: number,
        readonly tapDrillDiameter: number,
        readonly closeClearanceDiameter: number,
        /** ISO 273's normal fit */
        readonly freeClearanceDiameter: number,
        readonly minorDiameter: number
    ) {}
}

export const SIZES = [
    new Size("NO_4_40", "#4-40", "#4", 40, 0.112, 0.089, 0.116, 0.1285, 0.0814),
    new Size("NO_6_32", "#6-32", "#6", 32, 0.138, 0.1065, 0.144, 0.1495, 0.1),
    new Size("NO_8_32", "#8-32", "#8", 32, 0.164, 0.136, 0.1695, 0.177, 0.1259),
    new Size("NO_10_32", "#10-32", "#10", 32, 0.19, 0.159, 0.196, 0.201, 0.1528),
    new Size("QUARTER_20", "1/4-20", "1/4", 20, 0.25, 0.201, 0.257, 0.266, 0.1894)
];
// FTC's, from std's ISO_ExternalThreadTable, ISO_V2TappedHoleTable (coarse) and ISO_V2ClearanceHoleTable
export const METRIC_SIZES = [
    new MetricSize("M3", "M3 x 0.5", "M3", 0.5, 3, 2.5, 3.2, 3.4, 2.459),
    new MetricSize("M4", "M4 x 0.7", "M4", 0.7, 4, 3.3, 4.3, 4.5, 3.242)
];
// Imperial sizes are FRC's, metric FTC's: each part set offers only its own
export const IMPERIAL = new Set(SIZES.map((size) => size.id));
export const METRIC = new Set(METRIC_SIZES.map((size) => size.id));
export const SIZES_BY_NAME: Record<string, Size> = Object.fromEntries(SIZES.map((size) => [size.name, size]));
const ALL_SIZES: (Size | MetricSize)[] = [...SIZES, ...METRIC_SIZES];
export const FastenerSize = new Enum(
    "FastenerSize",
    ALL_SIZES.map((size) => size.id),
    Object.fromEntries(ALL_SIZES.map((size) => [size.id, size.name]))
);

export const ScrewHead = new Enum("ScrewHead", ["SOCKET", "BUTTON", "FLAT", "HEX", "ULTRA_LOW"], {
    SOCKET: "Socket head",
    BUTTON: "Button head",
    FLAT: "Flat head",
    HEX: "Hex head",
    ULTRA_LOW: "Ultra low profile head"
});
// Their shallow sockets take little torque, so Auto Assembly and Robot bearing retention don't offer them
export const SPECIALTY_HEADS = new Set(["ULTRA_LOW"]);
export const HEAD_CODES: Record<string, string> = { SHCS: "SOCKET", BHCS: "BUTTON", FHCS: "FLAT" };

export class Head {
    constructor(
        /** A hex head's across its corners */
        readonly diameter: number,
        readonly height: number,
        /** Across the flats of its hex socket; a hex head has none */
        readonly socket: number | null,
        /** A flat head's length includes its head, which sits in a countersink of `countersinkAngle` */
        readonly countersunk = false,
        readonly unit = "in",
        readonly countersinkAngle = 82,
        /** A hex head's */
        readonly acrossFlats: number | null = null,
        /** Where it isn't a standard part of the head's height */
        readonly socketDepth: number | null = null
    ) {}
}

function hexHead(acrossFlats: number, height: number): Head {
    return new Head(pyRound((acrossFlats * 2) / 3 ** 0.5, 4), height, null, false, "mm", 82, acrossFlats);
}

export const HEADS: Record<string, Record<string, Head>> = {
    NO_4_40: { SOCKET: new Head(0.183, 0.112, 3 / 32), BUTTON: new Head(0.213, 0.059, 5 / 64), FLAT: new Head(0.255, 0.083, 1 / 16, true) },
    NO_6_32: { SOCKET: new Head(0.226, 0.138, 7 / 64), BUTTON: new Head(0.262, 0.074, 5 / 64), FLAT: new Head(0.307, 0.097, 5 / 64, true) },
    NO_8_32: { SOCKET: new Head(0.27, 0.164, 9 / 64), BUTTON: new Head(0.312, 0.087, 3 / 32), FLAT: new Head(0.359, 0.115, 3 / 32, true) },
    NO_10_32: {
        SOCKET: new Head(0.312, 0.19, 5 / 32),
        BUTTON: new Head(0.375, 0.102, 1 / 8),
        FLAT: new Head(0.411, 0.132, 1 / 8, true),
        // WCP-0034.step, whose socket goes into its shank
        ULTRA_LOW: new Head(0.333, 0.0625, 3 / 32, false, "in", 82, null, 0.07)
    },
    QUARTER_20: { SOCKET: new Head(0.375, 0.25, 3 / 16), BUTTON: new Head(0.437, 0.132, 5 / 32), FLAT: new Head(0.531, 0.153, 5 / 32, true) },
    // ISO 4762, 7380 and 10642, which McMaster-Carr's and goBILDA's models measure to (docs/featurescripts/ftc-fasteners.md); a flat
    // head sits in a 90 degree countersink. M3's hex heads are REV's hex caps, M4's goBILDA's.
    M3: {
        SOCKET: new Head(5.5, 3, 2.5, false, "mm"),
        BUTTON: new Head(5.7, 1.65, 2, false, "mm"),
        FLAT: new Head(6, 1.7, 2, true, "mm", 90),
        HEX: hexHead(5.5, 2)
    },
    M4: {
        SOCKET: new Head(7, 4, 3, false, "mm"),
        BUTTON: new Head(7.6, 2.2, 2.5, false, "mm"),
        FLAT: new Head(8, 2.3, 2.5, true, "mm", 90),
        HEX: hexHead(7, 2.8)
    }
};

// Finishes and materials: each part is its vendor's standard, black, unless it sells others too

export class Material {
    constructor(
        /** As Onshape names it, which the part's Material property says */
        readonly name: string,
        /** robotProperties.fs's constant for it */
        readonly constant: string
    ) {}
}

export const STEEL = new Material("Steel", "STEEL");
export const MATERIALS: Record<string, Material> = {
    Steel: STEEL,
    "Stainless Steel": new Material("Stainless Steel", "STAINLESS_STEEL"),
    Aluminum: new Material("Aluminum - 6061", "ALUMINUM")
};

// A finish's material, where it isn't steel
const FINISH_MATERIALS: Record<string, Material> = { STAINLESS: MATERIALS["Stainless Steel"]!, ALUMINUM: MATERIALS.Aluminum! };

export const FINISH_NAMES: Record<string, string> = {
    BLACK: "Black",
    ZINC_PLATED: "Zinc plated",
    STAINLESS: "Stainless steel",
    ALUMINUM: "Aluminum"
};
export const FINISH_ORDER = Object.keys(FINISH_NAMES);
// Each kind its own, so a feature's dialog offers no finish its kind never comes in
export const ScrewFinish = new Enum("ScrewFinish", ["BLACK", "ZINC_PLATED", "ALUMINUM", "STAINLESS"], FINISH_NAMES);
export const WasherFinish = new Enum("WasherFinish", ["BLACK", "ZINC_PLATED", "STAINLESS"], FINISH_NAMES);
// Each finish's appearance, as robotProperties.fs's constant (FRCDesignLib's color standards); WCP's anodized aluminum
// screws' color is unpublished
export const APPEARANCES: Record<string, string> = { BLACK: "BLACK", ZINC_PLATED: "MEDIUM_GRAY", STAINLESS: "STEEL_GRAY", ALUMINUM: "MEDIUM_GRAY" };
// The standards' color for nuts, whatever their finish
export const NUT_APPEARANCE = "ZINC_COATED_STEEL";
export const STANDARD_FINISH = "BLACK";

// A vendor's own words for a finish, after the material: black oxide, WCP's black zinc, or AndyMark's zinc
const FINISH_WORDS: Record<string, string> = {
    "Black Oxide": "BLACK",
    "Black Zinc": "BLACK",
    "Zinc Plated": "ZINC_PLATED",
    "Zink Finish": "ZINC_PLATED",
    Anodized: "ALUMINUM"
};

/** A part's material and finish from its record's, like `Steel, Black Oxide` or plain `Stainless Steel`. */
export function parseFinish(text: string): [Material, string] {
    const index = text.indexOf(", ");
    if (index < 0) return [MATERIALS[text]!, text === "Stainless Steel" ? "STAINLESS" : STANDARD_FINISH];
    return [MATERIALS[text.slice(0, index)]!, FINISH_WORDS[text.slice(index + 2)]!];
}

/** A screw beyond its size, head, and length: its finish, and whether it's threaded its whole length. */
export class Variant {
    constructor(
        readonly finish: string = STANDARD_FINISH,
        readonly fullThread = false
    ) {}

    get name(): string {
        const words = [...(this.finish === STANDARD_FINISH ? [] : [FINISH_NAMES[this.finish]!]), ...(this.fullThread ? ["Fully threaded"] : [])];
        return [...words.slice(0, 1), ...words.slice(1).map((word) => word.toLowerCase())].join(", ") || "Standard";
    }

    toString(): string {
        return `${this.finish}|${this.fullThread}`;
    }
}

export const STANDARD = new Variant();

function variantOrder(variant: Variant): unknown[] {
    return [indexOf(FINISH_ORDER, variant.finish), variant.fullThread];
}

// Screws: what each vendor makes, from FRCDesign's records, like `#10-32 x 1-1/4" L BHCS (Steel, Black Oxide)`

export class Stock {
    constructor(
        readonly partNumber: string | null = null,
        readonly url: string | null = null,
        readonly material: Material = STEEL,
        /** A screw threaded its whole length, where its vendor says so; otherwise its head's standard threading */
        readonly fullThread = false
    ) {}
}

function genericStock(finish: string, fullThread = false): Stock {
    return new Stock(null, null, FINISH_MATERIALS[finish] ?? STEEL, fullThread);
}

export function mcmasterUrl(partNumber: string): string {
    return `https://www.mcmaster.com/${partNumber}/`;
}

function mcmasterPart(partNumber: string, material: Material = STEEL, fullThread = false): Stock {
    return new Stock(partNumber, mcmasterUrl(partNumber), material, fullThread);
}

const SCREW = /^(#\d+-\d+|1\/4-20)\s+x\s+([\d\-/.]+)"\s*L\s+(SHCS|BHCS|FHCS)\s*\(([^)]*)\)/;

/** `1-1/4`, `3/8`, `2`, or `0.031`, in inches. */
export function parseInches(text: string): Fraction {
    const index = text.indexOf("-");
    if (index >= 0) return Fraction.from(text.slice(0, index)).add(Fraction.from(text.slice(index + 1)));
    return Fraction.from(text);
}

/** A length a store rounds to thousandths, like WCP's `.313"`, as the sixty-fourth it stands for. */
export function nominalInches(length: Fraction): Fraction {
    const nearest = Fraction.from(Math.round(length.toNumber() * 64)).div(Fraction.from(64));
    return Math.abs(nearest.toNumber() - length.toNumber()) <= 0.0006 ? nearest : length;
}

function vendorOf(part: any): string {
    if (part.vendors.length !== 1) throw new Error(`${part.name} has ${part.vendors.length} vendors`);
    return VENDOR_CODES[part.vendors[0]]!;
}

// Vendors' Shopify stores, whose screws replace the group's: each store's vendor, and how its screws are titled
export const STORES: Record<string, string> = { "wcproducts.com": "WCP", "andymark.com": "ANDYMARK" };

/** A vendor's synced store (featurescripts/stores), which `fs stores sync` writes. */
export function storeSnapshot(vendor: string): StoreSnapshot {
    const snapshot = loadStore(definitionFiles(), dirname(FOLDER), vendor);
    if (!snapshot) throw new Error(`${vendor}'s store isn't synced: run \`npm run fs -- stores sync ${vendor}\`.`);
    return snapshot;
}

const productPage = productPages(definitionFiles(), dirname(FOLDER));
const isDiscontinued = discontinuedParts(definitionFiles(), dirname(FOLDER));

/** The stores' products, each as its first variant: what `storeScrew` and `metricStoreScrew` read. */
export function storeProducts(): { store: string; title: string; sku: string; url: string }[] {
    return Object.entries(STORES).flatMap(([store, vendor]) =>
        storeSnapshot(vendor).products.flatMap((product) =>
            product.variants.length ? [{ store, title: product.title, sku: product.variants[0]!.sku, url: product.url }] : []
        )
    );
}
export const STORE_SCREWS: Record<string, RegExp> = {
    // `#10-32 x .375" L BHCS (Steel, Black Oxide) (50-Pack)`, `#10-32 x .250" L BHCS (Aluminum, Anodized)`; not ultra
    // low profile ones, whose heads aren't standard, or a Kraken's spares, `#4-40 x 1/4" BHCS (IP8, ...)`, whose drive
    // isn't a hex socket
    WCP: /^(?<size>#\d+-\d+) x (?<length>[\d./]+)"? (?:L )?(?<head>BHCS|SHCS|FHCS) \((?<finish>Steel, Black Oxide|Aluminum, Anodized)\)/,
    // `10-32 x 0.5 in. Button Head Cap Screw`, `1/4-20 x 2 in. Flat Head Cap Screw with Nylon Patch`
    ANDYMARK:
        /^(?<size>\d+-\d+|1\/4-20) x (?<length>[\d./]+) in\.? (?:Hex Drive )?(?<head>Button Head Cap Screw|Socket Head Cap Screw|Flat Head Cap Screw|Flat Head Socket Cap Screw)(?: Black Oxide)?(?<patch> with Nylon(?: Thread Lock)? Patch)?$/
};
const STORE_HEADS: Record<string, string> = {
    BHCS: "BUTTON",
    SHCS: "SOCKET",
    FHCS: "FLAT",
    "Button Head Cap Screw": "BUTTON",
    "Socket Head Cap Screw": "SOCKET",
    "Flat Head Cap Screw": "FLAT",
    "Flat Head Socket Cap Screw": "FLAT"
};

/** A metric screw's length; an imperial one's is a Fraction of an inch. */
export class Millimeters {
    constructor(readonly value: number) {}

    toString(): string {
        return `mm:${this.value}`;
    }
}

export type Length = Fraction | Millimeters;

const compareLengths = (a: Length, b: Length): number =>
    a instanceof Millimeters ? a.value - (b as Millimeters).value : a.compare(b as Fraction);

// What each vendor makes: by vendor, size, and head, each length's variants
export type Variants = KeyMap<Variant, Stock>;
export type Lengths = KeyMap<Length, Variants>;
export type Screws = KeyMap<Key, Lengths>;
const screwsMap = (): Screws => new KeyMap<Key, Lengths>(keyOf);
const lengthsMap = (): Lengths => new KeyMap(String);
const variantsMap = (entries: Iterable<[Variant, Stock]> = []): Variants => new KeyMap(String, entries);

export interface StoreScrew {
    key: Key;
    length: Length;
    variant: Variant;
    hasPatch: boolean;
    stock: Stock;
}

/**
 * A store's product as a catalog screw; null for anything else: another kind of part or size, or a listing shipped from
 * abroad (`Ships from Sydney - ...`) of a screw the store lists at home too.
 */
export function storeScrew(product: any): StoreScrew | null {
    const vendor = STORES[product.store]!;
    const match = STORE_SCREWS[vendor]!.exec(product.title);
    if (match === null) return null;
    const groups = match.groups!;
    let size = groups.size!;
    size = size.startsWith("#") || size === "1/4-20" ? size : "#" + size;
    if (!(size in SIZES_BY_NAME)) return null;
    let finishText = groups.finish;
    if (finishText === undefined) {
        // AndyMark names a zinc plated screw's finish only in its url, like `.../screw-bhcs-1-4-20-x-750-zinc`
        const zinc = product.title.toLowerCase().includes("zinc") || product.url.toLowerCase().includes("zinc");
        finishText = zinc ? "Steel, Zinc Plated" : "Steel, Black Oxide";
    }
    const [material, finish] = parseFinish(finishText);
    return {
        key: [vendor, SIZES_BY_NAME[size]!.id, STORE_HEADS[groups.head!]!],
        length: nominalInches(parseInches(groups.length!)),
        variant: new Variant(finish),
        hasPatch: Boolean(groups.patch),
        stock: new Stock(product.sku, product.url, material)
    };
}

// What a vendor resold and has discontinued, which others still sell, by the studios' inputs: offered no more, but never
// taken for another part (see `LookupTable`)
const DROPPED_SCREWS: Key[] = [];
const DROPPED_NUTS: Key[] = [
    ["ANDYMARK", "M3", "HEX", "ZINC_PLATED"],
    ["ANDYMARK", "M3", "THIN_HEX", "ZINC_PLATED"]
];
const DROPPED_RETAINERS: Key[] = [
    ["ANDYMARK", "E_CLIP", "IN_3_16"],
    ["ANDYMARK", "E_CLIP", "IN_3_8"]
];

/**
 * The screws chosen from a store's products it still sells: one per length and variant, one without a thread lock patch
 * where both.
 */
function chooseStoreScrews(read: (product: any) => StoreScrew | null): Screws {
    const chosen = new Map<string, StoreScrew>();
    const dropped = new Map<string, Key>();
    for (const product of storeProducts()) {
        const screw = read(product);
        if (screw === null) continue;
        const slot = keyOf([keyOf(screw.key), screw.length, screw.variant]);
        if (isDiscontinued(STORES[product.store]!, product.sku)) {
            dropped.set(slot, [...screw.key, screw.variant.finish, lengthId(screw.length)]);
            continue;
        }
        const existing = chosen.get(slot);
        if (existing === undefined || (existing.hasPatch && !screw.hasPatch)) chosen.set(slot, screw);
    }
    for (const [slot, key] of dropped) if (!chosen.has(slot)) DROPPED_SCREWS.push(key);
    const screws = screwsMap();
    for (const screw of chosen.values()) {
        screws.setDefault(screw.key, lengthsMap).setDefault(screw.length, () => variantsMap()).set(screw.variant, screw.stock);
    }
    return screws;
}

/**
 * The screws each store sells in a size and head the catalog has: one per length and variant, one without a thread
 * lock patch where it sells both.
 */
function storeScrews(): Screws {
    return chooseStoreScrews(storeScrew);
}

// McMaster-Carr's inch screws, nuts and rivets, transcribed from its tables
export const MCMASTER_INCH = readJson(join(FOLDER, "vendor", "mcmaster-inch.json"));

/** A length it sells both ways is partly threaded as standard, and fully threaded as a variant. */
function mcmasterInchScrews(): Screws {
    const screws = screwsMap();
    for (const [head, sizes] of Object.entries<any>(MCMASTER_INCH.screws)) {
        for (const [size, finishes] of Object.entries<any>(sizes)) {
            const lengths = screws.setDefault(["MCMASTER", size, head], lengthsMap);
            for (const [finish, rows] of Object.entries<any>(finishes)) {
                for (const { length, threading, partNumber } of rows) {
                    const full = threading === "FULL";
                    lengths
                        .setDefault(parseInches(length), () => variantsMap())
                        .set(new Variant(finish, full), mcmasterPart(partNumber, finish === "STAINLESS" ? MATERIALS["Stainless Steel"] : STEEL, full));
                }
            }
        }
    }
    return screws;
}

function screwOrder([[vendor, size, head]]: [Key, Lengths]): unknown[] {
    return [indexOf(FastenerVendor.values, vendor!), indexOf(FastenerSize.values, size!), indexOf(ScrewHead.values, head!)];
}

/** Each key's lengths sorted, and each length's variants by `variantKey`, the keys by `screwOrder`. */
function sortedScrews(stocked: Screws, variantKey: (variant: Variant) => unknown[]): Screws {
    const sorted = screwsMap();
    for (const [key, lengths] of sortedByKey(stocked.items(), screwOrder)) {
        const byLength = lengthsMap();
        for (const [length, variants] of lengths.items().sort(([a], [b]) => compareLengths(a, b))) {
            byLength.set(length, variantsMap(sortedByKey(variants.items(), ([variant]) => variantKey(variant))));
        }
        sorted.set(key, byLength);
    }
    return sorted;
}

function stockedScrews(): Screws {
    const stocked = screwsMap();
    for (const part of SNAPSHOT.parts) {
        if (!part.name.includes(" Bolt (")) continue;
        const vendor = vendorOf(part);
        if (vendor === "MCMASTER" || Object.values(STORES).includes(vendor)) continue;
        for (const record of part.records) {
            const match = SCREW.exec(record.name);
            if (!match) throw new Error(record.name);
            const [, size, length, head, finishText] = match as unknown as [string, string, string, string, string];
            const [material, finish] = parseFinish(finishText);
            const key = [vendor, SIZES_BY_NAME[size]!.id, HEAD_CODES[head]!];
            const variants = stocked.setDefault(key, lengthsMap).setDefault(parseInches(length), () => variantsMap());
            variants.set(new Variant(finish), new Stock(record.partNumber, productPage(vendor, record.partNumber) ?? record.url ?? null, material));
        }
    }
    for (const [key, lengths] of storeScrews()) stocked.set(key, lengths);
    for (const [key, lengths] of mcmasterInchScrews()) stocked.set(key, lengths);
    const ultraLow = new Stock("WCP-0034", productPage("WCP", "WCP-0034"));
    stocked.setDefault(["WCP", "NO_10_32", "ULTRA_LOW"], lengthsMap).set(new Fraction(3, 8), variantsMap([[STANDARD, ultraLow]]));
    for (const lengths of stocked.values()) {
        for (const variants of lengths.values()) {
            // Where a length is only sold fully threaded, that's its standard
            for (const variant of variants.keys().filter((each) => each.fullThread)) {
                if (!variants.has(new Variant(variant.finish))) {
                    const stock = variants.get(variant)!;
                    variants.delete(variant);
                    variants.set(new Variant(variant.finish), stock);
                }
            }
        }
    }
    addGenericScrews(stocked);
    return sortedScrews(stocked, variantOrder);
}

// Generic's screws' finishes whether or not a vendor sells them, in both programs
export const GENERIC_SCREW_FINISHES = ["BLACK", "STAINLESS"];

/**
 * Generic's: in each size and head, every length anyone makes in every finish anyone makes any in, and fully threaded
 * too where someone sells it both ways.
 */
function addGenericScrews(stocked: Screws): void {
    const vendors = stocked.items();
    const finishes = new KeyMap<Key, Set<string>>(keyOf);
    for (const [[, size, head], lengths] of vendors) {
        const made = finishes.setDefault([size!, head!], () => new Set(GENERIC_SCREW_FINISHES));
        for (const variants of lengths.values()) for (const variant of variants.keys()) made.add(variant.finish);
    }
    for (const [[, size, head], lengths] of vendors) {
        const generic = stocked.setDefault(["GENERIC", size!, head!], lengthsMap);
        for (const [length, variants] of lengths) {
            const offered = generic.setDefault(length, () => variantsMap());
            for (const variant of [...[...finishes.get([size!, head!])!].map((finish) => new Variant(finish)), ...variants.keys()]) {
                offered.setDefault(variant, () => genericStock(variant.finish, variant.fullThread));
            }
        }
    }
}

export const SNAPSHOT = readJson(SNAPSHOT_PATH);
let screws = stockedScrews();

// FTC's metric screws: McMaster-Carr's (vendor/mcmaster-metric.json, transcribed from its tables), goBILDA's and REV's
// (from their stores and models; see docs/featurescripts/ftc-fasteners.md), and AndyMark's (its store, as for FRC)

export const MCMASTER_METRIC = readJson(join(FOLDER, "vendor", "mcmaster-metric.json"));
export const STAINLESS = MATERIALS["Stainless Steel"]!;

/**
 * The supply a team orders: the small pack, imported or United States origin, cheapest by the piece; a large pack only
 * where there's no small one.
 */
function mcmasterSupply(supplies: any[]): any {
    const small = supplies.filter((supply) => supply.pack.startsWith("SMALL"));
    const candidates = small.length ? small : supplies;
    let best = candidates[0];
    for (const supply of candidates) if (supply.price / supply.quantity < best.price / best.quantity) best = supply;
    return best;
}

function mcmasterStock(supplies: any[], finish: string, fullThread = false): Stock {
    const partNumber = mcmasterSupply(supplies).partNumber;
    return new Stock(partNumber, mcmasterUrl(partNumber), FINISH_MATERIALS[finish] ?? STEEL, fullThread);
}

/**
 * Where a length comes both ways, partly threaded is its standard and fully threaded a variant, as McMaster-Carr's FRC
 * screws are.
 */
function mcmasterScrews(): Screws {
    const result = screwsMap();
    for (const [head, sizes] of Object.entries<any>(MCMASTER_METRIC.screws)) {
        for (const [size, finishes] of Object.entries<any>(sizes)) {
            for (const finish of ScrewFinish.values) {
                const rows = new Map<number, Map<string, any[]>>();
                for (const row of (finishes[finish] ?? { lengths: [] }).lengths) {
                    if (!rows.has(row.length)) rows.set(row.length, new Map());
                    rows.get(row.length)!.set(row.threading, row.supplies);
                }
                for (const [length, threadings] of rows) {
                    const variants = result.setDefault(["MCMASTER", size, head], lengthsMap).setDefault(new Millimeters(length), () => variantsMap());
                    if (threadings.size === 2) {
                        variants.set(new Variant(finish), mcmasterStock(threadings.get("PARTIAL")!, finish));
                        variants.set(new Variant(finish, true), mcmasterStock(threadings.get("FULL")!, finish, true));
                    } else {
                        const [[threading, supplies]] = [...threadings] as [[string, any[]]];
                        variants.set(new Variant(finish), mcmasterStock(supplies, finish, threading === "FULL"));
                    }
                }
            }
        }
    }
    return result;
}

// goBILDA's are zinc-plated steel, sold by the SKU of their series, size and length, like 2800-0004-0010; threaded their
// whole length but for its 75 mm socket head
const GOBILDA_SCREWS: [Key, [string, number[]]][] = [
    [["M4", "SOCKET"], ["2800-0004", [5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 25, 30, 35, 40, 45, 50, 55, 60, 75]]],
    [["M4", "BUTTON"], ["2802-0004", [5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 30, 35, 40, 45, 50, 55, 60]]],
    [["M4", "HEX"], ["2813-0004", [8, 10, 12, 16]]],
    [["M3", "SOCKET"], ["2800-0003", [6, 8, 10, 12]]]
];
// REV's are zinc-plated steel, threaded their whole length
export const REV_STORE = "https://www.revrobotics.com";
const REV_SCREWS: [Key, [number, string][]][] = [
    [
        ["M3", "HEX"],
        [[6, "REV-41-1713"], [8, "REV-41-1359"], [10, "REV-41-1123"], [16, "REV-41-1360"], [20, "REV-41-1124"], [25, "REV-41-1715"], [35, "REV-41-1125"]]
    ]
];
const REV_SCREW_PAGES: Record<string, string> = { HEX: "/M3-Hex-Cap-Screws/" };

function gobildaScrews(): Screws {
    const result = screwsMap();
    for (const [[size, head], [series, lengths]] of GOBILDA_SCREWS) {
        const byLength = lengthsMap();
        for (const length of lengths) {
            byLength.set(
                new Millimeters(length),
                variantsMap([[new Variant("ZINC_PLATED"), storeStock("GOBILDA", `${series}-${String(length).padStart(4, "0")}`, STEEL, length <= 60)]])
            );
        }
        result.set(["GOBILDA", size!, head!], byLength);
    }
    return result;
}

function revScrews(): Screws {
    const result = screwsMap();
    for (const [[size, head], parts] of REV_SCREWS) {
        const byLength = lengthsMap();
        for (const [length, part] of parts) {
            byLength.set(new Millimeters(length), variantsMap([[new Variant("ZINC_PLATED"), new Stock(part, REV_STORE + REV_SCREW_PAGES[head!], STEEL, true)]]));
        }
        result.set(["REV", size!, head!], byLength);
    }
    return result;
}

// `M4-0.7 x 10 mm Socket Head Cap Screw`, `M3-0.5 x 5 mm Zinc Flat Head Cap Screw with Nylon Patch`
const METRIC_STORE_SCREW =
    /^(?<size>M[34])-0\.[57] x (?<length>\d+) mm (?:Zinc |Black Oxide )?(?<head>Button Head Cap Screw|Socket Head Cap Screw|Flat Head Cap Screw)(?: Black Oxide)?(?<patch> with (?:Nylon )?(?:Thread (?:Lock )?)?Patch)?$/;
// AndyMark's finish where it isn't zinc plating, which its titles leave out; its M4 flat heads take a Phillips driver
const ANDYMARK_FINISHES: Record<string, string> = { "am-1251": "BLACK", "am-1441": "BLACK", "am-1379": "STAINLESS", "am-1659": "STAINLESS" };
const ANDYMARK_PHILLIPS = new Set(["am-1788", "am-1789"]);

/** AndyMark's metric screws, as `storeScrew` reads its imperial ones. */
export function metricStoreScrew(product: any): StoreScrew | null {
    if (product.store !== "andymark.com" || ANDYMARK_PHILLIPS.has(product.sku)) return null;
    const match = METRIC_STORE_SCREW.exec(product.title);
    if (match === null) return null;
    const groups = match.groups!;
    const finish = ANDYMARK_FINISHES[product.sku] ?? "ZINC_PLATED";
    return {
        key: ["ANDYMARK", groups.size!, STORE_HEADS[groups.head!]!],
        length: new Millimeters(Number(groups.length)),
        variant: new Variant(finish),
        hasPatch: Boolean(groups.patch),
        stock: new Stock(product.sku, product.url, FINISH_MATERIALS[finish] ?? STEEL)
    };
}

function andymarkMetricScrews(): Screws {
    return chooseStoreScrews(metricStoreScrew);
}

// Finishes in the order FTC's studios list them, cheapest first (docs/featurescripts/ftc-fasteners.md): McMaster-Carr's stainless
// socket and button heads cost no more than its others, and its zinc-plated nuts and washers least
export const METRIC_SCREW_FINISHES = ["STAINLESS", "ZINC_PLATED", "BLACK"];
export const METRIC_FINISHES = ["ZINC_PLATED", "STAINLESS", "BLACK"];

function metricScrews(): Screws {
    const stocked = screwsMap();
    for (const each of [mcmasterScrews(), gobildaScrews(), revScrews(), andymarkMetricScrews()]) {
        for (const [key, lengths] of each) stocked.set(key, lengths);
    }
    addGenericScrews(stocked);
    return sortedScrews(stocked, (variant) => [indexOf(METRIC_SCREW_FINISHES, variant.finish), variant.fullThread]);
}

export const METRIC_SCREWS = metricScrews();
for (const [key, lengths] of METRIC_SCREWS) screws.set(key, lengths);
export const SCREWS = screws;

function uniqueLengths(lengths: Iterable<Length>): Length[] {
    return [...new Map([...lengths].map((length) => [String(length), length])).values()].sort(compareLengths);
}

// Imperial lengths first, as they were before FTC's
export const LENGTHS: Length[] = [
    ...uniqueLengths(SCREWS.items().filter(([key]) => IMPERIAL.has(key[1]!)).flatMap(([, lengths]) => lengths.keys())),
    ...uniqueLengths(METRIC_SCREWS.values().flatMap((lengths) => lengths.keys()))
];

/** Whether a length is sold both partly and fully threaded in a finish, so the studio asks which. */
export function hasFullThreadChoice(variants: Variants, finish: string): boolean {
    return variants.has(new Variant(finish)) && variants.has(new Variant(finish, true));
}

/** e.g. IN_0_375 for 3/8 in, IN_1_25 for 1-1/4 in, MM_10 for 10 mm */
export function lengthId(length: Length): string {
    if (length instanceof Millimeters) return `MM_${length.value}`;
    return "IN_" + pyFormatG(length.toNumber()).replaceAll(".", "_");
}

export function lengthMeters(length: Length): number {
    return pyRound(length instanceof Millimeters ? length.value / 1000 : length.toNumber() * INCH, 9);
}

/** e.g. 3/8 in, 1-1/4 in, or 10 mm */
export function lengthName(length: Length): string {
    if (length instanceof Millimeters) return `${length.value} mm`;
    const [whole, part] = length.divmodOne();
    if (part.equals(0)) return `${whole} in`;
    if (whole === 0n) return `${part} in`;
    return `${whole}-${part} in`;
}

export const ScrewLength = new Enum(
    "ScrewLength",
    LENGTHS.map(lengthId),
    Object.fromEntries(LENGTHS.map((length) => [lengthId(length), lengthName(length)]))
);

// Nuts: FRC's McMaster-Carr's and the other vendors' (`INCH_VENDOR_NUTS`), and Generic's of the same

export const NutType = new Enum("NutType", ["NYLOCK", "THIN_NYLOCK", "HEX", "THIN_HEX", "SQUARE"], {
    NYLOCK: "Nylock",
    THIN_NYLOCK: "Thin nylock",
    HEX: "Hex",
    THIN_HEX: "Thin hex",
    SQUARE: "Square"
});
type Measure = number | Fraction;
export const measure = (value: Measure | string): number =>
    value instanceof Fraction ? value.toNumber() : typeof value === "string" ? Number(value) : value;

export class Nut {
    constructor(
        /** A square nut's width */
        readonly acrossFlats: Measure,
        readonly height: Measure,
        /** A nylock's: its hex's height, under the dome holding its nylon insert, and the insert's bore */
        readonly hexHeight: Measure | null = null,
        readonly insertDiameter: number | null = null,
        readonly unit = "in"
    ) {}
}

/**
 * A nylock with no McMaster-Carr model measured, in the proportions of the measured ones: a dome a sixth of its height,
 * and an insert 0.61 of its width across.
 */
function nylock(acrossFlats: number, height: number): Nut {
    return new Nut(acrossFlats, height, (height * 5) / 6, 0.61 * acrossFlats);
}

const F = (numerator: number, denominator: number): Fraction => new Fraction(numerator, denominator);

// As McMaster-Carr lists them, and nylocks with a Fraction measured from its models. A thin hex nut below 1/4-20 is its
// narrow one, thinner and narrower than a hex nut.
export const NUT_DIMENSIONS: Record<string, Record<string, Nut>> = {
    NO_4_40: {
        NYLOCK: nylock(0.25, 0.141),
        THIN_NYLOCK: nylock(0.25, 0.109),
        HEX: new Nut(0.25, 0.094),
        THIN_HEX: new Nut(F(3, 16), F(1, 16)),
        SQUARE: new Nut(F(1, 4), F(3, 32))
    },
    NO_6_32: {
        NYLOCK: new Nut(F(5, 16), F(11, 64), F(55, 384), 0.183127),
        THIN_NYLOCK: new Nut(F(5, 16), F(1, 8), F(5, 48), 0.190939),
        HEX: new Nut(F(5, 16), F(7, 64)),
        THIN_HEX: new Nut(F(1, 4), F(3, 32)),
        SQUARE: new Nut(F(5, 16), F(7, 64))
    },
    NO_8_32: {
        NYLOCK: nylock(0.34375, 0.234375),
        THIN_NYLOCK: nylock(0.34375, 0.171875),
        HEX: new Nut(0.34375, 0.125),
        THIN_HEX: new Nut(F(5, 16), F(7, 64)),
        SQUARE: new Nut(0.34375, 0.125)
    },
    NO_10_32: {
        NYLOCK: new Nut(F(3, 8), F(15, 64), F(25, 128), 0.228966),
        THIN_NYLOCK: new Nut(F(3, 8), F(11, 64), F(17, 128), 0.228966),
        HEX: new Nut(F(3, 8), F(1, 8)),
        THIN_HEX: new Nut(F(5, 16), F(7, 64)),
        SQUARE: new Nut(F(3, 8), F(1, 8))
    },
    QUARTER_20: {
        NYLOCK: nylock(0.4375, 0.312),
        THIN_NYLOCK: nylock(0.4375, 0.203),
        HEX: new Nut(0.4375, 0.219),
        THIN_HEX: new Nut(F(7, 16), F(5, 32)),
        SQUARE: new Nut(F(7, 16), F(3, 16))
    }
};

// AndyMark's, REV's and WCP's inch nuts, by the SKU in their stores, all zinc-plated steel, with the dimensions their
// stores give where they aren't McMaster-Carr's. WCP gives none. AndyMark gives its #10-32 jam nut's width alone, which
// is McMaster-Carr's hex nut's, so it takes that one's height.
const INCH_VENDOR_NUTS: [vendor: string, size: string, type: string, sku: string, dimensions?: Nut][] = [
    ["REV", "NO_10_32", "THIN_NYLOCK", "REV-29-1016-PK100"],
    ["WCP", "NO_8_32", "THIN_NYLOCK", "WCP-0325"],
    ["WCP", "NO_10_32", "THIN_NYLOCK", "WCP-0326"],
    ["ANDYMARK", "NO_4_40", "NYLOCK", "am-1139", nylock(0.25, 0.153)],
    ["ANDYMARK", "NO_6_32", "THIN_NYLOCK", "am-1419", nylock(0.3125, 0.14)],
    ["ANDYMARK", "NO_10_32", "NYLOCK", "am-1042", nylock(0.375, 0.249)],
    ["ANDYMARK", "NO_10_32", "THIN_NYLOCK", "am-1063", nylock(0.375, 0.187)],
    ["ANDYMARK", "NO_10_32", "THIN_HEX", "am-1612", new Nut(F(3, 8), F(1, 8))],
    ["ANDYMARK", "QUARTER_20", "NYLOCK", "am-1015"],
    ["ANDYMARK", "QUARTER_20", "THIN_NYLOCK", "am-1102", nylock(0.4375, 0.218)],
    ["ANDYMARK", "QUARTER_20", "HEX", "am-1487"]
];
const INCH_VENDOR_NUT_DIMENSIONS = new KeyMap<Key, Nut>(
    keyOf,
    INCH_VENDOR_NUTS.flatMap(([vendor, size, type, , dimensions]): [Key, Nut][] => (dimensions ? [[[vendor, size, type], dimensions]] : []))
);

/** A store's product by its SKU. */
function storeStock(vendor: string, sku: string, material: Material = STEEL, fullThread = false): Stock {
    const url = productPage(vendor, sku);
    if (!url) throw new Error(`${vendor}'s store doesn't list ${sku}.`);
    return new Stock(sku, url, material, fullThread);
}

// Nuts come in finishes, FRC's in zinc plating alone
export const NutFinish = new Enum("NutFinish", ["ZINC_PLATED", "STAINLESS", "BLACK"], FINISH_NAMES);
export const FRC_NUT_FINISH = "ZINC_PLATED";

const nutsMap = (entries: Iterable<[Key, Stock]> = []): KeyMap<Key, Stock> => new KeyMap(keyOf, entries);

/** Generic's: every nut anyone makes, in each finish they make it in. */
function addGenericNuts(stocked: KeyMap<Key, Stock>): void {
    for (const [, size, type, finish] of stocked.keys()) stocked.set(["GENERIC", size!, type!, finish!], genericStock(finish!));
}

function stockedNuts(): KeyMap<Key, Stock> {
    const stocked = nutsMap();
    for (const [type, sizes] of Object.entries<any>(MCMASTER_INCH.nuts)) {
        for (const [size, partNumber] of Object.entries<string>(sizes)) stocked.set(["MCMASTER", size, type, FRC_NUT_FINISH], mcmasterPart(partNumber));
    }
    for (const [vendor, size, type, sku] of INCH_VENDOR_NUTS) stocked.set([vendor, size, type, FRC_NUT_FINISH], storeStock(vendor, sku));
    addGenericNuts(stocked);
    const have = new Set(stocked.keys().map(([, size, type]) => keyOf([size, type])));
    const need = new Set(Object.entries(NUT_DIMENSIONS).flatMap(([size, types]) => Object.keys(types).map((type) => keyOf([size, type]))));
    if (have.size !== need.size || [...have].some((key) => !need.has(key))) throw new Error("Every nut needs its dimensions");
    return nutsMap(
        sortedByKey(stocked.items(), ([[vendor, size, type]]) => [
            indexOf(FastenerVendor.values, vendor!),
            indexOf(FastenerSize.values, size!),
            indexOf(NutType.values, type!)
        ])
    );
}

let nuts = stockedNuts();

// FTC's metric nuts, in millimeters, by vendor, size, and type, since their vendors' differ: McMaster-Carr's from its
// tables and its models of 90591A255 and 94645A101, goBILDA's and REV's from theirs, and Generic's and AndyMark's as
// McMaster-Carr's and REV's of the same type (AndyMark publishes no models), or the one vendor's making it. An M3 nylock
// is REV's REV-41-1361.
const M3_NYLOCK = new Nut(5.5, 4, 3.33, 3.35, "mm");
const M4_NYLOCK = new Nut(7, 5, 4.17, 5.05, "mm");
export const METRIC_NUT_DIMENSIONS = new KeyMap<Key, Nut>(keyOf, [
    [["GENERIC", "M3", "NYLOCK"], M3_NYLOCK],
    [["GENERIC", "M4", "NYLOCK"], M4_NYLOCK],
    [["GENERIC", "M3", "HEX"], new Nut(5.5, 2.4, null, null, "mm")],
    [["GENERIC", "M4", "HEX"], new Nut(7, 3.2, null, null, "mm")],
    [["GENERIC", "M3", "THIN_HEX"], new Nut(5.5, 1.8, null, null, "mm")],
    [["GENERIC", "M4", "SQUARE"], new Nut(7, 3, null, null, "mm")],
    [["MCMASTER", "M3", "NYLOCK"], M3_NYLOCK],
    [["MCMASTER", "M4", "NYLOCK"], M4_NYLOCK],
    [["MCMASTER", "M3", "HEX"], new Nut(5.5, 2.4, null, null, "mm")],
    [["MCMASTER", "M4", "HEX"], new Nut(7, 3.2, null, null, "mm")],
    [["GOBILDA", "M4", "NYLOCK"], new Nut(7, 4.85, 4.04, 4.37, "mm")],
    [["GOBILDA", "M4", "HEX"], new Nut(7, 2.75, null, null, "mm")],
    [["GOBILDA", "M4", "SQUARE"], new Nut(7, 3, null, null, "mm")],
    [["REV", "M3", "NYLOCK"], M3_NYLOCK],
    [["REV", "M3", "HEX"], new Nut(5.5, 2.4, null, null, "mm")],
    [["ANDYMARK", "M3", "NYLOCK"], M3_NYLOCK],
    [["ANDYMARK", "M4", "NYLOCK"], M4_NYLOCK]
]);
const GOBILDA_NUTS: [Key, string][] = [
    [["M4", "NYLOCK"], "2812-0004-0007"],
    [["M4", "HEX"], "2811-0004-0007"],
    [["M4", "SQUARE"], "2803-0007-0007"]
];
const REV_NUTS: [Key, string][] = [
    [["M3", "NYLOCK"], "REV-41-1361"],
    [["M3", "HEX"], "REV-41-1126"]
];
const ANDYMARK_NUTS: [Key, [string, string]][] = [
    [["M3", "NYLOCK"], ["am-1023", "m3-0-5-nylock-nut"]],
    [["M4", "NYLOCK"], ["am-1435", "m4-0-7-nylock-nut"]]
];

export function nutDimensions(vendor: string, size: string, type: string): Nut {
    if (METRIC.has(size)) return METRIC_NUT_DIMENSIONS.get([vendor, size, type])!;
    return INCH_VENDOR_NUT_DIMENSIONS.get([vendor, size, type]) ?? NUT_DIMENSIONS[size]![type]!;
}

function metricNuts(): KeyMap<Key, Stock> {
    const stocked = nutsMap();
    for (const [type, sizes] of Object.entries<any>(MCMASTER_METRIC.nuts)) {
        for (const [size, finishes] of Object.entries<any>(sizes)) {
            for (const finish of METRIC_FINISHES) stocked.set(["MCMASTER", size, type, finish], mcmasterStock(finishes[finish], finish));
        }
    }
    for (const [[size, type], part] of GOBILDA_NUTS) stocked.set(["GOBILDA", size!, type!, "ZINC_PLATED"], storeStock("GOBILDA", part));
    for (const [[size, type], part] of REV_NUTS) stocked.set(["REV", size!, type!, "ZINC_PLATED"], new Stock(part, REV_STORE + "/M3-Nuts/"));
    for (const [[size, type], [part, handle]] of ANDYMARK_NUTS) {
        stocked.set(["ANDYMARK", size!, type!, "ZINC_PLATED"], new Stock(part, `https://andymark.com/products/${handle}`));
    }
    // A released option, which no vendor here sells now
    stocked.set(["GENERIC", "M3", "THIN_HEX", "ZINC_PLATED"], genericStock("ZINC_PLATED"));
    addGenericNuts(stocked);
    const have = new Set(stocked.keys().map((key) => keyOf(key.slice(0, 3))));
    const need = new Set(METRIC_NUT_DIMENSIONS.keys().map(keyOf));
    if (have.size !== need.size || [...have].some((key) => !need.has(key))) throw new Error("Every nut needs its dimensions");
    return nutsMap(
        sortedByKey(stocked.items(), ([[vendor, size, type, finish]]) => [
            indexOf(FastenerVendor.values, vendor!),
            indexOf(FastenerSize.values, size!),
            indexOf(NutType.values, type!),
            indexOf(METRIC_FINISHES, finish!)
        ])
    );
}

export const METRIC_NUTS = metricNuts();
for (const [key, stock] of METRIC_NUTS) nuts.set(key, stock);
export const NUTS = nuts;

// Washers, like `#10 Washer (7/16" OD, 0.03" WD, Stainless Steel, Black Oxide)` or AndyMark's
// `0.281" Washer (1" OD, 0.062" WD, Steel, Zink Finish)`; Generic's are SAE flat and every other one made in a size, in
// black and each finish it's made in

export class Washer {
    constructor(
        readonly innerDiameter: number,
        readonly outerDiameter: Fraction,
        readonly thickness: string,
        readonly stock: Stock = new Stock(),
        readonly unit = "in"
    ) {}

    /** e.g. OD_7_16_X_0_03, for 7/16 in OD and 0.03 in thick, or MM_9_X_0_9 */
    get type(): string {
        if (this.unit === "mm") return `MM_${pyFormatG(this.outerDiameter.toNumber())}_X_${this.thickness}`.replaceAll(".", "_");
        return washerType(this.outerDiameter, this.thickness);
    }

    /** e.g. 7/16 in OD x 0.03 in, or 9 mm OD x 0.9 mm */
    get typeName(): string {
        if (this.unit === "mm") return `${pyFormatG(this.outerDiameter.toNumber())} mm OD x ${this.thickness} mm`;
        return washerTypeName(this.outerDiameter, this.thickness);
    }
}

// SAE flat washers' inner diameters, which FRCDesign's records leave out
export const WASHER_INNER_DIAMETERS: Record<string, number> = {
    NO_4_40: 0.125,
    NO_6_32: 0.156,
    NO_8_32: 0.188,
    NO_10_32: 0.219,
    QUARTER_20: 0.281
};
export const GENERIC_WASHERS: [string, [string, string]][] = [
    ["NO_4_40", ["5/16", "0.032"]],
    ["NO_6_32", ["3/8", "0.049"]],
    ["NO_8_32", ["7/16", "0.049"]],
    ["NO_10_32", ["1/2", "0.049"]],
    ["QUARTER_20", ["5/8", "0.065"]]
];
const WASHER = /^(#\d+|[\d/.-]+"(?: ID)?) Washer \(([\d/.]+)" OD, ([\d.]+)" WD, ([^)]*)\)/;
// The sizes that fit a screw; AndyMark's bores, like `0.281"`, are stated
const WASHER_SIZES: Record<string, string> = {
    "#4": "NO_4_40",
    "#6": "NO_6_32",
    "#8": "NO_8_32",
    "#10": "NO_10_32",
    '1/4" ID': "QUARTER_20",
    '0.252"': "QUARTER_20",
    '0.281"': "QUARTER_20"
};
// FRCDesign's record names am-1027 by its outer diameter; its configuration option says its bore is 0.281 in
const WASHER_NAMES: Record<string, string> = { "am-1027": '0.281" Washer (0.625" OD, 0.063" WD, Steel, Zink Finish)' };

/** e.g. OD_7_16_X_0_03, for 7/16 in OD and 0.03 in thick. */
export function washerType(outerDiameter: Fraction, thickness: string): string {
    return `OD_${outerDiameter}_X_${thickness}`.replaceAll("/", "_").replaceAll(".", "_");
}

/** e.g. 7/16 in OD x 0.03 in */
export function washerTypeName(outerDiameter: Fraction, thickness: string): string {
    return `${lengthName(outerDiameter)} OD x ${thickness} in`;
}

const washersMap = (entries: Iterable<[Key, Washer]> = []): KeyMap<Key, Washer> => new KeyMap(keyOf, entries);

function washerOrder(finishes: string[]) {
    return ([[vendor, size, , finish], washer]: [Key, Washer]): unknown[] => [
        indexOf(FastenerVendor.values, vendor!),
        indexOf(FastenerSize.values, size!),
        washer.outerDiameter,
        Number(washer.thickness),
        indexOf(finishes, finish!)
    ];
}

/** By vendor, size, type, and finish. */
function washers(): KeyMap<Key, Washer> {
    const result = washersMap();
    for (const [size, [outer, thickness]] of GENERIC_WASHERS) {
        const od = Fraction.from(outer);
        result.set(["GENERIC", size, washerType(od, thickness), STANDARD_FINISH], new Washer(WASHER_INNER_DIAMETERS[size]!, od, thickness));
    }
    for (const part of SNAPSHOT.parts) {
        if (!part.name.includes("Washer")) continue;
        const vendor = vendorOf(part);
        for (const record of part.records) {
            const name = WASHER_NAMES[record.partNumber] ?? record.name;
            const match = WASHER.exec(name);
            if (!match) throw new Error(name);
            const [, sizeName, outer, thickness, finishText] = match as unknown as [string, string, string, string, string];
            if (!(sizeName in WASHER_SIZES)) continue;
            const [material, finish] = parseFinish(finishText);
            const size = WASHER_SIZES[sizeName]!;
            const inner = sizeName.endsWith('"') ? Number(sizeName.slice(0, -1)) : WASHER_INNER_DIAMETERS[size]!;
            const od = parseInches(outer);
            result.set(
                [vendor, size, washerType(od, thickness), finish],
                new Washer(inner, od, thickness, new Stock(record.partNumber, record.url ?? null, material))
            );
        }
    }
    // Generic: every washer anyone makes in a size too, with the size's SAE bore, in the standard finish and theirs
    for (const [[vendor, size, type, finish], washer] of result.items()) {
        if (vendor === "GENERIC") continue;
        for (const each of [STANDARD_FINISH, finish!]) {
            result.setDefault(
                ["GENERIC", size!, type!, each],
                () => new Washer(WASHER_INNER_DIAMETERS[size!]!, washer.outerDiameter, washer.thickness, genericStock(each))
            );
        }
    }
    return washersMap(sortedByKey(result.items(), washerOrder(FINISH_ORDER)));
}

let allWashers = washers();
const FRC_WASHERS = allWashers;

// FTC's metric washers, in millimeters: general purpose ones, Generic's ISO 7089 in its first finish and every one a
// vendor makes, with ISO 7089's bore, McMaster-Carr's from its tables, goBILDA's from its models, and REV's taken as standard (it publishes no dimensions)
export const GENERIC_METRIC_WASHERS: [string, [number, number, string]][] = [
    ["M3", [3.2, 7, "0.5"]],
    ["M4", [4.3, 9, "0.8"]]
];
const GOBILDA_WASHERS: [string, [number, number, string]][] = [
    ["2801-0004-0008", [4, 8, "1"]],
    ["2801-0004-0011", [4.15, 10.9, "1.5"]]
];

function metricWasher([inner, outer, thickness]: [number, number, string], stock: Stock = new Stock()): Washer {
    return new Washer(inner, Fraction.from(String(outer)), thickness, stock, "mm");
}

function metricWashers(): KeyMap<Key, Washer> {
    const result = washersMap();
    const add = (vendor: string, size: string, finish: string, washer: Washer): void => {
        result.set([vendor, size, washer.type, finish], washer);
    };
    for (const [size, dimensions] of GENERIC_METRIC_WASHERS) add("GENERIC", size, METRIC_FINISHES[0]!, metricWasher(dimensions));
    for (const [size, washer] of Object.entries<any>(MCMASTER_METRIC.washers)) {
        const dimensions = washer.dimensions;
        const shape: [number, number, string] = [dimensions.innerDiameter, dimensions.outerDiameter, pyFormatG(dimensions.thickness)];
        for (const finish of METRIC_FINISHES) add("MCMASTER", size, finish, metricWasher(shape, mcmasterStock(washer[finish], finish)));
    }
    for (const [part, shape] of GOBILDA_WASHERS) add("GOBILDA", "M4", "ZINC_PLATED", metricWasher(shape, storeStock("GOBILDA", part)));
    add("REV", "M3", "STAINLESS", metricWasher([3.2, 7, "0.5"], new Stock("REV-41-2886", REV_STORE + "/rev-41-2886/", STAINLESS)));
    const bores = Object.fromEntries(GENERIC_METRIC_WASHERS.map(([size, [bore]]) => [size, bore]));
    for (const [[, size, type, finish], washer] of result.items()) {
        result.setDefault(
            ["GENERIC", size!, type!, finish!],
            () => new Washer(bores[size!]!, washer.outerDiameter, washer.thickness, genericStock(finish!), "mm")
        );
    }
    return washersMap(sortedByKey(result.items(), washerOrder(METRIC_FINISHES)));
}

export const METRIC_WASHERS = metricWashers();
// Imperial types first, as they were before FTC's
const byDiameterAndThickness = (washer: Washer): unknown[] => [washer.outerDiameter, Number(washer.thickness)];
const WASHER_TYPES = new Map<string, string>();
for (const washer of [...sortedByKey(FRC_WASHERS.values(), byDiameterAndThickness), ...sortedByKey(METRIC_WASHERS.values(), byDiameterAndThickness)]) {
    WASHER_TYPES.set(washer.type, washer.typeName);
}
for (const [key, washer] of METRIC_WASHERS) allWashers.set(key, washer);
export const WASHERS = allWashers;
export const WasherType = new Enum("WasherType", [...WASHER_TYPES.keys()], Object.fromEntries(WASHER_TYPES));

// Retainers: e-clips and retaining rings, named for the shaft each goes on

// E-clips: FRC's are FRCDesign's E-Clip's (in its Shaft & Bearing Accessories document),
// in each of its flat sizes and vendors, measured from the models it's made of, McMaster-Carr's; FTC's are the ones goBILDA's
// REX shafts come with (docs/featurescripts/ftc-fasteners.md)

export class EClip {
    constructor(
        readonly outerDiameter: number,
        /** Across its prongs, where it sits in its groove */
        readonly innerDiameter: number,
        /** Across the pockets between its prongs */
        readonly pocketDiameter: number,
        readonly thickness: number,
        /** Of its pockets' corners */
        readonly fillet: number,
        /** Of its prongs' corners, or 0 where they're sharp */
        readonly prongFillet: number,
        /** Half the angle its middle prong spans */
        readonly prongAngle: number,
        /** Each side of its opening's, from its centerline */
        readonly openingAngle: number,
        /** How wide it opens where it meets `innerDiameter`, of it */
        readonly opening: number,
        /** How far its pockets stop short of square to its centerline */
        readonly pocketAngle = 0,
        /** Of its ends' corners, where they aren't `fillet` */
        readonly endFillet: number | null = null,
        readonly unit = "in"
    ) {}
}

/** Its fillets are 0.7 of its thickness, and half that; its middle prong's sides rise 1 in 3. */
function inchEClip(outer: number, inner: number, pocket: number, thickness: number): EClip {
    const fillet = pyRound(0.7 * thickness, 6);
    return new EClip(outer, inner, pocket, thickness, fillet, fillet / 2, 18.434949, 17.347577, 0.8);
}

/** McMaster-Carr's DIN 6799 clips, in the proportions of its model of the 2 mm one. */
function metricEClip(outer: number, inner: number, pocket: number, thickness: number): EClip {
    return new EClip(outer, inner, pocket, thickness, pyRound(0.6 * thickness, 6), 0, 20.704811, 13.942784, 0.75, 0, null, "mm");
}

export const E_CLIPS: Record<string, EClip> = {
    MM_2: metricEClip(2.9, 1.01, 2.01808, 0.3),
    IN_3_16: inchEClip(0.335, 0.145, 0.247742, 0.025),
    IN_3_8: inchEClip(0.66, 0.3, 0.495484, 0.035),
    IN_1_2: inchEClip(0.8, 0.392, 0.615226, 0.042)
};

// FTC's, for goBILDA's grooves of 6 mm on its 8 mm REX and 9 mm on its 12 mm. goBILDA's, and Generic's, are measured from
// its models of its shafts; McMaster-Carr's, from its table's outside diameter and thickness and DIN 6799's inside diameter
function mcmasterRexEClip(outer: number, inner: number, thickness: number): EClip {
    const two = E_CLIPS.MM_2!;
    const reach = (two.pocketDiameter - two.innerDiameter) / (two.outerDiameter - two.innerDiameter);
    return metricEClip(outer, inner, pyRound(inner + reach * (outer - inner), 4), thickness);
}

const GOBILDA_E_CLIPS: [string, EClip][] = [
    ["MM_8", new EClip(12.3, 6, 8.8052, 0.7, 0.42, 0, 20.7058, 38.5, 0.6926, 0, 0.6393, "mm")],
    ["MM_12", new EClip(18, 9.1, 14.2, 1, 0.8, 0.5, 16.9998, 16.2496, 0.90336, -17.0175, null, "mm")]
];
export const METRIC_E_CLIPS = new KeyMap<Key, EClip>(keyOf, [
    ...["GENERIC", "GOBILDA"].flatMap((vendor) => GOBILDA_E_CLIPS.map(([size, clip]): [Key, EClip] => [[vendor, size], clip])),
    [["MCMASTER", "MM_8"], mcmasterRexEClip(11.8, 5.26, 0.7)]
]);
export const METRIC_E_CLIP_SIZES = new Set(METRIC_E_CLIPS.keys().map(([, size]) => size!));

export function eClipDimensions(vendor: string, size: string): EClip {
    return METRIC_E_CLIP_SIZES.has(size) ? METRIC_E_CLIPS.get([vendor, size])! : E_CLIPS[size]!;
}

// Retaining rings: FRCDesign's External Retaining Ring's (in the same document), measured from the models it's made of,
// McMaster-Carr's

export class RetainingRing {
    constructor(
        /** Where it sits in its groove */
        readonly innerDiameter: number,
        /** Its rim's, about a center `rimOffset` from its inner diameter's, away from its gap */
        readonly outerDiameter: number,
        readonly rimOffset: number,
        readonly thickness: number,
        /** How far from the shaft's center its lugs reach */
        readonly lugRadius: number,
        /** Along a lug's top, square to its side of the gap, to its outer side's line */
        readonly lugWidth: number,
        /** Its lugs' outer sides', from the gap's centerline */
        readonly lugAngle: number,
        /** Of its lugs' corners, and where they meet the rim */
        readonly fillet: number,
        /** A hole in the middle of each lug */
        readonly holeDiameter: number,
        /** Each side of its gap's, from its centerline, through the shaft's center */
        readonly gapAngle = 1
    ) {}
}

export const RETAINING_RINGS: Record<string, RetainingRing> = {
    IN_3_8: new RetainingRing(0.338, 0.417172, 0.010414, 0.025, 0.257, 0.066, 19.394359, 0.031, 0.041),
    IN_1_2: new RetainingRing(0.461, 0.56446, 0.01327, 0.035, 0.3385, 0.081, 23.0524, 0.0355, 0.047)
};
export const RetainerType = new Enum("RetainerType", ["E_CLIP", "RETAINING_RING"], { E_CLIP: "E-clip", RETAINING_RING: "Retaining ring" });
export const RETAINER_NAMES: Record<string, string> = { E_CLIP: "E-Clip", RETAINING_RING: "Retaining Ring" };
export const RetainerSize = new Enum("RetainerSize", ["MM_2", "IN_3_16", "IN_3_8", "IN_1_2", "MM_8", "MM_12"], {
    MM_2: "2 mm",
    IN_3_16: "3/16 in",
    IN_3_8: "3/8 in",
    IN_1_2: "1/2 in",
    MM_8: "8 mm",
    MM_12: "12 mm"
});

// As FRCDesign's and McMaster-Carr's are; the table defines its constant
export const CARBON_STEEL = new Material("Carbon Steel", "CARBON_STEEL");

function mcmasterRetainer(part: string): Stock {
    return new Stock(part, mcmasterUrl(part), CARBON_STEEL);
}

function retainer(): Stock {
    return new Stock(null, null, CARBON_STEEL);
}

// By vendor, type, and size. FRCDesign's "FRC Vendor (AM/WCP)" e-clips are WCP's for 2 mm, and AndyMark's for the rest.
// goBILDA sells its e-clips only on its shafts, so they have no part number. Generic has every size
export const RETAINER_STOCK = new KeyMap<Key, Stock>(keyOf, [
    ...RetainerSize.values
        .filter((size) => size in E_CLIPS || METRIC_E_CLIP_SIZES.has(size))
        .map((size): [Key, Stock] => [["GENERIC", "E_CLIP", size], retainer()]),
    [["MCMASTER", "E_CLIP", "MM_2"], mcmasterRetainer("98543A060")],
    [["MCMASTER", "E_CLIP", "IN_3_16"], mcmasterRetainer("97431A280")],
    [["MCMASTER", "E_CLIP", "IN_3_8"], mcmasterRetainer("97431A320")],
    [["MCMASTER", "E_CLIP", "IN_1_2"], mcmasterRetainer("97431A340")],
    [["MCMASTER", "E_CLIP", "MM_8"], mcmasterRetainer("98543A114")],
    [["GOBILDA", "E_CLIP", "MM_8"], retainer()],
    [["GOBILDA", "E_CLIP", "MM_12"], retainer()],
    [["WCP", "E_CLIP", "MM_2"], storeStock("WCP", "WCP-0227", CARBON_STEEL)],
    [["ANDYMARK", "E_CLIP", "IN_1_2"], storeStock("ANDYMARK", "am-0206", CARBON_STEEL)],
    ...Object.keys(RETAINING_RINGS).map((size): [Key, Stock] => [["GENERIC", "RETAINING_RING", size], retainer()]),
    [["MCMASTER", "RETAINING_RING", "IN_3_8"], mcmasterRetainer("97633A170")],
    [["MCMASTER", "RETAINING_RING", "IN_1_2"], mcmasterRetainer("97633A200")],
    [["WCP", "RETAINING_RING", "IN_3_8"], storeStock("WCP", "WCP-0228", CARBON_STEEL)],
    [["WCP", "RETAINING_RING", "IN_1_2"], storeStock("WCP", "WCP-0229", CARBON_STEEL)]
]);

// Their own, as finishes are, so the feature's dialog offers no vendor without any
export const RetainerVendor = new Enum(
    "RetainerVendor",
    FastenerVendor.values.filter((vendor) => RETAINER_STOCK.keys().some((key) => key[0] === vendor)),
    FastenerVendor.names
);

/** e.g. `1/2 in E-Clip`, or `1/2 in Retaining Ring`. */
export function retainerName(type: string, size: string): string {
    return `${RetainerSize.names![size]} ${RETAINER_NAMES[type]}`;
}

// Rivets: FRC's blind rivets, dome headed or countersunk, aluminum or steel, by diameter and grip range. Dimensions are
// IFI-114's, within 0.02 in of REV's model of its 3/16 in rivets. IFI-114 gives a countersunk head's height only as a
// maximum, which its sharp cone stays under. The body is one diameter past the longest grip, between REV's model (0.85)
// and AndyMark's listed 3/16 in, 0.126 to 0.250 in rivet (1.07)

export class RivetDimensions {
    constructor(
        readonly diameter: Fraction,
        readonly headDiameter: number,
        readonly headHeight: number,
        /** The drill its hole takes, which it fits through */
        readonly holeDiameter: number,
        /** Of the mandrel's stem, whose broken end sits in the head */
        readonly mandrelDiameter: number,
        /** A countersunk head's, at its top */
        readonly countersunkHeadDiameter: number
    ) {}

    /** How deep a countersunk head's cone goes, from its top down to the body. */
    get countersunkHeadHeight(): number {
        return (this.countersunkHeadDiameter - this.diameter.toNumber()) / 2 / Math.tan(((RIVET_COUNTERSINK_ANGLE / 2) * Math.PI) / 180);
    }

    /** What its body stands past its longest grip, to make its tail. */
    get tailAllowance(): number {
        return this.diameter.toNumber();
    }
}

/** A countersunk rivet's, in degrees, as IFI-114's and FRCDesignLib's are. */
export const RIVET_COUNTERSINK_ANGLE = 120;

export const RIVET_SIZES: Record<string, RivetDimensions> = {
    // #30, #20, and #11 drills
    IN_1_8: new RivetDimensions(F(1, 8), 0.25, 0.04, 0.1285, 0.076, 0.22),
    IN_5_32: new RivetDimensions(F(5, 32), 0.312, 0.05, 0.161, 0.095, 0.281),
    IN_3_16: new RivetDimensions(F(3, 16), 0.375, 0.06, 0.191, 0.114, 0.348)
};
const RIVET_DIAMETER_NAMES: Record<string, string> = { IN_1_8: "1/8 in", IN_5_32: "5/32 in", IN_3_16: "3/16 in" };
// The screw whose clearance hole each fits, which is how FRC names a hole
const RIVET_HOLE_NAMES: Record<string, string> = { IN_1_8: "#4", IN_5_32: "#8", IN_3_16: "#10" };
/** e.g. `3/16 in (#10)`. */
export const RivetSize = new Enum(
    "RivetSize",
    Object.keys(RIVET_SIZES),
    Object.fromEntries(Object.keys(RIVET_SIZES).map((id) => [id, `${RIVET_DIAMETER_NAMES[id]} (${RIVET_HOLE_NAMES[id]})`]))
);
export const RivetHead = new Enum("RivetHead", ["DOME", "COUNTERSUNK"], { DOME: "Dome", COUNTERSUNK: "Countersunk" });
export const RivetMaterial = new Enum("RivetMaterial", ["ALUMINUM", "STEEL"], { ALUMINUM: "Aluminum", STEEL: "Steel" });

/** The thickness of what a rivet holds together. */
export class RivetGripRange {
    /** Its option id: a vendor's by its ends, in thousandths. */
    readonly id: string;

    constructor(
        readonly min: Fraction,
        readonly max: Fraction,
        /** Generic's, named in fractions */
        private readonly genericId?: string
    ) {
        const thousandths = (end: Fraction) => String(Math.round(end.toNumber() * 1000)).padStart(3, "0");
        this.id = genericId ?? `GRIP_${thousandths(min)}_${thousandths(max)}`;
    }

    /** Generic's in fractions; a vendor's in thousandths, as vendors write them. */
    get name(): string {
        const end = (value: Fraction) => (this.genericId ? lengthName(value).replace(/ in$/, "") : value.toNumber().toFixed(3));
        return `${end(this.min)} to ${end(this.max)} in`;
    }
}

// Generic's: each past the last's longest, up to its own, and named for it, as IFI-114's dash numbers are
const GENERIC_GRIPS = [
    [F(1, 32), F(1, 8)],
    [F(1, 8), F(3, 16)],
    [F(3, 16), F(1, 4)],
    [F(1, 4), F(3, 8)],
    [F(3, 8), F(1, 2)],
    [F(1, 2), F(5, 8)],
    [F(5, 8), F(3, 4)],
    [F(3, 4), F(7, 8)],
    [F(7, 8), F(1, 1)],
    [F(1, 1), F(9, 8)],
    [F(9, 8), F(5, 4)]
].map(([min, max]) => new RivetGripRange(min!, max!, `GRIP_${max!.numerator}_${max!.denominator}`));

// Each body's material and finish: aluminum is 5052, and steel zinc plated, as FRCDesignLib's are. The mandrel left in
// the head is too little to weigh. The table defines 5052's constant.
export const RIVET_MATERIALS: Record<string, Material> = {
    ALUMINUM: new Material("Aluminum - 5052", "ALUMINUM_5052"),
    STEEL: CARBON_STEEL
};
const RIVET_FINISHES: Record<string, string> = { ALUMINUM: "ALUMINUM", STEEL: "ZINC_PLATED" };

/** A vendor's rivet: its vendor, size, head, material, grip, and stock. */
interface VendorRivet {
    vendor: string;
    size: string;
    head: string;
    material: string;
    grip: RivetGripRange;
    stock: Stock;
}

const RIVET_DIAMETERS: Record<string, string> = { "1/8": "IN_1_8", "5/32": "IN_5_32", "3/16": "IN_3_16" };

// Each store's blind rivets, by title, all dome headed: their grips in thousandths, and a material where the store names
// one. WCP's High Strength (structural) rivets and AndyMark's plastic push rivets are another kind of rivet.
const STORE_RIVETS: Record<string, RegExp> = {
    // `.125" - .250" Grip Length, 3/16" Blind Rivet (Aluminum) (100-Pack)`
    WCP: /^(?<min>\.\d+)" - (?<max>\.\d+)" Grip Length, (?<size>[\d/]+)" Blind Rivet \((?<material>Aluminum) ?\)/,
    // `3/16 in. Diameter 0.126 to 0.25 in. Grip Steel Rivet`, `1/8 in. Diameter 0.251-0.312 in. Grip Steel Rivet`,
    // `3/16 in. Diameter 0.876 - 1 in. Grip Range 1.2 in. Long Aluminum Rivet`
    ANDYMARK:
        /^(?<size>[\d/]+) in\. Diameter (?<min>[\d.]+) ?(?:to|-) ?(?<max>[\d.]+) in\. Grip (?:Range [\d.]+ in\. Long )?(?<material>Aluminum|Steel) Rivet$/,
    // Each variant of `3/16in Rivets`: `3/16in Rivet - 0.126-0.250in Grip Length - 100 Pack`, aluminum per its page
    REV: /^(?<size>[\d/]+)in Rivet - (?<min>[\d.]+)-(?<max>[\d.]+)in Grip Length/
};

/** Each store's rivets in a size the catalog has. */
export function storeRivets(): VendorRivet[] {
    const found = new Map<string, VendorRivet>();
    for (const [vendor, pattern] of Object.entries(STORE_RIVETS)) {
        for (const product of storeSnapshot(vendor).products) {
            for (const variant of product.variants) {
                const title = variant.title === "Default Title" ? product.title : variant.title;
                const groups = pattern.exec(title)?.groups;
                const size = groups && RIVET_DIAMETERS[groups.size!];
                if (!groups || !size || !variant.sku) continue;
                const grip = new RivetGripRange(Fraction.from(groups.min!), Fraction.from(groups.max!));
                const material = groups.material === "Steel" ? "STEEL" : "ALUMINUM";
                const stock = new Stock(variant.sku, product.url, RIVET_MATERIALS[material]);
                const rivet = { vendor, size, head: "DOME", material, grip, stock };
                found.set(keyOf([vendor, size, "DOME", material, grip.id]), rivet);
            }
        }
    }
    return [...found.values()];
}

// McMaster-Carr's, but its aluminum rivets with steel mandrels
function mcmasterRivets(): VendorRivet[] {
    return Object.entries<any>(MCMASTER_INCH.rivets).flatMap(([head, byMaterial]) =>
        Object.entries<any>(byMaterial).flatMap(([material, sizes]) =>
            Object.entries<any>(sizes).flatMap(([size, rows]) =>
                rows.map(({ min, max, partNumber }: any) => ({
                    vendor: "MCMASTER",
                    size,
                    head,
                    material,
                    grip: new RivetGripRange(Fraction.from(min), Fraction.from(max)),
                    stock: mcmasterPart(partNumber, RIVET_MATERIALS[material])
                }))
            )
        )
    );
}

const VENDOR_RIVET_LIST = [...mcmasterRivets(), ...storeRivets()];

/** Generic's grips in a size: up to the longest any vendor sells in it. */
function genericGrips(size: string): RivetGripRange[] {
    const longest = Math.max(...VENDOR_RIVET_LIST.filter((rivet) => rivet.size === size).map((rivet) => rivet.grip.max.toNumber()));
    return GENERIC_GRIPS.filter((grip) => grip.min.toNumber() + RIVET_GRIP_TOLERANCE < longest);
}

// WCP writes 1/32 in as 0.030, and vendors' ranges leave a thousandth between them
const RIVET_GRIP_TOLERANCE = 0.002;

// Every grip any vendor sells, shortest first: the Grip option's ids
export const RIVET_GRIPS: Record<string, RivetGripRange> = Object.fromEntries(
    sortedByKey(
        [...new Map([...GENERIC_GRIPS, ...VENDOR_RIVET_LIST.map((rivet) => rivet.grip)].map((grip) => [grip.id, grip])).values()],
        (grip) => [grip.max.toNumber(), grip.min.toNumber()]
    ).map((grip) => [grip.id, grip])
);
export const RivetGrip = new Enum(
    "RivetGrip",
    Object.keys(RIVET_GRIPS),
    Object.fromEntries(Object.entries(RIVET_GRIPS).map(([id, grip]) => [id, grip.name]))
);

const RIVET_GRIP_RANGE: OptionRange = {
    id: "grip",
    ends: (id) => [RIVET_GRIPS[id]!.min.toNumber(), RIVET_GRIPS[id]!.max.toNumber()],
    tolerance: RIVET_GRIP_TOLERANCE
};

/** A rivet's body, under a dome head or from a countersunk head's top: its longest grip and its tail. */
export function rivetLength(size: string, grip: string): number {
    return RIVET_GRIPS[grip]!.max.toNumber() + RIVET_SIZES[size]!.tailAllowance;
}

// By vendor, size, head, material, and grip. Generic, without part numbers, makes every size, head, and material in its
// own grips, as long as vendors' in the size
export const RIVET_STOCK = new KeyMap<Key, Stock>(
    keyOf,
    sortedByKey(
        [
            ...Object.keys(RIVET_SIZES).flatMap((size) =>
                RivetHead.values.flatMap((head) =>
                    RivetMaterial.values.flatMap((material) =>
                        genericGrips(size).map((grip): [Key, Stock] => [
                            ["GENERIC", size, head, material, grip.id],
                            new Stock(null, null, RIVET_MATERIALS[material])
                        ])
                    )
                )
            ),
            ...VENDOR_RIVET_LIST.map((rivet): [Key, Stock] => [[rivet.vendor, rivet.size, rivet.head, rivet.material, rivet.grip.id], rivet.stock])
        ],
        ([[vendor, size, head, material, grip]]) => [
            FastenerVendor.values.indexOf(vendor!),
            Object.keys(RIVET_SIZES).indexOf(size!),
            RivetHead.values.indexOf(head!),
            RivetMaterial.values.indexOf(material!),
            Object.keys(RIVET_GRIPS).indexOf(grip!)
        ]
    )
);

export const RivetVendor = new Enum(
    "RivetVendor",
    FastenerVendor.values.filter((vendor) => RIVET_STOCK.keys().some((key) => key[0] === vendor)),
    FastenerVendor.names
);

/** e.g. `3/16 in Rivet (1/8 to 3/16 in grip)`, or `3/16 in Countersunk Rivet (0.188 to 0.250 in grip, Steel)`. */
export function rivetName(size: string, head: string, material: string, grip: string): string {
    const kind = head === "COUNTERSUNK" ? "Countersunk Rivet" : "Rivet";
    const steel = material === "STEEL" ? `, ${RivetMaterial.names![material]}` : "";
    return `${RIVET_DIAMETER_NAMES[size]} ${kind} (${RIVET_GRIPS[grip]!.name} grip${steel})`;
}

// Shoulder screws: FRC's, by shoulder diameter, head, thread, and shoulder length. Dimensions are McMaster-Carr's, which
// REV's model and WCP's drawing match (docs/featurescripts/shoulder-screws.md)

export class ShoulderHead {
    constructor(
        readonly diameter: number,
        readonly height: number,
        /** Across the flats of its hex socket */
        readonly socket: number,
        /** From the head's top: an ultra low head's goes on into its shoulder */
        readonly socketDepth: number = height / 2
    ) {}
}

export const SHOULDER_DIAMETERS: Record<string, Length> = {
    MM_6: new Millimeters(6),
    IN_1_4: F(1, 4),
    IN_5_16: F(5, 16),
    IN_3_8: F(3, 8)
};
export const ShoulderDiameter = new Enum(
    "ShoulderDiameter",
    Object.keys(SHOULDER_DIAMETERS),
    Object.fromEntries(Object.entries(SHOULDER_DIAMETERS).map(([id, diameter]) => [id, lengthName(diameter)]))
);
export const HeadProfile = new Enum("HeadProfile", ["STANDARD", "LOW", "ULTRA_LOW"], {
    STANDARD: "Standard",
    LOW: "Low",
    ULTRA_LOW: "Ultra low"
});
export const SHOULDER_HEADS: Record<string, Record<string, ShoulderHead>> = {
    // WCP's: its socket is unpublished, and taken as a 1/4 in shoulder's
    MM_6: { ULTRA_LOW: new ShoulderHead(3 / 8, 1 / 16, 1 / 8, 0.095) },
    IN_1_4: {
        STANDARD: new ShoulderHead(3 / 8, 3 / 16, 1 / 8),
        LOW: new ShoulderHead(3 / 8, 1 / 8, 1 / 8),
        ULTRA_LOW: new ShoulderHead(3 / 8, 1 / 16, 1 / 8, 0.095)
    },
    IN_5_16: {
        STANDARD: new ShoulderHead(7 / 16, 7 / 32, 5 / 32),
        LOW: new ShoulderHead(7 / 16, 9 / 64, 5 / 32),
        ULTRA_LOW: new ShoulderHead(7 / 16, 5 / 64, 5 / 32, 0.125)
    },
    IN_3_8: {
        STANDARD: new ShoulderHead(9 / 16, 1 / 4, 3 / 16),
        LOW: new ShoulderHead(9 / 16, 11 / 64, 3 / 16),
        ULTRA_LOW: new ShoulderHead(9 / 16, 5 / 64, 3 / 16, 0.157)
    }
};

export class ShoulderThreadSize {
    constructor(
        readonly name: string,
        /** As in std's hole tables */
        readonly holeTableSize: string,
        readonly threadsPerInch: number,
        readonly majorDiameter: number,
        /** As std's ANSI_ExternalThreadTable has it */
        readonly minorDiameter: number
    ) {}
}

// Apart from `SIZES`, whose every size is one Auto Assembly picks screws for
export const SHOULDER_THREADS: Record<string, ShoulderThreadSize> = {
    NO_8_32: new ShoulderThreadSize("#8-32", "#8", 32, 0.164, 0.1259),
    NO_10_24: new ShoulderThreadSize("#10-24", "#10", 24, 0.19, 0.1394),
    NO_10_32: new ShoulderThreadSize("#10-32", "#10", 32, 0.19, 0.1528),
    QUARTER_20: new ShoulderThreadSize("1/4-20", "1/4", 20, 0.25, 0.1894),
    IN_5_16_18: new ShoulderThreadSize("5/16-18", "5/16", 18, 0.3125, 0.2451),
    IN_5_16_24: new ShoulderThreadSize("5/16-24", "5/16", 24, 0.3125, 0.2629)
};
export const ShoulderThread = new Enum(
    "ShoulderThread",
    Object.keys(SHOULDER_THREADS),
    Object.fromEntries(Object.entries(SHOULDER_THREADS).map(([id, thread]) => [id, thread.name]))
);

export interface ShoulderScrew {
    vendor: string;
    diameter: string;
    profile: string;
    thread: string;
    length: Length;
    /** In inches */
    threadLength: number;
    finish: string;
    stock: Stock;
}

export const MCMASTER_SHOULDER = readJson(join(FOLDER, "vendor", "mcmaster-shoulder-screws.json"));
const MCMASTER_SHOULDER_DIAMETERS: Record<string, string> = { "1/4": "IN_1_4", "5/16": "IN_5_16", "3/8": "IN_3_8" };
const shoulderThreadId = (name: string): string => Object.keys(SHOULDER_THREADS).find((id) => SHOULDER_THREADS[id]!.name.replace("#", "") === name)!;

function mcmasterShoulderScrews(): ShoulderScrew[] {
    return MCMASTER_SHOULDER.series.flatMap((series: any) => {
        const isStainless = series.material.includes("stainless");
        return series.lengths.map(({ length: shoulderLength, partNumber }: any) => ({
            vendor: "MCMASTER",
            diameter: MCMASTER_SHOULDER_DIAMETERS[series.shoulderDiameter]!,
            profile: series.profile,
            thread: shoulderThreadId(series.thread),
            length: parseInches(shoulderLength),
            threadLength: parseInches(series.threadLength).toNumber(),
            finish: isStainless ? "STAINLESS" : "BLACK",
            stock: mcmasterPart(partNumber, isStainless ? STAINLESS : STEEL)
        }));
    });
}

// Their stores' titles leave out dimensions, so each is listed: vendor, part number, shoulder diameter, head, thread,
// shoulder length, and thread length. REV's store has no page for its own
const VENDOR_SHOULDER_SCREWS: [string, string, string, string, string, Length, number][] = [
    ["REV", "REV-29-1237", "IN_1_4", "STANDARD", "QUARTER_20", F(3, 8), 3 / 8],
    ["WCP", "WCP-0574", "MM_6", "ULTRA_LOW", "NO_8_32", new Millimeters(4), 1 / 4],
    ["WCP", "WCP-0473", "IN_1_4", "ULTRA_LOW", "NO_10_32", F(3, 8), 3 / 8],
    ["WCP", "WCP-0524", "IN_1_4", "ULTRA_LOW", "NO_10_32", F(21, 32), 3 / 8],
    ["WCP", "WCP-2170", "IN_1_4", "ULTRA_LOW", "NO_10_32", F(23, 32), 3 / 8],
    ["WCP", "WCP-0474", "IN_1_4", "ULTRA_LOW", "NO_10_32", F(7, 8), 3 / 8],
    ["WCP", "WCP-0106", "IN_3_8", "LOW", "IN_5_16_18", F(5, 16), 1 / 2],
    ["WCP", "WCP-0351", "IN_3_8", "LOW", "IN_5_16_18", F(3, 8), 1 / 2],
    ["WCP", "WCP-0352", "IN_3_8", "LOW", "IN_5_16_24", F(3, 8), 1 / 2],
    ["ANDYMARK", "am-1617", "IN_3_8", "STANDARD", "IN_5_16_18", F(3, 8), 1 / 2]
];

function vendorShoulderScrews(): ShoulderScrew[] {
    return VENDOR_SHOULDER_SCREWS.map(([vendor, partNumber, diameter, profile, thread, shoulderLength, shoulderThreadLength]) => {
        const product = storeSnapshot(vendor).products.find((each) => each.variants.some((variant) => variant.sku === partNumber));
        return {
            vendor,
            diameter,
            profile,
            thread,
            length: shoulderLength,
            threadLength: shoulderThreadLength,
            finish: STANDARD_FINISH,
            stock: new Stock(partNumber, product?.url ?? null)
        };
    });
}

const shoulderKey = (screw: ShoulderScrew): Key => [screw.vendor, screw.diameter, screw.profile, screw.thread, lengthId(screw.length)];

/** By vendor, shoulder diameter, head, thread, and length: the first listed where a vendor sells two thread lengths. */
export const SHOULDER_SCREWS = ((): KeyMap<Key, ShoulderScrew> => {
    const chosen = new KeyMap<Key, ShoulderScrew>(keyOf);
    for (const screw of [...mcmasterShoulderScrews(), ...vendorShoulderScrews()]) chosen.setDefault(shoulderKey(screw), () => screw);
    return new KeyMap(
        keyOf,
        sortedByKey(chosen.items(), ([, screw]) => [
            FastenerVendor.values.indexOf(screw.vendor),
            ShoulderDiameter.values.indexOf(screw.diameter),
            HeadProfile.values.indexOf(screw.profile),
            ShoulderThread.values.indexOf(screw.thread),
            lengthMeters(screw.length)
        ])
    );
})();

const SHOULDER_LENGTHS = [...new Map(SHOULDER_SCREWS.values().map((screw) => [lengthId(screw.length), screw.length])).values()].sort(
    (a, b) => lengthMeters(a) - lengthMeters(b)
);
export const ShoulderLength = new Enum(
    "ShoulderLength",
    SHOULDER_LENGTHS.map(lengthId),
    Object.fromEntries(SHOULDER_LENGTHS.map((each) => [lengthId(each), lengthName(each)]))
);
export const ShoulderScrewVendor = new Enum(
    "ShoulderScrewVendor",
    FastenerVendor.values.filter((vendor) => SHOULDER_SCREWS.keys().some((key) => key[0] === vendor)),
    FastenerVendor.names
);

/** e.g. `1/4 x 1/2 in Shoulder Screw (#10-32)`, or `1/4 x 1 in Low Profile Shoulder Screw (#10-32, Stainless steel)`. */
export function shoulderScrewName(screw: ShoulderScrew): string {
    const diameter = lengthName(SHOULDER_DIAMETERS[screw.diameter]!).replace(/ (in|mm)$/, "");
    const head = screw.profile === "STANDARD" ? "" : `${screw.profile === "LOW" ? "Low" : "Ultra Low"} Profile `;
    const described = [SHOULDER_THREADS[screw.thread]!.name, ...(screw.finish === STANDARD_FINISH ? [] : [FINISH_NAMES[screw.finish]!])];
    return `${diameter} x ${lengthName(screw.length)} ${head}Shoulder Screw (${described.join(", ")})`;
}

// What each part is called and sold as: the features set these, and FRCDesignApp indexes the same records

export const SIZES_BY_ID: Record<string, Size | MetricSize> = Object.fromEntries(ALL_SIZES.map((size) => [size.id, size]));
export const HEAD_NAMES: Record<string, string> = { SOCKET: "Socket Head", BUTTON: "Button Head", FLAT: "Flat Head", HEX: "Hex Head", ULTRA_LOW: "Ultra Low Profile Head" };
export const NUT_NAMES: Record<string, string> = { NYLOCK: "Nylock", THIN_NYLOCK: "Thin Nylock", HEX: "Hex", THIN_HEX: "Thin Hex", SQUARE: "Square" };
// The finish a metric nut's or washer's name leaves unsaid
export const METRIC_PLAIN_FINISH = "ZINC_PLATED";

/**
 * e.g. `#10-32 x 1/2 in Button Head Screw`, or `... Socket Head Screw (Fully threaded)` beyond the standard. A metric
 * one is by its size alone, and says its finish but for Generic's stainless: `M4 x 10 mm Socket Head Screw
 * (Stainless steel)`.
 */
export function screwName(size: string, head: string, length: Length, variant: Variant = STANDARD, vendor = "GENERIC"): string {
    if (IMPERIAL.has(size)) {
        const name = `${SIZES_BY_ID[size]!.name} x ${lengthName(length)} ${HEAD_NAMES[head]} Screw`;
        return String(variant) === String(STANDARD) ? name : `${name} (${variant.name})`;
    }
    const name = `${SIZES_BY_ID[size]!.holeTableSize} x ${lengthName(length)} ${HEAD_NAMES[head]} Screw`;
    const plain = vendor === "GENERIC" && variant.finish === METRIC_SCREW_FINISHES[0];
    const words = [...(plain ? [] : [FINISH_NAMES[variant.finish]!]), ...(variant.fullThread ? ["fully threaded"] : [])].map(
        (word, index) => (index === 0 ? word.slice(0, 1).toUpperCase() + word.slice(1) : word)
    );
    return words.length ? `${name} (${words.join(", ")})` : name;
}

/** e.g. `#10-32 Thin Nylock Nut`, or `M4 Nylock Nut (Stainless steel)`. */
export function nutName(size: string, type: string, finish = FRC_NUT_FINISH): string {
    if (IMPERIAL.has(size)) return `${SIZES_BY_ID[size]!.name} ${NUT_NAMES[type]} Nut`;
    const name = `${SIZES_BY_ID[size]!.holeTableSize} ${NUT_NAMES[type]} Nut`;
    return finish === METRIC_PLAIN_FINISH ? name : `${name} (${FINISH_NAMES[finish]})`;
}

/**
 * e.g. `#10 Washer (1/2 in OD x 0.049 in)`, `1/4 in Washer (...)`, `#10 Washer (..., Stainless steel)`, or `M4 Washer
 * (9 mm OD x 0.9 mm)`.
 */
export function washerName(size: string, type: string, finish = STANDARD_FINISH): string {
    const hole = SIZES_BY_ID[size]!.holeTableSize;
    const plain = IMPERIAL.has(size) ? STANDARD_FINISH : METRIC_PLAIN_FINISH;
    const described = [WasherType.names![type]!, ...(finish === plain ? [] : [FINISH_NAMES[finish]!])];
    return `${hole}${hole === "1/4" ? " in" : ""} Washer (${described.join(", ")})`;
}

/** The name a part's Vendor property says; Generic parts have none. */
export function vendorName(vendor: string): string | null {
    return vendor === "GENERIC" ? null : FastenerVendor.names![vendor]!;
}

/** One configuration of a studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly name: string,
        readonly vendor: string,
        readonly stock: Stock,
        readonly finish: string = STANDARD_FINISH,
        /** robotProperties.fs's constant, when not its finish's */
        readonly appearance: string | null = null,
        /** The inputs its configuration hides, each the one option it's made in, for FRCDesignApp's list to show. */
        readonly locked: Record<string, string> = {}
    ) {}

    /** Whether FRCDesignApp's list puts its group under Common; its `Catalog` sets it. */
    common = false;

    /** What the FeatureScript table holds for it, which the feature sets as the part's properties. */
    fields(): Record<string, string> {
        const vendor = vendorName(this.vendor);
        return {
            name: string(this.name),
            ...(vendor ? { vendor: string(vendor) } : {}),
            ...stockFields(this.stock),
            material: this.stock.material.constant,
            appearance: this.appearance || APPEARANCES[this.finish]!,
            ...(this.stock.fullThread ? { fullyThreaded: "true" } : {})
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
            ...stockJson(this.stock),
            material: this.stock.material.name
        };
    }
}
export { Record_ as Record };

// The studios' configurations: each a lookup table of what's made (see `LookupTable`), whose inputs offer only what's
// made with the choices before them, and are hidden where that's one thing. Each part set's studios offer its own sizes
// (`Catalog`): FRC's imperial ones here, FTC's metric ones in ftcFastenerTables.ts.

/** An input offering every value of `enumeration`, those in `order` first, for its table to narrow to what's made. */
function list(id: string, name: string, enumeration: Enum, parameter: string, defaultValue: string, order: string[] | null = null): Input {
    const first = order ?? [];
    const values = [...first, ...enumeration.values.filter((value) => !first.includes(value))];
    const options = values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return new Input({ id, name, parameter, options, enumName: enumeration.name, default: defaultValue });
}

/** Each studio's inputs' defaults, by its table's columns. */
export interface Defaults {
    screw: [string, string, string, string, string];
    nut: [string, string, string, string];
    washer: [string, string, string, string];
    retainer: [string, string, string];
    /** FRC's alone: FTC's part sets make no rivets. */
    rivet?: [string, string, string, string, string];
    /** FRC's alone, too. */
    shoulderScrew?: [string, string, string, string, string];
}

type RecordKey = readonly (string | boolean)[];
export type Records = KeyMap<RecordKey, Record_>;
const recordsMap = (entries: Iterable<[RecordKey, Record_]> = []): Records => new KeyMap(keyOf, entries);

/**
 * One part set's studios, laid out from the parts made in its sizes, and their records: what FRCDesign indexes.
 *
 * @param common Of each kind, the sizes most teams use, each with its head or type.
 * @param finishes The finishes' order in each studio, cheapest first, where it isn't the enums' own.
 */
export class Catalog {
    readonly sizes: string[];
    readonly screws: Screws;
    readonly nuts: KeyMap<Key, Stock>;
    readonly washers: KeyMap<Key, Washer>;
    readonly retainers: KeyMap<Key, Stock>;
    readonly rivets: KeyMap<Key, Stock>;
    readonly screwTable: LookupTable;
    readonly nutTable: LookupTable;
    readonly washerTable: LookupTable;
    readonly retainerTable: LookupTable;
    readonly rivetTable: LookupTable | null;
    readonly shoulderScrews: KeyMap<Key, ShoulderScrew>;
    readonly shoulderScrewTable: LookupTable | null;
    readonly studios: Record<string, ConfiguredStudio>;
    readonly records: Record<string, Records>;

    constructor(
        sizes: Set<string>,
        defaults: Defaults,
        common: Record<string, [string, string][]>,
        readonly screwFinishes: string[] | null = null,
        readonly finishes: string[] | null = null
    ) {
        this.sizes = FastenerSize.values.filter((size) => sizes.has(size));
        this.screws = new KeyMap(keyOf, SCREWS.items().filter(([key]) => sizes.has(key[1]!)));
        this.nuts = nutsMap(NUTS.items().filter(([key]) => sizes.has(key[1]!)));
        this.washers = washersMap(WASHERS.items().filter(([key]) => sizes.has(key[1]!)));
        // Their sizes are shafts', not the threads `sizes` are
        const metric = sizes === METRIC;
        this.retainers = nutsMap(
            sortedByKey(RETAINER_STOCK.items(), ([key]) => [indexOf(RetainerVendor.values, key[0]!)]).filter(
                ([key]) => METRIC_E_CLIP_SIZES.has(key[2]!) === metric
            )
        );
        this.screwTable = new LookupTable(
            ["vendor", "size", "head", "finish", "length"],
            this.screws.items().flatMap(([key, lengths]) =>
                lengths.items().flatMap(([length, variants]) => variants.keys().map((variant) => [...key, variant.finish, lengthId(length)]))
            ),
            DROPPED_SCREWS.filter((key) => sizes.has(key[1]!))
        );
        this.nutTable = new LookupTable(
            ["vendor", "size", "type", "finish"],
            this.nuts.keys(),
            DROPPED_NUTS.filter((key) => sizes.has(key[1]!))
        );
        this.washerTable = new LookupTable(["vendor", "size", "type", "finish"], this.washers.keys());
        this.retainerTable = new LookupTable(
            ["vendor", "type", "size"],
            this.retainers.keys(),
            DROPPED_RETAINERS.filter((key) => METRIC_E_CLIP_SIZES.has(key[2]!) === metric)
        );
        this.rivets = nutsMap(defaults.rivet ? RIVET_STOCK.items() : []);
        this.rivetTable = defaults.rivet ? new LookupTable(["vendor", "size", "head", "material", "grip"], this.rivets.keys()) : null;
        this.shoulderScrews = new KeyMap(keyOf, defaults.shoulderScrew ? SHOULDER_SCREWS.items() : []);
        this.shoulderScrewTable = defaults.shoulderScrew
            ? new LookupTable(["vendor", "diameter", "head", "thread", "length"], this.shoulderScrews.keys())
            : null;
        this.studios = {
            // Nearly every length is in one finish, so Length's conditions are smallest split by finish first
            screw: new ConfiguredStudio({
                name: "screw",
                feature: "fastenerScrew",
                inputs: this.screwInputs(defaults.screw),
                factorFirst: ["finish"],
                mateConnector: "mateConnector",
                made: {
                    ids: [...this.screwTable.ids, "fullyThreaded"],
                    rows: this.screws.items().flatMap(([key, lengths]) =>
                        lengths.items().flatMap(([length, variants]) =>
                            variants.keys().map((variant) => [...key, variant.finish, lengthId(length), String(variant.fullThread)])
                        )
                    )
                }
            }),
            nut: new ConfiguredStudio({
                name: "nut",
                feature: "fastenerNut",
                inputs: this.nutInputs(defaults.nut),
                mateConnector: "mateConnector",
                made: this.nutTable
            }),
            washer: new ConfiguredStudio({
                name: "washer",
                feature: "fastenerWasher",
                inputs: this.washerInputs(defaults.washer),
                mateConnector: "mateConnector",
                topMateConnector: "topMateConnector",
                made: this.washerTable
            }),
            retainer: new ConfiguredStudio({
                name: "retainer",
                feature: "fastenerRetainer",
                inputs: this.retainerInputs(defaults.retainer),
                tab: "Retention ring",
                mateConnector: "mateConnector",
                topMateConnector: "topMateConnector",
                made: this.retainerTable
            }),
            ...(defaults.rivet
                ? {
                      rivet: new ConfiguredStudio({
                          name: "rivet",
                          feature: "fastenerRivet",
                          inputs: this.rivetInputs(defaults.rivet),
                          mateConnector: "mateConnector",
                          made: { ids: this.rivetTable!.ids, rows: this.rivetTable!.rows, range: RIVET_GRIP_RANGE }
                      })
                  }
                : {}),
            ...(defaults.shoulderScrew
                ? {
                      shoulderScrew: new ConfiguredStudio({
                          name: "shoulderScrew",
                          feature: "fastenerShoulderScrew",
                          inputs: this.shoulderScrewInputs(defaults.shoulderScrew),
                          tab: "Shoulder screw",
                          mateConnector: "mateConnector",
                          bottomMateConnector: "bottomMateConnector"
                      })
                  }
                : {})
        };
        this.records = {
            screw: this.screwRecords(),
            nut: this.nutRecords(),
            washer: this.washerRecords(),
            retainer: this.retainerRecords(),
            rivet: this.rivetRecords(),
            shoulderScrew: this.shoulderScrewRecords()
        };
        for (const [kind, chosen] of Object.entries(common)) {
            const keys = new Set(chosen.map(keyOf));
            const found = this.records[kind]!.items().filter(([key]) => keys.has(keyOf(key.slice(1, 3))));
            if (new Set(found.map(([key]) => keyOf(key.slice(1, 3)))).size !== keys.size) {
                throw new Error(`A common ${kind} isn't made`);
            }
            for (const [, record] of found) record.common = true;
        }
    }

    /** The fastener kinds it has studios for: FTC's has no rivet or shoulder screw. */
    get kinds(): string[] {
        return FASTENER_KINDS.filter((kind) => kind in this.studios);
    }

    private screwInputs([vendor, size, head, finish, length]: Defaults["screw"]): Input[] {
        const both = this.screws.items().flatMap(([key, stocked]) =>
            stocked.items().flatMap(([stockedLength, variants]) =>
                variants
                    .keys()
                    .filter((variant) => !variant.fullThread && hasFullThreadChoice(variants, variant.finish))
                    .map((variant) => this.screwTable.shown([...key, variant.finish, lengthId(stockedLength)]))
            )
        );
        const table = this.screwTable;
        return [
            table.input(list("vendor", "Vendor", FastenerVendor, "vendor", vendor)),
            table.input(list("size", "Size", FastenerSize, "size", size)),
            table.input(list("head", "Head", ScrewHead, "head", head)),
            table.input(list("finish", "Finish", ScrewFinish, "finish", finish, this.screwFinishes)),
            table.input(list("length", "Length", ScrewLength, "length", length)),
            // Hidden, and so partly threaded, wherever a length is only sold one way: a switch, since a checkbox shows
            // by one condition, and this needs several
            new Input({
                id: "fullyThreaded",
                name: "Fully threaded",
                parameter: "fullyThreaded",
                options: [
                    new Option({ id: "false", name: "No", value: "false", shownWhen: both }),
                    new Option({ id: "true", name: "Yes", value: "true", shownWhen: both })
                ],
                kind: "switch"
            })
        ];
    }

    private nutInputs([vendor, size, type, finish]: Defaults["nut"]): Input[] {
        const table = this.nutTable;
        return [
            table.input(list("vendor", "Vendor", FastenerVendor, "vendor", vendor)),
            table.input(list("size", "Size", FastenerSize, "size", size)),
            table.input(list("type", "Type", NutType, "nutType", type)),
            table.input(list("finish", "Finish", NutFinish, "finish", finish, this.finishes))
        ];
    }

    private washerInputs([vendor, size, type, finish]: Defaults["washer"]): Input[] {
        const table = this.washerTable;
        return [
            table.input(list("vendor", "Vendor", FastenerVendor, "vendor", vendor)),
            table.input(list("size", "Size", FastenerSize, "size", size)),
            table.input(list("type", "Type", WasherType, "washerType", type)),
            table.input(list("finish", "Finish", WasherFinish, "finish", finish, this.finishes))
        ];
    }

    private retainerInputs([vendor, type, size]: Defaults["retainer"]): Input[] {
        const table = this.retainerTable;
        return [
            table.input(list("vendor", "Vendor", RetainerVendor, "vendor", vendor)),
            table.input(list("type", "Type", RetainerType, "retainerType", type)),
            table.input(list("size", "Shaft size", RetainerSize, "size", size))
        ];
    }

    private rivetInputs([vendor, size, head, material, grip]: NonNullable<Defaults["rivet"]>): Input[] {
        const table = this.rivetTable!;
        return [
            table.input(list("vendor", "Vendor", RivetVendor, "vendor", vendor)),
            table.input(list("size", "Size", RivetSize, "size", size)),
            table.input(list("head", "Head", RivetHead, "rivetHead", head)),
            table.input(list("material", "Material", RivetMaterial, "material", material)),
            table.input(list("grip", "Grip", RivetGrip, "grip", grip))
        ];
    }

    private shoulderScrewInputs([vendor, diameter, head, thread, length]: NonNullable<Defaults["shoulderScrew"]>): Input[] {
        const table = this.shoulderScrewTable!;
        return [
            table.input(list("vendor", "Vendor", ShoulderScrewVendor, "vendor", vendor)),
            table.input(list("diameter", "Shoulder diameter", ShoulderDiameter, "shoulderDiameter", diameter)),
            table.input(list("head", "Head profile", HeadProfile, "headProfile", head)),
            table.input(list("thread", "Thread", ShoulderThread, "thread", thread)),
            table.input(list("length", "Shoulder length", ShoulderLength, "shoulderLength", length))
        ];
    }

    /**
     * By vendor, size, head, finish, length, and whether it's fully threaded. Fully threaded is only chosen where a
     * length is sold both ways in its finish, and is false where it's hidden.
     */
    private screwRecords(): Records {
        return recordsMap(
            this.screws.items().flatMap(([[vendor, size, head], lengths]) =>
                lengths.items().flatMap(([length, variants]) =>
                    variants.items().map(([variant, stock]): [RecordKey, Record_] => [
                        [vendor!, size!, head!, variant.finish, lengthId(length), variant.fullThread],
                        new Record_(
                            {
                                ...this.screwTable.shown([vendor!, size!, head!, variant.finish, lengthId(length)]),
                                ...(hasFullThreadChoice(variants, variant.finish) ? { fullyThreaded: String(variant.fullThread) } : {})
                            },
                            screwName(size!, head!, length, variant, vendor),
                            vendor!,
                            stock,
                            variant.finish,
                            null,
                            this.screwTable.locked([vendor!, size!, head!, variant.finish, lengthId(length)])
                        )
                    ])
                )
            )
        );
    }

    /** The standards' color is a nut's, whatever its finish, but a black or stainless one's own. */
    private nutRecords(): Records {
        return recordsMap(
            this.nuts.items().map(([key, stock]): [RecordKey, Record_] => {
                const [vendor, size, type, finish] = key as [string, string, string, string];
                return [
                    key,
                    new Record_(
                        this.nutTable.shown(key),
                        nutName(size, type, finish),
                        vendor,
                        stock,
                        finish,
                        finish === FRC_NUT_FINISH ? NUT_APPEARANCE : null,
                        this.nutTable.locked(key)
                    )
                ];
            })
        );
    }

    private washerRecords(): Records {
        return recordsMap(
            this.washers.items().map(([key, washer]): [RecordKey, Record_] => {
                const [vendor, size, type, finish] = key as [string, string, string, string];
                return [
                    key,
                    new Record_(
                        this.washerTable.shown(key),
                        washerName(size, type, finish),
                        vendor,
                        washer.stock,
                        finish,
                        null,
                        this.washerTable.locked(key)
                    )
                ];
            })
        );
    }

    private retainerRecords(): Records {
        return recordsMap(
            this.retainers.items().map(([key, stock]): [RecordKey, Record_] => {
                const [vendor, type, size] = key as [string, string, string];
                return [
                    key,
                    new Record_(
                        this.retainerTable.shown(key),
                        retainerName(type, size),
                        vendor,
                        stock,
                        STANDARD_FINISH,
                        null,
                        this.retainerTable.locked(key)
                    )
                ];
            })
        );
    }

    private rivetRecords(): Records {
        return recordsMap(
            this.rivets.items().map(([key, stock]): [RecordKey, Record_] => {
                const [vendor, size, head, material, grip] = key as [string, string, string, string, string];
                const name = rivetName(size, head, material, grip);
                return [key, new Record_(this.rivetTable!.shown(key), name, vendor, stock, RIVET_FINISHES[material], null, this.rivetTable!.locked(key))];
            })
        );
    }

    private shoulderScrewRecords(): Records {
        return recordsMap(
            this.shoulderScrews.items().map(([key, screw]): [RecordKey, Record_] => {
                const table = this.shoulderScrewTable!;
                return [
                    key,
                    new Record_(table.shown(key), shoulderScrewName(screw), screw.vendor, screw.stock, screw.finish, null, table.locked(key))
                ];
            })
        );
    }

    washerFinishes(vendor: string, size: string, type: string): string[] {
        return this.washers.keys().filter(([v, s, t]) => v === vendor && s === size && t === type).map((key) => key[3]!);
    }

    nutFinishes(vendor: string, size: string, type: string): string[] {
        return this.nuts.keys().filter(([v, s, t]) => v === vendor && s === size && t === type).map((key) => key[3]!);
    }
}

// The defaults hold when the size, head or length changes, since the library's analytics favor whatever was already
// chosen: McMaster-Carr's black screws make nearly every combination, each with a part number. A 1/2 in #10-32 button
// head takes a 1/8 in plate on a 1/8 in tube wall with a nylock. McMaster-Carr's #10 x 7/16 in OD stainless washers and
// #10-32 nylocks are as before.
export const FRC = new Catalog(IMPERIAL, {
    screw: ["MCMASTER", "NO_10_32", "BUTTON", STANDARD_FINISH, lengthId(new Fraction(1, 2))],
    nut: ["MCMASTER", "NO_10_32", "NYLOCK", FRC_NUT_FINISH],
    washer: ["MCMASTER", "NO_10_32", "OD_7_16_X_0_03", "STAINLESS"],
    // FRCDesign's E-Clip's size
    retainer: ["GENERIC", "E_CLIP", "IN_1_2"],
    // Through a 1/8 in plate and a 1/8 in tube wall
    rivet: ["GENERIC", "IN_3_16", "DOME", "ALUMINUM", "GRIP_1_4"],
    // FRCDesign's most inserted, on the thread FRC taps for its other screws
    shoulderScrew: ["MCMASTER", "IN_1_4", "STANDARD", "NO_10_32", lengthId(new Fraction(1, 2))]
}, {
    // Each inserted 1,000 times or more in a year from FRCDesign's library (`fs cots`, to 2026-12-23)
    screw: [
        ["NO_10_32", "BUTTON"], // 49,589
        ["NO_10_32", "SOCKET"], // 17,224
        ["NO_8_32", "BUTTON"], // 5,210
        ["QUARTER_20", "BUTTON"], // 2,840
        ["NO_10_32", "FLAT"], // 1,288
        ["NO_4_40", "BUTTON"] // 1,212
    ],
    nut: [
        ["NO_10_32", "NYLOCK"], // 23,400
        ["NO_10_32", "THIN_NYLOCK"], // 3,449
        ["QUARTER_20", "NYLOCK"] // 1,740
    ],
    washer: [
        ["NO_10_32", "OD_5_8_X_0_031"], // 2,056
        ["NO_10_32", "OD_7_16_X_0_03"], // 1,872
        ["NO_10_32", "OD_3_8_X_0_012"] // 1,422
    ],
    rivet: [["IN_3_16", "DOME"]] // 23,570
});
// FTC's, from what's inserted most from ConfigLib (docs/featurescripts/ftc-fasteners.md): M4 socket heads, nylocks and washers, from the
// first vendor making each, in its cheapest finish; ConfigLib doesn't count lengths
export const FTC = new Catalog(
    METRIC,
    {
        screw: ["GENERIC", "M4", "SOCKET", METRIC_SCREW_FINISHES[0]!, lengthId(new Millimeters(10))],
        nut: ["GENERIC", "M4", "NYLOCK", METRIC_FINISHES[0]!],
        // ISO 7089's
        washer: ["GENERIC", "M4", "MM_9_X_0_8", METRIC_FINISHES[0]!],
        // goBILDA's usual shaft
        retainer: ["GENERIC", "E_CLIP", "MM_8"]
    },
    // 4,325 and 1,320 of ConfigLib's in a year; each of the rest under 300 (`fs cots`, to 2026-12-23)
    {
        screw: [
            ["M4", "SOCKET"],
            ["M4", "BUTTON"]
        ]
    },
    METRIC_SCREW_FINISHES,
    METRIC_FINISHES
);

export const SCREW_TABLE = FRC.screwTable;
export const NUT_TABLE = FRC.nutTable;
export const WASHER_TABLE = FRC.washerTable;
// Which studios each kind of part set releases: fasteners into the fasteners documents, retainers into the shafts'
export const FASTENER_KINDS = ["screw", "nut", "washer", "rivet", "shoulderScrew"];
export const RETAINER_KINDS = ["retainer"];
export const STUDIOS = Object.fromEntries(FRC.kinds.map((kind) => [kind, FRC.studios[kind]!]));
export const RECORDS = FRC.records;
export const SCREW_RECORDS = RECORDS.screw!;
export const NUT_RECORDS = RECORDS.nut!;
export const WASHER_RECORDS = RECORDS.washer!;
// Every part either set makes, which the feature's tables hold
export const ALL_RECORDS: Record<string, Records> = Object.fromEntries(
    Object.keys(RECORDS).map((kind) => [kind, recordsMap([...FRC.records[kind]!, ...FTC.records[kind]!])])
);

// Where each studio was last released: `fs release` records it beside its definition, FTC's beside
// ftcFastenerTables.ts
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function inches(value: Measure): string {
    return inch(pyRound(measure(value), 6));
}

function map(entries: [string, string][], indent: number): string {
    const pad = " ".repeat(indent);
    return "{\n" + entries.map(([key, value]) => `${pad}    ${key} : ${value}`).join(",\n") + `\n${pad}}`;
}

function fields(values: Record<string, string>): string {
    const entries = Object.entries(values);
    if (!entries.length) return "{}";
    return "{ " + entries.map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

function stockFields(stock: Stock): Record<string, string> {
    return Object.fromEntries(Object.entries(stockJson(stock)).map(([key, value]) => [key, string(value)]));
}

/** A map of maps, keyed by each level's enum, from a table keyed by tuples of their values. */
function nested<T>(table: [readonly unknown[], T][], enums: Enum[], render: (value: T) => string, indent = 8): string {
    const groups = new Map<string, [readonly unknown[], T][]>();
    for (const [key, value] of table) {
        const first = String(key[0]);
        if (!groups.has(first)) groups.set(first, []);
        groups.get(first)!.push([key.slice(1), value]);
    }
    const entries = [...groups].map(([first, rest]): [string, string] => [
        enums[0]!.get(first),
        enums.length === 1 ? render(rest.find(([key]) => key.length === 0)![1]) : nested(rest, enums.slice(1), render, indent + 4)
    ]);
    return map(entries, indent);
}

function length(value: Measure | string, unit: string): string {
    return unit === "in" ? inches(measure(value)) : mm(pyRound(measure(value), 6));
}

function sizeFields(size: Size | MetricSize): string {
    const pitch =
        size instanceof Size
            ? { pitch: string(`${size.threadsPerInch} tpi`), threadPitch: `inch / ${size.threadsPerInch}` }
            : { pitch: string(`${pyFormatG(size.pitch)} mm`), threadPitch: mm(size.pitch) };
    return fields({
        name: string(size.name),
        size: string(size.holeTableSize),
        ...pitch,
        majorDiameter: length(size.majorDiameter, size.unit),
        minorDiameter: length(size.minorDiameter, size.unit),
        tapDrillDiameter: length(size.tapDrillDiameter, size.unit),
        closeClearanceDiameter: length(size.closeClearanceDiameter, size.unit),
        freeClearanceDiameter: length(size.freeClearanceDiameter, size.unit),
        threadAllowance: length(size.threadAllowance, size.unit),
        metric: String(size instanceof MetricSize)
    });
}

function headFields(head: Head): string {
    const result: Record<string, string> = { headDiameter: length(head.diameter, head.unit), headHeight: length(head.height, head.unit) };
    if (head.socket !== null) result.socketSize = length(head.socket, head.unit);
    if (head.countersunk) result.countersinkAngle = `${head.countersinkAngle} * degree`;
    if (head.acrossFlats !== null) result.acrossFlats = length(head.acrossFlats, head.unit);
    if (head.socketDepth !== null) result.socketDepth = length(head.socketDepth, head.unit);
    return fields(result);
}

/** Each screw's records, by vendor, size, head, finish, and length: partly threaded (false) and fully (true). */
const dropped = (key: Key): [Key, boolean] => [key, true];

export function screwTable(): [Key, Map<boolean, Record_>][] {
    const table = new KeyMap<Key, Map<boolean, Record_>>(keyOf);
    for (const [key, record] of ALL_RECORDS.screw!) {
        const fullThread = key[key.length - 1] as boolean;
        table.setDefault(key.slice(0, -1) as string[], () => new Map()).set(fullThread, record);
    }
    return table.items();
}

function screwFields(threads: Map<boolean, Record_>): string {
    const entries: [string, string][] = [[string("standard"), fields(threads.get(false)!.fields())]];
    if (threads.has(true)) entries.push([string("fullThread"), fields(threads.get(true)!.fields())]);
    return "{ " + entries.map(([key, value]) => `${key} : ${value}`).join(", ") + " }";
}

function nutFields([key, record]: [RecordKey, Record_]): string {
    const [vendor, size, type] = key as string[];
    const nut = nutDimensions(vendor!, size!, type!);
    const nylock: Record<string, string> =
        nut.hexHeight !== null && nut.insertDiameter !== null
            ? { hexHeight: length(nut.hexHeight, nut.unit), insertDiameter: length(nut.insertDiameter, nut.unit) }
            : {};
    return fields({
        acrossFlats: length(nut.acrossFlats, nut.unit),
        height: length(nut.height, nut.unit),
        ...nylock,
        ...record.fields()
    });
}

function washerFields([washer, record]: [Washer, Record_]): string {
    return fields({
        innerDiameter: length(washer.innerDiameter, washer.unit),
        outerDiameter: length(washer.outerDiameter, washer.unit),
        thickness: length(washer.thickness, washer.unit),
        ...record.fields()
    });
}

function retainerFields([key, record]: [RecordKey, Record_]): string {
    const [vendor, type, size] = key as string[];
    if (type === "RETAINING_RING") {
        const ring = RETAINING_RINGS[size!]!;
        return fields({
            innerDiameter: inches(ring.innerDiameter),
            outerDiameter: inches(ring.outerDiameter),
            rimOffset: inches(ring.rimOffset),
            thickness: inches(ring.thickness),
            lugRadius: inches(ring.lugRadius),
            lugWidth: inches(ring.lugWidth),
            lugAngle: `${pyIntOrFloat(ring.lugAngle)} * degree`,
            filletRadius: inches(ring.fillet),
            holeDiameter: inches(ring.holeDiameter),
            gapAngle: `${pyIntOrFloat(ring.gapAngle)} * degree`,
            ...record.fields()
        });
    }
    const clip = eClipDimensions(vendor!, size!);
    const result: Record<string, string> = {
        outerDiameter: length(clip.outerDiameter, clip.unit),
        innerDiameter: length(clip.innerDiameter, clip.unit),
        pocketDiameter: length(clip.pocketDiameter, clip.unit),
        thickness: length(clip.thickness, clip.unit),
        filletRadius: length(clip.fillet, clip.unit),
        prongFilletRadius: length(clip.prongFillet, clip.unit),
        prongAngle: `${pyIntOrFloat(clip.prongAngle)} * degree`,
        openingAngle: `${pyIntOrFloat(clip.openingAngle)} * degree`,
        opening: pyIntOrFloat(clip.opening),
        pocketAngle: `${pyIntOrFloat(clip.pocketAngle)} * degree`
    };
    if (clip.endFillet !== null) result.endFilletRadius = length(clip.endFillet, clip.unit);
    return fields({ ...result, ...record.fields() });
}

function shoulderMeasure(value: Length): string {
    return value instanceof Millimeters ? mm(value.value) : inches(value);
}

function documented(doc: string, name: string, expression: string): Code {
    return new Code(`/** ${doc} */\nexport const ${name} = ${expression};`);
}

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    FastenerVendor,
    FastenerSize,
    ScrewHead,
    ScrewLength,
    ScrewFinish,
    WasherFinish,
    NutFinish,
    NutType,
    WasherType,
    RetainerType,
    RetainerVendor,
    RetainerSize,
    RivetVendor,
    RivetSize,
    RivetHead,
    RivetMaterial,
    RivetGrip,
    ShoulderScrewVendor,
    ShoulderDiameter,
    HeadProfile,
    ShoulderThread,
    ShoulderLength,
    new Constant("FASTENER_SIZES", map(ALL_SIZES.map((size) => [FastenerSize.get(size.id), sizeFields(size)]), 8)),
    new Constant(
        "SCREW_HEADS",
        nested(
            Object.entries(HEADS).flatMap(([size, heads]) => Object.entries(heads).map(([head, value]): [Key, Head] => [[size, head], value])),
            [FastenerSize, ScrewHead],
            headFields
        )
    ),
    new Constant(
        "SCREW_LENGTHS",
        map(
            LENGTHS.map((each) => [
                ScrewLength.get(lengthId(each)),
                fields({
                    length: each instanceof Millimeters ? mm(each.value) : inches(each),
                    name: string(lengthName(each))
                })
            ]),
            8
        )
    ),
    documented(
        "What each vendor makes, by vendor, size, head, finish, and length: each screw's properties, partly threaded" +
            " (`standard`) and, where it's sold so too, fully threaded (`fullThread`).",
        "SCREWS",
        nested(screwTable(), [FastenerVendor, FastenerSize, ScrewHead, ScrewFinish, ScrewLength], screwFields, 4)
    ),
    documented(
        "The screws, nuts and retention rings a vendor sold once, as `SCREWS`, `NUTS` and `RETAINERS` are laid out.",
        "DROPPED_SCREWS",
        nested(DROPPED_SCREWS.map(dropped), [FastenerVendor, FastenerSize, ScrewHead, ScrewFinish, ScrewLength], String, 4)
    ),
    new Constant("DROPPED_NUTS", nested(DROPPED_NUTS.map(dropped), [FastenerVendor, FastenerSize, NutType, NutFinish], String)),
    new Constant("DROPPED_RETAINERS", nested(DROPPED_RETAINERS.map(dropped), [RetainerVendor, RetainerType, RetainerSize], String)),
    new Constant(
        "NUTS",
        nested(
            ALL_RECORDS.nut!.items().map(([key, record]): [RecordKey, [RecordKey, Record_]] => [key, [key, record]]),
            [FastenerVendor, FastenerSize, NutType, NutFinish],
            nutFields
        )
    ),
    new Constant(
        "WASHERS",
        nested(
            ALL_RECORDS.washer!.items().map(([key, record]): [RecordKey, [Washer, Record_]] => [key, [WASHERS.get(key as Key)!, record]]),
            [FastenerVendor, FastenerSize, WasherType, WasherFinish],
            washerFields
        )
    ),
    documented(
        "Which part set each retainer size is in, as FASTENER_SIZES says of its sizes.",
        "RETAINER_SIZES",
        map(RetainerSize.values.map((id) => [RetainerSize.get(id), fields({ metric: String(METRIC_E_CLIP_SIZES.has(id)) })]), 8)
    ),
    new Constant("CARBON_STEEL", 'material("Carbon Steel", 0.284 * pound / inch ^ 3)'),
    new Constant("ALUMINUM_5052", 'material("Aluminum - 5052", 0.097 * pound / inch ^ 3)'),
    new Constant("RIVET_COUNTERSINK_ANGLE", `${RIVET_COUNTERSINK_ANGLE} * degree`),
    new Constant(
        "RETAINERS",
        nested(
            ALL_RECORDS.retainer!.items().map(([key, record]): [RecordKey, [RecordKey, Record_]] => [key, [key, record]]),
            [RetainerVendor, RetainerType, RetainerSize],
            retainerFields
        )
    ),
    documented(
        "Each rivet size's body, dome and countersunk heads, the drill its hole takes, and its mandrel.",
        "RIVET_SIZES",
        map(
            Object.entries(RIVET_SIZES).map(([id, size]) => [
                RivetSize.get(id),
                fields({
                    name: string(RivetSize.names![id]!),
                    diameter: inches(size.diameter),
                    headDiameter: inches(size.headDiameter),
                    headHeight: inches(size.headHeight),
                    holeDiameter: inches(size.holeDiameter),
                    mandrelDiameter: inches(size.mandrelDiameter),
                    countersunkHeadDiameter: inches(size.countersunkHeadDiameter)
                })
            ]),
            8
        )
    ),
    documented(
        "The thickness each grip range holds together.",
        "RIVET_GRIPS",
        map(
            Object.entries(RIVET_GRIPS).map(([id, grip]) => [
                RivetGrip.get(id),
                fields({ name: string(grip.name), minGrip: inches(grip.min), maxGrip: inches(grip.max) })
            ]),
            8
        )
    ),
    documented(
        "What each vendor makes, by vendor, size, head, material, and grip: each rivet's body length, and its properties.",
        "RIVETS",
        nested(
            ALL_RECORDS.rivet!.items().map(([key, record]): [RecordKey, [RecordKey, Record_]] => [key, [key, record]]),
            [RivetVendor, RivetSize, RivetHead, RivetMaterial, RivetGrip],
            ([key, record]) => fields({ length: inches(rivetLength(key[1] as string, key[4] as string)), ...record.fields() })
        )
    ),
    new Constant(
        "SHOULDER_DIAMETERS",
        map(Object.entries(SHOULDER_DIAMETERS).map(([id, diameter]) => [ShoulderDiameter.get(id), shoulderMeasure(diameter)]), 8)
    ),
    documented(
        "Each shoulder diameter's heads, and how deep each one's socket goes from its top.",
        "SHOULDER_HEADS",
        nested(
            Object.entries(SHOULDER_HEADS).flatMap(([diameter, heads]) =>
                Object.entries(heads).map(([profile, head]): [Key, ShoulderHead] => [[diameter, profile], head])
            ),
            [ShoulderDiameter, HeadProfile],
            (head) =>
                fields({
                    headDiameter: inches(head.diameter),
                    headHeight: inches(head.height),
                    socketSize: inches(head.socket),
                    socketDepth: inches(head.socketDepth)
                })
        )
    ),
    new Constant(
        "SHOULDER_THREADS",
        map(
            Object.entries(SHOULDER_THREADS).map(([id, thread]) => [
                ShoulderThread.get(id),
                fields({
                    name: string(thread.name),
                    size: string(thread.holeTableSize),
                    pitch: string(`${thread.threadsPerInch} tpi`),
                    threadPitch: `inch / ${thread.threadsPerInch}`,
                    majorDiameter: inches(thread.majorDiameter),
                    minorDiameter: inches(thread.minorDiameter)
                })
            ]),
            8
        )
    ),
    new Constant(
        "SHOULDER_LENGTHS",
        map(SHOULDER_LENGTHS.map((each) => [ShoulderLength.get(lengthId(each)), shoulderMeasure(each)]), 8)
    ),
    documented(
        "What each vendor makes, by vendor, shoulder diameter, head, thread, and shoulder length: each shoulder screw's" +
            " thread length, and its properties.",
        "SHOULDER_SCREWS",
        nested(
            ALL_RECORDS.shoulderScrew!.items().map(([key, record]): [RecordKey, [RecordKey, Record_]] => [key, [key, record]]),
            [ShoulderScrewVendor, ShoulderDiameter, HeadProfile, ShoulderThread, ShoulderLength],
            ([key, record]) => fields({ threadLength: inches(SHOULDER_SCREWS.get(key as Key)!.threadLength), ...record.fields() })
        )
    )
];

// FRCDesign's manifest

function meters(value: Measure | string, unit = "in"): number {
    return pyRound(measure(value) * (unit === "in" ? INCH : 0.001), 9);
}

function stockJson(stock: Stock): Record<string, string> {
    const result: Record<string, string> = {};
    if (stock.partNumber) result.partNumber = stock.partNumber;
    if (stock.url) result.url = stock.url;
    return result;
}

function studioManifests(catalog: Catalog, kinds: string[], locations: Record<string, Location>): Record<string, unknown> {
    return Object.fromEntries(
        kinds.map((kind) => [
            kind,
            {
                ...catalog.studios[kind]!.manifest(),
                location: locations[kind] ?? null,
                records: catalog.records[kind]!.values().map((record) => record.manifest())
            }
        ])
    );
}

/** A retainer part set's manifest, for FRCDesign: its studio and records. */
export function retainerManifest(catalog: Catalog, locations: Record<string, Location>, source: string): Record<string, unknown> {
    return { source: `featurescripts/fasteners/${source}`, studios: studioManifests(catalog, RETAINER_KINDS, locations) };
}

/** A part set's manifest, for FRCDesign: its studios and records, and its catalog for Auto Assembly. */
export function manifest(
    catalog: Catalog = FRC,
    locations: Record<string, Location> = LOCATIONS,
    source = "fastenerTables.ts"
): Record<string, unknown> {
    const vendors = new Set([...catalog.screws.keys(), ...catalog.nuts.keys(), ...catalog.washers.keys()].map((key) => key[0]!));
    const sizes = catalog.sizes.map((size) => SIZES_BY_ID[size]!);
    const heads = ScrewHead.values.filter((head) => !SPECIALTY_HEADS.has(head) && sizes.some((size) => head in HEADS[size.id]!));
    const metric = sizes.every((size) => METRIC.has(size.id));
    const first = catalog.screwFinishes ?? [];
    const screwFinishes = [...first, ...ScrewFinish.values.filter((finish) => !first.includes(finish))];
    return {
        source: `featurescripts/fasteners/${source}`,
        studios: studioManifests(catalog, catalog.kinds, locations),
        vendors: FastenerVendor.values.filter((id) => vendors.has(id)).map((id) => ({ id, name: FastenerVendor.names![id] })),
        sizes: sizes.map((size) => ({
            id: size.id,
            name: size.name,
            majorDiameter: meters(size.majorDiameter, size.unit),
            pitch: meters(size.pitch, size.unit),
            tapDrillDiameter: meters(size.tapDrillDiameter, size.unit),
            closeClearanceDiameter: meters(size.closeClearanceDiameter, size.unit),
            freeClearanceDiameter: meters(size.freeClearanceDiameter, size.unit)
        })),
        heads: heads.map((head) => ({
            id: head,
            name: ScrewHead.names![head],
            sizes: Object.fromEntries(
                sizes
                    .filter((size) => head in HEADS[size.id]!)
                    .map((size) => {
                        const each = HEADS[size.id]![head]!;
                        return [size.id, { diameter: meters(each.diameter, each.unit), height: meters(each.height, each.unit), countersunk: each.countersunk }];
                    })
            )
        })),
        screws: catalog.screws.items().flatMap(([[vendor, size, head], lengths]) =>
            screwFinishes
                .filter((finish) => !SPECIALTY_HEADS.has(head!) && lengths.values().some((variants) => variants.has(new Variant(finish))))
                .map((finish) => ({
                    vendor,
                    size,
                    head,
                    finish,
                    lengths: lengths
                        .items()
                        .filter(([, variants]) => variants.has(new Variant(finish)))
                        .map(([each, variants]) => ({
                            id: lengthId(each),
                            name: lengthName(each),
                            length: lengthMeters(each),
                            fullThreadChoice: hasFullThreadChoice(variants, finish)
                        }))
                }))
        ),
        nutTypes: NutType.values.map((id) => ({ id, name: NutType.names![id] })),
        nuts: catalog.nuts
            .items()
            .filter(([[vendor, size, type, finish]]) => finish === catalog.nutFinishes(vendor!, size!, type!)[0])
            .map(([[vendor, size, type], stock]) => {
                const nut = nutDimensions(vendor!, size!, type!);
                return {
                    vendor,
                    size,
                    type,
                    acrossFlats: meters(nut.acrossFlats, nut.unit),
                    height: meters(nut.height, nut.unit),
                    ...stockJson(stock),
                    // FRC's come in one finish
                    ...(metric ? { finishes: catalog.nutFinishes(vendor!, size!, type!) } : {})
                };
            }),
        washers: catalog.washers
            .items()
            .filter(([[vendor, size, type, finish]]) => finish === catalog.washerFinishes(vendor!, size!, type!)[0])
            .map(([[vendor, size, type], washer]) => ({
                vendor,
                size,
                type,
                name: WasherType.names![type!],
                innerDiameter: meters(washer.innerDiameter, washer.unit),
                outerDiameter: meters(washer.outerDiameter, washer.unit),
                thickness: meters(washer.thickness, washer.unit),
                finishes: catalog.washerFinishes(vendor!, size!, type!)
            })),
        ...(catalog.rivetTable ? rivetCatalog(catalog) : {})
    };
}

/** The rivets' sizes, heads, and grips, which Auto Assembly picks a rivet for each hole by. */
function rivetCatalog(catalog: Catalog): Record<string, unknown> {
    const byKind = new KeyMap<Key, Key[]>(keyOf);
    for (const key of catalog.rivets.keys()) byKind.setDefault(key.slice(0, 4), () => []).push(key);
    return {
        rivetSizes: Object.entries(RIVET_SIZES).map(([id, size]) => ({
            id,
            name: RivetSize.names![id],
            diameter: meters(size.diameter),
            holeDiameter: meters(size.holeDiameter)
        })),
        rivetHeads: RivetHead.values.map((head) => ({
            id: head,
            name: RivetHead.names![head],
            sizes: Object.fromEntries(
                Object.entries(RIVET_SIZES).map(([id, size]) => [
                    id,
                    head === "COUNTERSUNK"
                        ? { diameter: meters(size.countersunkHeadDiameter), height: meters(size.countersunkHeadHeight), countersunk: true }
                        : { diameter: meters(size.headDiameter), height: meters(size.headHeight), countersunk: false }
                ])
            )
        })),
        rivets: byKind.items().map(([[vendor, size, head, material], keys]) => ({
            vendor,
            size,
            head,
            material,
            grips: keys.map(([, , , , grip]) => ({
                id: grip,
                name: RivetGrip.names![grip!],
                minGrip: meters(RIVET_GRIPS[grip!]!.min),
                maxGrip: meters(RIVET_GRIPS[grip!]!.max),
                length: meters(rivetLength(size!, grip!))
            }))
        }))
    };
}

export const EXPORTS = { "fasteners.gen.json": jsonDumps(manifest(), 2) + "\n" };

// Refreshing vendor/frcdesign-fasteners.json, which only `fetch` does: `fs gen` loads this file without it, and makes no
// requests

export const LIBRARY_API = "https://app.frcdesign.org/api";
// The Fasteners group's parts whose configurations are read: standard screws, nuts, and metal washers
const LIBRARY_PARTS = /^(?:[#\d/-]+ Bolt \((?:MCM|REV|WCP)\)|[#\d/-]+ Nut|Metal Washer \(\w+\))$/;
const USER_AGENT = "robot-code fastenerTables.ts fetch";

async function getJson(url: string): Promise<any> {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json();
}

async function writeFile(path: string, text: string): Promise<void> {
    const fs = await import("node:fs");
    fs.writeFileSync(path, text);
}

/**
 * Writes the configurations of FRCDesignLib's Fasteners group's parts this reads (`LIBRARY_PARTS`), in the group's
 * order, to vendor/frcdesign-fasteners.json, from FRCDesign's public API.
 */
export async function fetchLibrary(): Promise<void> {
    const version = (await getJson(`${LIBRARY_API}/library-version/library/frc-design-lib`)).version;
    const library = await getJson(`${LIBRARY_API}/library-data/library/frc-design-lib?v=${version}`);
    // Both by id
    const [group] = Object.values<any>(library.groups).filter((group) => group.name === "Fasteners");
    const insertables = library.insertables;
    const parts = [];
    for (const insertableId of group.insertableOrder) {
        const insertable = insertables[insertableId];
        if (!LIBRARY_PARTS.test(insertable.name)) continue;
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
        source: `${LIBRARY_API}/configuration/insertable/{id}?v=${version} (frc-design-lib, Fasteners group)`,
        parts
    };
    await writeFile(SNAPSHOT_PATH, jsonDumps(snapshot, 1) + "\n");
    console.log(`Wrote ${parts.length} parts to vendor/frcdesign-fasteners.json.`);
}

const script = scriptArguments(import.meta.url);
if (script !== null) {
    if (script.join(" ") !== "fetch") {
        console.error("Usage: npx tsx fastenerTables.ts fetch");
        process.exit(1);
    }
    await fetchLibrary();
}
