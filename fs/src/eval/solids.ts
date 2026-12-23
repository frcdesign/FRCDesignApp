/**
 * The solid modeling behind the evaluator's geometry (`geometry.ts`): brepkit (`brepkit-wasm`), with lengths in meters
 * and angles in radians, as FeatureScript's are. brepkit works in millimeters, and names each solid, face, edge and
 * vertex by a handle in its kernel, whose shapes never change once made.
 *
 * brepkit answers a boolean it can't do exactly with a triangle mesh; `Solids` makes that an error, so what's built is
 * always exact surfaces.
 */

import type * as Brepkit from "brepkit-wasm";
import { reversed, type Piece, type Region, type RegionLoop } from "./regions.ts";
import { revolvedStep } from "./revolved.ts";
import { add, cross, dot, norm, perpendicular, rotated, scale, sub, unit, type Vec3 } from "./vectors.ts";

export type EntityKind = "FACE" | "EDGE" | "VERTEX";
export type BooleanKind = "UNION" | "SUBTRACTION" | "INTERSECTION";

const MM = 1000;
/** How near a direction is to parallel, and a plane to another, in millimeters, to be the same one */
const SAME = 1e-7;
/** How near a point is to a face it's on, in millimeters */
const TOUCHING = 1e-5;
/** How far normals turn across an edge that's drawn as smooth, in radians */
const SMOOTH = 1e-3;
/** How finely a solid is meshed to find its center of mass, in millimeters. Its volume is exact, whatever this is. */
const MASS_DEFLECTION = 0.01;

let brepkit: typeof Brepkit | undefined;

export function setGeometryKernel(module: typeof Brepkit): void {
    brepkit = module;
}

export function hasGeometryKernel(): boolean {
    return brepkit !== undefined;
}

/** A plane a sketch is on. */
export interface Frame {
    origin: Vec3;
    x: Vec3;
    y: Vec3;
    normal: Vec3;
}

/** A body's shape: a solid, or loose faces and edges, with all the faces, edges and vertices in it. */
export interface Shape {
    solid?: number;
    faces: readonly number[];
    edges: readonly number[];
    vertices: readonly number[];
}

/** A face's surface. A plane's `normal` points out of its solid; a cone's `axis` from its apex into it. */
export type Surface =
    | { type: "plane"; origin: Vec3; normal: Vec3 }
    | { type: "cylinder"; origin: Vec3; axis: Vec3; radius: number }
    | { type: "cone"; apex: Vec3; axis: Vec3; halfAngle: number }
    | { type: "sphere"; center: Vec3; radius: number }
    | { type: "torus"; center: Vec3; axis: Vec3; majorRadius: number; minorRadius: number }
    | { type: "other" };

/** One face's triangles, wound so their normals point out of it. */
export interface FaceMesh {
    positions: Float64Array;
    normals: Float32Array;
    indices: Uint32Array;
}

function millimeters(p: Vec3): Vec3 {
    return scale(p, MM);
}

function meters(p: ArrayLike<number>, at = 0): Vec3 {
    return [p[at]! / MM, p[at + 1]! / MM, p[at + 2]! / MM];
}

export class Solids {
    private readonly kernel: Brepkit.BrepKernel;
    /** The region each sketch's face is of */
    private readonly regions = new Map<number, { region: Region; frame: Frame }>();

    constructor() {
        if (brepkit === undefined) throw new Error("Modeling geometry needs brepkit: await loadGeometryKernel() first");
        this.kernel = new brepkit.BrepKernel();
    }

    /** Frees its memory: nothing it made can be used again. */
    dispose(): void {
        this.kernel.free();
    }

    // Shapes

    shapeOf(solid: number): Shape {
        return {
            solid,
            faces: [...this.kernel.getSolidFaces(solid)],
            edges: [...this.kernel.getSolidEdges(solid)],
            vertices: [...this.kernel.getSolidVertices(solid)]
        };
    }

