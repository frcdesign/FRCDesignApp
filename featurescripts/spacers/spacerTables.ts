/**
 * Spacers and standoffs, generated for FRCDesignApp: the round spacers which go on a screw, the threaded standoffs which
 * screws go in each end of, and the spacers a motor stands off on (see spacers.md). Run `npm run fs -- gen` after editing it. The spacers which go on a
 * shaft are shaftHardwareTables.ts's.
 *
 * Each is what its vendor's store lists. The studios ask Vendor first, then what tells its parts apart, offering only
 * what that vendor sells (`LookupTable`). Documents store configurations of these option ids once it's released: never
 * rename or remove one.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, type Key, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { discontinuedParts, productPages } from "../../fs/src/cli/stores.ts";
import { Enum, inch, mm, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId, VENDORS } from "../../fs/src/cli/vendors.ts";
import { dirname } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { type MotorSpacerShape, WCP_MOTOR_SPACERS } from "./lib/wcpMotorSpacers.ts";

const CODE_FOLDER = dirname(dirname(modulePath(import.meta.url)));
const productPage = productPages(definitionFiles(), CODE_FOLDER);
const isDiscontinued = discontinuedParts(definitionFiles(), CODE_FOLDER);

export const SpacerVendor = vendorEnum("SpacerVendor", ["WCP", "ANDYMARK", "REV", "SWYFT", "MCMASTER", "THRIFTYBOT"]);

/** By the names of robotProperties.fs's constants, the materials' names in Onshape. */
const MATERIALS = { ALUMINUM: "Aluminum - 6061", ALUMINUM_7075: "Aluminum - 7075", NYLON: "Nylon 6/6", STEEL: "Steel", BRASS: "Brass" };
export type Material = keyof typeof MATERIALS;
export const SpacerMaterial = new Enum("SpacerMaterial", ["ALUMINUM", "NYLON", "STEEL", "BRASS"], {
    ALUMINUM: "Aluminum",
    NYLON: "Nylon",
    STEEL: "Steel",
    BRASS: "Brass"
});

export interface Part {
    partNumber: string;
    name: string;
    material: Material;
    /** In inches */
    length: number;
    /** A round part's diameter, or a hex's width across its flats */
    outside: number;
    /** A spacer's hole */
    bore?: number;
    isHex?: boolean;
    /** The diameter a hex's corners are rounded to */
    roundedDiameter?: number;
    /** How deep each end of a standoff is tapped, where it isn't right through */
    threadDepth?: number;
    /** A shoulder spacer's flange, at its bottom */
    flange?: { diameter: number; thickness: number };
    /** A motor spacer's bolt circle's radius */
    boltRadius?: number;
    /** A round motor spacer's own shape */
    shape?: MotorSpacerShape;
    /** Anodized black, where aluminum is otherwise bare */
    isBlack?: boolean;
}

/** Swyft's standoffs' outside, 7 mm */
const MM_7 = 7 / 25.4;

const idOf = (value: number): string => (value === MM_7 ? "MM_7" : `IN_${String(value).replace(".", "_")}`);

/** e.g. 1/2 in, 1-1/4 in, 7 mm, or 1.313 in, with no fraction in 32nds near it */
function sizeName(value: number): string {
    if (value === MM_7) return "7 mm";
    const whole = Math.floor(value);
    const rest = value - whole;
    if (rest === 0) return `${whole} in`;
    const denominator = [2, 4, 8, 16, 32].find((each) => Number.isInteger(rest * each));
    if (denominator === undefined) return `${value} in`;
    const fraction = `${rest * denominator}/${denominator} in`;
    return whole ? `${whole}-${fraction}` : fraction;
}

/** A size its store rounds to three places, as the fraction it is. */
function exact(value: number): number {
    const nearest = Math.round(value * 32) / 32;
    return Math.abs(nearest - value) < 0.0006 ? nearest : value;
}

