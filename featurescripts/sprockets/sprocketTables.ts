/**
 * Every vendor's sprockets FRCDesignLib carries, generated for FRCDesignApp (`CATALOG`). WCP's are built from their
 * family's dimensions (`STYLES`) and what `measure` reads from their STEP files; the rest from the layers
 * `measureLayers` reads from theirs.
 *
 * The studio asks Vendor, Bore, Teeth and Chain, each shown only where more than one is made with the choices before it
 * (`LookupTable`). Teeth names the material too, as `16T Steel`, and where a vendor makes two of a kind, which:
 * `16T Aluminum (Double)`. WCP's #25 chain in tube sprockets aren't offered.
 *
 * The STEP files are up to 4 MB each, so they aren't kept: `vendor/wcp-sprockets.json` and
 * `vendor/measured-sprockets.json` hold what's read from them. Download them into a folder, then refresh those with
 * `npx tsx featurescripts/sprockets/sprocketTables.ts measure <folder>` and `... layers <folder> [part numbers]`.
 * WCP's drawings are in `vendor/`.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { Arc, FitSpline, Line, Point, Profile, type Entity } from "../../fs/src/cli/sketches.ts";
import { StepFile } from "../../fs/src/cli/step.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const MEASUREMENTS = join(FOLDER, "vendor", "wcp-sprockets.json");
export const stepUrl = (sku: string): string => `https://wcproducts.info/files/frc/cad/${sku}.step`;

export const INCH = 0.0254;

// Configuration

export const SprocketVendor = new Enum("SprocketVendor", ["WCP", "AM", "REV", "VEX", "TTB"], { WCP: "WCP", AM: "AM", REV: "REV", VEX: "VEX", TTB: "TTB" });
export const VENDOR_NAMES: Record<string, string> = {
    WCP: "West Coast Products",
    AM: "AndyMark",
    REV: "REV Robotics",
    VEX: "VEX Robotics",
    TTB: "The Thrifty Bot"
};
export const SprocketBore = new Enum(
    "SprocketBore",
    ["SPLINE_XS", "HEX_1_2", "HXL", "ROUNDED_HEX_1_2", "HEX_3_8", "KEY_8MM", "SPLINE_XL", "MAX_SPLINE", "ROUND_1_125", "FALCON_SPLINE"],
    {
        SPLINE_XS: "SplineXS",
        HEX_1_2: "1/2 in hex",
        HXL: "HXL",
        ROUNDED_HEX_1_2: "1/2 in rounded hex",
        HEX_3_8: "3/8 in hex",
        KEY_8MM: "8 mm keyed",
        SPLINE_XL: "SplineXL",
        MAX_SPLINE: "MAXSpline",
        ROUND_1_125: "1.125 in round",
        FALCON_SPLINE: "Falcon spline"
    }
);
export const SprocketChain = new Enum("SprocketChain", ["ANSI_25", "ANSI_35"], { ANSI_25: "#25", ANSI_35: "#35" });
export const SprocketMaterial = new Enum("SprocketMaterial", ["ALUMINUM", "STEEL"], { ALUMINUM: "Aluminum", STEEL: "Steel" });
/** What tells a vendor's sprockets with the same teeth apart, where it makes more than one on a bore. */
export const VARIANTS = ["SINGLE_HUB", "DOUBLE", "PLATE", "BILLET"] as const;
export type Variant = (typeof VARIANTS)[number];
const VARIANT_NAMES: Record<Variant, string> = { SINGLE_HUB: "Single Hub", DOUBLE: "Double", PLATE: "Plate", BILLET: "Billet" };

const CHAIN_NUMBERS: Record<string, string> = { ANSI_25: "25", ANSI_35: "35" };

/**
 * A family of sprockets' dimensions, in inches, centered on its plate, its hub along -Z where it's on one
 * side. From WCP's STEP files: each family's are the same in every one.
 */
export interface Style {
    /** Its plate's thickness. */
    thickness: number;
    /** The teeth's chamfer on each face of the plate: how far in from the face and down from the tip it reaches. */
    chamfer?: [number, number];
    /** Its hub: from `bottom` to `top`, its ends chamfered `endChamfer`, filleted `fillet` into the plate. */
    hub?: { bottom: number; top: number; endChamfer: number; fillet: number };
    /** A slot across the hub's top end, along +Y, marking it: its width and depth. */
    groove?: [number, number];
}

export const STYLES: Record<string, Style> = {
    // WCP-0558's STEP file: a 0.110 in plate, a hub each side out to 0.375 in wide, a 0.02 in chamfer on its ends and a
    // 1 mm fillet into the plate, and a 1/16 in by 1/32 in slot across its top; WCP-1019's, its teeth's chamfer
    HUB_25: { thickness: 0.11, chamfer: [0.03, 0.125], hub: { bottom: -0.1875, top: 0.1875, endChamfer: 0.02, fillet: 0.03937 }, groove: [0.0625, 0.03125] },
    // WCP-0973's: a 0.169 in plate, 0.531 in wide
    HUB_35: { thickness: 0.169, chamfer: [0.0469, 0.1876], hub: { bottom: -0.2656, top: 0.2656, endChamfer: 0.02, fillet: 0.03937 }, groove: [0.0625, 0.03125] },
    // 217-5833's: a 0.110 in plate, a 1 in hub 0.2512 in long on one side, with 0.5 mm chamfers and fillets
    VEX_HUB_25: { thickness: 0.11, chamfer: [0.0312, 0.125], hub: { bottom: -0.3062, top: 0, endChamfer: 0.01969, fillet: 0.01969 } },
    // WCP-1990's: a 0.118 in (3 mm) plate, its teeth chamfered nearly to their roots
    PLATE_25: { thickness: 0.11811, chamfer: [0.0279, 0.2646] },
    // WCP-2001's: a 0.157 in (4 mm) plate
    PLATE_35: { thickness: 0.15748, chamfer: [0.0411, 0.1644] }
};
export const PLATE_STYLES = ["PLATE_25", "PLATE_35"];

/**
 * A bore, as `cutBores` cuts it (see core/bore.fs), in inches; `angle` turns it, in degrees. An `OUTLINE` is measured
 * from a vendor's STEP file (`MeasuredSprockets.bores`).
 */
export interface BoreSpec {
    shape: "HEX" | "ROUND" | "SPLINE" | "HXL" | "OUTLINE";
    across: number;
    clearance?: number;
    spline?: "SPLINE_XS" | "SPLINE_XL" | "MAX_SPLINE";
    roundedDiameter?: number;
    angle?: number;
    /** A keyway along +Y: its width, and how far from the axis it reaches. */
    key?: [number, number];
}

// Each bore as WCP's STEP files have it: their hexes' flats and corners, and where they point
const BORES: Record<string, BoreSpec> = {
    // SplineXS at its close fit, which of std's fits is nearest WCP-1019's and WCP-1020's volumes
    SPLINE_XS: { shape: "SPLINE", spline: "SPLINE_XS", across: 0.31496 },
    // WCP-0558's: 0.502 in across its flats, a flat facing X
    HEX_1_2: { shape: "HEX", across: 0.5, clearance: 0.002, angle: 30 },
    // WCP-0576's: 0.502 in, its corners rounded to 0.543 in
    ROUNDED_HEX_1_2: { shape: "HEX", across: 0.5, clearance: 0.002, roundedDiameter: 0.543, angle: 30 },
    // 217-5833's: 0.376 in, a flat facing X
    HEX_3_8: { shape: "HEX", across: 0.375, clearance: 0.001, angle: 30 },
    // WCP-1419's: 8 mm, with a 2 mm key 5 mm from the axis
    KEY_8MM: { shape: "ROUND", across: 0.31496, key: [0.07874, 0.19685] },
    SPLINE_XL: { shape: "SPLINE", spline: "SPLINE_XL", across: 1.375 },
    // WCP-1990's (core/bore.fs's `hxlBore`)
    HXL: { shape: "HXL", across: 1.1245 },
    MAX_SPLINE: { shape: "SPLINE", spline: "MAX_SPLINE", across: 1.375 },
    // A 1.125 in bearing's seat
    ROUND_1_125: { shape: "ROUND", across: 1.125, clearance: 0.001 },
    // WCP-0582's
    FALCON_SPLINE: { shape: "OUTLINE", across: 0.31496 }
};

/** One of the sprockets the set makes. */
export interface CatalogPart {
    /** Its vendor, a `SprocketVendor`. */
    vendor: string;
    sku: string;
    name: string;
    teeth: number;
    chain: string;
    bore: string;
    material: string;
    /** Its alloy, where it isn't its vendor's usual: 6061 aluminum where WCP's and VEX's are 7075. */
    alloy?: "6061" | "7075";
    /** Its family in `STYLES`, or `MEASURED`: built from the layers `measureLayers` reads from its STEP file. */
    style: string;
    /** What its Teeth option names besides its teeth and material, where its vendor makes another like it. */
    variant?: Variant;
    /** Its hub's diameter, in inches, where it has one. */
    hubDiameter?: number;
    /** Whether its hub is filleted into its plate: WCP leaves the smallest sprockets' unfilleted. */
    hubFillet?: boolean;
    /** Its weight, in pounds, as WCP lists it. */
    weight?: number;
}

const part = (
    sku: string,
    teeth: number,
    chain: string,
    bore: string,
    material: string,
    style: string,
    name: string,
    weight: number,
    hub: { diameter?: number; fillet?: boolean } = {},
    vendor = "WCP"
): CatalogPart => ({
    vendor,
    sku,
    name,
    teeth,
    chain,
    bore,
    material,
    style,
    ...(hub.diameter === undefined ? {} : { hubDiameter: hub.diameter, hubFillet: hub.fillet ?? true }),
    weight
});

const hub25 = (sku: string, teeth: number, bore: string, material: string, boreName: string, weight: number, hub: { diameter?: number; fillet?: boolean } = {}) =>
    part(sku, teeth, "ANSI_25", bore, material, "HUB_25", `${teeth}t ${material === "STEEL" ? "Steel" : "Aluminum"} Double Hub Sprocket (#25 Chain, ${boreName} Bore)`, weight, { diameter: 0.75, ...hub });
const hub35 = (sku: string, teeth: number, bore: string, material: string, boreName: string, weight: number, hub: { diameter?: number; fillet?: boolean } = {}) =>
    part(sku, teeth, "ANSI_35", bore, material, "HUB_35", `${teeth}t ${material === "STEEL" ? "Steel" : "Aluminum"} Double Hub Sprocket (#35 Chain, ${boreName} Bore)`, weight, { diameter: 0.75, ...hub });
const plate = (sku: string, teeth: number, chain: string, bore: string, weight: number) =>
    part(sku, teeth, chain, bore, "ALUMINUM", chain === "ANSI_25" ? "PLATE_25" : "PLATE_35", `${teeth}t Aluminum Plate Sprocket (#${CHAIN_NUMBERS[chain]} Chain, ${bore === "HXL" ? "HXL" : "SplineXL"} Bore)`, weight);

