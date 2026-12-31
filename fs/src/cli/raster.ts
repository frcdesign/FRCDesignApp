/**
 * Drawing a part's mesh (`PartMesh`) to a PNG, in software: an orthographic view, shaded with two lights and a
 * highlight, its edges drawn over it, its mate connectors over those if asked for, and what its feature highlights over
 * that, on a transparent background, antialiased by drawing it larger and scaling down.
 * No browser or GPU, so it draws the same anywhere, a cloud session's container included.
 */

import { add, cross, dot, scale, sub, unit, type Vec3 } from "../eval/vectors.ts";
import { type CosmeticThread, threadAt, threadStrength } from "./cosmetic-thread.ts";
import { type Drawing, drawManipulator, type Manipulator } from "./manipulators.ts";
import { MATE_GLYPH, MATE_GLYPH_REACH } from "./mate-glyph.ts";
import { type Color, EDGE_COLOR, type MeshDecal, type PartMesh, type Primitive } from "./part-mesh.ts";
import { decodePng, encodePng, pngOf, type Pixels } from "../util/png.ts";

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

/** A primitive to shade: its color in linear light, and its vertices' normals and places on the screen. */
interface Surface {
    color: Vec3;
    normals: ArrayLike<number>;
    indices: ArrayLike<number>;
    x: Float64Array;
    y: Float64Array;
    positions: ArrayLike<number>;
    thread?: CosmeticThread;
    /** How strongly the thread shows at this scale */
    strength: number;
}

/** The view's axes: right, up, and toward the viewer. */
function camera(direction: Vec3): [Vec3, Vec3, Vec3] {
    const toward = unit(direction);
    const worldUp: Vec3 = Math.abs(toward[2]) < 0.99 ? [0, 0, 1] : [0, 1, 0];
    const right = unit(cross(worldUp, toward));
    return [right, cross(toward, right), toward];
}

/**
 * The part drawn from `view`, one of `VIEWS` or a way to look from, `width` by `height`, fitted and centered. Its highlights are drawn over it, each color a
 * translucent layer over the last, so what's inside the part shows, unless they're `occluded`. With `mateScale`, its mate
 * connectors are drawn over it, that many times the size Onshape draws them, and so are `manipulators`, over those. It's
 * fitted to `fitted` instead when that's given, which holds an animation's frames still.
 */
export function render(
    mesh: PartMesh,
    view: string | Vec3 = "iso",
    width = 640,
    height = width,
    supersample = 3,
    mateScale = 0,
    fitted?: PartMesh,
    manipulators: readonly Manipulator[] = []
): Image {
    const { highlights } = mesh;
    const placed = (part: PartMesh) => {
        // Room for a mate connector at the part's very edge
        const glyphRoom = part.mateConnectors.length ? MATE_GLYPH_REACH * mateScale * supersample : 0;
        return projection(part, view, width * supersample, height * supersample, glyphRoom, manipulators, mateScale * supersample);
    };
    if (highlights === undefined) {
        const frame = placed(fitted ?? mesh);
        const image = draw(mesh, frame, width, height, supersample, mateScale);
        drawManipulators(image, frame, supersample, mateScale, manipulators);
        return image;
    }
    const all: PartMesh = {
        ...mesh,
        primitives: [...mesh.primitives, ...highlights.primitives],
        edges: [...mesh.edges, ...highlights.lines.flatMap(({ edges }) => edges)]
    };
    const layers = new Map<string, { color: Color; drawn: PartMesh }>();
    for (const { color } of [...highlights.primitives, ...highlights.lines]) {
        const key = color.join();
        const drawn: PartMesh = {
            ...mesh,
            mateConnectors: [],
            primitives: highlights.primitives.filter((primitive) => primitive.color.join() === key),
            edges: highlights.lines.filter((line) => line.color.join() === key).flatMap(({ edges }) => edges)
        };
        layers.set(key, { color, drawn });
    }
    const frame = placed(fitted ?? all);
    const image = draw(mesh, frame, width, height, supersample, mateScale);
    for (const { color, drawn } of layers.values()) {
        const edgeColor = color.map((c) => c * 0.6) as Color;
        blend(image, draw(drawn, frame, width, height, supersample, mateScale, edgeColor, highlights.occluded ? mesh.primitives : []), color[3]);
    }
    drawManipulators(image, frame, supersample, mateScale, manipulators);
    return image;
}

