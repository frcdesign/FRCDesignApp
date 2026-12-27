/**
 * Shaft and hole tables for robotShaft and robotSpacer. Run `npm run fs -- gen` after editing.
 *
 * The shaft tables list the shafts teams buy, picked by how often they're used in FRCDesign's FRC and FTC libraries
 * (see docs/featurescripts/cots-research.md). Each is a vendor's shaft, described by its profile in robotShaftCommon.fs's
 * terms (`shaftType`, and `hexType` and `hexSize`, `splineType` or `hxlInside`), with its `partName` (after its length, e.g. "3 in.
 * Rounded Hex Shaft (WCP 1/2 in.)"), `material`, `appearance`, and `stock`: the lengths it's sold in, shortest first
 * (see nutStripTables.ts). Most shafts are cut from stock, but some are only sold in set lengths, with machined ends
 * (like goBILDA's REX shafts, with e-clip grooves): those are chosen by their Length, and built as they're sold, or
 * Custom, cut from them (see `presets`).
 */

import { Code, Import } from "../../../fs/src/cli/gen.ts";
import { Node, Table, Value, inch, mm, string } from "../../../fs/src/cli/tables.ts";
import { pyFormatG, pyRoundInt } from "../../../fs/src/util/pyformat.ts";

/** Maps each pitch to its tap drill diameter, or null to use the size's. */
export function pitchNode(pitches: [string, string | null][], defaultPitch: string | null = null): Node {
    return new Node(
        "pitch",
        pitches.map(([name, drill]) => new Value(name, drill === null ? {} : { tapDrillDiameter: string(drill) })),
        { displayName: "Threads/inch", default: defaultPitch }
    );
}

/** Maps each pitch (std's ISO hole table's names) to its tap drill diameter (std's). */
export function metricPitchNode(pitches: [string, string][], defaultPitch: string): Node {
    return new Node(
        "pitch",
        pitches.map(([name, drill]) => new Value(name, { tapDrillDiameter: string(drill) })),
        { displayName: "Pitch", default: defaultPitch }
    );
}

// Tapped holes, by size and pitch, as std's hole tables name them (ANSI's, or ISO's for `metric` ones: goBILDA taps
// REX M4)
export const tappedHole = new Node(
    "size",
    [
        new Value(
            "#8",
            { majorDiameter: inch(0.164), tapDrillDiameter: string("0.1360 in"), metric: "false" },
            pitchNode([
                ["32 tpi (UNC)", null],
                ["36 tpi (UNF)", null]
            ])
        ),
        new Value(
            "#10",
            { majorDiameter: inch(0.19), metric: "false" },
            pitchNode(
                [
                    ["24 tpi (UNC)", "0.1495 in"],
                    ["32 tpi (UNF)", "0.1590 in"]
                ],
                "32 tpi (UNF)"
            )
        ),
        new Value(
            "1/4",
            { majorDiameter: inch(0.25), metric: "false" },
            pitchNode([
                ["20 tpi (UNC)", "0.2010 in"],
                ["28 tpi (UNF)", "0.2130 in"],
                ["32 tpi (UNEF)", "0.2187 in"]
            ])
        ),
        new Value(
            "5/16",
            { majorDiameter: inch(5 / 16), metric: "false" },
            pitchNode([
                ["18 tpi (UNC)", "0.2570 in"],
                ["24 tpi (UNF)", "0.2720 in"],
                ["32 tpi (UNEF)", "0.2812 in"]
            ])
        ),
        new Value(
            "M3",
            { majorDiameter: mm(3), metric: "true" },
            metricPitchNode(
                [
                    ["0.50 mm (Coarse)", "2.5 mm"],
                    ["0.35 mm (Fine)", "2.65 mm"]
                ],
                "0.50 mm (Coarse)"
            )
        ),
        new Value(
            "M4",
            { majorDiameter: mm(4), metric: "true" },
            metricPitchNode(
                [
                    ["0.70 mm (Coarse)", "3.3 mm"],
                    ["0.50 mm (Fine)", "3.5 mm"]
                ],
                "0.70 mm (Coarse)"
            )
        )
    ],
    { default: "#10" }
);