/** A sprocket built from the layers measured from its STEP file (`measureLayers`). */
function measured(
    vendor: string,
    sku: string,
    teeth: number,
    chain: string,
    bore: string,
    material: string,
    name: string,
    extra: { variant?: Variant; alloy?: "6061" | "7075" } = {}
): CatalogPart {
    return { vendor, sku, name, teeth, chain, bore, material, style: "MEASURED", ...extra };
}

const [AL, ST] = ["ALUMINUM", "STEEL"];
const range = (from: number, to: number, step: number): number[] => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);

/**
 * Every other vendor's sprocket FRCDesignLib carries, with its vendor's part number and name. Each vendor's STEP files
 * come from its site: AndyMark's product pages, REV's ION #25 and #35 Sprockets pages, The Thrifty Bot's Google Drive
 * folders, and VEX's, which WCP sells now, from `https://wcproducts.info/files/frc/cad/<part number>.step` or VEX's
 * #25 Sprockets archive.
 */
const OTHER_VENDORS: CatalogPart[] = [
    // AndyMark's: 25 Series Symmetrical Hub and Bearing Bore Plate Sprockets, and the rest
    ...([[14, 4773, 4774], [18, 4775, 4776], [22, 4777, 4778], [26, 4779, 4780]] as const).flatMap(([teeth, hex, hex38]) => [
        measured("AM", `am-${hex}`, teeth, "ANSI_25", "HEX_1_2", AL, `${teeth}T 25 Chain 0.5 in. Hex Symmetrical Hub Sprocket`, { alloy: "6061" }),
        measured("AM", `am-${hex38}`, teeth, "ANSI_25", "HEX_3_8", AL, `${teeth}T 25 Chain 0.375 in. Hex Symmetrical Hub Sprocket`, { alloy: "6061" })
    ]),
    measured("AM", "am-3999", 17, "ANSI_25", "HEX_1_2", AL, "25 Series 17 Tooth 0.5 in. Hex Sprocket", { variant: "DOUBLE", alloy: "6061" }),
    measured("AM", "am-3630", 24, "ANSI_25", "HEX_3_8", AL, "25 Series 24 Tooth 0.375 in. Hex Bore Aluminum Sprocket", { alloy: "6061" }),
    measured("AM", "am-4772", 10, "ANSI_25", "KEY_8MM", AL, "10T 25 Chain 8 mm Key Symmetrical Hub Sprocket", { alloy: "6061" }),
    measured("AM", "am-0505", 10, "ANSI_25", "KEY_8MM", AL, "25 Series 10 Tooth 8 mm Bore Aluminum Sprocket", { variant: "SINGLE_HUB", alloy: "6061" }),
    ...[32, 38, 44, 50, 56, 62, 68, 74].map((teeth, i) =>
        measured("AM", `am-${4781 + i}`, teeth, "ANSI_25", "ROUND_1_125", AL, `${teeth}T 25 Chain 1.125 in. Bearing Bore Plate Sprocket`, { alloy: "6061" })
    ),
    ...[10, 14, 18].map((teeth, i) => measured("AM", `am-${4789 + i}`, teeth, "ANSI_35", "HEX_1_2", ST, `${teeth}T 35 Chain 0.5 in. Hex Symmetrical Hub Sprocket`)),
    ...[22, 28, 34, 40, 46, 52, 58, 64].map((teeth, i) =>
        measured("AM", `am-${4792 + i}`, teeth, "ANSI_35", "ROUND_1_125", AL, `${teeth}T 35 Chain 1.125 in. Bearing Bore Plate Sprocket`, { alloy: "6061" })
    ),
    // REV's ION #25 Sprockets
    measured("REV", "REV-21-2014", 12, "ANSI_25", "ROUNDED_HEX_1_2", ST, "#25 Hub Sprocket - 1/2in Hex - 12T"),
    measured("REV", "REV-21-2016", 16, "ANSI_25", "HEX_1_2", ST, "#25 Hub Sprocket - 1/2in Hex - 16T"),
    measured("REV", "REV-21-2012", 16, "ANSI_25", "HEX_1_2", ST, "#25 Hub Sprocket - 1/2in Hex - 16T - Double", { variant: "DOUBLE" }),
    measured("REV", "REV-21-2017", 24, "ANSI_25", "HEX_1_2", AL, "#25 Hub Sprocket - 1/2in Hex - 24T", { alloy: "6061" }),
    measured("REV", "REV-21-2018", 32, "ANSI_25", "HEX_1_2", AL, "#25 Hub Sprocket - 1/2in Hex - 32T", { alloy: "6061" }),
    measured("REV", "REV-21-2015", 24, "ANSI_25", "MAX_SPLINE", AL, "#25 Hub Sprocket - MAXSpline - 24T", { alloy: "7075" }),
    measured("REV", "REV-21-2019", 32, "ANSI_25", "MAX_SPLINE", AL, "#25 Hub Sprocket - MAXSpline - 32T", { alloy: "7075" }),
    measured("REV", "REV-21-1964", 48, "ANSI_25", "MAX_SPLINE", AL, "#25 Plate Sprocket - MAXSpline - 48T", { variant: "PLATE", alloy: "6061" }),
    measured("REV", "REV-21-1972", 64, "ANSI_25", "MAX_SPLINE", AL, "#25 Plate Sprocket - MAXSpline - 64T", { variant: "PLATE", alloy: "6061" }),
    ...[40, 48, 56, 64, 72].map((teeth, i) =>
        measured("REV", `REV-21-${3370 + 4 * i}`, teeth, "ANSI_25", "MAX_SPLINE", AL, `#25 Billet Sprocket - ${teeth}T`, { variant: "BILLET", alloy: "6061" })
    ),
    // REV's ION #35 Sprockets
    ...[9, 10, 11, 12].map((teeth, i) =>
        // The 9 tooth one's hex is rounded to 0.543 in
        measured("REV", `REV-21-${3706 + i}`, teeth, "ANSI_35", teeth === 9 ? "ROUNDED_HEX_1_2" : "HEX_1_2", ST, `#35 Hub Sprocket - 1/2in Hex - ${teeth}T`)
    ),
    ...[16, 18, 20, 24].map((teeth, i) =>
        measured("REV", `REV-21-${3710 + i}`, teeth, "ANSI_35", "HEX_1_2", AL, `#35 Hub Sprocket - 1/2in Hex - ${teeth}T`, { alloy: "6061" })
    ),
    ...[16, 18, 20, 24].map((teeth, i) =>
        measured("REV", `REV-21-${3714 + i}`, teeth, "ANSI_35", "MAX_SPLINE", AL, `#35 Hub Sprocket - MAXSpline - ${teeth}T`, { alloy: "6061" })
    ),
    ...range(28, 80, 4).map((teeth, i) =>
        measured("REV", `REV-21-${3718 + i}`, teeth, "ANSI_35", "MAX_SPLINE", AL, `#35 Billet Sprocket - ${teeth}T`, { variant: "BILLET", alloy: "6061" })
    ),
    // VEX's #25 and #35 Sprockets, which FRCDesignLib carries
    ...([[16, "217-2642"], [18, "217-3488"], [22, "217-2640"]] as const).map(([teeth, sku]) =>
        measured("VEX", sku, teeth, "ANSI_25", "HEX_1_2", AL, `${teeth}T Aluminum Hub Sprocket (#25 Chain, 1/2" Hex Bore)`, { variant: "SINGLE_HUB" })
    ),
    ...([[16, "217-7371"], [17, "217-7372"], [18, "217-7373"], [22, "217-7374"]] as const).map(([teeth, sku]) =>
        measured("VEX", sku, teeth, "ANSI_25", "HEX_1_2", AL, `${teeth}T Aluminum Hub Double Sprocket (#25 Chain, 1/2" Hex Bore)`, { variant: "DOUBLE" })
    ),
    ...([[32, 2690], [34, 2664], [36, 2639], [38, 2638], [40, 2637], [42, 2636], [44, 2635], [48, 2634], [54, 2633], [58, 2632], [60, 2631], [64, 2629], [72, 2627]] as const).map(
        ([teeth, sku]) => measured("VEX", `217-${sku}`, teeth, "ANSI_25", "ROUND_1_125", AL, `${teeth}T Aluminum Plate Sprocket (#25 Chain, 1-1/8" Bearing Bore)`)
    ),
    ...([
        [12, ST, "SINGLE_HUB", 5843, "Hub"],
        [12, ST, "DOUBLE", 5845, "Double Hub"],
        [15, ST, "SINGLE_HUB", 5844, "Hub"],
        [15, ST, "DOUBLE", 5846, "Double Hub"],
        [12, AL, "SINGLE_HUB", 2662, "Hub"],
        [12, AL, "DOUBLE", 2658, "Hub Double"],
        [15, AL, "SINGLE_HUB", 2660, "Hub"],
        [15, AL, "DOUBLE", 2656, "Hub Double"]
    ] as const).map(([teeth, material, variant, sku, kind]) =>
        measured("VEX", `217-${sku}`, teeth, "ANSI_35", "HEX_1_2", material, `${teeth}T ${material === ST ? "Steel" : "Aluminum"} ${kind} Sprocket (#35 Chain, 1/2" Hex Bore)`, { variant })
    ),
    // The Thrifty Bot's #25 and #35 Small Drive, Flat Plate and Billet Sprockets
    measured("TTB", "TTB-0250", 9, "ANSI_25", "HEX_3_8", ST, '9T 3/8" Hex #25 Chain Sprocket'),
    measured("TTB", "TTB-0251", 9, "ANSI_25", "KEY_8MM", ST, "9T 8mm Keyed #25 Chain Sprocket"),
    measured("TTB", "TTB-0252", 12, "ANSI_25", "HEX_3_8", ST, '12T 3/8" Hex #25 Chain Sprocket'),
    measured("TTB", "TTB-0253", 14, "ANSI_25", "HEX_1_2", ST, '14T 1/2" Hex #25 Chain Sprocket'),
    measured("TTB", "TTB-0254", 17, "ANSI_25", "HEX_1_2", ST, '17T 1/2" Hex Bore #25 Double Sprocket', { variant: "DOUBLE" }),
    ...([[36, "BILLET", "0248"], [36, "PLATE", "0274"], [48, "PLATE", "0275"], [60, "BILLET", "0249"], [60, "PLATE", "0276"], [72, "PLATE", "0277"], [84, "BILLET", "0285"], [84, "PLATE", "0278"]] as const).map(
        ([teeth, variant, sku]) =>
            measured("TTB", `TTB-${sku}`, teeth, "ANSI_25", "ROUND_1_125", AL, `${teeth}T ${variant === "BILLET" ? "Billet" : "Plate"} Bearing Hole #25 Chain Sprocket`, { variant, alloy: "6061" })
    ),
    measured("TTB", "TTB-0255", 7, "ANSI_35", "HEX_3_8", ST, '7T 3/8" Hex Bore #35 Chain Sprocket'),
    measured("TTB", "TTB-0256", 7, "ANSI_35", "KEY_8MM", ST, "7T 8mm Keyed #35 Chain Sprocket"),
    measured("TTB", "TTB-0257", 10, "ANSI_35", "HEX_1_2", ST, '10T 1/2" Hex #35 Chain Sprocket'),
    measured("TTB", "TTB-0258", 12, "ANSI_35", "HEX_1_2", ST, '12T 1/2" Hex Bore #35 Chain Steel Double Sprocket', { variant: "DOUBLE" }),
    ...([[24, "PLATE", "0279"], [36, "BILLET", "0245"], [36, "PLATE", "0280"], [48, "PLATE", "0281"], [60, "BILLET", "0246"], [60, "PLATE", "0284"], [72, "PLATE", "0282"], [84, "BILLET", "0247"], [84, "PLATE", "0283"]] as const).map(
        ([teeth, variant, sku]) =>
            measured("TTB", `TTB-${sku}`, teeth, "ANSI_35", "ROUND_1_125", AL, `${teeth}T ${variant === "BILLET" ? "Billet" : "Plate"} Bearing Hole #35 Chain Sprocket`, { variant, alloy: "6061" })
    )
];

