/**
 * Measures a STEP file's solids for parametric builders (swerve modules' plates and blocks): each solid's axis, and the
 * exact sections of it between the heights of its flat faces across that axis, as lines, arcs and circles. A solid
 * whose every face is flat across the axis or runs along it is a prism, and these layers are it exactly; any other is
 * reported with how much of its area isn't, and the cylinder about its axis that holds it.
 *
 *     npx tsx fs/src/cli/measure-solids.ts <file.step>             lists its solids
 *     npx tsx fs/src/cli/measure-solids.ts <file.step> <index>...  prints those solids' measurements as JSON
 *
 * An index may name the axis to measure along, `<index>@x,y,z`, such as a plate standing on edge whose faces are less
 * area than its edges.
 *
 * Lengths are millimeters. A solid's `frame` is the rows of `[R | 0]`, from its measured frame (its axis on Z) into the
 * file's: the frame shares the file's origin, so a placement of the file places the solid with it.
 */

import { readFileSync } from "node:fs";
import { faceArea, sameFaces, type SectionEntity } from "../../../featurescripts/core/lib/sections.ts";
import { scriptArguments } from "./definitions.ts";
import { area, boolean, bounds, explore, loadKernel, loops, type Oc, planeOf, type Shape, unified, volume } from "./reduce-model.ts";

/** A solid's layer between two heights along its axis: its section's faces, each its loops (outside first). */
export interface MeasuredLayer {
    bottom: number;
    top: number;
    faces: SectionEntity[][][];
}

export interface MeasuredSolid {
    index: number;
    color?: string;
    volume: number;
    /** From the measured frame into the file's, rows of `[R | 0]`. */
    frame: [number[], number[], number[]];
    /** The share of its area neither flat across its axis nor running along it: 0 for a prism. */
    unprismatic: number;
    layers: MeasuredLayer[];
    /** The layers' volume, which is the solid's for a prism. */
    layersVolume: number;
    /** The cylinder about its axis, through its frame's origin's projection, that holds it. */
    envelope: { radius: number; bottom: number; top: number };
}

type Vec = [number, number, number];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => {
    const length = Math.hypot(...a);
    return [a[0] / length, a[1] / length, a[2] / length];
};
const round = (value: number): number => Math.round(value * 1000) / 1000 || 0;
const ANGLE = 1e-6;

/** A STEP file's solids, each with its color as hex where the file gives it one (its own, or its root's). */
export function readSolids(oc: Oc, bytes: Uint8Array): { shape: Shape; color?: string }[] {
    oc.FS.writeFile("/solids.step", bytes);
    const document = new oc.Handle_TDocStd_Document_2(new oc.TDocStd_Document(new oc.TCollection_ExtendedString_1()));
    const reader = new oc.STEPCAFControl_Reader_1();
    try {
        reader.SetColorMode(true);
        reader.ReadFile("/solids.step");
        if (!reader.Transfer_1(document, new oc.Message_ProgressRange_1())) throw new Error("Failed to read the STEP file");
        const main = document.get().Main();
        const roots = new oc.TDF_LabelSequence_1();
        oc.XCAFDoc_DocumentTool.ShapeTool(main).get().GetFreeShapes(roots);
        const colors = oc.XCAFDoc_DocumentTool.ColorTool(main).get();
        const types = [oc.XCAFDoc_ColorType.XCAFDoc_ColorSurf, oc.XCAFDoc_ColorType.XCAFDoc_ColorGen];
        const color = new oc.Quantity_Color_1();
        // OpenCascade holds colors in linear RGB; STEP files are sRGB
        const hexOf = (shape: Shape): string | undefined =>
            types.some((type) => colors.GetColor_7(shape, type, color))
                ? "#" +
                  [color.Red(), color.Green(), color.Blue()]
                      .map((value) => Math.round(oc.Quantity_Color.Convert_LinearRGB_To_sRGB_1(value) * 255).toString(16).padStart(2, "0"))
                      .join("")
                      .toUpperCase()
                : undefined;
        const found: { shape: Shape; color?: string }[] = [];
        for (let i = 1; i <= roots.Length(); i++) {
            const root = oc.XCAFDoc_ShapeTool.GetShape_2(roots.Value(i));
            const rootColor = hexOf(root);
            for (const solid of explore(oc, root, "TopAbs_SOLID")) {
                const own = hexOf(solid) ?? rootColor;
                found.push({ shape: solid, ...(own === undefined ? {} : { color: own }) });
            }
        }
        if (!found.length) throw new Error("The STEP file has no solids");
        return found;
    } finally {
        reader.delete();
        oc.FS.unlink("/solids.step");
    }
}