/** A fastener size's clearance holes, by fit: std's (`ANSI_V2ClearanceHoleTable`'s Close and Free). */
export function fitNode(close: string, free: string): Node {
    return new Node(
        "fit",
        [new Value("Free", { holeDiameter: string(free) }), new Value("Close", { holeDiameter: string(close) })],
        { displayName: "Fastener fit", default: "Free" }
    );
}

// Clearance holes, by fastener size and fit
export const clearanceHole = new Node(
    "size",
    [
        new Value("#8", {}, fitNode("0.1695 in", "0.177 in")),
        new Value("#10", {}, fitNode("0.196 in", "0.201 in")),
        new Value("1/4", {}, fitNode("0.257 in", "0.266 in"))
    ],
    { default: "#10" }
);

// Shafts

export const HALF_INCH = "HexSize._1_2_IN";
export const THREE_EIGHTHS = "HexSize._3_8_IN";

type StockEntry = [string, string, string];

/** Lengths it's sold in: (length, part number, url). */
export function stock(...lengths: StockEntry[]): string {
    const entries = lengths
        .map(
            ([length, partNumber, url]) =>
                `{ ${string("length")} : ${length}, ${string("partNumber")} : ${string(partNumber)}, ${string("url")} : ${string(url)} }`
        )
        .join(", ");
    return `[${entries}]`;
}

/**
 * A vendor's shaft: its type (as the vendor names it), its size (a hex's; null for a spline), its material (as it's
 * told apart from the vendor's other shafts of the type and size, if they're in several), its values, and the lengths
 * it's chosen from as it's sold (see `presets`), if it is.
 */
export interface Shaft {
    type: string;
    size: string | null;
    material: string | null;
    values: Record<string, string>;
    presets: Node | null;
}

/**
 * A length a shaft is sold in: its name (`48 mm`, `2 in.`), its length in millimeters, its length as a FeatureScript
 * expression, and its part number and url.
 */
export class Preset {
    constructor(
        readonly name: string,
        readonly millimeters: number,
        readonly length: string,
        readonly partNumber: string,
        readonly url: string
    ) {}

    /** Its stock entry (see `stock`). */
    get entry(): StockEntry {
        return [this.length, this.partNumber, this.url];
    }
}

/**
 * A shaft's lengths as it's sold, to choose from, after Custom, the nearest to 56 mm by default. Each is built as it's
 * sold: its `presetLength`, and its `factory` features (see `factory`), with nothing to choose about its ends. Custom
 * is the shortest of them it fits in, cut down (its `stock` is all of them, shortest first): its length is chosen, and
 * it has its factory features at one end, and its cut end to modify.
 */
export function presets(lengths: Preset[], factory: Record<string, string>): Node {
    let nearest = lengths[0]!;
    for (const preset of lengths) {
        if (Math.abs(preset.millimeters - 56) < Math.abs(nearest.millimeters - 56)) nearest = preset;
    }
    const shortestFirst = [...lengths].sort((a, b) => a.millimeters - b.millimeters);
    const custom = new Value("Custom", { stock: stock(...shortestFirst.map((preset) => preset.entry)), ...factory });
    return new Node(
        "length",
        [
            custom,
            ...lengths.map(
                (preset) => new Value(preset.name, { presetLength: preset.length, stock: stock(preset.entry), ...factory })
            )
        ],
        { displayName: "Length", default: nearest.name }
    );
}

/** Lengths sold in inches, each (length, part number), all on one page. */
export function inchPresets(url: string, ...sizes: [number, string][]): Preset[] {
    return sizes.map(
        ([length, partNumber]) => new Preset(`${pyFormatG(length)} in.`, length * 25.4, inch(length), partNumber, url)
    );
}

type Hole = [boolean, string, string, string];

// Tapped #10-32 at each end (std's hole table's names), `depth` deep
export function tapped10_32(depth: string): Hole {
    return [false, "#10", "32 tpi (UNF)", depth];
}

/**
 * A shaft's features as it's made: a tapped hole in each end, (metric, size, pitch, depth), with its size and pitch as
 * std's hole tables name them (null for none), and e-clip grooves, each (diameter, start, end), in millimeters,
 * measured from its first end.
 */