/** Draws `over` onto `image`, at `opacity`. */
function blend(image: Image, over: Image, opacity: number): void {
    for (let i = 0; i < image.alpha.length; i++) {
        const above = over.alpha[i]! * opacity;
        const below = image.alpha[i]! * (1 - above);
        const alpha = above + below;
        if (above === 0) continue;
        for (let k = i * 3; k < i * 3 + 3; k++) image.pixels[k] = (over.pixels[k]! * above + image.pixels[k]! * below) / alpha;
        image.alpha[i] = alpha;
    }
}

type Projection = ReturnType<typeof projection>;

/**
 * How `fitted` is placed on an image: the view's axes, its scale, and where a point of the part goes, nearer larger. It
 * leaves room for `manipulators`, `pixel` samples to each of theirs.
 */
export function projection(
    fitted: PartMesh,
    view: string | Vec3,
    nx: number,
    ny: number,
    glyphRoom = 0,
    manipulators: readonly Manipulator[] = [],
    pixel = 0
) {
    const [right, up, toward] = camera(typeof view === "string" ? (VIEWS[view] ?? VIEWS.iso!) : view);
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
    for (const primitive of fitted.primitives) {
        const positions = primitive.positions;
        for (let i = 0; i < positions.length; i += 3) extend([positions[i]!, positions[i + 1]!, positions[i + 2]!]);
    }
    for (const polyline of fitted.edges) polyline.forEach(extend);
    if (!Number.isFinite(outline.minAcross)) Object.assign(outline, { minAcross: -1, maxAcross: 1, minUp: -1, maxUp: 1 });
    const fitOf = ({ minAcross, maxAcross, minUp, maxUp }: typeof outline) =>
        Math.min(
            (nx * (1 - 2 * Math.max(MARGIN, glyphRoom / nx))) / Math.max(maxAcross - minAcross, 1e-9),
            (ny * (1 - 2 * Math.max(MARGIN, glyphRoom / ny))) / Math.max(maxUp - minUp, 1e-9)
        );
    let fit = fitOf(outline);
    // A manipulator's size is in pixels, so what it covers of the part changes with the fit
    const part = { ...outline };
    for (let pass = 0; manipulators.length > 0 && pass < 6; pass++) {
        Object.assign(outline, part);
        for (const { strokes, dots } of manipulatorDrawings(manipulators, toward, pixel / fit)) {
            for (const { lines } of strokes) for (const [a, b] of lines) [a, b].forEach(extend);
            for (const { at } of dots) extend(at);
        }
        fit = fitOf(outline);
    }
    const [lo, hi] = fitted.bounds;
    const center = scale(add(lo, hi), 0.5);
    const middleAcross = (outline.minAcross + outline.maxAcross) / 2;
    const middleUp = (outline.minUp + outline.maxUp) / 2;
    const toScreen = (p: Vec3): Vec3 => [
        (dot(p, right) - middleAcross) * fit + nx / 2,
        ny / 2 - (dot(p, up) - middleUp) * fit,
        // Nearer is larger
        dot(sub(p, center), toward)
    ];
    return { right, up, toward, fit, toScreen };
}

function manipulatorDrawings(manipulators: readonly Manipulator[], toward: Vec3, pixel: number): Drawing[] {
    return manipulators.map((manipulator) => drawManipulator(manipulator, { forward: scale(toward, -1), pixel }));
}

