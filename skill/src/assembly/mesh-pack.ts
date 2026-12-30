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

/** What's drawn of a mesh, with its numbers held one way or another. */
interface MeshOf<Floats, Whole> {
    primitives: PrimitiveOf<Floats, Whole>[];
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
    const { primitives, edges, highlights, metallic } = mesh;
    return {
        primitives: primitives.map(primitive),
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
 * Numbers held as bytes, after what says how long each list of them is, as JSON. Each number is how far it is from the
 * one before it on its axis, and their first bytes come together, then their second, since runs of zeros compress best.
 */
export class ArrayWriter {
    private readonly arrays: Uint8Array[] = [];

    /** Answers how many there are, for reading them back. */
    add(values: Int32Array, stride: number): number {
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
        this.arrays.push(bytes);
        return length;
    }

    addFloats(values: ArrayLike<number>, step: number): number {
        return this.add(
            Int32Array.from(values, (value) => Math.round(value / step)),
            3
        );
    }

    finish(lengths: unknown): Uint8Array {
        const header = new TextEncoder().encode(JSON.stringify(lengths));
        const size = new Uint8Array(4);
        new DataView(size.buffer).setUint32(0, header.length, true);
        return join([size, header, ...this.arrays]);
    }
}

/** What an {@link ArrayWriter} wrote, whose arrays are read in the order they were added. */
export class ArrayReader<Lengths> {
    readonly lengths: Lengths;
    private at: number;

    constructor(private readonly pack: ArrayBuffer) {
        const headerLength = new DataView(pack).getUint32(0, true);
        const header = new Uint8Array(pack, 4, headerLength);
        this.lengths = JSON.parse(new TextDecoder().decode(header)) as Lengths;
        this.at = 4 + headerLength;
    }

    read<Values extends Float32Array | Float64Array | Uint32Array>(
        values: Values,
        stride: number,
        step: number
    ): Values {
        const { length } = values;
        const bytes = new Uint8Array(this.pack, this.at, length * 4);
        this.at += length * 4;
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
    }
}

export function packMeshes(meshes: PageMesh[]): Uint8Array {
    const writer = new ArrayWriter();
    const lengths = meshes.map((mesh) =>
        mapArrays(
            mesh,
            (text, step) =>
                writer.addFloats(new Float32Array(fromBase64(text)), step),
            (text) => writer.add(new Int32Array(fromBase64(text)), 1)
        )
    );
    return writer.finish(lengths);
}

export function unpackMeshes(pack: ArrayBuffer): PackedMesh[] {
    const reader = new ArrayReader<MeshOf<number, number>[]>(pack);
    return reader.lengths.map((mesh) =>
        mapArrays(
            mesh,
            (length, step) => reader.read(new Float32Array(length), 3, step),
            (length) => reader.read(new Uint32Array(length), 1, 1)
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