export function factory(hole: Hole | null, grooves: [number, number, number][]): Record<string, string> {
    const values: Record<string, string> = {
        factoryGrooves:
            "[" +
            grooves
                .map(
                    ([diameter, start, end]) =>
                        `{ ${string("diameter")} : ${mm(diameter)}, ${string("start")} : ${mm(start)}, ${string("end")} : ${mm(end)} }`
                )
                .join(", ") +
            "]"
    };
    if (hole !== null) {
        const [metric, size, pitch, depth] = hole;
        values.factoryHole =
            `{ ${string("metric")} : ${metric ? "true" : "false"}, ${string("size")} : ${string(size)}, ` +
            `${string("pitch")} : ${string(pitch)}, ${string("depth")} : ${depth} }`;
    }
    return values;
}

/**
 * A shaft.
 *
 * @param materialName Its material's name, which is shown only where the vendor sells the type and size in several.
 * @param options.predrilledHole The diameter of a hole through a solid spline shaft (hex shafts' come from their types).
 * @param options.presetLengths Its lengths as it's sold, to choose from (see `presets`).
 */
export function shaft(
    shaftType: string,
    size: string | null,
    materialName: string | null,
    partName: string,
    profile: Record<string, string>,
    material: string,
    appearance: string,
    lengths: string | null,
    options: { predrilledHole?: string; presetLengths?: Node } = {}
): Shaft {
    const presetLengths = options.presetLengths ?? null;
    return {
        type: shaftType,
        size,
        material: materialName,
        values: {
            ...profile,
            partName: string(partName),
            material,
            appearance,
            // Preset lengths each have their own
            ...(presetLengths === null ? { stock: lengths! } : {}),
            ...(options.predrilledHole ? { predrilledHoleDiameter: options.predrilledHole } : {})
        },
        presets: presetLengths
    };
}

export function hxl(inside: string): Record<string, string> {
    return { shaftType: "ShaftType.HXL", hxlInside: `HxlInside.${inside}` };
}

export function hex(hexType: string, size: string): Record<string, string> {
    return { shaftType: "ShaftType.HEX", hexType: `HexType.${hexType}`, hexSize: size };
}

export function spline(splineType: string): Record<string, string> {
    return { shaftType: "ShaftType.SPLINE", splineType: `SplineType.${splineType}` };
}

/**
 * A vendor's shafts, chosen by type, then size (for a hex), then material (only where the type and size come in
 * several), in the order they're listed, skipping a level with one option.
 */
export function vendor(name: string, shafts: Shaft[]): Value {
    const node = levelNode(shafts, "type");
    if (node === null) {
        // One shaft: its preset lengths, if any, are the choice
        return new Value(name, { vendor: string(name), ...shafts[0]!.values }, shafts[0]!.presets);
    }
    return new Value(name, { vendor: string(name) }, node);
}

type Level = "type" | "size" | "material";

/**
 * The choice at `level` (type, size, or material) between `shafts`, or the next level's where they share one option, or
 * null for one shaft.
 */
function levelNode(shafts: Shaft[], level: Level): Node | null {
    const options = new Set(shafts.map((item) => item[level]));
    const following = nextLevel(shafts, level);
    if (options.size === 1) return following === null ? null : levelNode(shafts, following);
    return new Node(level, choices(shafts, level), { displayName: level.slice(0, 1).toUpperCase() + level.slice(1) });
}

/** The options at `level` for `shafts`, each leading to the next level with several options, or a leaf. */
function choices(shafts: Shaft[], level: Level): Value[] {
    const groups = new Map<string | null, Shaft[]>();
    for (const item of shafts) {
        const key = item[level];
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(item);
    }
    const found: Value[] = [];
    for (const [option, group] of groups) {
        const following = nextLevel(group, level);
        const node = following === null ? null : levelNode(group, following);
        if (node === null) {
            if (group.length !== 1) throw new Error(`${option} needs a size or material to tell its shafts apart`);
            found.push(new Value(option!, group[0]!.values, group[0]!.presets));
        } else {
            found.push(new Value(option!, {}, node));
        }
    }
    return found;
}

/** The level after `level` for shafts which share it: size for hexes, then material, if there are several. */
function nextLevel(group: Shaft[], level: Level): Level | null {
    if (level === "type" && group[0]!.size !== null) return "size";
    if (group.length > 1) return "material";
    return null;
}

