/**
 * Drawing a part's mesh (`PartMesh`) to a PNG, in software: an orthographic view, shaded with two lights and a
 * highlight, its edges drawn over it, on a transparent background, antialiased by drawing it larger and scaling down.
 * No browser or GPU, so it draws the same anywhere, a cloud session's container included.
 */

import { zlibSync } from "fflate";
import { add, cross, dot, norm, scale, sub, unit, type Vec3 } from "../eval/geometry.ts";
import { EDGE_COLOR, type PartMesh } from "./part-mesh.ts";

/** Where each view looks from (toward the part), Z up: Onshape's named views */
export const VIEWS: Record<string, Vec3> = {
    iso: [1, -1, 1],
    front: [0, -1, 0],
    back: [0, 1, 0],
    right: [1, 0, 0],
    left: [-1, 0, 0],
    top: [0, 0, 1],
    bottom: [0, 0, -1],
    under: [1, -1, -0.8]
};
/** The space left around the part, as a share of the image's width and height on each side. */
const MARGIN = 0.04;

export interface Image {
    width: number;
    height: number;
    /** RGB, 0 to 1, row by row, not premultiplied */
    pixels: Float32Array;
    /** Coverage, 0 (background) to 1, row by row */
    alpha: Float32Array;
}

/** The view's axes: right, up, and toward the viewer. */
function camera(direction: Vec3): [Vec3, Vec3, Vec3] {
    const toward = unit(direction);
    const worldUp: Vec3 = Math.abs(toward[2]) < 0.99 ? [0, 0, 1] : [0, 1, 0];
    const right = unit(cross(worldUp, toward));
    return [right, cross(toward, right), toward];
}

