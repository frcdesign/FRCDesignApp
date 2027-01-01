/**
 * A part's decals, placed from the mesh its previews draw: STEP files leave
 * them out, so an add-in puts each back itself. What a program's own units and
 * settings need is worked out here, where it can change without a new add-in.
 */
import { CadHost } from "@backend/features/cad/contract";
import type { PageDecal, PageMesh } from "../../../../fs/src/cli/page-mesh.ts";
import {
    base64,
    decodePng,
    encodePng,
    pngOf,
    pngSize
} from "../../../../fs/src/util/png.ts";
import { fromBase64 } from "../../../../skill/src/assembly/mesh-pack.ts";

type Vec3 = [number, number, number];
type Vec2 = [number, number];

/** In the part's coordinates, in meters; the directions are unit vectors. */
export interface PlacedDecal {
    /** A PNG. */
    image: Uint8Array;
    /** The image's middle, always on the face it's printed on. */
    center: Vec3;
    /** Out of the face at the middle. */
    normal: Vec3;
    /** The image's left to right, and its bottom to top, at the middle. */
    across: Vec3;
    up: Vec3;
    /** Around the face, on a round one. */
    width: number;
    height: number;
    /** A round face's; absent on a flat one. */
    radius?: number;
}

interface Corner {
    at: Vec3;
    normal: Vec3;
    uv: Vec2;
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Vec3, b: Vec3): Vec3 => [
    a[0] - b[0],
    a[1] - b[1],
    a[2] - b[2]
];
const plus = (a: Vec3, b: Vec3, scale = 1): Vec3 => [
    a[0] + b[0] * scale,
    a[1] + b[1] * scale,
    a[2] + b[2] * scale
];
const cross = (a: Vec3, b: Vec3): Vec3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
];
const length = (a: Vec3) => Math.sqrt(dot(a, a));
const unit = (a: Vec3) => plus([0, 0, 0], a, 1 / length(a));

function trianglesOf(decal: PageDecal): Corner[][] {
    const floats = (text: string) => new Float32Array(fromBase64(text));
    const [positions, normals, uvs] = [
        floats(decal.positions),
        floats(decal.normals),
        floats(decal.uvs)
    ];
    const vector = (values: Float32Array, i: number): Vec3 => [
        values[3 * i],
        values[3 * i + 1],
        values[3 * i + 2]
    ];
    const corners = Array.from({ length: uvs.length / 2 }, (_, i) => ({
        at: vector(positions, i),
        normal: unit(vector(normals, i)),
        uv: [uvs[2 * i], uvs[2 * i + 1]] as Vec2
    }));
    return Array.from({ length: corners.length / 3 }, (_, t) =>
        corners.slice(3 * t, 3 * t + 3)
    );
}

/** Twice the image's area a triangle covers, signed. */
function uvArea([a, b, c]: Corner[]): number {
    return (
        (b.uv[0] - a.uv[0]) * (c.uv[1] - a.uv[1]) -
        (c.uv[0] - a.uv[0]) * (b.uv[1] - a.uv[1])
    );
}

/** A face as a flat sheet: a point's place on it in meters, and back. */
interface Sheet {
    flatten: (point: Vec3) => Vec2;
    raise: (place: Vec2) => { at: Vec3; normal: Vec3; axes: [Vec3, Vec3] };
    radius?: number;
}

function flatSheet({ at: origin, normal }: Corner): Sheet {
    const x = unit(
        cross(normal, Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])
    );
    const y = cross(normal, x);
    return {
        flatten: (point) => {
            const from = minus(point, origin);
            return [dot(from, x), dot(from, y)];
        },
        raise: ([s, t]) => ({
            at: plus(plus(origin, x, s), y, t),
            normal,
            axes: [x, y]
        })
    };
}

/** Unrolled from the first corner, which is at most half a turn from the rest. */
function roundSheet(first: Corner, other: Corner): Sheet {
    const axis = unit(cross(first.normal, other.normal));
    const chord = minus(other.at, first.at);
    const turned = minus(other.normal, first.normal);
    // Negative inside a hole, whose normals point at its axis
    const radius =
        dot(plus(chord, axis, -dot(chord, axis)), turned) / dot(turned, turned);
    const middle = plus(first.at, first.normal, -radius);
    const x = first.normal;
    const y = cross(axis, x);
    return {
        radius: Math.abs(radius),
        flatten: (point) => {
            const from = minus(point, middle);
            const angle = Math.atan2(
                dot(from, y) / radius,
                dot(from, x) / radius
            );
            return [angle * radius, dot(from, axis)];
        },
        raise: ([s, t]) => {
            const angle = s / radius;
            const normal = plus(
                plus([0, 0, 0], x, Math.cos(angle)),
                y,
                Math.sin(angle)
            );
            return {
                at: plus(plus(middle, normal, radius), axis, t),
                normal,
                axes: [cross(axis, normal), axis]
            };
        }
    };
}

