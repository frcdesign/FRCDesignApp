/**
 * Reduces a vendor's model of a round part, like a wheel, to what a FeatureScript can build from a little data (as
 * `wheels.fs` does): its outline revolved about its axis, with layers along the axis of what to cut from it and what to
 * add beyond it.
 *
 * - The model is moved onto the Z axis (`readModel`).
 * - Its outline is the union of its sections through the axis, `ANGLES` of them across one repeat of its pattern.
 * - Its layers lie between the heights of its planar faces across the axis, split where what's cut changes across one.
 * - Each layer's cuts and additions are its section at its middle against the outline's.
 *
 * Numbers are in millimeters. OpenCascade's WebAssembly crashes now and then after many booleans, so reduce each model
 * in a process of its own.
 */

import { joined, patterned, polygon, type SectionEntity } from "../../../featurescripts/core/lib/sections.ts";
import { pyRound } from "../util/pyformat.ts";

/** A region of a sketch: its outside loop, then its holes. */
export type SectionFace = SectionEntity[][];

/**
 * What's cut from the revolved outline between two heights, and what's added beyond it: the model reaches past its
 * outline between the sections it was found from.
 */
export interface CutLayer {
    bottom: number;
    top: number;
    faces: SectionFace[];
    added?: SectionFace[];
}

export interface Reduced {
    /** The outline's faces in the XZ plane, X out from the axis, Z along it, sketched as (x, z). */
    outline: SectionFace[];
    cuts: CutLayer[];
    /** The model's volume, and the reduced one's, in mm³. */
    volume: number;
    reducedVolume: number;
    /** Its rollers, reduced apart from the rest (`reduceWithRollers`). */
    rollers?: Roller[];
}

/** Where a roller's copies are: the first's frame, in the model's millimeters, and `count` of them evenly round Z. */
export interface RollerPlacement {
    origin: number[];
    /** The roller's own axis, its reduction's Z. */
    zAxis: number[];
    xAxis: number[];
    count: number;
}

/** A kind of roller (with what's on its axis: its hub, axle and screws), reduced about its own axis. */
export interface Roller {
    outline: SectionFace[];
    cuts: CutLayer[];
    placements: RollerPlacement[];
    /** One copy's volume, and its reduction's, in mm³. */
    volume: number;
    reducedVolume: number;
}

const ANGLES = 36;
// How far, in mm, the outline may stray from its sections' envelope, so its revolve has fewer faces
const OUTLINE_TOLERANCE = 0.005;
const THIN = 0.002;
// A section's slivers, left where faces were united, are smaller than this, in mm²
const SLIVER_AREA = 0.01;
// Solids sharing more than this, in mm³, overlap
const OVERLAP = 0.01;
// A layer is split where its section's area at its ends differs by this fraction, `SPLITS` times at most, into layers no
// thinner than `MIN_LAYER` mm
const SECTION_CHANGE = 0.01;
const SPLITS = 2;
const MIN_LAYER = 0.2;
// The model's pieces beyond its outline smaller than this, in mm², are left out: they're where the outline's arcs are drawn
// through a few points
const ADDED_AREA = 0.1;
// So are pieces thinner than this, in mm, as twice their area over their perimeter: a ring where the outline's
// simplification clips a chamfer, as on The Thrifty Bot's 3 in solid wheel, has no point inside it to sketch from
const ADDED_THICKNESS = 0.02;

// opencascade.js's typings give its enums and overloads poorly
export type Oc = any;
export type Shape = any;

const round = (value: number): number => {
    const rounded = pyRound(value, 3);
    return rounded === 0 ? 0 : rounded;
};

export async function loadKernel(): Promise<Oc> {
    const { loadGeometryKernel } = await import("../eval/geometry-node.ts");
    const geometry = await import("../eval/geometry.ts");
    await loadGeometryKernel();
    return geometry.occ();
}

function listOf(oc: Oc, shapes: Shape[]): Shape {
    const list = new oc.TopTools_ListOfShape_1();
    for (const shape of shapes) list.Append_1(shape);
    return list;
}

