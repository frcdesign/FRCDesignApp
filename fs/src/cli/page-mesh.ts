/**
 * A built part's mesh as a viewer loads it: the parts viewer `fs render` writes, and FRCDesignApp's preview, which
 * reads it as a part file (`mesh`). A leaf with no page assets, so it runs in the browser's render worker.
 */

import type { FeatureStatus } from "../eval/build-part.ts";
import type { CosmeticThread } from "./cosmetic-thread.ts";
import type { PartMesh, Primitive } from "./part-mesh.ts";
import { base64 } from "../util/png.ts";

interface PagePrimitive {
    color: number[];
    positions: string;
    normals: string;
    indices: string;
    thread?: CosmeticThread;
}

/** An image over the triangles it's printed on, every three vertices one of them. */
export interface PageDecal {
    /** A PNG's data URL */
    image: string;
    positions: string;
    normals: string;
    /** Across the image, then up it, each 0 to 1 */
    uvs: string;
}

/** A mesh as the viewer loads it: each primitive's arrays, and its edges', base64 encoded. */
export interface PageMesh {
    primitives: PagePrimitive[];
    decals?: PageDecal[];
    edges: string;
    /** What the feature shows with its status, its colors with their opacity. */
    highlights?: { primitives: PagePrimitive[]; lines: { color: number[]; edges: string }[] };
    /** The feature's error, warning or info, each parameter an input of the configuration's. */
    status?: FeatureStatus;
    mateConnectors: PartMesh["mateConnectors"];
    bounds: PartMesh["bounds"];
    metallic: number;
}

// Positions to the micrometer and normals to 1e-4 compress better, and look the same
const floats = (values: readonly number[], step: number): string =>
    base64(new Uint8Array(Float32Array.from(values, (value) => Math.round(value / step) * step).buffer));

function pagePrimitive(primitive: Primitive): PagePrimitive {
    return {
        color: [...primitive.color],
        positions: floats(primitive.positions, 1e-6),
        normals: floats(primitive.normals, 1e-4),
        indices: base64(new Uint8Array(Uint32Array.from(primitive.indices).buffer)),
        ...(primitive.thread && { thread: primitive.thread })
    };
}

function segments(lines: PartMesh["edges"]): string {
    const edges: number[] = [];
    for (const line of lines) {
        for (let i = 0; i + 1 < line.length; i++) edges.push(...line[i]!, ...line[i + 1]!);
    }
    return floats(edges, 1e-6);
}

export function pageMesh(mesh: PartMesh, status?: FeatureStatus): PageMesh {
    const { highlights } = mesh;
    return {
        primitives: mesh.primitives.map(pagePrimitive),
        ...(mesh.decals && {
            decals: mesh.decals.map(({ image, positions, normals, uvs }) => ({
                image,
                positions: floats(positions, 1e-6),
                normals: floats(normals, 1e-4),
                uvs: floats(uvs, 1e-5)
            }))
        }),
        edges: segments(mesh.edges),
        ...(highlights === undefined
            ? {}
            : {
                  highlights: {
                      primitives: highlights.primitives.map(pagePrimitive),
                      lines: highlights.lines.map(({ color, edges }) => ({ color: [...color], edges: segments(edges) }))
                  }
              }),
        ...(status === undefined ? {} : { status }),
        mateConnectors: mesh.mateConnectors,
        bounds: mesh.bounds,
        metallic: mesh.metallic
    };
}
