/**
 * A built part (a `GeometryModel` from `buildFeature`) as what draws it and describes it: its faces meshed into
 * triangles, grouped by color (a body's appearance, or a face's own, like a nylock's insert), its edges as polylines
 * (but seams and the edges between tangent faces, which a drawing doesn't show), its mate connectors, and its
 * metadata. Drawn by `raster.ts`.
 */

import type { Value } from "../eval/values.ts";
import { toPlain, type Body, type GeometryModel, type Shown } from "../eval/geometry.ts";
import type { FaceMesh, Solids } from "../eval/solids.ts";
import { cross, dot, norm, sub, unit, type Vec3 } from "../eval/vectors.ts";
import type { CosmeticThread } from "./cosmetic-thread.ts";

export type Color = [number, number, number, number];

export const DEFAULT_COLOR: Color = [0.62, 0.64, 0.68, 1];
/** The colors of a run's parts that have none of their own, in turn: Mantine's, lighter than a preview's blue. */
export const RUN_COLORS: readonly Color[] = [
    [0.65, 0.8, 1, 1],
    [0.71, 0.64, 1, 1],
    [0.4, 0.73, 0.87, 1],
    [1, 0.53, 0.77, 1]
];
export const EDGE_COLOR: Color = [0.08, 0.09, 0.11, 1];

export interface Primitive {
    color: Color;
    positions: number[];
    normals: number[];
    indices: number[];
    /** Its faces' cosmetic thread */
    thread?: CosmeticThread;
}

/** An image printed on faces (std's `associateDecalAttribute`), over their triangles: every three vertices are one. */
export interface MeshDecal {
    /** A PNG's data URL */
    image: string;
    positions: number[];
    normals: number[];
    /** Across the image, then up it, each 0 to 1 */
    uvs: number[];
}

export interface MateConnector {
    id: string;
    origin: Vec3;
    xAxis: Vec3;
    zAxis: Vec3;
}

/** What a feature shows with its error or warning: translucent bodies and faces, and lines. */
export interface Highlights {
    primitives: Primitive[];
    lines: { color: Color; edges: Vec3[][] }[];
    /** Whether the part hides what's inside or behind it, rather than showing it through */
    occluded?: boolean;
}

