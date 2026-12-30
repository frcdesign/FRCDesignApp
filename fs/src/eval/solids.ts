/**
 * The solid modeling behind the evaluator's geometry (`geometry.ts`): brepkit (`brepkit-wasm`), with lengths in meters
 * and angles in radians, as FeatureScript's are. brepkit works in millimeters, and names each solid, face, edge and
 * vertex by a handle in its kernel, whose shapes never change once made.
 *
 * brepkit answers a boolean it can't do exactly with a triangle mesh; `Solids` makes that an error, so what's built is
 * always exact surfaces.
 */

import type * as Brepkit from "brepkit-wasm";
import { OffsetError, offsetFaces, type Brep } from "./offset-faces.ts";
import { joinedThrough } from "./joined-through.ts";
import { punched, type Drill } from "./punched.ts";
import { boundFace, pointAt, reversed, type Piece, type Region, type RegionLoop } from "./regions.ts";
import type { Point } from "./sketch.ts";
import { revolvedStep } from "./revolved.ts";
import { add, cross, dot, norm, perpendicular, rotated, scale, sub, unit, type Vec3 } from "./vectors.ts";

export type EntityKind = "FACE" | "EDGE" | "VERTEX";
export type BooleanKind = "UNION" | "SUBTRACTION" | "INTERSECTION";

const MM = 1000;
/** How near a direction is to parallel, and a plane to another, in millimeters, to be the same one */
const SAME = 1e-7;
/** How near a point is to a face it's on, in millimeters */
const TOUCHING = 1e-5;
/** How far, in radians, and how many times solids are turned to try a boolean again */
const TURN = 0.5;
const TURNS = 6;
/** How far normals turn across an edge that's drawn as smooth, in radians */
const SMOOTH = 1e-3;
/** How finely a solid is meshed to find its center of mass, in millimeters. Its volume is exact, whatever this is. */
const MASS_DEFLECTION = 0.01;

/** The fewest edges a face has for solids to be joined through it (`seated`) */
const MANY_EDGES = 24;

/** The fewest holes that are quicker to punch than to cut (`punched`) */
const FEWEST_PUNCHED = 4;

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

/** An edge's curve, from its start to its end: `along` a line or the way around a circle, `radius` times `sweep` long. */
export type EdgeCurve =
    | { type: "line"; start: Vec3; end: Vec3; direction: Vec3 }
    | { type: "circle"; center: Vec3; axis: Vec3; radius: number; start: Vec3; sweep: number }
    | { type: "other" };

/** A rigid move, a mirror or a scale: `linear`'s rows, then a translation in meters. */
export interface Motion {
    linear: readonly [Vec3, Vec3, Vec3];
    translation: Vec3;
}

export function moved({ linear, translation }: Motion, p: Vec3): Vec3 {
    return add(turned({ linear }, p), translation);
}

/** A direction moved, without the translation. */
export function turned({ linear }: Pick<Motion, "linear">, d: Vec3): Vec3 {
    return [dot(linear[0], d), dot(linear[1], d), dot(linear[2], d)];
}

/** One face's triangles, wound so their normals point out of it. */
export interface FaceMesh {
    positions: Float64Array;
    normals: Float32Array;
    indices: Uint32Array;
}

/** The nearest point of an arc, which goes `sweep` counterclockwise around its axis from its start. */
function nearestOnArc({ center, axis, radius, start, sweep }: { center: Vec3; axis: Vec3; radius: number; start: Vec3; sweep: number }, point: Vec3): Vec3 {
    const from = sub(point, center);
    const across = sub(from, scale(axis, dot(from, axis)));
    if (norm(across) === 0) return start;
    const out = unit(across);
    const first = unit(sub(start, center));
    const turned = Math.atan2(dot(cross(first, out), axis), dot(first, out));
    if ((turned < 0 ? turned + 2 * Math.PI : turned) <= sweep) return add(center, scale(out, radius));
    const end = rotated(start, [center, axis], sweep);
    return norm(sub(point, start)) < norm(sub(point, end)) ? start : end;
}

