/**
 * FRCDesign's library bevel gears, generated for FRCDesignApp: each vendor's straight bevel gears, as its STEP file has
 * them.
 *
 * `CATALOG` is every bevel gear each vendor lists. Each one's shape is measured from its STEP file into
 * `vendor/bevel-gears.json` (`measureBevelGear`): `npx tsx featurescripts/bevelGears/bevelGearTables.ts measure
 * <folder of STEP files> [part numbers]` measures them again, from `<part number>.step` in the folder.
 *
 * The studio asks Vendor, Bore and Teeth, each shown only where more than one is made with the choices before it
 * (`LookupTable`). Teeth names a gear's material, pitch and ratio too: `15T Steel (12 DP, 3:1)`.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { boreEnum } from "../core/lib/bores.ts";
import { searchUrl } from "../core/lib/pages.ts";
import { BODIES } from "./lib/bodies.ts";
import { teethEnds } from "./lib/teeth.ts";
import { PUBLISHED_POUNDS, publishedMass } from "./lib/weights.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const MEASUREMENTS = join(FOLDER, "vendor", "bevel-gears.json");

export const INCH = 0.0254;

export const BevelGearVendor = new Enum("BevelGearVendor", ["WCP", "AM", "TTB"], { WCP: "WCP", AM: "AndyMark", TTB: "ThriftyBot" });

export const BevelGearBore = boreEnum("BevelGearBore", ["HEX_3_8", "ROUNDED_HEX_3_8", "HEX_1_2", "KEY_8MM", "ROUND_1"]);
export const BevelGearMaterial = new Enum("BevelGearMaterial", ["ALUMINUM", "STEEL"], { ALUMINUM: "Aluminum", STEEL: "Steel" });

/** A bevel gear as its vendor lists it. Its pitch is a diametral pitch (`dp`, teeth per inch) or a module (mm). */
export interface Listing {
    vendor: string;
    partNumber: string;
    title: string;
    teeth: number;
    // The teeth of the gear it meshes with, at a right angle
    mateTeeth: number;
    pitch: { dp: number } | { module: number };
    bore: string;
    material: "ALUMINUM" | "STEEL";
    // A revision, where a vendor sells more than one: The Thrifty Bot's `v1` and `v2`
    version?: string;
}

const listing = (
    vendor: string,
    partNumber: string,
    title: string,
    teeth: number,
    mateTeeth: number,
    pitch: Listing["pitch"],
    bore: string,
    material: Listing["material"],
    version?: string
): Listing => ({ vendor, partNumber, title, teeth, mateTeeth, pitch, bore, material, ...(version === undefined ? {} : { version }) });

