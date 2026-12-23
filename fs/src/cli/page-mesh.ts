/**
 * A built part's mesh as a viewer loads it: the parts viewer `fs render` writes, and FRCDesignApp's preview, which
 * reads it as a part file (`mesh`). A leaf with no page assets, so it runs in the browser's render worker.
 */

import type { CosmeticThread } from "./cosmetic-thread.ts";
import type { PartMesh } from "./part-mesh.ts";

/** A mesh as the viewer loads it: each primitive's arrays, and its edges', base64 encoded. */
export interface PageMesh {
    primitives: { color: number[]; positions: string; normals: string; indices: string; thread?: CosmeticThread }[];
    edges: string;
    mateConnectors: PartMesh["mateConnectors"];
    bounds: PartMesh["bounds"];
    metallic: number;
}

function base64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
}

// Positions to the micrometer and normals to 1e-4 compress better, and look the same
const floats = (values: readonly number[], step: number): string =>
    base64(new Uint8Array(Float32Array.from(values, (value) => Math.round(value / step) * step).buffer));

export function pageMesh(mesh: PartMesh): PageMesh {
    const edges: number[] = [];
    for (const line of mesh.edges) {
        for (let i = 0; i + 1 < line.length; i++) edges.push(...line[i]!, ...line[i + 1]!);
    }
    return {
        primitives: mesh.primitives.map((primitive) => ({
            color: [...primitive.color],
            positions: floats(primitive.positions, 1e-6),
            normals: floats(primitive.normals, 1e-4),
            indices: base64(new Uint8Array(Uint32Array.from(primitive.indices).buffer)),
            ...(primitive.thread && { thread: primitive.thread })
        })),
        edges: floats(edges, 1e-6),
        mateConnectors: mesh.mateConnectors,
        bounds: mesh.bounds,
        metallic: mesh.metallic
    };
}
