/**
 * Shaft hardware, generated for FRCDesignApp: the hubs, stub shafts, shaft collars, spacers and blocks that go on or in
 * a shaft, from their vendors' drawings, CAD and product pages (see shaftHardware.md). Its spacers are for every shaft;
 * the rest is so far what WCP sells for HXL, its 1-1/8 in. hex tube.
 *
 * Every studio asks Vendor first, then what tells its parts apart, offering only what that vendor sells
 * (`LookupTable`).
 *
 * They're three part sets, since FRCDesignLib keeps them in three documents: this one's, and those of
 * rollerHardwareTables.ts and shaftSpacerTables.ts.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { fsFields, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, inch, mm, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, VENDORS } from "../../fs/src/cli/vendors.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { basename, dirname } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { ADAPTERS as PRINT_ADAPTERS } from "../released/printAdapter/printAdapterProfiles.ts";

export const ShaftHardwareVendor = vendorEnum("ShaftHardwareVendor", ["WCP", "ANDYMARK", "REV", "THRIFTYBOT", "SWYFT", "LAI"]);

export const HubType = new Enum("HubType", ["MOTIONX", "BOLT_CIRCLE", "THIN_BOLT_CIRCLE", "MAX_HUB", "STRUCTURAL_MAX_HUB", "DOUBLE_MAX_HUB", "END_CAP", "RATCHET_PLATE"], {
    MOTIONX: "MotionX hub",
    BOLT_CIRCLE: "Bolt circle hub",
    THIN_BOLT_CIRCLE: "Thin bolt circle hub",
    MAX_HUB: "MAXHub",
    STRUCTURAL_MAX_HUB: "Structural MAXHub",
    DOUBLE_MAX_HUB: "Double-sided MAXHub",
    END_CAP: "Endcap",
    RATCHET_PLATE: "Ratchet plate"
});
export const RollerHubType = new Enum("RollerHubType", ["ROLLER", "STUB_ROLLER", "ROLLER_SLEEVE"], {
    ROLLER: "Roller hub",
    STUB_ROLLER: "Stub roller hub",
    ROLLER_SLEEVE: "Roller sleeve"
});
export const HubMaterial = new Enum("HubMaterial", ["ALUMINUM", "PLASTIC", "SLS"], {
    ALUMINUM: "Aluminum",
    PLASTIC: "Plastic",
    SLS: "SLS plastic"
});
export const HubBore = new Enum("HubBore", ["HEX_1_2", "HEX_3_8", "KEY_8MM", "HXL", "ROUND_0_159", "ROUND_1_2", "ROUND_7_8", "ROUND_1", "ROUND_1_1_8", "NONE"], {
    HEX_1_2: "1/2 in hex",
    HEX_3_8: "3/8 in hex",
    KEY_8MM: "8 mm keyed",
    HXL: "HXL",
    ROUND_0_159: "0.159 in round",
    ROUND_1_2: "1/2 in round",
    ROUND_7_8: "7/8 in bearing",
    ROUND_1: "1 in bearing",
    ROUND_1_1_8: "1-1/8 in bearing",
    NONE: "None"
});
export const HubOutside = new Enum("HubOutside", ["HXL", "SPLINE_XL", "MAX_SPLINE", "HEX_1", "HEX_1_1_16", "ROUND_7_8", "ROUND_1_1_8", "ROUND_1_3_8", "ROUND_1_1_2", "NONE"], {
    HXL: "HXL",
    SPLINE_XL: "SplineXL",
    MAX_SPLINE: "MAXSpline",
    HEX_1: "1 in hex",
    HEX_1_1_16: "1-1/16 in hex",
    ROUND_7_8: "7/8 in round",
    ROUND_1_1_8: "1-1/8 in round",
    ROUND_1_3_8: "1-3/8 in round",
    ROUND_1_1_2: "1-1/2 in round",
    NONE: "None"
});
export const HubEnd = new Enum("HubEnd", ["FLANGE", "HXL", "PULLEY_20T", "PULLEY_24T"], {
    FLANGE: "Flange",
    HXL: "HXL",
    PULLEY_20T: "20t pulley (HTD 5mm)",
    PULLEY_24T: "24t pulley (HTD 5mm)"
});
export const HubHoles = new Enum("HubHoles", ["TAPPED", "CLEARANCE", "CLEARANCE_8", "NONE"], {
    TAPPED: "#10-32 tapped",
    CLEARANCE: "#10 clearance",
    CLEARANCE_8: "#8 clearance",
    NONE: "None"
});
export const StubShaftDiameter = new Enum("StubShaftDiameter", ["IN_1_2", "IN_3_8"], { IN_1_2: "1/2 in", IN_3_8: "3/8 in" });
export const StubShaftLength = new Enum("StubShaftLength", ["IN_1_3_4", "IN_2_1_4", "IN_2_3_4"], {
    IN_1_3_4: "1-3/4 in",
    IN_2_1_4: "2-1/4 in",
    IN_2_3_4: "2-3/4 in"
});
export const AdapterBore = new Enum("AdapterBore", ["SPLINE_XS", "KEY_8MM", "FALCON", "HEX_3_8", "HEX_7MM"], {
    SPLINE_XS: "SplineXS",
    KEY_8MM: "8 mm keyed",
    FALCON: "Falcon spline",
    HEX_3_8: "3/8 in hex",
    HEX_7MM: "7 mm hex"
});
export const AdapterLength = new Enum("AdapterLength", ["IN_1_2", "MM_20", "IN_1"], { IN_1_2: "1/2 in", MM_20: "20 mm", IN_1: "1 in" });
export const PrintInsertBore = new Enum("PrintInsertBore", ["HEX_1_2", "HEX_3_8", "HEX_7MM", "SPLINE_XS", "KEY_8MM"], {
    HEX_1_2: "1/2 in hex",
    HEX_3_8: "3/8 in hex",
    HEX_7MM: "7 mm hex",
    SPLINE_XS: "SplineXS",
    KEY_8MM: "8 mm keyed"
});
export const CollarBore = new Enum("CollarBore", ["HEX_1_2", "HEX_3_8", "ROUND_1_2", "ROUND_3_8", "ROUND_8MM", "SPLINE_XS", "MAX_SPLINE", "HXL"], {
    HEX_1_2: "1/2 in hex",
    HEX_3_8: "3/8 in hex",
    ROUND_1_2: "1/2 in round",
    ROUND_3_8: "3/8 in round",
    ROUND_8MM: "8 mm round",
    SPLINE_XS: "SplineXS",
    MAX_SPLINE: "MAXSpline",
    HXL: "HXL"
});
export const CollarOutside = new Enum(
    "CollarOutside",
    ["OD_0_52", "OD_0_55", "OD_0_709", "OD_0_84", "OD_0_87", "OD_22MM", "OD_7_8", "OD_1", "OD_1_1", "OD_1_1_8", "OD_1_1_4", "OD_1_3_8", "OD_1_7_8", "OD_2", "OD_2_1_2", "OD_2_5_8"],
    {
        OD_0_52: "0.52 in",
        OD_0_55: "0.55 in",
        OD_0_709: "0.709 in",
        OD_0_84: "0.84 in",
        OD_0_87: "0.87 in",
        OD_22MM: "22 mm",
        OD_7_8: "7/8 in",
        OD_1: "1 in",
        OD_1_1: "1.1 in",
        OD_1_1_8: "1-1/8 in",
        OD_1_1_4: "1-1/4 in",
        OD_1_3_8: "1-3/8 in",
        OD_1_7_8: "1-7/8 in",
        OD_2: "2 in",
        OD_2_1_2: "2-1/2 in",
        OD_2_5_8: "2-5/8 in"
    }
);
export const CollarType = new Enum("CollarType", ["ONE_PIECE", "SPLIT", "BALANCED", "SET_SCREW"], {
    ONE_PIECE: "One piece",
    SPLIT: "Split",
    BALANCED: "Balanced split",
    SET_SCREW: "Set screw"
});
export const SpacerBore = new Enum("SpacerBore", ["HEX_1_2", "HEX_3_8", "ROUND_8MM", "SPLINE_XS", "MAX_SPLINE", "HXL"], {
    HEX_1_2: "1/2 in hex",
    HEX_3_8: "3/8 in hex",
    ROUND_8MM: "8 mm round",
    SPLINE_XS: "SplineXS",
    MAX_SPLINE: "MAXSpline",
    HXL: "HXL"
});
export const SpacerOutside = new Enum(
    "SpacerOutside",
    ["OD_0_56", "OD_15MM", "OD_5_8", "OD_0_72", "OD_3_4", "OD_0_76", "OD_0_787", "OD_35MM", "OD_1_1_2", "OD_2_1_2"],
    {
        OD_0_56: "0.56 in",
        OD_15MM: "15 mm",
        OD_5_8: "5/8 in",
        OD_0_72: "0.72 in",
        OD_3_4: "3/4 in",
        OD_0_76: "0.76 in",
        OD_0_787: "0.787 in",
        OD_35MM: "35 mm",
        OD_1_1_2: "1-1/2 in",
        OD_2_1_2: "2-1/2 in"
    }
);
export const SpacerWidth = new Enum(
    "SpacerWidth",
    ["IN_1_32", "MM_1_5", "IN_1_16", "IN_0_1", "IN_1_8", "IN_3_16", "IN_1_4", "IN_3_8", "IN_1_2", "IN_1", "IN_2"],
    {
        IN_1_32: "1/32 in",
        MM_1_5: "1.5 mm",
        IN_1_16: "1/16 in",
        IN_0_1: "0.1 in",
        IN_1_8: "1/8 in",
        IN_3_16: "3/16 in",
        IN_1_4: "1/4 in",
        IN_3_8: "3/8 in",
        IN_1_2: "1/2 in",
        IN_1: "1 in",
        IN_2: "2 in"
    }
);
export const ShaftBlockType = new Enum("ShaftBlockType", ["MOTION_BLOCK", "TUBE_MOUNT", "BEARING_BLOCK_1X1", "BEARING_BLOCK_2X1"], {
    MOTION_BLOCK: "Motion block",
    TUBE_MOUNT: "Box tube mount",
    BEARING_BLOCK_1X1: "1x1 bearing block",
    BEARING_BLOCK_2X1: "2x1 bearing block"
});
export const ShaftBlockBore = new Enum("ShaftBlockBore", ["HXL", "MAX_SPLINE"], { HXL: "HXL", MAX_SPLINE: "MAXSpline" });
export const CouplerBore = new Enum("CouplerBore", ["HEX_1_2", "HEX_3_8", "ROUND_1_4"], {
    HEX_1_2: "1/2 in hex",
    HEX_3_8: "3/8 in hex",
    ROUND_1_4: "1/4 in round"
});

export type Material = "ALUMINUM" | "ALUMINUM_7075" | "SLS_PLASTIC" | "ACETAL" | "POLYCARBONATE" | "STAINLESS_STEEL" | "STEEL" | "NYLON";
/** `core/robotProperties.fs`'s names. */
const MATERIAL_NAMES: Record<Material, string> = {
    ALUMINUM: "Aluminum - 6061",
    ALUMINUM_7075: "Aluminum - 7075",
    SLS_PLASTIC: "Plastic - SLS",
    ACETAL: "Acetal",
    POLYCARBONATE: "Polycarbonate",
    STAINLESS_STEEL: "Stainless Steel",
    STEEL: "Steel",
    NYLON: "Nylon 6/6"
};