/**
 * Every sprocket on WCP's #25, #35 and HXL plate sprocket pages but its chain in tube ones, with its name and weight as
 * WCP lists them, then every other vendor's.
 */
export const CATALOG: CatalogPart[] = [
    // #25 Sprockets: motor pinions; the drawing "Web-SplineXS Sprockets.pdf", and "Web-#25 Double Hub Sprockets.pdf"
    hub25("WCP-1019", 10, "SPLINE_XS", "STEEL", '8mm SplineXS', 0.025, { diameter: 0.5625, fillet: false }),
    hub25("WCP-1020", 12, "SPLINE_XS", "STEEL", '8mm SplineXS', 0.032, { diameter: 0.5625 }),
    hub25("WCP-1419", 10, "KEY_8MM", "STEEL", "8mm Key", 0.024, { diameter: 0.5625, fillet: false }),
    hub25("WCP-0576", 12, "ROUNDED_HEX_1_2", "STEEL", '1/2" Rounded Hex', 0.026, { diameter: 0.6875, fillet: false }),
    hub25("WCP-0577", 14, "HEX_1_2", "STEEL", '1/2" Hex', 0.039),
    hub25("WCP-0578", 16, "HEX_1_2", "STEEL", '1/2" Hex', 0.048),
    hub25("WCP-0558", 16, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.017),
    hub25("WCP-0579", 17, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.019),
    hub25("WCP-0559", 18, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.021),
    hub25("WCP-0580", 20, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.025),
    hub25("WCP-0560", 22, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.029),
    hub25("WCP-0581", 24, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.035),
    hub25("WCP-2101", 26, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.04),
    hub25("WCP-2102", 28, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.045),
    hub25("WCP-2103", 30, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.052),
    hub25("WCP-2104", 32, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.058),
    hub25("WCP-2105", 34, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.066),
    hub25("WCP-2106", 36, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.073),
    // VEX's, sold by WCP: "Web-#25 Hub Sprockets.pdf"
    ...([[16, "217-5833", 0.028], [18, "217-5834", 0.031], [22, "217-5835", 0.041]] as const).map(([teeth, sku, weight]) =>
        part(sku, teeth, "ANSI_25", "HEX_3_8", "ALUMINUM", "VEX_HUB_25", `${teeth}T Aluminum Hub Sprocket (#25 Chain, 3/8" Hex Bore)`, weight, { diameter: 1 }, "VEX")
    ),
    // "Web-#25 Plate Sprockets.pdf"
    plate("WCP-0964", 24, "ANSI_25", "SPLINE_XL", 0.02),
    plate("WCP-0965", 30, "ANSI_25", "SPLINE_XL", 0.037),
    plate("WCP-0969", 54, "ANSI_25", "SPLINE_XL", 0.151),
    plate("WCP-0971", 66, "ANSI_25", "SPLINE_XL", 0.186),
    plate("WCP-0972", 72, "ANSI_25", "SPLINE_XL", 0.209),
    // #35 Sprockets: "Web-#35 Double Hub Sprockets.pdf"
    hub35("WCP-0973", 12, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.031),
    hub35("WCP-0974", 15, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.046),
    hub35("WCP-0975", 18, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.064),
    hub35("WCP-0976", 9, "ROUNDED_HEX_1_2", "STEEL", '1/2" Rounded Hex', 0.045, { diameter: 0.6875, fillet: false }),
    hub35("WCP-0977", 12, "HEX_1_2", "STEEL", '1/2" Hex', 0.085),
    hub35("WCP-0978", 15, "HEX_1_2", "STEEL", '1/2" Hex', 0.127),
    hub35("WCP-0979", 18, "HEX_1_2", "STEEL", '1/2" Hex', 0.177),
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
    measured("WCP", "WCP-0582", 10, "ANSI_25", "FALCON_SPLINE", "STEEL", "10t Steel Double Hub Sprocket (#25 Chain, Falcon Spline Bore)"),
    ...OTHER_VENDORS
];

// Measuring WCP's STEP files

/** A sketch entity as JSON, in inches: a line's ends, an arc's start, middle and end, or a spline's points. */
export type EntityJson = ["L", number, number, number, number] | ["A", number, number, number, number, number, number] | ["S", number[]];

export interface PartMeasurements {
    /** The angle of a roller's seat from X, in degrees, less whole teeth. */
    clocking: number;
    /** Its volume, in cubic inches, as OpenCascade reads its STEP file: what a test checks the part built against. */
    volume: number;
    /** Its engraving: the face it's on, the radii its letters lie between, and each letter at the angle of its center. */
    text?: { face: number; inner: number; outer: number; letters: [string, number][] };
    /** Its plate's pockets (every hole but its bore): each one's outline, by name, at each angle it's turned to. */
    pockets?: [string, number[]][];
}

export interface Measurements {
    /** Each letter's outline: as tall as 1, its bottom on y = 0, centered on x = 0. */
    glyphs: Record<string, EntityJson[]>;
    /** Each pocket's outline, its centroid on +X. */
    pockets: Record<string, EntityJson[]>;
    parts: Record<string, PartMeasurements>;
}

const round = (value: number, places = 6): number => {
    const rounded = Number(value.toFixed(places));
    return rounded === 0 ? 0 : rounded;
};

function entityPoints(entity: Entity): Point[] {
    if (entity instanceof Line) return [entity.start, entity.end];
    if (entity instanceof Arc) return [entity.start, entity.mid, entity.end];
    if (entity instanceof FitSpline) return [...entity.points];
    throw new Error("A letter or pocket has a full circle");
}

function mapped(entity: Entity, map: (point: Point) => Point): Entity {
    if (entity instanceof Line) return new Line(map(entity.start), map(entity.end));
    if (entity instanceof Arc) return new Arc(map(entity.start), map(entity.mid), map(entity.end));
    if (entity instanceof FitSpline) return new FitSpline(entity.points.map(map));
    throw new Error("A letter or pocket has a full circle");
}

function toJson(entity: Entity, places = 6): EntityJson {
    const flat = (points: Point[]): number[] => points.flatMap((point) => [round(point.x, places), round(point.y, places)]);
    if (entity instanceof Line) return ["L", ...(flat([entity.start, entity.end]) as [number, number, number, number])];
    if (entity instanceof Arc) return ["A", ...(flat([entity.start, entity.mid, entity.end]) as [number, number, number, number, number, number])];
    if (entity instanceof FitSpline) return ["S", flat([...entity.points])];
    throw new Error("A letter or pocket has a full circle");
}

export function fromJson(entity: EntityJson): Entity {
    const point = (values: number[], index: number): Point => new Point(values[index]!, values[index + 1]!);
    const values = entity.slice(1) as number[];
    if (entity[0] === "L") return new Line(point(values, 0), point(values, 2));
    if (entity[0] === "A") return new Arc(point(values, 0), point(values, 2), point(values, 4));
    const points = entity[1];
    return new FitSpline(points.filter((_, index) => index % 2 === 0).map((x, index) => new Point(x, points[2 * index + 1]!)));
}

const rotation = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
    return (point: Point): Point => new Point(point.x * cos - point.y * sin, point.x * sin + point.y * cos);
};
const angleOf = (point: Point): number => (Math.atan2(point.y, point.x) * 180) / Math.PI;
const wrapped = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;
const centroid = (points: Point[]): Point => points.reduce((sum, point) => sum.add(point), new Point(0, 0)).mul(1 / points.length);

/** The planar faces perpendicular to Z, by height, with how many there are. */
function faceHeights(step: StepFile): Map<number, number> {
    const found = new Map<number, number>();
    for (const [, instances] of step.entities) {
        const face = instances[0]!;
        if (face.type !== "ADVANCED_FACE") continue;
        const plane = step.get(face.args[2]!);
        if (plane.type !== "PLANE") continue;
        const placement = step.get(plane.args[1]!);
        if (Math.abs(Math.abs(step.direction(placement.args[2]!)[2]) - 1) > 1e-9) continue;
        const z = round(step.point(placement.args[1]!)[2], 5);
        found.set(z, (found.get(z) ?? 0) + 1);
    }
    return found;
}

/** The angle of a roller's seat: a seating curve's center nearest the pitch circle, less whole teeth. */
function measureClocking(step: StepFile, sprocket: CatalogPart): number {
    const [pitch, roller] = sprocket.chain === "ANSI_25" ? [0.25, 0.13] : [0.375, 0.2];
    const pitchRadius = pitch / (2 * Math.sin(Math.PI / sprocket.teeth));
    const seat = (1.005 * roller + 0.003) / 2;
    const toothAngle = 360 / sprocket.teeth;
    let best: [number, number] | undefined;
    for (const [, instances] of step.entities) {
        const face = instances[0]!;
        if (face.type !== "ADVANCED_FACE") continue;
        const surface = step.get(face.args[2]!);
        if (surface.type !== "CYLINDRICAL_SURFACE") continue;
        if (Math.abs((surface.args[2] as number) * step.inchesPerUnit - seat) > 0.004) continue;
        const [x, y] = step.point(step.get(surface.args[1]!).args[1]!);
        const off = Math.abs(Math.hypot(x, y) - pitchRadius);
        if (off < 0.02 && (best === undefined || off < best[0])) best = [off, angleOf(new Point(x, y))];
    }
    if (best === undefined) throw new Error(`Found no seating curve in ${sprocket.sku}`);
    return round((((best[1] % toothAngle) + toothAngle) % toothAngle) % toothAngle, 3);
}

// How many holes each letter has, to check the letters are read in order
const LETTER_HOLES: Record<string, number> = { "0": 1, "1": 0, "2": 0, "3": 0, "4": 1, "5": 0, "6": 1, "7": 0, "8": 2, "9": 1, T: 0, "-": 0, "#": 1, W: 0, C: 0, P: 1 };