    /** Loose faces and edges as one shape, with their vertices. */
    loose(faces: readonly number[], edges: readonly number[], points: readonly Vec3[] = []): Shape {
        const all = [...new Set([...edges, ...faces.flatMap((face) => [...this.kernel.getFaceEdges(face)])])];
        return {
            faces,
            edges: all,
            vertices: [...new Set([...all.flatMap((edge) => [...this.kernel.getEdgeVertexHandles(edge)]), ...points.map((p) => this.kernel.makeVertex(...millimeters(p)))])]
        };
    }

    // Sketches

    /** A piece of a sketch as an edge. */
    edge(piece: Piece, frame: Frame): number {
        const place = (p: readonly number[]): Vec3 => millimeters(add(frame.origin, add(scale(frame.x, p[0]!), scale(frame.y, p[1]!))));
        const [start, end] = [place(piece.start), place(piece.end)];
        if (piece.kind === "line") return this.kernel.makeLineEdge(...start, ...end);
        if (piece.kind === "spline") return this.kernel.interpolatePoints(piece.points.flatMap(place), 3);
        const center = place(piece.center);
        const axis = scale(frame.normal, Math.sign(piece.sweep));
        if (piece.start === piece.end) return this.kernel.makeCircleEdgeWithRef(...center, ...axis, piece.radius * MM, ...unit(sub(start, center)));
        return this.kernel.makeCircleArc3d(...start, ...end, ...center, ...axis);
    }

    /** A region of a sketch as a face. */
    regionFace(region: Region, frame: Frame): number {
        const wire = (loop: readonly Piece[]) => this.kernel.makeWire(loop.map((piece) => this.edge(piece, frame)), true);
        const outer = this.kernel.makePlanarFaceFromWire(wire(region.outer));
        const face = region.holes.length ? this.kernel.addHolesToFace(outer, region.holes.map(wire)) : outer;
        this.regions.set(face, { region, frame });
        return face;
    }

    // Making solids

    /** Faces extruded from `-back` to `forward` along a direction, as a solid each, joined where they touch. */
    extrude(faces: readonly number[], direction: Vec3, back: number, forward: number): number[] {
        return this.joined(
            faces.map((face) => this.kernel.extrude(this.moved(face, translation(scale(direction, -back * MM))), ...direction, (back + forward) * MM))
        );
    }

    /** Faces revolved from `-back` to `forward` around an axis, as a solid each, joined where they touch. */
    revolve(faces: readonly number[], axis: [Vec3, Vec3], back: number, forward: number): number[] {
        const [origin, direction] = axis;
        const degrees = Math.min(360, ((back + forward) * 180) / Math.PI);
        return this.joined(
            faces.map((face) => {
                const whole = degrees === 360 ? this.wholeRevolve(face, axis) : undefined;
                if (whole !== undefined) return whole;
                const turned = this.moved(face, rotation(millimeters(origin), direction, -back));
                const solid = this.kernel.revolve(turned, ...millimeters(origin), ...direction, degrees);
                this.kernel.convertToElementary(solid);
                this.kernel.unifyFaces(solid);
                return solid;
            })
        );
    }