/** Draws manipulators over a finished image, `mateScale` times the size Onshape draws them. */
function drawManipulators(image: Image, { toward, fit: sampled, toScreen }: Projection, supersample: number, mateScale: number, manipulators: readonly Manipulator[]): void {
    if (!manipulators.length || mateScale <= 0) return;
    const { width, height, pixels, alpha } = image;
    const fit = sampled / supersample;
    const place = (p: Vec3): [number, number] => {
        const [x, y] = toScreen(p);
        return [x / supersample, y / supersample];
    };
    const paint = (index: number, color: readonly number[], coverage: number) => {
        const above = color[3]! * coverage;
        const below = alpha[index]! * (1 - above);
        if (above <= 0) return;
        for (let k = 0; k < 3; k++) pixels[index * 3 + k] = (color[k]! * above + pixels[index * 3 + k]! * below) / (above + below);
        alpha[index] = above + below;
    };
    // Onshape's lines and points fade over two pixels, one either side of their edge
    const covers = (inside: number) => {
        const t = clamp((inside + 1) / 2);
        return t * t * (3 - 2 * t);
    };
    const drawings = manipulatorDrawings(manipulators, toward, mateScale / fit);
    const shapes = drawings.flatMap(({ strokes, dots }) => [...strokes, ...dots]).sort((a, b) => a.order - b.order);
    for (const shape of shapes) {
        if ("at" in shape) {
            const [x, y] = place(shape.at);
            const radius = (shape.diameter * mateScale) / 2;
            for (const [color, reach] of [[shape.ring, radius], [shape.disc, radius / 2]] as const) {
                eachPixel(width, height, [x - reach - 1, x + reach + 1], [y - reach - 1, y + reach + 1], (index, gx, gy) => {
                    paint(index, color, covers(reach - Math.hypot(gx - x, gy - y)));
                });
            }
            continue;
        }
        // Each pixel once, by the line covering it most, as an outline's lines overlap at their corners
        const coverage = new Map<number, number>();
        const half = (shape.width * mateScale) / 2;
        for (const [a, b] of shape.lines) {
            const [[ax, ay], [bx, by]] = [place(a), place(b)];
            const length = Math.hypot(bx - ax, by - ay);
            if (length < 1e-9) continue;
            const reach = half + 1;
            eachPixel(width, height, [Math.min(ax, bx) - reach, Math.max(ax, bx) + reach], [Math.min(ay, by) - reach, Math.max(ay, by) + reach], (index, gx, gy) => {
                // Square ended, as Onshape draws each line
                const along = ((gx - ax) * (bx - ax) + (gy - ay) * (by - ay)) / length;
                const aside = Math.abs((gx - ax) * (by - ay) - (gy - ay) * (bx - ax)) / length;
                const covered = covers(half - aside) * clamp(Math.min(along, length - along) + 1);
                if (covered > (coverage.get(index) ?? 0)) coverage.set(index, covered);
            });
        }
        for (const [index, covered] of coverage) paint(index, shape.color, covered);
    }
}

/** Calls `visit` with each pixel in a box, and its middle. */
function eachPixel(width: number, height: number, [left, right]: [number, number], [top, bottom]: [number, number], visit: (index: number, x: number, y: number) => void): void {
    for (let y = Math.max(Math.floor(top), 0); y <= Math.min(Math.ceil(bottom), height - 1); y++) {
        for (let x = Math.max(Math.floor(left), 0); x <= Math.min(Math.ceil(right), width - 1); x++) visit(y * width + x, x + 0.5, y + 0.5);
    }
}

