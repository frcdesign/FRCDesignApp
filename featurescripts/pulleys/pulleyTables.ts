/**
 * WCP's HTD 5 mm timing pulleys, generated for FRCDesignApp: every SplineXS and 1/2 in. hex bore pulley on WCP's
 * SplineXS HTD Timing Pulleys and Aluminum HTD Timing Pulleys pages, and every HXL bore one on its Plastic HTD Timing
 * Pulleys page, by vendor, bore, teeth and width. Run `npm run fs -- gen` after editing.
 *
 * This is the source of three things, which must agree:
 *
 * - pulleyTables.gen.fs: the enums and data the pulley feature builds from.
 * - The configuration of the Part Studio exposing it (`STUDIOS`), built by `fs build pulleys`: an input per feature
 *   parameter, laid out by `LookupTable` from what's made, so Teeth offers only what WCP makes with the bore chosen.
 * - pulleys.gen.json: the same catalog for FRCDesign, which inserts the studio with a configuration of these option ids.
 *   FRCDesign stores those configurations in documents, so never rename or remove a released option id; add new ones.
 *
 * Every dimension is measured from WCP's STEP files (vendor/, gzipped), and agrees with their drawings (vendor/Web-*):
 * their teeth, flanges and widths. Both widths of a pulley share its shape: the 15 mm one is the 9 mm one with its
 * teeth, and all beyond them, 7.9375 mm wider. Its teeth are Robot pulley's HTD 5 mm profile, which is WCP's simplest
 * (12T's and 15T's: a 1.499 mm groove with 0.432 mm fillets, to Robot pulley's 1.49 mm and 0.42 mm).
 *
 * The HXL pulleys are molded plastic (`MOLDED_SHAPES`): a 9 mm one is two halves screwed together, each with its
 * flange, and a 5/16 in. slice has no flanges.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, mm, number, string } from "../../fs/src/cli/tables.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
// Each molded pulley's sections, measured from WCP's STEP files by `npx tsx featurescripts/pulleys/pulleyTables.ts
// sections <folder of WCP's STEP files>` (see `measureSections`)
export const SECTIONS_PATH = join(FOLDER, "vendor", "hxl-sections.json");
// Each molded pulley's measured layers, by part number: what `measureSections` last wrote
export const SECTIONS: Record<string, SectionLayer[]> = definitionFiles().stat(SECTIONS_PATH) !== null
    ? JSON.parse(definitionFiles().readText(SECTIONS_PATH))
    : {};

export const PulleyVendor = new Enum("PulleyVendor", ["WCP"], { WCP: "WCP" });
const VENDOR_NAMES: Record<string, string> = { WCP: "West Coast Products" };
export const PulleyBore = new Enum("PulleyBore", ["SPLINE_XS", "HEX_1_2", "HXL"], {
    SPLINE_XS: "SplineXS",
    HEX_1_2: "1/2 in hex",
    HXL: "HXL"
});
export const TEETH = [12, 14, 15, 16, 18, 20, 24, 30, 36, 42, 48, 60, 72];
export const PulleyTeeth = new Enum(
    "PulleyTeeth",
    TEETH.map((teeth) => `T${teeth}`),
    Object.fromEntries(TEETH.map((teeth) => [`T${teeth}`, `${teeth}T`]))
);
export const PulleyWidth = new Enum("PulleyWidth", ["MM_9", "MM_15", "IN_5_16"], { MM_9: "9 mm", MM_15: "15 mm", IN_5_16: "5/16 in" });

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

/** One pulley WCP sells, and everything it's built from, in mm. */
export class Pulley {
    constructor(
        readonly bore: string,
        readonly teeth: number,
        readonly width: string,
        readonly partNumber: string
    ) {}

    get molded(): boolean {
        return this.bore === "HXL";
    }

    get moldedShape(): MoldedShape {
        return MOLDED_SHAPES[this.teeth]!;
    }

    get width_(): Width {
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
        return ["WCP", this.bore, `T${this.teeth}`, this.width];
    }

    // As WCP's pages name it
    get name(): string {
        if (this.width === "IN_5_16") return `${this.teeth}t x ${this.width_.label} Wide Plastic Pulley Slice (HTD 5mm, ${BORE_NAMES[this.bore]})`;
        return `${this.teeth}t x ${this.width_.label} Wide ${this.molded ? "Plastic" : "Aluminum"} Pulley (HTD 5mm, ${BORE_NAMES[this.bore]})`;
    }