const sizeEnum = (name: string, sizes: readonly number[]): Enum => {
    const sorted = [...new Set(sizes)].sort((a, b) => a - b);
    return new Enum(name, sorted.map(idOf), Object.fromEntries(sorted.map((size) => [idOf(size), sizeName(size)])));
};
const inches = (value: number): string => sizeName(value).replace(" in", '"');

// Spacers

export const SpacerScrew = new Enum("SpacerScrew", ["NO_10", "QUARTER", "THREE_EIGHTHS", "HALF"], {
    NO_10: "#10",
    QUARTER: "1/4 in",
    THREE_EIGHTHS: "3/8 in",
    HALF: "1/2 in"
});
/** The least hole each takes, in inches */
const SCREWS = { HALF: 0.5, THREE_EIGHTHS: 0.375, QUARTER: 0.25, NO_10: 0.19 };
type Screw = keyof typeof SCREWS;
const screwOf = (bore: number): Screw => (Object.keys(SCREWS) as Screw[]).find((screw) => bore >= SCREWS[screw])!;

interface Spacer extends Part {
    vendor: VendorId;
    screw: Screw;
    bore: number;
}

function spacer(vendor: VendorId, partNumber: string, screw: Screw, bore: number, outside: number, length: number, material: Material): Spacer {
    const name = `${inches(length)} L x ${SpacerScrew.names![screw]!.replace(" in", '"')} ID x ${inches(outside)} OD ${SpacerMaterial.names![material]} Spacer`;
    return { vendor, screw, partNumber, name, material, length, outside, bore };
}

// Their titles in WCP's store: 0.196 in through, and 3/8 in outside but for one
const WCP_SPACERS: [length: number, partNumber: string, outside?: number][] = [
    [1 / 8, "WCP-0307"],
    [1 / 4, "WCP-0308"],
    [3 / 8, "WCP-0309"],
    [7 / 16, "WCP-0329"],
    [1 / 2, "WCP-0202"],
    [5 / 8, "WCP-0203"],
    [3 / 4, "WCP-0217"],
    [1, "WCP-0204"],
    [1 + 1 / 8, "WCP-0226"],
    [1 + 1 / 4, "WCP-0222"],
    [1 + 3 / 8, "WCP-0388"],
    [1 + 1 / 2, "WCP-0205"],
    [1 + 3 / 4, "WCP-0206"],
    [1 + 7 / 8, "WCP-0387"],
    [2, "WCP-0207"],
    [2 + 1 / 4, "WCP-0310"],
    [2 + 1 / 2, "WCP-0208"],
    [2 + 3 / 4, "WCP-0311"],
    [3, "WCP-0209"],
    [2, "WCP-0566", 1 / 2]
];

// REV's #10 Spacers page, which gives their outside but not their hole
const REV_SPACERS: [length: number, partNumber: string][] = [
    [1 / 8, "REV-21-2085"],
    [1 / 4, "REV-21-2086"],
    [3 / 8, "REV-21-2087"],
    [1 / 2, "REV-21-2088"],
    [3 / 4, "REV-21-2089"],
    [1, "REV-21-2090"],
    [1 + 1 / 8, "REV-21-2095"],
    [2, "REV-21-2092"]
];
const REV_BORE = 0.196; // TODO: assumed