/** Holes along a part's axis, #10 unless it says: the diameter of the circle they're on, and where on it, in degrees. */
export interface Holes {
    circle: number;
    angles: readonly number[];
    tapped: boolean;
    size?: "#8";
}

/** A cylinder about a part's axis: its diameter, and where it starts and ends. */
type Step = readonly [diameter: number, from: number, to: number];

/** One part: its properties, its dimensions in inches (`teeth` a count), and where its material's density is wrong for it, its mass in grams. */
export interface Part {
    partNumber: string;
    name: string;
    material: Material;
    dimensions: Readonly<Record<string, number>>;
    /** The constant its outline is, in printAdapterProfiles.gen.fs */
    profile?: string;
    holes?: readonly Holes[];
    /** What a hub is joined from beside its flange, and what's cut out of it beside its bore */
    steps?: readonly Step[];
    seats?: readonly Step[];
    /** How far along a coupler its rows of screws are, and which way they face */
    screwRows?: readonly number[];
    screwsFace?: "ONE_SIDE" | "BY_SIDE" | "BY_END";
    /** Whether a collar's hex bore has its corners on Y, for its gap to cross its flats */
    boreTurned?: boolean;
    /** Uncoated, where aluminum is otherwise black */
    silver?: boolean;
    mass?: number;
}

/** (vendor, ...the studio's other choices) */
export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");
const table = (entries: [Key, Part][]): KeyMap<Key, Part> => new KeyMap<Key, Part>(keyOf, entries);

// The MotionX pattern's holes that WCP's HXL parts share: three on each side of the HXL's corners
const MOTIONX_ANGLES = [60, 90, 120, 240, 270, 300];
/** ...and all of them, beside the slots at the other four. */
const MOTIONX_HOLES = { circle: 2, angles: [0, ...MOTIONX_ANGLES, 180] };

/** A MotionX hub: a 2-1/2 in. flange, and a boss 1/2 in. long (Web-HexTube MotionX Hubs.pdf). */
function motionXHub(partNumber: string, name: string, width: number, tapped: boolean, bore?: number): Part {
    return {
        partNumber,
        name: `${name} MotionX Hub (Aluminum, #10-32 ${tapped ? "Tapped" : "Clearance"})`,
        material: "ALUMINUM_7075",
        dimensions: { ...(bore ? { bore } : {}), flangeDiameter: 2.5, flangeWidth: width, length: 0.5, slotWidth: 0.214 },
        holes: [{ ...MOTIONX_HOLES, tapped }]
    };
}

/**
 * A MotionX hub whose boss is 3/8 in. long, SplineXL or round (WCP's STEP files). Its clearance holes but those on Y are
 * slots, reaching in to the smaller circle.
 */
function splineXLHub(partNumber: string, name: string, tapped: boolean, dimensions: Record<string, number>): Part {
    const hub = motionXHub(partNumber, name, tapped ? 0.25 : 0.125, tapped);
    const slots: Record<string, number> = tapped ? {} : { slotCircle: 1.875, slotEnd: 0.17 };
    return { ...hub, dimensions: { ...hub.dimensions, length: 0.375, slotWidth: 0.196, ...slots, ...dimensions } };
}

/** A roller hub's flange, and its raised ring which a bearing's inner race sits on (Web-WCP-2095.pdf, Web-WCP-2097.pdf). */
const ROLLER_HUB = { bore: 0.502, flangeWidth: 0.062, length: 0.438, ringInside: 0.63, ringOutside: 0.75, ringHeight: 0.063 };
/** Where WCP names only "aluminum", or nothing, it's taken as 6061. */
const ROLLER_ALUMINUM: Material = "ALUMINUM"; // TODO: assumed

/**
 * What WCP's stub roller hubs share: their WCP-0777 bearings, one near each end, and the snap ring groove outside the
 * lower one (their STEP files).
 */
const STUB_HUB = {
    flangeDiameter: 1.375,
    length: 1,
    bore: 0.5,
    bearingDiameter: 0.875,
    bearingWidth: 0.281,
    lowerPocketDepth: 0.38,
    upperPocketDepth: 0.3213,
    spaceDiameter: 0.75,
    grooveDiameter: 0.931,
    grooveWidth: 0.046,
    sideHoleDepth: 0.5
};
/** An HXL end: its snap ring's groove past the HXL, and the ring in it. */
const STUB_HUB_HXL = {
    flangeWidth: 0.125,
    top: 1.375,
    hxlLength: 1.125,
    capDiameter: 1.1235,
    ringGrooveDiameter: 1.059,
    ringGrooveWidth: 0.06,
    ringDiameter: 1.2376,
    ringWidth: 0.05
};

/** A stub roller hub, weighing what WCP's store lists: it's aluminum, but its bearings are steel. */
function stubHub(partNumber: string, name: string, mass: number, dimensions: Record<string, number>): Part {
    return { partNumber, name: `${name} Aluminum Stub Roller Hub`, material: ROLLER_ALUMINUM, dimensions: { ...STUB_HUB, ...dimensions }, mass };
}

/** An SLS roller sleeve, whose bearing sits right through it (its STEP file). */
function slsSleeve(partNumber: string, title: string, seatDiameter: number, hexWidth: number, cornerRadius: number): Part {
    return {
        partNumber,
        name: `${title} Hex OD SLS Roller Sleeve`,
        material: "SLS_PLASTIC",
        dimensions: {
            flangeDiameter: 1.249,
            flangeWidth: 0.125,
            length: 0.25,
            hexWidth,
            cornerRadius,
            recessDiameter: seatDiameter + 0.125,
            recessDepth: 0.0625,
            seatDiameter
        }
    };
}

/** How far round six holes are, a bore's corners being on Y. */
const AT_CORNERS = [30, 90, 150, 210, 270, 330];
const AT_FLATS = [0, 60, 120, 180, 240, 300];

/** AndyMark's hubs: a flange lobed round its holes, and a step at each end (its STEP files, less their 0.01 in chamfers). */
function andyMarkHub(partNumber: string, title: string, endDiameter: number, bore: Record<string, number>): Part {
    return {
        partNumber,
        name: `${title} Hub (1.875" Bolt Circle)`,
        material: "ALUMINUM_7075",
        silver: true,
        dimensions: { ...bore, flangeWidth: 0.1875, flangeDiameter: 2, lobeDiameter: 0.43, lobeFillet: 0.0625, length: 0.6875, top: 0.3125 },
        steps: [
            [1.124, -0.0625, 0.25],
            [0.875, -0.625, 0.1],
            [endDiameter, -0.6875, 0.3125]
        ],
        holes: [{ circle: 1.875, angles: AT_CORNERS, tapped: false }]
    };
}

/** The Thrifty Bot's hubs (their STEP files, and TTB-0271's drawing). */
function thriftyHub(partNumber: string, name: string, bore: number, flangeWidth: number, holes: readonly Holes[]): Part {
    return {
        partNumber,
        name,
        material: "ALUMINUM",
        silver: true,
        dimensions: { bore, flangeDiameter: partNumber === "TTB-0005" ? 2.25 : 2.375, flangeWidth, length: 2 * flangeWidth },
        steps: [[1.124, -2 * flangeWidth, flangeWidth / 2]],
        holes
    };
}
const THRIFTY_HOLES: readonly Holes[] = [
    { circle: 1.875, angles: AT_FLATS, tapped: false },
    { circle: 2, angles: AT_CORNERS, tapped: false }
];

/** REV's MAXHubs, a tooth of their splines on X (their drawings and STEP files). */
const MAX_HUB_HOLES: readonly Holes[] = [
    { circle: 1, angles: AT_FLATS.filter((angle) => angle !== 180), tapped: false },
    { circle: 1, angles: [180], tapped: true }
];
const MAX_HUB = { bore: 0.5, flangeWidth: 0.0625, flangeDiameter: 1.375, counterboreDiameter: 0.3284, counterboreDepth: 0.189, splineBottom: -0.25, splineTop: 0.03, length: 0.25, top: 0.09375 };

/** REV's endcaps: a MAXHub's flange, on a longer spline that fits inside a MAXSpline shaft. */
const endCap = (partNumber: string, title: string, material: Part["material"], raised: number): Part => ({
    partNumber,
    name: `MAXSpline Shaft Endcap - 1/2in Hex - ${title}`,
    material,
    dimensions: { bore: 0.5, flangeWidth: 0.0625, flangeDiameter: 1.375, splineBottom: -0.5, splineTop: 0.03, length: 0.5, top: 0.09375 },
    profile: "MAX_SPLINE[ProfileSide.INSIDE]",
    steps: [[raised, 0, 0.09375]]
});