interface Letter {
    loops: Entity[][];
    angle: number;
}

/**
 * Which letter each engraved face is: in runs around the axis, each read clockwise, WCP's name last. A sprocket's teeth
 * and chain come first (`16T-#25`), WCP leaving the dash out where there's no room for it.
 */
function readLetters(sprocket: CatalogPart, letters: Letter[]): [string, Letter][] {
    const runs: Letter[][] = [];
    for (const letter of [...letters].sort((a, b) => b.angle - a.angle)) {
        const run = runs.at(-1);
        if (run && wrapped(run.at(-1)!.angle - letter.angle) < 40) run.push(letter);
        else runs.push([letter]);
    }
    if (runs.length > 1 && wrapped(runs.at(-1)!.at(-1)!.angle - runs[0]![0]!.angle) < 40) runs[0] = [...runs.pop()!, ...runs[0]!];
    const holes = (run: Letter[]): string => run.map((letter) => letter.loops.length - 1).join();
    const name = runs.findIndex((run) => run.length === 3 && holes(run) === "0,0,1");
    const first = name < 0 ? runs : [...runs.slice(name + 1), ...runs.slice(0, name)];
    const text = `${sprocket.teeth}T-#${CHAIN_NUMBERS[sprocket.chain]}`;
    const read = first.flat();
    const characters = read.length === text.length ? text : text.replace("-", "");
    if (read.length !== characters.length) throw new Error(`${sprocket.sku}'s engraving has ${read.length} letters, not ${text}'s`);
    const found: [string, Letter][] = [...characters].map((character, index) => [character, read[index]!]);
    if (name >= 0) found.push(...[..."WCP"].map((character, index): [string, Letter] => [character, runs[name]![index]!]));
    for (const [character, letter] of found) {
        if (LETTER_HOLES[character] !== letter.loops.length - 1) throw new Error(`${sprocket.sku}'s ${character} has ${letter.loops.length - 1} holes`);
    }
    return found;
}

/** What `measure` reads of one sprocket; `glyphs` and `pockets` gather each letter's and pocket's outline. */
function measurePart(step: StepFile, sprocket: CatalogPart, glyphs: Map<string, [number, Entity[]]>, pockets: Map<string, Entity[]>): Omit<PartMeasurements, "volume"> {
    const found: Omit<PartMeasurements, "volume"> = { clocking: measureClocking(step, sprocket) };
    // The engraving's floor: the height with the most faces, 0.001 in below another
    const heights = faceHeights(step);
    const [floor, count] = [...heights].sort((a, b) => b[1] - a[1])[0]!;
    if (count > 3 && [...heights.keys()].some((z) => Math.abs(z - floor - 0.001) < 2e-4)) {
        const letters = step.faces(floor, { within: 1e-5 }).map((face): Letter => {
            const points = face.outer.flatMap(entityPoints);
            const middle = angleOf(centroid(points));
            const spread = points.map((point) => wrapped(angleOf(point) - middle));
            return { loops: [face.outer, ...face.holes], angle: wrapped(middle + (Math.max(...spread) + Math.min(...spread)) / 2) };
        });
        const read = readLetters(sprocket, letters);
        const radii = read.flatMap(([, letter]) => letter.loops[0]!.flatMap(entityPoints).map((point) => Math.hypot(point.x, point.y)));
        const [inner, outer] = [Math.min(...radii), Math.max(...radii)];
        found.text = {
            face: round(floor + 0.001, 5),
            inner: round(inner),
            outer: round(outer),
            letters: read.map(([character, letter]) => [character, round(letter.angle, 4)])
        };
        // The tallest of each letter, turned upright: its bottom at the inner radius, centered on the Y axis
        const height = outer - inner;
        for (const [character, letter] of read) {
            if ((glyphs.get(character)?.[0] ?? 0) >= height) continue;
            const turn = rotation(90 - letter.angle);
            glyphs.set(character, [
                height,
                letter.loops.flat().map((entity) => mapped(entity, (point) => {
                    const upright = turn(point);
                    return new Point(upright.x / height, (upright.y - inner) / height);
                }))
            ]);
        }
    }
    if (PLATE_STYLES.includes(sprocket.style)) {
        // Every hole in the plate's bottom face, which isn't engraved, but its bore
        const bottom = Math.min(...heights.keys());
        const face = step.faces(bottom, { within: 1e-5 }).sort((a, b) => b.holes.length - a.holes.length)[0]!;
        const key = (loop: Entity[]): string => JSON.stringify(loop.map((entity) => toJson(entity, 3)).sort());
        const byName = new Map<string, number[]>();
        for (const loop of face.holes) {
            const points = loop.flatMap(entityPoints);
            // The bore is the hole around the axis
            if (Math.min(...points.map((point) => point.x)) < 0 && Math.max(...points.map((point) => point.x)) > 0 && Math.min(...points.map((point) => point.y)) < 0 && Math.max(...points.map((point) => point.y)) > 0) continue;
            const center = centroid(points);
            const angle = round(angleOf(center), 4);
            const canonical = loop.map((entity) => mapped(entity, rotation(-angle)));
            let name = [...pockets].find(([, outline]) => key(outline) === key(canonical))?.[0];
            if (name === undefined) {
                name = `P${pockets.size}`;
                pockets.set(name, canonical);
            }
            byName.set(name, [...(byName.get(name) ?? []), angle]);
        }
        found.pockets = [...byName];
    }
    return found;
}

/** Measures every sprocket's STEP file in `folder` (see the module's comment). */
async function measure(folder: string): Promise<void> {
    const { readFileSync, writeFileSync } = await import("node:fs");
    const { loadGeometryKernel } = await import("../../fs/src/eval/geometry-node.ts");
    const { occ, volumeProperties } = await import("../../fs/src/eval/geometry.ts");
    await loadGeometryKernel();
    const oc = occ();
    const glyphs = new Map<string, [number, Entity[]]>();
    const pockets = new Map<string, Entity[]>();
    const parts: Record<string, PartMeasurements> = {};
    for (const sprocket of CATALOG.filter((each) => each.style !== "MEASURED")) {
        const path = join(folder, `${sprocket.sku}.step`);
        // OpenCascade reads a STEP file in millimeters
        oc.FS.writeFile("/read.step", readFileSync(path));
        const reader = new oc.STEPControl_Reader_1();
        reader.ReadFile("/read.step");
        reader.TransferRoots(new oc.Message_ProgressRange_1());
        const volume = round(volumeProperties(reader.OneShape()).volume / 25.4 ** 3, 5);
        reader.delete();
        oc.FS.unlink("/read.step");
        parts[sprocket.sku] = { volume, ...measurePart(new StepFile(readFileSync(path, "latin1")), sprocket, glyphs, pockets) };
    }
    const measurements: Measurements = {
        glyphs: Object.fromEntries([...glyphs].sort(([a], [b]) => a.localeCompare(b)).map(([character, [, outline]]) => [character, outline.map((entity) => toJson(entity))])),
        pockets: Object.fromEntries([...pockets].map(([name, outline]) => [name, outline.map((entity) => toJson(entity))])),
        parts
    };
    writeFileSync(MEASUREMENTS, jsonDumps(measurements) + "\n");
}

// Measuring other vendors' STEP files, in layers

export const LAYERS_PATH = join(FOLDER, "vendor", "measured-sprockets.json");

/**
 * A section's entity, in inches: a line `[0, its ends]`, an arc `[1, its start, middle and end]`, a circle `[2, its
 * center, its radius]`, a spline `[3, its points]`.
 */
export type SectionEntity = number[];

/** A slice of a sprocket between two heights (inches, its teeth centered on 0): its material's faces, each its loops. */
export interface Layer {
    bottom: number;
    top: number;
    faces: SectionEntity[][][];
}

/** What `measureLayers` reads of a sprocket, in inches and degrees, built along +Z, its teeth centered on the origin. */
export interface MeasuredSprocket {
    /** Its volume, in cubic inches, as OpenCascade reads its STEP file. */
    volume: number;
    /** The angle of a roller's seat from X, less whole teeth. */
    clocking: number;
    /** Each row of its teeth: its faces' heights, and its teeth's chamfer on them, [in from the face, down from the tip]. */
    rows: { bottom: number; top: number; chamfer?: [number, number] }[];
    /** How far out its layers reach within its rows of teeth: inside their roots. */
    core: number;
    /** Its layers, its bore filled. */
    layers: Layer[];
    /**
     * Its coaxial cones but its teeth's (chamfers on its hub and bore, countersinks): each one's heights, and its radii
     * there, and whether it faces out (material inside it). Its layers are cut at each one's fuller end, and the feature
     * revolves what's past it away, so they don't step down it.
     */
    cones: { bottom: number; top: number; radii: [number, number]; out: boolean }[];
    /** Its bore: twice the nearest and furthest its edge is from the axis, and the angle of the furthest. */
    bore: { inscribed: number; circumscribed: number; corner: number };
}

export interface MeasuredSprockets {
    /** The bores measured, not sketched (`BoreSpec`'s `OUTLINE`), by `SprocketBore`. */
    bores: Record<string, SectionEntity[]>;
    parts: Record<string, MeasuredSprocket>;
}

/** The points of a loop of section entities, an arc's and circle's through them. */
function sectionPolygon(loop: SectionEntity[]): [number, number][] {
    const points: [number, number][] = [];
    for (const entity of loop) {
        const [type, ...values] = entity as [number, ...number[]];
        if (type === 0) points.push([values[0]!, values[1]!]);
        else if (type === 3) for (let i = 0; i + 3 < values.length; i += 2) points.push([values[i]!, values[i + 1]!]);
        else if (type === 2) {
            const [x, y, r] = values as [number, number, number];
            for (let i = 0; i < 64; i++) points.push([x + r * Math.cos((i * Math.PI) / 32), y + r * Math.sin((i * Math.PI) / 32)]);
        } else {
            const [ax, ay, bx, by, cx, cy] = values as [number, number, number, number, number, number];
            const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
            const ux = ((ax ** 2 + ay ** 2) * (by - cy) + (bx ** 2 + by ** 2) * (cy - ay) + (cx ** 2 + cy ** 2) * (ay - by)) / d;
            const uy = ((ax ** 2 + ay ** 2) * (cx - bx) + (bx ** 2 + by ** 2) * (ax - cx) + (cx ** 2 + cy ** 2) * (bx - ax)) / d;
            const r = Math.hypot(ax - ux, ay - uy);
            const angle = (x: number, y: number) => Math.atan2(y - uy, x - ux);
            const start = angle(ax, ay);
            const turn = (to: number) => (((to - start) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
            const sweep = turn(angle(bx, by)) < turn(angle(cx, cy)) ? turn(angle(cx, cy)) : turn(angle(cx, cy)) - 2 * Math.PI;
            for (let i = 0; i < 16; i++) points.push([ux + r * Math.cos(start + (sweep * i) / 16), uy + r * Math.sin(start + (sweep * i) / 16)]);
        }
    }
    return points;
}

function insidePolygon([x, y]: readonly [number, number], points: readonly [number, number][]): boolean {
    let found = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i]!;
        const [xj, yj] = points[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) found = !found;
    }
    return found;
}