// AndyMark's store titles: hole, outside, length
const ANDYMARK_SPACERS: [partNumber: string, bore: number, outside: number, length: number, material: Material][] = [
    ["am-1757", 0.192, 0.313, 0.281, "ALUMINUM"],
    ["am-2919a", 0.192, 0.313, 0.625, "ALUMINUM"],
    ["am-1503", 0.192, 0.313, 1.5, "ALUMINUM"],
    ["am-1582", 0.192, 0.313, 2, "ALUMINUM"],
    ["am-4209", 0.192, 0.375, 0.25, "ALUMINUM"],
    ["am-3876", 0.192, 0.375, 1, "ALUMINUM"],
    ["am-1601", 0.192, 0.375, 1.313, "ALUMINUM"],
    ["am-1599", 0.192, 0.375, 1.5, "ALUMINUM"],
    ["am-1600", 0.192, 0.375, 2, "ALUMINUM"],
    ["am-1759", 0.194, 0.375, 0.06, "NYLON"],
    ["am-1732", 0.194, 0.375, 0.125, "NYLON"],
    ["am-1700", 0.194, 0.375, 0.25, "NYLON"],
    ["am-1697", 0.194, 0.375, 0.5, "NYLON"],
    ["am-4107", 0.192, 0.375, 0.75, "NYLON"],
    ["am-1696", 0.194, 0.375, 1, "NYLON"],
    ["am-1769", 0.194, 0.375, 1.875, "NYLON"],
    ["am-1240", 0.192, 0.5, 0.688, "NYLON"],
    ["am-1752", 0.192, 0.625, 0.5, "NYLON"],
    ["am-1726", 0.192, 0.375, 0.125, "STEEL"],
    ["am-1758", 0.192, 0.313, 0.5, "STEEL"],
    ["am-0701a", 0.192, 0.25, 1.746, "BRASS"],
    ["am-1519", 0.375, 0.5, 0.32, "NYLON"],
    ["am-1611", 0.375, 0.5, 0.688, "NYLON"],
    ["am-3713", 0.375, 0.438, 0.875, "BRASS"],
    ["am-3551", 0.5, 0.625, 0.625, "NYLON"],
    ["am-3424", 0.257, 0.313, 0.25, "ALUMINUM"],
    ["am-1747", 0.252, 0.375, 0.5, "ALUMINUM"],
    ["am-1571", 0.257, 0.375, 1.875, "ALUMINUM"],
    ["am-3944", 0.257, 0.5, 1.125, "ALUMINUM"],
    ["am-3720", 0.257, 0.625, 0.5, "ALUMINUM"]
];

/** Its shoulder spacer's page */
const SHOULDER = { partNumber: "am-1519", flange: { diameter: 0.75, thickness: 0.125 } };

// McMaster-Carr's, as FRCDesignLib has them: 0.192 in through, 3/8 in outside
const MCMASTER_SPACERS: [length: number, partNumber: string][] = [
    [1 / 16, "92510A392"],
    [3 / 32, "92510A559"],
    [1 / 8, "92510A640"],
    [5 / 32, "92510A257"],
    [3 / 16, "92510A641"],
    [7 / 32, "92510A261"],
    [1 / 4, "92510A642"],
    [9 / 32, "92510A265"],
    [5 / 16, "92510A643"],
    [11 / 32, "92510A269"],
    [3 / 8, "92510A644"],
    [13 / 32, "92510A273"],
    [7 / 16, "92510A277"],
    [15 / 32, "92510A281"],
    [1 / 2, "92510A645"],
    [9 / 16, "92510A285"],
    [5 / 8, "92510A646"],
    [11 / 16, "92510A289"],
    [3 / 4, "92510A647"],
    [13 / 16, "92510A293"],
    [7 / 8, "92510A648"],
    [15 / 16, "92511A004"],
    [1, "92510A649"],
    [1 + 1 / 8, "92511A008"],
    [1 + 3 / 16, "92511A012"],
    [1 + 1 / 4, "92510A650"],
    [1 + 5 / 16, "92511A016"],
    [1 + 3 / 8, "92511A020"],
    [1 + 7 / 16, "92511A024"],
    [1 + 1 / 2, "92510A651"],
    [1 + 5 / 8, "92510A672"],
    [1 + 3 / 4, "92511A028"],
    [1 + 7 / 8, "92510A673"],
    [2, "92511A032"],
    [2 + 1 / 4, "92510A434"],
    [2 + 1 / 2, "92510A438"],
    [2 + 3 / 4, "92510A572"],
    [3, "92510A573"]
];