export function explore(oc: Oc, shape: Shape, kind: string): Shape[] {
    const found: Shape[] = [];
    const explorer = new oc.TopExp_Explorer_2(shape, oc.TopAbs_ShapeEnum[kind], oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    for (; explorer.More(); explorer.Next()) found.push(explorer.Current());
    explorer.delete();
    return found;
}

export function boolean(oc: Oc, kind: "Fuse" | "Cut" | "Common", args: Shape[], tools: Shape[]): Shape {
    const algorithm = new oc[`BRepAlgoAPI_${kind}_1`]();
    algorithm.SetArguments(listOf(oc, args));
    algorithm.SetTools(listOf(oc, tools));
    algorithm.SetRunParallel(false);
    algorithm.Build(new oc.Message_ProgressRange_1());
    if (!algorithm.IsDone()) throw new Error(`A ${kind.toLowerCase()} failed`);
    const shape = algorithm.Shape();
    algorithm.delete();
    return shape;
}

export function compoundOf(oc: Oc, shapes: Shape[]): Shape {
    const builder = new oc.BRep_Builder();
    const compound = new oc.TopoDS_Compound();
    builder.MakeCompound(compound);
    for (const shape of shapes) builder.Add(compound, shape);
    return compound;
}

export function unified(oc: Oc, shape: Shape): Shape {
    const unify = new oc.ShapeUpgrade_UnifySameDomain_2(shape, true, true, false);
    unify.Build();
    return unify.Shape();
}

export function transformed(oc: Oc, shape: Shape, set: (trsf: Shape) => void): Shape {
    const trsf = new oc.gp_Trsf_1();
    set(trsf);
    return new oc.BRepBuilderAPI_Transform_2(shape, trsf, true).Shape();
}

export function volume(oc: Oc, shape: Shape): number {
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.VolumeProperties_1(shape, props, false, false, false);
    return props.Mass();
}

export function area(oc: Oc, face: Shape): number {
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.SurfaceProperties_1(face, props, false, false);
    return props.Mass();
}

function perimeter(oc: Oc, face: Shape): number {
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.LinearProperties(face, props, false, false);
    return props.Mass();
}

export function bounds(oc: Oc, shape: Shape): [number[], number[]] {
    const box = new oc.Bnd_Box_1();
    // AddOptimal bounds the shape itself; Add bounds splines by their control points, which reach well past them
    oc.BRepBndLib.AddOptimal(shape, box, false, false);
    const [lo, hi] = [box.CornerMin(), box.CornerMax()];
    return [
        [lo.X(), lo.Y(), lo.Z()],
        [hi.X(), hi.Y(), hi.Z()]
    ];
}

/** A face's loops as sketch entities, mapping each point of its plane to the sketch's (x, y). */
export function loops(oc: Oc, face: Shape, map: (x: number, y: number, z: number) => [number, number]): SectionFace {
    const point = (p: Shape): [number, number] => {
        const [x, y] = map(p.X(), p.Y(), p.Z());
        return [round(x), round(y)];
    };
    const entity = (edge: Shape, reversed: boolean): SectionEntity => {
        const curve = new oc.BRepAdaptor_Curve_2(oc.TopoDS.Edge_1(edge));
        let [first, last] = [curve.FirstParameter(), curve.LastParameter()];
        if (reversed) [first, last] = [last, first];
        const at = (t: number) => point(curve.Value(t));
        const type = curve.GetType();
        if (type === oc.GeomAbs_CurveType.GeomAbs_Line) return { line: [...at(first), ...at(last)] };
        if (type === oc.GeomAbs_CurveType.GeomAbs_Circle) {
            if (Math.abs(Math.abs(last - first) - 2 * Math.PI) < 1e-9) {
                const circle = curve.Circle();
                return { circle: [...point(circle.Location()), round(circle.Radius())] };
            }
            return { arc: [...at(first), ...at((first + last) / 2), ...at(last)] };
        }
        return { spline: Array.from({ length: 9 }, (_, i) => at(first + ((last - first) * i) / 8)) };
    };
    // A boolean's section edges can lack 3D curves, which BRepAdaptor_Curve needs
    oc.BRepLib.BuildCurves3d_2(face);
    const outer = oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face));
    const wires = [outer, ...explore(oc, face, "TopAbs_WIRE").filter((wire) => !wire.IsSame(outer))];
    return wires.map((wire: Shape) => {
        const found: SectionEntity[] = [];
        const explorer = new oc.BRepTools_WireExplorer_2(oc.TopoDS.Wire_1(wire));
        for (; explorer.More(); explorer.Next()) {
            found.push(entity(explorer.Current(), explorer.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED));
        }
        return found;
    });
}

export function planeOf(oc: Oc, face: Shape): { origin: number[]; normal: number[] } | undefined {
    const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
    if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Plane) return undefined;
    const plane = surface.Plane();
    const [o, n] = [plane.Location(), plane.Axis().Direction()];
    return { origin: [o.X(), o.Y(), o.Z()], normal: [n.X(), n.Y(), n.Z()] };
}

/** The heights of a shape's planar faces across the Z axis. */
function faceHeights(oc: Oc, shape: Shape): number[] {
    const heights: number[] = [];
    for (const face of explore(oc, shape, "TopAbs_FACE")) {
        const plane = planeOf(oc, face);
        if (plane === undefined || Math.abs(Math.abs(plane.normal[2]!) - 1) > 1e-9) continue;
        const z = plane.origin[2]!;
        if (!heights.some((each) => Math.abs(each - z) < 1e-3)) heights.push(z);
    }
    return heights.sort((a, b) => a - b);
}

/**
 * The envelope of polygons in the XZ plane, as (x, z): at each height, from the nearest x any reaches to the furthest,
 * in one piece per run of heights some polygon covers. Each polygon's nearest and furthest x are linear between its
 * vertices' heights, so the envelope is found exactly between every height a vertex is at, and where two cross.
 */