function distanceToPolygon([x, y]: readonly [number, number], points: readonly [number, number][]): number {
    let nearest = Infinity;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[j]!;
        const [bx, by] = points[i]!;
        const length = (bx - ax) ** 2 + (by - ay) ** 2;
        const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length));
        nearest = Math.min(nearest, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
    }
    return nearest;
}

/**
 * A point inside a face (its first loop its outside, the rest its holes), to pick its region by: beside the middle of
 * one of its loops' edges, as far in as it's clear of every edge (the first found, from the furthest in).
 */
export function interiorPoint(face: SectionEntity[][]): [number, number] {
    const [outside, ...holes] = face.map(sectionPolygon);
    const loops = [outside!, ...holes];
    for (const offset of [0.02, 0.01, 0.005, 0.002, 0.0005, 0.0001, 0.00002]) {
        for (const loop of loops) {
            for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
                const [ax, ay] = loop[j]!;
                const [bx, by] = loop[i]!;
                const length = Math.hypot(bx - ax, by - ay);
                if (length < 2 * offset) continue;
                for (const side of [-1, 1]) {
                    const candidate: [number, number] = [(ax + bx) / 2 - (side * offset * (by - ay)) / length, (ay + by) / 2 + (side * offset * (bx - ax)) / length];
                    if (!insidePolygon(candidate, outside!) || holes.some((hole) => insidePolygon(candidate, hole))) continue;
                    if (loops.every((each) => distanceToPolygon(candidate, each) > offset / 2)) return [round(candidate[0], 5), round(candidate[1], 5)];
                }
            }
        }
    }
    throw new Error("No point inside a section's face");
}

/**
 * A loop whose pieces meet exactly: each starts where the one before it ends. OpenCascade samples each edge's ends on
 * its own curve, a little off its neighbors', which leaves the loop open in a sketch. An arc so short it rounds to a
 * line is a line, and a piece that rounds to nothing is left out.
 */
export function joinedLoop(original: SectionEntity[]): SectionEntity[] {
    const loop = original
        .map((entity): SectionEntity => {
            if (entity[0] !== 1) return entity;
            const [, ax, ay, bx, by, cx, cy] = entity as [number, number, number, number, number, number, number];
            // Its middle within 0.00005 in of the line between its ends: a line, as a sketch can't take it as an arc
            const span = Math.hypot(cx - ax, cy - ay);
            return span === 0 || Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / span < 5e-5 ? [0, ax, ay, cx, cy] : entity;
        })
        .filter((entity) => entity[0] !== 0 || Math.hypot(entity[3]! - entity[1]!, entity[4]! - entity[2]!) > 2e-5);
    if (loop.length < 2) return loop;
    const end = (entity: SectionEntity): number[] => (entity[0] === 2 ? [] : entity.slice(-2));
    return loop.map((entity, i) => (entity[0] === 2 ? entity : [entity[0]!, ...end(loop[(i + loop.length - 1) % loop.length]!), ...entity.slice(3)]));
}

/**
 * Measures each sprocket built from layers from its vendor's STEP file in `folder` (`<part number>.step`, any case):
 * turns it to lie along Z and centers its teeth on the origin, its hub along -Z where it has one on one side, then cuts
 * it at the middle of each layer between the heights of its faces across the axis. Within its rows of teeth a layer
 * reaches out to `core`; the feature draws the teeth. Writes each to `LAYERS_PATH` as it's measured: `skus`, if any, are
 * the ones to measure.
 */