/** The part drawn from `view`, `width` by `height`, fitted and centered. */
export function render(mesh: PartMesh, view = "iso", width = 640, height = width, supersample = 3): Image {
    const [right, up, toward] = camera(VIEWS[view] ?? VIEWS.iso!);
    const nx = width * supersample;
    const ny = height * supersample;
    // Fitted to the outline, not the bounding box, whose corners reach past a round part's
    const outline = { minAcross: Infinity, maxAcross: -Infinity, minUp: Infinity, maxUp: -Infinity };
    const extend = (point: Vec3) => {
        const across = dot(point, right);
        const upward = dot(point, up);
        outline.minAcross = Math.min(outline.minAcross, across);
        outline.maxAcross = Math.max(outline.maxAcross, across);
        outline.minUp = Math.min(outline.minUp, upward);
        outline.maxUp = Math.max(outline.maxUp, upward);
    };
    for (const primitive of mesh.primitives) {
        const positions = primitive.positions;
        for (let i = 0; i < positions.length; i += 3) extend([positions[i]!, positions[i + 1]!, positions[i + 2]!]);
    }
    for (const polyline of mesh.edges) polyline.forEach(extend);
    const { minAcross, maxAcross, minUp, maxUp } = Number.isFinite(outline.minAcross)
        ? outline
        : { minAcross: -1, maxAcross: 1, minUp: -1, maxUp: 1 };
    const fit = Math.min(
        (nx * (1 - 2 * MARGIN)) / Math.max(maxAcross - minAcross, 1e-9),
        (ny * (1 - 2 * MARGIN)) / Math.max(maxUp - minUp, 1e-9)
    );
    const [lo, hi] = mesh.bounds;
    const center = scale(add(lo, hi), 0.5);
    const middleAcross = (minAcross + maxAcross) / 2;
    const middleUp = (minUp + maxUp) / 2;
    const toScreen = (p: Vec3): Vec3 => [
        (dot(p, right) - middleAcross) * fit + nx / 2,
        ny / 2 - (dot(p, up) - middleUp) * fit,
        // Nearer is larger
        dot(sub(p, center), toward)
    ];

    const image = new Float32Array(nx * ny * 3);
    const covered = new Uint8Array(nx * ny);
    const depths = new Float32Array(nx * ny).fill(-Infinity);
    const lightA = unit(add(add(scale(right, 0.4), scale(up, 0.8)), scale(toward, 0.9)));
    const lightB = unit(add(add(scale(right, -0.7), scale(up, -0.2)), scale(toward, 0.5)));
    const half = unit(add(lightA, toward));
    const metallic = mesh.metallic;

    for (const primitive of mesh.primitives) {
        // Lit in linear light
        const color = primitive.color.slice(0, 3).map((c) => c ** 2.2) as Vec3;
        const count = primitive.positions.length / 3;
        const screen: Vec3[] = [];
        const normals: Vec3[] = [];
        for (let i = 0; i < count; i++) {
            screen.push(toScreen([primitive.positions[i * 3]!, primitive.positions[i * 3 + 1]!, primitive.positions[i * 3 + 2]!]));
            const n: Vec3 = [primitive.normals[i * 3]!, primitive.normals[i * 3 + 1]!, primitive.normals[i * 3 + 2]!];
            normals.push(norm(n) > 0 ? unit(n) : n);
        }
        for (let t = 0; t < primitive.indices.length; t += 3) {
            const [a, b, c] = [primitive.indices[t]!, primitive.indices[t + 1]!, primitive.indices[t + 2]!];
            const [pa, pb, pc] = [screen[a]!, screen[b]!, screen[c]!];
            const area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]);
            if (Math.abs(area) < 1e-12) continue;
            const xmin = Math.max(Math.floor(Math.min(pa[0], pb[0], pc[0])), 0);
            const xmax = Math.min(Math.ceil(Math.max(pa[0], pb[0], pc[0])), nx - 1);
            const ymin = Math.max(Math.floor(Math.min(pa[1], pb[1], pc[1])), 0);
            const ymax = Math.min(Math.ceil(Math.max(pa[1], pb[1], pc[1])), ny - 1);
            for (let y = ymin; y <= ymax; y++) {
                const gy = y + 0.5;
                for (let x = xmin; x <= xmax; x++) {
                    const gx = x + 0.5;
                    const w0 = ((pb[0] - gx) * (pc[1] - gy) - (pb[1] - gy) * (pc[0] - gx)) / area;
                    const w1 = ((pc[0] - gx) * (pa[1] - gy) - (pc[1] - gy) * (pa[0] - gx)) / area;
                    const w2 = 1 - w0 - w1;
                    if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
                    const depth = w0 * pa[2] + w1 * pb[2] + w2 * pc[2];
                    const index = y * nx + x;
                    if (!(depth > depths[index]!)) continue;
                    depths[index] = depth;
                    covered[index] = 1;
                    let n = add(add(scale(normals[a]!, w0), scale(normals[b]!, w1)), scale(normals[c]!, w2));
                    n = norm(n) > 1e-12 ? unit(n) : n;
                    if (dot(n, toward) < 0) n = scale(n, -1);
                    const diffuse = 0.62 * clamp(dot(n, lightA)) + 0.22 * clamp(dot(n, lightB));
                    const ambient = 0.2 + 0.08 * Math.max(-1, Math.min(1, n[2]));
                    const specular = clamp(dot(n, half)) ** (metallic ? 24 : 40) * (metallic ? 0.45 : 0.22);
                    for (let k = 0; k < 3; k++) {
                        const base = color[k]! * (ambient + diffuse * (1 - 0.35 * metallic));
                        const tint = color[k]! * metallic + (1 - metallic);
                        image[index * 3 + k] = clamp(base + specular * tint) ** (1 / 2.2);
                    }
                }
            }
        }
    }

    if (mesh.edges.length) {
        let deepest = 0;
        for (const depth of depths) if (Number.isFinite(depth)) deepest = Math.max(deepest, Math.abs(depth));
        const bias = (deepest || 1) * 0.004 + 2 / fit;
        const radius = Math.max(1, ((supersample * Math.min(width, height)) / 640) * 1.1) / 2;
        const reach = Math.ceil(radius);
        const offsets: [number, number][] = [];
        for (let dx = -reach; dx <= reach; dx++) for (let dy = -reach; dy <= reach; dy++) if (dx * dx + dy * dy <= radius * radius + 0.25) offsets.push([dx, dy]);
        for (const polyline of mesh.edges) {
            const points = polyline.map(toScreen);
            for (let i = 0; i + 1 < points.length; i++) {
                const [p, q] = [points[i]!, points[i + 1]!];
                const steps = Math.max(Math.trunc(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2), 1);
                for (let s = 0; s <= steps; s++) {
                    const f = s / steps;
                    const [x, y, z] = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
                    for (const [dx, dy] of offsets) {
                        const cx = Math.floor(x + dx);
                        const cy = Math.floor(y + dy);
                        if (cx < 0 || cx >= nx || cy < 0 || cy >= ny) continue;
                        if (z + bias < depths[cy * nx + cx]!) continue;
                        image.set(EDGE_COLOR.slice(0, 3), (cy * nx + cx) * 3);
                        covered[cy * nx + cx] = 1;
                    }
                }
            }
        }
    }

    // Down to size: a pixel's color is its covered samples', its alpha their share
    const pixels = new Float32Array(width * height * 3);
    const alpha = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let count = 0;
            const sum = [0, 0, 0];
            for (let sy = 0; sy < supersample; sy++) {
                for (let sx = 0; sx < supersample; sx++) {
                    const sample = (y * supersample + sy) * nx + x * supersample + sx;
                    if (!covered[sample]) continue;
                    count++;
                    for (let k = 0; k < 3; k++) sum[k]! += image[sample * 3 + k]!;
                }
            }
            if (count === 0) continue;
            for (let k = 0; k < 3; k++) pixels[(y * width + x) * 3 + k] = sum[k]! / count;
            alpha[y * width + x] = count / (supersample * supersample);
        }
    }
    return { width, height, pixels, alpha };
}

function clamp(value: number): number {
    return Math.max(0, Math.min(1, value));
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

function chunk(kind: string, data: Uint8Array): Uint8Array {
    const out = new Uint8Array(12 + data.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    out.set(new TextEncoder().encode(kind), 4);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
}

/** The image as a PNG's bytes (8-bit RGBA). */
export function png(image: Image): Uint8Array {
    const { width, height, pixels, alpha } = image;
    const raw = new Uint8Array((width * 4 + 1) * height);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const at = y * (width * 4 + 1) + 1 + x * 4;
            for (let k = 0; k < 3; k++) raw[at + k] = Math.round(clamp(pixels[(y * width + x) * 3 + k]!) * 255);
            raw[at + 3] = Math.round(clamp(alpha[y * width + x]!) * 255);
        }
    }
    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, width);
    view.setUint32(4, height);
    header.set([8, 6, 0, 0, 0], 8);
    const parts = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", zlibSync(raw, { level: 9 })), chunk("IEND", new Uint8Array())];
    const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
    let offset = 0;
    for (const part of parts) {
        out.set(part, offset);
        offset += part.length;
    }
    return out;
}
