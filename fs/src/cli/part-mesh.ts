/**
 * A built part (a `GeometryModel` from `buildFeature`) as what draws it and describes it: its faces meshed into
 * triangles, grouped by color (a body's appearance, or a face's own, like a nylock's insert), its edges as polylines
 * (but seams and the edges between tangent faces, which a drawing doesn't show), its mate connectors, and its
 * metadata. Drawn by `raster.ts`.
 */

import type { Value } from "../eval/values.ts";
import {
    edgePolyline,
    faceMesh,
    meshShape,
    norm,
    occ,
    shapeBounds,
    sub,
    subshapes,
    toPlain,
    volumeProperties,
    type Body,
    type GeometryModel,
    type Vec3
} from "../eval/geometry.ts";

export type Color = [number, number, number, number];

export const DEFAULT_COLOR: Color = [0.62, 0.64, 0.68, 1];
export const EDGE_COLOR: Color = [0.08, 0.09, 0.11, 1];

export interface Primitive {
    color: Color;
    positions: number[];
    normals: number[];
    indices: number[];
}

export interface MateConnector {
    id: string;
    origin: Vec3;
    xAxis: Vec3;
    zAxis: Vec3;
}

export interface PartMesh {
    primitives: Primitive[];
    edges: Vec3[][];
    mateConnectors: MateConnector[];
    bounds: [Vec3, Vec3];
    metallic: number;
}

/** An appearance property's color, in sRGB. */
export function colorOf(value: Value | undefined): Color | undefined {
    const plain = value === undefined ? undefined : (toPlain(value) as Record<string, unknown> | undefined);
    if (typeof plain !== "object" || plain === null || !("red" in plain)) return undefined;
    return [Number(plain.red), Number(plain.green), Number(plain.blue), Number(plain.alpha ?? 1)];
}

function partsOf(model: GeometryModel): Body[] {
    const parts = model.parts();
    if (!parts.length) throw new Error("It made no parts");
    return parts;
}

function mateConnectors(model: GeometryModel): MateConnector[] {
    return model.mateConnectors().map((body) => ({
        id: body.createdBy.slice(1).join(" + ") || body.createdBy[0]!,
        origin: body.coordSystem![0],
        xAxis: body.coordSystem![1],
        zAxis: body.coordSystem![2]
    }));
}

const METALS = ["steel", "aluminum", "aluminium", "brass", "bronze", "iron", "titanium", "zinc", "copper", "metal"];

/** Meshes a built part's parts, within a deflection relative to its size (`quality` > 1 finer). Fine enough to zoom into a preview's model. */
export function meshPart(model: GeometryModel, quality = 1): PartMesh {
    const oc = occ();
    const parts = partsOf(model);
    const bounds = shapeBounds(parts.map((body) => body.shape!));
    const deflection = (norm(sub(bounds[1], bounds[0])) || 1e-3) * 0.00075 / quality;
    const groups = new Map<string, Primitive>();
    const edges: Vec3[][] = [];
    for (const body of parts) {
        const shape = body.shape!;
        meshShape(shape, deflection, 0.15 / quality);
        oc.BRepLib.EncodeRegularity_1(shape, 1e-3);
        const bodyColor = colorOf(body.properties.get("APPEARANCE")) ?? DEFAULT_COLOR;
        for (const tid of body.faces) {
            const color = colorOf(model.faceProperties.get(tid)?.get("APPEARANCE")) ?? bodyColor;
            const { points, triangles, normals } = faceMesh(model.entities.get(tid)!.shape);
            if (!triangles.length) continue;
            const key = color.join(",");
            const group = groups.get(key) ?? { color, positions: [], normals: [], indices: [] };
            groups.set(key, group);
            const base = group.positions.length / 3;
            for (const p of points) group.positions.push(...p);
            for (const n of normals) group.normals.push(...n);
            for (const [a, b, c] of triangles) group.indices.push(a + base, b + base, c + base);
        }
        // Edges, but seams and smooth edges between faces, which a drawing of the part doesn't show
        const seams: ReturnType<typeof oc.TopoDS.Edge_1>[] = [];
        const facesOfEdges: [ReturnType<typeof oc.TopoDS.Edge_1>, ReturnType<typeof oc.TopoDS.Face_1>][] = [];
        for (const tid of body.faces) {
            const face = oc.TopoDS.Face_1(model.entities.get(tid)!.shape);
            for (const piece of subshapes(face, "EDGE")) {
                const edge = oc.TopoDS.Edge_1(piece);
                if (oc.BRep_Tool.IsClosed_2(edge, face)) seams.push(edge);
                facesOfEdges.push([edge, face]);
            }
        }
        for (const tid of body.edges) {
            const edge = oc.TopoDS.Edge_1(model.entities.get(tid)!.shape);
            if (seams.some((seam) => seam.IsSame(edge))) continue;
            const adjacent: ReturnType<typeof oc.TopoDS.Face_1>[] = [];
            for (const [other, face] of facesOfEdges) {
                if (other.IsSame(edge) && !adjacent.some((each) => each.IsSame(face))) adjacent.push(face);
            }
            if (adjacent.length === 2 && oc.BRep_Tool.Continuity_1(edge, adjacent[0]!, adjacent[1]!) !== oc.GeomAbs_Shape.GeomAbs_C0) continue;
            const polyline = edgePolyline(edge, deflection, 0.1 / quality);
            if (polyline.length >= 2) edges.push(polyline);
        }
    }
    const material = toPlain(parts[0]!.properties.get("MATERIAL")) as { name?: unknown } | undefined;
    const name = String(material?.name ?? "").toLowerCase();
    return {
        primitives: [...groups.values()],
        edges,
        mateConnectors: mateConnectors(model),
        bounds,
        metallic: METALS.some((metal) => name.includes(metal)) ? 0.55 : 0
    };
}

