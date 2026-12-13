/**
 * Drawing a part's mesh (`PartMesh`) to a PNG, in software: an orthographic view, shaded with two lights and a
 * highlight, its edges and cosmetic threads drawn over it, and its mate connectors over those, as the 3D page draws
 * them. Antialiased by drawing it larger and scaling down. No browser or GPU, so it
 * draws the same anywhere, a cloud session's container included.
 */

import { zlibSync } from "fflate";
import { add, cross, dot, norm, scale, sub, unit, type Vec3 } from "../eval/geometry.ts";
import { EDGE_COLOR, THREAD_COLOR, type Color, type PartMesh } from "./part-mesh.ts";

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
const BACKGROUND: Vec3 = [0.965, 0.969, 0.976];
const MATE_FILL: Vec3 = [1, 1, 1];
const MATE_INK: Vec3 = [0.224, 0.255, 0.298];
/** A mate connector's radius, in pixels of a 640 pixel image (the 3D page's 13 CSS pixels) */
const MATE_RADIUS = 13;

export interface RenderOptions {
    /** Cosmetic threads, as helices (default true) */
    threads?: boolean;
    /** Mate connectors (default false) */
    mateConnectors?: boolean;
}

export interface Image {
    width: number;
    height: number;
    /** RGB, 0 to 1, row by row */
    pixels: Float32Array;
}

/** The view's axes: right, up, and toward the viewer. */
function camera(direction: Vec3): [Vec3, Vec3, Vec3] {
    const toward = unit(direction);
    const worldUp: Vec3 = Math.abs(toward[2]) < 0.99 ? [0, 0, 1] : [0, 1, 0];
    const right = unit(cross(worldUp, toward));
    return [right, cross(toward, right), toward];
}

