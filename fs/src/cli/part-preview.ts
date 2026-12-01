/**
 * A built part as FRCDesignApp's preview mesh: what the FRCDesignApp Companion extension draws in Onshape's view before the
 * part is inserted. Its format is the app's (`encodePreviewMesh`), so a load copies the file as it is.
 */

import { encodePreviewMesh, type PreviewGroup } from "../../../src/backend/features/previews/contract.ts";
import type { PartMesh } from "./part-mesh.ts";

export function previewMeshFile(mesh: PartMesh): Uint8Array {
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    const groups: PreviewGroup[] = [];
    for (const primitive of mesh.primitives) {
        const base = positions.length / 3;
        positions.push(...primitive.positions);
        normals.push(...primitive.normals);
        groups.push({ start: indices.length, count: primitive.indices.length, color: primitive.color });
        for (const index of primitive.indices) indices.push(index + base);
    }
    const edges: number[] = [];
    for (const polyline of mesh.edges) {
        for (let i = 0; i + 1 < polyline.length; i++) edges.push(...polyline[i]!, ...polyline[i + 1]!);
    }
    return new Uint8Array(
        encodePreviewMesh({
            positions: Float32Array.from(positions),
            normals: Float32Array.from(normals),
            indices: Uint32Array.from(indices),
            edges: Float32Array.from(edges),
            groups
        })
    );
}