function hex(color: Record<string, unknown>): string {
    return "#" + ["red", "green", "blue"].map((c) => Math.round(Number(color[c]) * 255).toString(16).padStart(2, "0")).join("");
}

/** Its threads, from the hole attributes threading its faces (as std's External thread and Hole features set them). */
function threads(model: GeometryModel, body: Body): Record<string, unknown>[] {
    const found: Record<string, unknown>[] = [];
    const tids = new Set([...body.faces, ...body.edges]);
    for (const each of model.attributes) {
        if (!tids.has(each.entity)) continue;
        const attribute = toPlain(each.value) as Record<string, unknown> | undefined;
        if (typeof attribute !== "object" || attribute === null || !("tapSize" in attribute)) continue;
        let depth = attribute.tappedDepth;
        if (typeof depth === "object" && depth !== null) depth = (depth as { value?: unknown }).value;
        const thread = withoutEmpty({
            size: attribute.tapSize,
            external: Boolean(attribute.isExternalThread),
            through: Boolean(attribute.isTappedThrough),
            depth: depth || undefined
        });
        if (!found.some((other) => JSON.stringify(other) === JSON.stringify(thread))) found.push(thread);
    }
    return found;
}

function withoutEmpty(entry: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(entry).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length))
    );
}

/** What the part is: its properties, material, mass, size, mate connectors, and threads. */
export function metadata(model: GeometryModel): Record<string, unknown> {
    const parts = partsOf(model);
    const entries = parts.map((body) => {
        const properties = Object.fromEntries([...body.properties].map(([key, value]) => [key, toPlain(value)]));
        const { volume, center } = volumeProperties(body.shape!);
        const material = typeof properties.MATERIAL === "object" && properties.MATERIAL !== null ? (properties.MATERIAL as Record<string, unknown>) : undefined;
        const density = material?.density;
        const appearance = properties.APPEARANCE;
        const faceAppearances = new Set<string>();
        for (const tid of body.faces) {
            const color = model.faceProperties.get(tid)?.get("APPEARANCE");
            if (color !== undefined) faceAppearances.add(hex(toPlain(color) as Record<string, unknown>));
        }
        return withoutEmpty({
            name: properties.NAME,
            vendor: properties.VENDOR,
            partNumber: properties.PART_NUMBER,
            description: properties.DESCRIPTION,
            material: material?.name,
            density,
            appearance: typeof appearance === "object" && appearance !== null ? hex(appearance as Record<string, unknown>) : undefined,
            volume,
            mass: typeof density === "number" ? volume * density : undefined,
            centerOfMass: center,
            faceAppearances: [...faceAppearances].sort(),
            threads: threads(model, body)
        });
    });
    const [lo, hi] = shapeBounds(parts.map((body) => body.shape!));
    return {
        parts: entries,
        bounds: { min: lo, max: hi, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] },
        mateConnectors: mateConnectors(model)
    };
}