    /** A region with arcs revolved all the way around, its faces whole; undefined where brepkit's own revolve is needed, or does as well. */
    private wholeRevolve(face: number, [origin, axis]: [Vec3, Vec3]): number | undefined {
        const { region, frame } = this.regions.get(face) ?? {};
        if (region === undefined || frame === undefined || region.holes.length || !region.outer.some((piece) => piece.kind === "arc")) return undefined;
        if (Math.abs(dot(frame.normal, axis)) > SAME || Math.abs(dot(sub(origin, frame.origin), frame.normal)) * MM > SAME) return undefined;
        const place = (p: readonly number[]) => sub(add(frame.origin, add(scale(frame.x, p[0]!), scale(frame.y, p[1]!))), origin);
        const side = cross(frame.normal, axis);
        const farthest = region.outer.map((piece) => dot(place(piece.start), side)).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
        const out = scale(side, Math.sign(farthest));
        const flat = (p: readonly number[]): [number, number] => [dot(place(p), out) * MM, dot(place(p), axis) * MM];
        const turns = Math.sign(dot(cross(out, axis), frame.normal));
        const loop: RegionLoop = region.outer.flatMap((piece): Piece[] => {
            const ends = { start: flat(piece.start), end: flat(piece.end) };
            if (piece.kind === "arc") return [{ ...piece, ...ends, center: flat(piece.center), radius: piece.radius * MM, sweep: piece.sweep * turns }];
            return piece.kind === "line" ? [{ ...piece, ...ends }] : [];
        });
        if (loop.length !== region.outer.length || loop.some((piece) => piece.start[0] < -SAME)) return undefined;
        const step = revolvedStep(turns > 0 ? loop : loop.map(reversed).reverse(), { origin: millimeters(origin), axis, out });
        return step === undefined ? undefined : this.kernel.importStep(new TextEncoder().encode(step))[0];
    }

    /** Faces without holes joined in order by straight lines, as a solid. */
    loft(faces: readonly number[]): number {
        const wires = faces.map((face) => this.kernel.getFaceWires(face).length);
        if (wires.some((count) => count !== 1)) throw new Error("A loft's profile with holes isn't supported");
        return this.exactly("loft", () => this.kernel.loft([...faces]));
    }

    private moved(face: number, matrix: number[]): number {
        const copy = this.kernel.copyFace(face);
        this.kernel.transformFace(copy, matrix);
        return copy;
    }

    private joined(solids: number[]): number[] {
        if (solids.length < 2) return solids;
        return [...this.kernel.getSolidPieces(this.exactly("union", () => this.kernel.fuseAll(solids)))];
    }

    /** The separate solids a solid is made of. */
    pieces(solid: number): number[] {
        return this.kernel.getSolidFaces(solid).length ? [...this.kernel.getSolidPieces(solid)] : [];
    }

    /** A boolean's result, and the face of `a` or `b` each of its faces is (a piece of). */
    boolean(kind: BooleanKind, a: number, b: number): { solid: number; origins: Map<number, number> } {
        // Simplified, as it otherwise leaves faces cut where the other solid's planes would cross them. It reports what
        // each face came from only when it isn't, so that's found from where the faces are.
        const solid = this.exactly(kind.toLowerCase(), () => {
            if (kind === "UNION") return this.kernel.fuseWithOptions(a, b, true);
            return kind === "SUBTRACTION" ? this.kernel.cutWithOptions(a, b, true) : this.kernel.intersectWithOptions(a, b, true);
        });
        return { solid, origins: this.origins(solid, [a, b]) };
    }

    /** The face of `from`'s solids each of a solid's faces is (a piece of), by the surface it's on. */
    origins(solid: number, from: readonly number[]): Map<number, number> {
        const inputs = from.flatMap((each) => [...this.kernel.getSolidFaces(each)]).map((face) => ({ face, surface: this.surface(face) }));
        const origins = new Map<number, number>();
        for (const face of this.kernel.getSolidFaces(solid)) {
            const surface = this.surface(face);
            const same = inputs.filter((input) => isSameSurface(input.surface, surface));
            if (same.length < 2 && surface.type !== "other") {
                if (same.length) origins.set(face, same[0]!.face);
                continue;
            }
            // Of faces on the same surface, the one its edges are on
            const points = [...this.kernel.getFaceEdges(face)].map((edge) => this.middle(edge));
            const hits = same.map((input) => points.filter((p) => this.distance("FACE", input.face, p) * MM < TOUCHING).length);
            const most = Math.max(...hits);
            if (most > 0) origins.set(face, same[hits.indexOf(most)]!.face);
        }
        return origins;
    }

    /** A solid turned, then moved by `offset`, its faces, edges and vertices in the same order. */
    transformed(solid: number, linear: readonly [Vec3, Vec3, Vec3], offset: Vec3): number {
        const move = millimeters(offset);
        return this.kernel.copyAndTransformSolid(solid, [...linear.flatMap((row, i) => [...row, move[i]!]), 0, 0, 0, 1]);
    }