const HUBS = table([
    [["ANDYMARK", "BOLT_CIRCLE", "ALUMINUM", "HEX_1_2", "ROUND_7_8", "CLEARANCE"], andyMarkHub("am-4124", '1/2" Hex', 0.75, { bore: 0.501 })],
    [["ANDYMARK", "BOLT_CIRCLE", "ALUMINUM", "HEX_3_8", "ROUND_7_8", "CLEARANCE"], andyMarkHub("am-4123", '3/8" Hex', 0.5625, { bore: 0.376 })],
    [
        ["ANDYMARK", "BOLT_CIRCLE", "ALUMINUM", "KEY_8MM", "ROUND_7_8", "CLEARANCE"],
        andyMarkHub("am-4119", "8mm Keyed", 0.5, { bore: 0.315, keyWidth: 0.08, keyHeight: 0.1925 })
    ],
    [["ANDYMARK", "BOLT_CIRCLE", "ALUMINUM", "NONE", "ROUND_7_8", "CLEARANCE"], andyMarkHub("am-4118", "Blank", 0.75, {})],
    [
        ["ANDYMARK", "BOLT_CIRCLE", "ALUMINUM", "ROUND_1_1_8", "ROUND_1_3_8", "CLEARANCE"],
        {
            ...andyMarkHub("am-4117", '1.125" Bearing', 0, { bore: 0.86 }),
            dimensions: { bore: 0.86, flangeWidth: 0.1875, flangeDiameter: 2, lobeDiameter: 0.43, lobeFillet: 0.0625, length: 0.8125, top: 0.1875 },
            steps: [[1.375, -0.8125, 0.1]],
            seats: [
                [1.125, -0.9, -0.4375],
                [1.25, -0.9, -0.7525],
                [1.125, -0.1875, 0.3],
                [1.25, 0.1275, 0.3]
            ]
        }
    ],
    [
        ["THRIFTYBOT", "BOLT_CIRCLE", "ALUMINUM", "HEX_1_2", "ROUND_1_1_8", "CLEARANCE"],
        thriftyHub("TTB-0273", '1/2" Hex Bore Thick Hub (#10 Hole Pattern)', 0.502, 0.25, THRIFTY_HOLES)
    ],
    [
        ["THRIFTYBOT", "BOLT_CIRCLE", "ALUMINUM", "HEX_1_2", "ROUND_1_1_8", "CLEARANCE_8"],
        thriftyHub("TTB-0005", "The Thrifty Hub (1/2\" Hex)", 0.502, 0.25, [{ circle: 1.875, angles: AT_CORNERS, tapped: false, size: "#8" }])
    ],
    // Their STEP files have these two's names the other way round from the store
    [
        ["THRIFTYBOT", "THIN_BOLT_CIRCLE", "ALUMINUM", "HEX_1_2", "ROUND_1_1_8", "CLEARANCE"],
        thriftyHub("TTB-0272", '1/2" Hex Bore Thin Hub (#10 Hole Pattern)', 0.502, 0.125, THRIFTY_HOLES)
    ],
    [
        ["THRIFTYBOT", "THIN_BOLT_CIRCLE", "ALUMINUM", "HEX_3_8", "ROUND_1_1_8", "CLEARANCE"],
        thriftyHub("TTB-0271", '3/8" Hex Bore Thin Hub (#10 Hole Pattern)', 0.377, 0.125, THRIFTY_HOLES)
    ],
    [
        ["REV", "MAX_HUB", "ALUMINUM", "HEX_1_2", "MAX_SPLINE", "CLEARANCE"],
        {
            partNumber: "REV-21-2037",
            name: "MAXHub (1/2\" Hex, Aluminum)",
            material: "ALUMINUM",
            dimensions: MAX_HUB,
            steps: [[0.72, 0, 0.09375]],
            holes: MAX_HUB_HOLES
        }
    ],
    [
        ["REV", "MAX_HUB", "PLASTIC", "HEX_1_2", "MAX_SPLINE", "CLEARANCE"],
        {
            partNumber: "REV-21-2036",
            name: "MAXHub (1/2\" Hex, Plastic)",
            material: "NYLON",
            dimensions: MAX_HUB,
            steps: [[0.72, 0, 0.09375]],
            holes: MAX_HUB_HOLES
        }
    ],
    [
        ["REV", "STRUCTURAL_MAX_HUB", "ALUMINUM", "NONE", "MAX_SPLINE", "CLEARANCE"],
        {
            partNumber: "REV-21-2376",
            name: "Structural MAXHub",
            material: "ALUMINUM",
            dimensions: { flangeWidth: 0.0625, flangeDiameter: 1.375, splineBottom: -0.125, splineTop: 0.03, length: 0.125 },
            holes: [...MAX_HUB_HOLES, { circle: 0, angles: [0], tapped: false }]
        }
    ],
    [
        ["REV", "DOUBLE_MAX_HUB", "PLASTIC", "ROUND_1", "MAX_SPLINE", "NONE"],
        {
            partNumber: "REV-21-2384",
            name: "Double-Sided MAXHub",
            material: "NYLON",
            dimensions: { bore: 1, flangeWidth: 0.0625, flangeDiameter: 1.375, splineBottom: -0.25, splineTop: 0.3125, length: 0.25, top: 0.3125 }
        }
    ],
    [["REV", "END_CAP", "ALUMINUM", "HEX_1_2", "MAX_SPLINE", "NONE"], endCap("REV-21-2589", "Aluminum", "ALUMINUM", 0.72)],
    [["REV", "END_CAP", "PLASTIC", "HEX_1_2", "MAX_SPLINE", "NONE"], endCap("REV-21-2393", "Plastic", "NYLON", 0.75)],
    [
        ["WCP", "RATCHET_PLATE", "ALUMINUM", "HEX_1_2", "NONE", "CLEARANCE"],
        {
            partNumber: "WCP-0585",
            name: 'Ratchet Plate (1/2" Hex)',
            material: "ALUMINUM", // TODO: assumed
            // Web-WCP-0585.pdf, and its ends' radius from its STEP file
            dimensions: { bore: 0.51, flangeWidth: 10 / 25.4, flangeDiameter: 27.5 / 25.4, wingSpan: 2, wingDiameter: 0.4902, length: 0 },
            holes: [1.5, 2].map((circle) => ({ circle, angles: [0, 180], tapped: false }))
        }
    ],
    [["WCP", "MOTIONX", "ALUMINUM", "ROUND_0_159", "HXL", "CLEARANCE"], motionXHub("WCP-2011", '.159" ID x HXL OD', 0.125, false, 0.159)],
    [["WCP", "MOTIONX", "ALUMINUM", "HEX_1_2", "HXL", "CLEARANCE"], motionXHub("WCP-2012", '1/2" Hex ID x HXL OD', 0.125, false, 0.5)],
    [["WCP", "MOTIONX", "ALUMINUM", "HEX_1_2", "HXL", "TAPPED"], motionXHub("WCP-2013", '1/2" Hex ID x HXL OD', 0.25, true, 0.5)],
    [["WCP", "MOTIONX", "ALUMINUM", "HEX_1_2", "HEX_1", "TAPPED"], motionXHub("WCP-2014", '1/2" Hex ID x 1" Hex OD', 0.25, true, 0.5)],
    [["WCP", "MOTIONX", "ALUMINUM", "HXL", "ROUND_1_1_2", "TAPPED"], motionXHub("WCP-2015", 'HXL Bore x 1-1/2" OD', 0.25, true)],
    [["WCP", "MOTIONX", "ALUMINUM", "ROUND_0_159", "SPLINE_XL", "CLEARANCE"], splineXLHub("WCP-1122", '.159" ID x SplineXL OD', false, { bore: 0.159 })],
    [["WCP", "MOTIONX", "ALUMINUM", "HEX_1_2", "SPLINE_XL", "TAPPED"], splineXLHub("WCP-1124", '1/2" Hex ID x SplineXL OD', true, { bore: 0.502 })],
    [
        ["WCP", "MOTIONX", "ALUMINUM", "HEX_1_2", "ROUND_1_1_8", "CLEARANCE"],
        splineXLHub("WCP-1388", '1/2" Hex ID x 1-1/8" OD', false, { bore: 0.502, bossDiameter: 1.124 })
    ]
]);

const ROLLER_HUBS = table([
    [
        ["WCP", "ROLLER", "ALUMINUM", "HEX_1_2", "HXL", "FLANGE", "TAPPED"],
        {
            partNumber: "WCP-2095",
            name: '1/2" Hex ID x HXL OD Aluminum Roller Hub',
            material: ROLLER_ALUMINUM,
            dimensions: { flangeDiameter: 1.377, ...ROLLER_HUB, counterboreDiameter: 0.316, counterboreDepth: 0.19 },
            holes: [
                { circle: 0.875, angles: [0, 180], tapped: true },
                { circle: 0.875, angles: [60, 120, 240, 300], tapped: false }
            ]
        }
    ],
    [
        ["WCP", "ROLLER", "ALUMINUM", "HEX_1_2", "HEX_1", "FLANGE", "NONE"],
        {
            partNumber: "WCP-2097",
            name: '1/2" Hex ID x 1" Hex OD Aluminum Roller Hub',
            material: ROLLER_ALUMINUM,
            dimensions: { flangeDiameter: 1.249, ...ROLLER_HUB }
        }
    ],
    [
        ["WCP", "STUB_ROLLER", "ALUMINUM", "ROUND_1_2", "HEX_1", "FLANGE", "TAPPED"],
        stubHub("WCP-2030", '1" Hex OD', 53, { flangeWidth: 0.375, top: 0.375 })
    ],
    [
        ["WCP", "STUB_ROLLER", "ALUMINUM", "ROUND_1_2", "HEX_1", "PULLEY_20T", "TAPPED"],
        {
            ...stubHub("WCP-2031", "", 58, {
                flangeDiameter: 1.3976,
                flangeWidth: 0.0625,
                top: 0.875,
                teeth: 20,
                rootDiameter: 1.05,
                teethTop: 0.7963,
                outerFlangeTop: 0.8505,
                outerFlangeFlat: 0.8356,
                outerFlangeFlatDiameter: 1.2204,
                capDiameter: 1.0433
            }),
            name: '20t Pulley to 1" Hex OD Aluminum Stub Roller Hub (5mm HTD)'
        }
    ],
    [["WCP", "STUB_ROLLER", "ALUMINUM", "ROUND_1_2", "HEX_1", "HXL", "TAPPED"], stubHub("WCP-2033", 'HXL OD to 1" Hex OD', 76, STUB_HUB_HXL)],
    [
        ["WCP", "STUB_ROLLER", "ALUMINUM", "ROUND_1_2", "ROUND_1_1_8", "HXL", "TAPPED"],
        stubHub("WCP-2034", 'HXL OD to 1-1/8" OD', 81, { ...STUB_HUB_HXL, roundDiameter: 1.124 })
    ],
    [
        ["THRIFTYBOT", "ROLLER", "ALUMINUM", "HEX_1_2", "ROUND_1_1_8", "FLANGE", "TAPPED"],
        {
            partNumber: "TTB-0097",
            name: 'Thrifty Live Axle Tube Roller Hub (1/2" Hex)',
            material: "ALUMINUM",
            // Its drawing
            dimensions: { bore: 0.504, flangeWidth: 0.0825, flangeDiameter: 1.25, length: 0.625, top: 0.1138, sideHoleDepth: 0.375, sideHoleFrom: 1.123 },
            steps: [
                [1.123, -0.625, 0.04],
                [0.75, 0.04, 0.1138]
            ]
        }
    ],
    [
        ["THRIFTYBOT", "ROLLER", "ALUMINUM", "ROUND_1_1_8", "ROUND_1_1_8", "PULLEY_24T", "TAPPED"],
        {
            partNumber: "TTB-0098",
            name: "Thrifty Metahub (1-1/8\" OD, 24t HTD 5mm Pulley)",
            material: "ALUMINUM",
            // Its drawing and STEP file
            dimensions: {
                flangeWidth: 0.0825,
                flangeDiameter: 1.6163,
                length: 0.875,
                top: 0.8933,
                sideHoleDepth: 0.375,
                sideHoleFrom: 1.1225,
                sideHoleTo: 0.76,
                teeth: 24,
                rootDiameter: 1.3008,
                teethTop: 0.8108
            },
            steps: [
                [1.1225, -0.875, 0.04],
                [1.2811, 0.04, 0.85],
                [1.6163, 0.8108, 0.8933]
            ],
            // Bearings' at each end, and a needle roller's between
            seats: [
                [0.76, -1, 1],
                [0.876, -1, -0.594],
                [1.01, 0.1413, 1],
                [1.126, 0.5173, 1],
                [1.228, 0.8183, 1]
            ]
        }
    ],
    [["WCP", "ROLLER_SLEEVE", "SLS", "ROUND_7_8", "HEX_1", "FLANGE", "NONE"], slsSleeve("WCP-2773", '7/8" ID x 1"', 0.875, 0.9946, 0.128)],
    [["WCP", "ROLLER_SLEEVE", "SLS", "ROUND_1", "HEX_1_1_16", "FLANGE", "NONE"], slsSleeve("WCP-2599", '1" ID x 1-1/16"', 1, 1.057, 0.158)],
    [
        ["WCP", "ROLLER_SLEEVE", "ALUMINUM", "ROUND_7_8", "HEX_1", "FLANGE", "TAPPED"],
        {
            partNumber: "WCP-2099",
            name: '7/8" ID x 1" Hex OD Aluminum Roller Sleeve',
            material: ROLLER_ALUMINUM,
            dimensions: {
                flangeDiameter: 1.377,
                flangeWidth: 0.25,
                length: 0.438,
                recessDiameter: 1.01,
                recessDepth: 0.063,
                seatDiameter: 0.875,
                seatDepth: 0.219,
                bore: 0.635,
                sideHoleDepth: 0.25
            }
        }
    ],
    [
        ["WCP", "ROLLER_SLEEVE", "ALUMINUM", "ROUND_1_1_8", "HEX_1", "FLANGE", "TAPPED"],
        {
            partNumber: "WCP-2100",
            name: '1-1/8" ID x 1" Hex OD Aluminum Roller Sleeve',
            material: ROLLER_ALUMINUM,
            dimensions: {
                flangeDiameter: 1.377,
                flangeWidth: 0.375,
                length: 0.438,
                recessDiameter: 1.25,
                recessDepth: 0.063,
                seatDiameter: 1.125,
                seatDepth: 0.25,
                bore: 0.635,
                sideHoleDepth: 0.25
            }
        }
    ]
]);

