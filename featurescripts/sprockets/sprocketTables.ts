/**
 * Every vendor's sprockets FRCDesignLib carries, generated for FRCDesignApp: their names, part numbers and weights, and
 * the dimensions each is built from (`CATALOG`).
 *
 * The studio asks Vendor, Chain, Bore and Teeth, each shown only where more than one is made with the choices before it
 * (`LookupTable`). Teeth names the material too, as `16T Steel`, and where a vendor makes two of a kind, which:
 * `16T Aluminum (Double)`. WCP's #25 chain in tube sprockets aren't offered.
 *
 * Dimensions are in inches, from the vendors' STEP files; WCP's drawings are in `vendor/`, with the volumes of every
 * vendor's STEP file (`volumes.json`), which the tests compare.
 */

import { ConfiguredStudio, type Input, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { fsFields, fsMap, type Key, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { boreEnum } from "../core/lib/bores.ts";
import { listedPartNumber, productPage, searchUrl } from "../core/lib/pages.ts";
import { andymarkPlate, type Cuts, cutsFields, revBillet, revPlate, ttbBillet, ttbPlate, wcpPlate } from "./lib/shapes.ts";
import { ANDYMARK_POUNDS, REV_GRAMS } from "./lib/weights.ts";

const INCH = 0.0254;

// Configuration

export const SprocketVendor = new Enum("SprocketVendor", ["WCP", "AM", "REV", "TTB"], {
    WCP: "WCP",
    AM: "AndyMark",
    REV: "REV",
    TTB: "ThriftyBot"
});
/** Each vendor's full name, as its parts' Vendor property has it. */
const VENDOR_NAMES: Record<string, string> = {
    WCP: "West Coast Products",
    AM: "AndyMark",
    REV: "REV Robotics",
    TTB: "The Thrifty Bot"
};
export const SprocketBore = boreEnum("SprocketBore", ["SPLINE_XS", "HEX_1_2", "HXL", "ROUNDED_HEX_1_2", "HEX_3_8", "KEY_8MM", "SPLINE_XL", "MAX_SPLINE", "BEARING", "FALCON"]);
export const SprocketChain = new Enum("SprocketChain", ["ANSI_25", "ANSI_35"], { ANSI_25: "#25", ANSI_35: "#35" });
export const SprocketMaterial = new Enum("SprocketMaterial", ["ALUMINUM", "STEEL"], { ALUMINUM: "Aluminum", STEEL: "Steel" });
/** What tells a vendor's sprockets with the same teeth apart, where it makes more than one on a bore. */
export const VARIANTS = ["SINGLE_HUB", "DOUBLE", "PLATE", "BILLET"] as const;
export type Variant = (typeof VARIANTS)[number];
const VARIANT_NAMES: Record<Variant, string> = { SINGLE_HUB: "Single Hub", DOUBLE: "Double", PLATE: "Plate", BILLET: "Billet" };

const CHAIN_NUMBERS: Record<string, string> = { ANSI_25: "25", ANSI_35: "35" };

/** Toothed plates' thicknesses, by their family. WCP's plate sprockets are 3 mm and 4 mm plate. */
const THICKNESSES = {
    WCP_HUB_25: 0.11,
    WCP_HUB_35: 0.169,
    WCP_PLATE_25: 0.11811,
    WCP_PLATE_35: 0.15748,
    AM_HUB_25: 0.102,
    AM_HUB_35: 0.154,
    AM_PLATE_25: 0.118,
    AM_PLATE_35: 0.157,
    AM_SERIES_25: 0.11,
    AM_PINION_25: 0.116,
    REV_25: 0.118,
    REV_HUB_35: 0.188,
    REV_BILLET_25: 0.0625,
    REV_BILLET_35: 0.125,
    TTB_25: 0.11,
    TTB_35: 0.17,
    TTB_DOUBLE_25: 0.095
} as const;

/** A cylinder on the axis, from `bottom` to `top`. Its ends inside a plate stop at the plate's middle. */
interface Hub {
    diameter: number;
    bottom: number;
    top: number;
}

/** What a sprocket is built from, centered on its teeth. */
interface Build {
    plate: keyof typeof THICKNESSES;
    /** The middles of its toothed plates, where it has more than one. */
    rows?: number[];
    hubs?: Hub[];
    /** A billet's: its toothed rim is this in radius inside, within its hub. */
    rimInner?: number;
    cuts?: Cuts;
}

const hub = (diameter: number, half: number): Hub => ({ diameter, bottom: -half, top: half });
/** A toothed plate, on a hub sticking out as far either side. */
const hubbed = (plate: Build["plate"], diameter: number, half: number): Build => ({ plate, hubs: [hub(diameter, half)] });
/** A billet `rim` in radius, `half` either side of the middle, with a toothed rim. */
const billet = (plate: Build["plate"], rim: number, half: number, cuts: Cuts): Build => ({ plate, hubs: [hub(2 * rim, half)], rimInner: pyRound(rim - 0.03, 6), cuts });
/** Two toothed plates, `row` either side of the middle. */
const double = (plate: Build["plate"], row: number, hubs: Hub[]): Build => ({ plate, rows: [-row, row], hubs });

// Bores

/** A bore, as `boreTool` (core/bore.fs) makes it. `clearance` is over its shaft's size, `across`. */
interface BoreSpec {
    shape: "HEX" | "ROUND" | "SPLINE" | "HXL";
    across: number;
    clearance?: number;
    spline?: "SPLINE_XS" | "SPLINE_XL" | "MAX_SPLINE";
    roundedDiameter?: number;
    /** Its outline, in millimeters, in place of its shape's. */
    outline?: number[][];
}

const at = (radius: number, degrees: number): number[] => {
    const angle = (degrees * Math.PI) / 180;
    return [pyRound(radius * Math.cos(angle), 4), pyRound(radius * Math.sin(angle), 4)];
};

/** An 8 mm bore with a 2 mm keyway along +Y, reaching 5 mm from the axis, in millimeters, as `skSection` draws it. */
function keyedOutline(): number[][] {
    const [radius, half, reach] = [4, 1, 5];
    const [x, y] = at(radius, (Math.acos(half / radius) * 180) / Math.PI);
    return [
        [1, x!, y!, 0, -radius, -x!, y!],
        [0, -x!, y!, -half, reach],
        [0, -half, reach, half, reach],
        [0, half, reach, x!, y!]
    ];
}

/** The Falcon 500's 14 tooth spline, in millimeters, as `skSection` draws it, its flanks straight. */
function falconOutline(): number[][] {
    const teeth = 14;
    return Array.from({ length: teeth }, (_, tooth) => {
        const angle = (tooth * 360) / teeth;
        const [root, flank, tip] = [3.289, 3.8, 3.983];
        return [
            [1, ...at(root, angle - 4.65), ...at(root, angle), ...at(root, angle + 4.65)],
            [0, ...at(root, angle + 4.65), ...at(flank, angle + 9.6)],
            [1, ...at(flank, angle + 9.6), ...at(tip, angle + 180 / teeth), ...at(flank, angle + 360 / teeth - 9.6)],
            [0, ...at(flank, angle + 360 / teeth - 9.6), ...at(root, angle + 360 / teeth - 4.65)]
        ];
    }).flat();
}

const BORES: Record<string, BoreSpec> = {
    // The fit nearest WCP-1019's and WCP-1020's volumes
    SPLINE_XS: { shape: "SPLINE", spline: "SPLINE_XS", across: 0.31496 },
    HEX_1_2: { shape: "HEX", across: 0.5, clearance: 0.002 },
    ROUNDED_HEX_1_2: { shape: "HEX", across: 0.5, clearance: 0.002, roundedDiameter: 0.543 },
    HEX_3_8: { shape: "HEX", across: 0.375, clearance: 0.001 },
    KEY_8MM: { shape: "ROUND", across: 0.31496, outline: keyedOutline() },
    SPLINE_XL: { shape: "SPLINE", spline: "SPLINE_XL", across: 1.375 },
    HXL: { shape: "HXL", across: 1.1245 },
    MAX_SPLINE: { shape: "SPLINE", spline: "MAX_SPLINE", across: 1.375 },
    BEARING: { shape: "ROUND", across: 1.125, clearance: 0.001 },
    FALCON: { shape: "ROUND", across: 0.31496, outline: falconOutline() }
};

/** How far a sprocket's hex is turned from having a corner on X: WCP's and REV's have a flat facing it. */
const hexAngle = (vendor: string): number => (vendor === "WCP" || vendor === "REV" ? 30 : 0);

/** Where one of its rollers' seats is: on +Y, but AndyMark puts a tooth on -Y. */
const clocking = (sprocket: CatalogPart): number => (sprocket.vendor === "AM" ? pyRound(-90 + 180 / sprocket.teeth, 6) : 90);

// Catalog

/** One of the sprockets the set makes. */
interface CatalogPart {
    vendor: string;
    sku: string;
    name: string;
    teeth: number;
    chain: string;
    bore: string;
    material: string;
    /** An aluminum one's alloy: 7075 by default. */
    alloy?: "6061" | "7075";
    /** What its Teeth option names besides its teeth and material, where its vendor makes another like it. */
    variant?: Variant;
    /** Its weight, in pounds, as WCP lists it. */
    weight?: number;
    build: Build;
}

/** A sprocket's published weight, in kilograms, or none where its vendor publishes none (lib/weights.ts). */
export function publishedMass(sprocket: CatalogPart): number | undefined {
    if (sprocket.weight !== undefined) return sprocket.weight * 0.45359237;
    const pounds = ANDYMARK_POUNDS[sprocket.sku];
    if (pounds !== undefined) return pounds * 0.45359237;
    const grams = REV_GRAMS[sprocket.sku];
    return grams === undefined ? undefined : grams / 1000;
}

/** A sprocket's published weight as FeatureScript, in the unit its vendor publishes it in. */
function publishedMassField(sprocket: CatalogPart): Record<string, string> {
    const pounds = sprocket.weight ?? ANDYMARK_POUNDS[sprocket.sku];
    if (pounds !== undefined) return { mass: `${number(pounds)} * pound` };
    const grams = REV_GRAMS[sprocket.sku];
    return grams === undefined ? {} : { mass: `${number(grams)} * gram` };
}

const [AL, ST] = ["ALUMINUM", "STEEL"];
const range = (from: number, to: number, step: number): number[] => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);

const part = (
    vendor: string,
    sku: string,
    teeth: number,
    chain: string,
    bore: string,
    material: string,
    name: string,
    extra: Pick<CatalogPart, "build" | "variant" | "alloy" | "weight">
): CatalogPart => ({ vendor, sku, name, teeth, chain, bore, material, ...extra });

// WCP's hub sprockets are 3/8 in (#25) and 17/32 in (#35) wide
const wcpHub =
    (chain: string, plate: Build["plate"], half: number) =>
    (sku: string, teeth: number, bore: string, material: string, boreName: string, weight: number | undefined, diameter = 0.75): CatalogPart =>
        part("WCP", sku, teeth, chain, bore, material, `${teeth}t ${SprocketMaterial.names![material]} Double Hub Sprocket (#${CHAIN_NUMBERS[chain]} Chain, ${boreName} Bore)`, {
            weight,
            build: hubbed(plate, diameter, half)
        });
const hub25 = wcpHub("ANSI_25", "WCP_HUB_25", 0.1875);
const hub35 = wcpHub("ANSI_35", "WCP_HUB_35", 0.2656);
const VEX_HUB: Build = { plate: "WCP_HUB_25", hubs: [{ diameter: 1, bottom: -0.3062, top: 0 }] };

/** How far out the windows of WCP's larger plates reach, by teeth. */
const WCP_WINDOWS: Record<string, Record<number, number>> = {
    ANSI_25: { 60: 1.8216, 66: 2.0602, 72: 2.2989, 84: 2.7762 },
    ANSI_35: { 42: 1.907, 48: 2.2648, 54: 2.6227, 60: 2.9806, 66: 3.3386, 72: 3.6965, 84: 4.4125 }
};
/** What's cut from one of WCP's plates: nothing from the smallest, and its bolts' holes on X from the rest, or on Y. */
function wcpCuts(teeth: number, chain: string): Cuts | undefined {
    const is25 = chain === "ANSI_25";
    if (teeth < (is25 ? 36 : 24)) return undefined;
    const last = is25 ? (teeth >= 60 ? 2 : 1) : teeth >= 84 ? 4 : teeth >= 60 ? 3 : teeth >= 42 ? 2 : 1;
    return wcpPlate({ far: teeth >= (is25 ? 42 : 30), last, window: WCP_WINDOWS[chain]![teeth], turn: !is25 && teeth % 4 ? 90 : 0 });
}
const plate = (sku: string, teeth: number, chain: string, bore: string, weight: number): CatalogPart =>
    part("WCP", sku, teeth, chain, bore, AL, `${teeth}t Aluminum Plate Sprocket (#${CHAIN_NUMBERS[chain]} Chain, ${bore === "HXL" ? "HXL" : "SplineXL"} Bore)`, {
        weight,
        build: { plate: chain === "ANSI_25" ? "WCP_PLATE_25" : "WCP_PLATE_35", cuts: wcpCuts(teeth, chain) }
    });

/** REV's billets, by chain and teeth: their rims' radii, their last ring of holes, and which windows go through. */
const REV_BILLETS: Record<string, Record<number, [rim: number, last: number, through?: "six" | "two"]>> = {
    ANSI_25: { 40: [1.429, 1], 48: [1.746, 1.5, "two"], 56: [2.067, 1.5, "two"], 64: [2.383, 2, "six"], 72: [2.701, 2, "six"] },
    ANSI_35: {
        28: [1.444, 1],
        32: [1.682, 1],
        36: [1.92, 1.5],
        40: [2.159, 1.5],
        44: [2.397, 2, "six"],
        48: [2.636, 2, "six"],
        52: [2.874, 2.5, "six"],
        56: [3.113, 2.5, "six"],
        60: [3.351, 2.5, "six"],
        64: [3.59, 3, "six"],
        68: [3.829, 3.5, "six"],
        72: [4.067, 3.5, "six"],
        76: [4.306, 3.5, "six"],
        80: [4.545, 4, "six"]
    }
};
function revBilletBuild(chain: string, teeth: number): Build {
    const [rim, last, through] = REV_BILLETS[chain]![teeth]!;
    const web = { ring: chain === "ANSI_25" ? 0.03125 : 0.0625, bolts: 0.03125 };
    return billet(chain === "ANSI_25" ? "REV_BILLET_25" : "REV_BILLET_35", rim, 0.25, revBillet(rim, last, web, through));
}

const ttbPlateBuild = (chain: string, ...cuts: Parameters<typeof ttbPlate>): Build => ({ plate: chain === "ANSI_25" ? "TTB_25" : "TTB_35", cuts: ttbPlate(...cuts) });
const ttbBilletBuild = (chain: string, rim: number, ...cuts: Parameters<typeof ttbBillet>): Build =>
    billet(chain === "ANSI_25" ? "TTB_25" : "TTB_35", rim, 0.225, ttbBillet(...cuts));
/** The Thrifty Bot's plates and billets on a bearing, by chain: their teeth, kind and part number. */
const TTB_BEARING: Record<string, [teeth: number, variant: "PLATE" | "BILLET", sku: string, build: Build][]> = {
    ANSI_25: [
        [36, "BILLET", "0248", ttbBilletBuild("ANSI_25", 1.25, 1)],
        [36, "PLATE", "0274", ttbPlateBuild("ANSI_25", 1)],
        [48, "PLATE", "0275", ttbPlateBuild("ANSI_25", 1)],
        [60, "BILLET", "0249", ttbBilletBuild("ANSI_25", 2.235, 1.5, { outer: 1.9847, spoke: 0.88, innerFillet: 0.25, outerFillet: 0.25 }, [1.46, 1.75])],
        [60, "PLATE", "0276", ttbPlateBuild("ANSI_25", 1.5)],
        [72, "PLATE", "0277", ttbPlateBuild("ANSI_25", 2, { outer: 2.0615, fillet: 0.25 })],
        [84, "BILLET", "0285", ttbBilletBuild("ANSI_25", 3.191, 2.5, { outer: 2.9407, spoke: 0.75, innerFillet: 0.2362, outerFillet: 0.5 }, [1.5, 2.75])],
        [84, "PLATE", "0278", ttbPlateBuild("ANSI_25", 2.5)]
    ],
    ANSI_35: [
        [24, "PLATE", "0279", ttbPlateBuild("ANSI_35", 1)],
        [36, "BILLET", "0245", ttbBilletBuild("ANSI_35", 1.968, 1.5, { outer: 1.718, spoke: 0.9, innerFillet: 0.1, outerFillet: 0.1 })],
        [36, "PLATE", "0280", ttbPlateBuild("ANSI_35", 1.5)],
        [48, "PLATE", "0281", ttbPlateBuild("ANSI_35", 2)],
        [60, "BILLET", "0246", ttbBilletBuild("ANSI_35", 3.403, 2.5, { outer: 3.1527, spoke: 0.75, innerFillet: 0.2362, outerFillet: 0.25 }, [1.5, 2.75])],
        [60, "PLATE", "0284", ttbPlateBuild("ANSI_35", 2.5, { outer: 2.7313, fillet: 0.5 })],
        [72, "PLATE", "0282", ttbPlateBuild("ANSI_35", 3.5, { outer: 3.4468, fillet: 0.5 })],
        [84, "BILLET", "0247", ttbBilletBuild("ANSI_35", 4.836, 4, { outer: 4.5861, spoke: 0.75, innerFillet: 0.2362, outerFillet: 0.75 }, [1.5, 4.25])],
        [84, "PLATE", "0283", ttbPlateBuild("ANSI_35", 4, { outer: 4.163, fillet: 0.5 })]
    ]
};

/**
 * Every sprocket on WCP's #25, #35 and HXL plate sprocket pages but its chain in tube ones, with its name and weight as
 * WCP lists them, then every other vendor's FRCDesignLib carries.
 */
export const CATALOG: CatalogPart[] = [
    // #25 Sprockets: motor pinions; the drawing "Web-SplineXS Sprockets.pdf", and "Web-#25 Double Hub Sprockets.pdf"
    hub25("WCP-1019", 10, "SPLINE_XS", ST, "8mm SplineXS", 0.025, 0.5625),
    hub25("WCP-1020", 12, "SPLINE_XS", ST, "8mm SplineXS", 0.032, 0.5625),
    hub25("WCP-1419", 10, "KEY_8MM", ST, "8mm Key", 0.024, 0.5625),
    hub25("WCP-0576", 12, "ROUNDED_HEX_1_2", ST, '1/2" Rounded Hex', 0.026, 0.6875),
    hub25("WCP-0577", 14, "HEX_1_2", ST, '1/2" Hex', 0.039),
    hub25("WCP-0578", 16, "HEX_1_2", ST, '1/2" Hex', 0.048),
    hub25("WCP-0558", 16, "HEX_1_2", AL, '1/2" Hex', 0.017),
    hub25("WCP-0579", 17, "HEX_1_2", AL, '1/2" Hex', 0.019),
    hub25("WCP-0559", 18, "HEX_1_2", AL, '1/2" Hex', 0.021),
    hub25("WCP-0580", 20, "HEX_1_2", AL, '1/2" Hex', 0.025),
    hub25("WCP-0560", 22, "HEX_1_2", AL, '1/2" Hex', 0.029),
    hub25("WCP-0581", 24, "HEX_1_2", AL, '1/2" Hex', 0.035),
    hub25("WCP-2101", 26, "HEX_1_2", AL, '1/2" Hex', 0.04),
    hub25("WCP-2102", 28, "HEX_1_2", AL, '1/2" Hex', 0.045),
    hub25("WCP-2103", 30, "HEX_1_2", AL, '1/2" Hex', 0.052),
    hub25("WCP-2104", 32, "HEX_1_2", AL, '1/2" Hex', 0.058),
    hub25("WCP-2105", 34, "HEX_1_2", AL, '1/2" Hex', 0.066),
    hub25("WCP-2106", 36, "HEX_1_2", AL, '1/2" Hex', 0.073),
    // VEX's part numbers, sold by WCP: "Web-#25 Hub Sprockets.pdf"
    ...([[16, "217-5833", 0.028], [18, "217-5834", 0.031], [22, "217-5835", 0.041]] as const).map(([teeth, sku, weight]) =>
        part("WCP", sku, teeth, "ANSI_25", "HEX_3_8", AL, `${teeth}T Aluminum Hub Sprocket (#25 Chain, 3/8" Hex Bore)`, { weight, build: VEX_HUB })
    ),
    // "Web-#25 Plate Sprockets.pdf"
    plate("WCP-0964", 24, "ANSI_25", "SPLINE_XL", 0.02),
    plate("WCP-0965", 30, "ANSI_25", "SPLINE_XL", 0.037),
    plate("WCP-0969", 54, "ANSI_25", "SPLINE_XL", 0.151),
    plate("WCP-0971", 66, "ANSI_25", "SPLINE_XL", 0.186),
    plate("WCP-0972", 72, "ANSI_25", "SPLINE_XL", 0.209),
    // #35 Sprockets: "Web-#35 Double Hub Sprockets.pdf"
    hub35("WCP-0973", 12, "HEX_1_2", AL, '1/2" Hex', 0.031),
    hub35("WCP-0974", 15, "HEX_1_2", AL, '1/2" Hex', 0.046),
    hub35("WCP-0975", 18, "HEX_1_2", AL, '1/2" Hex', 0.064),
    hub35("WCP-0976", 9, "ROUNDED_HEX_1_2", ST, '1/2" Rounded Hex', 0.045, 0.6875),
    hub35("WCP-0977", 12, "HEX_1_2", ST, '1/2" Hex', 0.085),
    hub35("WCP-0978", 15, "HEX_1_2", ST, '1/2" Hex', 0.127),
    hub35("WCP-0979", 18, "HEX_1_2", ST, '1/2" Hex', 0.177),
    // "Web-#35 Plate Sprockets.pdf"
    plate("WCP-0980", 18, "ANSI_35", "SPLINE_XL", 0.041),
    plate("WCP-0984", 42, "ANSI_35", "SPLINE_XL", 0.246),
    plate("WCP-0985", 48, "ANSI_35", "SPLINE_XL", 0.299),
    plate("WCP-0986", 54, "ANSI_35", "SPLINE_XL", 0.348),
    plate("WCP-0987", 60, "ANSI_35", "SPLINE_XL", 0.396),
    plate("WCP-0988", 66, "ANSI_35", "SPLINE_XL", 0.456),
    plate("WCP-0989", 72, "ANSI_35", "SPLINE_XL", 0.508),
    plate("WCP-1377", 84, "ANSI_35", "SPLINE_XL", 0.517),
    // HXL Plate Sprockets: "Web-#25 Plate Sprockets (HXL Bore).pdf" and "Web-#35 Plate Sprockets (HXL Bore).pdf"
    ...([[24, 0.019], [30, 0.037], [36, 0.054], [42, 0.08], [48, 0.112], [54, 0.147], [60, 0.157], [66, 0.174], [72, 0.204], [84, 0.25]] as const).map(
        ([teeth, weight], index) => plate(`WCP-${1990 + index}`, teeth, "ANSI_25", "HXL", weight)
    ),
    ...([[18, 0.038], [24, 0.075], [30, 0.13], [36, 0.2], [42, 0.233], [48, 0.281], [54, 0.329], [60, 0.374], [66, 0.423], [72, 0.471], [84, 0.564]] as const).map(
        ([teeth, weight], index) => plate(`WCP-${2000 + index}`, teeth, "ANSI_35", "HXL", weight)
    ),
    // WCP's Falcon 500 pinion, which FRCDesignLib carries
    hub25("WCP-0582", 10, "FALCON", ST, "Falcon Spline", undefined, 0.5625),
    // AndyMark's: 25 Series Symmetrical Hub and Bearing Bore Plate Sprockets, and the rest
    ...([[14, 4773, 4774], [18, 4775, 4776], [22, 4777, 4778], [26, 4779, 4780]] as const).flatMap(([teeth, hex, hex38]) => [
        part("AM", `am-${hex}`, teeth, "ANSI_25", "HEX_1_2", AL, `${teeth}T 25 Chain 0.5 in. Hex Symmetrical Hub Sprocket`, { alloy: "6061", build: hubbed("AM_HUB_25", 0.75, 0.2475) }),
        part("AM", `am-${hex38}`, teeth, "ANSI_25", "HEX_3_8", AL, `${teeth}T 25 Chain 0.375 in. Hex Symmetrical Hub Sprocket`, { alloy: "6061", build: hubbed("AM_HUB_25", 0.525, 0.2475) })
    ]),
    part("AM", "am-3999", 17, "ANSI_25", "HEX_1_2", AL, "25 Series 17 Tooth 0.5 in. Hex Sprocket", {
        variant: "DOUBLE",
        alloy: "6061",
        build: double("AM_SERIES_25", 0.179, [hub(0.75, 0.247), hub(0.875, 0.179)])
    }),
    part("AM", "am-3630", 24, "ANSI_25", "HEX_3_8", AL, "25 Series 24 Tooth 0.375 in. Hex Bore Aluminum Sprocket", {
        alloy: "6061",
        build: { plate: "AM_SERIES_25", hubs: [{ diameter: 1.125, bottom: -0.35, top: 0 }] }
    }),
    part("AM", "am-4772", 10, "ANSI_25", "KEY_8MM", AL, "10T 25 Chain 8 mm Key Symmetrical Hub Sprocket", { alloy: "6061", build: hubbed("AM_HUB_25", 0.5, 0.2475) }),
    part("AM", "am-0505", 10, "ANSI_25", "KEY_8MM", AL, "25 Series 10 Tooth 8 mm Bore Aluminum Sprocket", {
        variant: "SINGLE_HUB",
        alloy: "6061",
        build: { plate: "AM_PINION_25", hubs: [{ diameter: 0.556, bottom: -0.443, top: 0 }] }
    }),
    ...[32, 38, 44, 50, 56, 62, 68, 74].map((teeth, i) =>
        part("AM", `am-${4781 + i}`, teeth, "ANSI_25", "BEARING", AL, `${teeth}T 25 Chain 1.125 in. Bearing Bore Plate Sprocket`, {
            alloy: "6061",
            build: { plate: "AM_PLATE_25", cuts: andymarkPlate(teeth >= 62 ? 2 : 1) }
        })
    ),
    ...[10, 14, 18].map((teeth, i) =>
        part("AM", `am-${4789 + i}`, teeth, "ANSI_35", "HEX_1_2", ST, `${teeth}T 35 Chain 0.5 in. Hex Symmetrical Hub Sprocket`, { build: hubbed("AM_HUB_35", 0.75, 0.2475) })
    ),
    ...[22, 28, 34, 40, 46, 52, 58, 64].map((teeth, i) =>
        part("AM", `am-${4792 + i}`, teeth, "ANSI_35", "BEARING", AL, `${teeth}T 35 Chain 1.125 in. Bearing Bore Plate Sprocket`, {
            alloy: "6061",
            build: { plate: "AM_PLATE_35", cuts: andymarkPlate(teeth >= 58 ? 3 : teeth >= 40 ? 2 : 1) }
        })
    ),
    // REV's ION #25 Sprockets
    part("REV", "REV-21-2014", 12, "ANSI_25", "ROUNDED_HEX_1_2", ST, "#25 Hub Sprocket - 1/2in Hex - 12T", { build: hubbed("REV_25", 0.694, 0.1875) }),
    part("REV", "REV-21-2016", 16, "ANSI_25", "HEX_1_2", ST, "#25 Hub Sprocket - 1/2in Hex - 16T", { build: hubbed("REV_25", 0.75, 0.1875) }),
    part("REV", "REV-21-2012", 16, "ANSI_25", "HEX_1_2", ST, "#25 Hub Sprocket - 1/2in Hex - 16T - Double", { variant: "DOUBLE", build: double("REV_25", 0.18, [hub(0.75, 0.368)]) }),
    part("REV", "REV-21-2017", 24, "ANSI_25", "HEX_1_2", AL, "#25 Hub Sprocket - 1/2in Hex - 24T", { alloy: "6061", build: hubbed("REV_25", 0.75, 0.1875) }),
    part("REV", "REV-21-2018", 32, "ANSI_25", "HEX_1_2", AL, "#25 Hub Sprocket - 1/2in Hex - 32T", { alloy: "6061", build: hubbed("REV_25", 0.75, 0.1875) }),
    part("REV", "REV-21-2015", 24, "ANSI_25", "MAX_SPLINE", AL, "#25 Hub Sprocket - MAXSpline - 24T", { build: hubbed("REV_25", 1.5, 0.25) }),
    part("REV", "REV-21-2019", 32, "ANSI_25", "MAX_SPLINE", AL, "#25 Hub Sprocket - MAXSpline - 32T", { build: hubbed("REV_25", 1.5, 0.25) }),
    part("REV", "REV-21-1964", 48, "ANSI_25", "MAX_SPLINE", AL, "#25 Plate Sprocket - MAXSpline - 48T", { variant: "PLATE", alloy: "6061", build: { plate: "REV_25", cuts: revPlate(1.5) } }),
    part("REV", "REV-21-1972", 64, "ANSI_25", "MAX_SPLINE", AL, "#25 Plate Sprocket - MAXSpline - 64T", { variant: "PLATE", alloy: "6061", build: { plate: "REV_25", cuts: revPlate(2, 2.113) } }),
    ...[40, 48, 56, 64, 72].map((teeth, i) =>
        part("REV", `REV-21-${3370 + 4 * i}`, teeth, "ANSI_25", "MAX_SPLINE", AL, `#25 Billet Sprocket - ${teeth}T`, { variant: "BILLET", alloy: "6061", build: revBilletBuild("ANSI_25", teeth) })
    ),
    // REV's ION #35 Sprockets
    ...[9, 10, 11, 12].map((teeth, i) =>
        part("REV", `REV-21-${3706 + i}`, teeth, "ANSI_35", teeth === 9 ? "ROUNDED_HEX_1_2" : "HEX_1_2", ST, `#35 Hub Sprocket - 1/2in Hex - ${teeth}T`, {
            build: hubbed("REV_HUB_35", teeth === 9 ? 0.6875 : 0.75, 0.25)
        })
    ),
    ...[16, 18, 20, 24].map((teeth, i) =>
        part("REV", `REV-21-${3710 + i}`, teeth, "ANSI_35", "HEX_1_2", AL, `#35 Hub Sprocket - 1/2in Hex - ${teeth}T`, { alloy: "6061", build: hubbed("REV_HUB_35", 0.75, 0.25) })
    ),
    ...[16, 18, 20, 24].map((teeth, i) =>
        part("REV", `REV-21-${3714 + i}`, teeth, "ANSI_35", "MAX_SPLINE", AL, `#35 Hub Sprocket - MAXSpline - ${teeth}T`, { alloy: "6061", build: hubbed("REV_HUB_35", 1.5, 0.25) })
    ),
    ...range(28, 80, 4).map((teeth, i) =>
        part("REV", `REV-21-${3718 + i}`, teeth, "ANSI_35", "MAX_SPLINE", AL, `#35 Billet Sprocket - ${teeth}T`, { variant: "BILLET", alloy: "6061", build: revBilletBuild("ANSI_35", teeth) })
    ),
    // The Thrifty Bot's #25 and #35 Small Drive, Flat Plate and Billet Sprockets
    part("TTB", "TTB-0250", 9, "ANSI_25", "HEX_3_8", ST, '9T 3/8" Hex #25 Chain Sprocket', { build: hubbed("TTB_25", 0.5, 0.225) }),
    part("TTB", "TTB-0251", 9, "ANSI_25", "KEY_8MM", ST, "9T 8mm Keyed #25 Chain Sprocket", { build: hubbed("TTB_25", 0.5, 0.225) }),
    part("TTB", "TTB-0252", 12, "ANSI_25", "HEX_3_8", ST, '12T 3/8" Hex #25 Chain Sprocket', { build: hubbed("TTB_25", 0.625, 0.225) }),
    part("TTB", "TTB-0253", 14, "ANSI_25", "HEX_1_2", ST, '14T 1/2" Hex #25 Chain Sprocket', { build: hubbed("TTB_25", 0.75, 0.225) }),
    part("TTB", "ELEV-DRIVE-003", 22, "ANSI_25", "HEX_1_2", AL, '25 Chain 22t 1/2" Hex Sprocket', { build: { plate: "TTB_25", hubs: [{ diameter: 1, bottom: 0, top: 0.3063 }] } }),
    part("TTB", "TTB-0254", 17, "ANSI_25", "HEX_1_2", ST, '17T 1/2" Hex Bore #25 Double Sprocket', { variant: "DOUBLE", build: double("TTB_DOUBLE_25", 0.1725, [hub(0.7875, 0.245)]) }),
    part("TTB", "TTB-0255", 7, "ANSI_35", "HEX_3_8", ST, '7T 3/8" Hex Bore #35 Chain Sprocket', { build: hubbed("TTB_35", 0.5, 0.225) }),
    part("TTB", "TTB-0256", 7, "ANSI_35", "KEY_8MM", ST, "7T 8mm Keyed #35 Chain Sprocket", { build: hubbed("TTB_35", 0.5, 0.225) }),
    part("TTB", "TTB-0257", 10, "ANSI_35", "HEX_1_2", ST, '10T 1/2" Hex #35 Chain Sprocket', { build: hubbed("TTB_35", 0.75, 0.225) }),
    part("TTB", "TTB-0258", 12, "ANSI_35", "HEX_1_2", ST, '12T 1/2" Hex Bore #35 Chain Steel Double Sprocket', {
        variant: "DOUBLE",
        build: double("TTB_35", 0.3355, [hub(1, 0.3355), { diameter: 0.75, bottom: -0.445, top: 0 }])
    }),
    ...Object.entries(TTB_BEARING).flatMap(([chain, sprockets]) =>
        sprockets.map(([teeth, variant, sku, build]) =>
            part("TTB", `TTB-${sku}`, teeth, chain, "BEARING", AL, `${teeth}T ${VARIANT_NAMES[variant]} Bearing Hole #${CHAIN_NUMBERS[chain]} Chain Sprocket`, { variant, alloy: "6061", build })
        )
    )
];

// Tables

/**
 * A sprocket's Teeth option: its teeth, material and variant, as `T16_STEEL` and `16T Steel`, or `T48_ALUMINUM_BILLET`
 * and `48T Aluminum (Billet)`.
 */
const teethOption = (sprocket: CatalogPart): string => `T${sprocket.teeth}_${sprocket.material}${sprocket.variant ? `_${sprocket.variant}` : ""}`;
const teethName = (sprocket: CatalogPart): string =>
    `${sprocket.teeth}T ${SprocketMaterial.names![sprocket.material]}${sprocket.variant ? ` (${VARIANT_NAMES[sprocket.variant]})` : ""}`;

const variantIndex = (sprocket: CatalogPart): number => (sprocket.variant === undefined ? -1 : VARIANTS.indexOf(sprocket.variant));
const teethSorted = [...CATALOG].sort(
    (a, b) =>
        a.teeth - b.teeth || SprocketMaterial.values.indexOf(a.material) - SprocketMaterial.values.indexOf(b.material) || variantIndex(a) - variantIndex(b)
);
export const SprocketTeeth = new Enum(
    "SprocketTeeth",
    [...new Set(teethSorted.map(teethOption))],
    Object.fromEntries(CATALOG.map((sprocket) => [teethOption(sprocket), teethName(sprocket)]))
);

const sprocketKey = (sprocket: CatalogPart): Key => [sprocket.vendor, sprocket.chain, sprocket.bore, teethOption(sprocket)];

function sortKey(sprocket: CatalogPart): number[] {
    return [
        SprocketVendor.values.indexOf(sprocket.vendor),
        SprocketChain.values.indexOf(sprocket.chain),
        SprocketBore.values.indexOf(sprocket.bore),
        sprocket.teeth,
        SprocketMaterial.values.indexOf(sprocket.material),
        variantIndex(sprocket)
    ];
}

/** Every sprocket, by (vendor, chain, bore, teeth and material). */
export const SPROCKETS = new KeyMap<Key, CatalogPart>(
    keyOf,
    [...CATALOG]
        .sort((a, b) => {
            const [x, y] = [sortKey(a), sortKey(b)];
            return x.map((value, index) => value - y[index]!).find((difference) => difference !== 0) ?? 0;
        })
        .map((sprocket): [Key, CatalogPart] => [sprocketKey(sprocket), sprocket])
);
if (SPROCKETS.size !== CATALOG.length) throw new Error("Two sprockets have the same configuration");

export const COLUMNS = ["vendor", "chain", "bore", "teeth"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", SprocketVendor],
    chain: ["Chain", SprocketChain],
    bore: ["Bore", SprocketBore],
    teeth: ["Teeth", SprocketTeeth]
};
export const SEAT_MATE_CONNECTOR = "mateConnector";
// WCP's 16 tooth aluminum #25 hub sprocket, on 1/2 in hex
export const DEFAULTS = ["WCP", "ANSI_25", "HEX_1_2", "T16_ALUMINUM"];

export const TABLE = new LookupTable(COLUMNS, SPROCKETS.keys());

const tableInput = (id: string, defaultValue: string): Input => {
    const [name, enumeration] = ENUMS[id]!;
    return TABLE.input(listInput({ id, name, enumeration, default: defaultValue }));
};

export const STUDIOS = {
    sprocket: new ConfiguredStudio({
        name: "sprocket",
        feature: "librarySprocket",
        inputs: COLUMNS.map((id, index) => tableInput(id, DEFAULTS[index]!)),
        tab: "Sprocket",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** A sprocket's material: steel, or aluminum of its alloy, 7075 unless it says otherwise. */
const materialOf = (sprocket: CatalogPart): { name: string; constant: string } =>
    sprocket.material === "STEEL"
        ? { name: "Steel", constant: "STEEL" }
        : sprocket.alloy === "6061"
          ? { name: "Aluminum - 6061", constant: "ALUMINUM" }
          : { name: "Aluminum - 7075", constant: "ALUMINUM_7075" };

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly sprocket: CatalogPart
    ) {}

    get name(): string {
        return this.sprocket.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, {
            name: this.name,
            vendor: VENDOR_NAMES[this.sprocket.vendor],
            partNumber: listedPartNumber(this.sprocket.vendor, this.sprocket.sku),
            material: materialOf(this.sprocket).name,
            mass: publishedMass(this.sprocket),
            url: sprocketUrl(this.sprocket)
        });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    sprocket: new KeyMap(
        keyOf,
        SPROCKETS.items().map(([key, sprocket]): [Key, Record_] => [key, new Record_(TABLE.shown(key), sprocket)])
    )
};

// Where the studio was last released: `fs release sprockets` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const degrees = (value: number): string => `${number(value)} * degree`;
const list = (items: readonly string[]): string => `[${items.join(", ")}]`;

function boreFields(spec: BoreSpec): string {
    if (spec.shape === "HXL") return 'hxlBore(undefined, ["bore"])';
    return (
        fsFields({
                  shape: `BoreShape.${spec.shape}`,
                  across: inch(spec.across),
                  clearance: inch(spec.clearance ?? 0),
                  ...(spec.spline ? { splineType: `SplineType.${spec.spline}`, fit: spec.spline === "SPLINE_XS" ? "Fit.CLOSE" : "Fit.NONE" } : {}),
                  ...(spec.roundedDiameter ? { roundedDiameter: inch(spec.roundedDiameter) } : {}),
                  ...(spec.outline ? { outline: list(spec.outline.map((entity) => list(entity.map(number)))) } : {}),
                  parameters: list([string("bore")]),
                  chamferParameters: "[]"
        }) + " as Bore"
    );
}

/** Where a sprocket is sold: its page in its store's snapshot, or a search of its vendor's site. */
function sprocketUrl({ vendor, sku }: CatalogPart): string {
    return productPage(vendor, sku) ?? searchUrl(vendor, sku);
}

function sprocketFields(sprocket: CatalogPart): string {
    const { plate, rows, hubs, rimInner, cuts } = sprocket.build;
    return fsFields({
        name: string(sprocket.name),
        vendor: string(VENDOR_NAMES[sprocket.vendor]!),
        partNumber: string(listedPartNumber(sprocket.vendor, sprocket.sku)),
        url: string(sprocketUrl(sprocket)),
        material: materialOf(sprocket).constant,
        ...publishedMassField(sprocket),
        chainType: `ChainType.${sprocket.chain}`,
        teeth: String(sprocket.teeth),
        clocking: degrees(clocking(sprocket)),
        thickness: inch(THICKNESSES[plate]),
        ...(rows ? { rows: list(rows.map(inch)) } : {}),
        ...(hubs ? { hubs: list(hubs.map((each) => fsFields({ diameter: inch(pyRound(each.diameter, 6)), bottom: inch(each.bottom), top: inch(each.top) }))) } : {}),
        ...(rimInner ? { rimInner: inch(rimInner) } : {}),
        bore: `SPROCKET_BORES[${SprocketBore.get(sprocket.bore)}]`,
        boreAngle: degrees(BORES[sprocket.bore]!.shape === "HEX" ? hexAngle(sprocket.vendor) : 0),
        ...(cuts ? cutsFields(cuts) : {})
    });
}

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    new Import("core/bore.fs"),
    new Import("chain/chainCommon.fs"),
    SprocketVendor,
    SprocketBore,
    SprocketTeeth,
    SprocketChain,
    new Code(
        "/** The bores, as `boreTool` makes them. */\n" +
            `export const SPROCKET_BORES = ${fsMap(Object.entries(BORES).map(([bore, spec]) => [SprocketBore.get(bore), boreFields(spec)]))};`
    ),
    new Code(
        "/** What each vendor makes, by vendor, chain, bore and teeth: each sprocket's properties and dimensions (see" +
            " sprocketTables.ts). */\nexport const SPROCKETS = " +
            nested(SPROCKETS.items(), [SprocketVendor, SprocketChain, SprocketBore, SprocketTeeth], sprocketFields) +
            ";"
    )
];

// FRCDesign's manifest

/** ANSI B29.1's outside diameter: its teeth's tips are on it. */
export function outsideDiameter(chain: string, teeth: number): number {
    const pitch = chain === "ANSI_25" ? 0.25 : 0.375;
    return pitch * (0.6 + 1 / Math.tan(Math.PI / teeth));
}

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/sprockets/sprocketTables.ts",
        studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
        vendors: vendorsManifest(SprocketVendor),
        sprockets: SPROCKETS.items().map(([[vendor, chain, bore, teeth], sprocket]) => ({
            vendor,
            bore,
            teeth,
            chain,
            material: sprocket.material,
            toothCount: sprocket.teeth,
            outsideDiameter: pyRound(outsideDiameter(sprocket.chain, sprocket.teeth) * INCH, 9),
            partNumber: sprocket.sku
        }))
    };
}

export const EXPORTS = { "sprockets.gen.json": jsonDumps(manifest(), 2) + "\n" };