/** Every bevel gear each vendor lists, as its listing names it. */
export const CATALOG: Listing[] = [
    // https://wcproducts.com/products/bevel-gears
    listing("WCP", "WCP-0751", '15t Steel Bevel Gear (12 DP, 3/8" Hex Bore)', 15, 15, { dp: 12 }, "HEX_3_8", "STEEL"),
    listing("WCP", "WCP-2140", '15t 1:1 Steel Bevel Gear (15t:15t, 12 DP, 1/2" Hex Bore)', 15, 15, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2141", '15t 1:1 Aluminum Bevel Gear (15t:15t, 12 DP, 1/2" Hex Bore)', 15, 15, { dp: 12 }, "HEX_1_2", "ALUMINUM"),
    listing("WCP", "WCP-2437", '15t 2:1 Steel Bevel Gear (15t:30t, 12 DP, 1/2" Hex Bore)', 15, 30, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2438", '30t 2:1 Steel Bevel Gear (15t:30t, 12 DP, 1/2" Hex Bore)', 30, 15, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2439", '30t 2:1 Aluminum Bevel Gear (15t:30t, 12 DP, 1/2" Hex Bore)', 30, 15, { dp: 12 }, "HEX_1_2", "ALUMINUM"),
    listing("WCP", "WCP-2440", '15t 3:1 Steel Bevel Gear (15t:45t, 12 DP, 1/2" Hex Bore)', 15, 45, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2441", '45t 3:1 Steel Bevel Gear (15t:45t, 12 DP, 1/2" Hex Bore)', 45, 15, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2442", '45t 3:1 Aluminum Bevel Gear (15t:45t, 12 DP, 1/2" Hex Bore)', 45, 15, { dp: 12 }, "HEX_1_2", "ALUMINUM"),
    listing("WCP", "WCP-0233", '45t Steel Bevel Gear (1.5 Module, 1" Round Bore)', 45, 15, { module: 1.5 }, "ROUND_1", "STEEL"),
    listing("WCP", "WCP-0453", '45t Aluminum Bevel Gear (1.5 Module, 1" Round Bore)', 45, 15, { module: 1.5 }, "ROUND_1", "ALUMINUM"),
    listing("WCP", "WCP-0276", '15t Steel Bevel Gear (1.5 Module, 3/8" Hex Bore)', 15, 45, { module: 1.5 }, "HEX_3_8", "STEEL"),
    // https://andymark.com/search?q=bevel+gear: those with STEP files (not SDS's gears, or am-4826)
    listing("AM", "am-4869", "20 Tooth 1.5 Module 3/8 in. Hex Bore Steel Bevel Gear", 20, 20, { module: 1.5 }, "HEX_3_8", "STEEL"),
    listing("AM", "am-2620", "40 Tooth 1.25 Module 0.375 in. Hex Bore Steel Bevel Gear", 40, 20, { module: 1.25 }, "HEX_3_8", "STEEL"),
    listing("AM", "am-2621", "20 Tooth 1.25 Module 8 mm Round Bore Steel Bevel Gear", 20, 40, { module: 1.25 }, "KEY_8MM", "STEEL"),
    listing("AM", "am-3772", "20 Tooth 1.25 Module 0.5 in. Hex Bore Steel Miter Gear", 20, 20, { module: 1.25 }, "HEX_1_2", "STEEL"),
    listing("AM", "am-3776", "20 Tooth 1.25 Module 8 mm Round Bore Steel Miter Gear", 20, 20, { module: 1.25 }, "KEY_8MM", "STEEL"),
    // https://www.thethriftybot.com/products/15t-45t-bevel-gear-pair-set-1-25-module (v1): its STEP files are in the
    // Google Drive folder it links. Thrifty Swerve's (v2, https://www.thethriftybot.com/products/thrifty-swerve-bevel-gear-kit)
    // are TTB-S-07 and TTB-S-08 in its module's STEP file, linked from https://www.thethriftybot.com/products/thrifty-swerve
    listing("TTB", "TTB-S-015", '15t v1 Steel Bevel Gear (1.25 Module, 3/8" Hex Bore)', 15, 45, { module: 1.25 }, "ROUNDED_HEX_3_8", "STEEL", "v1"),
    listing("TTB", "TTB-S-016", '45t v1 Steel Bevel Gear (1.25 Module, 1" Round Bore)', 45, 15, { module: 1.25 }, "ROUND_1", "STEEL", "v1"),
    listing("TTB", "TTB-S-07", '45t v2 Steel Bevel Gear (1.25 Module, 1" Round Bore)', 45, 15, { module: 1.25 }, "ROUND_1", "STEEL", "v2"),
    listing("TTB", "TTB-S-08", '15t v2 Steel Bevel Gear (1.25 Module, 3/8" Hex Bore)', 15, 45, { module: 1.25 }, "ROUNDED_HEX_3_8", "STEEL", "v2")
];

/** Its module, in inches. */
export function moduleInches(listing: Listing): number {
    return "dp" in listing.pitch ? 1 / listing.pitch.dp : listing.pitch.module / 25.4;
}

/** Its pitch cone's angle from its axis, in radians, meshing at a right angle. */
export function pitchAngle(listing: Listing): number {
    return Math.atan2(1, listing.mateTeeth / listing.teeth);
}

function pitchName(listing: Listing): [string, string] {
    if ("dp" in listing.pitch) return [`${listing.pitch.dp}DP`, `${listing.pitch.dp} DP`];
    const module = String(listing.pitch.module);
    return [`M${module.replace(".", "_")}`, `${module} Module`];
}

/**
 * A listing's Teeth option: its teeth, material, pitch, ratio and version, as `T15_STEEL_12DP_3_1` and `15T Steel (12
 * DP, 3:1)`, or `T15_STEEL_M1_25_3_1_V2` and `15T Steel (1.25 Module, 3:1, v2)`.
 */
export function teethOption(listing: Listing): [string, string] {
    const [high, low] = [Math.max(listing.teeth, listing.mateTeeth), Math.min(listing.teeth, listing.mateTeeth)];
    const ratio = high % low === 0 ? [high / low, 1] : [high, low];
    const [pitchId, pitch] = pitchName(listing);
    const version = listing.version === undefined ? [] : [listing.version];
    return [
        [`T${listing.teeth}`, listing.material, pitchId, ...ratio, ...version.map((v) => v.toUpperCase())].join("_"),
        `${listing.teeth}T ${BevelGearMaterial.names![listing.material]} (${[pitch, ratio.join(":"), ...version].join(", ")})`
    ];
}

const teethOptions = new Map<string, [string, string, Listing]>();
for (const each of CATALOG) {
    const [id, name] = teethOption(each);
    teethOptions.set(id, [id, name, each]);
}
const sortedTeeth = [...teethOptions.values()].sort(
    ([a, , x], [b, , y]) => x.teeth - y.teeth || x.material.localeCompare(y.material) || moduleInches(y) - moduleInches(x) || a.localeCompare(b)
);
export const BevelGearTeeth = new Enum(
    "BevelGearTeeth",
    sortedTeeth.map(([id]) => id),
    Object.fromEntries(sortedTeeth.map(([id, name]) => [id, name]))
);

// Measuring: each gear's shape, from its STEP file, on OpenCascade (Node only, so its kernel's imported to measure)
//
// The gear is turned to stand on its back, its axis up +Z toward its apex. Then:
//
// - Two cuts through its teeth (across its axis, or round it for a flat gear) give its teeth's widths.
// - Its apex is its root cones', where its gaps have them; else, as its flanks are cones through it, where the two cuts
//   agree on a tooth's width at the same angle from it.
// - Its pressure angle is the one whose spherical involutes fit its flanks best, and with it, its teeth's thickness on
//   its pitch cone (from the teeth of the pair).
// - Cuts through its axis at a tooth's middle and a gap's give its turned outlines.
// - Cuts across its axis between the heights of its flat faces give its bore and holes: what's cut from it there.

const MM_PER_INCH = 25.4;

/** A sketch entity, in inches: a line's ends, an arc's start, middle and end, a circle, or a spline's points. */
export type SectionEntity =
    | { line: [number, number, number, number] }
    | { arc: [number, number, number, number, number, number] }
    | { circle: [number, number, number] }
    | { spline: [number, number][] };

/** Cut through a gear from `bottom` to `top` (inches above its back): each loop of a bore or hole. */
export interface Layer {
    bottom: number;
    top: number;
    loops: SectionEntity[][];
}

/** A bevel gear as its STEP file has it, in inches and degrees, standing on its back, its apex up the Z axis. */
export interface Measured {
    teeth: number;
    apex: number;
    pressureAngle: number;
    // Its teeth's circular thickness on the pitch circle at the cone distance of its listed module
    thickness: number;
    // A tooth's middle, in [0, 360 / teeth)
    toothAngle: number;
    // The angle of its roots from its axis
    rootAngle: number;
    // The furthest its tips are from its axis, seen from its apex
    tipAngle: number;
    // How far its gaps run along its pitch cone from its apex, at their front and back ends
    gapReach: [number, number];
    // Its turned outlines through a tooth's middle and a gap's, as [r, z] points: its bore filled in
    outline: [number, number][];
    gapOutline: [number, number][];
    layers: Layer[];
    // Its bore's chamfers and countersinks: cones about its axis, each as the [r, z] ends of a line along it
    chamfers: [[number, number], [number, number]][];
    // Its STEP file's shape: its diameter and height, and its volume in cubic inches
    diameter: number;
    height: number;
    volume: number;
}

type Vec3 = [number, number, number];
type Point = [number, number];

const round = (value: number): number => pyRound(value, 5);
const degrees = (radians: number): number => (radians * 180) / Math.PI;

/** The spherical involute function, as gearCommon.fs's `sphericalInvolute`. */
function sphericalInvolute(baseAngle: number, angle: number): number {
    const roll = Math.acos(Math.min(Math.cos(angle) / Math.cos(baseAngle), 1));
    return roll / Math.sin(baseAngle) - Math.atan(Math.tan(roll) / Math.sin(baseAngle));
}

/**
 * Measures a gear of `teeth`, whose pitch cone is `pitchAngle` (radians) from its axis and whose pitch radius at its
 * listed module is `pitchRadius` (inches), from `step` (a STEP file's bytes).
 */
export async function measureBevelGear(step: Uint8Array, teeth: number, pitchAngle: number, pitchRadius: number): Promise<Measured> {
    const { loadGeometryKernel } = await import("../../fs/src/eval/geometry-node.ts");
    const geometry = await import("../../fs/src/eval/geometry.ts");
    await loadGeometryKernel();
    // opencascade.js's typings give its enums and overloads poorly
    const oc = geometry.occ() as any;
    const progress = () => new oc.Message_ProgressRange_1();

    oc.FS.writeFile("/bevel.step", step);
    const reader = new oc.STEPControl_Reader_1();
    reader.ReadFile("/bevel.step");
    reader.TransferRoots(progress());
    // Healed: OpenCascade's booleans fault on some vendors' files as read (WCP's 1.5 module 45T)
    const fix = new oc.ShapeFix_Shape_2(reader.OneShape());
    fix.Perform(progress());
    const read = fix.Shape();
    reader.delete();
    oc.FS.unlink("/bevel.step");

    // Its axis: the one most of its cones share (each gap's root and each tooth's tip is one)
    const axes: { direction: Vec3; location: Vec3 }[] = [];
    for (const face of geometry.subshapes(read, "FACE")) {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        if (surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_Cone) {
            const axis = surface.Cone().Axis();
            const [d, p] = [axis.Direction(), axis.Location()];
            const direction: Vec3 = [d.X(), d.Y(), d.Z()];
            const sign = direction.find((v) => Math.abs(v) > 1e-6)! > 0 ? 1 : -1;
            axes.push({ direction: geometry.scale(direction, sign), location: [p.X(), p.Y(), p.Z()] });
        }
        surface.delete();
    }
    const parallel = (a: Vec3, b: Vec3): boolean => geometry.norm(geometry.cross(a, b)) < 1e-4;
    const direction = axes
        .map((axis) => axis.direction)
        .reduce((best, d) => (axes.filter((a) => parallel(a.direction, d)).length > axes.filter((a) => parallel(a.direction, best)).length ? d : best));
    // Where each parallel axis crosses the plane through the origin square to them: holes' countersinks are cones
    // too, off the gear's axis
    const crossing = (location: Vec3): Vec3 => geometry.sub(location, geometry.scale(direction, geometry.dot(location, direction)));
    const along = axes.filter((axis) => parallel(axis.direction, direction)).map((axis) => crossing(axis.location));
    const near = (a: Vec3, b: Vec3): boolean => geometry.norm(geometry.sub(a, b)) < 1e-3;
    const location = along.reduce((best, p) => (along.filter((q) => near(p, q)).length > along.filter((q) => near(best, q)).length ? p : best));

    const transform = (shape: any, set: (trsf: any) => void): any => {
        const trsf = new oc.gp_Trsf_1();
        set(trsf);
        return new oc.BRepBuilderAPI_Transform_2(shape, trsf, true).Shape();
    };
    // Onto the Z axis, then the right way up, on its back
    let shape = transform(read, (trsf) => trsf.SetTranslation_1(new oc.gp_Vec_4(...geometry.scale(location, -1))));
    const turn = geometry.cross(direction, [0, 0, 1]);
    if (geometry.norm(turn) > 1e-9) {
        const angle = Math.acos(Math.max(-1, Math.min(1, direction[2])));
        shape = transform(shape, (trsf) =>
            trsf.SetRotation_1(new oc.gp_Ax1_2(new oc.gp_Pnt_3(0, 0, 0), new oc.gp_Dir_4(...geometry.unit(turn))), angle)
        );
    }

    const bounds = (): [Vec3, Vec3] => geometry.shapeBounds([shape]);
    // What a builder made. It's kept: opencascade.js's `Shape()` is a reference into the builder, so freeing it frees the shape
    const made = (builder: any): any => builder.Shape();
    const point = (p: any): Vec3 => [p.X(), p.Y(), p.Z()];

    /** The faces of `shape` on the plane through `origin` square to `normal`, cut by a slab there. */
    const planeFaces = (origin: Vec3, normal: Vec3, x: Vec3, halfPlane: boolean, of: any = shape): any[] => {
        const thickness = 0.002;
        const size = 1000;
        const axes = new oc.gp_Ax2_2(new oc.gp_Pnt_3(...geometry.add(origin, geometry.scale(normal, -thickness))), new oc.gp_Dir_4(...normal), new oc.gp_Dir_4(...x));
        const y = geometry.cross(normal, x);
        const corner = geometry.add(geometry.add(origin, geometry.scale(normal, -thickness)), geometry.scale(y, -size));
        const box = halfPlane
            ? made(new oc.BRepPrimAPI_MakeBox_5(new oc.gp_Ax2_2(new oc.gp_Pnt_3(...corner), new oc.gp_Dir_4(...normal), new oc.gp_Dir_4(...x)), size, 2 * size, thickness))
            : made(new oc.BRepPrimAPI_MakeCylinder_3(axes, size, thickness));
        const cut = made(new oc.BRepAlgoAPI_Common_3(of, box, progress()));
        const onPlane = geometry.subshapes(cut, "FACE").filter((face: any) => {
            const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
            const flat = surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_Plane;
            const plane = flat ? surface.Plane() : undefined;
            surface.delete();
            if (plane === undefined) return false;
            const n = point(plane.Axis().Direction());
            const p = point(plane.Location());
            return parallel(n, normal) && Math.abs(geometry.dot(geometry.sub(p, origin), normal) + thickness) < 1e-6;
        });
        return onPlane;
    };

    /** A face's loops as polylines, its outer loop first, each point in the plane's own (x, y). */
    const loopPolylines = (face: any, origin: Vec3, x: Vec3, y: Vec3): Point[][] => {
        const outer = oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face));
        const wires = [outer];
        const explorer = new oc.TopExp_Explorer_2(face, oc.TopAbs_ShapeEnum.TopAbs_WIRE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
        for (; explorer.More(); explorer.Next()) if (!explorer.Current().IsSame(outer)) wires.push(explorer.Current());
        return wires.map((wire: any) => {
            const points: Point[] = [];
            const edges = new oc.BRepTools_WireExplorer_2(oc.TopoDS.Wire_1(wire));
            while (edges.More()) {
                let line = geometry.edgePolyline(edges.Current(), 0.0005, 0.05);
                if (edges.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED) line = line.reverse();
                for (const p of line) {
                    const q = geometry.sub(p, origin);
                    points.push([geometry.dot(q, x), geometry.dot(q, y)]);
                }
                edges.Next();
            }
            return points;
        });
    };

    /**
     * A cut through its teeth, as `[s, angle]` points round the loop its teeth make: across its axis at height `at`,
     * where `s` is the radius, or round a cylinder of radius `at` about it, where `s` is the height.
     */
    interface Cut {
        across: boolean;
        at: number;
        loop: Point[];
        root: number;
        tip: number;
        // Round its axis, whether its teeth stand up from the cylinder's band, rather than down
        up?: boolean;
    }
    /** As far down from its tips as a loop (`[s, angle]`) has all its teeth, each narrower than the pitch. */
    const rootOf = (loop: Point[]): { root: number; tip: number } | undefined => {
        const s = loop.map(([value]) => value).filter((value) => !Number.isNaN(value));
        const [lowest, tip] = [Math.min(...s), Math.max(...s)];
        const step = (tip - lowest) / 500;
        let root: number | undefined;
        for (let level = tip - step; level > lowest; level -= step) {
            const found = teethAt(loop, level);
            const whole = found.length === teeth && found.every(({ width }) => width < (2 * Math.PI) / teeth);
            if (whole) root = level;
            else if (root !== undefined) break;
        }
        return root === undefined ? undefined : { root, tip };
    };
    // Whether its teeth are known to face up (by its root cones), so a cut round it needn't tell
    let facesUp = false;
    const cutAt = (across: boolean, at: number): Cut => {
        if (across) {
            // Where it crosses the plane: each edge as [radius, angle] points between NaNs. A section, not a boolean,
            // which OpenCascade faults on for some files
            const plane = new oc.gp_Pln_3(new oc.gp_Pnt_3(0, 0, at), new oc.gp_Dir_4(0, 0, 1));
            const section = made(new oc.BRepAlgoAPI_Section_5(shape, plane, true));
            const loop = geometry
                .subshapes(section, "EDGE")
                .flatMap((edge: any) => [
                    ...geometry.edgePolyline(edge, 0.0005, 0.05).map(([x, y]): Point => [Math.hypot(x, y), Math.atan2(y, x)]),
                    [NaN, NaN] as Point
                ]);
            const found = rootOf(loop);
            if (found === undefined) throw new Error(`Found no teeth in a cut across it at ${at}`);
            return { across, at, loop, ...found };
        }
        // Where it crosses a cylinder about its axis: each edge, but for whole circles (a band's top or bottom), as
        // [height, angle] points between NaNs
        const [lo, hi] = bounds();
        const axes = new oc.gp_Ax2_3(new oc.gp_Pnt_3(0, 0, lo[2] - 1), new oc.gp_Dir_4(0, 0, 1));
        const cylinder = made(new oc.BRepPrimAPI_MakeCylinder_3(axes, at, hi[2] - lo[2] + 2));
        const side = geometry.subshapes(cylinder, "FACE").find((face: any) => {
            const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
            const round = surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_Cylinder;
            surface.delete();
            return round;
        });
        const section = made(new oc.BRepAlgoAPI_Section_3(shape, side, true));
        const lines: Vec3[][] = [];
        for (const edge of geometry.subshapes(section, "EDGE")) {
            const line = geometry.edgePolyline(edge, 0.0005, 0.05);
            const [first, last] = [line[0]!, line[line.length - 1]!];
            const heights = line.map((p) => p[2]);
            const circle = Math.max(...heights) - Math.min(...heights) < 1e-6 && Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6;
            if (line.length > 1 && !circle) lines.push(line);
        }
        // Heights taken up or down, whichever way its teeth stand out: its tips are then its furthest
        let best: Cut | undefined;
        for (const up of facesUp ? [true] : [true, false]) {
            const sign = up ? 1 : -1;
            const loop = lines.flatMap((line) => [...line.map(([x, y, z]): Point => [sign * z, Math.atan2(y, x)]), [NaN, NaN] as Point]);
            const found = rootOf(loop);
            if (found !== undefined && (best === undefined || found.tip - found.root > best.tip - best.root)) {
                best = { across, at, loop, ...found, up };
            }
        }
        if (best === undefined) throw new Error(`Found no teeth in a cut round it at ${at}`);
        return best;
    };

    /** Where a loop crosses `s`, each as its angle (and whether it's going out, or up). */
    const crossings = (loop: Point[], s: number): [number, boolean][] => {
        const found: [number, boolean][] = [];
        for (let i = 0; i < loop.length; i++) {
            const [a, b] = [loop[i]!, loop[(i + 1) % loop.length]!];
            // A gap between edges is NaN
            if (!((a[0] - s) * (b[0] - s) < 0)) continue;
            const t = (s - a[0]) / (b[0] - a[0]);
            let delta = b[1] - a[1];
            if (delta > Math.PI) delta -= 2 * Math.PI;
            if (delta < -Math.PI) delta += 2 * Math.PI;
            found.push([a[1] + t * delta, b[0] > a[0]]);
        }
        return found.sort((p, q) => p[0] - q[0]);
    };

    /**
     * Each tooth's angular width at `s`, and its middle. Round the circle, the cut's crossings alternate between a
     * tooth's start and a gap's: which is which is told by the furthest point, a tip.
     */
    const teethAt = (loop: Point[], s: number): { width: number; middle: number }[] => {
        const found = crossings(loop, s);
        if (found.length % 2) return [];
        const widths = (start: boolean) =>
            found.flatMap(([angle], i) => {
                if ((i % 2 === 0) !== start) return [];
                let next = found[(i + 1) % found.length]![0];
                if (next <= angle) next += 2 * Math.PI;
                return [{ width: next - angle, middle: angle + (next - angle) / 2 }];
            });
        const [a, b] = [widths(true), widths(false)];
        // The teeth are on the side holding the furthest point
        const tip = loop.reduce((p, q) => (q[0] > p[0] ? q : p));
        const holds = (teeth: { width: number; middle: number }[]) =>
            teeth.some(({ width, middle }) => Math.abs(((tip[1] - middle + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) < width / 2);
        return holds(a) ? a : b;
    };

    // Its flanks' corners, as [r, z]: a line through them runs about along its pitch cone, down from its apex
    const flankPoints = (): Point[] => {
        const found: Point[] = [];
        for (const face of geometry.subshapes(shape, "FACE")) {
            const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
            const spline = surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_BSplineSurface;
            surface.delete();
            if (!spline) continue;
            for (const vertex of geometry.subshapes(face, "VERTEX")) {
                const p = point(oc.BRep_Tool.Pnt(oc.TopoDS.Vertex_1(vertex)));
                found.push([Math.hypot(p[0], p[1]), p[2]]);
            }
        }
        if (found.length < teeth) throw new Error("Found too few of its flanks' corners");
        return found;
    };
    const tryCut = (across: boolean, at: number): Cut | undefined => {
        try {
            return cutAt(across, at);
        } catch {
            return undefined;
        }
    };
    /**
     * Two cuts finding all its teeth from root to tip, that see them from different angles: two across its axis as far
     * apart as they can be for a gear whose teeth point up it; for a flat one, one across it and one round it, or two
     * across it where none round it finds them whole. And whether its teeth point up, toward its apex: its tips come in
     * toward it.
     */
    const teethCuts = (): { low: Cut; high: Cut; up: boolean; z1: number; r1: number } => {
        const flanks = flankPoints();
        const [rs, zs] = [flanks.map(([r]) => r), flanks.map(([, z]) => z)];
        const [r0, r1, z0, z1] = [Math.min(...rs), Math.max(...rs), Math.min(...zs), Math.max(...zs)];
        const planes: Cut[] = [];
        // Well inside its teeth first: near their ends, chamfers and their back and front cones are cut too
        for (const f of [0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2]) {
            const cut = tryCut(true, z0 + (z1 - z0) * f);
            if (cut !== undefined) planes.push(cut);
            else if (planes.length >= 2) break;
        }
        for (const f of planes.length ? [] : [0.9, 0.1]) {
            const cut = tryCut(true, z0 + (z1 - z0) * f);
            if (cut !== undefined) planes.push(cut);
        }
        const acrossBoth = (): { low: Cut; high: Cut; up: boolean; z1: number; r1: number } => {
            const [low, high] = [planes[planes.length - 1]!, planes[0]!];
            return { low, high, up: high.tip < low.tip, z1, r1 };
        };
        // Two across a flat gear see its teeth from much the same angle, so one goes round it if it can
        if (planes.length >= 2 && pitchAngle <= Math.PI / 4) return acrossBoth();
        const rounds: Cut[] = [];
        for (const f of [0.7, 0.8, 0.6, 0.5, 0.9, 0.4]) {
            const cut = tryCut(false, r0 + (r1 - r0) * f);
            if (cut === undefined) continue;
            if (planes.length) return { low: planes[0]!, high: cut, up: cut.up!, z1, r1 };
            rounds.push(cut);
            // Without one across it, two round it as far apart as they find its teeth whole
            if (rounds.length === 2) return { low: rounds[0]!, high: rounds[1]!, up: rounds[0]!.up!, z1, r1 };
        }
        if (planes.length >= 2) return acrossBoth();
        throw new Error("Found its teeth whole in too few cuts");
    };
    // Stood on its back, its teeth up
    const standUp = (): void => {
        const [lo] = bounds();
        shape = transform(shape, (trsf) => trsf.SetTranslation_1(new oc.gp_Vec_4(0, 0, -lo[2])));
    };
    /** A cone face about its axis, as the line along it (`[r, z]` at each end) and a point in its middle. */
    const coaxialCone = (face: any): { ends: [Point, Point]; middle: Vec3 } | undefined => {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        try {
            if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Cone) return undefined;
            // From points on it: a mirrored placement (as in an assembly) misplaces `Cone()`'s apex and angle
            const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
            const at = (t: number, v: number): Vec3 => point(surface.Value(u0 + (u1 - u0) * t, v));
            const rz = ([x, y, z]: Vec3): Point => [Math.hypot(x, y), z];
            const ring = [0.1, 0.5, 0.9].map((t) => rz(at(t, v0)));
            if (ring.some(([r, z]) => Math.abs(r - ring[0]![0]) > 1e-3 || Math.abs(z - ring[0]![1]) > 1e-3)) return undefined;
            const ends: [Point, Point] = [ring[1]!, rz(at(0.5, v1))];
            if (Math.abs(ends[1][1] - ends[0][1]) < 1e-3) return undefined;
            return { ends, middle: at(0.5, (v0 + v1) / 2) };
        } finally {
            surface.delete();
        }
    };
    /**
     * The apex of its gaps' roots, where they're cones, one per gap (WCP's 12 DP gears' are filleted): straight bevel
     * gears' roots run to their apex.
     */
    const rootConeApex = (): number | undefined => {
        const cones = new Map<string, { apex: number; semi: number; count: number }>();
        for (const face of geometry.subshapes(shape, "FACE")) {
            const cone = coaxialCone(face);
            if (cone === undefined) continue;
            const [a, c] = cone.ends;
            const semi = Math.atan2(Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1]));
            if (semi < pitchAngle && semi > pitchAngle - Math.PI / 12) {
                const apex = a[1] - (a[0] * (c[1] - a[1])) / (c[0] - a[0]);
                const key = `${semi.toFixed(5)} ${apex.toFixed(3)}`;
                const found = cones.get(key) ?? { apex, semi, count: 0 };
                found.count++;
                cones.set(key, found);
            }
        }
        // Nearest its pitch cone: a chamfer on its tips can be a cone a little further from it
        return [...cones.values()].filter(({ count }) => count >= teeth).sort((p, q) => q.semi - p.semi)[0]?.apex;
    };
    standUp();
    // A flat gear's cuts can't always tell which way its teeth face, but its root cones' apex can
    const coneApex = rootConeApex();
    if (coneApex !== undefined && coneApex < (bounds()[0][2] + bounds()[1][2]) / 2) {
        shape = transform(shape, (trsf) => trsf.SetRotation_1(new oc.gp_Ax1_2(new oc.gp_Pnt_3(0, 0, 0), new oc.gp_Dir_4(1, 0, 0)), Math.PI));
        standUp();
    }
    facesUp = coneApex !== undefined;
    let found = teethCuts();
    if (!found.up && coneApex === undefined) {
        shape = transform(shape, (trsf) => trsf.SetRotation_1(new oc.gp_Ax1_2(new oc.gp_Pnt_3(0, 0, 0), new oc.gp_Dir_4(1, 0, 0)), Math.PI));
        standUp();
        found = teethCuts();
        if (!found.up) throw new Error("Its teeth point down whichever way up it is");
    }
    const [lo, hi] = bounds();
    const { low, high, z1, r1 } = found;

    /** A point's angle from its axis, seen from the apex. */
    const polar = (cut: Cut, s: number, apex: number): number => (cut.across ? Math.atan2(s, apex - cut.at) : Math.atan2(cut.at, apex - s));
    /** Where a cut is at an angle from its axis. */
    const sAt = (cut: Cut, angle: number, apex: number): number =>
        cut.across ? (apex - cut.at) * Math.tan(angle) : apex - cut.at / Math.tan(angle);
    const samples = 24;
    const widths = (cut: Cut): Point[] =>
        Array.from({ length: samples + 1 }, (_, i) => {
            const s = cut.root + (cut.tip - cut.root) * (0.05 + (0.9 * i) / samples);
            const found = teethAt(cut.loop, s);
            return [s, found.reduce((sum, t) => sum + t.width, 0) / found.length] as Point;
        });
    const [lowWidths, highWidths] = [widths(low), widths(high)];
    const interpolate = (table: Point[], x: number): number | undefined => {
        for (let i = 0; i + 1 < table.length; i++) {
            const [a, b] = [table[i]!, table[i + 1]!];
            if ((x - a[0]) * (x - b[0]) <= 0) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
        }
        return undefined;
    };
    // The apex: where its teeth's widths at the same angle from it agree
    const mismatch = (apex: number): number => {
        let sum = 0;
        let count = 0;
        for (const [s, width] of lowWidths) {
            const other = interpolate(highWidths, sAt(high, polar(low, s, apex), apex));
            if (other === undefined) continue;
            sum += (other - width) ** 2;
            count++;
        }
        return count < samples / 3 ? Infinity : sum / count;
    };
    const rootCone = rootConeApex();
    if (rootCone !== undefined && rootCone <= z1) throw new Error("Its roots' cones point down");
    // Else (WCP's are filleted), anywhere above its teeth, up to well past where its flanks' corners point
    let [from, to] = [z1 + 0.1, z1 + 3 * r1];
    for (let pass = 0; rootCone === undefined && pass < 8; pass++) {
        let best = from;
        const steps = 300;
        for (let i = 0; i <= steps; i++) {
            const apex = from + ((to - from) * i) / steps;
            if (mismatch(apex) < mismatch(best)) best = apex;
        }
        const step = (to - from) / steps;
        [from, to] = [Math.max(z1 + 0.1, best - 2 * step), best + 2 * step];
    }
    const apex = rootCone ?? (from + to) / 2;
    if (rootCone === undefined && !Number.isFinite(mismatch(apex))) throw new Error("Found no apex its teeth's widths agree about");

    // Each sample's angle from the apex, and its tooth's half width there
    const flank = [low, high].flatMap((cut, i) => [lowWidths, highWidths][i]!.map(([s, w]) => [polar(cut, s, apex), w / 2]));
    // The pressure angle whose spherical involutes fit its flanks best, and the tooth they make on its pitch cone: for
    // each pressure angle, the half width there is the mean that fits, so its cuts needn't reach its pitch cone
    const fit = (pressure: number): { error: number; pitchHalf: number } => {
        const base = Math.asin(Math.sin(pitchAngle) * Math.cos(pressure));
        const above = flank.filter(([angle]) => angle! >= base);
        const pitchHalf =
            above.reduce((sum, [angle, half]) => sum + half! + sphericalInvolute(base, angle!), 0) / above.length - sphericalInvolute(base, pitchAngle);
        const error = above.reduce((sum, [angle, half]) => {
            const predicted = pitchHalf + sphericalInvolute(base, pitchAngle) - sphericalInvolute(base, angle!);
            return sum + (predicted - half!) ** 2;
        }, 0);
        return { error, pitchHalf };
    };
    let pressure = (20 * Math.PI) / 180;
    for (let a = 10; a <= 30; a += 0.25) if (fit((a * Math.PI) / 180).error < fit(pressure).error) pressure = (a * Math.PI) / 180;
    const pitchHalf = fit(pressure).pitchHalf;
    if (!Number.isFinite(pitchHalf)) throw new Error("Found no flank to fit");

    // A tooth's middle
    const pitch = (2 * Math.PI) / teeth;
    const middles = teethAt(low.loop, (low.root + low.tip) / 2).map((t) => t.middle);
    const sin = middles.reduce((s, m) => s + Math.sin(m * teeth), 0);
    const cos = middles.reduce((s, m) => s + Math.cos(m * teeth), 0);
    const toothAngle = (((Math.atan2(sin, cos) / teeth) % pitch) + pitch) % pitch;

    /** Its outline through the middle of a tooth (or a gap, `offset` half a pitch) whose cut has no holes in it. */
    const outlineAt = (offset: number): Point[] => {
        for (let k = 0; k < teeth; k++) {
            const angle = toothAngle + offset + k * pitch;
            const x: Vec3 = [Math.cos(angle), Math.sin(angle), 0];
            const normal: Vec3 = [-Math.sin(angle), Math.cos(angle), 0];
            // In the plane: x out from the axis, y up it
            const loops = planeFaces([0, 0, 0], normal, x, true).map((face) => loopPolylines(face, [0, 0, 0], x, [0, 0, 1]));
            if (loops.length !== 1 || loops[0]!.length !== 1) continue;
            // Its bore filled in: what's at its inside, out to a little past it
            const found = loops[0]![0]!;
            const inside = Math.min(...found.map(([r]) => r));
            return found.map(([r, z]): Point => [r < inside + 0.02 ? 0 : r, z]);
        }
        throw new Error("Every cut through its axis crosses a hole");
    };
    const outline = outlineAt(0);
    const gapOutline = outlineAt(pitch / 2);
    // Its roots' angle from the apex: through a gap's middle, its outline runs straight along its root toward the apex.
    // Cuts across its teeth find them apart somewhere up a filleted root, so they're only for an outline without one
    let rootAngle = (polar(low, low.root, apex) + polar(high, high.root, apex)) / 2;
    let rootRun = 2.5;
    for (let i = 0; i < gapOutline.length; i++) {
        const [a, b] = [gapOutline[i]!, gapOutline[(i + 1) % gapOutline.length]!];
        const [pa, pb] = [Math.atan2(a[0], apex - a[1]), Math.atan2(b[0], apex - b[1])];
        const run = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (Math.abs(pa - pb) < 1e-3 && pa < pitchAngle && pa > pitchAngle - Math.PI / 12 && run > rootRun) {
            [rootAngle, rootRun] = [(pa + pb) / 2, run];
        }
    }

    // Its gaps: where the outline crosses the root cone's line, from the apex
    const rootLine = (z: number): number => (apex - z) * Math.tan(rootAngle);
    const reach: number[] = [];
    for (let i = 0; i < outline.length; i++) {
        const [a, b] = [outline[i]!, outline[(i + 1) % outline.length]!];
        const [da, db] = [a[0] - rootLine(a[1]), b[0] - rootLine(b[1])];
        if (da * db >= 0) continue;
        const t = da / (da - db);
        const [r, z] = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
        reach.push(Math.hypot(r, apex - z));
    }
    if (reach.length < 2) throw new Error("Its root cone crosses its outline less than twice");
    // Its tips: the furthest the outline is from its axis, seen from the apex, between where its gaps end
    const [front, back] = [Math.min(...reach), Math.max(...reach)];
    let tipAngle = -Infinity;
    for (let i = 0; i < outline.length; i++) {
        const [a, b] = [outline[i]!, outline[(i + 1) % outline.length]!];
        for (let k = 0; k <= 20; k++) {
            const [r, z] = [a[0] + ((b[0] - a[0]) * k) / 20, a[1] + ((b[1] - a[1]) * k) / 20];
            const distance = Math.hypot(r, apex - z);
            if (r > rootLine(z) && distance > front - 1e-3 && distance < back + 1e-3) tipAngle = Math.max(tipAngle, Math.atan2(r, apex - z));
        }
    }
    if (tipAngle === -Infinity) throw new Error("Found no tips between where its gaps end");
    const coneDistance = (pitchRadius * MM_PER_INCH) / Math.sin(pitchAngle);

    // A little simpler, in inches: repeated points, and points along a straight run, dropped
    const simplify = (points: Point[]): [number, number][] => {
        const kept: Point[] = [];
        for (const p of points) {
            const last = kept.at(-1);
            if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 1e-4) continue;
            if (kept.length >= 2) {
                const [a, b] = [kept[kept.length - 2]!, kept[kept.length - 1]!];
                const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
                // Engraved text, 0.001 in. deep, goes too: it would revolve into rings
                if (Math.abs(cross) / Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.03) kept.pop();
            }
            kept.push(p);
        }
        const [first, last] = [kept[0]!, kept[kept.length - 1]!];
        if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-4) kept.pop();
        return kept.map(([r, z]) => [round(r / MM_PER_INCH), round(z / MM_PER_INCH)]);
    };

    // Its bore and holes: what is cut from it, in layers between the heights of its faces across its axis
    const heights: number[] = [];
    for (const face of geometry.subshapes(shape, "FACE")) {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        if (surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_Plane) {
            const plane = surface.Plane();
            if (parallel(point(plane.Axis().Direction()), [0, 0, 1])) {
                const z = plane.Location().Z();
                if (!heights.some((h) => Math.abs(h - z) < 1e-4)) heights.push(z);
            }
        }
        surface.delete();
    }
    heights.push(lo[2], hi[2]);
    heights.sort((a, b) => a - b);
    const entity = (edge: any, reversed: boolean): SectionEntity => {
        const curve = new oc.BRepAdaptor_Curve_2(oc.TopoDS.Edge_1(edge));
        let [first, last] = [curve.FirstParameter(), curve.LastParameter()];
        if (reversed) [first, last] = [last, first];
        const at = (t: number): [number, number] => {
            const p = curve.Value(t);
            return [round(p.X() / MM_PER_INCH), round(p.Y() / MM_PER_INCH)];
        };
        const type = curve.GetType();
        let found: SectionEntity;
        if (type === oc.GeomAbs_CurveType.GeomAbs_Line) found = { line: [...at(first), ...at(last)] };
        else if (type === oc.GeomAbs_CurveType.GeomAbs_Circle) {
            const circle = curve.Circle();
            const center = circle.Location();
            found =
                Math.abs(Math.abs(last - first) - 2 * Math.PI) < 1e-9
                    ? { circle: [round(center.X() / MM_PER_INCH), round(center.Y() / MM_PER_INCH), round(circle.Radius() / MM_PER_INCH)] }
                    : { arc: [...at(first), ...at((first + last) / 2), ...at(last)] };
        } else found = { spline: Array.from({ length: 9 }, (_, i) => at(first + ((last - first) * i) / 8)) };
        curve.delete();
        return found;
    };
    /** Whether a closed polyline goes round a point. */
    const encloses = (points: Point[], [x, y]: Point): boolean => {
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const [a, b] = [points[i]!, points[j]!];
            if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
        }
        return inside;
    };
    /**
     * What's cut from it across its axis at `z`: what a disk as wide as it is there has that it doesn't. A notch running
     * from its bore out through a hub's wall leaves the bore no hole of its own in the gear's section, so its bore is
     * the void round the axis, notch and all. Its holes are the others. None reaches its rim, where its teeth's gaps
     * are, and none but its bore goes round its axis, as air between a hub and a rim does.
     */
    const voidsAt = (z: number): any[] => {
        const reach = Math.max(
            ...planeFaces([0, 0, z], [0, 0, 1], [1, 0, 0], false).flatMap((face: any) =>
                loopPolylines(face, [0, 0, z], [1, 0, 0], [0, 1, 0])[0]!.map(([u, v]) => Math.hypot(u, v))
            )
        );
        const disk = made(new oc.BRepPrimAPI_MakeCylinder_3(new oc.gp_Ax2_3(new oc.gp_Pnt_3(0, 0, z - 0.01), new oc.gp_Dir_4(0, 0, 1)), reach, 0.02));
        const cut = made(new oc.BRepAlgoAPI_Cut_3(disk, shape, progress()));
        return planeFaces([0, 0, z], [0, 0, 1], [1, 0, 0], false, cut).filter((face: any) => {
            const [outer, ...inner] = loopPolylines(face, [0, 0, z], [1, 0, 0], [0, 1, 0]);
            const furthest = Math.max(...outer!.map(([u, v]) => Math.hypot(u, v)));
            const roundAxis = encloses(outer!, [0, 0]) && !inner.some((loop) => encloses(loop, [0, 0]));
            return furthest < reach - 0.05 && (roundAxis || (!inner.length && !encloses(outer!, [0, 0])));
        });
    };
    const cuts: { bottom: number; top: number; voids: any[] }[] = [];
    for (let i = 0; i + 1 < heights.length; i++) {
        const [bottom, top] = [heights[i]!, heights[i + 1]!];
        if (top - bottom >= 0.1) cuts.push({ bottom, top, voids: voidsAt((bottom + top) / 2) });
    }
    // How far its bore reaches from its axis, at its widest
    const boreReach = Math.max(
        0,
        ...cuts.flatMap(({ voids }) =>
            voids.flatMap((face: any) => {
                const [outer] = loopPolylines(face, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
                return encloses(outer!, [0, 0]) ? [Math.max(...outer!.map(([u, v]) => Math.hypot(u, v)))] : [];
            })
        )
    );
    /** Whether a point is in it. */
    const holds = (p: Vec3): boolean => {
        const classifier = new oc.BRepClass3d_SolidClassifier_3(shape, new oc.gp_Pnt_3(...p), 1e-6);
        const state = classifier.State();
        classifier.delete();
        return state === oc.TopAbs_State.TopAbs_IN;
    };
    // Its bore's chamfers and countersinks: cones about its axis at its bore, with air inside them and it outside
    const chamfers = new Map<string, [Point, Point]>();
    for (const face of geometry.subshapes(shape, "FACE")) {
        const cone = coaxialCone(face);
        if (cone === undefined || Math.min(cone.ends[0][0], cone.ends[1][0]) > boreReach + 0.25) continue;
        const [x, y, z] = cone.middle;
        const out = (by: number): Vec3 => [x * (1 + by / Math.hypot(x, y)), y * (1 + by / Math.hypot(x, y)), z];
        if (!holds(out(0.05)) || holds(out(-0.05))) continue;
        const ends = [...cone.ends].sort((a, b) => a[1] - b[1]) as [Point, Point];
        chamfers.set(JSON.stringify(ends.map((end) => end.map(round))), ends);
    }
    const chamfered = (z: number): boolean => [...chamfers.values()].some(([a, b]) => z > a[1] && z < b[1]);
    /** Whether a point of an outline is in a chamfer: air, as its bore is. */
    const inChamfer = ([r, z]: Point): boolean =>
        [...chamfers.values()].some(([a, b]) => z > a[1] - 1e-3 && z < b[1] + 1e-3 && r < a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + 0.02);
    const filled = (points: Point[]): Point[] => points.map(([r, z]): Point => [inChamfer([r, z]) ? 0 : r, z]);

    // A cut through a chamfer takes the bore beside it: the chamfer is cut as a cone
    const plain = cuts.filter(({ bottom, top }) => !chamfered((bottom + top) / 2));
    const layers: Layer[] = [];
    for (const cut of cuts) {
        const middle = (cut.bottom + cut.top) / 2;
        const nearest = chamfered(middle)
            ? plain.reduce<(typeof cuts)[number] | undefined>(
                  (best, each) =>
                      best === undefined || Math.abs((each.bottom + each.top) / 2 - middle) < Math.abs((best.bottom + best.top) / 2 - middle) ? each : best,
                  undefined
              )
            : cut;
        const loops = (nearest ?? cut).voids.map((face: any) => {
            const entities: SectionEntity[] = [];
            const edges = new oc.BRepTools_WireExplorer_2(oc.TopoDS.Wire_1(oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face))));
            while (edges.More()) {
                entities.push(entity(edges.Current(), edges.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED));
                edges.Next();
            }
            return entities;
        });
        const layer = { bottom: round(cut.bottom / MM_PER_INCH), top: round(cut.top / MM_PER_INCH), loops };
        const previous = layers.at(-1);
        if (previous !== undefined && JSON.stringify(previous.loops) === JSON.stringify(loops)) {
            previous.top = layer.top;
        } else if (loops.length) {
            layers.push(layer);
        }
    }

    return {
        teeth,
        apex: round(apex / MM_PER_INCH),
        pressureAngle: pyRound(degrees(pressure), 2),
        thickness: round((2 * pitchHalf * pitchRadius)),
        toothAngle: pyRound(degrees(toothAngle), 3),
        rootAngle: pyRound(degrees(rootAngle), 4),
        tipAngle: pyRound(degrees(tipAngle), 4),
        gapReach: [round(front / coneDistance), round(back / coneDistance)],
        outline: simplify(filled(outline)),
        gapOutline: simplify(filled(gapOutline)),
        layers,
        chamfers: [...chamfers.values()].map((ends) => ends.map(([r, z]) => [round(r / MM_PER_INCH), round(z / MM_PER_INCH)]) as [[number, number], [number, number]]),
        diameter: round(Math.max(hi[0] - lo[0], hi[1] - lo[1]) / MM_PER_INCH),
        height: round((hi[2] - lo[2]) / MM_PER_INCH),
        volume: round(geometry.volumeProperties(shape).volume / MM_PER_INCH ** 3)
    };
}