export interface PartMesh {
    primitives: Primitive[];
    decals?: MeshDecal[] | undefined;
    edges: Vec3[][];
    highlights?: Highlights | undefined;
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

function boundsOf(model: GeometryModel, parts: readonly Body[]): [Vec3, Vec3] {
    return model.solids.bounds(parts.map((body) => body.shape!.solid!));
}

function mateConnectors(model: GeometryModel): MateConnector[] {
    return model.mateConnectors().map((body) => ({
        id: body.createdBy.slice(1).join(" + ") || body.createdBy[0]!,
        origin: body.coordSystem![0],
        xAxis: body.coordSystem![1],
        zAxis: body.coordSystem![2]
    }));
}

/** Each face's cosmetic thread, as std's `addCosmeticThreadAttribute` sets it, by the face's transient id. */
function cosmeticThreads(model: GeometryModel): Map<string, CosmeticThread> {
    const found = new Map<string, CosmeticThread>();
    for (const { entity, name, value } of model.attributes) {
        if (name !== "cosmeticThreadAttribute") continue;
        const data = toPlain(value) as {
            threadOriginCoordSys: { coordSystem: { origin: Vec3; xAxis: Vec3; zAxis: Vec3 } };
            threadPitch: number;
            tappedDepth: number;
        };
        const { origin, xAxis, zAxis } = data.threadOriginCoordSys.coordSystem;
        found.set(entity, { origin, axis: unit(zAxis), xAxis: unit(xAxis), pitch: data.threadPitch, depth: data.tappedDepth });
    }
    return found;
}

interface System {
    origin: Vec3;
    xAxis: Vec3;
    zAxis: Vec3;
}

/** Decal data as std's `createPlanarDecal` and `createCylindricalDecal` make it. */
interface DecalData {
    image: { dataUrl?: string };
    planeSystem?: { coordSystem: System };
    cylinderSystem?: { coordSystem: System };
    cylinder?: { radius: number };
    uvTransform: { linear: [[number, number], [number, number]]; translation: [number, number] };
}

/** Each face's decals, in the order they're drawn, by the face's transient id. */
function decalsOf(model: GeometryModel): Map<string, DecalData[]> {
    const found = model.attributes.filter(({ name }) => name === "decals");
    return new Map(found.map(({ entity, value }) => [entity, toPlain(value) as DecalData[]]));
}

/** A point of a face a decal's on: where it is across and up the image, then its place and normal. */
type PrintedPoint = number[];

const vectorAt = (values: ArrayLike<number>, i: number): Vec3 => [values[i * 3]!, values[i * 3 + 1]!, values[i * 3 + 2]!];

/** A polygon cut off at the image's four edges, past which a viewer would smear them. */
function insideImage(polygon: PrintedPoint[]): PrintedPoint[] {
    for (const k of [0, 1]) {
        for (const sign of [1, -1]) {
            const depth = (point: PrintedPoint) => (sign > 0 ? point[k]! : 1 - point[k]!);
            polygon = polygon.flatMap((point, i) => {
                const next = polygon[(i + 1) % polygon.length]!;
                const [here, there] = [depth(point), depth(next)];
                const kept = here >= 0 ? [point] : [];
                if (here >= 0 !== there >= 0) {
                    const share = here / (here - there);
                    kept.push(point.map((value, j) => value + (next[j]! - value) * share));
                }
                return kept;
            });
        }
    }
    return polygon;
}

/** A decal over the part of its face it reaches, or undefined for an image that can't be drawn, or one off its face. */
function meshDecal({ image, planeSystem, cylinderSystem, cylinder, uvTransform }: DecalData, face: FaceMesh): MeshDecal | undefined {
    const system = (planeSystem ?? cylinderSystem)?.coordSystem;
    if (image.dataUrl === undefined || system === undefined) return undefined;
    const { origin, xAxis, zAxis } = system;
    const yAxis = cross(zAxis, xAxis);
    const drawn: MeshDecal = { image: image.dataUrl, positions: [], normals: [], uvs: [] };
    const { linear, translation } = uvTransform;
    for (let t = 0; t < face.indices.length; t += 3) {
        const corners = [face.indices[t]!, face.indices[t + 1]!, face.indices[t + 2]!];
        const local = corners.map((i): Vec3 => {
            const from = sub(vectorAt(face.positions, i), origin);
            return [dot(from, xAxis), dot(from, yAxis), dot(from, zAxis)];
        });
        // Each way round a cylinder is within half a turn of the triangle's middle's
        const middle = Math.atan2(local[0]![1] + local[1]![1] + local[2]![1], local[0]![0] + local[1]![0] + local[2]![0]);
        const printed = corners.map((corner, i): PrintedPoint => {
            const [x, y, z] = local[i]!;
            const turn = Math.atan2(y, x) - middle;
            const [across, up] = cylinder ? [(middle + turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI))) * cylinder.radius, z] : [x, y];
            const [u, v] = linear.map((row, k) => row[0] * across + row[1] * up + translation[k]!) as [number, number];
            return [u, v, ...vectorAt(face.positions, corner), ...vectorAt(face.normals, corner)];
        });
        const inside = insideImage(printed);
        for (let i = 1; i + 1 < inside.length; i++) {
            for (const [u, v, x, y, z, ...normal] of [inside[0]!, inside[i]!, inside[i + 1]!]) {
                drawn.uvs.push(u!, v!);
                drawn.positions.push(x!, y!, z!);
                drawn.normals.push(...normal);
            }
        }
    }
    return drawn.uvs.length ? drawn : undefined;
}

/** A tapped hole: where it starts, in meters, its axis into it, and its thread, as `#10-32`. */
export interface TappedHole {
    origin: Vec3;
    axis: Vec3;
    xAxis: Vec3;
    thread: string;
}