/** `mesh`'s primitives, edges and mate connectors, but for what `occluders`, not drawn, hide. */
function draw(
    mesh: PartMesh,
    { right, up, toward, fit, toScreen }: Projection,
    width: number,
    height: number,
    supersample: number,
    mateScale: number,
    edgeColor = EDGE_COLOR,
    occluders: readonly Primitive[] = []
): Image {
    const nx = width * supersample;
    const ny = height * supersample;

    const image = new Float32Array(nx * ny * 3);
    const covered = new Uint8Array(nx * ny);
    const depths = new Float32Array(nx * ny).fill(-Infinity);
    const lightA = unit(add(add(scale(right, 0.4), scale(up, 0.8)), scale(toward, 0.9)));
    const lightB = unit(add(add(scale(right, -0.7), scale(up, -0.2)), scale(toward, 0.5)));
    const half = unit(add(lightA, toward));
    const metallic = mesh.metallic;

    // Depth first, so only each sample's nearest triangle is shaded
    const nearest = new Int32Array(nx * ny).fill(-1);
    /** Which of `surfaces` that triangle is of */
    const owners = new Int32Array(nx * ny);
    const surfaces: Surface[] = [];
    const occluding = new Set(occluders);
    for (const primitive of [...occluders, ...mesh.primitives]) {
        const { color, positions, normals, indices, thread } = primitive;
        const count = positions.length / 3;
        const surface: Surface = {
            // Lit in linear light
            color: color.slice(0, 3).map((c) => c ** 2.2) as Vec3,
            normals,
            indices,
            x: new Float64Array(count),
            y: new Float64Array(count),
            positions,
            thread,
            // A turn's height on the image, in pixels
            strength: thread ? threadStrength((thread.pitch * fit * Math.hypot(dot(thread.axis, right), dot(thread.axis, up))) / supersample) : 0
        };
        const owner = surfaces.push(surface) - 1;
        const occludes = occluding.has(primitive);
        // Set back a little, so highlighting one of the part's own faces shows
        const setBack = occludes ? 2 / fit : 0;
        const { x: sx, y: sy } = surface;
        const sz = new Float64Array(count);
        for (let i = 0; i < count; i++) {
            [sx[i], sy[i], sz[i]] = toScreen([positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!]);
        }
        for (let t = 0; t < indices.length; t += 3) {
            const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
            const [ax, ay, az] = [sx[a]!, sy[a]!, sz[a]!];
            const [bx, by, bz] = [sx[b]!, sy[b]!, sz[b]!];
            const [cx, cy, cz] = [sx[c]!, sy[c]!, sz[c]!];
            const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
            if (Math.abs(area) < 1e-12) continue;
            const xmin = Math.max(Math.floor(Math.min(ax, bx, cx)), 0);
            const xmax = Math.min(Math.ceil(Math.max(ax, bx, cx)), nx - 1);
            const ymin = Math.max(Math.floor(Math.min(ay, by, cy)), 0);
            const ymax = Math.min(Math.ceil(Math.max(ay, by, cy)), ny - 1);
            for (let y = ymin; y <= ymax; y++) {
                const gy = y + 0.5;
                for (let x = xmin; x <= xmax; x++) {
                    const gx = x + 0.5;
                    const w0 = ((bx - gx) * (cy - gy) - (by - gy) * (cx - gx)) / area;
                    if (w0 < -1e-6) continue;
                    const w1 = ((cx - gx) * (ay - gy) - (cy - gy) * (ax - gx)) / area;
                    const w2 = 1 - w0 - w1;
                    if (w1 < -1e-6 || w2 < -1e-6) continue;
                    const depth = w0 * az + w1 * bz + w2 * cz - setBack;
                    const index = y * nx + x;
                    if (!(depth > depths[index]!)) continue;
                    depths[index] = depth;
                    nearest[index] = occludes ? -1 : t;
                    owners[index] = owner;
                }
            }
        }
    }

    const painted = mesh.decals && paintDecals(mesh.decals, toScreen, nx, ny, depths, 0.5 / fit);

    // Written out by component: this runs for every sample of every thumbnail
    for (let index = 0; index < nearest.length; index++) {
        if (nearest[index]! < 0) continue;
        covered[index] = 1;
        const surface = surfaces[owners[index]!]!;
        const first = nearest[index]!;
        const { x: sx, y: sy, indices, normals, color, positions, thread, strength } = surface;
        const [a, b, c] = [indices[first]!, indices[first + 1]!, indices[first + 2]!];
        const gx = (index % nx) + 0.5;
        const gy = Math.floor(index / nx) + 0.5;
        const area = (sx[b]! - sx[a]!) * (sy[c]! - sy[a]!) - (sy[b]! - sy[a]!) * (sx[c]! - sx[a]!);
        const w0 = ((sx[b]! - gx) * (sy[c]! - gy) - (sy[b]! - gy) * (sx[c]! - gx)) / area;
        const w1 = ((sx[c]! - gx) * (sy[a]! - gy) - (sy[c]! - gy) * (sx[a]! - gx)) / area;
        const w2 = 1 - w0 - w1;
        let n0 = normals[a * 3]! * w0 + normals[b * 3]! * w1 + normals[c * 3]! * w2;
        let n1 = normals[a * 3 + 1]! * w0 + normals[b * 3 + 1]! * w1 + normals[c * 3 + 1]! * w2;
        let n2 = normals[a * 3 + 2]! * w0 + normals[b * 3 + 2]! * w1 + normals[c * 3 + 2]! * w2;
        // Toward the viewer, and of length 1
        const length = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2) || 1;
        const facing = (n0 * toward[0] + n1 * toward[1] + n2 * toward[2] < 0 ? -1 : 1) / length;
        n0 *= facing;
        n1 *= facing;
        n2 *= facing;
        let shade = 1;
        if (thread && strength > 0) {
            const at = threadAt(
                thread,
                positions[a * 3]! * w0 + positions[b * 3]! * w1 + positions[c * 3]! * w2,
                positions[a * 3 + 1]! * w0 + positions[b * 3 + 1]! * w1 + positions[c * 3 + 1]! * w2,
                positions[a * 3 + 2]! * w0 + positions[b * 3 + 2]! * w1 + positions[c * 3 + 2]! * w2
            );
            if (at) {
                // The axis is square to the face's normal
                const tilt = at.tilt * strength;
                const flank = Math.sqrt(1 + tilt * tilt);
                n0 = (n0 + thread.axis[0] * tilt) / flank;
                n1 = (n1 + thread.axis[1] * tilt) / flank;
                n2 = (n2 + thread.axis[2] * tilt) / flank;
                shade = 1 + (at.shade - 1) * strength;
            }
        }
        const diffuse =
            0.62 * clamp(n0 * lightA[0] + n1 * lightA[1] + n2 * lightA[2]) + 0.22 * clamp(n0 * lightB[0] + n1 * lightB[1] + n2 * lightB[2]);
        const ambient = 0.2 + 0.08 * Math.max(-1, Math.min(1, n2));
        const highlight = clamp(n0 * half[0] + n1 * half[1] + n2 * half[2]) ** 2;
        const highlight4 = highlight * highlight * highlight * highlight;
        // To the 24th power on metal, and the 40th on the rest
        const specular = metallic ? highlight4 ** 3 * 0.45 : highlight4 ** 5 * 0.22;
        const ink = painted ? painted[index * 4 + 3]! : 0;
        for (let k = 0; k < 3; k++) {
            const own = ink > 0 ? color[k]! * (1 - ink) + painted![index * 4 + k]! * ink : color[k]!;
            const base = own * shade * (ambient + diffuse * (1 - 0.35 * metallic));
            const tint = own * metallic + (1 - metallic);
            image[index * 3 + k] = encoded(clamp(base + specular * tint));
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
                        for (let k = 0; k < 3; k++) image[(cy * nx + cx) * 3 + k] = edgeColor[k]!;
                        covered[cy * nx + cx] = 1;
                    }
                }
            }
        }
    }

    if (mateScale > 0) {
        const scaled = mateScale * supersample;
        for (const connector of mesh.mateConnectors) {
            const [ox, oy] = toScreen(connector.origin);
            const x = unit(connector.xAxis);
            const z = unit(connector.zAxis);
            const y = cross(z, x);
            const place = (p: Vec3): [number, number] => {
                const offset = add(add(scale(x, p[0]), scale(y, p[1])), scale(z, p[2]));
                return [ox + dot(offset, right) * scaled, oy - dot(offset, up) * scaled];
            };
            drawGlyph(image, covered, nx, ny, place, scaled);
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

/** Half as wide and high, each pixel the average of the four it covers. */
function halved({ width, height, rgba }: Pixels): Pixels {
    const half = { width: Math.max(width >> 1, 1), height: Math.max(height >> 1, 1) };
    const out = new Uint8Array(half.width * half.height * 4);
    for (let y = 0; y < half.height; y++) {
        for (let x = 0; x < half.width; x++) {
            const sum = [0, 0, 0, 0];
            for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
                const at = (Math.min(y * 2 + dy, height - 1) * width + Math.min(x * 2 + dx, width - 1)) * 4;
                const alpha = rgba[at + 3]!;
                for (let k = 0; k < 3; k++) sum[k]! += rgba[at + k]! * alpha;
                sum[3]! += alpha;
            }
            const to = (y * half.width + x) * 4;
            for (let k = 0; k < 3; k++) out[to + k] = sum[3] ? sum[k]! / sum[3] : 0;
            out[to + 3] = sum[3]! / 4;
        }
    }
    return { ...half, rgba: out };
}

/** What decals color the samples they show on: linear light, and how much of it covers the face's own color. */
function paintDecals(decals: readonly MeshDecal[], toScreen: (p: Vec3) => Vec3, nx: number, ny: number, depths: Float32Array, bias: number): Float32Array {
    const painted = new Float32Array(nx * ny * 4);
    // An assembly's copies of a part have the same ones
    const read = new Map<string, Pixels[]>();
    for (const { image, positions, uvs } of decals) {
        const levels = read.get(image) ?? [decodePng(pngOf(image))];
        read.set(image, levels);
        for (let t = 0; t < uvs.length / 2; t += 3) {
            const corners = [t, t + 1, t + 2].map((i) => {
                const [x, y, z] = toScreen([positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!]);
                return { x, y, z, u: uvs[i * 2]!, v: uvs[i * 2 + 1]! };
            });
            const [a, b, c] = corners as [(typeof corners)[0], (typeof corners)[0], (typeof corners)[0]];
            const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
            if (Math.abs(area) < 1e-9) continue;
            // As many of the image's pixels as samples, or it would sparkle
            const texels = Math.abs((b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u)) * levels[0]!.width * levels[0]!.height;
            const level = Math.min(Math.max(Math.round(Math.log2(texels / Math.abs(area)) / 2), 0), 8);
            while (levels.length <= level) levels.push(halved(levels[levels.length - 1]!));
            const { width, height, rgba } = levels[level]!;
            const across = [a.x, b.x, c.x];
            const down = [a.y, b.y, c.y];
            eachPixel(nx, ny, [Math.min(...across), Math.max(...across)], [Math.min(...down), Math.max(...down)], (index, gx, gy) => {
                const w0 = ((b.x - gx) * (c.y - gy) - (b.y - gy) * (c.x - gx)) / area;
                const w1 = ((c.x - gx) * (a.y - gy) - (c.y - gy) * (a.x - gx)) / area;
                const w2 = 1 - w0 - w1;
                if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) return;
                if (w0 * a.z + w1 * b.z + w2 * c.z + bias < depths[index]!) return;
                const u = w0 * a.u + w1 * b.u + w2 * c.u;
                const v = w0 * a.v + w1 * b.v + w2 * c.v;
                if (u < 0 || u >= 1 || v <= 0 || v > 1) return;
                const at = (Math.floor((1 - v) * height) * width + Math.floor(u * width)) * 4;
                const ink = rgba[at + 3]! / 255;
                if (ink === 0) return;
                const under = painted[index * 4 + 3]! * (1 - ink);
                for (let k = 0; k < 3; k++) {
                    painted[index * 4 + k] = ((rgba[at + k]! / 255) ** 2.2 * ink + painted[index * 4 + k]! * under) / (ink + under);
                }
                painted[index * 4 + 3] = ink + under;
            });
        }
    }
    return painted;
}