const command = scriptArguments(import.meta.url);
if (command?.[0] === "measure") {
    if (command.length < 2) {
        console.error("Usage: npx tsx featurescripts/bevelGears/bevelGearTables.ts measure <folder of STEP files> [part number...]");
        process.exit(1);
    }
    const nodeFs = await import("node:fs");
    const wanted = command.slice(2);
    for (const each of CATALOG.filter((gear) => !wanted.length || wanted.includes(gear.partNumber))) {
        const step = nodeFs.readFileSync(join(command[1]!, `${each.partNumber}.step`));
        const measured = await measureBevelGear(step, each.teeth, pitchAngle(each), (moduleInches(each) * each.teeth) / 2);
        // Read just before it's written, beside what others measuring at once have written
        const saved: Record<string, Measured> = nodeFs.existsSync(MEASUREMENTS) ? JSON.parse(nodeFs.readFileSync(MEASUREMENTS, "utf8")) : {};
        saved[each.partNumber] = measured;
        const sorted = Object.fromEntries(Object.entries(saved).sort(([a], [b]) => a.localeCompare(b)));
        nodeFs.writeFileSync(MEASUREMENTS, jsonDumps(sorted, 1) + "\n");
        console.log(each.partNumber);
    }
    process.exit();
}

export const MEASURED = JSON.parse(definitionFiles().readText(MEASUREMENTS)) as Record<string, Measured>;