/** The tapped holes marked on a model's faces, as std's Hole feature marks them. */
export function tappedHoles(model: GeometryModel): TappedHole[] {
    const threads = cosmeticThreads(model);
    return model.attributes.flatMap(({ entity, value }) => {
        const attribute = toPlain(value) as Record<string, unknown> | undefined;
        const thread = threads.get(entity);
        if (typeof attribute !== "object" || !attribute?.isTappedHole || !thread) return [];
        return [{ origin: thread.origin, axis: thread.axis, xAxis: thread.xAxis, thread: String(attribute.tapSize) }];
    });
}

/** A hole `markHolesAt` marked, in meters: where it opens, its axis into it, and the set assemblies mount on it by. */
export interface MarkedHole {
    set: string;
    origin: Vec3;
    axis: Vec3;
    xAxis: Vec3;
    length: number;
    isBlind: boolean;
}

/** The holes `markHolesAt` (core/tappedHole.fs) marked on a model's faces, each once. */
export function markedHoles(model: GeometryModel): MarkedHole[] {
    const found = new Map<string, MarkedHole>();
    for (const { name, value } of model.attributes) {
        if (name !== "frcMarkedHole") continue;
        const { start, length, blind, set } = toPlain(value) as {
            start: { origin: Vec3; xAxis: Vec3; zAxis: Vec3 };
            length: number;
            blind: boolean;
            set: string;
        };
        const hole = { set, origin: start.origin, axis: unit(start.zAxis), xAxis: unit(start.xAxis), length, isBlind: blind };
        found.set(JSON.stringify(hole), hole);
    }
    return [...found.values()];
}

const METALS = ["steel", "aluminum", "aluminium", "brass", "bronze", "iron", "titanium", "zinc", "copper", "metal"];

/** Triangles grouped by color and cosmetic thread. */
class Primitives {
    private readonly groups = new Map<string, Primitive>();

    add(color: Color, { positions, normals, indices }: { [Key in keyof FaceMesh]: Iterable<number> }, thread?: CosmeticThread): void {
        const added = [...indices];
        if (!added.length) return;
        const key = JSON.stringify([color, thread]);
        const group = this.groups.get(key) ?? { color, positions: [], normals: [], indices: [], ...(thread && { thread }) };
        this.groups.set(key, group);
        const base = group.positions.length / 3;
        for (const c of positions) group.positions.push(c);
        for (const c of normals) group.normals.push(c);
        for (const index of added) group.indices.push(index + base);
    }

    all(): Primitive[] {
        return [...this.groups.values()];
    }
}

/** A solid's edges, but seams and smooth edges between faces, which a drawing of the part doesn't show. */
function drawnEdges(model: Pick<GeometryModel, "solids">, solid: number, deflection: number, quality: number): Vec3[][] {
    return [...model.solids.edgeFaces(solid)].flatMap(([edge, [a, b]]) => {
        if (a === undefined || b === undefined || a === b || model.solids.isSmooth(edge, a, b)) return [];
        const polyline = model.solids.polyline(edge, deflection, 0.1 / quality);
        return polyline.length >= 2 ? [polyline] : [];
    });
}

const HIGHLIGHT_COLORS: Record<string, Color> = {
    ERROR: [0.88, 0.12, 0.12, 0.6],
    RED: [0.88, 0.12, 0.12, 0.6],
    GREEN: [0.13, 0.66, 0.27, 0.35],
    BLUE: [0.16, 0.42, 0.89, 0.85],
    CYAN: [0.1, 0.68, 0.76, 0.35],
    MAGENTA: [0.8, 0.2, 0.7, 0.35],
    YELLOW: [0.92, 0.77, 0.1, 0.35],
    BLACK: [0.1, 0.1, 0.12, 0.35],
    ORANGE: [0.95, 0.5, 0.1, 0.35]
};
// Fine enough for a body of any size a part is
const HIGHLIGHT_DEFLECTION = 5e-5;
/** In meters, so that a long arc in a large plate looks round. */
const LARGE_DEFLECTION = 1.2e-5;

