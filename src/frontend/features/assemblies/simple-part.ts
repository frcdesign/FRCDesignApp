/** Parts as low detail draws them: nearly the same shape and edges in far fewer triangles and lines, with no decals. */
import {
    BufferAttribute,
    BufferGeometry,
    Color,
    Group,
    type Intersection,
    LineBasicMaterial,
    LineSegments,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    type Raycaster,
    SRGBColorSpace
} from "three";
import type { MeshoptSimplifier } from "meshoptimizer/simplifier";
import {
    type DrawnMesh,
    EDGE_COLOR,
    faceGeometry,
    floatsOf
} from "../generated-parts/part-object";

export type Simplifier = typeof MeshoptSimplifier;

/** The furthest a surface goes from where it was, in meters. */
const MOST_OFF = 5e-4;
/** That for a small part, as a share of how far across it is. */
const MOST_SHARE = 0.02;
/** The furthest an edge does, which is seen more easily than a surface. */
const MOST_EDGE_OFF = 2e-4;
/**
 * Keeps edges in front of faces that are each as far off as they can be: as many of the steps that depth is measured in
 * as are in a millimeter.
 */
const BEHIND_SIMPLE_EDGES = {
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 420
};
/** What a vertex keeps besides its place: a red, green, blue and opacity. */
const COLOR_SIZE = 4;

let loading: Promise<Simplifier | undefined> | undefined;

/** Undefined where it can't run, and parts are then drawn as they are. */
export function loadSimplifier(): Promise<Simplifier | undefined> {
    loading ??= import("meshoptimizer/simplifier")
        .then(async ({ MeshoptSimplifier: simplifier }) => {
            await simplifier.ready;
            return simplifier;
        })
        .catch((error: unknown) => {
            console.error("Couldn't simplify parts", error);
            return undefined;
        });
    return loading;
}

/** A part's faces as they really are, for what's clicked and measured to be exact. */
interface Exact {
    mesh: DrawnMesh;
    /** Each face's shape, made once it's needed, and how many triangles come before it. */
    faces: () => { geometry: BufferGeometry; before: number }[];
}

const probe = new Mesh<BufferGeometry, MeshBasicMaterial>(
    undefined,
    new MeshBasicMaterial()
);

/** Drawn simply, but hit where the part really is. */
export class SimpleMesh extends Mesh<BufferGeometry, MeshStandardMaterial> {
    exact!: Exact;
    /** Which of the part's colors it draws. */
    colors: readonly number[] = [];

    override copy(source: this, recursive?: boolean): this {
        super.copy(source, recursive);
        this.exact = source.exact;
        this.colors = source.colors;
        return this;
    }

    /** A hit's `faceIndex` counts through all of the part's own triangles. */
    override raycast(raycaster: Raycaster, hits: Intersection[]): void {
        const { geometry } = this;
        geometry.computeBoundingSphere();
        const around = geometry.boundingSphere!.clone();
        around.radius += MOST_OFF;
        around.applyMatrix4(this.matrixWorld);
        if (!raycaster.ray.intersectsSphere(around)) return;
        const faces = this.exact.faces();
        probe.matrixWorld.copy(this.matrixWorld);
        for (const color of this.colors) {
            const { geometry, before } = faces[color];
            const found: Intersection[] = [];
            probe.geometry = geometry;
            probe.raycast(raycaster, found);
            for (const hit of found) {
                hit.object = this;
                hit.faceIndex = (hit.faceIndex ?? 0) + before;
                hits.push(hit);
            }
        }
    }
}

/** What each of a part's colors was simplified to, since an article draws the same parts again each time they're scrolled to. */
const known = new WeakMap<DrawnMesh, (BufferGeometry | undefined)[]>();
const knownEdges = new WeakMap<DrawnMesh, BufferAttribute>();

/** A part drawn simply. What's see-through is apart from the rest, as it's drawn after it. */
export function buildSimplePart(
    mesh: DrawnMesh,
    simplifier: Simplifier
): Group {
    let faces: ReturnType<Exact["faces"]> | undefined;
    const exact: Exact = {
        mesh,
        faces: () => {
            let before = 0;
            faces ??= mesh.primitives.map((primitive) => {
                const face = { geometry: faceGeometry(primitive), before };
                before += face.geometry.index!.count / 3;
                return face;
            });
            return faces;
        }
    };
    const isClear = ({ color: [, , , opacity = 1] }: Colored) => opacity < 1;
    const part = new Group();
    const shapes = known.get(mesh) ?? [];
    known.set(mesh, shapes);
    for (const isSeeThrough of [false, true]) {
        const colors = mesh.primitives.flatMap((primitive, i) =>
            isClear(primitive) === isSeeThrough ? [i] : []
        );
        const place = Number(isSeeThrough);
        if (!(place in shapes)) {
            shapes[place] = simplified(
                colors.map((i) => mesh.primitives[i]),
                simplifier
            );
        }
        // Its own, since it's disposed of with the part. The numbers in it are shared
        const geometry = shapes[place] && sharing(shapes[place]);
        if (!geometry) continue;
        const drawn = new SimpleMesh(
            geometry,
            new MeshStandardMaterial({
                vertexColors: true,
                metalness: mesh.metallic * 0.8,
                roughness: 0.42,
                transparent: isSeeThrough,
                depthWrite: !isSeeThrough,
                ...BEHIND_SIMPLE_EDGES
            })
        );
        drawn.exact = exact;
        drawn.colors = colors;
        part.add(drawn);
    }
    const edges =
        knownEdges.get(mesh) ??
        new BufferAttribute(simpleEdges(floatsOf(mesh.edges)), 3);
    knownEdges.set(mesh, edges);
    if (edges.count > 0) {
        part.add(
            new LineSegments(
                new BufferGeometry().setAttribute("position", edges),
                new LineBasicMaterial({ color: EDGE_COLOR })
            )
        );
    }
    return part;
}