// The table

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** A bevel gear: what its vendor lists, and what its STEP file measures. */
export class BevelGear {
    constructor(
        readonly listing: Listing,
        readonly measured: Measured
    ) {}

    get key(): Key {
        return [this.listing.vendor, this.listing.bore, teethOption(this.listing)[0]];
    }

    get name(): string {
        return this.listing.title;
    }

    get vendorName(): string {
        return BevelGearVendor.names![this.listing.vendor]!;
    }

    get material(): string {
        return this.listing.material === "ALUMINUM" ? "Aluminum - 7075" : "Steel";
    }

    get pitchDiameter(): number {
        return moduleInches(this.listing) * this.listing.teeth;
    }

    /** How far it reaches along its axis, in inches, from its back. */
    get height(): number {
        return Math.max(...this.measured.outline.map(([, z]) => z));
    }
}

export const BEVEL_GEAR_LIST = CATALOG.map((each) => {
    const measured = MEASURED[each.partNumber];
    if (measured === undefined) throw new Error(`${each.partNumber} isn't measured: run bevelGearTables.ts measure`);
    return new BevelGear(each, measured);
});

export const BEVEL_GEARS = new KeyMap<Key, BevelGear>(keyOf, BEVEL_GEAR_LIST.map((gear): [Key, BevelGear] => [gear.key, gear]));
if (BEVEL_GEARS.size !== BEVEL_GEAR_LIST.length) throw new Error("Two bevel gears have the same options");