/** The part drawn from `view`, `width` by `height`, fitted and centered. */
export function render(mesh: PartMesh, view = "iso", width = 640, height = width, supersample = 3, options: RenderOptions = {}): Image {
    const [right, up, toward] = camera(VIEWS[view] ?? VIEWS.iso!);
    const nx = width * supersample;
    const ny = height * supersample;
    const [lo, hi] = mesh.bounds;
    const center = scale(add(lo, hi), 0.5);
    let extentX = 0;
    let extentY = 0;
    for (const x of [lo[0], hi[0]]) {
        for (const y of [lo[1], hi[1]]) {
            for (const z of [lo[2], hi[2]]) {
                const d = sub([x, y, z], center);
                extentX = Math.max(extentX, Math.abs(dot(d, right)));
                extentY = Math.max(extentY, Math.abs(dot(d, up)));
            }
        }
    }
    const fit = Math.min(nx / 2 / Math.max(extentX * 1.18, 1e-9), ny / 2 / Math.max(extentY * 1.18, 1e-9));
    const toScreen = (p: Vec3): Vec3 => {
        const relative = sub(p, center);
        // Nearer is larger
        return [dot(relative, right) * fit + nx / 2, ny / 2 - dot(relative, up) * fit, dot(relative, toward)];
    };

    const image = new Float32Array(nx * ny * 3);
    for (let i = 0; i < nx * ny; i++) image.set(BACKGROUND, i * 3);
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

    let deepest = 0;
    for (const depth of depths) if (Number.isFinite(depth)) deepest = Math.max(deepest, Math.abs(depth));
    const bias = (deepest || 1) * 0.004 + 2 / fit;
    const scaled = (supersample * Math.min(width, height)) / 640;
    const pen = (radius: number): [number, number][] => {
        const reach = Math.ceil(radius);
        const offsets: [number, number][] = [];
        for (let dx = -reach; dx <= reach; dx++) for (let dy = -reach; dy <= reach; dy++) if (dx * dx + dy * dy <= radius * radius + 0.25) offsets.push([dx, dy]);
        return offsets;
    };
    /** Draws polylines given on screen, hidden where the part is in front of them unless `hidden` is false. */
    const stroke = (polylines: readonly Vec3[][], color: Color, offsets: [number, number][], hidden = true) => {
        for (const points of polylines) {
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
                        if (hidden && z + bias < depths[cy * nx + cx]!) continue;
                        image.set(color.slice(0, 3), (cy * nx + cx) * 3);
                    }
                }
            }
        }
    };
    const onScreen = (polylines: readonly Vec3[][]) => polylines.map((polyline) => polyline.map(toScreen));
    if (options.threads ?? true) stroke(onScreen(mesh.threads), THREAD_COLOR, pen(Math.max(0.5, scaled * 0.4)));
    stroke(onScreen(mesh.edges), EDGE_COLOR, pen(Math.max(1, scaled * 1.1) / 2));

    if (options.mateConnectors) {
        // As the 3D page draws them: a disc in the connector's XY plane, its rim, and a dot at its origin, over the part
        const radius = (MATE_RADIUS * scaled) / fit;
        const ring = (mc: PartMesh["mateConnectors"][number], r: number): Vec3[] => {
            const y = cross(mc.zAxis, mc.xAxis);
            return Array.from({ length: 49 }, (_, i) => {
                const angle = (i / 48) * 2 * Math.PI;
                return toScreen(add(mc.origin, add(scale(mc.xAxis, r * Math.cos(angle)), scale(y, r * Math.sin(angle)))));
            });
        };
        const fill = (polygon: readonly Vec3[], color: Vec3, opacity: number) => {
            const xs = polygon.map((p) => p[0]);
            const ys = polygon.map((p) => p[1]);
            for (let y = Math.max(Math.floor(Math.min(...ys)), 0); y <= Math.min(Math.ceil(Math.max(...ys)), ny - 1); y++) {
                for (let x = Math.max(Math.floor(Math.min(...xs)), 0); x <= Math.min(Math.ceil(Math.max(...xs)), nx - 1); x++) {
                    if (!inside(polygon, x + 0.5, y + 0.5)) continue;
                    for (let k = 0; k < 3; k++) image[(y * nx + x) * 3 + k] = image[(y * nx + x) * 3 + k]! * (1 - opacity) + color[k]! * opacity;
                }
            }
        };
        const rim = pen(Math.max(1, radius * fit * 0.1));
        for (const mc of mesh.mateConnectors) {
            const outer = ring(mc, radius);
            fill(outer, MATE_FILL, 0.82);
            stroke([outer], [...MATE_INK, 1], rim, false);
            fill(ring(mc, radius * 0.26), MATE_INK, 1);
        }
    }

    // Down to size
    const pixels = new Float32Array(width * height * 3);
    const share = 1 / (supersample * supersample);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            for (let k = 0; k < 3; k++) {
                let sum = 0;
                for (let sy = 0; sy < supersample; sy++) {
                    for (let sx = 0; sx < supersample; sx++) sum += image[((y * supersample + sy) * nx + x * supersample + sx) * 3 + k]!;
                }
                pixels[(y * width + x) * 3 + k] = sum * share;
            }
        }
    }
    return { width, height, pixels };
}

/** Whether a point is inside a polygon (even-odd). */
function inside(polygon: readonly Vec3[], x: number, y: number): boolean {
    let within = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const [xi, yi] = polygon[i]!;
        const [xj, yj] = polygon[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) within = !within;
    }
    return within;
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

/** The image as a PNG's bytes (8-bit RGB). */
export function png(image: Image): Uint8Array {
    const { width, height, pixels } = image;
    const raw = new Uint8Array((width * 3 + 1) * height);
    for (let y = 0; y < height; y++) {
        for (let i = 0; i < width * 3; i++) raw[y * (width * 3 + 1) + 1 + i] = Math.round(clamp(pixels[y * width * 3 + i]!) * 255);
    }
    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, width);
    view.setUint32(4, height);
    header.set([8, 2, 0, 0, 0], 8);
    const parts = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", zlibSync(raw, { level: 9 })), chunk("IEND", new Uint8Array())];
    const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
    let offset = 0;
    for (const part of parts) {
        out.set(part, offset);
        offset += part.length;
    }
    return out;
}