/** Edges in fewer pieces. Both are two points to a piece, and a curve's pieces come one after another. */
function simpleEdges(edges: Float32Array): Float32Array<ArrayBuffer> {
    const pieces = new Float32Array(edges.length);
    let size = 0;
    const isJoined = (piece: number) => {
        const at = piece * 6;
        return (
            edges[at] === edges[at - 3] &&
            edges[at + 1] === edges[at - 2] &&
            edges[at + 2] === edges[at - 1]
        );
    };
    /** How far a point is from the line between two others, squared. */
    const offAt = (point: number, from: number, to: number) => {
        const x = edges[to] - edges[from];
        const y = edges[to + 1] - edges[from + 1];
        const z = edges[to + 2] - edges[from + 2];
        const a = edges[point] - edges[from];
        const b = edges[point + 1] - edges[from + 1];
        const c = edges[point + 2] - edges[from + 2];
        const length = x * x + y * y + z * z;
        const along = length ? (a * x + b * y + c * z) / length : 0;
        const part = Math.max(0, Math.min(1, along));
        return (a - part * x) ** 2 + (b - part * y) ** 2 + (c - part * z) ** 2;
    };
    const count = edges.length / 6;
    for (let first = 0, next; first < count; first = next) {
        next = first + 1;
        while (next < count && isJoined(next)) next++;
        // Halved at whatever is furthest off, until nothing is too far
        const spans: [number, number][] = [[first, next]];
        while (spans.length) {
            const [start, end] = spans.pop()!;
            const [from, to] = [start * 6, end * 6 - 3];
            let furthest = MOST_EDGE_OFF ** 2;
            let split: number | undefined;
            for (let piece = start + 1; piece < end; piece++) {
                const off = offAt(piece * 6, from, to);
                if (off > furthest) [furthest, split] = [off, piece];
            }
            if (split !== undefined) {
                spans.push([split, end], [start, split]);
                continue;
            }
            for (let i = 0; i < 3; i++) {
                pieces[size + i] = edges[from + i];
                pieces[size + 3 + i] = edges[to + i];
            }
            size += 6;
        }
    }
    return pieces.slice(0, size);
}

function sharing({ attributes, index }: BufferGeometry): BufferGeometry {
    const geometry = new BufferGeometry().setIndex(index);
    for (const [name, attribute] of Object.entries(attributes)) {
        geometry.setAttribute(name, attribute);
    }
    return geometry;
}

type Colored = DrawnMesh["primitives"][number];

/** One shape of several colors, or undefined for none. */
function simplified(
    primitives: Colored[],
    simplifier: Simplifier
): BufferGeometry | undefined {
    const shapes = primitives.map((primitive) => {
        const { index, attributes } = faceGeometry(primitive);
        return {
            color: primitive.color,
            positions: attributes.position.array as Float32Array,
            normals: attributes.normal.array as Float32Array,
            corners: index!.array
        };
    });
    const sum = (sizeOf: (shape: (typeof shapes)[number]) => number) =>
        shapes.reduce((total, shape) => total + sizeOf(shape), 0);
    const count = sum(({ positions }) => positions.length / 3);
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const colors = new Float32Array(count * COLOR_SIZE);
    const corners = new Uint32Array(sum((shape) => shape.corners.length));
    if (corners.length === 0) return undefined;
    const color = new Color();
    let [vertex, corner] = [0, 0];
    for (const shape of shapes) {
        positions.set(shape.positions, vertex * 3);
        normals.set(shape.normals, vertex * 3);
        const [r = 0.7, g = 0.7, b = 0.7, opacity = 1] = shape.color;
        color.setRGB(r, g, b, SRGBColorSpace);
        const end = vertex + shape.positions.length / 3;
        for (let i = vertex; i < end; i++) {
            colors.set([color.r, color.g, color.b, opacity], i * COLOR_SIZE);
        }
        for (const each of shape.corners) corners[corner++] = each + vertex;
        vertex = end;
    }
    const [fewer] = simplifier.simplifyWithAttributes(
        corners,
        positions,
        3,
        colors,
        COLOR_SIZE,
        [1, 1, 1, 1],
        null,
        0,
        Math.min(MOST_OFF, MOST_SHARE * acrossOf(positions)),
        ["ErrorAbsolute", "Prune"]
    );
    // Something thinner than that would be gone
    const kept = fewer.length > 0 ? fewer : corners;
    const [places, size] = simplifier.compactMesh(kept);
    const compacted = (values: Float32Array, stride: number) => {
        const to = new Float32Array(size * stride);
        places.forEach((place, from) => {
            if (place >= size) return;
            for (let i = 0; i < stride; i++) {
                to[place * stride + i] = values[from * stride + i];
            }
        });
        return new BufferAttribute(to, stride);
    };
    return new BufferGeometry()
        .setAttribute("position", compacted(positions, 3))
        .setAttribute("normal", compacted(normals, 3))
        .setAttribute("color", compacted(colors, COLOR_SIZE))
        .setIndex(new BufferAttribute(kept, 1));
}

function acrossOf(positions: Float32Array): number {
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    positions.forEach((value, i) => {
        low[i % 3] = Math.min(low[i % 3], value);
        high[i % 3] = Math.max(high[i % 3], value);
    });
    return Math.hypot(...high.map((value, axis) => value - low[axis]));
}