const SPACER_LIST: Spacer[] = [
    ...WCP_SPACERS.map(([length, partNumber, outside = 3 / 8]) => spacer("WCP", partNumber, "NO_10", 0.196, outside, length, "ALUMINUM")),
    ...ANDYMARK_SPACERS.map(([partNumber, bore, outside, length, material]) =>
        ({
            ...spacer("ANDYMARK", partNumber, screwOf(bore), bore, exact(outside), exact(length), material),
            ...(partNumber === SHOULDER.partNumber ? { flange: SHOULDER.flange } : {})
        })
    ),
    ...REV_SPACERS.map(([length, partNumber]) => spacer("REV", partNumber, "NO_10", REV_BORE, 3 / 8, length, "NYLON")),
    ...MCMASTER_SPACERS.map(([length, partNumber]) => spacer("MCMASTER", partNumber, "NO_10", 0.192, 3 / 8, length, "ALUMINUM"))
];
export const ScrewSpacerOutside = sizeEnum("ScrewSpacerOutside", SPACER_LIST.map(({ outside }) => outside));
export const ScrewSpacerLength = sizeEnum("ScrewSpacerLength", SPACER_LIST.map(({ length }) => length));

// Standoffs

export const StandoffShape = new Enum("StandoffShape", ["HEX", "ROUND"], { HEX: "Hex", ROUND: "Round" });

interface Standoff extends Part {
    vendor: VendorId;
    isHex: boolean;
}

/** How deep WCP taps each end: CTRE's page for WCP-0573 says at least this, and that they don't meet. */
const WCP_THREAD_DEPTH = 0.75; // TODO: assumed for the 3/8 in ones

function standoff(vendor: VendorId, partNumber: string, length: number, outside: number, isHex = true): Standoff {
    return {
        vendor,
        partNumber,
        name: `${inches(length)} L x #10-32 x ${inches(outside)} ${isHex ? "Hex" : "OD"} Aluminum Standoff`,
        material: "ALUMINUM",
        length,
        outside,
        isHex,
        ...(vendor === "WCP" ? { threadDepth: WCP_THREAD_DEPTH } : {})
    };
}

const REV_STANDOFFS: [length: number, partNumber: string][] = [
    [0.75, "REV-21-2062"],
    [1, "REV-21-2063"],
    [1.25, "REV-21-2065"],
    [1.5, "REV-21-2066"],
    [1.75, "REV-21-2067"],
    [2, "REV-21-2068"],
    [2.25, "REV-21-2069"],
    [2.5, "REV-21-2070"],
    [2.75, "REV-21-2071"],
    [3, "REV-21-2072"],
    [4, "REV-21-2073"],
    [5, "REV-21-2074"],
    [6, "REV-21-2075"],
    [8, "REV-21-2553"]
];

// Its 1/2 in rounded hex shafts, their ends tapped
const REV_SHAFTS: [length: number, partNumber: string][] = [
    [1, "REV-21-2809"],
    [1.5, "REV-21-2810"],
    [2, "REV-21-2811"],
    [2.5, "REV-21-2812"],
    [3, "REV-21-2813"],
    [4, "REV-21-2815"],
    [5, "REV-21-2817"],
    [6, "REV-21-2819"],
    [7, "REV-21-2821"],
    [8, "REV-21-2823"],
    [10, "REV-21-2824"],
    [12, "REV-21-2825"]
];

// Its drawing: 7 mm round, and at least 3/8 in of thread in each end, but right through the shortest
const SWYFT_STANDOFFS = [0.75, 1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4].map((length): Standoff => ({
    ...standoff("SWYFT", `SR-STANDOFF-1032-${String(Math.floor(length * 10)).padStart(2, "0")}`, length, MM_7, false),
    name: `${inches(length)} L x #10-32 x 7mm OD Aluminum Standoff`,
    isBlack: true,
    ...(length === 0.75 ? {} : { threadDepth: 3 / 8 })
}));

