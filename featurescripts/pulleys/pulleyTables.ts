/**
 * Timing pulleys, generated for FRCDesignApp, by vendor, belt, bore, teeth (and material) and width: WCP's HTD 5 mm
 * SplineXS, 1/2 in. hex and HXL pulleys, and each vendor's others FRCDesignLib carries whose STEP files their sites
 * publish (`MEASURED_PULLEYS`). Run `npm run fs -- gen` after editing.
 *
 * This is the source of three things, which must agree:
 *
 * - pulleyTables.gen.fs: the enums and data the pulley feature builds from.
 * - The configuration of the Part Studio exposing it (`STUDIOS`), built by `fs build pulleys`: an input per feature
 *   parameter, laid out by `LookupTable` from what's made, so each offers only what's made with the choices before it.
 * - pulleys.gen.json: the same catalog for FRCDesign, which inserts the studio with a configuration of these option ids.
 *   FRCDesign stores those configurations in documents, so never rename or remove a released option id; add new ones.
 *
 * WCP's aluminum HTD pulleys are drawn from dimensions measured from its STEP files (vendor/, gzipped), which agree with
 * their drawings (vendor/Web-*): their teeth, flanges and widths. Both widths of a pulley share its shape: the 15 mm one
 * is the 9 mm one with its teeth, and all beyond them, 7.9375 mm wider. Its teeth are Robot pulley's HTD 5 mm profile,
 * which is WCP's simplest (12T's and 15T's: a 1.499 mm groove with 0.432 mm fillets, to Robot pulley's 1.49 mm and
 * 0.42 mm).
 *
 * The rest are layered: Robot pulley's teeth for their belt, round their vendor's own model cut into layers. WCP's HXL
 * pulleys are molded plastic (`MOLDED_SHAPES`, `SECTIONS`): a 9 mm one is two halves screwed together, each with its
 * flange, and a 5/16 in. slice has no flanges. Every other vendor's is `MEASURED_PULLEYS`, measured by `measurePulley`.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, mm, number, string } from "../../fs/src/cli/tables.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import * as geometry from "../../fs/src/eval/geometry.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
// Each molded pulley's sections, measured from WCP's STEP files by `npx tsx featurescripts/pulleys/pulleyTables.ts
// sections <folder of WCP's STEP files>` (see `measureSections`)
export const SECTIONS_PATH = join(FOLDER, "vendor", "hxl-sections.json");
// Each molded pulley's measured layers, by part number: what `measureSections` last wrote
export const SECTIONS: Record<string, SectionLayer[]> = definitionFiles().stat(SECTIONS_PATH) !== null
    ? JSON.parse(definitionFiles().readText(SECTIONS_PATH))
    : {};

// What the vendors' measured pulleys are built from (see `measured`): `npx tsx featurescripts/pulleys/pulleyTables.ts
// measure <folder of their STEP files>` writes it
export const MEASURED_PATH = join(FOLDER, "vendor", "measured.json");
export const MEASURED: Record<string, Measured> = definitionFiles().stat(MEASURED_PATH) !== null
    ? JSON.parse(definitionFiles().readText(MEASURED_PATH))
    : {};

export const PulleyVendor = new Enum("PulleyVendor", ["WCP", "AM", "LAI", "REV", "TTB"], { WCP: "WCP", AM: "AM", LAI: "LAI", REV: "REV", TTB: "TTB" });
const VENDOR_NAMES: Record<string, string> = {
    WCP: "West Coast Products",
    AM: "AndyMark",
    LAI: "Last Anvil Innovations",
    REV: "REV Robotics",
    TTB: "The Thrifty Bot"
};
export const PulleyBelt = new Enum("PulleyBelt", ["HTD_5MM", "GT2_3MM"], { HTD_5MM: "HTD 5mm", GT2_3MM: "GT2 3mm" });
// Each belt's teeth, as Robot pulley draws them: their pitch, and how far in from the pitch circle their lands and roots are
const BELTS: Record<string, { pitch: number; land: number; root: number }> = {
    HTD_5MM: { pitch: 5, land: 0.57, root: 1.16 + 1.49 },
    GT2_3MM: { pitch: 3, land: 0.38, root: 0.73 + 0.87 }
};
export const PulleyBore = new Enum(
    "PulleyBore",
    ["SPLINE_XS", "HEX_1_2", "HEX_3_8", "HXL", "FALCON", "KEY_8MM", "RS550", "RS775", "BEARING", "HUB"],
    {
        SPLINE_XS: "SplineXS",
        HEX_1_2: "1/2 in hex",
        HEX_3_8: "3/8 in hex",
        HXL: "HXL",
        FALCON: "Falcon spline",
        KEY_8MM: "8mm keyed",
        RS550: "550 motor",
        RS775: "775 motor",
        BEARING: "1.125 in bearing",
        HUB: "Hub"
    }
);
export const PulleyMaterial = new Enum("PulleyMaterial", ["ALUMINUM", "PLASTIC"], { ALUMINUM: "Aluminum", PLASTIC: "Plastic" });
export const PulleyWidth = new Enum("PulleyWidth", ["MM_9", "MM_15", "MM_18", "MM_18_5", "MM_15_X2", "IN_5_16"], {
    MM_9: "9 mm",
    MM_15: "15 mm",
    MM_18: "18 mm",
    MM_18_5: "18.5 mm",
    MM_15_X2: "2x 15 mm",
    IN_5_16: "5/16 in"
});

const PAGES: Record<string, string> = {
    SPLINE_XS: "https://wcproducts.com/products/splinexs-htd-timing-pulleys",
    HEX_1_2: "https://wcproducts.com/products/htd-timing-pulleys",
    HXL: "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys"
};
// How WCP's pages name each bore, in its pulleys' names
const BORE_NAMES: Record<string, string> = { SPLINE_XS: "8mm SplineXS Bore", HEX_1_2: '1/2" Hex Bore', HXL: "HXL Bore" };

/**
 * A width's teeth, across, and its whole width, from its hub's end to the other's (the drawings' Inner Width and
 * Overall Width), in mm.
 */
export interface Width {
    // As WCP's pulleys' names give it
    label: string;
    teethWidth: number;
    overallWidth: number;
}

export const WIDTHS: Record<string, Width> = {
    // 0.405 in. and 9/16 in.
    MM_9: { label: "9mm", teethWidth: 10.2875, overallWidth: 14.2875 },
    // 0.7175 in. and 7/8 in.
    MM_15: { label: "15mm", teethWidth: 18.225, overallWidth: 22.225 }
};

/**
 * A molded pulley's widths: Web-HXL Bore Plastic Pulleys.pdf's 0.556 in. overall, and a slice's 5/16 in. between its
 * faces (its bosses stand out of them). A 9 mm one's is its sections' (`moldedWidths`): WCP-2042's is 0.5625 in.
 */
export const MOLDED_WIDTHS: Record<string, Width> = {
    // Its teeth 7/16 in., between flanges `MOLDED_FLANGE_THICKNESS` thick
    MM_9: { label: "9mm", teethWidth: 11.1125, overallWidth: 14.1125 },
    IN_5_16: { label: '5/16"', teethWidth: 7.9375, overallWidth: 7.9375 }
};

/** A molded pulley's flanges and engraving, in mm, from its 9 mm pulley's STEP file; the rest is its sections. */
export interface MoldedShape {
    flangeDiameter: number;
    textInnerDiameter: number;
    textOuterDiameter: number;
}

// Each flange's rim: a 45° chamfer toward the teeth, and a round on its face
const MOLDED_FLANGE_THICKNESS = 1.5;
const MOLDED_RIM_CHAMFER = 0.9;
const MOLDED_RIM_ROUND = 0.25;
const MOLDED_TEXT_DEPTH = 0.3;

// Their flanges' diameters are the drawing's Outer Diameters
const MOLDED_SHAPES: Record<number, MoldedShape> = {
    // WCP-2036
    30: { flangeDiameter: 50.8, textInnerDiameter: 42.154, textOuterDiameter: 48.446 },
    // WCP-2038
    36: { flangeDiameter: 60.325, textInnerDiameter: 51.73, textOuterDiameter: 57.958 },
    // WCP-2040
    42: { flangeDiameter: 69.85, textInnerDiameter: 60.642, textOuterDiameter: 67.474 },
    // WCP-2042
    48: { flangeDiameter: 79.375, textInnerDiameter: 70.198, textOuterDiameter: 76.994 },
    // WCP-2044
    60: { flangeDiameter: 98.425, textInnerDiameter: 89.29, textOuterDiameter: 96.136 },
    // WCP-2046
    72: { flangeDiameter: 117.475, textInnerDiameter: 108.366, textOuterDiameter: 115.15 }
};

/** What a pulley's flanges and hub are, in mm, the same at both widths. */
export interface Shape {
    // The flanges: 1 mm thick rings pressed on the hub, flat out to `flatDiameter` (on their outside) and then flared
    // away from the belt by `flareAngle` (degrees) to `flangeDiameter`
    flangeDiameter: number;
    flatDiameter: number;
    flareAngle: number;
    // What the flanges sit on, reaching `hubLength` past each
    hubDiameter: number;
    // Past the hub to the pulley's ends; or the hub reaches them
    bossDiameter?: number;
    // A pocket in each side, from the boss to `pocketDiameter`, down to a web `webThickness` thick, its corners filleted
    pocketDiameter?: number;
    // WCP's engraving: a band of the flange's outside, between these diameters
    textInnerDiameter: number;
    textOuterDiameter: number;
}

const FLANGE_THICKNESS = 1;
// Past each flange, but on pulleys whose hub reaches their ends
const HUB_LENGTH = 0.75;
const WEB_THICKNESS = 3.175;
const POCKET_FILLET = 1;
// A 1/16 in. slot across the hub's end on the engraved side, toward the tooth count, from the bore to the boss's edge
const NOTCH_WIDTH = 1.5875;
// How deep it is: through a boss, a little past it where the boss stands in a pocket, or 1 mm into a hub
const NOTCH_DEPTH = { boss: 0.25, pocketBoss: 0.794, hub: 1 };
// How deep WCP etches it: 0.001 in.
const ENGRAVING_DEPTH = 0.0254;