/**
 * WCP's stub shafts, by diameter: a head with a pocket for its #10 nut, a shoulder for the hub's bearing, and past its
 * snap ring, flats for its wrench (WCP-1741's and WCP-2502's STEP files).
 */
const STUB_SHAFTS_BY_DIAMETER: Record<string, { label: string; first: number; dimensions: Record<string, number> }> = {
    IN_1_2: {
        label: "1/2",
        first: 1741,
        dimensions: {
            diameter: 0.499,
            shoulderDiameter: 0.6299,
            shoulderWidth: 0,
            grooveDiameter: 0.468,
            grooveWidth: 0.04,
            ringDiameter: 0.5645,
            ringWidth: 0.035,
            flats: 0.4375
        }
    },
    IN_3_8: {
        label: "3/8",
        first: 2502,
        dimensions: {
            diameter: 0.374,
            shoulderDiameter: 0.4528,
            shoulderWidth: 0.0313,
            grooveDiameter: 0.352,
            grooveWidth: 0.03,
            ringDiameter: 0.4172,
            ringWidth: 0.025,
            flats: 0.3125
        }
    }
};
const STUB_SHAFT_LENGTHS: Record<string, [string, number]> = {
    IN_1_3_4: ["1-3/4", 1.75],
    IN_2_1_4: ["2-1/4", 2.25],
    IN_2_3_4: ["2-3/4", 2.75]
};
/** How much of a stub shaft's length is below the face its bearing sits on, and how much is past its snap ring's groove's near side. */
const STUB_SHAFT_HEAD = 0.3438;
const STUB_SHAFT_FLATS = 0.16;

const STUB_SHAFTS = table(
    Object.entries(STUB_SHAFTS_BY_DIAMETER).flatMap(([diameterId, { label, first, dimensions }]) =>
        Object.entries(STUB_SHAFT_LENGTHS).map(([lengthId, [title, length]], index): [Key, Part] => [
            ["WCP", diameterId, lengthId],
            {
                partNumber: `WCP-${first + index}`,
                name: `${title}" L x ${label}" OD Stub Shaft (Aluminum, #10-32 Clearance)`,
                material: "ALUMINUM",
                dimensions: {
                    ...dimensions,
                    headDiameter: 0.6299,
                    headWidth: STUB_SHAFT_HEAD,
                    span: length - STUB_SHAFT_HEAD - STUB_SHAFT_FLATS,
                    top: length - STUB_SHAFT_HEAD,
                    nutWidth: 0.377,
                    nutDepth: 0.25
                }
            }
        ])
    )
);

type AdapterBoreId = "SPLINE_XS" | "KEY_8MM" | "FALCON" | "HEX_3_8" | "HEX_7MM";
const ADAPTER_BORES: Record<AdapterBoreId, [name: string, dimensions: Record<string, number>]> = {
    SPLINE_XS: ["8mm SplineXS", {}],
    // WCP's 8 mm keyed pulleys'
    KEY_8MM: ["8mm Keyed", { bore: 8.04 / 25.4, keyWidth: 2 / 25.4, keyHeight: 5.02 / 25.4 }], // TODO: assumed
    FALCON: ["Falcon Spline", {}],
    // AndyMark's page
    HEX_3_8: ['3/8" Hex', { bore: 0.376 }],
    HEX_7MM: ["7mm Hex", { bore: 0.28 }] // TODO: assumed
};
const ADAPTER_LENGTHS: Record<string, [string, number]> = { IN_1_2: ['1/2"', 1 / 2], MM_20: ["20mm", 20 / 25.4], IN_1: ['1"', 1] };

// WCP-0794's and WCP-0063's STEP files
const WCP_ADAPTER_OUTSIDE = { outside: 0.501, cornerRadius: 0.02 };

/** What turns a motor's or smaller shaft into a 1/2 in hex: 0.499 in across its flats, its corners rounded to 13.75 mm, but for WCP's. */
function adapter(
    vendor: string,
    bore: AdapterBoreId,
    length: string,
    partNumber: string,
    material: Material,
    outside: Record<string, number> = { outside: 0.499, roundedDiameter: 13.75 / 25.4 }
): [Key, Part] {
    const [boreName, dimensions] = ADAPTER_BORES[bore];
    const [lengthName, inches] = ADAPTER_LENGTHS[length]!;
    return [
        [vendor, bore, length],
        {
            partNumber,
            name: `${boreName} to 1/2" Hex Adapter (${lengthName} WD)`,
            material,
            dimensions: { ...dimensions, ...outside, length: inches }
        }
    ];
}

const ADAPTERS = table([
    adapter("WCP", "SPLINE_XS", "IN_1", "WCP-1118", "STEEL"), // TODO: assumed steel, as WCP-0063 is
    adapter("WCP", "KEY_8MM", "IN_1", "WCP-0794", "STEEL", WCP_ADAPTER_OUTSIDE), // TODO: assumed steel, as WCP-0063 is
    adapter("WCP", "HEX_3_8", "IN_1_2", "WCP-0063", "STEEL", WCP_ADAPTER_OUTSIDE),
    adapter("ANDYMARK", "SPLINE_XS", "IN_1_2", "am-5687_short", "STEEL"),
    adapter("ANDYMARK", "SPLINE_XS", "IN_1", "am-5687_long", "STEEL"),
    adapter("ANDYMARK", "KEY_8MM", "IN_1_2", "am-0588_short", "STEEL"),
    adapter("ANDYMARK", "KEY_8MM", "IN_1", "am-0588_long", "STEEL"),
    adapter("ANDYMARK", "FALCON", "IN_1_2", "am-4187_short", "STEEL"),
    adapter("ANDYMARK", "FALCON", "IN_1", "am-4187", "STEEL"),
    adapter("ANDYMARK", "HEX_3_8", "IN_1_2", "am-3832_short", "STEEL"),
    adapter("ANDYMARK", "HEX_3_8", "IN_1", "am-3832_long", "STEEL"),
    adapter("REV", "SPLINE_XS", "MM_20", "REV-21-4484", "ALUMINUM"),
    adapter("REV", "KEY_8MM", "MM_20", "REV-21-1879", "ALUMINUM"),
    adapter("THRIFTYBOT", "SPLINE_XS", "IN_1", "TTB-0130", "STAINLESS_STEEL"),
    adapter("THRIFTYBOT", "KEY_8MM", "IN_1", "TTB-0044", "STAINLESS_STEEL"),
    adapter("THRIFTYBOT", "FALCON", "IN_1", "TTB-0043", "STAINLESS_STEEL"),
    adapter("THRIFTYBOT", "HEX_7MM", "IN_1", "TTB-0439", "ALUMINUM"),
    adapter("SWYFT", "SPLINE_XS", "IN_1", "SR-AXLE-HEXtoSPLINE-0.5in-1in-AL6061", "ALUMINUM")
]);

/** An insert that's pressed into a 3D print, its outline Robot print adapter's (printAdapterProfiles.ts). */
function printInsert(vendor: string, bore: string, partNumber: string, dimensions: Record<string, number> = {}): [Key, Part] {
    const { profile, depth, boss } = PRINT_ADAPTERS.find((each) => each.partNumber === partNumber)!;
    return [
        [vendor, bore],
        {
            partNumber,
            name: `${PRINT_INSERT_BORES[bore]} 3D-Print Insert`,
            material: "ALUMINUM", // TODO: assumed for WCP's, SWYFT's and Last Anvil's
            profile,
            dimensions: { ...dimensions, width: depth, ...(boss === null ? {} : { bossHeight: boss }) }
        }
    ];
}
const PRINT_INSERT_BORES: Record<string, string> = {
    HEX_1_2: '1/2" Hex',
    HEX_3_8: '3/8" Hex',
    HEX_7MM: "7mm Hex",
    SPLINE_XS: "8mm SplineXS",
    KEY_8MM: "8mm Keyed"
};

// AndyMark's bores and bosses are its drawings', the middles of their tolerances (printAdapter/vendor/)
const PRINT_INSERTS = table([
    printInsert("WCP", "HEX_1_2", "WCP-1121", { bore: 0.5035 }), // TODO: assumed, as AndyMark's
    printInsert("WCP", "SPLINE_XS", "WCP-1021"),
    printInsert("ANDYMARK", "HEX_1_2", "am-5654", { bore: 0.5035, bossDiameter: 0.7 }),
    printInsert("ANDYMARK", "HEX_3_8", "am-5655", { bore: 0.3785, bossDiameter: 0.53 }),
    printInsert("ANDYMARK", "SPLINE_XS", "am-5657", { bossDiameter: 0.45 }),
    printInsert("ANDYMARK", "KEY_8MM", "am-5656", {
        bore: 8.065 / 25.4,
        keyWidth: 2.08 / 25.4,
        keyHeight: (8.9 - 8.065 / 2) / 25.4,
        bossDiameter: 0.51
    }),
    printInsert("THRIFTYBOT", "HEX_1_2", "TTB-0034", { bore: 0.5035 }), // TODO: assumed, as AndyMark's
    printInsert("THRIFTYBOT", "HEX_3_8", "TTB-0438", { bore: 0.3785 }), // TODO: assumed, as AndyMark's
    printInsert("THRIFTYBOT", "HEX_7MM", "TTB-0437", { bore: 0.28 }), // TODO: assumed
    printInsert("THRIFTYBOT", "SPLINE_XS", "TTB-0356"),
    printInsert("SWYFT", "HEX_1_2", "SR-HEXto3DPRINT-01", { bore: 0.5035 }), // TODO: assumed, as AndyMark's
    printInsert("LAI", "HEX_1_2", "260161", { bore: 0.5035 }), // TODO: assumed, as AndyMark's
    printInsert("LAI", "HEX_3_8", "260160", { bore: 0.3785 }) // TODO: assumed, as AndyMark's
]);

/** Clamping screws, in inches: the diameters of the screw, its head and the hole it threads into, and its head's height and hex key. */
const CLAMPING_SCREWS = {
    "#4-40": { diameter: 0.112, headHeight: 0.112, key: 3 / 32, tapped: 0.089 },
    M3: { diameter: 3 / 25.4, headHeight: 3 / 25.4, key: 2.5 / 25.4, tapped: 2.5 / 25.4 },
    "#6-32": { diameter: 0.138, headHeight: 0.138, key: 7 / 64, tapped: 0.107 },
    "#8-32": { diameter: 0.164, headHeight: 0.164, key: 9 / 64, tapped: 0.136 },
    "#10-32": { diameter: 0.19, headHeight: 0.19, key: 5 / 32, tapped: 0.159 }
};