/** Stock sold in one length. */
export function one(length: string, partNumber: string, url: string): string {
    return stock([length, partNumber, url]);
}

// A #10-32 tap drill (#21), the hole through shafts which can be tapped #10-32 at their ends
export const TAP_10_32 = inch(0.159);

// SplineXS stub shafts are tapped #10-32 1/2 in. deep at each end, "for a 3/8 in. long bolt" (ThriftyBot's page)
export const SPLINE_XS_STUB_FACTORY = factory(tapped10_32(inch(0.5)), []);

// Lists VEX's too, whose own pages are gone
const DISCONTINUED_STOCK = "https://wcproducts.com/products/discontinued-systems-and-structure";

export function wcp(partNumber: string): string {
    return `https://wcproducts.com/products/${partNumber.toLowerCase()}`;
}

export function wcpShaft(
    shaftType: string,
    size: string,
    partName: string,
    profile: Record<string, string>,
    partNumber: string
): Shaft {
    return shaft(shaftType, size, null, partName, profile, "ALUMINUM", "BLACK", one(inch(36), partNumber, wcp(partNumber)));
}

/** HXL tube, chosen by its inside, then its material. */
function hxlTube(size: string, inside: string, wall: string, plastic: boolean, partNumber: string): Shaft {
    return shaft("HXL", `${size} inside, ${wall} wall`, plastic ? "Polycarbonate" : "Aluminum",
        `HXL Tube (WCP, ${wall} wall${plastic ? ", polycarbonate" : ""})`, hxl(inside),
        plastic ? "POLYCARBONATE" : "ALUMINUM_7005",
        plastic ? "STANDARD_COLORS[StandardColor.CLEAR_POLYCARBONATE]" : "BLACK", one(inch(47), partNumber, wcp(partNumber)));
}

// FRCDesign "Hex Shaft (WCP)" and "Spline - SplineXL (WCP)"; 1/2 in. rounded hex is most of their use. Its SplineXS
// shafts aren't in FRCDesign (they're from WCP's store)
export const WCP = vendor("WCP", [
    wcpShaft("Rounded hex", "1/2 in.", "Rounded Hex Shaft (WCP 1/2 in.)", hex("ROUNDED_HEX", HALF_INCH), "WCP-0914"),
    wcpShaft("Rounded hex", "3/8 in.", "Rounded Hex Shaft (WCP 3/8 in.)", hex("ROUNDED_HEX", THREE_EIGHTHS), "WCP-0911"),
    wcpShaft("Hex", "1/2 in.", "Hex Shaft (WCP 1/2 in.)", hex("STOCK", HALF_INCH), "WCP-0915"),
    wcpShaft("Hex", "3/8 in.", "Hex Shaft (WCP 3/8 in.)", hex("STOCK", THREE_EIGHTHS), "WCP-0912"),
    wcpShaft("Hex Lite", "1/2 in.", "Hex Lite Shaft (WCP 1/2 in.)", hex("HEX_LITE", HALF_INCH), "WCP-0917"),
    wcpShaft("Hex Lite", "3/8 in.", "Hex Lite Shaft (WCP 3/8 in.)", hex("HEX_LITE", THREE_EIGHTHS), "WCP-1418"),
    hxlTube("1 in.", "_1_IN", "1/16 in.", false, "WCP-2022"),
    hxlTube("1 in.", "_1_IN", "1/16 in.", true, "WCP-2094"),
    hxlTube("7/8 in.", "_7_8_IN", "1/8 in.", false, "WCP-2063"),
    hxlTube("7/8 in.", "_7_8_IN", "1/8 in.", true, "WCP-2185"),
    hxlTube("1-1/16 in.", "_1_1_16_IN", "1/32 in.", false, "WCP-2062"),
    shaft("SplineXL", null, null, "SplineXL Shaft (WCP)", spline("SPLINE_XL"), "ALUMINUM", "BLACK", one(inch(47), "WCP-0918 (Discontinued)", DISCONTINUED_STOCK)),
    // Its page has no drawing yet; assumed to have a through hole to tap #10-32, like ThriftyBot's 7075 stock. The
    // stub's ends look tapped, which the shaft's ends can draw
    shaft("SplineXS", null, "Aluminum", "SplineXS Shaft (WCP, aluminum)", spline("SPLINE_XS"), "ALUMINUM", "BLACK",
        one(inch(36), "WCP-1379", wcp("WCP-1379")), { predrilledHole: TAP_10_32 }),
    shaft("SplineXS stub", null, "Steel", "SplineXS Stub Shaft (WCP, steel)", spline("SPLINE_XS"), "STEEL", "BLACK", null,
        { presetLengths: presets(inchPresets(wcp("WCP-0946"), [3, "WCP-0946"]), SPLINE_XS_STUB_FACTORY) })
]);