async function measureLayers(folder: string, skus: string[]): Promise<void> {
    const nodeFs = await import("node:fs");
    const { loadGeometryKernel } = await import("../../fs/src/eval/geometry-node.ts");
    const geometry = await import("../../fs/src/eval/geometry.ts");
    await loadGeometryKernel();
    // opencascade.js's typings give its enums and overloads poorly
    const oc = geometry.occ() as any;
    const progress = () => new oc.Message_ProgressRange_1();
    const MM = 25.4;
    const inches = (value: number): number => round(value / MM, 5);

    const entity = (edge: any, reversed: boolean): SectionEntity => {
        const curve = new oc.BRepAdaptor_Curve_2(oc.TopoDS.Edge_1(edge));
        let [first, last] = [curve.FirstParameter(), curve.LastParameter()];
        if (reversed) [first, last] = [last, first];
        const at = (t: number): [number, number] => {
            const point = curve.Value(t);
            return [inches(point.X()), inches(point.Y())];
        };
        const type = curve.GetType();
        if (type === oc.GeomAbs_CurveType.GeomAbs_Line) return [0, ...at(first), ...at(last)];
        if (type === oc.GeomAbs_CurveType.GeomAbs_Circle) {
            const circle = curve.Circle();
            if (Math.abs(Math.abs(last - first) - 2 * Math.PI) < 1e-9) return [2, inches(circle.Location().X()), inches(circle.Location().Y()), inches(circle.Radius())];
            return [1, ...at(first), ...at((first + last) / 2), ...at(last)];
        }
        return [3, ...Array.from({ length: 9 }, (_, i) => at(first + ((last - first) * i) / 8)).flat()];
    };
    const loops = (face: any): SectionEntity[][] => {
        const outer = oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face));
        const wires = [outer];
        const explorer = new oc.TopExp_Explorer_2(face, oc.TopAbs_ShapeEnum.TopAbs_WIRE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
        for (; explorer.More(); explorer.Next()) if (!explorer.Current().IsSame(outer)) wires.push(explorer.Current());
        return wires.map((wire: any) => {
            const found: SectionEntity[] = [];
            const edges = new oc.BRepTools_WireExplorer_2(oc.TopoDS.Wire_1(wire));
            for (; edges.More(); edges.Next()) found.push(entity(edges.Current(), edges.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED));
            return found;
        });
    };
    const planeHeight = (face: any): number | undefined => {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        const plane = surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_Plane ? surface.Plane() : undefined;
        surface.delete();
        return plane !== undefined && Math.abs(Math.abs(plane.Axis().Direction().Z()) - 1) < 1e-9 ? plane.Location().Z() : undefined;
    };
    /** The faces of `shape` at height `z` (mm) within `radius` of the axis. */
    // OpenCascade's objects are freed as soon as they're done with: a part's dozens of sections run it out of memory
    const section = (shape: any, z: number, radius: number): any[] => {
        const [point, direction] = [new oc.gp_Pnt_3(0, 0, z), new oc.gp_Dir_4(0, 0, 1)];
        const axes = new oc.gp_Ax2_3(point, direction);
        const cylinder = new oc.BRepPrimAPI_MakeCylinder_3(axes, radius, 0.002);
        const common = new oc.BRepAlgoAPI_Common_3(shape, cylinder.Shape(), progress());
        const faces = geometry.subshapes(common.Shape(), "FACE").filter((face: any) => Math.abs((planeHeight(face) ?? Infinity) - z) < 1e-6);
        for (const each of [axes, direction, point]) each.delete();
        return faces;
    };
    /** The points of its edges where the plane at height `z` (mm) cuts it: cheaper than its faces there. */
    const cutPoints = (shape: any, z: number): [number, number][] => {
        const [point, direction] = [new oc.gp_Pnt_3(0, 0, z), new oc.gp_Dir_4(0, 0, 1)];
        const plane = new oc.gp_Pln_3(point, direction);
        const cut = new oc.BRepAlgoAPI_Section_5(shape, plane, true);
        const points = geometry.subshapes(cut.Shape(), "EDGE").flatMap((edge: any) => geometry.edgePolyline(edge, 0.005).map(([x, y]): [number, number] => [x, y]));
        for (const each of [cut, plane, direction, point]) each.delete();
        return points;
    };
    const facePoints = (face: any): [number, number][] =>
        geometry.subshapes(face, "EDGE").flatMap((edge: any) => geometry.edgePolyline(edge, 0.002).map(([x, y]): [number, number] => [x, y]));
    const transformed = (shape: any, transform: any): any => new oc.BRepBuilderAPI_Transform_2(shape, transform, true).Shape();
    /** The heights of its faces across the axis, at least `gap` (inches) apart. */
    const heightsOf = (shape: any, gap: number): number[] => {
        const found: number[] = [];
        for (const face of geometry.subshapes(shape, "FACE")) {
            const z = planeHeight(face);
            if (z !== undefined && !found.some((each) => Math.abs(each - z) < 1e-3)) found.push(z);
        }
        found.sort((a, b) => a - b);
        const kept = [found[0]!];
        for (const z of found.slice(1)) {
            if (z - kept.at(-1)! >= gap * MM) kept.push(z);
            else if (z === found.at(-1)) kept[kept.length - 1] = z;
        }
        return kept;
    };

    const save = (sku: string, part: MeasuredSprocket | undefined, bore?: [string, SectionEntity[]]): void => {
        const saved: MeasuredSprockets = nodeFs.existsSync(LAYERS_PATH) ? JSON.parse(nodeFs.readFileSync(LAYERS_PATH, "utf8")) : { bores: {}, parts: {} };
        if (part) saved.parts[sku] = part;
        if (bore) saved.bores[bore[0]] = bore[1];
        saved.parts = Object.fromEntries(Object.entries(saved.parts).sort(([a], [b]) => a.localeCompare(b)));
        nodeFs.writeFileSync(LAYERS_PATH, jsonDumps(saved) + "\n");
    };

    const files = nodeFs.readdirSync(folder);
    for (const sprocket of CATALOG.filter((each) => each.style === "MEASURED" && (!skus.length || skus.includes(each.sku)))) {
        const file = files.find((name) => name.toLowerCase() === `${sprocket.sku.toLowerCase()}.step`);
        if (file === undefined) {
            console.log(`${sprocket.sku}: no STEP file`);
            continue;
        }
        oc.FS.writeFile("/sprocket.step", nodeFs.readFileSync(join(folder, file)));
        const reader = new oc.STEPControl_Reader_1();
        reader.ReadFile("/sprocket.step");
        reader.TransferRoots(progress());
        // A few are modeled as more than one body (am-4787: its teeth's ring and its plate), which are fused
        const solids = geometry.solids(reader.OneShape());
        const read = solids.slice(1).reduce((fused: any, solid: any) => new oc.BRepAlgoAPI_Fuse_3(fused, solid, progress()).Shape(), solids[0]);
        const volume = geometry.volumeProperties(read).volume;

        // Its axis is its narrowest way across: turn it to Z
        const [lo, hi] = geometry.shapeBounds([read]);
        const sizes = [0, 1, 2].map((i) => hi[i]! - lo[i]!);
        const axis = sizes.indexOf(Math.min(...sizes));
        const turn = new oc.gp_Trsf_1();
        const origin = new oc.gp_Pnt_3(0, 0, 0);
        if (axis === 0) turn.SetRotation_1(new oc.gp_Ax1_2(origin, new oc.gp_Dir_4(0, 1, 0)), -Math.PI / 2);
        if (axis === 1) turn.SetRotation_1(new oc.gp_Ax1_2(origin, new oc.gp_Dir_4(1, 0, 0)), Math.PI / 2);
        let shape = transformed(read, turn);

        // Its rows of teeth: the slices between its faces' heights reaching halfway up its teeth, so a row's teeth
        // taper to their tips by its chamfer, and a hub as wide as its roots isn't a row
        const [pitch, roller] = sprocket.chain === "ANSI_25" ? [0.25 * MM, 0.13 * MM] : [0.375 * MM, 0.2 * MM];
        const pitchRadius = pitch / (2 * Math.sin(Math.PI / sprocket.teeth));
        const seatBottom = pitchRadius - (1.005 * roller + 0.003 * MM) / 2;
        const [blo, bhi] = geometry.shapeBounds([shape]);
        const reach = Math.max(bhi[0] - blo[0], bhi[1] - blo[1]);
        const center: [number, number] = [(blo[0] + bhi[0]) / 2, (blo[1] + bhi[1]) / 2];
        const slicePoints = (target: any, heights: number[]) => heights.slice(1).map((top, i) => cutPoints(target, (heights[i]! + top) / 2));
        let heights = heightsOf(shape, 0.0005);
        const toothed = (points: [number, number][]): boolean => points.some(([x, y]) => Math.hypot(x - center[0], y - center[1]) > (seatBottom + (outsideDiameter(sprocket.chain, sprocket.teeth) / 2) * MM) / 2);
        const full = slicePoints(shape, heights);
        const toothLayers = full.map(toothed);
        const first = toothLayers.indexOf(true);
        if (first < 0) throw new Error(`${sprocket.sku} has no teeth`);

        // Its center: the circle through its seats' bottoms, the points of a row's outline nearest the axis
        const outline = full[first]!;
        // Its bounds' center is off the axis for an odd number of teeth: each fit picks its seats better for the next
        for (let pass = 0; pass < 4; pass++) {
            const seats = outline.filter(([x, y]) => Math.abs(Math.hypot(x - center[0], y - center[1]) - seatBottom) < 0.05 * MM);
            if (seats.length < 3) break;
            // A least squares circle: x² + y² + Dx + Ey + F = 0
            const sums = { xx: 0, xy: 0, yy: 0, x: 0, y: 0, n: 0, xz: 0, yz: 0, z: 0 };
            for (const [x, y] of seats) {
                const z = x * x + y * y;
                Object.assign(sums, { xx: sums.xx + x * x, xy: sums.xy + x * y, yy: sums.yy + y * y, x: sums.x + x, y: sums.y + y, n: sums.n + 1, xz: sums.xz + x * z, yz: sums.yz + y * z, z: sums.z + z });
            }
            const m = [[sums.xx, sums.xy, sums.x], [sums.xy, sums.yy, sums.y], [sums.x, sums.y, sums.n]];
            const b = [-sums.xz, -sums.yz, -sums.z];
            const det = (a: number[][]) => a[0]![0]! * (a[1]![1]! * a[2]![2]! - a[1]![2]! * a[2]![1]!) - a[0]![1]! * (a[1]![0]! * a[2]![2]! - a[1]![2]! * a[2]![0]!) + a[0]![2]! * (a[1]![0]! * a[2]![1]! - a[1]![1]! * a[2]![0]!);
            const solve = (column: number) => det(m.map((row, i) => row.map((value, j) => (j === column ? b[i]! : value)))) / det(m);
            center[0] = -solve(0) / 2;
            center[1] = -solve(1) / 2;
        }

        // Centered on its rows of teeth, its hub along -Z
        const rowLayers = heights.slice(1).map((top, i) => [heights[i]!, top] as const).filter((_, i) => toothLayers[i]);
        const middle = (Math.min(...rowLayers.map(([bottom]) => bottom)) + Math.max(...rowLayers.map(([, top]) => top))) / 2;
        const flip = heights.at(-1)! - middle > middle - heights[0]! + 0.01 * MM;
        const move = new oc.gp_Trsf_1();
        move.SetTranslation_1(new oc.gp_Vec_4(-center[0], -center[1], -middle));
        shape = transformed(shape, move);
        if (flip) {
            const over = new oc.gp_Trsf_1();
            over.SetRotation_1(new oc.gp_Ax1_2(origin, new oc.gp_Dir_4(1, 0, 0)), Math.PI);
            shape = transformed(shape, over);
        }
        center[0] = center[1] = 0;
        heights = heightsOf(shape, 0.0005);
        const toothedSlices = slicePoints(shape, heights).map(toothed);

        // Its rows, each a run of toothed slices
        const rows: MeasuredSprocket["rows"] = [];
        heights.slice(1).forEach((top, i) => {
            if (!toothedSlices[i]) return;
            const last = rows.at(-1);
            if (last !== undefined && Math.abs(last.top - inches(heights[i]!)) < 1e-4) last.top = inches(top);
            else rows.push({ bottom: inches(heights[i]!), top: inches(top) });
        });
        if (!rows.length) throw new Error(`${sprocket.sku}'s rows of teeth moved`);
        // A row's teeth may narrow into a hub with no face between them: its ends are where it stops reaching halfway up
        // its teeth, found by halving
        const reachAt = (z: number): number => Math.max(0, ...cutPoints(shape, z).map(([x, y]) => Math.hypot(x, y)));
        const halfway = (seatBottom + (outsideDiameter(sprocket.chain, sprocket.teeth) / 2) * MM) / 2;
        for (const row of rows) {
            const middle = ((row.bottom + row.top) / 2) * MM;
            for (const end of ["bottom", "top"] as const) {
                const face = row[end] * MM;
                if (reachAt(face + (end === "top" ? -1 : 1) * 0.002 * MM) >= halfway) continue;
                let [inside, outside] = [middle, face];
                for (let i = 0; i < 12; i++) {
                    const z = (inside + outside) / 2;
                    if (reachAt(z) >= halfway) inside = z;
                    else outside = z;
                }
                row[end] = inches((inside + outside) / 2);
            }
        }
        // Its first row's teeth at its middle, where they reach their tips: what's cut there near the pitch circle
        const rowOutline = cutPoints(shape, ((rows[0]!.bottom + rows[0]!.top) / 2) * MM).filter(([x, y]) => Math.hypot(x, y) > pitchRadius - roller);
        const rowRadii = rowOutline.map(([x, y]) => Math.hypot(x, y));
        const tip = Math.max(...rowRadii);
        const nearest = Math.min(...rowRadii);
        const core = round(inches(nearest) - 0.01, 4);

        // The angle of a roller's seat: the middle of its outline's points nearest the axis
        const toothAngle = 360 / sprocket.teeth;
        const lowest = rowOutline[rowRadii.indexOf(nearest)]!;
        const seatAngles = rowOutline
            .filter((_, i) => rowRadii[i]! < nearest + 0.0005 * MM)
            .map(([x, y]) => wrapped((Math.atan2(y, x) * 180) / Math.PI - (Math.atan2(lowest[1], lowest[0]) * 180) / Math.PI))
            .filter((angle) => Math.abs(angle) < toothAngle / 4);
        const seat = (Math.atan2(lowest[1], lowest[0]) * 180) / Math.PI + seatAngles.reduce((sum, angle) => sum + angle, 0) / seatAngles.length;
        const clocking = round((((seat % toothAngle) + toothAngle) % toothAngle) % toothAngle, 3);

        // Each row's chamfer, from how far its outline reaches at heights in from each face: how far in from the tips it
        // starts at the face, and how far in from the face it reaches the tips. Its teeth's sides may be cones or rounds;
        // either is cut as a cone, as ANSI's tips would be
        const ansiTip = outsideDiameter(sprocket.chain, sprocket.teeth) / 2;
        for (const row of rows) {
            const half = ((row.top - row.bottom) / 2) * MM;
            const sides = [1, -1].map((side) => {
                const face = (side === 1 ? row.top : row.bottom) * MM;
                // OpenCascade cuts some faces at nothing: those heights are left out
                const sampled = Array.from({ length: 7 }, (_, k) => 0.002 * MM + ((half - 0.002 * MM) * k) / 6).map((step) => [step, reachAt(face - side * step)] as const);
                const kept = sampled.filter(([, each]) => each > 0);
                const steps = kept.map(([step]) => step);
                const reaches = kept.map(([, each]) => each);
                if (!reaches.length) return undefined;
                if (tip - reaches[0]! < 0.003 * MM) return undefined;
                const at = reaches.findIndex((each) => each >= tip - 0.001 * MM);
                const k = at < 0 ? steps.length - 1 : at;
                // Between the last sample short of the tips and the first at them
                const axial = k === 0 ? steps[0]! : steps[k - 1]! + ((steps[k]! - steps[k - 1]!) * (tip - 0.001 * MM - reaches[k - 1]!)) / Math.max(reaches[k]! - reaches[k - 1]!, 1e-9);
                return [inches(axial), inches(reaches[0]!)] as const;
            });
            if (sides.some((side) => side === undefined)) continue;
            const axial = (sides[0]![0] + sides[1]![0]) / 2;
            const faceReach = (sides[0]![1] + sides[1]![1]) / 2;
            // The same slope, from ANSI's tips
            const radial = ansiTip - faceReach;
            row.chamfer = [round((axial * radial) / (inches(tip) - faceReach), 4), round(radial, 4)];
        }

        // Its layers, out to its core within its rows, its bore filled. Engraving and other features less than 0.012 in
        // deep are left out: each layer is at least that thick
        let bore: MeasuredSprocket["bore"] | undefined;
        let boreOutline: SectionEntity[] | undefined;
        const layers: Layer[] = [];

        // Its coaxial cones beside its rows, at least 0.003 in tall
        const classifier = new oc.BRepClass3d_SolidClassifier_2(shape);
        const solidAt = (x: number, y: number, z: number): boolean => {
            const point = new oc.gp_Pnt_3(x, y, z);
            classifier.Perform(point, 1e-6);
            point.delete();
            return classifier.State() === oc.TopAbs_State.TopAbs_IN;
        };
        const cones: MeasuredSprocket["cones"] = [];
        for (const face of geometry.subshapes(shape, "FACE")) {
            const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
            const cone = surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_Cone ? surface.Cone() : undefined;
            surface.delete();
            if (cone === undefined) continue;
            const location = cone.Location();
            if (Math.hypot(location.X(), location.Y()) > 0.01 || Math.abs(Math.abs(cone.Axis().Direction().Z()) - 1) > 1e-6) continue;
            const points = geometry.subshapes(face, "EDGE").flatMap((edge: any) => geometry.edgePolyline(edge, 0.005));
            const zs = points.map((point: number[]) => point[2]!);
            const [bottom, top] = [Math.min(...zs), Math.max(...zs)];
            if (top - bottom < 0.003 * MM) continue;
            if (rows.some((row) => row.bottom * MM < top - 1e-3 && row.top * MM > bottom + 1e-3)) continue;
            const radiusAt = (z: number): number => {
                const near = points.filter((point: number[]) => Math.abs(point[2]! - z) < 1e-3);
                return near.reduce((sum: number, point: number[]) => sum + Math.hypot(point[0]!, point[1]!), 0) / near.length;
            };
            const radii: [number, number] = [radiusAt(bottom), radiusAt(top)];
            // Out where there's material just inside its middle, toward the axis, and none just outside: as most of a
            // dozen angles round it have it
            const mid = (radii[0] + radii[1]) / 2;
            const votes = Array.from({ length: 12 }, (_, k) => {
                const [c, sn] = [Math.cos((k * Math.PI) / 6), Math.sin((k * Math.PI) / 6)];
                const at = (r: number) => solidAt(r * c, r * sn, (bottom + top) / 2);
                return (at(mid - 0.002 * MM) ? 1 : 0) - (at(mid + 0.002 * MM) ? 1 : 0);
            }).reduce((sum, vote) => sum + vote, 0);
            const found = { bottom: inches(bottom), top: inches(top), radii: [inches(radii[0]), inches(radii[1])] as [number, number], out: votes > 0 };
            // A cone's face may come in pieces
            if (!cones.some((each) => sameCone(each, found))) cones.push(found);
        }
        classifier.delete();

        // Split at its rows' and cones' ends too, so a hub beside a row is cut beside it, and a cone has layers of its own
        // An end within 0.005 in of a height already there is that height: a layer thinner than that splinters
        heights = heightsOf(shape, 0.012);
        for (const z of [...rows.flatMap((row) => [row.bottom * MM, row.top * MM]), ...cones.flatMap((cone) => [cone.bottom * MM, cone.top * MM])]) {
            if (!heights.some((each) => Math.abs(each - z) < 0.005 * MM)) heights.push(z);
        }
        heights.sort((a, b) => a - b);
        heights.slice(1).forEach((top, i) => {
            const bottom = heights[i]!;
            const toothedLayer = rows.some((row) => row.bottom * MM < top - 1e-3 && row.top * MM > bottom + 1e-3);
            // Within its core where it reaches its teeth' roots: its teeth are its rows' and their chamfers', and a layer
            // cut along its vendor's roots doesn't unite with them where they meet
            const radius = toothedLayer || reachAt((bottom + top) / 2) > seatBottom ? core * MM : reach;
            // Beside a cone, cut at its fuller end: the cone's revolved away past it
            // OpenCascade cuts some heights at nothing: then a little off them
            const cutAt = (z: number) => [0, 0.001, -0.001].map((off) => section(shape, z + off * MM, radius)).find((faces) => faces.length) ?? [];
            let cut = cutAt((bottom + top) / 2);
            const cone = cones.find((each) => each.bottom * MM < top - 1e-3 && each.top * MM > bottom + 1e-3);
            if (cone !== undefined) {
                // At the cone's own fuller end, a little in: the layer may reach past it, into a plate
                const [low, high] = [Math.max(bottom, cone.bottom * MM), Math.min(top, cone.top * MM)];
                const inset = Math.min(0.002 * MM, (high - low) / 4);
                const widerBelow = cone.radii[0] > cone.radii[1];
                cut = cutAt(widerBelow === cone.out ? low + inset : high - inset);
            }
            const faces = cut.map((face: any) => {
                const [outside, ...holes] = loops(face).map(joinedLoop);
                const kept = holes.filter((hole) => {
                    const polygon = sectionPolygon(hole);
                    if (!insidePolygon([0, 0], polygon)) return true;
                    const distances = polygon.map(([x, y]) => Math.hypot(x, y));
                    const furthest = polygon[distances.indexOf(Math.max(...distances))]!;
                    const measuredBore = { inscribed: round(2 * distanceToPolygon([0, 0], polygon), 4), circumscribed: round(2 * Math.max(...distances), 4), corner: round(Math.atan2(furthest[1], furthest[0]) * 180 / Math.PI, 2) };
                    if (bore === undefined || toothedLayer) [bore, boreOutline] = [measuredBore, hole];
                    return false;
                });
                return [outside!, ...kept];
            });
            const previous = layers.at(-1);
            if (previous !== undefined && JSON.stringify(previous.faces) === JSON.stringify(faces)) previous.top = inches(top);
            else layers.push({ bottom: inches(bottom), top: inches(top), faces });
        });
        if (bore === undefined) throw new Error(`${sprocket.sku} has no bore`);
        const part: MeasuredSprocket = { volume: round(volume / MM ** 3, 5), clocking, rows, core: round(core, 4), layers, cones, bore };
        save(sprocket.sku, part, BORES[sprocket.bore]!.shape === "OUTLINE" && boreOutline ? [sprocket.bore, boreOutline] : undefined);
        const entities = layers.flatMap((layer) => layer.faces.flat(2)).length;
        console.log(
            `${sprocket.sku}: ${layers.length} layers (${entities} entities), rows ${JSON.stringify(rows)}, core ${part.core}, clocking ${clocking}, ` +
                `bore ${JSON.stringify(bore)}, ${flip ? "flipped" : ""} axis ${"XYZ"[axis]}, center ${center.map((v) => inches(v)).join(",")}, tip ${inches(tip)} (ANSI ${round(outsideDiameter(sprocket.chain, sprocket.teeth) / 2, 4)})`
        );
        reader.delete();
        oc.FS.unlink("/sprocket.step");
    }
}