export function envelope(polygons: [number, number][][]): [number, number][][] {
    const span = (polygon: [number, number][], z: number): [number, number] | undefined => {
        let [near, far] = [Infinity, -Infinity];
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const [[ax, az], [bx, bz]] = [polygon[j]!, polygon[i]!];
            if (az > z === bz > z) continue;
            const x = ax + ((z - az) / (bz - az)) * (bx - ax);
            [near, far] = [Math.min(near, x), Math.max(far, x)];
        }
        return far >= near ? [Math.max(near, 0), far] : undefined;
    };
    const heights = [...new Set(polygons.flatMap((polygon) => polygon.map(([, z]) => round(z))))].sort((a, b) => a - b);
    const pieces: [number, number][][] = [];
    let far: [number, number][] = [];
    let near: [number, number][] = [];
    const finish = () => {
        if (far.length) pieces.push([...far, ...near.reverse()]);
        far = [];
        near = [];
    };
    for (let i = 0; i + 1 < heights.length; i++) {
        const [z0, z1] = [heights[i]!, heights[i + 1]!];
        const inset = (z1 - z0) * 1e-6;
        // Each covering polygon's nearest and furthest x at the band's ends, just inside it
        const lines = polygons.flatMap((polygon) => {
            const [a, b] = [span(polygon, z0 + inset), span(polygon, z1 - inset)];
            return a && b ? [[a, b]] : [];
        });
        if (!lines.length) {
            finish();
            continue;
        }
        // Where two lines cross inside the band, the envelope bends
        const at = (line: [number, number][], t: number, k: number) => line[0]![k]! + t * (line[1]![k]! - line[0]![k]!);
        const bends = new Set([0, 1]);
        for (const k of [0, 1]) {
            for (let a = 0; a < lines.length; a++) {
                for (let b = a + 1; b < lines.length; b++) {
                    const [da, db] = [at(lines[a]!, 1, k) - at(lines[a]!, 0, k), at(lines[b]!, 1, k) - at(lines[b]!, 0, k)];
                    if (Math.abs(da - db) < 1e-12) continue;
                    const t = (at(lines[b]!, 0, k) - at(lines[a]!, 0, k)) / (da - db);
                    if (t > 0 && t < 1) bends.add(t);
                }
            }
        }
        for (const t of [...bends].sort((a, b) => a - b)) {
            const z = round(z0 + t * (z1 - z0));
            far.push([round(Math.max(...lines.map((line) => at(line, t, 1)))), z]);
            near.push([round(Math.min(...lines.map((line) => at(line, t, 0)))), z]);
        }
    }
    finish();
    return pieces.map((piece) => simplified(piece, OUTLINE_TOLERANCE));
}

/** A closed polygon, leaving out each point within `tolerance` of the line between the points kept either side of it. */
function simplified(points: [number, number][], tolerance: number): [number, number][] {
    const off = ([x, z]: [number, number], [ax, az]: [number, number], [bx, bz]: [number, number]): number => {
        const length = Math.hypot(bx - ax, bz - az);
        return length === 0 ? Math.hypot(x - ax, z - az) : Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / length;
    };
    // Douglas-Peucker, between each pair of points kept
    const keep = new Set([0, Math.floor(points.length / 2)]);
    const visit = (from: number, to: number): void => {
        let [worst, at] = [0, -1];
        for (let i = from + 1; i < to; i++) {
            const distance = off(points[i % points.length]!, points[from % points.length]!, points[to % points.length]!);
            if (distance > worst) [worst, at] = [distance, i];
        }
        if (worst <= tolerance) return;
        keep.add(at % points.length);
        visit(from, at);
        visit(at, to);
    };
    visit(0, Math.floor(points.length / 2));
    visit(Math.floor(points.length / 2), points.length);
    return points.filter((_, i) => keep.has(i));
}

/** A polygon in the XZ plane, as (x, z), as a face there. */
function polygonFace(oc: Oc, points: [number, number][]): Shape {
    const wire = new oc.BRepBuilderAPI_MakeWire_1();
    points.forEach(([x, z], i) => {
        const [nx, nz] = points[(i + 1) % points.length]!;
        wire.Add_1(new oc.BRepBuilderAPI_MakeEdge_3(new oc.gp_Pnt_3(x, 0, z), new oc.gp_Pnt_3(nx, 0, nz)).Edge());
    });
    return new oc.BRepBuilderAPI_MakeFace_16(new oc.gp_Pln_3(new oc.gp_Pnt_3(0, 0, 0), new oc.gp_Dir_4(0, 1, 0)), wire.Wire(), true).Face();
}

/**
 * The model's outline in the XZ plane, as (x, z) polygons: the envelope of its sections through the axis, `ANGLES` of
 * them across one repeat of its pattern. Filling between them, as the envelope does, takes in what spokes swept round
 * the axis cross few sections of, and the cuts take out what isn't there.
 */
function outline(oc: Oc, model: Shape, reach: number, low: number, high: number, repeat: number): [number, number][][] {
    const slab = new oc.BRepPrimAPI_MakeBox_4(new oc.gp_Pnt_3(0, -THIN / 2, low - 1), new oc.gp_Pnt_3(reach + 1, THIN / 2, high + 1)).Shape();
    const axis = new oc.gp_Ax1_2(new oc.gp_Pnt_3(0, 0, 0), new oc.gp_Dir_4(0, 0, 1));
    const polygons: [number, number][][] = [];
    for (let i = 0; i < ANGLES; i++) {
        const angle = (2 * Math.PI * i) / (ANGLES * repeat);
        // The slab turned to the angle, not the model to the slab: copies of the model fill OpenCascade's memory
        const turnedSlab = transformed(oc, slab, (trsf) => trsf.SetRotation_1(axis, angle));
        const faces = explore(oc, model, "TopAbs_SOLID").flatMap((solid) => explore(oc, boolean(oc, "Common", [solid], [turnedSlab]), "TopAbs_FACE"));
        for (const face of faces) {
            const back = transformed(oc, face, (trsf) => trsf.SetRotation_1(axis, -angle));
            const plane = planeOf(oc, back);
            if (plane === undefined || Math.abs(plane.normal[1]!) < 1 - 1e-9 || Math.abs(plane.origin[1]! + THIN / 2) > 1e-7) continue;
            polygons.push(polygon(joined(loops(oc, back, (x, _y, z) => [x, z])[0]!)));
        }
    }
    if (!polygons.length) throw new Error("The model has no section through its axis");
    return envelope(polygons);
}