const SPLINE_XS_BOSS = 11.112;
const HEX_BOSS = 19.05;

/**
 * Each tooth count's flanges and hub, from its 9 mm SplineXS pulley's STEP file. Its 1/2 in. hex pulley's are the same
 * (`HEX_SHAPES` has what differs).
 */
const SHAPES: Record<number, Shape> = {
    // WCP-2576: its flanges' rims are cut square to their flare
    12: { flangeDiameter: 23, flatDiameter: 20, flareAngle: 15, hubDiameter: 14, textInnerDiameter: 15.346, textOuterDiameter: 18.562 },
    // WCP-1801
    14: { flangeDiameter: 26, flatDiameter: 21.5, flareAngle: 9.5, hubDiameter: 17, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 17.474, textOuterDiameter: 20.828 },
    // WCP-2253
    15: { flangeDiameter: 28, flatDiameter: 24, flareAngle: 10, hubDiameter: 17.8, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 19.246, textOuterDiameter: 22.48 },
    // WCP-1802
    16: { flangeDiameter: 29, flatDiameter: 24.5, flareAngle: 9.5, hubDiameter: 20, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 20.514, textOuterDiameter: 23.858 },
    // WCP-1805 (the 15 mm one: WCP-1634, the 9 mm one, is `ODD_SHAPES`'s)
    18: { flangeDiameter: 32, flatDiameter: 27.5, flareAngle: 9.5, hubDiameter: 23, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 23.532, textOuterDiameter: 26.85 },
    // WCP-2254
    20: { flangeDiameter: 36, flatDiameter: 31, flareAngle: 15, hubDiameter: 25, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 26.368, textOuterDiameter: 29.538 },
    // WCP-2255
    24: { flangeDiameter: 42, flatDiameter: 38, flareAngle: 9.5, hubDiameter: 30.5, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 31.714, textOuterDiameter: 36.478 },
    // WCP-2256
    30: { flangeDiameter: 51, flatDiameter: 46.6, flareAngle: 9.5, hubDiameter: 39, bossDiameter: SPLINE_XS_BOSS, pocketDiameter: 34.238, textInnerDiameter: 40.746, textOuterDiameter: 45.468 },
    // WCP-2257
    36: { flangeDiameter: 60, flatDiameter: 56, flareAngle: 9.5, hubDiameter: 47, bossDiameter: SPLINE_XS_BOSS, pocketDiameter: 42.238, textInnerDiameter: 49.752, textOuterDiameter: 54.476 }
};

/** What a 1/2 in. hex pulley's shape changes from its SplineXS one's: a bigger boss, and taller text. */
const HEX_SHAPES: Record<number, Partial<Shape>> = {
    // WCP-1420: no boss
    15: { bossDiameter: undefined, textInnerDiameter: 18.142, textOuterDiameter: 23.25 },
    // WCP-0563
    18: { bossDiameter: HEX_BOSS },
    // WCP-1754
    20: { bossDiameter: HEX_BOSS, textInnerDiameter: 27.138, textOuterDiameter: 30.46 },
    // WCP-0564
    24: { bossDiameter: HEX_BOSS, textInnerDiameter: 30.674, textOuterDiameter: 37.404 },
    // WCP-0565
    30: { bossDiameter: HEX_BOSS, textInnerDiameter: 39.31, textOuterDiameter: 46.038 },
    // WCP-0990
    36: { bossDiameter: HEX_BOSS, textInnerDiameter: 48.066, textOuterDiameter: 54.68 }
};

/** A pulley's own hub, where it isn't its shape's: WCP-1634's is shorter, with a deeper notch. */
const ODD_HUBS: Record<string, { hubLength: number; notchDepth: number }> = {
    "WCP-1634": { hubLength: 0.65, notchDepth: 0.35 }
};

/**
 * A pulley measured from its vendor's STEP file (`MEASURED`), and how its vendor names and sells it. `file` is its STEP
 * file's name, where it isn't its part number's.
 */
export interface MeasuredSpec {
    vendor: string;
    belt: string;
    bore: string;
    teeth: number;
    material: string;
    width: string;
    partNumber: string;
    name: string;
    url: string;
    file?: string;
    // Solids under this share of its biggest's volume are screws and nuts, left out: 3%, but where they're bigger
    screws?: number;
    // Where a vendor makes two of the same teeth, bore and width: the other, as Last Anvil's reinforced pulleys
    reinforced?: boolean;
}

const WCP_GT2 = "https://wcproducts.com/products/gt2-timing-pulleys-belts";
const WCP_HTD = "https://wcproducts.com/products/htd-timing-pulleys";
const AM = "https://andymark.com/products/";
const TTB = "https://www.thethriftybot.com/products/";
const LAI = "https://lastanvil.com/products/";