/**
 * A clamping collar's shape, in inches. Its screws run along Y, each `x` from its shaft: its head's pocket is `pocket` in
 * diameter, down to `seat` from the middle of its gap. A one-piece collar's gap ends at `gapEnd`, past its shaft.
 */
interface CollarShape {
    outside: number;
    width: number;
    gap: number;
    gapEnd?: number;
    bore?: number;
    boss?: { diameter: number; height: number };
    chamfer?: number;
    screw: { size: keyof typeof CLAMPING_SCREWS; length: number; x: number; seat: number; pocket: number };
}

const COLLAR_BORES: Record<string, string> = {
    HEX_1_2: '1/2" Hex',
    HEX_3_8: '3/8" Hex',
    ROUND_1_2: '1/2" Round',
    ROUND_3_8: '3/8" Round',
    ROUND_8MM: "8mm Round",
    SPLINE_XS: "8mm SplineXS",
    MAX_SPLINE: "MAXSpline"
};

function collarDimensions({ gapEnd, bore, boss, chamfer, screw, ...shape }: CollarShape): Record<string, number> {
    const { diameter, headHeight, key, tapped } = CLAMPING_SCREWS[screw.size];
    return {
        outside: shape.outside,
        width: shape.width,
        gap: shape.gap,
        ...(gapEnd === undefined ? {} : { gapEnd }),
        ...(bore === undefined ? {} : { bore }),
        ...(boss === undefined ? {} : { bossDiameter: boss.diameter, bossHeight: boss.height }),
        ...(chamfer === undefined ? {} : { chamfer }),
        screwSpacing: 2 * screw.x,
        screwDiameter: diameter,
        screwHeadDiameter: screw.pocket,
        screwHeadEnd: Number((screw.seat + headHeight).toFixed(4)),
        screwKey: key,
        screwEnd: Number((screw.length - screw.seat).toFixed(4)),
        screwHoleDiameter: tapped
    };
}

/** WCP's split HXL collar, with holes for bolting to it (Web-WCP-2207.pdf, Web-WCP-2208.pdf). */
function hxlCollar(partNumber: string, od: string, outside: number, screwSpacing: number, holes: Holes): Part {
    return {
        partNumber,
        name: `HXL Bore x ${od}" OD Clamping Shaft Collar (Split)`,
        material: "ALUMINUM", // TODO: assumed
        dimensions: {
            ...collarDimensions({
                outside,
                width: 0.5,
                gap: 0.063,
                // TODO: assumed: its drawing leaves out where its screws go in and come out
                screw: { size: "#10-32", length: 0.6, x: screwSpacing / 2, seat: 0.25, pocket: 0.33 }
            }),
            counterboreDiameter: 0.196,
            counterboreDepth: 0.063
        },
        holes: [holes]
    };
}

/**
 * A clamping collar, its shape its STEP file's. It weighs what that file's collar does, `volume` cubic inches, with its
 * steel screws, unless `mass` gives its store's weight in grams.
 */
function collar(
    [vendor, bore, outside, type]: [vendor: string, bore: string, outside: string, type: string],
    partNumber: string,
    kind: string | undefined,
    volume: number,
    shape: CollarShape,
    rest: Partial<Part> = {}
): [Key, Part] {
    const details = [kind, ...(type === "ONE_PIECE" ? [] : ["Split"]), ...(type === "BALANCED" ? ["Balanced"] : [])].filter((each) => each !== undefined);
    const screws = (type === "ONE_PIECE" ? 1 : 2) * COLLAR_SCREW_VOLUMES[shape.screw.size];
    const { dimensions, ...others } = rest;
    return [
        [vendor, bore, outside, type],
        {
            partNumber,
            name: `${COLLAR_BORES[bore]} Clamping Shaft Collar${details.length === 0 ? "" : ` (${details.join(", ")})`}`,
            material: "ALUMINUM",
            dimensions: { ...collarDimensions(shape), ...dimensions },
            mass: (volume * 2.7 + screws * 7.85) * 25.4 ** 3 * 1e-3,
            ...others
        }
    ];
}
/** A screw's volume in the vendors' STEP files, in cubic inches. */
const COLLAR_SCREW_VOLUMES: Record<keyof typeof CLAMPING_SCREWS, number> = { "#4-40": 0.0051, M3: 0.0085, "#6-32": 0.0087, "#8-32": 0.0147, "#10-32": 0.0263 };

// WCP's with a #4-40 screw, 1/4 in wide
const WCP_COLLAR = { width: 0.25, gap: 0.0394, chamfer: 0.02 };
const wcpScrew = (x: number, seat = 0.1) => ({ size: "#4-40", length: 0.375, x, seat, pocket: 0.1875 }) as const;
// WCP's high strength ones, and The Thrifty Bot's
const WCP_STRONG: CollarShape = {
    outside: 1.125,
    width: 0.375,
    gap: 0.0394,
    bore: 0.51,
    boss: { diameter: 0.7874, height: 0.0075 },
    chamfer: 0.02,
    screw: { size: "#8-32", length: 0.375, x: 0.408, seat: 0.098, pocket: 0.275 }
};
const THRIFTY_COLLAR: CollarShape = {
    outside: 1.125,
    width: 0.406,
    gap: 0.0625,
    bore: 0.5,
    chamfer: 0.02,
    screw: { size: "#8-32", length: 0.5, x: 0.406, seat: 0.166, pocket: 0.2812 }
};

/** AndyMark's collars, each kind in one piece and in two: heavy duty, 1/2 in wide, or thin, 1/4 in wide. */
function andyMarkCollars(
    bore: string,
    [outsideId, outside]: [string, number],
    heavy: boolean,
    { across, boss, x, seat, gap = 0.08 }: { across: number; boss: number; x: number; seat: number; gap?: number },
    // Its one-piece collar's, where its gap ends, and its split one's
    parts: [partNumber: string, volume: number, gapEnd: number, splitPartNumber: string, splitVolume: number]
): [Key, Part][] {
    const shape: CollarShape = {
        outside,
        width: heavy ? 0.5 : 0.25,
        gap,
        bore: across,
        boss: { diameter: boss, height: heavy ? 0.03 : 0.015 },
        chamfer: heavy ? 0.03 : 0.015,
        screw: heavy ? { size: "#10-32", length: 0.5, x, seat, pocket: 0.33 } : { size: "#4-40", length: 0.375, x, seat, pocket: 0.19 }
    };
    const kind = heavy ? "Heavy Duty" : "Thin";
    const [partNumber, volume, gapEnd, splitPartNumber, splitVolume] = parts;
    return [
        collar(["ANDYMARK", bore, outsideId, "ONE_PIECE"], partNumber, kind, volume, { ...shape, gapEnd }, { silver: true }),
        collar(["ANDYMARK", bore, outsideId, "SPLIT"], splitPartNumber, kind, splitVolume, { ...shape, gap: 0.08 }, { silver: true })
    ];
}

/** REV's nylon collars: a thin disc around a hub, and a boss around each screw. A one-piece one has a block where its gap ends. */
const REV_NYLON: CollarShape = {
    outside: 1.375,
    width: 0.5,
    gap: 0.08,
    bore: 0.5,
    screw: { size: "#10-32", length: 0.5, x: 0.45, seat: 0.125, pocket: 0.3126 }
};
const REV_NYLON_WEB = { webWidth: 0.078, hubDiameter: 0.72, screwBossDiameter: 0.4376, screwBossTop: 0.315, screwBossBottom: 0.331 };
const REV_MAX_SPLINE_HOLES: Holes[] = [
    { circle: 2, angles: [90, 270], tapped: false },
    { circle: Math.sqrt(5), angles: [63.435, 116.565, 243.435, 296.565], tapped: false }
];

// SWYFT's: its 1/2 in round one, its two 3/8 in ones, and its light ones, wider around their screw
const SWYFT_COLLAR: CollarShape = {
    outside: 1.125,
    width: 0.4,
    gap: 0.09,
    gapEnd: 0.385,
    bore: 0.5,
    chamfer: 0.009,
    screw: { size: "#8-32", length: 0.5, x: 0.403, seat: 0.235, pocket: 0.33 }
};
const SWYFT_SMALL: CollarShape = {
    ...SWYFT_COLLAR,
    outside: 0.87,
    width: 0.34,
    gapEnd: 0.295,
    bore: 0.375,
    screw: { size: "#6-32", length: 0.375, x: 0.307, seat: 0.185, pocket: 0.28 }
};
const SWYFT_LIGHT = { width: 6 / 25.4, gap: 0.04 };
const swyftLightScrew = (x: number, seat: number) => ({ size: "M3", length: 8 / 25.4, x, seat, pocket: 5.75 / 25.4 }) as const;
/** Two M4 screws, 4 mm long, 90 degrees apart, against an 8 mm shaft. */
const swyftSetScrewCollar: Part = {
    partNumber: "SR-COLLAR-8mm-SETSCREW",
    name: "8mm Round Set Screw Shaft Collar",
    material: "ALUMINUM",
    dimensions: {
        outside: 0.5472,
        width: 0.315,
        bore: 0.315,
        chamfer: 0.02,
        setScrewDiameter: 4 / 25.4,
        setScrewStart: 0.159,
        setScrewLength: 4 / 25.4,
        setScrewKey: 2 / 25.4
    },
    mass: (0.0419 * 2.7 + 2 * 0.0024 * 7.85) * 25.4 ** 3 * 1e-3
};