/** How far triangles, in meters, face along a normal: negative if against it. */
function windingOf(positions: ArrayLike<number>, indices: ArrayLike<number>, normal: (p: Vec3) => Vec3): number {
    const corner = (index: number): Vec3 => [positions[index * 3]!, positions[index * 3 + 1]!, positions[index * 3 + 2]!];
    let agreement = 0;
    for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = [corner(indices[i]!), corner(indices[i + 1]!), corner(indices[i + 2]!)];
        // Its size is twice the triangle's area, which weighs the sum
        agreement += dot(cross(sub(b, a), sub(c, a)), normal(scale(add(add(a, b), c), 1 / 3)));
    }
    return agreement;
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

    private readonly surfaces = new Map<number, Surface>();
    private readonly sideless = new Map<number, Surface>();
    private readonly outward = new Map<number, boolean>();

    constructor() {
        if (brepkit === undefined) throw new Error("Modeling geometry needs brepkit: await loadGeometryKernel() first");
        this.kernel = new brepkit.BrepKernel();
    }

    /** Frees its memory: nothing it made can be used again. */
    dispose(): void {
        this.kernel.free();
    }

    // Shapes

    /** A solid's shape, without the seams brepkit closes a round face with, or the vertices only on closed edges, as Onshape has neither. */
    shapeOf(solid: number): Shape {
        const seams = new Set([...this.edgeFaces(solid)].flatMap(([edge, [a, b]]) => (a !== undefined && a === b ? [edge] : [])));
        const edges = [...this.kernel.getSolidEdges(solid)].filter((edge) => !seams.has(edge));
        const ends = new Set(edges.flatMap((edge) => this.ends(edge)));
        return {
            solid,
            faces: [...this.kernel.getSolidFaces(solid)],
            edges,
            vertices: [...this.kernel.getSolidVertices(solid)].filter((vertex) => ends.has(vertex))
        };
    }

    /** The vertices at an edge's start and end; none for a closed one. */
    ends(edge: number): number[] {
        const [start, end] = this.kernel.getEdgeVertexHandles(edge);
        return start === end ? [] : [start!, end!];
    }

    faceEdges(face: number): number[] {
        return [...this.kernel.getFaceEdges(face)];
    }

    /** A face's edges, a list for each loop around it. */
    faceLoops(face: number): number[][] {
        return [...this.kernel.getFaceWires(face)].map((wire) => [...this.kernel.getWireEdges(wire)]);
    }

    /** A copy of a shape, moved; its faces, edges and vertices are in the same order. */
    movedShape(shape: Shape, motion: Motion): Shape {
        const matrix = [...motion.linear.flatMap((row, i) => [...row, motion.translation[i]! * MM]), 0, 0, 0, 1];
        if (shape.solid !== undefined) return this.shapeOf(this.kernel.copyAndTransformSolid(shape.solid, matrix));
        const faces = shape.faces.map((face) => this.movedFace(face, motion, matrix));
        // A face's edges are its copy's, in order
        const edges = new Map(shape.faces.flatMap((face, i) => pairs(this.faceEdges(face), this.faceEdges(faces[i]!))));
        for (const edge of shape.edges) {
            if (edges.has(edge)) continue;
            const wire = this.kernel.makeWire([edge], false);
            const copy = this.kernel.copyWire(wire);
            this.kernel.transformWire(copy, matrix);
            edges.set(edge, this.kernel.getWireEdges(copy)[0]!);
        }
        const vertices = new Map([...edges].flatMap(([from, to]) => pairs(this.kernel.getEdgeVertexHandles(from), this.kernel.getEdgeVertexHandles(to))));
        return {
            faces,
            edges: shape.edges.map((edge) => edges.get(edge)!),
            vertices: shape.vertices.map((vertex) => vertices.get(vertex) ?? this.kernel.makeVertex(...millimeters(moved(motion, this.vertex(vertex)))))
        };
    }

    private movedFace(face: number, motion: Motion, matrix: number[]): number {
        const copy = this.moved(face, matrix);
        const sketched = this.regions.get(face);
        if (sketched !== undefined && isRigid(motion)) {
            const { origin, x, y } = sketched.frame;
            const [across, up] = [turned(motion, x), turned(motion, y)];
            this.regions.set(copy, { region: sketched.region, frame: { origin: moved(motion, origin), x: across, y: up, normal: cross(across, up) } });
        }
        return copy;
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

    line(start: Vec3, end: Vec3): number {
        return this.kernel.makeLineEdge(...millimeters(start), ...millimeters(end));
    }

    /** An edge as a piece in a plane's coordinates. */
    piece(edge: number, frame: Frame): Piece {
        const flat = (p: Vec3): Point => {
            const from = sub(p, frame.origin);
            if (Math.abs(dot(from, frame.normal)) * MM > TOUCHING) throw new Error("The edges aren't in one plane");
            return [dot(from, frame.x), dot(from, frame.y)];
        };
        const curve = this.edgeCurve(edge);
        if (curve.type === "line") return { kind: "line", start: flat(curve.start), end: flat(curve.end) };
        if (curve.type === "other") throw new Error("Only lines and arcs can be offset");
        if (norm(cross(curve.axis, frame.normal)) > SAME) throw new Error("The edges aren't in one plane");
        const start = flat(curve.start);
        const end = curve.sweep >= 2 * Math.PI - SAME ? start : flat(this.along(edge, 1).point);
        return { kind: "arc", start, end, center: flat(curve.center), radius: curve.radius, sweep: curve.sweep * Math.sign(dot(curve.axis, frame.normal)) };
    }

    /** Whether the middle of an edge is the middle of a piece in a plane. */
    isMiddle(edge: number, piece: Piece, frame: Frame): boolean {
        const [x, y] = pointAt(piece, 0.5);
        const middle = add(frame.origin, add(scale(frame.x, x), scale(frame.y, y)));
        return norm(sub(this.along(edge, 0.5).point, middle)) * MM < TOUCHING;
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

    /** A solid through faces in order, each edge of one going smoothly on to the next one's. */
    loft(faces: readonly number[]): number {
        return this.exactly("loft", () => this.kernel.loftSmooth([...faces]));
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

    private moved(face: number, matrix: number[]): number {
        const copy = this.kernel.copyFace(face);
        this.kernel.transformFace(copy, matrix);
        return copy;
    }

    /**
     * Solids united in as few booleans as it takes: those apart from each other are first joined into one without any.
     * (`fuseAll` alone unites in pairs, which leaves flat faces in pieces.)
     */
    private fused(solids: readonly number[]): number {
        const groups: { solids: number[]; boxes: Float64Array[] }[] = [];
        for (const solid of solids) {
            const box = this.kernel.boundingBox(solid);
            const apart = (other: Float64Array) => [0, 1, 2].some((i) => box[i]! > other[i + 3]! + TOUCHING || other[i]! > box[i + 3]! + TOUCHING);
            const group = groups.find(({ boxes }) => boxes.every(apart));
            if (group === undefined) groups.push({ solids: [solid], boxes: [box] });
            else {
                group.solids.push(solid);
                group.boxes.push(box);
            }
        }
        const joined = groups.map((group) => (group.solids.length === 1 ? group.solids[0]! : this.kernel.fuseAll(group.solids)));
        return this.exactly("union", () => joined.reduce((made, each) => this.kernel.fuseWithOptions(made, each, true)));
    }

    private joined(solids: number[]): number[] {
        if (solids.length < 2) return solids;
        return [...this.kernel.getSolidPieces(this.fused(solids))];
    }

    // Changing solids

    /** Rounds a solid's edges. */
    fillet(solid: number, edges: readonly number[], radius: number): number {
        return this.exactly("fillet", () => this.kernel.fillet(solid, [...edges], radius * MM));
    }

    /** Chamfers a solid's edges `width` along both faces, or along one and at `angle` to it. */
    chamfer(solid: number, edges: readonly number[], width: number, angle?: number): number {
        const cut = (some: readonly number[]) =>
            this.exactly("chamfer", () =>
                angle === undefined ? this.kernel.chamfer(solid, [...some], width * MM) : this.kernel.chamferDistanceAngle(solid, [...some], width * MM, angle)
            );
        try {
            return cut(edges);
        } catch (caught) {
            const holes = angle === undefined ? this.polygonHoles(solid, edges) : [];
            if (!holes.length) throw caught;
            const inHoles = new Set(holes.flatMap((hole) => hole.edges));
            const rest = edges.filter((edge) => !inHoles.has(edge));
            const over = width / 2;
            const tools = holes.map(({ corners, normal }) => {
                const profile = (offset: number, height: number) =>
                    this.kernel.makePolygon(corners.flatMap(({ point, out }) => millimeters(add(add(point, scale(out, offset)), scale(normal, height)))));
                return this.kernel.loft([profile(-over, -width - over), profile(width + over, over)]);
            });
            return this.cutAll(rest.length ? cut(rest) : solid, tools).solid;
        }
    }

    /**
     * The polygonal holes in a solid's flat faces, straight into it, whose edges on the face are all in `edges`: brepkit
     * can't chamfer around their corners. `normal` is out of the solid, and each corner has how far it moves as the
     * hole's sides move out by 1.
     */
    private polygonHoles(solid: number, edges: readonly number[]): { edges: number[]; normal: Vec3; corners: { point: Vec3; out: Vec3 }[] }[] {
        const around = this.edgeFaces(solid);
        const chosen = new Set(edges);
        const step = 1e-5;
        return this.shapeOf(solid).faces.flatMap((face) => {
            const surface = this.surface(face);
            if (surface.type !== "plane") return [];
            // A face's first loop is its outside
            return this.faceLoops(face).slice(1).flatMap((loop) => {
                if (loop.length < 3 || !loop.every((edge) => chosen.has(edge) && this.edgeType(edge) === "LINE")) return [];
                const { normal } = surface;
                const sides = loop.map((edge) => {
                    const ends = this.ends(edge);
                    const side = this.surface(around.get(edge)!.find((each) => each !== face)!);
                    if (side.type !== "plane" || Math.abs(dot(side.normal, normal)) > 1e-9) return { ends, into: undefined };
                    // A boss's sides face over the face, and a hole's away from it
                    const ahead = add(this.along(edge, 0.5).point, scale(side.normal, step));
                    return { ends, into: this.distance("FACE", face, ahead) < step / 10 ? undefined : side.normal };
                });
                if (sides.some(({ into }) => into === undefined)) return [];
                const corners = sides.map(({ ends, into }, i) => {
                    const next = sides[(i + 1) % sides.length]!;
                    const shared = ends.find((end) => next.ends.includes(end));
                    if (shared === undefined) return undefined;
                    const [a, b] = [scale(into!, -1), scale(next.into!, -1)];
                    return { point: this.vertex(shared), out: scale(add(a, b), 1 / (1 + dot(a, b))) };
                });
                return corners.every((corner) => corner !== undefined) ? [{ edges: loop, normal, corners }] : [];
            });
        });
    }

    /** A solid cut by a plane: the pieces its normal points to, and the ones behind it. Undefined when it's all on one side. */
    split(solid: number, origin: Vec3, normal: Vec3): { front: number[]; back: number[] } | undefined {
        const heights = [...this.kernel.getSolidFaces(solid)].flatMap((face) => this.faceTriangles(face).points.map((p) => dot(sub(p, origin), normal) * MM));
        if (heights.every((height) => height > -TOUCHING) || heights.every((height) => height < TOUCHING)) return undefined;
        const [front, back] = this.exactly("split", () => [...this.kernel.split(solid, ...millimeters(origin), ...normal)]).map((half) => this.pieces(half));
        return front?.length && back?.length ? { front, back } : undefined;
    }

    /** A solid with some of its faces moved `distance` out of it, and what each of its faces, edges and vertices was. */
    offsetFaces(solid: number, faces: readonly number[], distance: number): { shape: Shape; origins: Record<EntityKind, Map<number, number>> } {
        const brep = JSON.parse(this.kernel.toBrepJson(solid)) as Brep;
        const outward = (face: number, p: Vec3) => this.normal(face, scale(p, 1 / MM));
        const made = this.kernel.fromBREP(JSON.stringify(offsetFaces(brep, new Set(faces), distance * MM, outward)));
        const all = (of: number): Record<EntityKind, Uint32Array> => ({
            FACE: this.kernel.getSolidFaces(of),
            EDGE: this.kernel.getSolidEdges(of),
            VERTEX: this.kernel.getSolidVertices(of)
        });
        const [before, after] = [all(solid), all(made)];
        const origins = {
            FACE: new Map(pairs(after.FACE, before.FACE)),
            EDGE: new Map(pairs(after.EDGE, before.EDGE)),
            VERTEX: new Map(pairs(after.VERTEX, before.VERTEX))
        };
        const moving = new Set(faces);
        // Those around the faces that moved, and those that go on from them
        const corners = new Set([...after.FACE].filter((face) => moving.has(origins.FACE.get(face)!)).flatMap((face) => [...this.kernel.getFaceVertices(face)]));
        const changed = [...after.EDGE].filter((edge) => [...this.kernel.getEdgeVertexHandles(edge)].some((vertex) => corners.has(vertex)));
        if (this.kernel.validateSolid(made) > 0 || !this.isClear(made, changed)) {
            throw new OffsetError("The offset is too large: its faces would run into others");
        }
        return { shape: this.shapeOf(made), origins };
    }

    /** A solid with faces leaned in by `angle` along `pull`, turned about where the plane through `neutral` across it meets them. */
    drafted(solid: number, faces: readonly number[], pull: Vec3, neutral: Vec3, angle: number): Shape {
        const made = this.exactly("draft", () => this.kernel.draft(solid, [...faces], ...pull, ...millimeters(neutral), (angle * 180) / Math.PI));
        this.kernel.convertToElementary(made);
        return this.shapeOf(made);
    }

    /** Whether some of a solid's edges bound its flat faces without crossing, and don't go through any other face. */
    private isClear(solid: number, edges: readonly number[]): boolean {
        const faces = [...this.kernel.getSolidFaces(solid)].map((face) => ({ face, ends: new Set(this.kernel.getFaceVertices(face)), edges: new Set(this.faceEdges(face)) }));
        for (const { face, edges: own } of faces) {
            const surface = this.surface(face);
            if (surface.type !== "plane" || !edges.some((edge) => own.has(edge))) continue;
            const x = perpendicular(surface.normal);
            const frame: Frame = { origin: surface.origin, x, y: cross(surface.normal, x), normal: surface.normal };
            if (!boundFace(this.faceLoops(face).map((loop) => loop.map((edge) => this.outline(edge, frame))))) return false;
        }
        const boxes = lazily((face: number) => boxAround(this.faceTriangles(face).points));
        for (const edge of edges) {
            const curve = this.edgeCurve(edge);
            if (curve.type !== "line") continue;
            const around = boxAround([curve.start, curve.end]);
            const length = norm(sub(curve.end, curve.start));
            const [start, end] = this.kernel.getEdgeVertexHandles(edge) as unknown as [number, number];
            for (const { face, ends } of faces) {
                if (ends.has(start) || ends.has(end) || !overlap(around, boxes(face))) continue;
                if (this.crossings(face, [curve.start, curve.direction]).some((t) => t > 0 && t < length)) return false;
            }
        }
        return true;
    }

    /** An edge in a plane as a piece: one that's neither a line nor an arc by points along it. */
    private outline(edge: number, frame: Frame): Piece {
        if (this.edgeCurve(edge).type !== "other") return this.piece(edge, frame);
        const points = this.samples(edge, 64).map((p): Point => [dot(sub(p, frame.origin), frame.x), dot(sub(p, frame.origin), frame.y)]);
        return { kind: "spline", start: points[0]!, end: points.at(-1)!, points };
    }

    /** The separate solids a solid is made of. */
    pieces(solid: number): number[] {
        return this.kernel.getSolidFaces(solid).length ? [...this.kernel.getSolidPieces(solid)] : [];
    }

    /** A boolean's result, and the face of `a` or `b` each of its faces is (a piece of). */
    boolean(kind: BooleanKind, a: number, b: number): { solid: number; origins: Map<number, number> } {
        const seated = kind === "UNION" ? (this.seated(a, b) ?? this.seated(b, a)) : undefined;
        if (seated !== undefined) return seated;
        // Simplified, as it otherwise leaves faces cut where the other solid's planes would cross them. It reports what
        // each face came from only when it isn't, so that's found from where the faces are.
        const solid = this.turning(a, b, (a, b) =>
            this.exactly(kind.toLowerCase(), () => {
                if (kind === "UNION") return this.kernel.fuseWithOptions(a, b, true);
                return kind === "SUBTRACTION" ? this.kernel.cutWithOptions(a, b, true) : this.kernel.intersectWithOptions(a, b, true);
            })
        );
        return { solid, origins: this.origins(solid, [a, b]) };
    }

    /**
     * The union of a solid and one it sits on, where all that touches is one flat face, of many edges, inside a flat face
     * of the other: they join through it, which leaves its outline as a hole in the other's. Undefined for any others.
     * brepkit tries each face of a gear or pulley on each, which is slow, and at some tooth counts fails.
     */
    private seated(solid: number, on: number): { solid: number; origins: Map<number, number> } | undefined {
        const seat = [...this.kernel.getSolidFaces(solid)].flatMap((face) => {
            const surface = this.surface(face);
            if (surface.type !== "plane" || this.faceEdges(face).length < MANY_EDGES || this.faceLoops(face).length > 1) return [];
            const beneath = [...this.kernel.getSolidFaces(on)].filter((other) => {
                const plane = this.surface(other);
                return (
                    plane.type === "plane" &&
                    dot(plane.normal, surface.normal) < -1 + 1e-12 &&
                    Math.abs(dot(sub(plane.origin, surface.origin), surface.normal)) * MM < TOUCHING
                );
            });
            return beneath.length === 1 && this.faceLoops(beneath[0]!).length === 1 ? [{ face, surface, beneath: beneath[0]! }] : [];
        })[0];
        if (seat === undefined) return undefined;
        const { face, surface, beneath } = seat;
        const { origin, normal } = surface;
        // Everything else of each is on its own side of the face, or meets it at the face's edges
        const clear = (of: number, contact: number, side: number) => {
            const corners = new Set(this.kernel.getFaceVertices(contact));
            return [...this.kernel.getSolidFaces(of)].every((each) => {
                if (each === contact) return true;
                const beside = [...this.kernel.getFaceVertices(each)].some((vertex) => corners.has(vertex));
                return this.faceTriangles(each).points.every((p) => dot(sub(p, origin), normal) * side * MM > (beside ? -TOUCHING : TOUCHING));
            });
        };
        if (!clear(solid, face, -1) || !clear(on, beneath, 1)) return undefined;
        const x = perpendicular(normal);
        const frame: Frame = { origin, x, y: cross(normal, x), normal };
        const outlines = [beneath, face].map((each) => this.faceLoops(each)[0]!.map((edge) => this.outline(edge, frame)));
        if (!boundFace(outlines)) return undefined;

        const breps = [solid, on].map((each) => JSON.parse(this.kernel.toBrepJson(each)) as Brep) as [Brep, Brep];
        const indexes = [[...this.kernel.getSolidFaces(solid)].indexOf(face), [...this.kernel.getSolidFaces(on)].indexOf(beneath)] as const;
        const made = this.kernel.fromBREP(JSON.stringify(joinedThrough(...breps, ...indexes)));
        if (this.kernel.validateSolid(made) > 0) return undefined;
        const from = [...[...this.kernel.getSolidFaces(solid)].filter((each) => each !== face), ...this.kernel.getSolidFaces(on)];
        return { solid: made, origins: new Map([...this.kernel.getSolidFaces(made)].map((each, i) => [each, from[i]!])) };
    }

    /** Every one of some solids united at once, and what each of its faces came from, as `boolean`'s. */
    uniteAll(solids: readonly number[]): { solid: number; origins: Map<number, number> } {
        const solid = this.fused(solids);
        return { solid, origins: this.origins(solid, solids) };
    }

    /** A solid with every one of `tools` cut out of it at once, and what each of its faces came from, as `boolean`'s. */
    cutAll(solid: number, tools: readonly number[]): { solid: number; origins: Map<number, number> } {
        const holes = this.punched(solid, tools);
        const [from, left] = [holes?.solid ?? solid, holes?.left ?? tools];
        if (holes !== undefined && left.length === 0) return holes;
        const cut = this.exactly("subtraction", () => this.kernel.compoundCut(from, [...left]));
        const origins = this.origins(cut, [from, ...left]);
        if (holes !== undefined) for (const [face, origin] of origins) origins.set(face, holes.origins.get(origin) ?? origin);
        return { solid: cut, origins };
    }

    /** A solid with those of `tools` cut that are holes straight through its flat faces, and the tools that are left. */
    private punched(solid: number, tools: readonly number[]): { solid: number; origins: Map<number, number>; left: number[] } | undefined {
        const drills = tools.flatMap((tool) => this.drillOf(tool) ?? []);
        if (drills.length < FEWEST_PUNCHED) return undefined;
        const found = punched(JSON.parse(this.kernel.toBrepJson(solid)) as Brep, drills);
        if (found === undefined) return undefined;
        const made = this.kernel.fromBREP(JSON.stringify(found.brep));
        if (this.kernel.validateSolid(made) > 0) return undefined;
        const from = [...this.kernel.getSolidFaces(solid), ...found.rounds.map((drill) => drills[drill]!.face)];
        const left = new Set(found.left.map((drill) => drills[drill]!.tool));
        const known = new Set(drills.map(({ tool }) => tool));
        return {
            solid: made,
            origins: new Map(pairs(this.kernel.getSolidFaces(made), from)),
            left: tools.filter((tool) => left.has(tool) || !known.has(tool))
        };
    }

    /** What a whole cylinder takes as it's cut out, in millimeters, with its round face. Undefined for any other solid. */
    private drillOf(tool: number): (Drill & { tool: number; face: number }) | undefined {
        const faces = [...this.kernel.getSolidFaces(tool)];
        if (faces.length !== 3) return undefined;
        const surfaces = faces.map((face) => this.unsided(face));
        const round = surfaces.findIndex(({ type }) => type === "cylinder");
        const surface = surfaces[round];
        if (surface?.type !== "cylinder") return undefined;
        const { axis, radius } = surface;
        const ends = surfaces.flatMap((each) => (each.type === "plane" && norm(cross(each.normal, axis)) < SAME ? [dot(sub(each.origin, surface.origin), axis) * MM] : []));
        if (ends.length !== 2) return undefined;
        const seam = millimeters(this.vertex(this.kernel.getFaceVertices(faces[round]!)[0]!));
        return { tool, face: faces[round]!, origin: millimeters(surface.origin), axis, radius: radius * MM, seam, from: Math.min(...ends), to: Math.max(...ends) };
    }

    /** The face of the solids `from` each of a solid's faces is (a piece of), where it's one of theirs. */
    origins(solid: number, from: readonly number[]): Map<number, number> {
        const inputs = from.flatMap((each) => [...this.kernel.getSolidFaces(each)]).map((face) => ({ face, surface: this.unsided(face) }));
        const middles = lazily((face) => [...this.kernel.getFaceEdges(face)].map((edge) => this.middle(edge)));
        const origins = new Map<number, number>();
        for (const face of this.kernel.getSolidFaces(solid)) {
            const surface = this.unsided(face);
            const same = inputs.filter((input) => isSameSurface(input.surface, surface));
            if (same.length < 2 && surface.type !== "other") {
                if (same.length) origins.set(face, same[0]!.face);
                continue;
            }
            // Of faces on the same surface, the one its edges are on
            const points = middles(face);
            let most = 0;
            for (const input of same) {
                // Most of its edges are still the face's own, which is far quicker to tell than how far each is from it
                const own = new Set(middles(input.face).map(placeOf));
                let hits = 0;
                points.every((p, i) => {
                    if (own.has(placeOf(p)) || this.distance("FACE", input.face, p) * MM < TOUCHING) hits++;
                    return hits + points.length - 1 - i > most;
                });
                if (hits > most) {
                    most = hits;
                    origins.set(face, input.face);
                }
                if (hits === points.length) break;
            }
        }
        return origins;
    }

    /**
     * What `build` makes of two solids, or, where it fails, of the two turned together, turned back: whether brepkit finds
     * where a plane crosses a cone, as a bevel gear's teeth do, depends on which way they face.
     */
    private turning(a: number, b: number, build: (a: number, b: number) => number): number {
        const turned = (solid: number, angle: number) => this.kernel.copyAndTransformSolid(solid, rotation([0, 0, 0], [0, 0, 1], angle));
        try {
            return build(a, b);
        } catch (error) {
            if (![a, b].some((solid) => [...this.kernel.getSolidFaces(solid)].some((face) => this.kernel.getSurfaceType(face) === "cone"))) throw error;
            for (let i = 1; i <= TURNS; i++) {
                try {
                    return turned(build(turned(a, i * TURN), turned(b, i * TURN)), -i * TURN);
                } catch {
                    continue;
                }
            }
            throw error;
        }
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
        let found = this.surfaces.get(face);
        if (found === undefined) {
            found = this.readSurface(face);
            this.surfaces.set(face, found);
        }
        return found;
    }

    /** As `surface`, but a plane's normal can be either way, as finding which takes far longer. */
    unsided(face: number): Surface {
        const known = this.surfaces.get(face) ?? this.sideless.get(face);
        if (known !== undefined) return known;
        if (this.kernel.getSurfaceType(face) !== "plane") return this.surface(face);
        const normal = unit([...this.kernel.getFaceNormal(face)] as Vec3);
        const found: Surface = { type: "plane", origin: this.cornersMiddle(face), normal };
        this.sideless.set(face, found);
        return found;
    }

    private cornersMiddle(face: number): Vec3 {
        const corners = [...this.kernel.getFaceVertices(face)].map((each) => this.vertex(each));
        return scale(corners.reduce(add), 1 / corners.length);
    }

    private readSurface(face: number): Surface {
        const params = JSON.parse(this.kernel.getAnalyticSurfaceParams(face)) as { type: string; [key: string]: unknown };
        const direction = (key: string): Vec3 => unit(params[key] as Vec3);
        const point = (key: string): Vec3 => meters(params[key] as Vec3);
        const length = (key: string): number => (params[key] as number) / MM;
        switch (params.type) {
            case "plane": {
                const middle = this.cornersMiddle(face);
                // brepkit's own is into the solid on a face made by a cut
                const normal = unit([...this.kernel.getFaceNormal(face)] as Vec3);
                return { type: "plane", origin: middle, normal: this.winding(face, () => normal) >= 0 ? normal : scale(normal, -1) };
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

    edgeCurve(edge: number): EdgeCurve {
        const type = this.kernel.getEdgeCurveType(edge);
        if (type === "LINE") {
            const ends = this.kernel.getEdgeVertices(edge);
            const [start, end] = [meters(ends), meters(ends, 3)];
            return { type: "line", start, end, direction: unit(sub(end, start)) };
        }
        if (type !== "CIRCLE") return { type: "other" };
        const [from, to] = this.kernel.getEdgeCurveParameters(edge) as unknown as [number, number];
        const sweep = Math.abs(to - from);
        // Its circle, from an arc of it that's wide enough to find it by
        const wide = Math.min(sweep, (2 * Math.PI) / 3);
        const at = (angle: number) => meters(this.kernel.evaluateEdgeCurve(edge, from + (Math.sign(to - from) * angle)));
        const [start, middle, end] = [at(0), at(wide / 2), at(wide)];
        const chord = sub(end, start);
        const radius = norm(chord) / (2 * Math.sin(wide / 2));
        const out = unit(sub(middle, scale(add(start, end), 0.5)));
        return { type: "circle", center: sub(middle, scale(out, radius)), axis: unit(cross(out, chord)), radius, start, sweep };
    }

    /** The point `t` (0 to 1) of an edge's length along it, and the direction it's going. */
    along(edge: number, t: number): { point: Vec3; direction: Vec3 } {
        const curve = this.edgeCurve(edge);
        if (curve.type === "line") return { point: add(curve.start, scale(sub(curve.end, curve.start), t)), direction: curve.direction };
        if (curve.type === "circle") {
            const point = rotated(curve.start, [curve.center, curve.axis], curve.sweep * t);
            return { point, direction: unit(cross(curve.axis, sub(point, curve.center))) };
        }
        const [from, to] = this.kernel.getEdgeCurveParameters(edge) as unknown as [number, number];
        const at = (parameter: number) => meters(this.kernel.evaluateEdgeCurve(edge, parameter));
        const count = 512;
        const lengths = [0];
        let last = at(from);
        for (let i = 1; i <= count; i++) {
            const next = at(from + ((to - from) * i) / count);
            lengths.push(lengths[i - 1]! + norm(sub(next, last)));
            last = next;
        }
        const wanted = Math.max(0, Math.min(1, t)) * lengths[count]!;
        const i = Math.max(1, lengths.findIndex((length) => length >= wanted));
        const within = (wanted - lengths[i - 1]!) / (lengths[i]! - lengths[i - 1]! || 1);
        const parameter = from + ((to - from) * (i - 1 + within)) / count;
        const step = (to - from) * 1e-6;
        const [before, after] = [Math.max(Math.min(from, to), parameter - step), Math.min(Math.max(from, to), parameter + step)];
        return { point: at(parameter), direction: scale(unit(sub(at(after), at(before))), Math.sign(to - from)) };
    }

    length(edge: number): number {
        const curve = this.edgeCurve(edge);
        if (curve.type === "line") return norm(sub(curve.end, curve.start));
        return curve.type === "circle" ? curve.radius * curve.sweep : this.kernel.edgeLength(edge) / MM;
    }

    area(face: number): number {
        return this.kernel.faceArea(face, MASS_DEFLECTION) / MM ** 2;
    }

    /** The unit normal out of a face's solid at a point on it. */
    normal(face: number, p: Vec3): Vec3 {
        const surface = this.surface(face);
        if (surface.type === "plane") return surface.normal;
        const found = this.normalAt(face, surface, p);
        return this.facesOut(face, surface) ? found : scale(found, -1);
    }

    /** Whether a round face's solid is inside it (a shaft's, not a hole's), as its triangles are wound. */
    private facesOut(face: number, surface: Surface): boolean {
        let found = this.outward.get(face);
        if (found === undefined) {
            found = this.winding(face, (p) => this.normalAt(face, surface, p)) >= 0;
            this.outward.set(face, found);
        }
        return found;
    }

    /** How far a face's triangles, wound around the way out of its solid, face along a normal: negative if against it. */
    private winding(face: number, normal: (p: Vec3) => Vec3): number {
        const mesh = this.kernel.tessellateFace(face, MASS_DEFLECTION, 0.2);
        const { positions, indices } = mesh;
        mesh.free();
        return windingOf(positions.map((each) => each / MM), indices, normal);
    }

    /** The nearest point of a face, edge or vertex. */
    nearest(kind: EntityKind, handle: number, point: Vec3): Vec3 {
        if (kind === "VERTEX") return this.vertex(handle);
        const curve = kind === "EDGE" ? this.edgeCurve(handle) : undefined;
        if (curve?.type === "circle") return nearestOnArc(curve, point);
        const p = millimeters(point);
        const [, x, y, z] = kind === "FACE" ? this.kernel.pointToFaceDistance(...p, handle) : this.kernel.pointToEdgeDistance(...p, handle);
        return meters([x!, y!, z!]);
    }

    /** Where a line meets a face, as distances along it from its origin. */
    crossings(face: number, [origin, direction]: readonly [Vec3, Vec3]): number[] {
        const { points, triangles } = this.faceTriangles(face);
        const surface = this.surface(face);
        const onPlane = (point: Vec3, normal: Vec3): number | undefined => {
            const slope = dot(normal, direction);
            return Math.abs(slope) < SAME ? undefined : dot(sub(point, origin), normal) / slope;
        };
        const at = (t: number) => add(origin, scale(direction, t));
        const starts =
            surface.type === "plane"
                ? [onPlane(surface.origin, surface.normal)]
                : triangles.map((corners) => {
                      const [a, b, c] = corners.map((corner) => points[corner]!) as [Vec3, Vec3, Vec3];
                      const normal = cross(sub(b, a), sub(c, a));
                      if (norm(normal) === 0) return undefined;
                      const t = onPlane(a, unit(normal));
                      if (t === undefined) return undefined;
                      const sides = [[a, b], [b, c], [c, a]].map(([from, to]) => dot(cross(sub(to!, from!), sub(at(t), from!)), normal) / dot(normal, normal));
                      return Math.min(...sides) > -0.05 ? t : undefined;
                  });
        const found: number[] = [];
        for (const start of starts) {
            let t = start;
            // From a triangle to the surface: where the line meets the plane touching it at the nearest point
            for (let i = 0; surface.type !== "plane" && t !== undefined && i < 20; i++) {
                const near = this.nearest("FACE", face, at(t));
                if (norm(sub(near, at(t))) < 1e-10) break;
                t = onPlane(near, this.normal(face, near));
            }
            if (t === undefined || this.distance("FACE", face, at(t)) > 1e-8) continue;
            if (!found.some((each) => Math.abs(each - t!) < 1e-8)) found.push(t);
        }
        return found;
    }

    /** Points on a face, close enough together to find its extent and middle by, and its triangles between them. */
    faceTriangles(face: number): { points: Vec3[]; triangles: [number, number, number][] } {
        const mesh = this.kernel.tessellateFace(face, MASS_DEFLECTION, 0.05);
        const { positions, indices } = mesh;
        mesh.free();
        return {
            points: Array.from({ length: positions.length / 3 }, (_, i) => meters(positions, i * 3)),
            triangles: Array.from({ length: indices.length / 3 }, (_, i) => [indices[i * 3]!, indices[i * 3 + 1]!, indices[i * 3 + 2]!])
        };
    }

    /** Whether a face is on the plane through `origin`, whichever way it faces. */
    isOnPlane(face: number, origin: Vec3, normal: Vec3): boolean {
        if (this.kernel.getSurfaceType(face) !== "plane") return false;
        if (norm(cross(this.kernel.getFaceNormal(face) as unknown as Vec3, normal)) > SAME) return false;
        return Math.abs(dot(sub(this.vertex(this.kernel.getFaceVertices(face)[0]!), origin), normal)) * MM < SAME * 10;
    }

    /** How far a point is from a face, edge or vertex. */
    distance(kind: EntityKind, handle: number, point: Vec3): number {
        if (kind === "VERTEX") return norm(sub(this.vertex(handle), point));
        // brepkit measures some arcs to an end of theirs, from a point on them
        if (kind === "EDGE" && this.edgeCurve(handle).type === "circle") return norm(sub(this.nearest(kind, handle, point), point));
        const p = millimeters(point);
        return (kind === "FACE" ? this.kernel.pointToFaceDistance(...p, handle) : this.kernel.pointToEdgeDistance(...p, handle))[0]! / MM;
    }

    /** Whether a point is in a solid, or on it to within `tolerance`. */
    holds(solid: number, point: Vec3, tolerance: number): boolean {
        return this.kernel.classifyPoint(solid, ...millimeters(point), tolerance * MM) !== "outside";
    }

    /** How two solids touch: one overlapping the other, or only against it. */
    clash(a: number, b: number, tolerance: number): "INTERFERE" | "ABUT_NO_CLASS" | undefined {
        if (this.kernel.solidToSolidDistance(a, b)[0]! / MM > tolerance) return undefined;
        const shared = this.exactly("intersection", () => this.kernel.intersectWithOptions(a, b, true));
        return this.pieces(shared).length ? "INTERFERE" : "ABUT_NO_CLASS";
    }

    /** Its center is only found once it's asked for, as that takes as long again. */
    volume(solid: number): { volume: number; readonly center: Vec3 } {
        const { kernel } = this;
        return {
            volume: kernel.volume(solid, MASS_DEFLECTION) / MM ** 3,
            get center() {
                return meters(kernel.centerOfMass(solid, MASS_DEFLECTION));
            }
        };
    }

    /** The axis-aligned bounds of solids. */
    bounds(solids: readonly number[]): [Vec3, Vec3] {
        return boxAround(solids.flatMap((solid) => this.box(solid)));
    }

    private box(solid: number): Box {
        const found = this.kernel.boundingBox(solid);
        const box: Box = [meters(found), meters(found, 3)];
        const faces = [...this.kernel.getSolidFaces(solid)];
        if (!faces.some((face) => this.unsided(face).type === "other")) return box;
        // brepkit's goes around all of a freeform surface, however much of it the face is trimmed to
        const drawn = boxAround(faces.flatMap((face) => this.faceTriangles(face).points));
        const side = (at: 0 | 1) => box[at].map((value, i) => (Math.abs(value - drawn[at][i]!) * MM > 2 * MASS_DEFLECTION ? drawn[at][i]! : value)) as Vec3;
        return [side(0), side(1)];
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
            const faceMesh = {
                positions: Float64Array.from(kept.flatMap((index) => meters(positions, index * 3))),
                normals: Float32Array.from(kept.flatMap((index) => [...normals.subarray(index * 3, index * 3 + 3)])),
                indices: each
            };
            found.set(face, faceMesh);
            this.keepSide(face, faceMesh);
        });
        return found;
    }

    /** Remembers which way a flat face's solid is from its triangles, which it's otherwise drawn again to find. */
    private keepSide(face: number, { positions, indices }: FaceMesh): void {
        if (this.surfaces.has(face) || !indices.length || this.kernel.getSurfaceType(face) !== "plane") return;
        const plane = this.unsided(face);
        if (plane.type !== "plane") return;
        this.surfaces.set(face, { ...plane, normal: windingOf(positions, indices, () => plane.normal) >= 0 ? plane.normal : scale(plane.normal, -1) });
    }

    /** Points along an edge, within `deflection` of it and turning at most `angle` from one to the next. */
    polyline(edge: number, deflection: number, angle: number): Vec3[] {
        if (this.kernel.getEdgeCurveType(edge) === "LINE") {
            const ends = this.kernel.getEdgeVertices(edge);
            return [meters(ends), meters(ends, 3)];
        }
        const rough = this.samples(edge, 32);
        const steps = rough.slice(1).map((p, i) => sub(p, rough[i]!));
        const length = steps.reduce((total, step) => total + norm(step), 0);
        if (length === 0) return [];
        const turned = steps.slice(1).reduce((total, step, i) => total + angleBetween(step, steps[i]!), 0) || 1e-9;
        const radius = length / turned;
        // None at all, for a straight spline
        const widest = 2 * Math.acos(Math.max(-1, 1 - deflection / radius)) || angle;
        return this.samples(edge, Math.max(2, Math.ceil(turned / Math.min(angle, widest))));
    }

    private samples(edge: number, count: number): Vec3[] {
        const [from, to] = this.kernel.getEdgeCurveParameters(edge) as unknown as [number, number];
        return Array.from({ length: count + 1 }, (_, i) => meters(this.kernel.evaluateEdgeCurve(edge, from + ((to - from) * i) / count)));
    }

    /** A point halfway along an edge. */
    middle(edge: number): Vec3 {
        return this.samples(edge, 2)[1]!;
    }

    /** Whether two faces meet at an edge without a crease. */
    isSmooth(edge: number, a: number, b: number): boolean {
        const [first, second] = [this.surface(a), this.surface(b)];
        return this.samples(edge, 4)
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

    /** The solids in a STEP file. */
    fromStep(text: string): number[] {
        return [...this.kernel.importStep(new TextEncoder().encode(text))];
    }

    /** A solid as a STEP file's text, in millimeters, its faces in `shapeOf`'s order. */
    step(solid: number): string {
        return new TextDecoder().decode(this.kernel.exportStep(solid));
    }
}

type Box = [Vec3, Vec3];

function boxAround(points: readonly Vec3[]): Box {
    const corner = (pick: (a: number, b: number) => number) => points.reduce((a, b) => [pick(a[0], b[0]), pick(a[1], b[1]), pick(a[2], b[2])]);
    return [corner(Math.min), corner(Math.max)];
}

function overlap(a: Box, b: Box): boolean {
    return [0, 1, 2].every((i) => (a[0][i]! - b[1][i]!) * MM < TOUCHING && (b[0][i]! - a[1][i]!) * MM < TOUCHING);
}

/** `find`, called once for each key. */
function lazily<T>(find: (key: number) => T): (key: number) => T {
    const found = new Map<number, T>();
    return (key) => {
        if (!found.has(key)) found.set(key, find(key));
        return found.get(key)!;
    };
}

function pairs(from: ArrayLike<number>, to: ArrayLike<number>): [number, number][] {
    if (from.length !== to.length) throw new Error("A copied shape came out different");
    return Array.from(from, (each, i) => [each, to[i]!]);
}

/** Whether a motion only turns and moves, neither mirroring nor scaling. */
export function isRigid({ linear: [x, y, z] }: Motion): boolean {
    const near = (a: number, b: number) => Math.abs(a - b) < SAME;
    return [x, y, z].every((row) => near(norm(row), 1)) && near(dot(cross(x, y), z), 1);
}

/** The same for points within a rounding error of each other, nearly always. */
function placeOf(p: Vec3): string {
    return p.map((value) => Math.round((value * MM) / SAME)).join();
}

function near(p: Vec3, q: Vec3): boolean {
    return norm(sub(p, q)) * MM < TOUCHING;
}

function equal(x: number, y: number): boolean {
    return Math.abs(x - y) * MM < TOUCHING;
}

function parallel(x: Vec3, y: Vec3): boolean {
    return norm(cross(x, y)) < SAME;
}

/** Whether two surfaces are the same one, whichever way their faces face. */
function isSameSurface(a: Surface, b: Surface): boolean {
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