/** REV's page for a part, or a search for it, as some parts' pages are only reachable from their families'. */
export function rev(partNumber: string): string {
    if (partNumber === "REV-41-3205" || partNumber === "REV-41-6457") {
        return `https://www.revrobotics.com/${partNumber.toLowerCase()}/`;
    }
    return `https://www.revrobotics.com/search.php?search_query=${partNumber}&section=product`;
}

// FRCDesign "Hex Shaft (REV)", "Spline - MAXSpline (REV)", and "Spline - 15t SplineXS (REV)". The SplineXS shaft is solid
// stainless steel, for cutting (REV-41-6457-DR.pdf)
export const REV = vendor("REV", [
    shaft("Rounded hex", "1/2 in.", null, "Rounded Hex Shaft (REV 1/2 in.)", hex("ROUNDED_HEX", HALF_INCH), "ALUMINUM", "BLACK",
        one(inch(36), "REV-21-1135", rev("REV-21-1135"))),
    shaft("UltraHex", "1/2 in.", null, "UltraHex Shaft (REV 1/2 in.)", hex("ULTRA_HEX", HALF_INCH), "ALUMINUM", "MEDIUM_GRAY",
        one(inch(72), "REV-41-3205", rev("REV-41-3205"))),
    shaft("MAXSpline", null, null, "MAXSpline Shaft (REV)", spline("MAX_SPLINE"), "ALUMINUM", "MEDIUM_GRAY",
        one(inch(47), "REV-21-2520", rev("REV-21-2520"))),
    shaft("SplineXS", null, null, "SplineXS Shaft (REV)", spline("SPLINE_XS"), "STAINLESS_STEEL", "STEEL_GRAY",
        one(mm(480), "REV-41-6457", rev("REV-41-6457")))
]);

export const AM_CHURRO_URL = "https://andymark.com/products/1-2-in-churro-different-lengths";
export const AM_CHURRO_LITE_URL = "https://andymark.com/products/3-8-in-churro-lite-different-lengths";
export const AM_HEX_URL = "https://andymark.com/products/0-5-in-7075-aluminum-hex-shaft-stock";
export const AM_STEEL_HEX_URL = "https://andymark.com/products/3-8-in-steel-hex-shaft-stock";

/** Stock sold in several lengths (in inches), each (length, part number), all on one page. */
export function lengths(url: string, ...sizes: [number, string][]): string {
    return stock(...sizes.map(([length, partNumber]): StockEntry => [inch(length), partNumber, url]));
}

// FRCDesign "Hex Shaft (AM)": mostly 1/2 in. churro, then 1/2 in. hex. Lengths from AndyMark's store; its 1/2 in. steel
// and 3/8 in. 7075 hex (am-0856, am-3807) aren't sold anymore
export const ANDYMARK = vendor("AndyMark", [
    shaft("Churro", "1/2 in.", null, "Churro Shaft (AndyMark 1/2 in.)", hex("CHURRO", HALF_INCH), "ALUMINUM", "MEDIUM_GRAY",
        lengths(AM_CHURRO_URL, [2.48, "am-3399"], [3.375, "am-2569"], [3.875, "am-3087"], [6.25, "am-5724"],
            [11.25, "am-3398"], [12, "am-3101-1"], [17.313, "am-5218"], [17.8, "am-3101-1780"],
            [24, "am-3101-2"], [36, "am-3101-3"], [47, "am-3101-4700"])),
    shaft("Hex", "1/2 in.", "7075", "Hex Shaft (AndyMark 1/2 in., 7075)", hex("STOCK", HALF_INCH), "ALUMINUM_7075", "MEDIUM_GRAY",
        lengths(AM_HEX_URL, [12, "am-2291-1"], [47, "am-2291-4700"])),
    shaft("Churro Lite", "3/8 in.", null, "Churro Lite Shaft (AndyMark 3/8 in.)", hex("CHURRO", THREE_EIGHTHS), "ALUMINUM",
        "MEDIUM_GRAY", lengths(AM_CHURRO_LITE_URL, [10.5, "am-5867"], [36, "am-3666-3"], [47, "am-3666-4700"])),
    shaft("Hex", "3/8 in.", "Steel", "Hex Shaft (AndyMark 3/8 in., steel)", hex("STOCK", THREE_EIGHTHS), "STEEL", "STEEL_GRAY",
        lengths(AM_STEEL_HEX_URL, [1.85, "am-2356"], [12, "am-2356-1"], [36, "am-2356-3"], [47, "am-2356-4700"]))
]);