/** One configuration of the studio: its inputs' options, and the gear it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly gear: BevelGear
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.gear.name,
            vendor: this.gear.vendorName,
            partNumber: this.gear.listing.partNumber,
            material: this.gear.material,
            ...(publishedMass(this.gear.listing.partNumber) === undefined ? {} : { mass: publishedMass(this.gear.listing.partNumber) })
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "bore", "teeth"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", BevelGearVendor],
    bore: ["Bore", BevelGearBore],
    teeth: ["Teeth", BevelGearTeeth]
};
// A swerve module's: WCP's 15T steel pinion of its 3:1 pair, on 1/2 in. hex (WCP-2440)
export const DEFAULTS = ["WCP", "HEX_1_2", "T15_STEEL_12DP_3_1"];

export const TABLE = new LookupTable(COLUMNS, BEVEL_GEARS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    bevelGear: new ConfiguredStudio({
        name: "bevelGear",
        feature: "libraryBevelGear",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Bevel Gear",
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    bevelGear: new KeyMap(
        keyOf,
        BEVEL_GEARS.items().map(([key, gear]): [Key, Record_] => [key, new Record_(TABLE.shown(key), gear)])
    )
};

// Where the studio was last released: `fs release bevelGears` records it beside this file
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

const angle = (value: number): string => `${number(value)} * degree`;
const numbers = (values: readonly number[]): string => "[" + values.map(number).join(", ") + "]";

/** A gear's sizes and properties, as bevelGears.fs reads them. */
export function bevelGearFields(gear: BevelGear): string {
    const m = gear.measured;
    const body = BODIES[gear.listing.partNumber];
    if (body === undefined) throw new Error(`${gear.listing.partNumber} has no body in lib/bodies.ts`);
    const ends = teethEnds(m, pitchAngle(gear.listing));
    const pair = (values: readonly number[]): string => "[" + values.map(inch).join(", ") + "]";
    const bore = body.bore;
    const optional = (key: string, value: string | undefined): Record<string, string> => (value === undefined ? {} : { [key]: value });
    return fields({
        name: string(gear.name),
        vendor: string(gear.vendorName),
        partNumber: string(gear.listing.partNumber),
        url: string(gear.listing.vendor === "WCP" ? "https://wcproducts.com/products/bevel-gears" : searchUrl(gear.listing.vendor, gear.listing.partNumber)),
        material: BevelGearMaterial.get(gear.listing.material),
        ...optional("mass", PUBLISHED_POUNDS[gear.listing.partNumber] === undefined ? undefined : `${number(PUBLISHED_POUNDS[gear.listing.partNumber]!)} * pound`),
        teeth: number(gear.listing.teeth),
        mateTeeth: number(gear.listing.mateTeeth),
        module: inch(pyRound(moduleInches(gear.listing), 9)),
        pressureAngle: angle(m.pressureAngle),
        thickness: inch(m.thickness),
        toothAngle: angle(m.toothAngle),
        rootAngle: angle(m.rootAngle),
        tipAngle: angle(m.tipAngle),
        gapReach: numbers(m.gapReach),
        apex: inch(m.apex),
        tipApex: inch(ends.tipApex),
        tipConeAngle: angle(ends.tipConeAngle),
        back: inch(ends.back),
        top: inch(ends.top),
        heel: inch(ends.heel),
        ...optional("toe", ends.toe === undefined ? undefined : inch(ends.toe)),
        ...optional("heelChamfer", ends.heelChamfer === undefined ? undefined : pair(ends.heelChamfer)),
        ...optional("toeChamfer", ends.toeChamfer === undefined ? undefined : pair(ends.toeChamfer)),
        hubs: "[" + body.hubs.map((hub) => fields({ radius: inch(hub.radius), bottom: inch(hub.bottom), top: inch(hub.top) })).join(", ") + "]",
        recesses: "[" + (body.recesses ?? []).map((recess) => fields({ radius: inch(recess.radius), bottom: inch(recess.bottom), ...optional("chamfer", recess.chamfer === undefined ? undefined : inch(recess.chamfer)) })).join(", ") + "]",
        bore: fields({
            ...optional("across", bore.across === undefined ? undefined : inch(bore.across)),
            ...optional("diameter", bore.diameter === undefined ? undefined : inch(bore.diameter)),
            ...optional("rounded", bore.rounded ? "true" : undefined),
            angle: angle(bore.angle),
            ...optional("key", bore.key === undefined ? undefined : fields({ width: inch(bore.key.width), reach: inch(bore.key.reach) })),
            ...optional(
                "notch",
                bore.notch === undefined ? undefined : fields({ width: inch(bore.notch.width), reach: inch(bore.notch.reach), bottom: inch(bore.notch.bottom) })
            )
        }),
        counterbores: "[" + (body.counterbores ?? []).map((c) => fields({ diameter: inch(c.diameter), bottom: inch(c.bottom) })).join(", ") + "]",
        ...optional(
            "holes",
            body.holes === undefined
                ? undefined
                : fields({
                      bottom: inch(body.holes.bottom),
                      circles:
                          "[" +
                          body.holes.circles
                              .map((h) => fields({ radius: inch(pyRound(h.radius, 5)), count: number(h.count), angle: angle(pyRound(h.angle, 4)), diameter: inch(h.diameter) }))
                              .join(", ") +
                          "]"
                  })
        ),
        chamfers: "[" + m.chamfers.map((ends) => "[" + ends.map(numbers).join(", ") + "]").join(", ") + "]"
    });
}