    /** A solid with edges cut back by `distance` along each of their faces. */
    chamfered(solid: number, edges: readonly number[], distance: number): number {
        const made = this.exactly("chamfer", () => this.kernel.chamfer(solid, [...edges], distance * MM));
        this.kernel.convertToElementary(made);
        return made;
    }

    /** A solid with faces leaned in by `angle` along `pull`, turned about where the plane through `neutral` across it meets them. */
    drafted(solid: number, faces: readonly number[], pull: Vec3, neutral: Vec3, angle: number): number {
        const made = this.exactly("draft", () => this.kernel.draft(solid, [...faces], ...pull, ...millimeters(neutral), (angle * 180) / Math.PI));
        this.kernel.convertToElementary(made);
        return made;
    }

    private exactly<T>(what: string, build: () => T): T {
        const before = this.kernel.meshFallbackCount();
        const result = build();
        if (this.kernel.meshFallbackCount() !== before) {
            throw new Error(`The ${what} couldn't be modeled exactly: look for surfaces that only just touch`);
        }
        return result;
    }

    // Measuring

    vertex(handle: number): Vec3 {
        return meters(this.kernel.getVertexPosition(handle));
    }

    /** The faces on each side of a solid's edges, the same one twice for a seam. */
    edgeFaces(solid: number): Map<number, number[]> {
        const found = JSON.parse(this.kernel.edgeToFaceMap(solid)) as Record<string, number[]>;
        return new Map(Object.entries(found).map(([edge, faces]) => [Number(edge), faces]));
    }

    edgeType(edge: number): "LINE" | "CIRCLE" | "ARC" | "OTHER_CURVE" {
        const type = this.kernel.getEdgeCurveType(edge);
        if (type === "LINE") return "LINE";
        if (type !== "CIRCLE") return "OTHER_CURVE";
        const [start, end] = this.kernel.getEdgeVertexHandles(edge);
        return start === end ? "CIRCLE" : "ARC";
    }

    surface(face: number): Surface {
        const params = JSON.parse(this.kernel.getAnalyticSurfaceParams(face)) as { type: string; [key: string]: unknown };
        const direction = (key: string): Vec3 => unit(params[key] as Vec3);
        const point = (key: string): Vec3 => meters(params[key] as Vec3);
        const length = (key: string): number => (params[key] as number) / MM;
        switch (params.type) {
            case "plane": {
                const corners = [...this.kernel.getFaceVertices(face)].map((each) => this.vertex(each));
                const middle = scale(corners.reduce(add), 1 / corners.length);
                return { type: "plane", origin: middle, normal: unit([...this.kernel.getFaceNormal(face)] as Vec3) };
            }
            case "cylinder":
                return { type: "cylinder", origin: point("origin"), axis: direction("axis"), radius: length("radius") };
            case "cone":
                // brepkit's is from the plane across the axis
                return { type: "cone", apex: point("apex"), axis: direction("axis"), halfAngle: Math.PI / 2 - (params.halfAngle as number) };
            case "sphere":
                return { type: "sphere", center: point("center"), radius: length("radius") };
            case "torus":
                return {
                    type: "torus",
                    center: point("center"),
                    axis: "axis" in params ? direction("axis") : [0, 0, 1],
                    majorRadius: length("majorRadius"),
                    minorRadius: length("minorRadius")
                };
            default:
                return { type: "other" };
        }
    }

    /** Whether a face is on the plane through `origin`, whichever way it faces. */
    isOnPlane(face: number, origin: Vec3, normal: Vec3): boolean {
        if (this.kernel.getSurfaceType(face) !== "plane") return false;
        if (norm(cross(this.kernel.getFaceNormal(face) as unknown as Vec3, normal)) > SAME) return false;
        return Math.abs(dot(sub(this.vertex(this.kernel.getFaceVertices(face)[0]!), origin), normal)) * MM < SAME * 10;
    }

