/**
 * A built part's mesh as a viewer loads it: the parts viewer `fs render` writes, and FRCDesignApp's preview, which
 * reads it as a part file (`mesh`). A leaf with no page assets, so it runs in the browser's render worker.
 */

import type { FeatureStatus } from "../eval/build-part.ts";
import type { CosmeticThread } from "./cosmetic-thread.ts";
import type { PartMesh, Primitive } from "./part-mesh.ts";

interface PagePrimitive {
    color: number[];
    positions: string;
    normals: string;
    indices: string;
    thread?: CosmeticThread;
}

/** A mesh as the viewer loads it: each primitive's arrays, and its edges', base64 encoded. */
export interface PageMesh {
    primitives: PagePrimitive[];
    edges: string;
    /** What the feature shows with its status, its colors with their opacity. */
    highlights?: { primitives: PagePrimitive[]; lines: { color: number[]; edges: string }[] };
    /** The feature's error, warning or info, each parameter an input of the configuration's. */
    status?: FeatureStatus;
    mateConnectors: PartMesh["mateConnectors"];
    bounds: PartMesh["bounds"];
    metallic: number;
}

function base64(bytes: Uint8Array & { toBase64?: () => string }): string {
    // Far quicker, where the browser has it
    if (bytes.toBase64) return bytes.toBase64();
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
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