const COLLARS = table([
    collar(["WCP", "HEX_1_2", "OD_1", "ONE_PIECE"], "WCP-0799", undefined, 0.1254, { ...WCP_COLLAR, outside: 1, bore: 0.51, gapEnd: 0.375, screw: wcpScrew(0.377) }),
    collar(["WCP", "HEX_1_2", "OD_1", "SPLIT"], "WCP-0071", undefined, 0.1249, { ...WCP_COLLAR, outside: 1, bore: 0.51, screw: wcpScrew(0.377) }),
    collar(["WCP", "HEX_1_2", "OD_1_1_8", "SPLIT"], "WCP-0800", "High Strength", 0.2226, WCP_STRONG),
    collar(["WCP", "HEX_1_2", "OD_1_1_8", "BALANCED"], "WCP-0324", "High Strength", 0.2228, WCP_STRONG),
    collar(["WCP", "HEX_3_8", "OD_7_8", "ONE_PIECE"], "WCP-0797", undefined, 0.1052, { ...WCP_COLLAR, outside: 0.875, bore: 0.385, gapEnd: 0.3125, screw: wcpScrew(0.314) }),
    collar(["WCP", "ROUND_1_2", "OD_1", "ONE_PIECE"], "WCP-0798", undefined, 0.1308, { ...WCP_COLLAR, outside: 1, bore: 0.51, gapEnd: 0.375, screw: wcpScrew(0.377) }),
    collar(["WCP", "ROUND_3_8", "OD_7_8", "ONE_PIECE"], "WCP-0796", undefined, 0.1079, { ...WCP_COLLAR, outside: 0.875, bore: 0.385, gapEnd: 0.3125, screw: wcpScrew(0.314) }),
    collar(["WCP", "ROUND_8MM", "OD_0_709", "ONE_PIECE"], "WCP-0795", undefined, 0.0664, { ...WCP_COLLAR, outside: 0.7087, bore: 0.3248, gapEnd: 0.2687, screw: { ...wcpScrew(0.23, 0.08), length: 0.25 } }),
    collar(["WCP", "SPLINE_XS", "OD_0_709", "SPLIT"], "WCP-1125", undefined, 0.055, {
        ...WCP_COLLAR,
        outside: 0.7087,
        gap: 0.06,
        boss: { diameter: 0.4342, height: 0.0075 },
        screw: { ...wcpScrew(0.228, 0.08), length: 0.25 }
    }),
    [["WCP", "HXL", "OD_2", "SPLIT"], hxlCollar("WCP-2207", "2", 2, 1.5, { circle: 1.5, angles: [90, 270], tapped: true })],
    [["WCP", "HXL", "OD_2_1_2", "SPLIT"], hxlCollar("WCP-2208", "2-1/2", 2.5, 2, { circle: 2, angles: MOTIONX_ANGLES, tapped: true })],
    ...andyMarkCollars("HEX_1_2", ["OD_1_1_4", 1.25], true, { across: 0.51, boss: 0.75, x: 0.4375, seat: 0.159, gap: 0.067 }, ["am-1526", 0.3997, 0.4375, "am-1634", 0.3558]),
    ...andyMarkCollars("HEX_1_2", ["OD_1", 1], false, { across: 0.51, boss: 0.75, x: 0.385, seat: 0.115 }, ["am-1635", 0.1142, 0.31, "am-1636", 0.1026]),
    ...andyMarkCollars("HEX_3_8", ["OD_1", 1], true, { across: 0.385, boss: 0.525, x: 0.349, seat: 0.164 }, ["am-1637", 0.2526, 0.33, "am-1638", 0.2216]),
    ...andyMarkCollars("HEX_3_8", ["OD_22MM", 22 / 25.4], false, { across: 0.385, boss: 0.525, x: 0.315, seat: 0.114 }, ["am-1639", 0.091, 0.243, "am-1640", 0.0802]),
    ...andyMarkCollars("ROUND_1_2", ["OD_1_1_4", 1.25], true, { across: 0.51, boss: 0.75, x: 0.4375, seat: 0.165 }, ["am-1641", 0.4063, 0.4375, "am-1642", 0.3656]),
    ...andyMarkCollars("ROUND_1_2", ["OD_1", 1], false, { across: 0.51, boss: 0.75, x: 0.375, seat: 0.165 }, ["am-1643", 0.1209, 0.3125, "am-1644", 0.1096]),
    collar(["REV", "HEX_1_2", "OD_1_3_8", "ONE_PIECE"], "REV-21-1911", undefined, 0.2271, { ...REV_NYLON, gapEnd: 0.53 }, {
        material: "NYLON",
        mass: 8.6,
        dimensions: { ...REV_NYLON_WEB, blockEnd: 0.68, blockHeight: 0.264, blockWidth: 0.438 }
    }),
    collar(["REV", "HEX_1_2", "OD_1_3_8", "SPLIT"], "REV-21-1912", undefined, 0.2316, REV_NYLON, { material: "NYLON", mass: 11.8, dimensions: REV_NYLON_WEB }),
    collar(["REV", "HEX_1_2", "OD_1_1", "ONE_PIECE"], "REV-21-2900", "Narrow", 0.1339, {
        outside: 1.1,
        width: 0.25,
        gap: 0.0625,
        gapEnd: 0.37,
        bore: 0.5,
        boss: { diameter: 0.75, height: 0.025 },
        screw: { size: "M3", length: 12 / 25.4, x: 0.36, seat: 0.161, pocket: 0.236 }
    }),
    collar(["REV", "MAX_SPLINE", "OD_2_5_8", "SPLIT"], "REV-21-2581", undefined, 1.705, {
        outside: 2.625,
        width: 0.5,
        gap: 0.125,
        chamfer: 0.06,
        screw: { size: "#10-32", length: 0.625, x: 0.9375, seat: 0.1875, pocket: 0.332 }
    }, { holes: REV_MAX_SPLINE_HOLES }),
    collar(["REV", "MAX_SPLINE", "OD_1_7_8", "SPLIT"], "REV-21-3476", "Narrow", 0.2838, {
        outside: 1.875,
        width: 0.25,
        gap: 0.0625,
        boss: { diameter: 1.51, height: 0.031 },
        screw: { size: "M3", length: 10 / 25.4, x: 0.778, seat: 0.189, pocket: 0.226 }
    }),
    collar(["THRIFTYBOT", "HEX_1_2", "OD_1_1_8", "SPLIT"], "TTB-0002", undefined, 0.2518, THRIFTY_COLLAR, { boreTurned: true }),
    collar(["THRIFTYBOT", "HEX_1_2", "OD_1_1_8", "BALANCED"], "TTB-0013", undefined, 0.2518, THRIFTY_COLLAR, { boreTurned: true }),
    collar(["SWYFT", "HEX_1_2", "OD_1_3_8", "BALANCED"], "SR-HUB-01", "High Strength", 0.3524, {
        outside: 1.378,
        width: 0.4,
        gap: 0.04,
        bore: 0.51,
        screw: { size: "#10-32", length: 0.5, x: 0.469, seat: 0.11, pocket: 0.34 }
    }, {
        boreTurned: true,
        holes: [
            { circle: 1, angles: [90, 270], tapped: true },
            { circle: Math.sqrt(1.25), angles: [63.435, 116.565, 243.435, 296.565], tapped: true }
        ]
    }),
    collar(["SWYFT", "HEX_1_2", "OD_0_84", "ONE_PIECE"], "SR-HUB-03", "Ultra Light", 0.0818, {
        ...SWYFT_LIGHT,
        outside: 0.8412,
        gapEnd: 0.3025,
        bore: 0.505,
        screw: swyftLightScrew(0.3775, 0.2169)
    }, { boreTurned: true, dimensions: { screwHeadOutside: 5.5 / 25.4, earStart: 0.307, earHeight: 0.592, earEnd: 0.4907, earEndHeight: 0.42 } }),
    collar(["SWYFT", "HEX_3_8", "OD_0_87", "ONE_PIECE"], "SHC-0005", undefined, 0.1378, { ...SWYFT_SMALL, screw: { ...SWYFT_SMALL.screw, x: 0.31 } }, { boreTurned: true }),
    collar(["SWYFT", "ROUND_1_2", "OD_1_1_8", "ONE_PIECE"], "SHC-0003", undefined, 0.2787, SWYFT_COLLAR),
    collar(["SWYFT", "ROUND_3_8", "OD_0_87", "ONE_PIECE"], "SHC-0004", undefined, 0.1421, SWYFT_SMALL),
    collar(["SWYFT", "SPLINE_XS", "OD_0_52", "ONE_PIECE"], "SR-COLLAR-HEXSPLINE-CLAMP-01", undefined, 0.0392, {
        ...SWYFT_LIGHT,
        width: 6.5 / 25.4,
        outside: 0.5217,
        gapEnd: 0.19,
        screw: swyftLightScrew(0.2648, 0.0987)
    }, { dimensions: { screwHeadOutside: 5.5 / 25.4, earStart: 0.312, earHeight: 0.438, earEnd: 0.3905, earEndHeight: 0.18, row: 0.25 / 25.4, lipDiameter: 10 / 25.4, lipHeight: 0.5 / 25.4 } }),
    [["SWYFT", "ROUND_8MM", "OD_0_55", "SET_SCREW"], swyftSetScrewCollar]
]);

const SPACER_WIDTHS: Record<string, [string, number]> = {
    IN_1_32: ["1/32", 1 / 32],
    IN_1_16: ["1/16", 1 / 16],
    IN_1_8: ["1/8", 1 / 8],
    IN_1_4: ["1/4", 1 / 4],
    IN_1_2: ["1/2", 1 / 2]
};

function spacers(first: number, outside: string, title: string, part: (id: string) => Pick<Part, "dimensions" | "holes" | "mass">): [Key, Part][] {
    return Object.entries(SPACER_WIDTHS).map(([id, [label, width]], index): [Key, Part] => {
        const { dimensions, ...rest } = part(id);
        return [
            ["WCP", "HXL", outside, id],
            {
                partNumber: `WCP-${first + index}`,
                name: `${label}" WD x HXL Bore x ${title}`,
                material: "SLS_PLASTIC", // TODO: assumed
                dimensions: { ...dimensions, width },
                ...rest
            }
        ];
    });
}

/** SLS nylon's, in g/in^3 (`SLS_PLASTIC`). */
const SLS_DENSITY = 1.01 * 2.54 ** 3;
/** The thicker MotionX spacers' volumes in their STEP files, in cubic inches: they're lightened by pockets left out here. */
const POCKETED_VOLUMES: Record<string, number> = { IN_1_8: 0.3253, IN_1_4: 0.5378, IN_1_2: 0.9433 };

/** Each spacer's width, as its key and name have it, and in inches. */
const WIDTHS: Record<string, [string, number]> = {
    ...SPACER_WIDTHS,
    IN_0_1: ["0.1", 0.1],
    IN_3_16: ["3/16", 3 / 16],
    IN_3_8: ["3/8", 3 / 8],
    IN_1: ["1", 1],
    IN_2: ["2", 2]
};
/** How far across a hex spacer's flats is: The Thrifty Bot's page says so, and the others' are taken as its. */
const HEX_BORE_WIDTHS = { HEX_1_2: 0.51, HEX_3_8: 0.385 }; // TODO: assumed, but for The Thrifty Bot's

interface PlainSpacers {
    vendor: string;
    bore: "HEX_1_2" | "HEX_3_8" | "SPLINE_XS" | "MAX_SPLINE";
    boreName: string;
    outside: string;
    outsideName: string;
    diameter: number;
    material: Material;
    /** By width */
    partNumbers: Record<string, string>;
}

/** A plain round spacer in each width it's sold in. */
function plainSpacers({ vendor, bore, boreName, outside, outsideName, diameter, material, partNumbers }: PlainSpacers): [Key, Part][] {
    return Object.entries(partNumbers).map(([id, partNumber]): [Key, Part] => {
        const [label, width] = WIDTHS[id]!;
        return [
            [vendor, bore, outside, id],
            {
                partNumber,
                name: `${label}" WD x ${boreName} ID x ${outsideName}" OD Spacer`,
                material,
                dimensions: {
                    ...(bore === "HEX_1_2" || bore === "HEX_3_8" ? { bore: HEX_BORE_WIDTHS[bore] } : {}),
                    outside: diameter,
                    width
                }
            }
        ];
    });
}

const numbered = (prefix: string, first: number, widths: readonly string[]): Record<string, string> =>
    Object.fromEntries(widths.map((id, index) => [id, `${prefix}${String(first + index).padStart(4, "0")}`]));