    /** How far a point is from a face, edge or vertex. */
    distance(kind: EntityKind, handle: number, point: Vec3): number {
        const p = millimeters(point);
        if (kind === "VERTEX") return norm(sub(this.vertex(handle), point));
        return (kind === "FACE" ? this.kernel.pointToFaceDistance(...p, handle) : this.kernel.pointToEdgeDistance(...p, handle))[0]! / MM;
    }

    /** Whether a point is in a solid, or on it to within `tolerance`. */
    holds(solid: number, point: Vec3, tolerance: number): boolean {
        return this.kernel.classifyPoint(solid, ...millimeters(point), tolerance * MM) !== "outside";
    }

    volume(solid: number): { volume: number; center: Vec3 } {
        return { volume: this.kernel.volume(solid, MASS_DEFLECTION) / MM ** 3, center: meters(this.kernel.centerOfMass(solid, MASS_DEFLECTION)) };
    }

    /** The axis-aligned bounds of solids. */
    bounds(solids: readonly number[]): [Vec3, Vec3] {
        const boxes = solids.map((solid) => this.kernel.boundingBox(solid));
        const corner = (pick: (...values: number[]) => number, at: number) => [0, 1, 2].map((i) => pick(...boxes.map((box) => box[at + i]! / MM))) as Vec3;
        return [corner(Math.min, 0), corner(Math.max, 3)];
    }

    // Drawing

    /** Each of a solid's faces as triangles, within `deflection` of it and turning at most `angle` from one to the next. */
    mesh(solid: number, deflection: number, angle: number): Map<number, FaceMesh> {
        const mesh = this.kernel.tessellateSolidGroupedBinary(solid, deflection * MM, angle);
        const { positions, normals, indices, faceOffsets } = mesh;
        mesh.free();
        const found = new Map<number, FaceMesh>();
        this.kernel.getSolidFaces(solid).forEach((face, i) => {
            const own = indices.subarray(faceOffsets[i]!, faceOffsets[i + 1]!);
            const renumbered = new Map<number, number>();
            const each = Uint32Array.from(own, (index) => {
                if (!renumbered.has(index)) renumbered.set(index, renumbered.size);
                return renumbered.get(index)!;
            });
            const kept = [...renumbered.keys()];
            found.set(face, {
                positions: Float64Array.from(kept.flatMap((index) => meters(positions, index * 3))),
                normals: Float32Array.from(kept.flatMap((index) => [...normals.subarray(index * 3, index * 3 + 3)])),
                indices: each
            });
        });
        return found;
    }

    /** Points along an edge, within `deflection` of it and turning at most `angle` from one to the next. */
    polyline(edge: number, deflection: number, angle: number): Vec3[] {
        if (this.kernel.getEdgeCurveType(edge) === "LINE") {
            const ends = this.kernel.getEdgeVertices(edge);
            return [meters(ends), meters(ends, 3)];
        }
        const rough = this.along(edge, 32);
        const steps = rough.slice(1).map((p, i) => sub(p, rough[i]!));
        const length = steps.reduce((total, step) => total + norm(step), 0);
        if (length === 0) return [];
        const turned = steps.slice(1).reduce((total, step, i) => total + angleBetween(step, steps[i]!), 0) || 1e-9;
        const radius = length / turned;
        const widest = 2 * Math.acos(Math.max(-1, 1 - deflection / radius));
        return this.along(edge, Math.max(2, Math.ceil(turned / Math.min(angle, widest))));
    }

    private along(edge: number, count: number): Vec3[] {
        const [from, to] = this.kernel.getEdgeCurveParameters(edge) as unknown as [number, number];
        return Array.from({ length: count + 1 }, (_, i) => meters(this.kernel.evaluateEdgeCurve(edge, from + ((to - from) * i) / count)));
    }

    /** A point halfway along an edge. */
    middle(edge: number): Vec3 {
        return this.along(edge, 2)[1]!;
    }