/**
 * What a top level feature shows: its error entities, and every debug entity. Undefined with none. Points and mate
 * connectors aren't drawn.
 */
export function highlightsOf(model: GeometryModel, feature: string): Highlights | undefined {
    const errors = model.errorEntities.get(JSON.stringify([feature])) ?? [];
    const inError = new Set(errors.map((each) => each.tid));
    const shown = new Map([...errors, ...model.debugEntities.filter((each) => !inError.has(each.tid))].map((each) => [`${each.color} ${each.tid}`, each]));
    const primitives = new Primitives();
    const lines: Highlights["lines"] = [];
    for (const each of shown.values()) addHighlight(model, each, primitives, lines);
    const drawn = drawingOrder(primitives.all());
    return drawn.length || lines.length ? { primitives: drawn, lines } : undefined;
}

/**
 * The order to draw highlights' faces in, each over the last: errors last, to show through the part they're in, unless
 * they enclose everything else (a bore bigger than its pulley), which would be hidden under them.
 */
function drawingOrder(primitives: Primitive[]): Primitive[] {
    const isError = ({ color }: Primitive) => color.join() === HIGHLIGHT_COLORS.ERROR!.join();
    const errors = primitives.filter(isError);
    const others = primitives.filter((each) => !isError(each)).sort((a, b) => a.color[3] - b.color[3]);
    if (!errors.length || !others.length) return [...others, ...errors];
    const [outer, inner] = [boundsOfPrimitives(errors), boundsOfPrimitives(others)];
    const encloses = outer.every(([min, max], axis) => min <= inner[axis]![0] && max >= inner[axis]![1]);
    return encloses ? [...errors, ...others] : [...others, ...errors];
}

/** The least and most of each axis. */
function boundsOfPrimitives(primitives: readonly Primitive[]): [number, number][] {
    return [0, 1, 2].map((axis) => {
        let [min, max] = [Infinity, -Infinity];
        for (const { positions } of primitives) {
            for (let i = axis; i < positions.length; i += 3) {
                min = Math.min(min, positions[i]!);
                max = Math.max(max, positions[i]!);
            }
        }
        return [min, max];
    });
}

function addHighlight(model: GeometryModel, { color: name, entity }: Shown, primitives: Primitives, lines: Highlights["lines"]): void {
    const color = HIGHLIGHT_COLORS[name] ?? HIGHLIGHT_COLORS.RED!;
    const addFace = (face: number) => {
        const { points, triangles } = model.solids.faceTriangles(face);
        const normals = points.flatMap((point) => model.solids.normal(face, point));
        primitives.add(color, { positions: points.flat(), normals, indices: triangles.flat() });
    };
    const addEdges = (edges: Vec3[][]) => {
        if (edges.length) lines.push({ color, edges });
    };
    const polylines = (edges: readonly number[]) => edges.map((edge) => model.solids.polyline(edge, HIGHLIGHT_DEFLECTION, 0.1)).filter((line) => line.length >= 2);
    if ("kind" in entity) {
        if (entity.kind === "FACE") addFace(entity.handle);
        else if (entity.kind === "EDGE") addEdges(polylines([entity.handle]));
        return;
    }
    const { shape } = entity;
    if (shape?.solid !== undefined) {
        for (const face of model.solids.mesh(shape.solid, HIGHLIGHT_DEFLECTION, 0.15).values()) primitives.add(color, face);
        addEdges(drawnEdges(model, shape.solid, HIGHLIGHT_DEFLECTION, 1));
    } else if (shape !== undefined) {
        shape.faces.forEach(addFace);
        addEdges(polylines(shape.edges));
    }
}

/** What a failed feature shows of what went wrong, with no part. */
export function highlightMesh(highlights: Highlights): PartMesh {
    const points = [
        ...highlights.primitives.flatMap(({ positions }) => Array.from({ length: positions.length / 3 }, (_, i): Vec3 => [positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!])),
        ...highlights.lines.flatMap(({ edges }) => edges.flat())
    ];
    const side = (pick: (a: number, b: number) => number): Vec3 => [0, 1, 2].map((axis) => points.reduce((found, point) => pick(found, point[axis]!), points[0]![axis]!)) as Vec3;
    return { primitives: [], edges: [], highlights, mateConnectors: [], bounds: [side(Math.min), side(Math.max)], metallic: 0 };
}