const script = scriptArguments(import.meta.url);
if (script?.[0] === "measure") {
    await measure(script[1]!);
    process.exit();
}
if (script?.[0] === "layers") {
    await measureLayers(script[1]!, script.slice(2));
    process.exit();
}

// Tables

const MEASURED = JSON.parse(definitionFiles().readText(MEASUREMENTS)) as Measurements;

const LAYERED: MeasuredSprockets =
    definitionFiles().stat(LAYERS_PATH) !== null ? (JSON.parse(definitionFiles().readText(LAYERS_PATH)) as MeasuredSprockets) : { bores: {}, parts: {} };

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

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");
const sprocketKey = (sprocket: CatalogPart): Key => [sprocket.vendor, sprocket.bore, teethOption(sprocket), sprocket.chain];

function sortKey(sprocket: CatalogPart): number[] {
    return [
        SprocketVendor.values.indexOf(sprocket.vendor),
        SprocketBore.values.indexOf(sprocket.bore),
        sprocket.teeth,
        SprocketChain.values.indexOf(sprocket.chain),
        SprocketMaterial.values.indexOf(sprocket.material),
        variantIndex(sprocket)
    ];
}

/** Every sprocket, by (vendor, bore, teeth and material, chain). */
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

export const COLUMNS = ["vendor", "bore", "teeth", "chain"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", SprocketVendor],
    bore: ["Bore", SprocketBore],
    teeth: ["Teeth", SprocketTeeth],
    chain: ["Chain", SprocketChain]
};
export const SEAT_MATE_CONNECTOR = "mateConnector";
// WCP's 16 tooth aluminum #25 hub sprocket, on 1/2 in hex
export const DEFAULTS = ["WCP", "HEX_1_2", "T16_ALUMINUM", "ANSI_25"];