function sheetOf(corners: Corner[]): Sheet {
    const [first] = corners;
    // Square to the first is the best measure of a round face's axis
    const other = corners.reduce((best, corner) =>
        Math.abs(dot(corner.normal, first.normal)) <
        Math.abs(dot(best.normal, first.normal))
            ? corner
            : best
    );
    return dot(other.normal, first.normal) > 1 - 1e-5
        ? flatSheet(first)
        : roundSheet(first, other);
}

/** The point of a triangle nearest a point, both on the image. */
function nearest(triangle: Corner[], [u, v]: Vec2): Vec2 {
    const area = uvArea(triangle);
    const inside = triangle.every((_, i) => {
        const next = triangle[(i + 1) % 3];
        const corner = { ...triangle[i], uv: [u, v] as Vec2 };
        return uvArea([triangle[i], next, corner]) * area >= 0;
    });
    if (inside) return [u, v];
    // Its own middle, which is well inside the face
    return [0, 1].map(
        (k) => triangle.reduce((sum, { uv }) => sum + uv[k], 0) / 3
    ) as Vec2;
}

/**
 * Where on the image to call its middle: its own, or, where that's over a
 * hole, a point near it. Both programs place a decal by a point on its face.
 */
function middleOnFace(triangles: Corner[][]): Vec2 {
    const distance = ([u, v]: Vec2) => Math.hypot(u - 0.5, v - 0.5);
    return triangles
        .map((triangle) => nearest(triangle, [0.5, 0.5]))
        .reduce((best, point) =>
            distance(point) < distance(best) ? point : best
        );
}

/** Adds clear pixels to an image until `middle` is its middle. */
function recenter(image: string, middle: Vec2) {
    const { width, height, rgba } = decodePng(pngOf(image));
    const [x, y] = [
        Math.round(middle[0] * width),
        Math.round((1 - middle[1]) * height)
    ];
    const [halfWidth, halfHeight] = [
        Math.max(x, width - x),
        Math.max(y, height - y)
    ];
    const [wide, high] = [2 * halfWidth, 2 * halfHeight];
    const padded = new Uint8Array(wide * high * 4);
    for (let row = 0; row < height; row++) {
        const start = ((row + halfHeight - y) * wide + halfWidth - x) * 4;
        padded.set(
            rgba.subarray(row * width * 4, (row + 1) * width * 4),
            start
        );
    }
    return {
        png: encodePng({ width: wide, height: high, rgba: padded }),
        middle: [x / width, 1 - y / height] as Vec2,
        grown: [wide / width, high / height]
    };
}

function placeDecal(decal: PageDecal): PlacedDecal | undefined {
    const triangles = trianglesOf(decal).filter(
        (triangle) => Math.abs(uvArea(triangle)) > 1e-9
    );
    if (triangles.length === 0) return undefined;
    const largest = triangles.reduce((best, triangle) =>
        Math.abs(uvArea(triangle)) > Math.abs(uvArea(best)) ? triangle : best
    );
    const sheet = sheetOf([...largest, ...triangles.flat()]);

    // How far the sheet moves per image across, and up, from one triangle
    const [a, b, c] = largest.map(({ at, uv }) => ({
        uv,
        place: sheet.flatten(at)
    }));
    const [du1, dv1] = [b.uv[0] - a.uv[0], b.uv[1] - a.uv[1]];
    const [du2, dv2] = [c.uv[0] - a.uv[0], c.uv[1] - a.uv[1]];
    const area = du1 * dv2 - du2 * dv1;
    const perImage = (k: 0 | 1): [across: number, up: number] => {
        const [d1, d2] = [b.place[k] - a.place[k], c.place[k] - a.place[k]];
        return [(d1 * dv2 - d2 * dv1) / area, (d2 * du1 - d1 * du2) / area];
    };
    const [[acrossS, upS], [acrossT, upT]] = [perImage(0), perImage(1)];

    let image = pngOf(decal.image);
    let middle = middleOnFace(triangles);
    let grown = [1, 1];
    if (middle[0] !== 0.5 || middle[1] !== 0.5) {
        ({ png: image, middle, grown } = recenter(decal.image, middle));
    }
    const [u, v] = [middle[0] - a.uv[0], middle[1] - a.uv[1]];
    const { at, normal, axes } = sheet.raise([
        a.place[0] + acrossS * u + upS * v,
        a.place[1] + acrossT * u + upT * v
    ]);
    const direction = (s: number, t: number) =>
        plus(plus([0, 0, 0], axes[0], s), axes[1], t);
    const across = direction(acrossS, acrossT);
    const up = direction(upS, upT);
    return {
        image,
        center: at,
        normal,
        across: unit(across),
        up: unit(up),
        width: length(across) * grown[0],
        height: length(up) * grown[1],
        ...(sheet.radius !== undefined && { radius: sheet.radius })
    };
}