/**
 * Meshes a built part's parts, within a deflection relative to its size (`quality` > 1 finer). Fine enough to zoom into a
 * preview's model. Parts without an appearance take `defaults` in turn.
 */
export function meshPart(model: GeometryModel, quality = 1, defaults: readonly Color[] = [DEFAULT_COLOR]): PartMesh {
    const parts = partsOf(model);
    const bounds = boundsOf(model, parts);
    const deflection = (norm(sub(bounds[1], bounds[0])) || 1e-3) * 0.00075 / quality;
    const groups = new Primitives();
    const threads = cosmeticThreads(model);
    const printed = decalsOf(model);
    const decals: MeshDecal[] = [];
    const edges: Vec3[][] = [];
    let uncolored = 0;
    for (const body of parts) {
        const solid = body.shape!.solid!;
        const meshes = model.solids.mesh(solid, deflection, 0.15 / quality);
        const bodyColor = colorOf(body.properties.get("APPEARANCE")) ?? defaults[uncolored++ % defaults.length]!;
        for (const tid of body.faces) {
            const color = colorOf(model.faceProperties.get(tid)?.get("APPEARANCE")) ?? bodyColor;
            const face = meshes.get(model.entities.get(tid)!.handle)!;
            groups.add(color, face, threads.get(tid));
            decals.push(...(printed.get(tid) ?? []).flatMap((decal) => meshDecal(decal, face) ?? []));
        }
        edges.push(...drawnEdges(model, solid, deflection, quality));
    }
    const material = toPlain(parts[0]!.properties.get("MATERIAL")) as { name?: unknown } | undefined;
    const name = String(material?.name ?? "").toLowerCase();
    return {
        primitives: groups.all(),
        ...(decals.length ? { decals } : {}),
        edges,
        mateConnectors: mateConnectors(model),
        bounds,
        metallic: METALS.some((metal) => name.includes(metal)) ? 0.55 : 0
    };
}

/** Meshes solids no feature made, in one color. */
export function meshSolids(solids: Solids, handles: readonly number[], color: Color, metallic: number): PartMesh {
    const bounds = solids.bounds(handles);
    const deflection = Math.min((norm(sub(bounds[1], bounds[0])) || 1e-3) * 0.00075, LARGE_DEFLECTION);
    const groups = new Primitives();
    for (const handle of handles) for (const face of solids.mesh(handle, deflection, 0.15).values()) groups.add(color, face);
    const edges = handles.flatMap((handle) => drawnEdges({ solids }, handle, deflection, 1));
    return { primitives: groups.all(), edges, mateConnectors: [], bounds, metallic };
}

/** A feature that ran: its parts, and what it draws while its dialog is open, like Show preview's parts, in place among them. */
export function meshRun({ model, feature }: { model: GeometryModel; feature: string }): PartMesh {
    const highlights = highlightsOf(model, feature);
    return { ...meshPart(model, 1, RUN_COLORS), highlights: highlights && { ...highlights, occluded: true } };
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
        const { volume, center } = model.solids.volume(body.shape!.solid!);
        const material = typeof properties.MATERIAL === "object" && properties.MATERIAL !== null ? (properties.MATERIAL as Record<string, unknown>) : undefined;
        const density = material?.density;
        const override = properties.MASS_OVERRIDE;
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
            mass: typeof override === "number" ? override : typeof density === "number" ? volume * density : undefined,
            centerOfMass: center,
            faceAppearances: [...faceAppearances].sort(),
            threads: threads(model, body)
        });
    });
    const [lo, hi] = boundsOf(model, parts);
    return {
        parts: entries,
        bounds: { min: lo, max: hi, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] },
        mateConnectors: mateConnectors(model)
    };
}