/** Whether a face runs along `axis`: its normal across it at a grid of points on it. */
function alongAxis(oc: Oc, face: Shape, axis: Vec): boolean {
    const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
    const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
    const point = new oc.gp_Pnt_1();
    const [du, dv] = [new oc.gp_Vec_1(), new oc.gp_Vec_1()];
    for (let i = 0; i <= 4; i++) {
        for (let j = 0; j <= 4; j++) {
            surface.D1(u0 + ((u1 - u0) * i) / 4, v0 + ((v1 - v0) * j) / 4, point, du, dv);
            const normal: Vec = [du.Y() * dv.Z() - du.Z() * dv.Y(), du.Z() * dv.X() - du.X() * dv.Z(), du.X() * dv.Y() - du.Y() * dv.X()];
            const length = Math.hypot(...normal);
            if (length > 1e-12 && Math.abs(dot(normal, axis)) / length > 1e-4) return false;
        }
    }
    return true;
}

/** The share of a solid's area neither flat across `axis` nor running along it. */
function unprismatic(oc: Oc, solid: Shape, axis: Vec): number {
    let [total, off] = [0, 0];
    for (const face of explore(oc, solid, "TopAbs_FACE")) {
        const each = area(oc, face);
        total += each;
        const plane = planeOf(oc, face);
        const across = plane !== undefined && Math.abs(Math.abs(dot(plane.normal as Vec, axis)) - 1) < ANGLE;
        if (!across && !alongAxis(oc, face, axis)) off += each;
    }
    return total ? off / total : 0;
}

/** The axes a solid's flat faces are across, most area first, and its turned faces' axes after them. */
function candidateAxes(oc: Oc, solid: Shape): Vec[] {
    const weights: [Vec, number][] = [];
    const add = (axis: Vec, weight: number) => {
        const found = weights.find(([each]) => Math.abs(Math.abs(dot(each, axis)) - 1) < ANGLE);
        if (found) found[1] += weight;
        else weights.push([axis, weight]);
    };
    for (const face of explore(oc, solid, "TopAbs_FACE")) {
        const plane = planeOf(oc, face);
        if (plane !== undefined) add(unit(plane.normal as Vec), area(oc, face));
    }
    for (const face of explore(oc, solid, "TopAbs_FACE")) {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Cylinder) continue;
        const direction = surface.Cylinder().Axis().Direction();
        add(unit([direction.X(), direction.Y(), direction.Z()]), 0);
    }
    return weights.sort((a, b) => b[1] - a[1]).map(([axis]) => (axis[2] < -ANGLE || (Math.abs(axis[2]) < ANGLE && axis[0] + axis[1] < 0) ? (axis.map((c) => -c) as Vec) : axis));
}

/** Rows of `[R | 0]` putting Z on `axis`, and X on the file's X, Y or Z, whichever lies furthest across it. */
function frameFor(axis: Vec): [number[], number[], number[]] {
    const world: Vec[] = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1]
    ];
    const near = world.sort((a, b) => Math.abs(dot(a, axis)) - Math.abs(dot(b, axis)))[0]!;
    const x = unit(near.map((c, i) => c - dot(near, axis) * axis[i]!) as Vec);
    const y = cross(axis, x);
    return [0, 1, 2].map((row) => [x[row]!, y[row]!, axis[row]!, 0]) as [number[], number[], number[]];
}

/** `solid` in its frame: the file's coordinates turned so the frame's are the file's. */
function inFrame(oc: Oc, solid: Shape, frame: [number[], number[], number[]]): Shape {
    const trsf = new oc.gp_Trsf_1();
    // The frame's columns are its axes in the file; the inverse of a rotation is its transpose
    trsf.SetValues(frame[0]![0], frame[1]![0], frame[2]![0], 0, frame[0]![1], frame[1]![1], frame[2]![1], 0, frame[0]![2], frame[1]![2], frame[2]![2], 0);
    return new oc.BRepBuilderAPI_Transform_2(solid, trsf, true).Shape();
}

/** The faces of a solid's section across Z at `z`. */
function sectionAt(oc: Oc, solid: Shape, z: number, reach: number): SectionEntity[][][] {
    const thin = 1e-4;
    const slab = new oc.BRepPrimAPI_MakeBox_4(new oc.gp_Pnt_3(-reach, -reach, z), new oc.gp_Pnt_3(reach, reach, z + thin)).Shape();
    const faces = explore(oc, boolean(oc, "Common", [solid], [slab]), "TopAbs_FACE").filter((face) => {
        const plane = planeOf(oc, face);
        return plane !== undefined && Math.abs(plane.normal[2]!) > 1 - ANGLE && Math.abs(plane.origin[2]! - z) < 1e-7;
    });
    const merged = faces.length > 1 ? explore(oc, unified(oc, boolean(oc, "Fuse", faces.slice(0, 1), faces.slice(1))), "TopAbs_FACE") : faces;
    return merged.map((face) => loops(oc, face, (x, y) => [x, y]));
}