// McMaster-Carr's, as FRCDesignLib has them: tapped right through up to 1 in long, and past it 1/2 in from each end
const MCMASTER_STANDOFFS: [length: number, partNumber: string][] = [
    [1 / 8, "91780A652"],
    [3 / 16, "91780A670"],
    [1 / 4, "91780A272"],
    [5 / 16, "91780A653"],
    [3 / 8, "91780A280"],
    [7 / 16, "91780A654"],
    [1 / 2, "91780A284"],
    [9 / 16, "91780A655"],
    [5 / 8, "91780A288"],
    [11 / 16, "91780A656"],
    [3 / 4, "91780A292"],
    [13 / 16, "91780A598"],
    [7 / 8, "91780A599"],
    [15 / 16, "91780A657"],
    [1, "91780A300"],
    [1 + 1 / 8, "91780A600"],
    [1 + 1 / 4, "91780A304"],
    [1 + 3 / 8, "91780A601"],
    [1 + 1 / 2, "91780A308"],
    [1 + 5 / 8, "91780A602"],
    [1 + 3 / 4, "91780A658"],
    [1 + 7 / 8, "91780A603"],
    [2, "91780A343"],
    [2 + 1 / 4, "91780A659"],
    [2 + 1 / 2, "91780A078"],
    [2 + 3 / 4, "91780A660"],
    [3, "91780A082"],
    [3 + 1 / 2, "91780A086"],
    [4, "91780A090"],
    [4 + 1 / 2, "91780A661"],
    [5, "91780A662"],
    [5 + 1 / 2, "91780A564"],
    [6, "91780A094"]
];

// Its 1/4 in ones, tapped the same. TODO: assumed: FRCDesignLib gives 93330A474 for both 3/4 in and 1/8 in round, taken as 3/4 in
const MCMASTER_QUARTER_HEXES: [length: number, partNumber: string][] = [
    [1 / 8, "91780A181"],
    [5 / 32, "91780A410"],
    [3 / 16, "91780A182"],
    [7 / 32, "91780A414"],
    [1 / 4, "91780A183"],
    [9 / 32, "91780A418"],
    [5 / 16, "91780A152"],
    [11 / 32, "91780A422"],
    [3 / 8, "91780A184"],
    [13 / 32, "91780A426"],
    [7 / 16, "91780A430"],
    [15 / 32, "91780A434"],
    [1 / 2, "91780A185"],
    [5 / 8, "91780A186"],
    [3 / 4, "91780A187"],
    [7 / 8, "91780A409"],
    [1, "91780A188"],
    [1 + 1 / 4, "91780A189"],
    [1 + 1 / 2, "91780A190"],
    [2, "91780A176"],
    [2 + 1 / 4, "91780A044"],
    [2 + 1 / 2, "91780A048"],
    [3, "91780A052"],
    [3 + 1 / 2, "91780A056"],
    [4, "91780A060"]
];
const MCMASTER_QUARTER_ROUNDS: [length: number, partNumber: string][] = [
    [5 / 32, "93330A494"],
    [3 / 16, "93330A490"],
    [7 / 32, "93330A498"],
    [1 / 4, "93330A405"],
    [9 / 32, "93330A502"],
    [5 / 16, "93330A466"],
    [11 / 32, "93330A506"],
    [3 / 8, "93330A467"],
    [13 / 32, "93330A510"],
    [7 / 16, "93330A514"],
    [15 / 32, "93330A518"],
    [1 / 2, "93330A468"],
    [9 / 16, "93330A574"],
    [5 / 8, "93330A469"],
    [3 / 4, "93330A474"],
    [7 / 8, "93330A475"],
    [1, "93330A476"],
    [1 + 1 / 4, "93330A491"],
    [1 + 1 / 2, "93330A492"],
    [2, "93330A493"],
    [2 + 1 / 2, "93330A534"],
    [3, "93330A544"],
    [3 + 1 / 2, "93330A554"],
    [4, "93330A564"]
];

function mcmasterStandoffs(sizes: [length: number, partNumber: string][], outside: number, isHex: boolean): Standoff[] {
    return sizes.map(([length, partNumber]) => ({ ...standoff("MCMASTER", partNumber, length, outside, isHex), ...(length > 1 ? { threadDepth: 1 / 2 } : {}) }));
}