export function placeDecals(mesh: PageMesh): PlacedDecal[] {
    return (mesh.decals ?? []).flatMap((decal) => placeDecal(decal) ?? []);
}

/** `Decal.transform`, row by row, in Fusion's centimeters. */
export interface FusionDecal {
    /** Base64 encoded. */
    image: string;
    /** On the face it goes on. */
    point: Vec3;
    transform: number[];
}

/** 96 to the inch: what Fusion takes an image to be when it doesn't say. */
const PIXELS_PER_METER = 3780;

/** A PNG's `pHYs` chunk saying {@link PIXELS_PER_METER}, checksum and all. */
const DENSITY_CHUNK = [
    0x00, 0x00, 0x00, 0x09, 0x70, 0x48, 0x59, 0x73, 0x00, 0x00, 0x0e, 0xc4,
    0x00, 0x00, 0x0e, 0xc4, 0x01, 0x95, 0x2b, 0x0e, 0x1b
];

/** Past a PNG's signature and header, where `pHYs` may go. */
const HEADER_END = 33;

function withDensity(png: Uint8Array): Uint8Array {
    return Uint8Array.from([
        ...png.subarray(0, HEADER_END),
        ...DENSITY_CHUNK,
        ...png.subarray(HEADER_END)
    ]);
}

function toFusion(decal: PlacedDecal): FusionDecal {
    const [pixelsWide, pixelsHigh] = pngSize(decal.image);
    const point = decal.center.map((value) => value * 100) as Vec3;
    const scaled = (direction: Vec3, size: number, pixels: number) =>
        plus([0, 0, 0], direction, (size * PIXELS_PER_METER) / pixels);
    const columns = [
        scaled(decal.across, decal.width, pixelsWide),
        scaled(decal.up, decal.height, pixelsHigh),
        decal.normal,
        point
    ];
    return {
        image: base64(withDensity(decal.image)),
        point,
        transform: [
            ...[0, 1, 2].flatMap((row) => columns.map((column) => column[row])),
            ...[0, 0, 0, 1]
        ]
    };
}

/** `IRenderMaterial.MappingType`. */
export enum SolidworksMapping {
    /** Wraps a face as a label does. */
    SURFACE = 0,
    /** Prints through to the far side of a round face. */
    PROJECTION = 1
}

/** In SOLIDWORKS's meters. */
export interface SolidworksDecal {
    /** Base64 encoded. */
    image: string;
    /** The image's middle, on the face it goes on. */
    point: Vec3;
    across: Vec3;
    up: Vec3;
    width: number;
    height: number;
    mapping: SolidworksMapping;
}

function toSolidworks(decal: PlacedDecal): SolidworksDecal {
    return {
        image: base64(decal.image),
        point: decal.center,
        across: decal.across,
        up: decal.up,
        width: decal.width,
        height: decal.height,
        mapping:
            decal.radius === undefined
                ? SolidworksMapping.PROJECTION
                : SolidworksMapping.SURFACE
    };
}

export type CadDecal = FusionDecal | SolidworksDecal;

export function cadDecals(host: CadHost, mesh: PageMesh): CadDecal[] {
    const placed = placeDecals(mesh);
    switch (host) {
        case CadHost.FUSION:
            return placed.map(toFusion);
        case CadHost.SOLIDWORKS:
            return placed.map(toSolidworks);
    }
}