/** Measures one solid about the axis that leaves the least of it unprismatic. */
export function measureSolid(oc: Oc, solid: Shape, index: number, color?: string, along?: Vec): MeasuredSolid {
    let best: { axis: Vec; share: number } | undefined;
    for (const axis of along ? [unit(along)] : candidateAxes(oc, solid).slice(0, 6)) {
        const share = unprismatic(oc, solid, axis);
        if (best === undefined || share < best.share - 1e-6) best = { axis, share };
        if (share === 0) break;
    }
    if (best === undefined) throw new Error(`Solid ${index} has no flat or turned face to measure along`);
    const frame = frameFor(best.axis);
    const local = inFrame(oc, solid, frame);
    const [lo, hi] = bounds(oc, local);
    const reach = 2 * Math.max(...[0, 1].map((i) => Math.max(Math.abs(lo[i]!), Math.abs(hi[i]!)))) + 1;

    const heights: number[] = [lo[2]!, hi[2]!];
    for (const face of explore(oc, local, "TopAbs_FACE")) {
        const plane = planeOf(oc, face);
        if (plane === undefined || Math.abs(Math.abs(plane.normal[2]!) - 1) > ANGLE) continue;
        if (!heights.some((each) => Math.abs(each - plane.origin[2]!) < 1e-3)) heights.push(plane.origin[2]!);
    }
    heights.sort((a, b) => a - b);

    const layers: MeasuredLayer[] = [];
    for (let i = 0; i + 1 < heights.length; i++) {
        const [bottom, top] = [heights[i]!, heights[i + 1]!];
        const faces = sectionAt(oc, local, (bottom + top) / 2, reach);
        if (!faces.length) continue;
        const last = layers[layers.length - 1];
        if (last !== undefined && Math.abs(last.top - round(bottom)) < 1e-9 && sameFaces(last.faces, faces)) last.top = round(top);
        else layers.push({ bottom: round(bottom), top: round(top), faces });
    }

    let radius = 0;
    for (const vertex of explore(oc, local, "TopAbs_VERTEX")) {
        const point = oc.BRep_Tool.Pnt(oc.TopoDS.Vertex_1(vertex));
        radius = Math.max(radius, Math.hypot(point.X(), point.Y()));
    }
    for (const face of explore(oc, local, "TopAbs_FACE")) {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Cylinder) continue;
        const cylinder = surface.Cylinder();
        const center = cylinder.Location();
        radius = Math.max(radius, Math.hypot(center.X(), center.Y()) + cylinder.Radius());
    }

    return {
        index,
        ...(color === undefined ? {} : { color }),
        volume: round(volume(oc, solid)),
        frame: frame.map((row) => row.map(round)) as [number[], number[], number[]],
        unprismatic: round(best.share),
        layers,
        layersVolume: round(layers.reduce((sum, layer) => sum + (layer.top - layer.bottom) * layer.faces.reduce((each, face) => each + faceArea(face), 0), 0)),
        envelope: { radius: round(radius), bottom: round(lo[2]!), top: round(hi[2]!) }
    };
}

const script = scriptArguments(import.meta.url);
if (script !== null) {
    if (!script.length) {
        console.error("Usage: npx tsx fs/src/cli/measure-solids.ts <file.step> [solid index...]");
        process.exit(1);
    }
    const oc = await loadKernel();
    const solids = readSolids(oc, readFileSync(script[0]!));
    const chosen = script.slice(1).map((each) => {
        const [index, axis] = each.split("@");
        return { index: Number(index), axis: axis?.split(",").map(Number) as Vec | undefined };
    });
    if (!chosen.length) {
        for (const [index, { shape, color }] of solids.entries()) {
            const [lo, hi] = bounds(oc, shape);
            const size = [0, 1, 2].map((i) => round(hi[i]! - lo[i]!));
            console.log(`${index}\t${color ?? "-"}\tvolume ${round(volume(oc, shape))}\tsize ${size.join(" x ")}\tat ${lo.map(round).join(", ")}`);
        }
    } else {
        const measured = chosen.map(({ index, axis }) => {
            const solid = solids[index];
            if (solid === undefined) throw new Error(`The file has no solid ${index}`);
            return measureSolid(oc, solid.shape, index, solid.color, axis);
        });
        console.log(JSON.stringify(measured, undefined, 2));
    }
    process.exit(0);
}