const STANDOFF_LIST: Standoff[] = [
    ...["WCP-0230", "WCP-0312", "WCP-0313", "WCP-0314", "WCP-0315", "WCP-0316", "WCP-0317"].map((partNumber, index) =>
        standoff("WCP", partNumber, index + 2, 3 / 8)
    ),
    standoff("WCP", "WCP-0599", 2.5, 1 / 2),
    standoff("WCP", "WCP-0575", 3.5, 1 / 2),
    standoff("WCP", "WCP-0506", 4, 1 / 2),
    standoff("WCP", "WCP-0573", 4.5, 1 / 2),
    standoff("ANDYMARK", "am-1547", 1.5, 1 / 4),
    standoff("ANDYMARK", "am-1428", 2, 5 / 16),
    // Their titles say Dia., where the hex ones' say Hex
    standoff("ANDYMARK", "am-1613", 0.875, 5 / 16, false), // TODO: assumed round
    standoff("ANDYMARK", "am-1701", 1, 3 / 8, false), // TODO: assumed round
    standoff("ANDYMARK", "am-1702", 2, 3 / 8, false), // TODO: assumed round
    standoff("ANDYMARK", "am-1704", 4, 3 / 8, false), // TODO: assumed round
    ...REV_STANDOFFS.map(([length, partNumber]) => standoff("REV", partNumber, length, 3 / 8)),
    ...REV_SHAFTS.map(
        ([length, partNumber]): Standoff => ({ ...standoff("REV", partNumber, length, 1 / 2), material: "ALUMINUM_7075", roundedDiameter: 13.75 / 25.4 })
    ),
    ...SWYFT_STANDOFFS,
    ...mcmasterStandoffs(MCMASTER_STANDOFFS, 3 / 8, true),
    ...mcmasterStandoffs(MCMASTER_QUARTER_HEXES, 1 / 4, true),
    ...mcmasterStandoffs(MCMASTER_QUARTER_ROUNDS, 1 / 4, false)
];
export const StandoffOutside = sizeEnum("StandoffOutside", STANDOFF_LIST.map(({ outside }) => outside));
export const StandoffLength = sizeEnum("StandoffLength", STANDOFF_LIST.map(({ length }) => length));

// Motor spacers, measured from their STEP files: The Thrifty Bot's half rings on 1/8 in plates, and WCP's round ones

export const MotorSpacerPattern = new Enum("MotorSpacerPattern", ["CIRCLE_2", "KRAKEN_X44", "BOTH"], {
    CIRCLE_2: "2 in (Kraken X60)",
    KRAKEN_X44: "1.375 in (Kraken X44)",
    BOTH: "2 in and 1.375 in"
});

interface MotorSpacer extends Part {
    vendor: VendorId;
    pattern: string;
}
const halfRing = (partNumber: string, name: string, pattern: string, length: number, boltCircle: number): MotorSpacer => ({
    vendor: "THRIFTYBOT",
    pattern,
    partNumber,
    name,
    material: "ALUMINUM",
    length,
    outside: boltCircle + 5 / 16,
    boltRadius: boltCircle / 2,
    bore: 0.196
});
const round = (partNumber: string, name: string, pattern: string, length: number, outside: number, shape: MotorSpacerShape): MotorSpacer => ({
    vendor: "WCP",
    pattern,
    partNumber,
    name,
    material: "ALUMINUM",
    length,
    outside,
    bore: 0.196,
    isBlack: true,
    shape
});
const MOTOR_SPACERS: MotorSpacer[] = [
    halfRing("TTB-0286", "Billet Motor Spacer for SDS MK4 Modules", "CIRCLE_2", 1.125, 2),
    halfRing("TTB-0293", "Billet Motor Spacer for Kraken X44 Motor", "KRAKEN_X44", 1, 1.375),
    round("WCP-1465", '1/4" Motor Spacer (Kraken X60)', "CIRCLE_2", 1 / 4, 2.3622, WCP_MOTOR_SPACERS.X60_QUARTER),
    round("WCP-1462", '1/2" Motor Spacer (Kraken X60)', "CIRCLE_2", 1 / 2, 2.3622, WCP_MOTOR_SPACERS.X60_HALF),
    round("WCP-1733", '5/8" Motor Spacer (Kraken X60 / X44)', "BOTH", 5 / 8, 2.3622, WCP_MOTOR_SPACERS.X60_X44),
    round("WCP-2082", '1/4" Motor Spacer (Kraken X44)', "KRAKEN_X44", 1 / 4, 1.7323, WCP_MOTOR_SPACERS.X44_QUARTER),
    round("WCP-2083", '1/2" Motor Spacer (Kraken X44)', "KRAKEN_X44", 1 / 2, 1.7323, WCP_MOTOR_SPACERS.X44_HALF)
];
export const MotorSpacerLength = sizeEnum("MotorSpacerLength", MOTOR_SPACERS.map(({ length }) => length));

