/**
 * Meshes as a published robot's files hold them: a third the size of their text, compressed. A leaf, which the command
 * writes with and the viewer reads with.
 */
import type { CosmeticThread } from "../../../fs/src/cli/cosmetic-thread.ts";
import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";

interface PrimitiveOf<Floats, Whole> {
    color: number[];
    positions: Floats;
    normals: Floats;
    indices: Whole;
    thread?: CosmeticThread;
}

interface DecalOf<Floats> {
    image: string;
    positions: Floats;
    normals: Floats;
    uvs: Floats;
}

/** What's drawn of a mesh, with its numbers held one way or another. */
interface MeshOf<Floats, Whole> {
    primitives: PrimitiveOf<Floats, Whole>[];
    decals?: DecalOf<Floats>[];
    edges: Floats;
    highlights?: {
        primitives: PrimitiveOf<Floats, Whole>[];
        lines: { color: number[]; edges: Floats }[];
    };
    metallic: number;
}

export type PackedMesh = MeshOf<
    Float32Array<ArrayBuffer>,
    Uint32Array<ArrayBuffer>
>;

/** As fine as a `PageMesh` keeps them. */
const POSITION_STEP = 1e-6;
const NORMAL_STEP = 1e-4;
const UV_STEP = 1e-5;

/** Changes how each of a mesh's arrays is held, always in the same order. */
function mapArrays<Floats, Whole, ToFloats, ToWhole>(
    mesh: MeshOf<Floats, Whole>,
    toFloats: (values: Floats, step: number) => ToFloats,
    toWhole: (values: Whole) => ToWhole
): MeshOf<ToFloats, ToWhole> {
    const primitive = (each: PrimitiveOf<Floats, Whole>) => ({
        color: each.color,
        thread: each.thread,
        positions: toFloats(each.positions, POSITION_STEP),
        normals: toFloats(each.normals, NORMAL_STEP),
        indices: toWhole(each.indices)
    });
    const { primitives, decals, edges, highlights, metallic } = mesh;
    return {
        primitives: primitives.map(primitive),
        ...(decals && {
            decals: decals.map(({ image, positions, normals, uvs }) => ({
                image,
                positions: toFloats(positions, POSITION_STEP),
                normals: toFloats(normals, NORMAL_STEP),
                uvs: toFloats(uvs, UV_STEP)
            }))
        }),
        edges: toFloats(edges, POSITION_STEP),
        highlights: highlights && {
            primitives: highlights.primitives.map(primitive),
            lines: highlights.lines.map(({ color, edges }) => ({
                color,
                edges: toFloats(edges, POSITION_STEP)
            }))
        },
        metallic
    };
}

/**
 * The meshes with each array's length in its place, as JSON after its own length, then the arrays. Each number is how
 * far it is from the one before it on its axis, and their first bytes come together, then their second, since runs of
 * zeros compress best.
 */
export function packMeshes(meshes: PageMesh[]): Uint8Array {
    const arrays: Uint8Array[] = [];
    const add = (values: Int32Array, stride: number): number => {
        const { length } = values;
        const bytes = new Uint8Array(length * 4);
        for (let i = 0; i < length; i++) {
            const by = (values[i] - (values[i - stride] ?? 0)) | 0;
            // Its sign goes last, or a small step back would be all ones
            const value = (by << 1) ^ (by >> 31);
            for (let k = 0; k < 4; k++) {
                bytes[k * length + i] = value >>> (8 * k);
            }
        }
        arrays.push(bytes);
        return length;
    };
    const lengths = meshes.map((mesh) =>
        mapArrays(
            mesh,
            (text, step) => {
                const floats = new Float32Array(fromBase64(text));
                const steps = Int32Array.from(floats, (value) =>
                    Math.round(value / step)
                );
                return add(steps, 3);
            },
            (text) => add(new Int32Array(fromBase64(text)), 1)
        )
    );
    const header = new TextEncoder().encode(JSON.stringify(lengths));
    const size = new Uint8Array(4);
    new DataView(size.buffer).setUint32(0, header.length, true);
    return join([size, header, ...arrays]);
}

export function unpackMeshes(pack: ArrayBuffer): PackedMesh[] {
    const headerLength = new DataView(pack).getUint32(0, true);
    const header = new Uint8Array(pack, 4, headerLength);
    const lengths = JSON.parse(new TextDecoder().decode(header)) as MeshOf<
        number,
        number
    >[];
    let at = 4 + headerLength;
    const read = <Values extends Float32Array | Uint32Array>(
        values: Values,
        stride: number,
        step: number
    ): Values => {
        const { length } = values;
        const bytes = new Uint8Array(pack, at, length * 4);
        at += length * 4;
        const last = new Int32Array(stride);
        for (let i = 0; i < length; i++) {
            const value =
                bytes[i] |
                (bytes[length + i] << 8) |
                (bytes[2 * length + i] << 16) |
                (bytes[3 * length + i] << 24);
            last[i % stride] += (value >>> 1) ^ -(value & 1);
            values[i] = last[i % stride] * step;
        }
        return values;
    };
    return lengths.map((mesh) =>
        mapArrays(
            mesh,
            (length, step) => read(new Float32Array(length), 3, step),
            (length) => read(new Uint32Array(length), 1, 1)
        )
    );
}

export function fromBase64(text: string): ArrayBuffer {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
}

function join(parts: Uint8Array[]): Uint8Array {
    const whole = new Uint8Array(
        parts.reduce((total, { length }) => total + length, 0)
    );
    let at = 0;
    for (const part of parts) {
        whole.set(part, at);
        at += part.length;
    }
    return whole;
}