/**
 * Solids that overlap, fused: a vendor's model can hold them (a spacer inside a hub), and OpenCascade's booleans fail on
 * a compound whose solids overlap.
 */
function apart(oc: Oc, solids: Shape[]): Shape[] {
    const found = [...solids];
    // Each bounded once: a model with rollers has a hundred solids
    const boxes = found.map((solid) => bounds(oc, solid));
    for (let i = 0; i < found.length; i++) {
        for (let j = i + 1; j < found.length; j++) {
            const [a, b] = [boxes[i]!, boxes[j]!];
            if ([0, 1, 2].some((k) => a[1][k]! < b[0][k]! || b[1][k]! < a[0][k]!)) continue;
            let fusedPair: Shape;
            try {
                if (volume(oc, boolean(oc, "Common", [found[i]], [found[j]])) < OVERLAP) continue;
                fusedPair = unified(oc, boolean(oc, "Fuse", [found[i]], [found[j]]));
            } catch {
                // OpenCascade throws on some pairs, as mecanum wheels' screws and plates: they're sectioned apart instead
                continue;
            }
            found[i] = fusedPair;
            boxes[i] = bounds(oc, found[i]);
            found.splice(j, 1);
            boxes.splice(j, 1);
            j = i;
        }
    }
    return found;
}

/**
 * A STEP file's solids as one compound, moved onto the Z axis: its axis is the one whose two crossing extents match, or
 * its thinnest where none do, through its center of mass, and it's centered along it. Its solids can overlap:
 * `reduceWithRollers` fuses them.
 */
export function readModel(oc: Oc, bytes: Uint8Array): Shape {
    oc.FS.writeFile("/model.step", bytes);
    const reader = new oc.STEPControl_Reader_1();
    reader.ReadFile("/model.step");
    reader.TransferRoots(new oc.Message_ProgressRange_1());
    const solids = solidsOf(oc, reader.OneShape());
    reader.delete();
    oc.FS.unlink("/model.step");
    if (!solids.length) throw new Error("The STEP file has no solids");
    const compound = compoundOf(oc, solids);

    const [lo, hi] = bounds(oc, compound);
    const extents = [0, 1, 2].map((i) => hi[i]! - lo[i]!);
    const mismatch = (axis: number) => {
        const [a, b] = [0, 1, 2].filter((i) => i !== axis).map((i) => extents[i]!);
        return Math.abs(a! - b!) / Math.max(a!, b!);
    };
    const matched = [0, 1, 2].sort((a, b) => mismatch(a) - mismatch(b))[0]!;
    // A wheel of two or three teeth, as WCP's 2T flex wheels, matches no pair: its axis is then across its thinnest extent
    const axis = mismatch(matched) < 0.2 ? matched : [0, 1, 2].sort((a, b) => extents[a]! - extents[b]!)[0]!;
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.VolumeProperties_1(compound, props, false, false, false);
    const mass = props.CentreOfMass();
    const center = [mass.X(), mass.Y(), mass.Z()];
    center[axis] = (lo[axis]! + hi[axis]!) / 2;
    const moved = transformed(oc, compound, (trsf) => trsf.SetTranslation_1(new oc.gp_Vec_4(-center[0]!, -center[1]!, -center[2]!)));
    if (axis === 2) return moved;
    // X or Y onto Z, turning about the other
    const about = axis === 0 ? new oc.gp_Dir_4(0, 1, 0) : new oc.gp_Dir_4(1, 0, 0);
    const turn = axis === 0 ? -Math.PI / 2 : Math.PI / 2;
    return transformed(oc, moved, (trsf) => trsf.SetRotation_1(new oc.gp_Ax1_2(new oc.gp_Pnt_3(0, 0, 0), about), turn));
}