for (const { vendor, partNumber } of [...SPACER_LIST, ...STANDOFF_LIST, ...MOTOR_SPACERS]) {
    if (isDiscontinued(vendor, partNumber)) throw new Error(`${partNumber} is discontinued`);
}

// Studios

const table = <T extends Part>(parts: readonly T[], key: (part: T) => Key): KeyMap<Key, Part> => {
    const made = new KeyMap<Key, Part>(keyOf, parts.map((part): [Key, Part] => [key(part), part]));
    if (made.keys().length !== parts.length) throw new Error("Two parts have the same choices");
    return made;
};

interface StudioSpec {
    feature: string;
    tab: string;
    parts: KeyMap<Key, Part>;
    /** Each choice's label, enum and default, in the order of the parts' keys. */
    inputs: Readonly<Record<string, readonly [string, Enum, string]>>;
}

const SPECS: Record<string, StudioSpec> = {
    spacer: {
        feature: "librarySpacer",
        tab: "Spacer",
        parts: table(SPACER_LIST, ({ vendor, screw, material, outside, length }) => [vendor, screw, material, idOf(outside), idOf(length)]),
        inputs: {
            vendor: ["Vendor", SpacerVendor, "WCP"],
            screw: ["Screw", SpacerScrew, "NO_10"],
            material: ["Material", SpacerMaterial, "ALUMINUM"],
            outside: ["Outside", ScrewSpacerOutside, idOf(3 / 8)],
            length: ["Length", ScrewSpacerLength, idOf(1)]
        }
    },
    standoff: {
        feature: "libraryStandoff",
        tab: "Standoff",
        parts: table(STANDOFF_LIST, ({ vendor, isHex, outside, length }) => [vendor, isHex ? "HEX" : "ROUND", idOf(outside), idOf(length)]),
        inputs: {
            vendor: ["Vendor", SpacerVendor, "WCP"],
            shape: ["Shape", StandoffShape, "HEX"],
            outside: ["Outside", StandoffOutside, idOf(3 / 8)],
            length: ["Length", StandoffLength, idOf(2)]
        }
    },
    motorSpacer: {
        feature: "libraryMotorSpacer",
        tab: "Motor spacer",
        parts: table(MOTOR_SPACERS, ({ vendor, pattern, length }) => [vendor, pattern, idOf(length)]),
        inputs: {
            vendor: ["Vendor", SpacerVendor, "WCP"],
            boltCircle: ["Bolt circle", MotorSpacerPattern, "CIRCLE_2"],
            length: ["Length", MotorSpacerLength, idOf(1 / 4)]
        }
    }
};
const LOOKUPS = Object.fromEntries(
    Object.entries(SPECS).map(([name, { inputs, parts }]) => [name, new LookupTable(Object.keys(inputs), parts.keys())])
);

export const STUDIOS: Record<string, ConfiguredStudio> = Object.fromEntries(
    Object.entries(SPECS).map(([name, { feature, tab, inputs }]) => [
        name,
        new ConfiguredStudio({
            name,
            feature,
            tab,
            inputs: Object.entries(inputs).map(([id, [label, enumeration, fallback]]) =>
                LOOKUPS[name]!.input(listInput({ id, name: label, enumeration, default: fallback }))
            ),
            mateConnector: "mateConnector",
            topMateConnector: "topMateConnector",
            bottomMateConnector: "bottomMateConnector"
        })
    ])
);