const WCP_HEX_WIDTHS = ["IN_1_32", "IN_1_16", "IN_1_8", "IN_1_4", "IN_1_2", "IN_1", "IN_2"];
const FOUR_WIDTHS = ["IN_1_16", "IN_1_8", "IN_1_4", "IN_1_2"];
/** AndyMark's, by the end of its part numbers. */
const andyMarkNumbers = (part: string): Record<string, string> =>
    Object.fromEntries(
        Object.entries({ IN_1_16: "063", IN_0_1: "100", IN_1_8: "125", IN_3_16: "188", IN_1_4: "250", IN_3_8: "375", IN_1_2: "500", IN_1: "1000" }).map(
            ([id, suffix]) => [id, `${part}-${suffix}`]
        )
    );

// Its store says only plastic, and FRCDesignLib's own are acetal
const WCP_WASHER_PLASTIC: Material = "ACETAL";
const HALF_HEX = { bore: "HEX_1_2", boreName: '1/2" Hex' } as const;
const THREE_EIGHTHS_HEX = { bore: "HEX_3_8", boreName: '3/8" Hex' } as const;
const OD_5_8 = { outside: "OD_5_8", outsideName: "5/8", diameter: 0.625 };
const OD_0_787 = { outside: "OD_0_787", outsideName: "0.787", diameter: 0.787 };

const SPACERS = table([
    // Their stores' product pages
    ...plainSpacers({
        vendor: "WCP",
        ...HALF_HEX,
        outside: "OD_3_4",
        outsideName: "3/4",
        diameter: 0.75,
        material: WCP_WASHER_PLASTIC,
        partNumbers: numbered("WCP-", 786, WCP_HEX_WIDTHS)
    }),
    ...plainSpacers({
        vendor: "WCP",
        ...THREE_EIGHTHS_HEX,
        ...OD_5_8,
        material: WCP_WASHER_PLASTIC,
        partNumbers: numbered("WCP-", 955, WCP_HEX_WIDTHS)
    }),
    ...plainSpacers({
        vendor: "WCP",
        bore: "SPLINE_XS",
        boreName: "8mm SplineXS",
        ...OD_5_8,
        material: WCP_WASHER_PLASTIC,
        partNumbers: numbered("WCP-", 1403, ["IN_1_16", "IN_1_8", "IN_1_4"])
    }),
    // The mixed hex spacer kit's page has their diameters
    ...plainSpacers({ vendor: "ANDYMARK", ...HALF_HEX, ...OD_0_787, material: "POLYCARBONATE", partNumbers: andyMarkNumbers("am-3948") }),
    ...plainSpacers({ vendor: "ANDYMARK", ...THREE_EIGHTHS_HEX, ...OD_5_8, material: "POLYCARBONATE", partNumbers: andyMarkNumbers("am-3947a") }),
    ...plainSpacers({ vendor: "ANDYMARK", ...THREE_EIGHTHS_HEX, ...OD_0_787, material: "POLYCARBONATE", partNumbers: andyMarkNumbers("am-3947") }),
    ...plainSpacers({
        vendor: "REV",
        ...HALF_HEX,
        outside: "OD_0_72",
        outsideName: "0.72",
        diameter: 0.72,
        material: "ACETAL",
        partNumbers: numbered("REV-21-", 2003, FOUR_WIDTHS)
    }),
    ...plainSpacers({
        vendor: "REV",
        bore: "MAX_SPLINE",
        boreName: "MAXSpline",
        outside: "OD_1_1_2",
        outsideName: "1-1/2",
        diameter: 1.5,
        material: "ACETAL",
        partNumbers: numbered("REV-21-", 2540, FOUR_WIDTHS)
    }),
    [
        ["REV", "ROUND_8MM", "OD_15MM", "MM_1_5"],
        {
            partNumber: "REV-21-4483",
            name: "1.5mm WD x 8mm ID x 15mm OD Spacer",
            material: "STAINLESS_STEEL",
            dimensions: { bore: 8.4 / 25.4, outside: 15 / 25.4, width: 1.5 / 25.4 }
        }
    ],
    [
        ["REV", "ROUND_8MM", "OD_0_56", "IN_1_8"],
        {
            partNumber: "REV-21-2078",
            name: '1/8" WD x 8mm ID x 0.56" OD Spacer',
            material: "ACETAL",
            // Its page doesn't give its bore, taken as REV-21-4483's
            dimensions: { bore: 8.4 / 25.4, outside: 0.56, width: 1 / 8 } // TODO: assumed
        }
    ],
    ...plainSpacers({
        vendor: "THRIFTYBOT",
        ...HALF_HEX,
        outside: "OD_0_76",
        outsideName: "0.76",
        diameter: 0.76,
        material: "ACETAL",
        partNumbers: { IN_1_16: "TTB-0017-1/16", IN_1_8: "TTB-0017-1/8", IN_1_4: "TTB-0017-1/4", IN_1_2: "TTB-0017-1/2" }
    }),
    ...spacers(2186, "OD_35MM", "35mm OD Spacer", () => ({ dimensions: { outside: 35 / 25.4 } })),
    // WCP-2191 to WCP-2195's STEP files. The two thickest take a #10 nut in each face
    ...spacers(2191, "OD_2_1_2", '2-1/2" OD MotionX Spacer', (id) => ({
        dimensions: {
            outside: 2.5,
            slotWidth: 0.196,
            ...(id === "IN_1_4" || id === "IN_1_2" ? { nutWidth: 0.375, nutFloor: 0.0787 } : {})
        },
        holes: [{ ...MOTIONX_HOLES, tapped: false }],
        ...(POCKETED_VOLUMES[id] ? { mass: POCKETED_VOLUMES[id] * SLS_DENSITY } : {})
    }))
]);

const BLOCKS = table([
    [
        ["WCP", "MOTION_BLOCK", "HXL"],
        {
            partNumber: "WCP-2023",
            name: '2" HXL Bore Motion Block (Centered)',
            material: "ALUMINUM", // TODO: assumed
            // Web-WCP-2023.pdf, and the bearing recess's depth from WCP's docs
            dimensions: {
                width: 2,
                height: 2.75,
                thickness: 0.25,
                padHeight: 0.125,
                tubeHeight: 2.005,
                padGap: 1.005,
                recessDiameter: 1.38,
                recessDepth: 0.0625
            },
            holes: [{ circle: 2, angles: MOTIONX_ANGLES, tapped: true }],
            // Its STEP file's volume, in 6061: it's lightened by pockets left out here
            mass: 34.2
        }
    ],
    [
        ["WCP", "TUBE_MOUNT", "HXL"],
        {
            partNumber: "WCP-2392",
            name: 'HXL Bore to 2" x 1" x 0.125" Box Tube (#10-32 Tapped)',
            material: "ALUMINUM", // TODO: assumed
            // Web-WCP-2392.pdf, and its plug's hollow from its STEP file
            dimensions: {
                width: 2,
                thickness: 1,
                boreHeight: 1,
                plugWidth: 1.74,
                plugThickness: 0.74,
                plugLength: 1.25,
                hollowWidth: 1.38,
                hollowThickness: 0.38
            },
            holes: [{ circle: 1.5, angles: [30, 90, 150, 210, 270, 330], tapped: true }]
        }
    ]
]);

/** REV's bearing blocks: a plate on each side of a tube, held by the screws between them (their STEP files). */
function bearingBlock(partNumber: string, title: string, mass: number, dimensions: Record<string, number>): Part {
    return {
        partNumber,
        name: `MAXSpline ${title} Bearing Block`,
        material: "ALUMINUM",
        dimensions: { thickness: 1.5, plateWidth: 0.25, lip: 0.125, cornerRadius: 0.1875, filletRadius: 0.375, cornerY: 0.6875, tubeY: 0.5, ...dimensions },
        // Its product page's
        mass
    };
}
BLOCKS.set(["REV", "BEARING_BLOCK_1X1", "MAX_SPLINE"], bearingBlock("REV-21-2551", "1x1", 41.5, { edgeX: 0.75, edgeY: 0.75, cornerX: 0.6875, tubeX: 0.5, offset: 0, screws: 2 }));
BLOCKS.set(["REV", "BEARING_BLOCK_2X1", "MAX_SPLINE"], bearingBlock("REV-21-2550", "2x1", 84, { edgeX: 1.25, edgeY: 0.8125, cornerX: 1.1875, tubeX: 1, offset: 0.0625, screws: 4, tubeHole: 1 }));

/**
 * Couplers, which clamp the ends of two shafts. Each row of screws is `screwRows` along the shaft; a balanced one's two
 * screws in a row face opposite ways, and an alternating one's rows do.
 */
const COUPLERS = table([
    [
        ["WCP", "HEX_1_2"],
        {
            partNumber: "WCP-0801",
            name: '1/2" Hex Shaft Coupler',
            material: "ALUMINUM",
            // Web-WCP-0801.pdf and its STEP file
            dimensions: {
                ...{ outside: 1, flats: 0.8788, width: 1.5, gap: 0.0394, bore: 0.505, screwSpacing: 0.772, screwDiameter: 0.112 },
                ...{ screwHeadDiameter: 0.1875, screwHeadEnd: 0.2104, screwKey: 0.0938, screwEnd: 0.2766, screwHoleDiameter: 0.089, crossHole: 0.165, crossHoleAt: 0.375 }
            },
            screwRows: [-0.5625, -0.1875, 0.1875, 0.5625],
            screwsFace: "BY_END",
            // Its store's
            mass: 33.6
        }
    ],
    [
        ["WCP", "ROUND_1_4"],
        {
            partNumber: "WCP-0043",
            name: '1/4" ID to 1/4" ID Helical Beam Coupler',
            material: "ALUMINUM",
            // Web-WCP-0043.pdf and its STEP file
            dimensions: {
                ...{ outside: 1, width: 1, gap: 0.04, gapEnd: 0.255, bore: 0.25, screwSpacing: 0.66, screwDiameter: 0.112 },
                ...{ screwHeadDiameter: 0.1908, screwHeadEnd: 0.247, screwKey: 0.0938, screwEnd: 0.236, screwHoleDiameter: 0.12, beamSlot: 0.015, beamWall: 0.1 }
            },
            screwRows: [-0.3775, 0.3775],
            screwsFace: "ONE_SIDE",
            // Its store's
            mass: 30.4
        }
    ],
    [
        ["ANDYMARK", "HEX_1_2"],
        {
            partNumber: "am-1560",
            name: "0.5 in. Hex and Keyed Shaft Coupling",
            material: "ALUMINUM",
            silver: true,
            // Its drawing
            dimensions: {
                ...{ outside: 1.25, width: 1.5, gap: 0.08, bossHeight: 0.03, bossDiameter: 0.75, bore: 0.515, keyWidth: 0.129, keyReach: 0.632 },
                ...{ screwSpacing: 0.876, screwDiameter: 0.19, screwHeadDiameter: 0.33, screwHeadEnd: 0.355, screwKey: 0.1563, screwEnd: 0.335, screwHoleDiameter: 0.159 }
            },
            screwRows: [-0.375, 0.375],
            screwsFace: "BY_SIDE",
            // Its store's
            mass: 63
        }
    ],
    [
        ["ANDYMARK", "HEX_3_8"],
        {
            partNumber: "am-1716",
            name: "0.375 in. Hex Shaft Coupling",
            material: "ALUMINUM",
            silver: true,
            // Its drawing
            dimensions: {
                ...{ outside: 1, width: 1, gap: 0.08, bossHeight: 0.03, bossDiameter: 0.53, bore: 0.385 },
                ...{ screwSpacing: 0.7, screwDiameter: 0.19, screwHeadDiameter: 0.33, screwHeadEnd: 0.36, screwKey: 0.1563, screwEnd: 0.33, screwHoleDiameter: 0.159 }
            },
            screwRows: [-0.25, 0.25],
            screwsFace: "BY_SIDE",
            // Its STEP file's volume, its screws' in steel
            mass: 33
        }
    ]
]);