    get url(): string {
        return PAGES[this.bore]!;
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

export const PULLEYS = new KeyMap<Key, Pulley>(
    keyOf,
    (
        [
            ["SPLINE_XS", SPLINE_XS_PART_NUMBERS, "MM_15"],
            ["HEX_1_2", HEX_PART_NUMBERS, "MM_15"],
            ["HXL", HXL_PART_NUMBERS, "IN_5_16"]
        ] as const
    ).flatMap(([bore, rows, other]) =>
        rows.flatMap(([teeth, narrow, wide]) =>
            [new Pulley(bore, teeth, "MM_9", narrow), new Pulley(bore, teeth, other, wide)].map((pulley): [Key, Pulley] => [
                pulley.key,
                pulley
            ])
        )
    )
);

// Molded pulleys' sections

/** A sketch entity of a section, in mm: a line's ends, an arc's start, middle and end, a circle, or a spline's points. */
export type SectionEntity =
    | { line: [number, number, number, number] }
    | { arc: [number, number, number, number, number, number] }
    | { circle: [number, number, number] }
    | { spline: [number, number][] };

/** A layer of a molded pulley, between two heights (mm, from its center): its material's faces, each its loops. */
export interface SectionLayer {
    bottom: number;
    top: number;
    faces: SectionEntity[][][];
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

const script = scriptArguments(import.meta.url);
if (script !== null) {
    if (script[0] !== "sections" || script.length < 2) {
        console.error("Usage: npx tsx featurescripts/pulleys/pulleyTables.ts sections <folder of WCP's STEP files> [part number...]");
        process.exit(1);
    }
    await measureSections(script[1]!, script.slice(2));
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
    const layers = SECTIONS[pulley.partNumber];
    if (layers === undefined) throw new Error(`No sections for ${pulley.partNumber}: run pulleyTables.ts sections`);
    return (
        "[" +
        layers
            .map(
                (layer) =>
                    `{ "bottom" : ${mm(layer.bottom)}, "top" : ${mm(layer.top)}, ` +
                    `"profile" : [${layer.faces.flatMap((face) => face.flatMap(joined)).map(sketchEntity).join(", ")}], ` +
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
            vendor: VENDOR_NAMES.WCP,
            partNumber: this.pulley.partNumber,
            url: this.pulley.url,
            material: this.pulley.molded ? "Nylon 6/6" : "Aluminum - 6061"
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "bore", "teeth", "width"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", PulleyVendor],
    bore: ["Bore", PulleyBore],
    teeth: ["Teeth", PulleyTeeth],
    width: ["Width", PulleyWidth]
};
// FRCDesign's most used: WCP's 24T, 9 mm wide, 1/2 in. hex pulley
export const DEFAULTS = ["WCP", "HEX_1_2", "T24", "MM_9"];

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
    return { name: string(pulley.name), vendor: string(VENDOR_NAMES.WCP!), partNumber: string(pulley.partNumber) };
}

/** A molded pulley's fields: its widths, and a 9 mm one's flanges, recesses and engraving. */
function moldedFields(pulley: Pulley): string {
    const width = pulley.width_;
    const shape = pulley.moldedShape;
    const flanged = width.overallWidth > width.teethWidth;
    return fields({
        teeth: number(pulley.teeth),
        molded: "true",
        teethHalfWidth: mm(width.teethWidth / 2),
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
    if (pulley.molded) return moldedFields(pulley);
    const shape = pulley.shape;
    const extents = pulley.extents;
    const optional = (key: string, value: number | undefined): Record<string, string> => (value === undefined ? {} : { [key]: mm(value) });
    return fields({
        teeth: number(pulley.teeth),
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
    PulleyBore,
    PulleyTeeth,
    PulleyWidth,
    new Code(
        "/** What each vendor makes, by vendor, bore, teeth and width: each pulley's sizes and properties (see" +
            " pulleyTables.ts). */\nexport const PULLEYS = " +
            nested(
                PULLEYS.items().map(([key, pulley]): [Key, string] => [key, pulleyFields(pulley)]),
                [PulleyVendor, PulleyBore, PulleyTeeth, PulleyWidth]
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
        pulleys: PULLEYS.items().map(([[vendor, bore, , width], pulley]) => ({
            vendor,
            bore,
            teeth: pulley.teeth,
            width,
            pitchDiameter: meters((pulley.teeth * 5) / Math.PI),
            ...(pulley.molded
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