export const SWYFT_URL = "https://swyftrobotics.com/structure/swyft-axles";

// FRCDesign "Hex Shaft (SWYFT)": nearly all 7075
export const SWYFT = vendor("Swyft", [
    shaft("Rounded hex", "1/2 in.", "7075", "Rounded Hex Shaft (Swyft 1/2 in., 7075)", hex("ROUNDED_HEX", HALF_INCH),
        "ALUMINUM_7075", "BLACK", one(inch(36), "SR-AXLE-HEX-0.5in-36in-AL7075", SWYFT_URL)),
    shaft("Rounded hex", "1/2 in.", "6061", "Rounded Hex Shaft (Swyft 1/2 in., 6061)", hex("ROUNDED_HEX", HALF_INCH),
        "ALUMINUM", "BLACK", one(inch(36), "SR-AXLE-HEXtoSPLINE-0.5in-36in-AL6061", SWYFT_URL))
]);

// FRCDesign "Hex Shaft (VEX)": ThunderHex is VEX's rounded hex
export const VEX = vendor("VEX", [
    shaft("ThunderHex", "1/2 in.", null, "ThunderHex Shaft (VEX 1/2 in.)", hex("ROUNDED_HEX", HALF_INCH), "ALUMINUM", "BLACK",
        one(inch(36), "217-8631 (Discontinued)", DISCONTINUED_STOCK)),
    shaft("ThunderHex", "3/8 in.", null, "ThunderHex Shaft (VEX 3/8 in.)", hex("ROUNDED_HEX", THREE_EIGHTHS), "ALUMINUM", "BLACK",
        one(inch(36), "217-5837 (Discontinued)", DISCONTINUED_STOCK)),
    shaft("Hex", "1/2 in.", null, "Hex Shaft (VEX 1/2 in.)", hex("STOCK", HALF_INCH), "ALUMINUM", "MEDIUM_GRAY",
        one(inch(36), "217-2753 (Discontinued)", DISCONTINUED_STOCK)),
    shaft("Hex", "3/8 in.", null, "Hex Shaft (VEX 3/8 in.)", hex("STOCK", THREE_EIGHTHS), "ALUMINUM", "MEDIUM_GRAY",
        one(inch(36), "217-2754 (Discontinued)", ""))
]);

export function ttb(handle: string): string {
    return `https://www.thethriftybot.com/products/${handle}`;
}

export const TTB_SPLINE_XS_URL = ttb("pre-order-splinexs-shafts");