/** Draws a mate connector over what's drawn: its fill (solid where nothing's behind it), then its strokes. */
function drawGlyph(image: Float32Array, covered: Uint8Array, nx: number, ny: number, place: (p: Vec3) => [number, number], scaled: number): void {
    const paint = (index: number, color: Vec3, alpha: number) => {
        const over = covered[index] ? alpha : 1;
        for (let k = 0; k < 3; k++) image[index * 3 + k] = image[index * 3 + k]! * (1 - over) + color[k]! * over;
        covered[index] = 1;
    };
    // Each sample once: triangles share edges
    const filled = new Set<number>();
    for (const triangle of MATE_GLYPH.fill.triangles) {
        const [[ax, ay], [bx, by], [cx, cy]] = triangle.map(place) as [[number, number], [number, number], [number, number]];
        const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (Math.abs(area) < 1e-9) continue;
        for (let py = Math.max(Math.floor(Math.min(ay, by, cy)), 0); py <= Math.min(Math.ceil(Math.max(ay, by, cy)), ny - 1); py++) {
            for (let px = Math.max(Math.floor(Math.min(ax, bx, cx)), 0); px <= Math.min(Math.ceil(Math.max(ax, bx, cx)), nx - 1); px++) {
                const [gx, gy] = [px + 0.5, py + 0.5];
                const w0 = ((bx - gx) * (cy - gy) - (by - gy) * (cx - gx)) / area;
                const w1 = ((cx - gx) * (ay - gy) - (cy - gy) * (ax - gx)) / area;
                if (w0 >= -1e-6 && w1 >= -1e-6 && w0 + w1 <= 1 + 1e-6) filled.add(py * nx + px);
            }
        }
    }
    for (const index of filled) paint(index, MATE_GLYPH.fill.color, MATE_GLYPH.fill.alpha);
    for (const { points, color, width } of MATE_GLYPH.strokes) {
        const radius = (width * scaled) / 2;
        const placed = points.map(place);
        for (let i = 0; i + 1 < placed.length; i++) {
            const [[ax, ay], [bx, by]] = [placed[i]!, placed[i + 1]!];
            const length2 = (bx - ax) ** 2 + (by - ay) ** 2;
            for (let py = Math.max(Math.floor(Math.min(ay, by) - radius), 0); py <= Math.min(Math.ceil(Math.max(ay, by) + radius), ny - 1); py++) {
                for (let px = Math.max(Math.floor(Math.min(ax, bx) - radius), 0); px <= Math.min(Math.ceil(Math.max(ax, bx) + radius), nx - 1); px++) {
                    const [gx, gy] = [px + 0.5, py + 0.5];
                    const along = length2 ? clamp(((gx - ax) * (bx - ax) + (gy - ay) * (by - ay)) / length2) : 0;
                    if (Math.hypot(gx - ax - along * (bx - ax), gy - ay - along * (by - ay)) <= radius) paint(py * nx + px, color, 1);
                }
            }
        }
    }
}

function clamp(value: number): number {
    return value < 0 ? 0 : value > 1 ? 1 : value;
}

const GAMMA_STEPS = 16384;
const GAMMA = Float32Array.from({ length: GAMMA_STEPS + 2 }, (_, i) => (i / GAMMA_STEPS) ** (1 / 2.2));

/** Linear light (0 to 1) as it's shown, from a table: a power for every sample is most of a render's time. */
function encoded(value: number): number {
    const at = value * GAMMA_STEPS;
    const i = Math.floor(at);
    return GAMMA[i]! + (GAMMA[i + 1]! - GAMMA[i]!) * (at - i);
}

/** The image as a PNG's bytes (8-bit RGBA). */
export function png(image: Image): Uint8Array {
    const { width, height, pixels, alpha } = image;
    const rgba = new Uint8Array(width * height * 4);
    for (let i = 0; i < alpha.length; i++) {
        for (let k = 0; k < 3; k++) rgba[i * 4 + k] = Math.round(clamp(pixels[i * 3 + k]!) * 255);
        rgba[i * 4 + 3] = Math.round(clamp(alpha[i]!) * 255);
    }
    return encodePng({ width, height, rgba });
}