function propertiesOf([vendor]: Key, { partNumber, name }: Part): { name: string; vendor: string; partNumber: string; url: string } {
    const url = vendor === "MCMASTER" ? `https://www.mcmaster.com/${partNumber}/` : productPage(vendor!, partNumber);
    if (url === undefined) throw new Error(`${vendor}'s store has no page for ${partNumber}`);
    return { name, vendor: VENDORS[vendor as VendorId].company, partNumber, url };
}

/** One configuration of a studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly part: Part
    ) {}

    get name(): string {
        return this.part.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, { ...propertiesOf(this.key, this.part), material: MATERIALS[this.part.material] });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = Object.fromEntries(
    Object.entries(SPECS).map(([name, { parts }]) => [
        name,
        new KeyMap(
            keyOf,
            parts.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUPS[name]!.shown(key), key, part)])
        )
    ])
);

// Where each studio was last released: `fs release spacers` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const numbers = (value: unknown): string => (Array.isArray(value) ? `[${value.map(numbers).join(", ")}]` : String(value));
const shapeFields = ({ profile, outline, pockets, holes }: MotorSpacerShape): string =>
    fsFields({
        profile: numbers(profile),
        ...(outline === undefined ? {} : { outline: fsFields({ loop: numbers(outline.loop), bore: String(outline.bore) }) }),
        pockets: `[${pockets.map(({ loop, from, to, turns }) => fsFields({ from: String(from), to: String(to), turns: numbers(turns), loop: numbers(loop) })).join(", ")}]`,
        holes: numbers(holes)
    });

function partFields(key: Key, part: Part): string {
    const { name, vendor, partNumber, url } = propertiesOf(key, part);
    const { length, outside, bore, flange, roundedDiameter, threadDepth, boltRadius, shape, isBlack, material } = part;
    return fsFields({
        length: inch(length),
        outside: outside === MM_7 ? mm(7) : inch(outside),
        ...(bore === undefined ? {} : { bore: inch(bore) }),
        ...(flange === undefined ? {} : { flange: fsFields({ diameter: inch(flange.diameter), thickness: inch(flange.thickness) }) }),
        ...(roundedDiameter === undefined ? {} : { roundedDiameter: mm(13.75) }),
        ...(threadDepth === undefined ? {} : { threadDepth: inch(threadDepth) }),
        ...(boltRadius === undefined ? {} : { boltRadius: inch(boltRadius) }),
        ...(shape === undefined ? {} : { shape: shapeFields(shape) }),
        ...(isBlack ? { isBlack: "true" } : {}),
        material: string(material),
        url: string(url),
        name: string(name),
        vendor: string(vendor),
        partNumber: string(partNumber)
    });
}

function partsTable(constant: string, doc: string, name: string): Code {
    const { parts, inputs } = SPECS[name]!;
    const entries = parts.items().map(([key, part]): [Key, string] => [key, partFields(key, part)]);
    const enums = Object.values(inputs).map(([, enumeration]) => enumeration);
    return new Code(`/** ${doc} */\nexport const ${constant} = ${nested(entries, enums)};`);
}

export const CONTENTS = [
    SpacerVendor,
    SpacerMaterial,
    SpacerScrew,
    ScrewSpacerOutside,
    ScrewSpacerLength,
    StandoffShape,
    StandoffOutside,
    StandoffLength,
    MotorSpacerPattern,
    MotorSpacerLength,
    partsTable("SPACERS", "The spacers each vendor sells, by the spacer feature's parameters in order.", "spacer"),
    partsTable("STANDOFFS", "The standoffs each vendor sells, by the standoff feature's parameters in order.", "standoff"),
    partsTable("MOTOR_SPACERS", "The motor spacers each vendor sells, by the motor spacer feature's parameters in order.", "motorSpacer")
];

// FRCDesign's manifest

export const EXPORTS = {
    "spacers.gen.json":
        jsonDumps(
            {
                source: "featurescripts/spacers/spacerTables.ts",
                studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
                vendors: vendorsManifest(SpacerVendor)
            },
            2
        ) + "\n"
};