// FRCDesign "Hex Shaft (TTB)" and "Spline - 15t SplineXS (TTB)". Its SplineXS stub shafts are 1045 steel, tapped #10-32 at
// each end; its 7075 SplineXS stock "includes a thru hole for tapping to 10-32" (its ends aren't tapped), and its steel
// stock "does not include a thru hole"
export const TTB = vendor("ThriftyBot", [
    shaft("Rounded hex", "1/2 in.", "7075", "Rounded Hex Shaft (ThriftyBot 1/2 in., 7075)", hex("ROUNDED_HEX", HALF_INCH),
        "ALUMINUM_7075", "BLACK",
        one(inch(36), "TTB-0069", ttb("copy-of-qty-1-36-inch-long-1-2-rounded-hex-shaft-7075-aluminum"))),
    shaft("Rounded hex", "1/2 in.", "6061", "Rounded Hex Shaft (ThriftyBot 1/2 in., 6061)", hex("ROUNDED_HEX", HALF_INCH),
        "ALUMINUM", "BLACK", one(inch(36), "TTB-0068", ttb("qty-1-36-inch-long-1-2-rounded-hex-shaft-6061-aluminum"))),
    shaft("Rounded hex", "3/8 in.", null, "Rounded Hex Shaft (ThriftyBot 3/8 in.)", hex("ROUNDED_HEX", THREE_EIGHTHS),
        "ALUMINUM", "BLACK", one(inch(36), "TTB-0265", ttb("3-8-rounded-hex-shaft-stock-36-long"))),
    shaft("SplineXS", null, "7075", "SplineXS Shaft (ThriftyBot, 7075)", spline("SPLINE_XS"), "ALUMINUM_7075", "BLACK",
        one(inch(36), "TTB-0357", TTB_SPLINE_XS_URL), { predrilledHole: TAP_10_32 }),
    shaft("SplineXS", null, "Steel", "SplineXS Shaft (ThriftyBot, steel)", spline("SPLINE_XS"), "STEEL", "STEEL_GRAY",
        one(inch(36), "TTB-0366", TTB_SPLINE_XS_URL)),
    shaft("SplineXS stub", null, "Steel", "SplineXS Stub Shaft (ThriftyBot, steel)", spline("SPLINE_XS"), "STEEL",
        "STEEL_GRAY", null,
        { presetLengths: presets(inchPresets(TTB_SPLINE_XS_URL, [2, "TTB-0301"], [2.5, "TTB-0303"]), SPLINE_XS_STUB_FACTORY) })
]);

/**
 * goBILDA's lengths (in millimeters), each its own SKU, like 2106-4008-0560 for 56 mm, with a page each (2102 and 2104
 * are numbered by the millimeter, not the tenth).
 */
export function gobildaPresets(series: string, profile: string, name: string, lengths: number[]): Preset[] {
    return lengths.map((length) => {
        const number = series !== "2102" && series !== "2104" ? pyRoundInt(length * 10) : pyRoundInt(length);
        return new Preset(
            `${pyFormatG(length)} mm`,
            length,
            mm(length),
            `${series}-${profile}-${String(number).padStart(4, "0")}`,
            `https://www.gobilda.com/${name}-${pyFormatG(length)}mm-length/`
        );
    });
}

export const REX_8_LENGTHS = [24, 32, 40, 43, 48, 52, 54, 56, 64, 72, 80, 88, 96, 104, 112, 120, 144, 168, 192, 216, 240,
    264, 288, 312, 336, 384, 432, 624];
export const REX_12_LENGTHS = [32, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 144, 168, 192, 216, 240, 264, 288, 312,
    336, 384, 432, 528, 624];
export const REX_12_ALUMINUM_LENGTHS = [43, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 144, 192, 240, 288, 336, 384, 432,
    528, 624, 1200];
export const REX_12_PLAIN_LENGTHS = [100, 140, 180];

/** Tapped M4 (coarse) at each end, `depth` millimeters deep. */
export function tappedM4(depth: number): Hole {
    return [true, "M4", "0.70 mm (Coarse)", mm(depth)];
}

// From goBILDA's STEP files. 8mm REX with an e-clip: an e-clip groove 6 mm across, 3.2 to 4 mm from one end; 12mm: two,
// 9 mm across, 3 to 4 and 10 to 11 mm from one end (the e-clip goes in either). The others have no grooves, and the
// plain stainless 12mm ones no holes
export const REX_8_ECLIP_FACTORY = factory(tappedM4(11), [[6, 3.2, 4]]);
export const REX_12_ECLIP_FACTORY = factory(tappedM4(12), [
    [9, 3, 4],
    [9, 10, 11]
]);
export const REX_12_ALUMINUM_FACTORY = factory(tappedM4(14), []);
export const REX_12_PLAIN_FACTORY = factory(null, []);