    /** Whether two faces meet at an edge without a crease. */
    isSmooth(edge: number, a: number, b: number): boolean {
        const [first, second] = [this.surface(a), this.surface(b)];
        return this.along(edge, 4)
            .slice(1, 4)
            .every((p) => norm(cross(this.normalAt(a, first, p), this.normalAt(b, second, p))) < SMOOTH);
    }

    /** The unit normal of a face's surface at a point on it, whichever way it faces. */
    private normalAt(face: number, surface: Surface, p: Vec3): Vec3 {
        switch (surface.type) {
            case "plane":
                return surface.normal;
            case "cylinder":
                return awayFrom(surface.origin, surface.axis, p);
            case "cone":
                return unit(sub(scale(awayFrom(surface.apex, surface.axis, p), Math.cos(surface.halfAngle)), scale(surface.axis, Math.sin(surface.halfAngle))));
            case "sphere":
                return unit(sub(p, surface.center));
            case "torus":
                return unit(sub(p, add(surface.center, scale(awayFrom(surface.center, surface.axis, p), surface.majorRadius))));
            case "other": {
                const [u, v] = this.kernel.projectPointOnSurface(face, ...millimeters(p)) as unknown as [number, number];
                return unit([...this.kernel.evaluateSurfaceNormal(face, u, v)] as Vec3);
            }
        }
    }

    /** A solid as a STEP file's text, in millimeters, its faces in `shapeOf`'s order. */
    step(solid: number): string {
        return new TextDecoder().decode(this.kernel.exportStep(solid));
    }
}

/** Whether two surfaces are the same one, whichever way their faces face. */
function isSameSurface(a: Surface, b: Surface): boolean {
    const near = (p: Vec3, q: Vec3) => norm(sub(p, q)) * MM < TOUCHING;
    const equal = (x: number, y: number) => Math.abs(x - y) * MM < TOUCHING;
    const parallel = (x: Vec3, y: Vec3) => norm(cross(x, y)) < SAME;
    if (a.type === "plane" && b.type === "plane") return parallel(a.normal, b.normal) && equal(dot(sub(a.origin, b.origin), a.normal), 0);
    if (a.type === "cylinder" && b.type === "cylinder") {
        return equal(a.radius, b.radius) && parallel(a.axis, b.axis) && norm(cross(sub(a.origin, b.origin), a.axis)) * MM < TOUCHING;
    }
    if (a.type === "cone" && b.type === "cone") return near(a.apex, b.apex) && parallel(a.axis, b.axis) && Math.abs(a.halfAngle - b.halfAngle) < SAME;
    if (a.type === "sphere" && b.type === "sphere") return near(a.center, b.center) && equal(a.radius, b.radius);
    if (a.type === "torus" && b.type === "torus") {
        return near(a.center, b.center) && parallel(a.axis, b.axis) && equal(a.majorRadius, b.majorRadius) && equal(a.minorRadius, b.minorRadius);
    }
    return a.type === "other" && b.type === "other";
}

/** The unit direction from an axis to a point. */
function awayFrom(origin: Vec3, axis: Vec3, p: Vec3): Vec3 {
    const from = sub(p, origin);
    const out = sub(from, scale(axis, dot(from, axis)));
    return norm(out) > 0 ? unit(out) : perpendicular(axis);
}

function angleBetween(a: Vec3, b: Vec3): number {
    return Math.atan2(norm(cross(a, b)), dot(a, b));
}

function translation([x, y, z]: Vec3): number[] {
    return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1];
}

/** A turn by `angle` around the axis through `origin`, as a row-major matrix. */
function rotation(origin: Vec3, axis: Vec3, angle: number): number[] {
    const shift = rotated([0, 0, 0], [origin, axis], angle);
    const [x, y, z] = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[]).map((p) => sub(rotated(p, [origin, axis], angle), shift)) as [Vec3, Vec3, Vec3];
    return [...[0, 1, 2].flatMap((i) => [x[i]!, y[i]!, z[i]!, shift[i]!]), 0, 0, 0, 1];
}