const storePage = productPages(definitionFiles(), dirname(dirname(modulePath(import.meta.url))));

export function productUrl(vendor: string, partNumber: string): string {
    if (vendor === "WCP") return `https://wcproducts.com/products/${partNumber.toLowerCase()}`;
    const page = storePage(vendor, partNumber);
    if (page === undefined) throw new Error(`${vendor}'s store has no page for ${partNumber}`);
    return page;
}

// Studios

interface StudioSpec {
    feature: string;
    tab: string;
    parts: KeyMap<Key, Part>;
    /** Each choice's label, enum and default, in the order of the parts' keys. */
    inputs: Readonly<Record<string, readonly [string, Enum, string]>>;
}

const VENDOR_INPUT = ["Vendor", ShaftHardwareVendor, "WCP"] as const;

const SPECS: Record<string, StudioSpec> = {
    hub: {
        feature: "libraryShaftHub",
        tab: "Hub",
        parts: HUBS,
        inputs: {
            vendor: VENDOR_INPUT,
            hubType: ["Type", HubType, "MOTIONX"],
            material: ["Material", HubMaterial, "ALUMINUM"],
            bore: ["Bore", HubBore, "HEX_1_2"],
            outside: ["Outside", HubOutside, "HXL"],
            holes: ["Holes", HubHoles, "TAPPED"]
        }
    },
    rollerHub: {
        feature: "libraryRollerHub",
        tab: "Roller hub",
        parts: ROLLER_HUBS,
        inputs: {
            vendor: VENDOR_INPUT,
            hubType: ["Type", RollerHubType, "ROLLER"],
            material: ["Material", HubMaterial, "ALUMINUM"],
            bore: ["Bore", HubBore, "ROUND_7_8"],
            outside: ["Outside", HubOutside, "HXL"],
            end: ["Other end", HubEnd, "FLANGE"],
            holes: ["Holes", HubHoles, "TAPPED"]
        }
    },
    stubShaft: {
        feature: "libraryStubShaft",
        tab: "Stub shaft",
        parts: STUB_SHAFTS,
        inputs: {
            vendor: VENDOR_INPUT,
            diameter: ["Diameter", StubShaftDiameter, "IN_1_2"],
            length: ["Length", StubShaftLength, "IN_1_3_4"]
        }
    },
    adapter: {
        feature: "libraryShaftAdapter",
        tab: "Shaft adapter",
        parts: ADAPTERS,
        inputs: {
            vendor: VENDOR_INPUT,
            bore: ["Bore", AdapterBore, "SPLINE_XS"],
            length: ["Length", AdapterLength, "IN_1"]
        }
    },
    printInsert: {
        feature: "libraryPrintInsert",
        tab: "3D-print insert",
        parts: PRINT_INSERTS,
        inputs: { vendor: VENDOR_INPUT, bore: ["Bore", PrintInsertBore, "HEX_1_2"] }
    },
    collar: {
        feature: "libraryShaftCollar",
        tab: "Shaft collar",
        parts: COLLARS,
        inputs: {
            vendor: VENDOR_INPUT,
            bore: ["Bore", CollarBore, "HEX_1_2"],
            outside: ["Outside", CollarOutside, "OD_1"],
            collarType: ["Type", CollarType, "ONE_PIECE"]
        }
    },
    spacer: {
        feature: "libraryShaftSpacer",
        tab: "Shaft spacer",
        parts: SPACERS,
        inputs: {
            vendor: VENDOR_INPUT,
            bore: ["Bore", SpacerBore, "HEX_1_2"],
            outside: ["Outside", SpacerOutside, "OD_35MM"],
            width: ["Width", SpacerWidth, "IN_1_8"]
        }
    },
    block: {
        feature: "libraryShaftBlock",
        tab: "Shaft block",
        parts: BLOCKS,
        inputs: { vendor: VENDOR_INPUT, blockType: ["Type", ShaftBlockType, "MOTION_BLOCK"], bore: ["Bore", ShaftBlockBore, "HXL"] }
    },
    coupler: {
        feature: "libraryShaftCoupler",
        tab: "Shaft coupler",
        parts: COUPLERS,
        inputs: { vendor: VENDOR_INPUT, bore: ["Bore", CouplerBore, "HEX_1_2"] }
    }
};

const LOOKUPS = Object.fromEntries(
    Object.entries(SPECS).map(([name, { inputs, parts }]) => [name, new LookupTable(Object.keys(inputs), parts.keys())])
);

const ALL_STUDIOS: Record<string, ConfiguredStudio> = Object.fromEntries(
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
        return partManifest(this.values, {
            name: this.name,
            vendor: VENDORS[this.key[0] as keyof typeof VENDORS].company,
            partNumber: this.part.partNumber,
            material: MATERIAL_NAMES[this.part.material],
            url: productUrl(this.key[0]!, this.part.partNumber)
        });
    }
}
export { Record_ as Record };

const ALL_RECORDS: Record<string, KeyMap<Key, Record_>> = Object.fromEntries(
    Object.entries(SPECS).map(([name, { parts }]) => [
        name,
        new KeyMap(
            keyOf,
            parts.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUPS[name]!.shown(key), key, part)])
        )
    ])
);

/** The studios named, and their records, as a definition exports them. */
export function studiosNamed(names: readonly string[]): { studios: typeof ALL_STUDIOS; records: typeof ALL_RECORDS } {
    return {
        studios: Object.fromEntries(names.map((name) => [name, ALL_STUDIOS[name]!])),
        records: Object.fromEntries(names.map((name) => [name, ALL_RECORDS[name]!]))
    };
}

export const { studios: STUDIOS, records: RECORDS } = studiosNamed(["hub", "adapter", "printInsert", "collar", "block", "coupler"]);

// Where each studio was last released: `fs release shaftHardware` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const holesFields = ({ circle, angles, tapped, size }: Holes): string =>
    `{ "circle" : ${inch(circle)}, "angles" : [${angles.join(", ")}], "tapped" : ${tapped}${size ? `, "size" : "${size}"` : ""} }`;

const stepsField = (steps: readonly Step[]): string => `[${steps.map((step) => `[${step.map((each) => inch(each)).join(", ")}]`).join(", ")}]`;

/** Lengths given in millimeters, which stay in them. */
const METRIC = [1.5, 2, 5.02, 8.04, 8.4, 13.75, 15, 20, 22, 35];

function lengthOf(value: number): string {
    const metric = METRIC.find((each) => each / 25.4 === value);
    return metric === undefined ? inch(value) : mm(metric);
}

/** What of a part's dimensions are counts. */
const COUNTS = new Set(["teeth", "screws"]);

function partFields(key: Key, { partNumber, name, material, dimensions, profile, holes, steps, seats, screwRows, screwsFace, boreTurned, silver, mass }: Part): string {
    const lengths = Object.entries(dimensions).map(([field, value]): [string, string] => [
        field,
        COUNTS.has(field) ? String(value) : lengthOf(value)
    ]);
    return fsFields({
        ...Object.fromEntries(lengths),
        ...(profile === undefined ? {} : { profile }),
        holes: `[${(holes ?? []).map(holesFields).join(", ")}]`,
        ...(steps ? { steps: stepsField(steps) } : {}),
        ...(seats ? { seats: stepsField(seats) } : {}),
        ...(screwRows ? { screwRows: `[${screwRows.map((each) => inch(each)).join(", ")}]`, screwsFace: string(screwsFace!) } : {}),
        ...(boreTurned ? { boreTurned: "true" } : {}),
        ...(silver ? { silver: "true" } : {}),
        material: string(material),
        ...(mass === undefined ? {} : { mass: `${Number(mass.toFixed(1))} * gram` }),
        url: string(productUrl(key[0]!, partNumber)),
        name: string(name),
        vendor: string(VENDORS[key[0] as keyof typeof VENDORS].company),
        partNumber: string(partNumber)
    });
}

function partsTable(constant: string, doc: string, name: string): Code {
    const { inputs, parts } = SPECS[name]!;
    const entries = parts.items().map(([key, part]): [Key, string] => [key, partFields(key, part)]);
    const enums = Object.values(inputs).map(([, enumeration]) => enumeration);
    return new Code(`/** ${doc} */\nexport const ${constant} = ${nested(entries, enums)};`);
}

export const CONTENTS = [
    new Import("released/printAdapter/printAdapterProfiles.gen.fs"),
    new Import("released/splineProfile/splineProfiles.gen.fs"),
    new Import("core/profileSide.fs"),
    ShaftHardwareVendor,
    HubType,
    RollerHubType,
    HubMaterial,
    HubBore,
    HubOutside,
    HubEnd,
    HubHoles,
    StubShaftDiameter,
    StubShaftLength,
    AdapterBore,
    AdapterLength,
    PrintInsertBore,
    CollarBore,
    CollarOutside,
    CollarType,
    SpacerBore,
    SpacerOutside,
    SpacerWidth,
    ShaftBlockType,
    ShaftBlockBore,
    CouplerBore,
    partsTable("SHAFT_HUBS", "The hubs each vendor sells, by the hub feature's parameters in order.", "hub"),
    partsTable("ROLLER_HUBS", "The roller hubs each vendor sells, by the roller hub feature's parameters in order.", "rollerHub"),
    partsTable("STUB_SHAFTS", "The stub shafts each vendor sells, by the stub shaft feature's parameters in order.", "stubShaft"),
    partsTable("SHAFT_ADAPTERS", "The shaft adapters each vendor sells, by the adapter feature's parameters in order.", "adapter"),
    partsTable("PRINT_INSERTS", "The 3D print inserts each vendor sells, by the insert feature's parameters in order.", "printInsert"),
    partsTable("SHAFT_COLLARS", "The shaft collars each vendor sells, by the collar feature's parameters in order.", "collar"),
    partsTable("SHAFT_SPACERS", "The shaft spacers each vendor sells, by the spacer feature's parameters in order.", "spacer"),
    partsTable("SHAFT_BLOCKS", "The shaft blocks each vendor sells, by the block feature's parameters in order.", "block"),
    partsTable("SHAFT_COUPLERS", "The shaft couplers each vendor sells, by the coupler feature's parameters in order.", "coupler")
];

// FRCDesign's manifest

/** A part set's manifest, for FRCDesign: its studios and records. */
export function manifest(
    { studios, records }: ReturnType<typeof studiosNamed>,
    locations: ReturnType<typeof readLocations>,
    source: string
): Record<string, unknown> {
    return {
        source: `featurescripts/shaftHardware/${source}`,
        studios: studiosManifest(studios, records, locations),
        vendors: vendorsManifest(
            ShaftHardwareVendor,
            ShaftHardwareVendor.values.filter((vendor) =>
                Object.values(records).some((parts) => parts.keys().some(([each]) => each === vendor))
            )
        )
    };
}

export const EXPORTS = {
    "shaftHardware.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