export const TABLE = new LookupTable(COLUMNS, SPROCKETS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    sprocket: new ConfiguredStudio({
        name: "sprocket",
        feature: "librarySprocket",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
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

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.sprocket.name,
            vendor: VENDOR_NAMES[this.sprocket.vendor],
            partNumber: this.sprocket.sku,
            material: materialOf(this.sprocket).name
        };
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

// Geometry, in inches

/** ANSI B29.1's outside diameter: its teeth's tips are on it. */
export function outsideDiameter(chain: string, teeth: number): number {
    const pitch = chain === "ANSI_25" ? 0.25 : 0.375;
    return pitch * (0.6 + 1 / Math.tan(Math.PI / teeth));
}

/**
 * A hub's fillet into a plate's face at `z`, the plate above it (`side` 1) or below it (-1): an arc from the hub's side
 * to the face.
 */
function fillet(radius: number, size: number, z: number, side: 1 | -1): Arc {
    const center = new Point(radius + size, z - side * size);
    const wall = new Point(radius, z - side * size);
    const face = new Point(radius + size, z);
    const mid = center.add(new Point(-size / Math.SQRT2, (side * size) / Math.SQRT2));
    return side === 1 ? new Arc(wall, mid, face) : new Arc(face, mid, wall);
}

/** A closed outline through `points`, each segment a line but where `arcs` has one, by the index of its start. */
function outline(points: Point[], arcs: Map<number, Entity> = new Map()): Entity[] {
    return points.map((point, index) => arcs.get(index) ?? new Line(point, points[(index + 1) % points.length]!));
}

/**
 * The hub's half section, revolved about the axis: in the XZ plane, X along the radius and Y along the axis. Inside a
 * plate it reaches out to its fillet's edge, so it joins the plate.
 */
export function hubSection(sprocket: CatalogPart): Entity[] | undefined {
    const style = STYLES[sprocket.style]!;
    const hub = style.hub;
    if (hub === undefined || sprocket.hubDiameter === undefined) return undefined;
    const r = sprocket.hubDiameter / 2;
    const c = hub.endChamfer;
    const f = sprocket.hubFillet ? hub.fillet : 0;
    const [bottomFace, topFace] = [-style.thickness / 2, style.thickness / 2];
    const points = [new Point(0, hub.bottom), new Point(r - c, hub.bottom), new Point(r, hub.bottom + c)];
    const arcs = new Map<number, Entity>();
    if (f > 0) {
        points.push(new Point(r, bottomFace - f));
        arcs.set(points.length - 1, fillet(r, f, bottomFace, 1));
    }
    points.push(new Point(r + f, bottomFace));
    if (hub.top > topFace) {
        points.push(new Point(r + f, topFace));
        if (f > 0) {
            arcs.set(points.length - 1, fillet(r, f, topFace, -1));
            points.push(new Point(r, topFace + f));
        }
        points.push(new Point(r, hub.top - c), new Point(r - c, hub.top), new Point(0, hub.top));
    } else {
        points.push(new Point(r + f, hub.top), new Point(0, hub.top));
    }
    // A hub with no end chamfer or fillet has points on top of each other
    const distinct = points.filter((point, index) => index === 0 || point.sub(points[index - 1]!).length > 1e-9);
    return outline(distinct, f > 0 ? arcs : new Map());
}

/** The name of a sprocket's hub's section in `SPROCKET_HUBS`: sprockets of a style with the same hub share it. */
function hubName(sprocket: CatalogPart): string {
    return `${sprocket.style}_${String(sprocket.hubDiameter).replace(".", "_")}${sprocket.hubFillet ? "" : "_UNFILLETED"}`;
}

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

const degrees = (value: number): string => `${number(value)} * degree`;
const sketchData = (entities: Entity[], indent: number): string => new Profile(entities).render(indent);

function boreFields(sprocket: CatalogPart): string {
    const spec = BORES[sprocket.bore]!;
    if (spec.shape === "OUTLINE") return fields({ outline: `SPROCKET_BORES[${SprocketBore.get(sprocket.bore)}]`, angle: degrees(0) });
    // A measured hex is turned as its vendor's is: a corner, of the sketch's on X, at its corner's angle
    const measuredCorner = LAYERED.parts[sprocket.sku]?.bore.corner;
    const angle = spec.shape === "HEX" && measuredCorner !== undefined ? round((((measuredCorner % 60) + 60) % 60), 2) : (spec.angle ?? 0);
    const bore =
        spec.shape === "HXL"
            ? "hxlBore(undefined)"
            : fields({
                  shape: `BoreShape.${spec.shape}`,
                  across: inch(spec.across),
                  clearance: inch(spec.clearance ?? 0),
                  ...(spec.spline ? { splineType: `SplineType.${spec.spline}`, fit: spec.spline === "SPLINE_XS" ? "Fit.CLOSE" : "Fit.NONE" } : {}),
                  ...(spec.roundedDiameter ? { roundedDiameter: inch(spec.roundedDiameter) } : {}),
                  parameters: "[]",
                  chamferParameters: "[]"
              }) + " as Bore";
    return fields({
        shape: bore,
        angle: degrees(angle),
        ...(spec.key ? { key: fields({ width: inch(spec.key[0]), reach: inch(spec.key[1]) }) } : {})
    });
}

/** A layer's entities as `sketchSection` (sprockets.fs) draws them, in inches. */
const sectionEntity = (entity: SectionEntity): string => "[" + entity.map(number).join(", ") + "]";

/**
 * What's past a cone, as a triangle to revolve away (radius along X, height along Y, in inches): its ends, and the
 * corner past it, a little beyond each so it cuts cleanly.
 */
export function coneTriangle(cone: MeasuredSprocket["cones"][number]): [number, number][] {
    const past = 0.002;
    const [a, b] = [[cone.radii[0], cone.bottom], [cone.radii[1], cone.top]] as [number, number][];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const start: [number, number] = [a[0] - past * along[0]!, a[1] - past * along[1]!];
    const end: [number, number] = [b[0] + past * along[0]!, b[1] + past * along[1]!];
    // Facing out, what's past it is beyond its wider end, level with its narrower; facing in, the other way
    const [narrow, wide] = start[0] < end[0] ? [start, end] : [end, start];
    const corner: [number, number] = cone.out ? [wide[0] + past, narrow[1]] : [narrow[0] - past, wide[1]];
    return [start, end, corner].map(([x, y]) => [round(x, 5), round(y, 5)]);
}

/** Whether two cones are one: a face in pieces, read a little differently. */
export function sameCone(a: MeasuredSprocket["cones"][number], b: MeasuredSprocket["cones"][number]): boolean {
    return a.out === b.out && [a.bottom - b.bottom, a.top - b.top, a.radii[0] - b.radii[0], a.radii[1] - b.radii[1]].every((d) => Math.abs(d) < 0.001);
}

/** A measured sprocket's cones facing in, each once. */
const countersinks = (measured: MeasuredSprocket): MeasuredSprocket["cones"] =>
    measured.cones.filter((cone, i) => !cone.out && !measured.cones.slice(0, i).some((each) => sameCone(each, cone)));

const coneSection = (cone: MeasuredSprocket["cones"][number]): string =>
    "[" + coneTriangle(cone).map(([x, y]) => `vector(${number(x)}, ${number(y)}) * inch`).join(", ") + "]";

/** A sprocket built from layers (`measureLayers`): its rows of teeth, its core and its layers, each with a point in each face. */
function layeredFields(sprocket: CatalogPart, common: Record<string, string>): string {
    const measured = LAYERED.parts[sprocket.sku];
    if (measured === undefined) throw new Error(`${sprocket.sku} isn't measured: run layers (see sprocketTables.ts)`);
    const rows = measured.rows.map((row) =>
        fields({
            bottom: inch(row.bottom),
            top: inch(row.top),
            ...(row.chamfer ? { chamfer: fields({ axial: inch(row.chamfer[0]), radial: inch(row.chamfer[1]) }) } : {})
        })
    );
    const layers = measured.layers.filter((layer) => layer.faces.length).map((layer) =>
        fields({
            bottom: inch(layer.bottom),
            top: inch(layer.top),
            profile: "[" + layer.faces.flatMap((face) => face.flat()).map(sectionEntity).join(", ") + "]",
            // A sliver too thin to find a point in is left out
            points:
                "[" +
                layer.faces
                    .flatMap((face) => {
                        try {
                            return [`vector(${interiorPoint(face).map(number).join(", ")}) * inch`];
                        } catch {
                            return [];
                        }
                    })
                    .join(", ") +
                "]"
        })
    );
    return fields({
        ...common,
        clocking: degrees(measured.clocking),
        core: inch(measured.core),
        // Its bore's countersinks are cut; a hub's chamfers (facing out) are left square, as the offline evaluator fails
        // cutting some (REV-21-2019's, REV-21-3706's)
        ...(countersinks(measured).length ? { cones: "[" + countersinks(measured).map(coneSection).join(", ") + "]" } : {}),
        rows: "[" + rows.join(", ") + "]",
        layers: "[" + layers.join(", ") + "]",
        bore: boreFields(sprocket),
        top: inch(Math.max(...measured.layers.map((layer) => layer.top), ...measured.rows.map((row) => row.top))),
        bottom: inch(Math.min(...measured.layers.map((layer) => layer.bottom), ...measured.rows.map((row) => row.bottom)))
    });
}

function sprocketFields(sprocket: CatalogPart): string {
    const common = {
        name: string(sprocket.name),
        vendor: string(VENDOR_NAMES[sprocket.vendor]!),
        partNumber: string(sprocket.sku),
        material: materialOf(sprocket).constant,
        appearance: "BLACK",
        chainType: `ChainType.${sprocket.chain}`,
        teeth: String(sprocket.teeth)
    };
    if (sprocket.style === "MEASURED") return layeredFields(sprocket, common);
    const style = STYLES[sprocket.style]!;
    const measured = MEASURED.parts[sprocket.sku];
    if (measured === undefined) throw new Error(`${sprocket.sku} isn't measured: run measure (see sprocketTables.ts)`);
    const faces = [-style.thickness / 2, style.thickness / 2];
    const top = Math.max(...faces, style.hub?.top ?? -Infinity);
    const bottom = Math.min(...faces, style.hub?.bottom ?? Infinity);
    const text = measured.text;
    return fields({
        ...common,
        clocking: degrees(measured.clocking),
        thickness: inch(style.thickness),
        ...(style.chamfer ? { chamfer: fields({ axial: inch(style.chamfer[0]), radial: inch(style.chamfer[1]) }) } : {}),
        ...(sprocket.hubDiameter !== undefined ? { hub: `SPROCKET_HUBS[${string(hubName(sprocket))}]` } : {}),
        ...(style.groove && sprocket.hubDiameter !== undefined && style.hub !== undefined
            ? {
                  groove: fields({
                      top: inch(style.hub.top),
                      width: inch(style.groove[0]),
                      depth: inch(style.groove[1]),
                      reach: inch(sprocket.hubDiameter / 2 + 0.05)
                  })
              }
            : {}),
        bore: boreFields(sprocket),
        ...(measured.pockets?.length
            ? {
                  pockets:
                      "[" +
                      measured.pockets
                          .map(([name, angles]) => fields({ outline: `SPROCKET_POCKETS[${string(name)}]`, angles: "[" + angles.map(degrees).join(", ") + "]" }))
                          .join(", ") +
                      "]"
              }
            : {}),
        ...(text
            ? {
                  text: fields({
                      face: inch(text.face),
                      inner: inch(text.inner),
                      height: inch(pyRound(text.outer - text.inner, 6)),
                      letters: "[" + text.letters.map(([character, angle]) => `[${string(character)}, ${degrees(angle)}]`).join(", ") + "]"
                  })
              }
            : {}),
        top: inch(pyRound(top, 6)),
        bottom: inch(pyRound(bottom, 6))
    });
}

function outlineMap(name: string, comment: string, outlines: Record<string, EntityJson[]>): Code {
    const entries = Object.entries(outlines).map(([key, entities]) => `    ${string(key)} : ${sketchData(entities.map(fromJson), 4)}`);
    return new Code(`/** ${comment} */\nexport const ${name} = {\n${entries.join(",\n")}\n};`);
}

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    new Import("core/sketchData.fs"),
    new Import("core/bore.fs"),
    new Import("chain/chainCommon.fs"),
    SprocketVendor,
    SprocketBore,
    SprocketTeeth,
    SprocketChain,
    outlineMap(
        "SPROCKET_GLYPHS",
        "The letters WCP engraves, each 1 inch tall, its bottom on y = 0 and centered on x = 0 (from its STEP files).",
        MEASURED.glyphs
    ),
    outlineMap(
        "SPROCKET_HUBS",
        "Hubs' half sections, revolved about the axis: X along the radius and Y along the axis, through the plate.",
        Object.fromEntries(CATALOG.filter((sprocket) => sprocket.hubDiameter !== undefined).map((sprocket) => [hubName(sprocket), hubSection(sprocket)!.map((entity) => toJson(entity))]))
    ),
    outlineMap("SPROCKET_POCKETS", "WCP's plate sprockets' pockets, each with its centroid on +X (from its STEP files).", MEASURED.pockets),
    new Code(
        "/** The bores measured from a vendor's STEP file, by `SprocketBore`, as `sketchSection` draws them, in inches. */\n" +
            "export const SPROCKET_BORES = {\n" +
            Object.entries(LAYERED.bores)
                .map(([bore, outline]) => `    ${SprocketBore.get(bore)} : [${joinedLoop(outline).map(sectionEntity).join(", ")}]`)
                .join(",\n") +
            "\n};"
    ),
    new Code(
        "/** What each vendor makes, by vendor, bore, teeth and chain: each sprocket's geometry and properties (see" +
            " sprocketTables.ts). */\nexport const SPROCKETS = " +
            nested(
                SPROCKETS.items().map(([key, sprocket]): [Key, string] => [key, sprocketFields(sprocket)]),
                [SprocketVendor, SprocketBore, SprocketTeeth, SprocketChain]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/sprockets/sprocketTables.ts",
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
        vendors: SprocketVendor.values.map((id) => ({ id, name: VENDOR_NAMES[id] })),
        sprockets: SPROCKETS.items().map(([[vendor, bore, teeth, chain], sprocket]) => ({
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