/** The colour most of a STEP file's styled items are, as hex. */
export function mainColor(text: string): string | undefined {
    const counts = new Map<string, number>();
    for (const match of text.matchAll(/COLOUR_RGB\s*\(\s*'[^']*'\s*,\s*([\d.eE+-]+)\s*,\s*([\d.eE+-]+)\s*,\s*([\d.eE+-]+)\s*\)/g)) {
        const hex = "#" + match.slice(1, 4).map((value) => Math.round(Number(value) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
        counts.set(hex, (counts.get(hex) ?? 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** The faces of the shapes' section across the axis at `z`, in the plane there, united. */
function sectionAt(oc: Oc, shapes: Shape[], z: number, reach: number): Shape[] {
    const slab = new oc.BRepPrimAPI_MakeBox_4(new oc.gp_Pnt_3(-reach - 1, -reach - 1, z), new oc.gp_Pnt_3(reach + 1, reach + 1, z + THIN)).Shape();
    // Each solid on its own: a compound's section through a thin slab loses faces, as AndyMark's Stealth wheels' does
    const solids = shapes.flatMap((shape) => explore(oc, shape, "TopAbs_SOLID"));
    const faces = solids.flatMap((solid) =>
        explore(oc, boolean(oc, "Common", [solid], [slab]), "TopAbs_FACE").filter((face) => {
            const plane = planeOf(oc, face);
            return plane !== undefined && Math.abs(plane.normal[2]!) > 1 - 1e-9 && Math.abs(plane.origin[2]! - z) < 1e-7;
        })
    );
    return faces.length > 1 ? explore(oc, unified(oc, boolean(oc, "Fuse", faces.slice(0, 1), faces.slice(1))), "TopAbs_FACE") : faces;
}

function disc(oc: Oc, radius: number, z: number): Shape {
    const plane = new oc.gp_Pln_3(new oc.gp_Pnt_3(0, 0, z), new oc.gp_Dir_4(0, 0, 1));
    const circle = new oc.gp_Circ_2(new oc.gp_Ax2_3(new oc.gp_Pnt_3(0, 0, z), new oc.gp_Dir_4(0, 0, 1)), radius);
    const wire = new oc.BRepBuilderAPI_MakeWire_1();
    wire.Add_1(new oc.BRepBuilderAPI_MakeEdge_8(circle).Edge());
    return new oc.BRepBuilderAPI_MakeFace_16(plane, wire.Wire(), true).Face();
}

/**
 * The revolved outline's section across the axis at `z`, an annulus for each run of x its polygons cover there. Found from
 * the polygons: a revolved outline's common with a thin slab can come back empty, as REV's MAXSpline grip wheels' does.
 */
function outlineSection(oc: Oc, polygons: [number, number][][], z: number): Shape[] {
    return polygons.flatMap((polygon) => {
        const xs: number[] = [];
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const [[ax, az], [bx, bz]] = [polygon[j]!, polygon[i]!];
            if (az > z !== bz > z) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
        }
        xs.sort((a, b) => a - b);
        const faces: Shape[] = [];
        for (let k = 0; k + 1 < xs.length; k += 2) {
            const [near, far] = [Math.max(xs[k]!, 0), xs[k + 1]!];
            if (far - near < 1e-6) continue;
            const outer = disc(oc, far, z);
            faces.push(near < 1e-6 ? outer : explore(oc, boolean(oc, "Cut", [outer], [disc(oc, near, z)]), "TopAbs_FACE")[0]);
        }
        return faces;
    });
}

/**
 * How many times a turn the model repeats, as its spokes do: the pattern of what its section at `z` lacks of a disc.
 * Its outline is found within one repeat, so it and its cuts repeat as the model does.
 */
function symmetry(oc: Oc, model: Shape, reach: number, z: number): number {
    const disc = new oc.BRepPrimAPI_MakeCylinder_3(new oc.gp_Ax2_3(new oc.gp_Pnt_3(0, 0, z - 1), new oc.gp_Dir_4(0, 0, 1)), reach + 1, 2).Shape();
    const outside = sectionAt(oc, [disc], z, reach);
    const inside = sectionAt(oc, [model], z, reach);
    if (!inside.length) return 1;
    const gaps = explore(oc, unified(oc, boolean(oc, "Cut", outside, inside)), "TopAbs_FACE").filter((face: Shape) => area(oc, face) > SLIVER_AREA);
    return patterned(gaps.map((face) => loops(oc, face, (x, y) => [x, y]))).count ?? 1;
}

export function reduce(oc: Oc, model: Shape): Reduced {
    const [lo, hi] = bounds(oc, model);
    const reach = Math.max(...lo.slice(0, 2).map(Math.abs), ...hi.slice(0, 2).map(Math.abs));
    const outlinePolygons = outline(oc, model, reach, lo[2]!, hi[2]!, symmetry(oc, model, reach, (lo[2]! + hi[2]!) / 2));
    const outlineFaces = outlinePolygons.map((points) => polygonFace(oc, points));
    const axis = new oc.gp_Ax1_2(new oc.gp_Pnt_3(0, 0, 0), new oc.gp_Dir_4(0, 0, 1));
    const revolved = outlineFaces.map((face: Shape) => new oc.BRepPrimAPI_MakeRevol_1(face, axis, 2 * Math.PI, true).Shape());
    const turned = revolved.length > 1 ? boolean(oc, "Fuse", revolved.slice(0, 1), revolved.slice(1)) : revolved[0];
    const heights = [...new Set([...faceHeights(oc, model), ...faceHeights(oc, turned)].map((z) => round(z)))].sort((a, b) => a - b);
    const sectionArea = (shapes: Shape[], z: number): number => sectionAt(oc, shapes, z, reach).reduce((sum: number, face: Shape) => sum + area(oc, face), 0);
    // What the outline has and the model lacks at a height: what's cut there, less what's added
    const lacking = (z: number): number => outlineSection(oc, outlinePolygons, z).reduce((sum: number, face: Shape) => sum + area(oc, face), 0) - sectionArea([model], z);
    // A layer whose section changes across it, as drafted or twisted spokes' do, is split in half, `SPLITS` times at most
    const layers: [number, number][] = [];
    const split = (bottom: number, top: number, depth: number): void => {
        const span = top - bottom;
        const ends = depth < SPLITS && span > 2 * MIN_LAYER ? [bottom + span / 20, top - span / 20] : [];
        const areas = ends.map(lacking);
        if (areas.length && Math.abs(areas[0]! - areas[1]!) > SECTION_CHANGE * Math.max(...ends.map((z) => sectionArea([model], z)))) {
            const middle = round((bottom + top) / 2);
            split(bottom, middle, depth + 1);
            split(middle, top, depth + 1);
        } else {
            layers.push([bottom, top]);
        }
    };
    for (let i = 0; i + 1 < heights.length; i++) {
        if (heights[i + 1]! - heights[i]! >= 0.01) split(heights[i]!, heights[i + 1]!, 0);
    }
    const cuts: CutLayer[] = [];
    // The outline's volume less each cut's prism
    let reducedVolume = volume(oc, turned);
    const total = (faces: Shape[]) => faces.reduce((sum: number, face: Shape) => sum + area(oc, face), 0);
    const compared = (z: number): [Shape[], Shape[], number] => {
        const outside = outlineSection(oc, outlinePolygons, z);
        const inside = sectionAt(oc, [model], z, reach);
        const removed = (!outside.length || !inside.length ? outside : explore(oc, unified(oc, boolean(oc, "Cut", outside, inside)), "TopAbs_FACE")).filter(
            (face: Shape) => area(oc, face) > SLIVER_AREA
        );
        const beyond = (!outside.length ? inside : explore(oc, unified(oc, boolean(oc, "Cut", inside, outside)), "TopAbs_FACE")).filter(
            (face: Shape) => area(oc, face) > ADDED_AREA && (2 * area(oc, face)) / perimeter(oc, face) > ADDED_THICKNESS
        );
        return [removed, beyond, total(inside)];
    };
    for (const [bottom, top] of layers) {
        // Where the sections' edges meet exactly, as AndyMark's Stealth wheels' do, a cut fails, or a face is lost, as WCP's
        // stainless flywheel's rim is: a section smaller than those on both sides of it. Then one off the middle that another
        // agrees with is taken, as SDS's brass flywheel needs, or with none alike, the largest.
        let failure: unknown;
        const at = (fraction: number): [Shape[], Shape[], number] | undefined => {
            try {
                return compared(bottom + (top - bottom) * fraction);
            } catch (error) {
                failure = error;
                return undefined;
            }
        };
        const smaller = (a: [Shape[], Shape[], number] | undefined, b: [Shape[], Shape[], number] | undefined) => a === undefined || (b !== undefined && a[2] < b[2] * (1 - SECTION_CHANGE));
        const alike = (a: [Shape[], Shape[], number], b: [Shape[], Shape[], number]) => Math.abs(a[2] - b[2]) <= SECTION_CHANGE * Math.max(a[2], b[2]);
        const middle = at(0.5);
        const below = at(0.4);
        let result = middle;
        if (smaller(middle, below)) {
            const above = at(0.6);
            if (middle === undefined || above === undefined || smaller(middle, above)) {
                const off = [below, above, at(0.3), at(0.7)].filter((found) => found !== undefined);
                result = off.find((found) => off.some((other) => other !== found && alike(found, other))) ?? off.sort((a, b) => b[2] - a[2])[0];
            }
        }
        if (!result) throw failure;
        const [removed, beyond] = result;
        reducedVolume += (total(beyond) - total(removed)) * (top - bottom);
        const layer: CutLayer = {
            bottom,
            top,
            faces: removed.map((face) => loops(oc, face, (x, y) => [x, y])),
            ...(beyond.length ? { added: beyond.map((face) => loops(oc, face, (x, y) => [x, y])) } : {})
        };
        const previous = cuts.at(-1);
        const same = (a: CutLayer, b: CutLayer) => JSON.stringify([a.faces, a.added]) === JSON.stringify([b.faces, b.added]);
        if (previous !== undefined && previous.top === bottom && same(previous, layer)) previous.top = top;
        else if (layer.faces.length || layer.added) cuts.push(layer);
    }
    return {
        outline: outlinePolygons.map((points) => [points.map(([x, z], i): SectionEntity => ({ line: [x, z, ...points[(i + 1) % points.length]!] }))]),
        cuts,
        volume: round(volume(oc, model)),
        reducedVolume: round(reducedVolume)
    };
}

/** A shape's solids: a surface model's are its faces sewn into closed shells. */
function solidsOf(oc: Oc, shape: Shape): Shape[] {
    const solids = explore(oc, shape, "TopAbs_SOLID");
    if (solids.length) return solids;
    const sewing = new oc.BRepBuilderAPI_Sewing(SEWING, true, true, true, false);
    sewing.Add(shape);
    sewing.Perform(new oc.Message_ProgressRange_1());
    const fix = new oc.ShapeFix_Solid_1();
    return explore(oc, sewing.SewedShape(), "TopAbs_SHELL")
        .map((shell) => fix.SolidFromShell(oc.TopoDS.Shell_1(shell)))
        .filter((solid) => volume(oc, solid) > OVERLAP);
}

// Rollers

// Faces of a surface model this near, in mm, are sewn together
const SEWING = 0.01;
// A solid is round about an axis where its moments of inertia about the other two differ by less than this fraction,
// and its moment about that axis differs from them by more than `DISTINCT`
const ROUND = 0.01;
const DISTINCT = 0.03;
// A solid is on a roller's axis where its center of mass is this near it, in mm, and two rollers' parts match where
// theirs are this near
const ON_AXIS = 0.5;
// Rollers of a kind, every copy, are at least this fraction of the model's volume; less is left with the hub
const ROLLER_SHARE = 0.01;

type Vec = [number, number, number];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: Vec): Vec => times(a, 1 / Math.hypot(...a));
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const turned = (a: Vec, angle: number): Vec => [a[0] * Math.cos(angle) - a[1] * Math.sin(angle), a[0] * Math.sin(angle) + a[1] * Math.cos(angle), a[2]];

/** A symmetric 3×3 matrix's eigenvalues and unit eigenvectors, by Jacobi rotations. */
export function eigen(matrix: number[][]): [number[], Vec[]] {
    const a = matrix.map((row) => [...row]);
    const v = [0, 1, 2].map((i) => [0, 1, 2].map((j): number => (i === j ? 1 : 0)));
    const at = (m: number[][], i: number, j: number): number => m[i]![j]!;
    for (let sweep = 0; sweep < 50; sweep++) {
        const off = Math.abs(at(a, 0, 1)) + Math.abs(at(a, 0, 2)) + Math.abs(at(a, 1, 2));
        if (off <= 1e-14 * (Math.abs(at(a, 0, 0)) + Math.abs(at(a, 1, 1)) + Math.abs(at(a, 2, 2)))) break;
        for (const [p, q] of [
            [0, 1],
            [0, 2],
            [1, 2]
        ] as const) {
            if (at(a, p, q) === 0) continue;
            const theta = (at(a, q, q) - at(a, p, p)) / (2 * at(a, p, q));
            const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
            const c = 1 / Math.sqrt(t * t + 1);
            const s = t * c;
            for (let k = 0; k < 3; k++) {
                const [akp, akq] = [at(a, k, p), at(a, k, q)];
                a[k]![p] = c * akp - s * akq;
                a[k]![q] = s * akp + c * akq;
            }
            for (let k = 0; k < 3; k++) {
                const [apk, aqk] = [at(a, p, k), at(a, q, k)];
                a[p]![k] = c * apk - s * aqk;
                a[q]![k] = s * apk + c * aqk;
            }
            for (let k = 0; k < 3; k++) {
                const [vkp, vkq] = [at(v, k, p), at(v, k, q)];
                v[k]![p] = c * vkp - s * vkq;
                v[k]![q] = s * vkp + c * vkq;
            }
        }
    }
    return [[0, 1, 2].map((i) => at(a, i, i)), [0, 1, 2].map((i): Vec => [at(v, 0, i), at(v, 1, i), at(v, 2, i)])];
}

interface Part {
    shape: Shape;
    volume: number;
    center: Vec;
    /** The axis it's round about, if it is. */
    axis?: Vec;
}

function partOf(oc: Oc, shape: Shape): Part {
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.VolumeProperties_1(shape, props, false, false, false);
    const [c, m] = [props.CentreOfMass(), props.MatrixOfInertia()];
    const [moments, axes] = eigen([1, 2, 3].map((r) => [1, 2, 3].map((k) => m.Value(r, k))));
    const largest = Math.max(...moments.map(Math.abs));
    const round = [0, 1, 2].find((i) => {
        const [j, k] = [0, 1, 2].filter((other) => other !== i).map((other) => moments[other]!);
        return Math.abs(j! - k!) < ROUND * largest && Math.abs(moments[i]! - j!) > DISTINCT * largest;
    });
    return { shape, volume: props.Mass(), center: [c.X(), c.Y(), c.Z()], ...(round !== undefined ? { axis: axes[round]! } : {}) };
}

/** A roller with what's on its axis, and its frame: its largest part's center and axis. */
interface Unit {
    parts: Part[];
    origin: Vec;
    zAxis: Vec;
    xAxis: Vec;
}

const unitVolume = (each: Unit): number => each.parts.reduce((sum, part) => sum + part.volume, 0);

function distanceToAxis(point: Vec, origin: Vec, axis: Vec): number {
    const offset = minus(point, origin);
    return Math.hypot(...minus(offset, times(axis, dot(offset, axis))));
}

/** Its parts' volumes and centers in its frame, to compare units by. */
function localCenters(each: Unit): [number, Vec][] {
    const yAxis = cross(each.zAxis, each.xAxis);
    return each.parts.map((part) => {
        const offset = minus(part.center, each.origin);
        return [part.volume, [dot(offset, each.xAxis), dot(offset, yAxis), dot(offset, each.zAxis)]];
    });
}

/** Whether two units are one shape, placed by their frames. */
function alike(a: Unit, b: Unit): boolean {
    const [ca, cb] = [localCenters(a), localCenters(b)];
    return ca.length === cb.length && ca.every(([v, c]) => cb.some(([w, d]) => Math.abs(v - w) < ROUND * v && Math.hypot(...minus(c, d)) < ON_AXIS));
}

/**
 * The model's parts off its axis, grouped into units about round parts' axes, largest first. A unit's Z points toward
 * its center of mass, or else round the model's axis, and its X out from the model's axis.
 */
function units(parts: Part[]): Unit[] {
    const found: Unit[] = [];
    const offAxis = parts.filter((part) => Math.hypot(part.center[0], part.center[1]) > ON_AXIS).sort((a, b) => b.volume - a.volume);
    for (const part of offAxis) {
        const owner = found.find((each) => distanceToAxis(part.center, each.origin, each.zAxis) < ON_AXIS);
        if (owner) owner.parts.push(part);
        else if (part.axis) found.push({ parts: [part], origin: part.center, zAxis: part.axis, xAxis: [1, 0, 0] });
    }
    for (const each of found) {
        const weighted = each.parts.reduce((sum: Vec, part): Vec => [sum[0] + part.center[0] * part.volume, sum[1] + part.center[1] * part.volume, sum[2] + part.center[2] * part.volume], [0, 0, 0]);
        const center = times(weighted, 1 / unitVolume(each));
        const out = unit([each.origin[0], each.origin[1], 0]);
        const along = dot(minus(center, each.origin), each.zAxis);
        const sign = [along, dot(each.zAxis, cross([0, 0, 1], out)), dot(each.zAxis, out), each.zAxis[2]].find((value) => Math.abs(value) > 1e-3) ?? 1;
        if (sign < 0) each.zAxis = times(each.zAxis, -1);
        const across = (direction: Vec): Vec => minus(direction, times(each.zAxis, dot(direction, each.zAxis)));
        each.xAxis = unit(Math.hypot(...across(out)) > 1e-3 ? across(out) : across([0, 0, 1]));
    }
    return found;
}

/** A ring of units as placements: one, where they're turned evenly round the model's axis, or else one each. */
function placementsOf(ring: Unit[]): [Unit, number][] {
    const angle = (each: Unit) => Math.atan2(each.origin[1], each.origin[0]);
    const sorted = [...ring].sort((a, b) => angle(a) - angle(b));
    const first = sorted[0]!;
    const step = (2 * Math.PI) / sorted.length;
    const even = sorted.every(
        (each, i) =>
            Math.hypot(...minus(each.origin, turned(first.origin, step * i))) < ON_AXIS &&
            Math.hypot(...minus(each.zAxis, turned(first.zAxis, step * i))) < 1e-3
    );
    return even ? [[first, sorted.length]] : sorted.map((each): [Unit, number] => [each, 1]);
}

const rounded = (values: Vec, places: number): number[] =>
    values.map((value) => {
        const result = pyRound(value, places);
        return result === 0 ? 0 : result;
    });

/**
 * Reduces a model whose rollers are solids of their own, as an omni or mecanum wheel's are: each kind of roller, with
 * the parts on its axis, about that axis, placed by its frame and patterned round the model's axis; the rest as `reduce`
 * does. A model with no rollers is reduced by `reduce` alone. Overlapping solids are fused within each roller and the
 * rest, not across them.
 */
export function reduceWithRollers(oc: Oc, model: Shape): Reduced {
    const parts = explore(oc, model, "TopAbs_SOLID").map((solid) => partOf(oc, solid));
    const total = parts.reduce((sum, part) => sum + part.volume, 0);
    // Units alike, as far out and along the axis, are a ring
    const rings: Unit[][] = [];
    for (const each of units(parts)) {
        const ring = rings.find(
            ([other]) =>
                alike(other!, each) &&
                Math.abs(Math.hypot(other!.origin[0], other!.origin[1]) - Math.hypot(each.origin[0], each.origin[1])) < ON_AXIS &&
                Math.abs(other!.origin[2] - each.origin[2]) < ON_AXIS
        );
        if (ring) ring.push(each);
        else rings.push([each]);
    }
    const kept = rings.filter((ring) => ring.length * unitVolume(ring[0]!) >= ROLLER_SHARE * total);
    const fused = (shapes: Shape[]) => compoundOf(oc, apart(oc, shapes));
    if (!kept.length) return reduce(oc, fused(parts.map((part) => part.shape)));
    const kinds: { first: Unit; placements: [Unit, number][] }[] = [];
    for (const ring of kept) {
        const kind = kinds.find((other) => alike(other.first, ring[0]!));
        if (kind) kind.placements.push(...placementsOf(ring));
        else kinds.push({ first: ring[0]!, placements: placementsOf(ring) });
    }
    const used = new Set(kept.flat().flatMap((each) => each.parts));
    // Not fused: `sectionAt` fuses each section's faces, and fusing a hub's plates and screws pairwise takes hours
    const hub = reduce(oc, compoundOf(oc, parts.filter((part) => !used.has(part)).map((part) => part.shape)));
    const rollers = kinds.map(({ first, placements }): Roller => {
        const frame = new oc.gp_Ax3_3(new oc.gp_Pnt_3(...first.origin), new oc.gp_Dir_4(...first.zAxis), new oc.gp_Dir_4(...first.xAxis));
        const reduced = reduce(oc, transformed(oc, fused(first.parts.map((part) => part.shape)), (trsf) => trsf.SetTransformation_2(frame)));
        return {
            outline: reduced.outline,
            cuts: reduced.cuts,
            placements: placements.map(([each, count]) => ({ origin: rounded(each.origin, 4), zAxis: rounded(each.zAxis, 6), xAxis: rounded(each.xAxis, 6), count })),
            volume: reduced.volume,
            reducedVolume: reduced.reducedVolume
        };
    });
    const copies = (roller: Roller) => roller.placements.reduce((sum, placement) => sum + placement.count, 0);
    return {
        ...hub,
        volume: round(total),
        reducedVolume: round(hub.reducedVolume + rollers.reduce((sum, roller) => sum + copies(roller) * roller.reducedVolume, 0)),
        rollers
    };
}
