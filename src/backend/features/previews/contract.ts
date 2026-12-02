/**
 * Previews of parts in Onshape's graphics window: what a part's preview is
 * made of, and the mesh the app serves for it. A leaf, so the frontend, the
 * extension and `fs render` can import it.
 */

/** Where one part of a preview goes, and the mesh it is drawn with. */
export interface PreviewPart {
    insertableId: string;
    /** The insertable's version the mesh is made from; pins the mesh's url. */
    microversionId: string;
    /** The selection's values, as `encodeConfiguration` writes them. */
    configuration: string;
    /** Into the open element, as Onshape writes a transform: 16 numbers, row-major, metres. */
    transform: number[];
}

/** One mesh per insertable, version and configuration. */
export function previewMeshId(part: PreviewPart): string {
    return `${part.insertableId}/${part.microversionId}/${part.configuration}`;
}

/** Linear 0 to 1, as Onshape's appearances are. */
export type PreviewColor = [number, number, number, number];

/** The gray Onshape gives a part with no appearance. */
export const DEFAULT_PREVIEW_COLOR: PreviewColor = [0.62, 0.64, 0.68, 1];

/** A run of `indices` drawn in one color. */
export interface PreviewGroup {
    /** The first index, in `indices`. */
    start: number;
    count: number;
    color: PreviewColor;
}

/**
 * A part's surface and its edges, in its Part Studio's coordinates, in metres.
 * Normals are per vertex.
 */
export interface PreviewMesh {
    positions: Float32Array;
    normals: Float32Array;
    /** Triangles, three indices each. */
    indices: Uint32Array;
    /** Edge segments, two points each, xyz. */
    edges: Float32Array;
    /** Every triangle is in exactly one, in order. */
    groups: PreviewGroup[];
}

const MAGIC = 0x4d504446; // "FDPM", little-endian
const FORMAT_VERSION = 1;
const HEADER_WORDS = 6;
const GROUP_WORDS = 3;

export const PREVIEW_MESH_CONTENT_TYPE = "application/octet-stream";

/** A file `fs render --all` writes beside a configuration's STEP file. */
export const PREVIEW_MESH_EXTENSION = ".mesh";

const toByte = (channel: number) =>
    Math.round(Math.min(1, Math.max(0, channel)) * 255);

function packColor([red, green, blue, alpha]: PreviewColor): number {
    return (
        (toByte(red) |
            (toByte(green) << 8) |
            (toByte(blue) << 16) |
            (toByte(alpha) << 24)) >>>
        0
    );
}

function unpackColor(packed: number): PreviewColor {
    return [0, 8, 16, 24].map(
        (shift) => ((packed >>> shift) & 0xff) / 255
    ) as PreviewColor;
}

/**
 * Little-endian: a header of six 32-bit words (magic, version, vertices,
 * indices, edge points, groups), then positions, normals, indices and edge
 * points, then each group as its start, count and RGBA8 color.
 */
export function encodePreviewMesh(mesh: PreviewMesh): ArrayBuffer {
    const vertexCount = mesh.positions.length / 3;
    const edgePointCount = mesh.edges.length / 3;
    const words =
        HEADER_WORDS +
        mesh.positions.length +
        mesh.normals.length +
        mesh.indices.length +
        mesh.edges.length +
        mesh.groups.length * GROUP_WORDS;
    const buffer = new ArrayBuffer(words * 4);
    new Uint32Array(buffer, 0, HEADER_WORDS).set([
        MAGIC,
        FORMAT_VERSION,
        vertexCount,
        mesh.indices.length,
        edgePointCount,
        mesh.groups.length
    ]);
    let offset = HEADER_WORDS * 4;
    for (const array of [
        mesh.positions,
        mesh.normals,
        mesh.indices,
        mesh.edges
    ]) {
        new Uint8Array(buffer, offset, array.byteLength).set(
            new Uint8Array(array.buffer, array.byteOffset, array.byteLength)
        );
        offset += array.byteLength;
    }
    new Uint32Array(buffer, offset, mesh.groups.length * GROUP_WORDS).set(
        mesh.groups.flatMap((group) => [
            group.start,
            group.count,
            packColor(group.color)
        ])
    );
    return buffer;
}

/** Undefined for anything this version doesn't write. */
export function decodePreviewMesh(
    buffer: ArrayBuffer
): PreviewMesh | undefined {
    if (buffer.byteLength < HEADER_WORDS * 4) {
        return undefined;
    }
    const [
        magic,
        version,
        vertexCount = 0,
        indexCount = 0,
        edgePointCount = 0,
        groups = 0
    ] = new Uint32Array(buffer, 0, HEADER_WORDS);
    const expected =
        (HEADER_WORDS +
            vertexCount * 6 +
            indexCount +
            edgePointCount * 3 +
            groups * GROUP_WORDS) *
        4;
    if (
        magic !== MAGIC ||
        version !== FORMAT_VERSION ||
        buffer.byteLength !== expected ||
        indexCount % 3 !== 0
    ) {
        return undefined;
    }
    let offset = HEADER_WORDS * 4;
    const take = <T>(
        Kind: new (buffer: ArrayBuffer, offset: number, length: number) => T,
        length: number
    ): T => {
        const array = new Kind(buffer, offset, length);
        offset += length * 4;
        return array;
    };
    const positions = take(Float32Array, vertexCount * 3);
    const normals = take(Float32Array, vertexCount * 3);
    const indices = take(Uint32Array, indexCount);
    const edges = take(Float32Array, edgePointCount * 3);
    const packed = take(Uint32Array, groups * GROUP_WORDS);
    const mesh: PreviewMesh = {
        positions,
        normals,
        indices,
        edges,
        groups: Array.from({ length: groups }, (_, index) => {
            const [start = 0, count = 0, color = 0] = packed.subarray(
                index * GROUP_WORDS,
                (index + 1) * GROUP_WORDS
            );
            return { start, count, color: unpackColor(color) };
        })
    };
    const isEveryGroupInside = mesh.groups.every(
        (group) =>
            group.start % 3 === 0 &&
            group.count % 3 === 0 &&
            group.start + group.count <= indexCount
    );
    return isEveryGroupInside &&
        mesh.indices.every((index) => index < vertexCount)
        ? mesh
        : undefined;
}

/** A part to draw: a mesh the same message carries, placed by a transform. */
export interface PreviewInstance {
    mesh: string;
    /** Row-major, metres, as {@link PreviewPart.transform}. */
    transform: number[];
}

/**
 * A flip arrow drawn in Onshape's view, as a Part Studio's feature dialogs draw
 * theirs. Clicking it tells the panel its `key`.
 */
export interface FlipHandle {
    key: string;
    /** Where it sits, in the open element's coordinates, metres. */
    origin: [number, number, number];
    /** Unit: the way the arrow points. */
    axis: [number, number, number];
}