/** Every measured pulley: each vendor's, as its pages list them. */
export const MEASURED_PULLEYS: MeasuredSpec[] = [
    ...(
        [
            [24, "WCP-0662"],
            [36, "WCP-0663"],
            [48, "WCP-0664"],
            [60, "WCP-0665"]
        ] as const
    ).map(([teeth, partNumber]) => ({
        vendor: "WCP", belt: "GT2_3MM", bore: "HEX_1_2", teeth, material: "ALUMINUM", width: "MM_9", partNumber,
        name: `${teeth}t x 9mm Wide Aluminum Pulley (GT2 3mm, 1/2" Hex Bore)`, url: WCP_GT2
    })),
    { vendor: "WCP", belt: "GT2_3MM", bore: "SPLINE_XS", teeth: 16, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-1178", name: "16t x 9mm Wide Aluminum Pulley (GT2 3mm, 8mm SplineXS Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "SPLINE_XS", teeth: 16, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-1179", name: "16t x 15mm Wide Aluminum Pulley (GT2 3mm, 8mm SplineXS Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "FALCON", teeth: 16, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-0603", name: "16t x 9mm Wide Aluminum Pulley (GT2 3mm, Falcon Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "FALCON", teeth: 16, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-0318", name: "16t x 15mm Wide Aluminum Pulley (GT2 3mm, Falcon Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "RS550", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-0614", name: "12t x 9mm Wide Aluminum Pulley (GT2 3mm, RS550 Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "GT2_3MM", bore: "RS775", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-0616", name: "12t x 9mm Wide Aluminum Pulley (GT2 3mm, RS775 Bore)", url: WCP_GT2 },
    { vendor: "WCP", belt: "HTD_5MM", bore: "KEY_8MM", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-0076", name: "12t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", url: WCP_HTD },
    { vendor: "WCP", belt: "HTD_5MM", bore: "KEY_8MM", teeth: 12, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-0077", name: "12t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", url: WCP_HTD },
    { vendor: "WCP", belt: "HTD_5MM", bore: "KEY_8MM", teeth: 18, material: "ALUMINUM", width: "MM_9", partNumber: "WCP-1659", name: "18t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", url: WCP_HTD },
    { vendor: "WCP", belt: "HTD_5MM", bore: "FALCON", teeth: 12, material: "ALUMINUM", width: "MM_15", partNumber: "WCP-0319", name: "12t x 15mm Wide Aluminum Pulley (HTD 5mm, Falcon Bore)", url: WCP_HTD },
    { vendor: "REV", belt: "GT2_3MM", bore: "RS550", teeth: 12, material: "ALUMINUM", width: "MM_9", partNumber: "REV-21-1908", name: "GT2 3mm 550 Motor Pinion Pulley - 12 Tooth", url: "https://www.revrobotics.com/550-motor-pinions/" },
    { vendor: "REV", belt: "GT2_3MM", bore: "KEY_8MM", teeth: 16, material: "ALUMINUM", width: "MM_15", partNumber: "REV-21-1909", name: "GT2 3mm NEO Pinion Pulley - 8mm Keyed - 16T", url: "https://www.revrobotics.com/neo-pinions/" },
    { vendor: "AM", belt: "HTD_5MM", bore: "HEX_1_2", teeth: 24, material: "ALUMINUM", width: "MM_9", partNumber: "am-4625", name: "24 Tooth 0.5 in. Hex Bore 5 mm HTD 9 mm Wide Aluminum Pulley", url: `${AM}24-tooth-0-5-in-hex-bore-5-mm-htd-9-mm-wide-aluminum-pulley` },
    { vendor: "AM", belt: "HTD_5MM", bore: "HEX_1_2", teeth: 24, material: "ALUMINUM", width: "MM_18", partNumber: "am-4626", name: "24 Tooth 0.5 in. Hex Bore 5 mm HTD 18 mm Wide Aluminum Pulley", url: `${AM}24-tooth-0-5-in-hex-bore-5-mm-htd-18-mm-wide-aluminum-pulley` },
    { vendor: "AM", belt: "HTD_5MM", bore: "HUB", teeth: 39, material: "PLASTIC", width: "MM_15_X2", partNumber: "am-2361a", name: "39 Tooth HTD Plastic Pulley Kit", url: `${AM}39-tooth-htd-plastic-pulley-kit`, screws: 0.05 },
    { vendor: "AM", belt: "HTD_5MM", bore: "HEX_3_8", teeth: 14, material: "PLASTIC", width: "MM_9", partNumber: "am-4960", name: "14 Tooth 0.375 in. Hex Bore HTD Pulley", url: `${AM}14-tooth-0-375-in-hex-bore-htd-pulley` },
    { vendor: "TTB", belt: "HTD_5MM", bore: "KEY_8MM", teeth: 11, material: "ALUMINUM", width: "MM_18_5", partNumber: "TTB-0061", name: "11 Tooth HTD 8mm Keyed Motor Output Pulley", url: `${TTB}qty-1-11-tooth-htd-8mm-keyed-motor-output-pulley` },
    { vendor: "TTB", belt: "HTD_5MM", bore: "FALCON", teeth: 11, material: "ALUMINUM", width: "MM_18_5", partNumber: "TTB-0062", name: "11 Tooth HTD Falcon Motor Output Pulley", url: `${TTB}qty-1-11-tooth-htd-falcon-motor-output-pulley` },
    { vendor: "TTB", belt: "HTD_5MM", bore: "SPLINE_XS", teeth: 11, material: "ALUMINUM", width: "MM_18_5", partNumber: "TTB-0125", name: "18.5mm Wide 11 Tooth Spline XS Pulley", url: `${TTB}kraken-spline-pulleys` },
    { vendor: "TTB", belt: "HTD_5MM", bore: "BEARING", teeth: 48, material: "ALUMINUM", width: "MM_18_5", partNumber: "TTB-48T", name: "48 Tooth HTD Pulley - Bearing / Hub Bore", url: `${TTB}qty-1-48-tooth-htd-pulley-bearing-hub-bore` },
    ...(
        [
            [18, "240107"],
            [24, "240108"],
            [30, "240109"],
            [36, "240110"]
        ] as const
    ).map(([teeth, partNumber]) => ({
        vendor: "LAI", belt: "HTD_5MM", bore: "HEX_1_2", teeth, material: "ALUMINUM", width: "MM_9", partNumber,
        name: `${teeth}T Pulley HTD 5mm - 9mm Wide`, url: `${LAI}pulley-htd-5-mm`
    })),
    ...(
        [
            [24, "240328"],
            [30, "240329"],
            [36, "240330"]
        ] as const
    ).map(([teeth, partNumber]) => ({
        vendor: "LAI", belt: "HTD_5MM", bore: "HEX_1_2", teeth, material: "ALUMINUM", width: "MM_9", partNumber,
        name: `${teeth}T Pulley RHTD 5mm`, url: `${LAI}reinforced-htd-pulley-5mm`, reinforced: true
    }))
];

/** One pulley a vendor sells, and everything it's built from, in mm. */
export class Pulley {
    constructor(
        readonly bore: string,
        readonly teeth: number,
        readonly width: string,
        readonly partNumber: string,
        readonly spec?: MeasuredSpec
    ) {}

    get vendor(): string {
        return this.spec?.vendor ?? "WCP";
    }

    get belt(): string {
        return this.spec?.belt ?? "HTD_5MM";
    }

    get material(): string {
        return this.spec?.material ?? (this.molded ? "PLASTIC" : "ALUMINUM");
    }

    // Built from layers of its vendor's model: HXL ones, and every measured one
    get layered(): boolean {
        return this.molded || this.spec !== undefined;
    }

    get measured(): Measured {
        const found = MEASURED[this.partNumber];
        if (found === undefined) throw new Error(`${this.partNumber} isn't measured: run pulleyTables.ts measure`);
        return found;
    }

    get molded(): boolean {
        return this.bore === "HXL";
    }

    get moldedShape(): MoldedShape {
        return MOLDED_SHAPES[this.teeth]!;
    }

    get width_(): Width {
        if (this.spec !== undefined) {
            const { teeth, layers } = this.measured;
            const ends = layers.flatMap((layer) => [layer.bottom, layer.top]);
            const overallWidth = pyRound(Math.max(...ends, teeth[1]) - Math.min(...ends, teeth[0]), 4);
            return { label: PulleyWidth.names![this.width]!, teethWidth: pyRound(teeth[1] - teeth[0], 4), overallWidth };
        }
        if (!this.molded) return WIDTHS[this.width]!;
        const width = MOLDED_WIDTHS[this.width]!;
        if (width.overallWidth === width.teethWidth) return width;
        // A 9 mm one's: as wide as its sections reach, less its flanges
        const overallWidth = pyRound(2 * Math.max(...(SECTIONS[this.partNumber] ?? []).map((layer) => layer.top), width.overallWidth / 2), 4);
        return { ...width, overallWidth, teethWidth: pyRound(overallWidth - 2 * MOLDED_FLANGE_THICKNESS, 4) };
    }

    get shape(): Shape {
        return { ...SHAPES[this.teeth]!, ...(this.bore === "HEX_1_2" ? HEX_SHAPES[this.teeth] : {}) };
    }

    get key(): string[] {
        return [this.vendor, this.belt, this.bore, teethOption(this), this.width];
    }

    // As its vendor's pages name it
    get name(): string {
        if (this.spec !== undefined) return this.spec.name;
        if (this.width === "IN_5_16") return `${this.teeth}t x ${this.width_.label} Wide Plastic Pulley Slice (HTD 5mm, ${BORE_NAMES[this.bore]})`;
        return `${this.teeth}t x ${this.width_.label} Wide ${this.molded ? "Plastic" : "Aluminum"} Pulley (HTD 5mm, ${BORE_NAMES[this.bore]})`;
    }

    get url(): string {
        return this.spec?.url ?? PAGES[this.bore]!;
    }

    /** Where its teeth's lands and roots are, and how far a layer reaches within its teeth, in mm from its axis. */
    get radii(): { pitch: number; land: number; root: number; core: number } {
        const belt = BELTS[this.belt]!;
        const pitch = (this.teeth * belt.pitch) / Math.PI / 2;
        const root = pitch - belt.root;
        return { pitch, land: pitch - belt.land, root, core: this.molded ? coreRadius(this) : root - 0.25 };
    }

    /** Its sizes along its axis, from its center: where its teeth, flanges, hub and boss end. */
    get extents(): { teeth: number; flange: number; hub: number; end: number; notchDepth: number } {
        const width = this.width_;
        const shape = this.shape;
        const odd = ODD_HUBS[this.partNumber];
        const teeth = width.teethWidth / 2;
        const flange = teeth + FLANGE_THICKNESS;
        const end = width.overallWidth / 2;
        const hub = shape.bossDiameter === undefined ? end : flange + (odd?.hubLength ?? HUB_LENGTH);
        const notchDepth =
            odd?.notchDepth ??
            (shape.bossDiameter === undefined ? NOTCH_DEPTH.hub : shape.pocketDiameter === undefined ? NOTCH_DEPTH.boss : NOTCH_DEPTH.pocketBoss);
        return { teeth, flange, hub, end, notchDepth };
    }
}

// Each page's pulleys, as it lists them: WCP's 12T SplineXS WCP-1017 and WCP-1018 are its older motor pinions, with
// longer teeth and no boss, so each configuration builds WCP-2576 and WCP-2577
const SPLINE_XS_PART_NUMBERS: [number, string, string][] = [
    [12, "WCP-2576", "WCP-2577"],
    [14, "WCP-1801", "WCP-1803"],
    [15, "WCP-2253", "WCP-2258"],
    [16, "WCP-1802", "WCP-1804"],
    [18, "WCP-1634", "WCP-1805"],
    [20, "WCP-2254", "WCP-2259"],
    [24, "WCP-2255", "WCP-2260"],
    [30, "WCP-2256", "WCP-2261"],
    [36, "WCP-2257", "WCP-2262"]
];
const HEX_PART_NUMBERS: [number, string, string][] = [
    [15, "WCP-1420", "WCP-0562"],
    [18, "WCP-0563", "WCP-0991"],
    [20, "WCP-1754", "WCP-1755"],
    [24, "WCP-0564", "WCP-0992"],
    [30, "WCP-0565", "WCP-0993"],
    [36, "WCP-0990", "WCP-0994"]
];
// Each tooth count's 9 mm pulley and its slice
const HXL_PART_NUMBERS: [number, string, string][] = [
    [30, "WCP-2036", "WCP-2037"],
    [36, "WCP-2038", "WCP-2039"],
    [42, "WCP-2040", "WCP-2041"],
    [48, "WCP-2042", "WCP-2043"],
    [60, "WCP-2044", "WCP-2045"],
    [72, "WCP-2046", "WCP-2047"]
];

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** A pulley's Teeth option: its teeth and material, as `T24_ALUMINUM` and `24T Aluminum`, and `_REINFORCED` if it is. */
function teethOption(pulley: Pulley): string {
    return `T${pulley.teeth}_${pulley.material}${pulley.spec?.reinforced ? "_REINFORCED" : ""}`;
}

function teethName(pulley: Pulley): string {
    return `${pulley.teeth}T ${PulleyMaterial.names![pulley.material]}${pulley.spec?.reinforced ? " (Reinforced)" : ""}`;
}

const ALL_PULLEYS: Pulley[] = [
    ...(
        [
            ["SPLINE_XS", SPLINE_XS_PART_NUMBERS, "MM_15"],
            ["HEX_1_2", HEX_PART_NUMBERS, "MM_15"],
            ["HXL", HXL_PART_NUMBERS, "IN_5_16"]
        ] as const
    ).flatMap(([bore, rows, other]) =>
        rows.flatMap(([teeth, narrow, wide]) => [new Pulley(bore, teeth, "MM_9", narrow), new Pulley(bore, teeth, other, wide)])
    ),
    ...MEASURED_PULLEYS.map((spec) => new Pulley(spec.bore, spec.teeth, spec.width, spec.partNumber, spec))
];

const teethSorted = [...ALL_PULLEYS].sort(
    (a, b) => a.teeth - b.teeth || PulleyMaterial.values.indexOf(a.material) - PulleyMaterial.values.indexOf(b.material) || Number(!!a.spec?.reinforced) - Number(!!b.spec?.reinforced)
);
export const PulleyTeeth = new Enum(
    "PulleyTeeth",
    [...new Set(teethSorted.map(teethOption))],
    Object.fromEntries(ALL_PULLEYS.map((pulley) => [teethOption(pulley), teethName(pulley)]))
);

/** Every pulley, by vendor, belt, bore, teeth (and material) and width, in the order of their enums. */
export const PULLEYS = new KeyMap<Key, Pulley>(
    keyOf,
    [...ALL_PULLEYS]
        .sort((a, b) => {
            const order = (pulley: Pulley) => [
                PulleyVendor.values.indexOf(pulley.vendor),
                PulleyBelt.values.indexOf(pulley.belt),
                PulleyBore.values.indexOf(pulley.bore),
                PulleyTeeth.values.indexOf(teethOption(pulley)),
                PulleyWidth.values.indexOf(pulley.width)
            ];
            const [x, y] = [order(a), order(b)];
            return x.reduce((found, value, i) => found || value - y[i]!, 0);
        })
        .map((pulley): [Key, Pulley] => [pulley.key, pulley])
);
if (PULLEYS.size !== ALL_PULLEYS.length) throw new Error("Two pulleys have the same configuration");

// Molded pulleys' sections

/** A sketch entity of a section, in mm: a line's ends, an arc's start, middle and end, a circle, or a spline's points. */
export type SectionEntity =
    | { line: [number, number, number, number] }
    | { arc: [number, number, number, number, number, number] }
    | { circle: [number, number, number] }
    | { spline: [number, number][] };

/**
 * A layer of a layered pulley, between two heights (mm, from its center): its material's faces, each its loops. Where
 * its faces slope between its ends, `topFaces` are its section at its top, face for face and loop for loop, and it's
 * lofted from one to the other.
 */
export interface SectionLayer {
    bottom: number;
    top: number;
    faces: SectionEntity[][][];
    topFaces?: SectionEntity[][][];
}

/**
 * How far out a molded pulley's sections reach: inside its teeth's roots (Robot pulley's, and WCP's, which are a little
 * deeper) and its engraving, which the feature makes itself.
 */
export function coreRadius(pulley: Pulley): number {
    const root = (pulley.teeth * 5) / Math.PI / 2 - 2.9;
    const width = pulley.width_;
    return width.overallWidth > width.teethWidth ? Math.min(root, pulley.moldedShape.textInnerDiameter / 2 - 0.5) : root;
}

/**
 * Measures each molded pulley's sections from WCP's STEP files in `stepFolder` (`<part number>.step`): its parts but
 * the screws, centered, cut at the middle of each layer between the heights of their faces across the axis,
 * within `coreRadius`. Writes each to `SECTIONS_PATH` as it's measured, beside those already there: `partNumbers`, if
 * any, are the ones to measure.
 */
async function measureSections(stepFolder: string, partNumbers: string[]): Promise<void> {
    const nodeFs = await import("node:fs");
    const { loadGeometryKernel } = await import("../../fs/src/eval/geometry-node.ts");
    const geometry = await import("../../fs/src/eval/geometry.ts");
    await loadGeometryKernel();
    // opencascade.js's typings give its enums and overloads poorly
    const oc = geometry.occ() as any;
    const progress = () => new oc.Message_ProgressRange_1();
    const round = (value: number): number => pyRound(value, 4);
    const point = (p: any): [number, number] => [round(p.X()), round(p.Y())];

    const entity = (edge: any, reversed: boolean): SectionEntity => {
        const curve = new oc.BRepAdaptor_Curve_2(oc.TopoDS.Edge_1(edge));
        let [first, last] = [curve.FirstParameter(), curve.LastParameter()];
        if (reversed) [first, last] = [last, first];
        const at = (t: number) => point(curve.Value(t));
        const type = curve.GetType();
        if (type === oc.GeomAbs_CurveType.GeomAbs_Line) return { line: [...at(first), ...at(last)] };
        if (type === oc.GeomAbs_CurveType.GeomAbs_Circle) {
            const circle = curve.Circle();
            if (Math.abs(Math.abs(last - first) - 2 * Math.PI) < 1e-9) {
                return { circle: [...point(circle.Location()), round(circle.Radius())] };
            }
            return { arc: [...at(first), ...at((first + last) / 2), ...at(last)] };
        }
        return { spline: Array.from({ length: 13 }, (_, i) => at(first + ((last - first) * i) / 12)) };
    };

    const loops = (face: any): SectionEntity[][] => {
        const outer = oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face));
        const wires = [outer];
        const explorer = new oc.TopExp_Explorer_2(face, oc.TopAbs_ShapeEnum.TopAbs_WIRE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
        for (; explorer.More(); explorer.Next()) if (!explorer.Current().IsSame(outer)) wires.push(explorer.Current());
        return wires.map((wire: any) => {
            const found: SectionEntity[] = [];
            const explorer = new oc.BRepTools_WireExplorer_2(oc.TopoDS.Wire_1(wire));
            while (explorer.More()) {
                found.push(entity(explorer.Current(), explorer.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED));
                explorer.Next();
            }
            return found;
        });
    };

    const planeHeight = (face: any): number | undefined => {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Plane) return undefined;
        const plane = surface.Plane();
        return Math.abs(Math.abs(plane.Axis().Direction().Z()) - 1) < 1e-9 ? plane.Location().Z() : undefined;
    };

    const save = (partNumber: string, layers: SectionLayer[]): void => {
        const saved: Record<string, SectionLayer[]> = nodeFs.existsSync(SECTIONS_PATH) ? JSON.parse(nodeFs.readFileSync(SECTIONS_PATH, "utf8")) : {};
        saved[partNumber] = layers;
        const sorted = Object.fromEntries(Object.entries(saved).sort(([a], [b]) => a.localeCompare(b)));
        nodeFs.writeFileSync(SECTIONS_PATH, jsonDumps(sorted) + "\n");
    };
    const wanted = (pulley: Pulley): boolean => pulley.molded && (!partNumbers.length || partNumbers.includes(pulley.partNumber));
    for (const pulley of PULLEYS.values().filter(wanted)) {
        oc.FS.writeFile("/pulley.step", nodeFs.readFileSync(join(stepFolder, `${pulley.partNumber}.step`)));
        const reader = new oc.STEPControl_Reader_1();
        reader.ReadFile("/pulley.step");
        reader.TransferRoots(progress());
        // Its molded parts: the screws are a few cubic millimeters
        const parts = geometry.subshapes(reader.OneShape(), "SOLID").filter((solid: any) => geometry.volumeProperties(solid).volume > 1000);
        // Cut one by one rather than fused, which OpenCascade fails at for some (WCP-2044)
        const [lo, hi] = geometry.shapeBounds(parts);
        const move = new oc.gp_Trsf_1();
        move.SetTranslation_1(new oc.gp_Vec_4(-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -(lo[2] + hi[2]) / 2));
        const shapes = parts.map((part: any) => new oc.BRepBuilderAPI_Transform_2(part, move, true).Shape());

        const heights: number[] = [];
        for (const face of shapes.flatMap((shape: any) => geometry.subshapes(shape, "FACE"))) {
            const z = planeHeight(face);
            if (z !== undefined && !heights.some((each) => Math.abs(each - z) < 1e-4)) heights.push(z);
        }
        heights.sort((a, b) => a - b);
        const core = coreRadius(pulley);
        const layers: SectionLayer[] = [];
        for (let i = 0; i + 1 < heights.length; i++) {
            const [bottom, top] = [heights[i]!, heights[i + 1]!];
            if (top - bottom < 0.02) continue;
            const middle = (bottom + top) / 2;
            const axes = new oc.gp_Ax2_3(new oc.gp_Pnt_3(0, 0, middle - 0.001), new oc.gp_Dir_4(0, 0, 1));
            const slab = new oc.BRepPrimAPI_MakeCylinder_3(axes, core, 0.002).Shape();
            const faces = shapes
                .flatMap((shape: any) => geometry.subshapes(new oc.BRepAlgoAPI_Common_3(shape, slab, progress()).Shape(), "FACE"))
                .filter((face: any) => Math.abs((planeHeight(face) ?? Infinity) - (middle - 0.001)) < 1e-6)
                .map(loops);
            const previous = layers.at(-1);
            if (previous !== undefined && JSON.stringify(previous.faces) === JSON.stringify(faces)) {
                previous.top = round(top);
            } else {
                layers.push({ bottom: round(bottom), top: round(top), faces });
            }
        }
        save(pulley.partNumber, layers);
        console.log(`${pulley.partNumber}: ${layers.length} layers, from ${round(lo[2] - (lo[2] + hi[2]) / 2)} to ${round(hi[2] - (lo[2] + hi[2]) / 2)}`);
    }
}

// Measuring other vendors' pulleys

/**
 * What's measured of a pulley: where its teeth are along its axis and its layers, in mm from its center, and its
 * model's volume (mm³) and size across X, Y and Z, to check what's built from them against.
 */
export interface Measured {
    teeth: [number, number];
    layers: SectionLayer[];
    volume: number;
    size: [number, number, number];
    // Each cone about its axis, as the sliver of it a layer leaves: its corners (radius, height), in mm
    cones?: [number, number][][];
}

/** A pulley to measure: its file, and where its teeth's roots and lands are, in mm from its axis. */
export interface MeasureTarget {
    partNumber: string;
    file: string;
    // Solids under this share of its biggest solid's volume are its screws and nuts
    screws: number;
    rootRadius: number;
    landRadius: number;
    // Within its teeth, its sections reach this far: the rest is Robot pulley's teeth
    coreRadius: number;
}

// opencascade.js's typings give its enums and overloads poorly
type Oc = any;
type OcShape = any;

const round4 = (value: number): number => pyRound(value, 4);
// Layers thinner than this are an edge's sliver: they take the layer below's section. Engraving, 0.001 in. deep, is kept
const THIN_LAYER = 0.08;
const ENGRAVED_LAYER = 0.0254;
// How thick a slice of the model a section is cut from, upward from its height
const SLAB = 0.002;
// How far inside a layer's end its section is cut where a face lies across Z there
const INSET = 0.003;
// How far a rim's cone's sliver reaches past its full end's radius
const SLIVER_MARGIN = 0.05;
// The most a cone, torus or other curved face is stepped by
const CURVED_STEP = 0.25;

function surfaceOf(oc: Oc, face: OcShape): OcShape {
    return new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
}

function area(oc: Oc, face: OcShape): number {
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.SurfaceProperties_1(face, props, false, false);
    const found = props.Mass();
    props.delete();
    return found;
}

/**
 * The line most of a part's surfaces of revolution turn about: the axis of its cylinders and cones, weighted by their
 * area. Teeth, bores and pockets add little to it.
 */
function findAxis(oc: Oc, shapes: OcShape[]): { point: geometry.Vec3; direction: geometry.Vec3 } {
    const candidates: { point: geometry.Vec3; direction: geometry.Vec3; weight: number }[] = [];
    const types = oc.GeomAbs_SurfaceType;
    for (const face of shapes.flatMap((shape) => geometry.subshapes(shape, "FACE"))) {
        const surface = surfaceOf(oc, face);
        const type = surface.GetType();
        const axis = type === types.GeomAbs_Cylinder ? surface.Cylinder().Axis() : type === types.GeomAbs_Cone ? surface.Cone().Axis() : undefined;
        if (axis === undefined) continue;
        let direction: geometry.Vec3 = [axis.Direction().X(), axis.Direction().Y(), axis.Direction().Z()];
        const largest = direction.reduce((best, value, i) => (Math.abs(value) > Math.abs(direction[best]!) ? i : best), 0);
        if (direction[largest]! < 0) direction = geometry.scale(direction, -1);
        const location: geometry.Vec3 = [axis.Location().X(), axis.Location().Y(), axis.Location().Z()];
        // The point on the axis nearest the origin, so candidates on one line agree
        const point = geometry.sub(location, geometry.scale(direction, geometry.dot(location, direction)));
        const weight = area(oc, face);
        const same = candidates.find(
            (each) => geometry.norm(geometry.sub(each.direction, direction)) < 1e-4 && geometry.norm(geometry.sub(each.point, point)) < 0.01
        );
        if (same) same.weight += weight;
        else candidates.push({ point, direction, weight });
    }
    if (!candidates.length) throw new Error("No cylinder to find its axis by");
    return candidates.reduce((best, each) => (each.weight > best.weight ? each : best));
}

/** Moves shapes so their axis is Z, through the origin, centered along it. */
function aligned(oc: Oc, shapes: OcShape[]): OcShape[] {
    const { point, direction } = findAxis(oc, shapes);
    const rotation = new oc.gp_Trsf_1();
    rotation.SetRotation_2(new oc.gp_Quaternion_3(new oc.gp_Vec_4(...direction), new oc.gp_Vec_4(0, 0, 1)));
    const turned = shapes.map((shape) => new oc.BRepBuilderAPI_Transform_2(shape, rotation, true).Shape());
    const axisPoint = new oc.gp_Pnt_3(...point).Transformed(rotation);
    const [lo, hi] = geometry.shapeBounds(turned);
    const move = new oc.gp_Trsf_1();
    move.SetTranslation_1(new oc.gp_Vec_4(-axisPoint.X(), -axisPoint.Y(), -(lo[2] + hi[2]) / 2));
    return turned.map((shape) => new oc.BRepBuilderAPI_Transform_2(shape, move, true).Shape());
}

/** Solids fused into one where OpenCascade can, so touching parts' sections share no edges. */
function fused(oc: Oc, solids: OcShape[]): OcShape[] {
    let [result, ...rest] = solids;
    for (const solid of rest) {
        const fuse = new oc.BRepAlgoAPI_Fuse_3(result, solid, new oc.Message_ProgressRange_1());
        if (!fuse.IsDone() || fuse.HasErrors()) return solids;
        result = fuse.Shape();
    }
    const found = geometry.subshapes(result, "SOLID");
    return found.length ? found : solids;
}

/**
 * Where its teeth are along Z: the heights most of its faces between their roots and lands span, which are neither
 * planes across Z nor turned about it (their flanks).
 */
function teethSpan(oc: Oc, shapes: OcShape[], target: MeasureTarget): [number, number] {
    const types = oc.GeomAbs_SurfaceType;
    const spans: [number, number][] = [];
    for (const face of shapes.flatMap((shape) => geometry.subshapes(shape, "FACE"))) {
        const surface = surfaceOf(oc, face);
        const type = surface.GetType();
        if (type === types.GeomAbs_Plane) continue;
        if (type === types.GeomAbs_Cylinder || type === types.GeomAbs_Cone) {
            const axis = type === types.GeomAbs_Cylinder ? surface.Cylinder().Axis() : surface.Cone().Axis();
            const onAxis = Math.abs(Math.abs(axis.Direction().Z()) - 1) < 1e-6 && Math.hypot(axis.Location().X(), axis.Location().Y()) < 0.01;
            if (onAxis) continue;
        }
        const [lo, hi] = geometry.shapeBounds([face]);
        const radius = Math.hypot((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2);
        if (radius < target.rootRadius - 0.6 || radius > target.landRadius + 0.3 || hi[2] - lo[2] < 0.3) continue;
        spans.push([lo[2], hi[2]]);
    }
    if (!spans.length) throw new Error(`${target.partNumber}: no teeth found`);
    const counts = new Map<string, number>();
    for (const [lo, hi] of spans) counts.set(`${lo.toFixed(2)} ${hi.toFixed(2)}`, (counts.get(`${lo.toFixed(2)} ${hi.toFixed(2)}`) ?? 0) + 1);
    const [common] = [...counts].reduce((best, each) => (each[1] > best[1] ? each : best));
    let [lo, hi] = common.split(" ").map(Number) as [number, number];
    // Taking in each span which shares most of it, then those which meet it end to end: a kit's halves' teeth
    for (const [a, b] of spans) {
        const overlap = Math.min(b, hi) - Math.max(a, lo);
        if (overlap > 0.5 * (hi - lo)) [lo, hi] = [Math.min(lo, a), Math.max(hi, b)];
    }
    for (let grown = true; grown; ) {
        grown = false;
        for (const [a, b] of spans) {
            const length = b - a;
            if (length < 0.5 * (hi - lo) || (Math.abs(a - hi) > 0.05 && Math.abs(b - lo) > 0.05)) continue;
            [lo, hi] = [Math.min(lo, a), Math.max(hi, b)];
            grown = true;
        }
    }
    return [round4(lo), round4(hi)];
}

/** A section's edges as sketch entities, each from its start to its end. */
function entityOf(oc: Oc, edge: OcShape, reversed: boolean): SectionEntity {
    const point = (p: OcShape): [number, number] => [round4(p.X()), round4(p.Y())];
    const curve = new oc.BRepAdaptor_Curve_2(oc.TopoDS.Edge_1(edge));
    let [first, last] = [curve.FirstParameter(), curve.LastParameter()];
    if (reversed) [first, last] = [last, first];
    const at = (t: number) => point(curve.Value(t));
    const type = curve.GetType();
    if (type === oc.GeomAbs_CurveType.GeomAbs_Line) return { line: [...at(first), ...at(last)] };
    if (type === oc.GeomAbs_CurveType.GeomAbs_Circle) {
        const circle = curve.Circle();
        if (Math.abs(Math.abs(last - first) - 2 * Math.PI) < 1e-9) return { circle: [...point(circle.Location()), round4(circle.Radius())] };
        return { arc: [...at(first), ...at((first + last) / 2), ...at(last)] };
    }
    return { spline: Array.from({ length: 13 }, (_, i) => at(first + ((last - first) * i) / 12)) };
}

/** A face's loops, its outside first. */
function faceLoops(oc: Oc, face: OcShape): SectionEntity[][] {
    const outer = oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face));
    const wires = [outer];
    const explorer = new oc.TopExp_Explorer_2(face, oc.TopAbs_ShapeEnum.TopAbs_WIRE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    for (; explorer.More(); explorer.Next()) if (!explorer.Current().IsSame(outer)) wires.push(explorer.Current());
    return wires.map((wire: OcShape) => {
        const found: SectionEntity[] = [];
        const edges = new oc.BRepTools_WireExplorer_2(oc.TopoDS.Wire_1(wire));
        while (edges.More()) {
            found.push(entityOf(oc, edges.Current(), edges.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED));
            edges.Next();
        }
        return found;
    });
}

function planeHeight(oc: Oc, face: OcShape): number | undefined {
    const surface = surfaceOf(oc, face);
    if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Plane) return undefined;
    const plane = surface.Plane();
    return Math.abs(Math.abs(plane.Axis().Direction().Z()) - 1) < 1e-9 ? plane.Location().Z() : undefined;
}

/**
 * A cone about the axis: a countersink, chamfer or flange's flare. Layers are cut at its ends, and each one within it
 * takes its section at the cone's fuller end (`full`), so it holds the cone's sliver, the triangle between the cone
 * and that end's radius: the feature revolves it and cuts it away.
 */
interface AxialCone {
    face: OcShape;
    bottom: number;
    top: number;
    full: "bottom" | "top";
    sliver: [number, number][];
    radius: (z: number) => number;
}

function isInside(oc: Oc, shapes: OcShape[], point: geometry.Vec3): boolean {
    return shapes.some((shape) => {
        const classifier = new oc.BRepClass3d_SolidClassifier_3(shape, new oc.gp_Pnt_3(...point), 1e-6);
        const inside = classifier.State() === oc.TopAbs_State.TopAbs_IN;
        classifier.delete();
        return inside;
    });
}

/**
 * Its cones about Z whose sliver is empty all the way round (checked at 16 angles), so cutting it away cuts nothing
 * else. A cone is a hole's where its material is outside it, fuller where it's narrower; a boss's or rim's where its
 * material is inside, fuller where it's wider.
 */
function axialCones(oc: Oc, shapes: OcShape[]): AxialCone[] {
    const found: AxialCone[] = [];
    for (const face of shapes.flatMap((shape) => geometry.subshapes(shape, "FACE"))) {
        const surface = surfaceOf(oc, face);
        if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Cone) continue;
        const cone = surface.Cone();
        const axis = cone.Axis();
        if (Math.abs(Math.abs(axis.Direction().Z()) - 1) > 1e-6 || Math.hypot(axis.Location().X(), axis.Location().Y()) > 0.01) continue;
        const radius = (z: number): number => cone.RefRadius() + (z - cone.Location().Z()) * axis.Direction().Z() * Math.tan(cone.SemiAngle());
        const [lo, hi] = geometry.shapeBounds([face]);
        const [bottom, top] = [lo[2], hi[2]];
        if (top - bottom < 0.01 || Math.abs(radius(top) - radius(bottom)) < 0.01) continue;
        const onFace = surface.Value((surface.FirstUParameter() + surface.LastUParameter()) / 2, (surface.FirstVParameter() + surface.LastVParameter()) / 2);
        const angle = Math.atan2(onFace.Y(), onFace.X());
        const middle = (bottom + top) / 2;
        const inward = radius(middle) - 0.02;
        const hole = !isInside(oc, shapes, [inward * Math.cos(angle), inward * Math.sin(angle), middle]);
        const widerAtTop = radius(top) > radius(bottom);
        const full = hole === widerAtTop ? "bottom" : "top";
        const [fullZ, otherZ] = full === "bottom" ? [bottom, top] : [top, bottom];
        // A hole's whole inside, to the axis: else a face that just meets the full end's radius, as a hex bore's flats
        // can, leaves a hairline of material. A rim's, a margin out past it
        const beyond = hole ? 0 : radius(fullZ) + SLIVER_MARGIN;
        const sliver: [number, number][] = [
            [radius(bottom), bottom],
            [radius(top), top],
            [beyond, top],
            [beyond, bottom]
        ];
        // The triangle between the cone and the full end's radius, and what's past it: for a hole, out from the axis
        const samples: [number, number][] = [0.33, 0.5, 0.67].map((weight) => [
            ((radius(bottom) + radius(top) + radius(fullZ)) / 3) * weight + radius(middle) * (1 - weight),
            ((bottom + top + otherZ) / 3) * weight + middle * (1 - weight)
        ]);
        if (hole) samples.push(...[0.1, 0.4, 0.7, 0.95].map((share): [number, number] => [radius(fullZ) * share, middle]));
        else samples.push([radius(fullZ) + SLIVER_MARGIN / 2, middle]);
        const empty = samples.every(([r, z]) =>
            Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).every((a) => !isInside(oc, shapes, [r * Math.cos(a), r * Math.sin(a), z]))
        );
        if (empty) found.push({ face, bottom, top, full, sliver: sliver.map(([r, z]) => [round4(r), round4(z)]), radius });
    }
    return found;
}

/** A loop's middle, the average of its points, and its size, their average distance from it. */
function loopCenter(loop: SectionEntity[]): [number, number, number] {
    const points = polygon(joined(loop));
    const [x, y] = [points.reduce((sum, [px]) => sum + px, 0) / points.length, points.reduce((sum, [, py]) => sum + py, 0) / points.length];
    return [x, y, points.reduce((sum, [px, py]) => sum + Math.hypot(px - x, py - y), 0) / points.length];
}

/**
 * The top of a layer's section, face for face and loop for loop with its bottom's (each the nearest in place and size,
 * within 1.5 mm in all, of those with as many loops), or undefined where they don't match.
 */
function matchedTop(bottom: SectionEntity[][][], top: SectionEntity[][][]): SectionEntity[][][] | undefined {
    if (bottom.length !== top.length) return undefined;
    const nearest = <T>(center: [number, number, number], candidates: T[], centerOf: (each: T) => [number, number, number]): T | undefined => {
        let best: T | undefined;
        let distance = 1.5;
        for (const each of candidates) {
            const [x, y, size] = centerOf(each);
            const d = Math.hypot(x - center[0], y - center[1]) + Math.abs(size - center[2]);
            if (d < distance) [best, distance] = [each, d];
        }
        return best;
    };
    const left = [...top];
    const matched: SectionEntity[][][] = [];
    for (const face of bottom) {
        const twin = nearest(loopCenter(face[0]!), left.filter((each) => each.length === face.length), (each) => loopCenter(each[0]!));
        if (twin === undefined) return undefined;
        left.splice(left.indexOf(twin), 1);
        const holes = twin.slice(1);
        const loops = [twin[0]!];
        for (const hole of face.slice(1)) {
            const found = nearest(loopCenter(hole), holes, loopCenter);
            if (found === undefined) return undefined;
            holes.splice(holes.indexOf(found), 1);
            loops.push(found);
        }
        matched.push(loops);
    }
    return matched;
}

/** The height a layer's section is taken at: its cones' fuller end, where every cone across it agrees, else its middle. */
function sectionHeight(bottom: number, top: number, cones: readonly AxialCone[], flats: readonly number[]): number {
    const across = cones.filter((cone) => cone.bottom <= bottom + 1e-6 && cone.top >= top - 1e-6);
    const ends = new Set(across.map((cone) => cone.full));
    if (ends.size !== 1 || top - bottom < 0.01) return (bottom + top) / 2;
    return ends.has("bottom") ? endHeight(bottom, 1, flats) : endHeight(top, -1, flats);
}

/**
 * Where a layer's section at its end is cut: at the end itself, which its neighbor shares, but just inside it where a
 * face lies across Z there (a section there would be that face's edge).
 */
function endHeight(end: number, inward: 1 | -1, flats: readonly number[]): number {
    return flats.some((flat) => Math.abs(flat - end) < 1e-4) ? end + inward * INSET : end;
}

/** The heights of its faces across Z. */
function flatHeights(oc: Oc, shapes: OcShape[]): number[] {
    return shapes.flatMap((shape) => geometry.subshapes(shape, "FACE")).flatMap((face) => planeHeight(oc, face) ?? []);
}

/**
 * A section taken just inside a layer's end, its circles on a cone across the layer moved out (or in) to the cone at that
 * end: else, once the cone's sliver is cut, a ring a few microns wide is left where the layer meets the next.
 */
function snappedToCones(faces: SectionEntity[][][], at: number, bottom: number, top: number, cones: readonly AxialCone[]): SectionEntity[][][] {
    const across = cones.filter((cone) => cone.bottom <= bottom + 1e-6 && cone.top >= top - 1e-6);
    if (!across.length || at === (bottom + top) / 2) return faces;
    const end = Math.abs(at - bottom) < Math.abs(at - top) ? bottom : top;
    const snap = (points: number[]): number[] | undefined => {
        for (const cone of across) {
            const [from, to] = [cone.radius(at), cone.radius(end)];
            const radii = [];
            for (let i = 0; i < points.length; i += 2) radii.push(Math.hypot(points[i]!, points[i + 1]!));
            if (radii.every((r) => Math.abs(r - from) < 5e-4)) return points.map((value) => round4((value * to) / from));
        }
        return undefined;
    };
    // Only a loop that's all on the cone, a circle: an arc meeting a line (a hex bore's corner) stays where it meets it
    return faces.map((face) =>
        face.map((loop) =>
            !loop.every((entity) => "circle" in entity || ("arc" in entity && snap(entity.arc) !== undefined))
                ? loop
                : loop.map((entity): SectionEntity => {
                if ("circle" in entity) {
                    const [x, y, r] = entity.circle;
                    const cone = Math.hypot(x, y) < 1e-3 ? across.find((each) => Math.abs(each.radius(at) - r) < 5e-4) : undefined;
                    return cone ? { circle: [x, y, round4(cone.radius(end))] } : entity;
                }
                if ("arc" in entity) {
                    const moved = snap(entity.arc);
                    return moved ? { arc: moved as [number, number, number, number, number, number] } : entity;
                }
                return entity;
            })
        )
    );
}

/**
 * The heights between which its sections are cut: its faces across Z, its teeth's ends, and the ends of its cones and
 * every other curved face but a cylinder about Z, outside its teeth (in them, only its core's are).
 */
function layerHeights(oc: Oc, shapes: OcShape[], teeth: [number, number], cones: readonly AxialCone[]): number[] {
    const types = oc.GeomAbs_SurfaceType;
    const heights: number[] = [...teeth];
    const [lo, hi] = geometry.shapeBounds(shapes);
    heights.push(lo[2], hi[2]);
    for (const face of shapes.flatMap((shape) => geometry.subshapes(shape, "FACE"))) {
        const z = planeHeight(oc, face);
        if (z !== undefined) {
            heights.push(z);
            continue;
        }
        const surface = surfaceOf(oc, face);
        const type = surface.GetType();
        if (type === types.GeomAbs_Plane || type === types.GeomAbs_Cylinder) continue;
        const cone = cones.find((each) => each.face.IsSame(face));
        if (cone !== undefined) {
            heights.push(cone.bottom, cone.top);
            continue;
        }
        const [faceLo, faceHi] = geometry.shapeBounds([face]);
        const revolved = type === types.GeomAbs_Cone || type === types.GeomAbs_Torus || type === types.GeomAbs_Sphere || type === types.GeomAbs_SurfaceOfRevolution;
        const ranges: [number, number][] = revolved
            ? [[faceLo[2], faceHi[2]]]
            : [
                  [faceLo[2], Math.min(faceHi[2], teeth[0])],
                  [Math.max(faceLo[2], teeth[1]), faceHi[2]]
              ];
        for (const [a, b] of ranges) if (b - a >= 1e-3) heights.push(a, b);
    }
    heights.sort((a, b) => a - b);
    return heights.filter((z, i) => i === 0 || z - heights[i - 1]! > 1e-4);
}

/** The section at height `z` within `radius` of the axis: its faces' loops, each entity once. */
function section(oc: Oc, shapes: OcShape[], z: number, radius: number): SectionEntity[][][] {
    const axes = new oc.gp_Ax2_3(new oc.gp_Pnt_3(0, 0, z), new oc.gp_Dir_4(0, 0, 1));
    const slab = new oc.BRepPrimAPI_MakeCylinder_3(axes, radius, SLAB).Shape();
    return shapes
        .flatMap((shape) => geometry.subshapes(new oc.BRepAlgoAPI_Common_3(shape, slab, new oc.Message_ProgressRange_1()).Shape(), "FACE"))
        .filter((face) => Math.abs((planeHeight(oc, face) ?? Infinity) - z) < 1e-6)
        .map((face) => faceLoops(oc, face));
}

/** Reads a STEP file's solids, but its screws and nuts: those under `screws` of its biggest solid's volume. */
function readSolids(oc: Oc, step: Uint8Array, screws: number): OcShape[] {
    oc.FS.writeFile("/pulley.step", step);
    const reader = new oc.STEPControl_Reader_1();
    reader.ReadFile("/pulley.step");
    reader.TransferRoots(new oc.Message_ProgressRange_1());
    const solids = geometry.subshapes(reader.OneShape(), "SOLID");
    oc.FS.unlink("/pulley.step");
    const volumes = solids.map((solid) => geometry.volumeProperties(solid).volume);
    const biggest = Math.max(...volumes);
    return solids.filter((_, i) => volumes[i]! > screws * biggest);
}

/** Measures one pulley: its axis found and centered, its teeth's span, and its layers (`Measured`). */
export async function measurePulley(stepFolder: string, target: MeasureTarget): Promise<Measured> {
    const nodeFs = await import("node:fs");
    const { loadGeometryKernel } = await import("../../fs/src/eval/geometry-node.ts");
    await loadGeometryKernel();
    const oc = geometry.occ() as Oc;
    const shapes = fused(oc, aligned(oc, readSolids(oc, nodeFs.readFileSync(join(stepFolder, target.file)), target.screws)));
    const teeth = teethSpan(oc, shapes, target);
    const [lo, hi] = geometry.shapeBounds(shapes);
    const volume = round4(shapes.reduce((sum, shape) => sum + geometry.volumeProperties(shape).volume, 0));
    const size = [0, 1, 2].map((i) => round4(hi[i]! - lo[i]!)) as [number, number, number];
    const outside = Math.max(...[lo, hi].flatMap((corner) => [Math.abs(corner[0]), Math.abs(corner[1])])) * 1.5;
    const cones = axialCones(oc, shapes);
    const heights = layerHeights(oc, shapes, teeth, cones);
    const flats = flatHeights(oc, shapes);
    const layers: SectionLayer[] = [];
    for (let i = 0; i + 1 < heights.length; i++) {
        const [bottom, top] = [heights[i]!, heights[i + 1]!];
        const middle = (bottom + top) / 2;
        const inTeeth = middle > teeth[0] && middle < teeth[1];
        const previous = layers.at(-1);
        const atTeethEnd = teeth.some((end) => Math.abs(bottom - end) < 1e-6);
        // A thin layer takes the one below's section, but not across the teeth's ends, nor an engraving's
        const engraved = Math.abs(top - bottom - ENGRAVED_LAYER) < 0.003;
        if (top - bottom < THIN_LAYER && !engraved && previous !== undefined && previous.top === round4(bottom) && !atTeethEnd) {
            previous.top = round4(top);
            continue;
        }
        const radius = inTeeth ? target.coreRadius : outside;
        const push = (layer: SectionLayer): void => {
            const last = layers.at(-1);
            const same = last !== undefined && last.top === layer.bottom && !last.topFaces && !layer.topFaces;
            if (same && JSON.stringify(last.faces) === JSON.stringify(layer.faces)) last.top = layer.top;
            else layers.push(layer);
        };
        const across = cones.some((cone) => cone.bottom <= bottom + 1e-6 && cone.top >= top - 1e-6);
        if (across || top - bottom < 0.02) {
            const at = sectionHeight(bottom, top, cones, flats);
            const faces = snappedToCones(section(oc, shapes, at, radius), at, bottom, top, cones);
            if (faces.length) push({ bottom: round4(bottom), top: round4(top), faces });
            continue;
        }
        const faces = section(oc, shapes, endHeight(bottom, 1, flats), radius);
        const topFaces = section(oc, shapes, endHeight(top, -1, flats), radius);
        if (!faces.length && !topFaces.length) continue;
        if (JSON.stringify(faces) === JSON.stringify(topFaces)) {
            push({ bottom: round4(bottom), top: round4(top), faces });
            continue;
        }
        const matched = faces.length ? matchedTop(faces, topFaces) : undefined;
        if (matched !== undefined) {
            push({ bottom: round4(bottom), top: round4(top), faces, topFaces: matched });
            continue;
        }
        // Where its ends don't match loop for loop, steps
        const steps = Math.min(8, Math.ceil((top - bottom) / CURVED_STEP));
        for (let step = 0; step < steps; step++) {
            const [a, b] = [bottom + ((top - bottom) * step) / steps, bottom + ((top - bottom) * (step + 1)) / steps];
            const stepFaces = section(oc, shapes, (a + b) / 2, radius);
            if (stepFaces.length) push({ bottom: round4(a), top: round4(b), faces: stepFaces });
        }
    }
    // A cone split in faces has one sliver
    const slivers = [...new Map(cones.map((cone) => [JSON.stringify(cone.sliver), cone.sliver])).values()];
    return { teeth, layers, volume, size, ...(slivers.length ? { cones: slivers } : {}) };
}

/** Writes each pulley's measurements to `path` as it's measured, beside those already there. */
async function measurePulleys(stepFolder: string, targets: MeasureTarget[], path: string): Promise<void> {
    const nodeFs = await import("node:fs");
    for (const target of targets) {
        const measured = await measurePulley(stepFolder, target);
        const saved: Record<string, Measured> = nodeFs.existsSync(path) ? JSON.parse(nodeFs.readFileSync(path, "utf8")) : {};
        saved[target.partNumber] = measured;
        const sorted = Object.fromEntries(Object.entries(saved).sort(([a], [b]) => a.localeCompare(b)));
        nodeFs.writeFileSync(path, jsonDumps(sorted) + "\n");
        console.log(`${target.partNumber}: teeth ${measured.teeth.join(" to ")}, ${measured.layers.length} layers`);
    }
}

const script = scriptArguments(import.meta.url);
if (script !== null) {
    if (!["sections", "measure"].includes(script[0]!) || script.length < 2) {
        console.error("Usage: npx tsx featurescripts/pulleys/pulleyTables.ts sections|measure <folder of STEP files> [part number...] [--out <file>]");
        process.exit(1);
    }
    if (script[0] === "sections") {
        await measureSections(script[1]!, script.slice(2));
    } else {
        const out = script.indexOf("--out");
        const path = out >= 0 ? script[out + 1]! : MEASURED_PATH;
        const parts = script.slice(2).filter((_, i) => i + 2 !== out && i + 2 !== out + 1);
        const wanted = MEASURED_PULLEYS.filter((spec) => !parts.length || parts.includes(spec.partNumber));
        const targets = wanted.map((spec) => {
            const radii = new Pulley(spec.bore, spec.teeth, spec.width, spec.partNumber, spec).radii;
            return { partNumber: spec.partNumber, file: spec.file ?? `${spec.partNumber}.step`, screws: spec.screws ?? 0.03, rootRadius: radii.root, landRadius: radii.land, coreRadius: radii.core };
        });
        await measurePulleys(script[1]!, targets, path);
    }
    process.exit(0);
}


// A section's entities as `sketchSection` (pulleys.fs) draws them, numbers in millimeters: a line `[0, its ends]`, an
// arc `[1, its start, middle and end]`, a circle `[2, its center, its radius]`, a spline `[3, its points]`. A
// `SketchDataArray` of them would be twice the size, and these are most of the Feature Studio
function sketchEntity(entity: SectionEntity): string {
    const numbers = "line" in entity ? [0, ...entity.line] : "arc" in entity ? [1, ...entity.arc] : "circle" in entity ? [2, ...entity.circle] : [3, ...entity.spline.flat()];
    return "[" + numbers.map(number).join(", ") + "]";
}

/** A loop as a polygon, in mm: each entity's points, an arc's through a circle, a circle's round it. */
function polygon(loop: SectionEntity[]): [number, number][] {
    const points: [number, number][] = [];
    for (const entity of loop) {
        if ("line" in entity) points.push([entity.line[0], entity.line[1]]);
        else if ("spline" in entity) points.push(...entity.spline.slice(0, -1));
        else if ("circle" in entity) {
            const [x, y, r] = entity.circle;
            for (let i = 0; i < 64; i++) points.push([x + r * Math.cos((i * Math.PI) / 32), y + r * Math.sin((i * Math.PI) / 32)]);
        } else {
            // Through its start, middle and end: its center, and the sweep from its start through its middle
            const [ax, ay, bx, by, cx, cy] = entity.arc;
            const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
            const ux = ((ax ** 2 + ay ** 2) * (by - cy) + (bx ** 2 + by ** 2) * (cy - ay) + (cx ** 2 + cy ** 2) * (ay - by)) / d;
            const uy = ((ax ** 2 + ay ** 2) * (cx - bx) + (bx ** 2 + by ** 2) * (ax - cx) + (cx ** 2 + cy ** 2) * (bx - ax)) / d;
            const r = Math.hypot(ax - ux, ay - uy);
            const angle = (x: number, y: number) => Math.atan2(y - uy, x - ux);
            const start = angle(ax, ay);
            const turn = (to: number) => ((to - start) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
            const counterclockwise = turn(angle(bx, by)) < turn(angle(cx, cy));
            const sweep = counterclockwise ? turn(angle(cx, cy)) : turn(angle(cx, cy)) - 2 * Math.PI;
            for (let i = 0; i < 16; i++) points.push([ux + r * Math.cos(start + (sweep * i) / 16), uy + r * Math.sin(start + (sweep * i) / 16)]);
        }
    }
    return points;
}

function inside([x, y]: readonly [number, number], points: readonly [number, number][]): boolean {
    let found = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i]!;
        const [xj, yj] = points[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) found = !found;
    }
    return found;
}

function distanceToSegments([x, y]: readonly [number, number], points: readonly [number, number][]): number {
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
 * A point inside a face (its first loop its outside, the rest its holes), to find its region by: beside the middle of
 * one of its loops' edges, as far in as it's clear of every edge (the first found, from the furthest in).
 */
export function interiorPoint(face: SectionEntity[][]): [number, number] {
    const [outside, ...holes] = face.map((loop) => polygon(joined(loop)));
    const loops = [outside!, ...holes];
    for (const offset of [0.4, 0.2, 0.1, 0.05, 0.01]) {
        for (const loop of loops) {
            for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
                const [ax, ay] = loop[j]!;
                const [bx, by] = loop[i]!;
                const length = Math.hypot(bx - ax, by - ay);
                if (length < 2 * offset) continue;
                for (const side of [-1, 1]) {
                    const candidate: [number, number] = [(ax + bx) / 2 - (side * offset * (by - ay)) / length, (ay + by) / 2 + (side * offset * (bx - ax)) / length];
                    if (!inside(candidate, outside!) || holes.some((hole) => inside(candidate, hole))) continue;
                    if (loops.every((each) => distanceToSegments(candidate, each) > offset / 2)) return [pyRound(candidate[0], 4), pyRound(candidate[1], 4)];
                }
            }
        }
    }
    throw new Error("No point inside a section's face");
}

/**
 * A loop whose pieces meet exactly: each starts where the one before it ends. OpenCascade samples each edge's ends on
 * its own curve, a few ten-thousandths of a millimeter from its neighbors', which leaves the loop open in a sketch. Its
 * arcs so short their points round into a line are lines, and pieces that round to nothing are left out.
 */
export function joined(original: SectionEntity[]): SectionEntity[] {
    const loop = original
        .map((entity): SectionEntity => {
            if (!("arc" in entity)) return entity;
            const [ax, ay, bx, by, cx, cy] = entity.arc;
            const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
            return Math.abs(cross) < 1e-8 ? { line: [ax, ay, cx, cy] } : entity;
        })
        .filter((entity) => !("line" in entity) || Math.hypot(entity.line[2] - entity.line[0], entity.line[3] - entity.line[1]) > 1e-4);
    if (loop.length < 2) return loop;
    const end = (entity: SectionEntity): [number, number] =>
        "line" in entity ? [entity.line[2], entity.line[3]] : "arc" in entity ? [entity.arc[4], entity.arc[5]] : "spline" in entity ? entity.spline.at(-1)! : [0, 0];
    return loop.map((entity, i): SectionEntity => {
        const [x, y] = end(loop[(i + loop.length - 1) % loop.length]!);
        if ("line" in entity) return { line: [x, y, entity.line[2], entity.line[3]] };
        if ("arc" in entity) return { arc: [x, y, ...(entity.arc.slice(2) as [number, number, number, number])] };
        if ("spline" in entity) return { spline: [[x, y], ...entity.spline.slice(1)] };
        return entity;
    });
}

/** A molded pulley's layers, as FeatureScript: each one's heights, its sketch, and a point in each of its faces. */
function layerFields(pulley: Pulley): string {
    const layers = pulley.spec !== undefined ? pulley.measured.layers : SECTIONS[pulley.partNumber];
    if (layers === undefined) throw new Error(`No sections for ${pulley.partNumber}: run pulleyTables.ts sections`);
    return (
        "[" +
        layers
            .map(
                (layer) =>
                    layer.topFaces !== undefined
                        ? `{ "bottom" : ${mm(layer.bottom)}, "top" : ${mm(layer.top)}, "lofts" : [` +
                          layer.faces
                              .map(
                                  (face, f) =>
                                      "[" +
                                      face
                                          .map((loop, l) => `[[${joined(loop).map(sketchEntity).join(", ")}], [${joined(layer.topFaces![f]![l]!).map(sketchEntity).join(", ")}]]`)
                                          .join(", ") +
                                      "]"
                              )
                              .join(", ") +
                          "] }"
                        : `{ "bottom" : ${mm(layer.bottom)}, "top" : ${mm(layer.top)}, ` +
                    // Faces of separate solids can share an edge: it's drawn once
                    `"profile" : [${[...new Set(layer.faces.flatMap((face) => face.flatMap(joined)).map(sketchEntity))].join(", ")}], ` +
                    `"points" : [${layer.faces.map((face, i) => {
                        try {
                            return `vector(${interiorPoint(face).map(number).join(", ")}) * millimeter`;
                        } catch (error) {
                            throw new Error(`${pulley.partNumber}'s layer from ${layer.bottom} to ${layer.top} mm, face ${i}: ${(error as Error).message} (${JSON.stringify(face).slice(0, 300)})`);
                        }
                    }).join(", ")}] }`
            )
            .join(", ") +
        "]"
    );
}

/** One configuration of the studio: its inputs' options, and the pulley it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly pulley: Pulley
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.pulley.name,
            vendor: VENDOR_NAMES[this.pulley.vendor],
            partNumber: this.pulley.partNumber,
            url: this.pulley.url,
            material: this.pulley.material === "PLASTIC" ? "Nylon 6/6" : "Aluminum - 6061"
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "belt", "bore", "teeth", "width"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", PulleyVendor],
    belt: ["Belt", PulleyBelt],
    bore: ["Bore", PulleyBore],
    teeth: ["Teeth", PulleyTeeth],
    width: ["Width", PulleyWidth]
};
// FRCDesign's most used: WCP's 24T, 9 mm wide, 1/2 in. hex pulley
export const DEFAULTS = ["WCP", "HTD_5MM", "HEX_1_2", "T24_ALUMINUM", "MM_9"];

export const TABLE = new LookupTable(COLUMNS, PULLEYS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const SEAT_MATE_CONNECTOR = "mateConnector";

export const STUDIOS = {
    pulley: new ConfiguredStudio({
        name: "pulley",
        feature: "libraryPulley",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Pulley",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    pulley: new KeyMap(
        keyOf,
        PULLEYS.items().map(([key, pulley]): [Key, Record_] => [key, new Record_(TABLE.shown(key), pulley)])
    )
};

// Where the studio was last released: `fs release pulleys` records it beside this file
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

function properties(pulley: Pulley): Record<string, string> {
    return {
        name: string(pulley.name),
        vendor: string(VENDOR_NAMES[pulley.vendor]!),
        partNumber: string(pulley.partNumber),
        plastic: String(pulley.material === "PLASTIC"),
        // AndyMark's aluminum pulleys are clear anodized; the rest black
        clear: String(pulley.vendor === "AM" && pulley.material === "ALUMINUM")
    };
}

/** A measured pulley's fields: where its teeth are, how far it reaches each way, and its layers. */
function measuredFields(pulley: Pulley): string {
    const { teeth } = pulley.measured;
    return fields({
        teeth: number(pulley.teeth),
        belt: PulleyBelt.get(pulley.belt),
        layered: "true",
        teethBottom: mm(teeth[0]),
        teethTop: mm(teeth[1]),
        halfWidth: mm(pulley.width_.overallWidth / 2),
        coreRadius: mm(pyRound(pulley.radii.core, 4)),
        layers: layerFields(pulley),
        ...(pulley.measured.cones
            ? { coneSlivers: "[" + pulley.measured.cones.map((sliver) => "[" + sliver.flat().map(number).join(", ") + "]").join(", ") + "]" }
            : {}),
        ...properties(pulley)
    });
}

/** A molded pulley's fields: its widths, and a 9 mm one's flanges, recesses and engraving. */
function moldedFields(pulley: Pulley): string {
    const width = pulley.width_;
    const shape = pulley.moldedShape;
    const flanged = width.overallWidth > width.teethWidth;
    return fields({
        teeth: number(pulley.teeth),
        belt: PulleyBelt.get(pulley.belt),
        layered: "true",
        molded: "true",
        teethBottom: mm(-width.teethWidth / 2),
        teethTop: mm(width.teethWidth / 2),
        halfWidth: mm(width.overallWidth / 2),
        coreRadius: mm(pyRound(coreRadius(pulley), 4)),
        layers: layerFields(pulley),
        ...(flanged
            ? {
                  flangeDiameter: mm(shape.flangeDiameter),
                  rimChamfer: mm(MOLDED_RIM_CHAMFER),
                  rimRound: mm(MOLDED_RIM_ROUND),
                  textDiameter: mm(pyRound((shape.textInnerDiameter + shape.textOuterDiameter) / 2, 4)),
                  textHeight: mm(pyRound((shape.textOuterDiameter - shape.textInnerDiameter) / 2, 4)),
                  engravingDepth: mm(MOLDED_TEXT_DEPTH)
              }
            : {}),
        ...properties(pulley)
    });
}

function pulleyFields(pulley: Pulley): string {
    if (pulley.spec !== undefined) return measuredFields(pulley);
    if (pulley.molded) return moldedFields(pulley);
    const shape = pulley.shape;
    const extents = pulley.extents;
    const optional = (key: string, value: number | undefined): Record<string, string> => (value === undefined ? {} : { [key]: mm(value) });
    return fields({
        teeth: number(pulley.teeth),
        belt: PulleyBelt.get(pulley.belt),
        layered: "false",
        molded: "false",
        hexBore: String(pulley.bore === "HEX_1_2"),
        teethHalfWidth: mm(extents.teeth),
        flangeHalfWidth: mm(extents.flange),
        hubHalfWidth: mm(extents.hub),
        halfWidth: mm(extents.end),
        flangeDiameter: mm(shape.flangeDiameter),
        flatDiameter: mm(shape.flatDiameter),
        flareAngle: `${number(shape.flareAngle)} * degree`,
        hubDiameter: mm(shape.hubDiameter),
        ...optional("bossDiameter", shape.bossDiameter),
        ...optional("pocketDiameter", shape.pocketDiameter),
        ...(shape.pocketDiameter === undefined
            ? {}
            : { webThickness: mm(WEB_THICKNESS), pocketFillet: mm(POCKET_FILLET) }),
        notchWidth: mm(NOTCH_WIDTH),
        notchDepth: mm(extents.notchDepth),
        textDiameter: mm(pyRound((shape.textInnerDiameter + shape.textOuterDiameter) / 2, 4)),
        textHeight: mm(pyRound((shape.textOuterDiameter - shape.textInnerDiameter) / 2, 4)),
        engravingDepth: mm(ENGRAVING_DEPTH),
        ...properties(pulley)
    });
}

export const CONTENTS = [
    PulleyVendor,
    PulleyBelt,
    PulleyBore,
    PulleyTeeth,
    PulleyWidth,
    new Code(
        "/** What each vendor makes, by vendor, belt, bore, teeth and width: each pulley's sizes and properties (see" +
            " pulleyTables.ts). */\nexport const PULLEYS = " +
            nested(
                PULLEYS.items().map(([key, pulley]): [Key, string] => [key, pulleyFields(pulley)]),
                [PulleyVendor, PulleyBelt, PulleyBore, PulleyTeeth, PulleyWidth]
            ) +
            ";"
    )
];

// FRCDesign's manifest

const meters = (millimeters: number): number => pyRound(millimeters / 1000, 9);

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/pulleys/pulleyTables.ts",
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
        vendors: PulleyVendor.values.map((id) => ({ id, name: PulleyVendor.names![id] })),
        pulleys: PULLEYS.items().map(([[vendor, belt, bore, teeth, width], pulley]) => ({
            vendor,
            belt,
            bore,
            teeth,
            material: pulley.material,
            toothCount: pulley.teeth,
            width,
            pitchDiameter: meters(2 * pulley.radii.pitch),
            ...(pulley.spec !== undefined
                ? {}
                : pulley.molded
                ? width === "MM_9"
                    ? { flangeDiameter: meters(pulley.moldedShape.flangeDiameter) }
                    : {}
                : { flangeDiameter: meters(pulley.shape.flangeDiameter) }),
            overallWidth: meters(pulley.width_.overallWidth),
            partNumber: pulley.partNumber,
            url: pulley.url
        }))
    };
}

export const EXPORTS = { "pulleys.gen.json": jsonDumps(manifest(), 2) + "\n" };