export const CONTENTS = [
    BevelGearVendor,
    BevelGearBore,
    BevelGearTeeth,
    BevelGearMaterial,
    new Code(
        "/** What each vendor makes, by vendor, bore and teeth: each gear's sizes and properties, from its STEP file (see" +
            " bevelGearTables.ts). */\nexport const BEVEL_GEARS = " +
            nested(
                BEVEL_GEARS.items().map(([key, gear]): [Key, string] => [key, bevelGearFields(gear)]),
                [BevelGearVendor, BevelGearBore, BevelGearTeeth]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/bevelGears/bevelGearTables.ts",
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
        vendors: BevelGearVendor.values.map((id) => ({ id, name: BevelGearVendor.names![id] })),
        bevelGears: BEVEL_GEAR_LIST.map((gear) => ({
            vendor: gear.listing.vendor,
            bore: gear.listing.bore,
            teeth: teethOption(gear.listing)[0],
            material: gear.listing.material,
            toothCount: gear.listing.teeth,
            mateTeeth: gear.listing.mateTeeth,
            module: pyRound(moduleInches(gear.listing) * INCH, 9),
            pitchDiameter: pyRound(gear.pitchDiameter * INCH, 9),
            height: pyRound(gear.height * INCH, 9),
            partNumber: gear.listing.partNumber
        }))
    };
}

export const EXPORTS = { "bevelGears.gen.json": jsonDumps(manifest(), 2) + "\n" };