// FRCDesign FTC "Custom Shaft": 8mm REX is nearly all of its use. REX is goBILDA's rounded hex: an 8 mm (or 12 mm) round
// and a 7 mm (or 11 mm) hex (the STEP files). goBILDA sells each length: its whole stainless steel catalog (with an
// e-clip and its grooves, and the 12 mm without, untapped) and its aluminum 12 mm
// (https://www.gobilda.com/stainless-steel-rex-shafting/, https://www.gobilda.com/aluminum-rex-shafting/). It only
// sells REX, so its types are its sizes, with an e-clip or without, which the precondition shows Flip ends for. It
// sells no 8mm REX shaft without one (only standoffs). A custom REX shaft is one of them cut down (Length's Custom)
// TODO: goBILDA's D-shafts and round shafts; REV's 5mm hex. 8mm REX standoffs (aluminum) are left out: they're standoffs
export const GOBILDA = vendor("goBILDA", [
    shaft("8 mm REX (e-clip)", null, null, "8mm REX Shaft with E-Clip (goBILDA)", hex("ROUNDED_HEX", "HexSize._7_MM"),
        "STAINLESS_STEEL", "STEEL_GRAY", null,
        { presetLengths: presets(gobildaPresets("2106", "4008", "8mm-rex-shaft-with-e-clip-stainless-steel", REX_8_LENGTHS),
            REX_8_ECLIP_FACTORY) }),
    shaft("12 mm REX (e-clip)", null, null, "12mm REX Shaft with E-Clip (goBILDA)", hex("ROUNDED_HEX", "HexSize._11_MM"),
        "STAINLESS_STEEL", "STEEL_GRAY", null,
        { presetLengths: presets(gobildaPresets("2109", "4012", "12mm-rex-shaft-with-e-clip-stainless-steel", REX_12_LENGTHS),
            REX_12_ECLIP_FACTORY) }),
    shaft("12 mm REX", null, "Stainless steel", "12mm REX Shaft (goBILDA, stainless steel)", hex("ROUNDED_HEX", "HexSize._11_MM"),
        "STAINLESS_STEEL", "STEEL_GRAY", null,
        { presetLengths: presets(gobildaPresets("2102", "0012", "12mm-rex-shaft-stainless-steel", REX_12_PLAIN_LENGTHS),
            REX_12_PLAIN_FACTORY) }),
    shaft("12 mm REX", null, "Aluminum", "12mm REX Shaft (goBILDA, aluminum)", hex("ROUNDED_HEX", "HexSize._11_MM"),
        "ALUMINUM", "MEDIUM_GRAY", null,
        { presetLengths: presets(gobildaPresets("2104", "0012", "12mm-rex-shaft-aluminum", REX_12_ALUMINUM_LENGTHS),
            REX_12_ALUMINUM_FACTORY) })
]);

// AndyMark's Robits FTC system: 3/8 in. steel hex, in lengths on its grid, tapped #10-32 0.7 in. deep at each end (its
// STEP files)
export const ROBITS = vendor("AndyMark", [
    shaft("3/8 in. Robits hex", null, null, "Robits Hex Shaft (AndyMark 3/8 in.)", hex("STOCK", THREE_EIGHTHS), "STEEL", "STEEL_GRAY",
        null,
        { presetLengths: presets(
            inchPresets("https://andymark.com/products/robits-hex-shafts",
                ...[2, 3, 4, 6, 8, 10, 12].map((n): [number, string] => [n, `am-5003-${String(n * 100).padStart(4, "0")}`])),
            factory(tapped10_32(inch(0.7)), [])) })
]);

/** WCP's HXL tube is 7005-T5. */
const ALUMINUM_7005 = 'const ALUMINUM_7005 = material("Aluminum - 7005", 2.78 * gram / centimeter ^ 3);';

export const CONTENTS = [
    new Import("released/shaft/robotShaftCommon.fs"),
    new Import("core/robotProperties.fs"),
    new Import("color/colorTables.gen.fs"),
    new Code(ALUMINUM_7005),
    new Table("tappedHoleTable", tappedHole),
    new Table("clearanceHoleTable", clearanceHole),
    new Table("frcShaftTable", new Node("vendor", [WCP, REV, ANDYMARK, SWYFT, VEX, TTB])),
    new Table("ftcShaftTable", new Node("vendor", [GOBILDA, ROBITS]))
];
