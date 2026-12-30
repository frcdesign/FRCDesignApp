/**
 * Draws decals' images from outlines, so an image is made from its definition as everything else `fs gen` writes is. A
 * definition gives the PNG to EXPORTS, and where it goes on its face to its Feature Studio (`placement`).
 */

import { encodePng, type Pixels } from "../util/png.ts";
import { fsFields } from "./part-sets.ts";
import { number } from "./tables.ts";

/** Shapes in one color, over the layers before it. */
export interface ArtLayer {
    /** `#RRGGBB` */
    color: string;
    /** Each a shape's loops, joined by `|`, one inside another a hole: points as `x,y`, in hundredths of a millimeter */
    shapes: string[];
}

/** Shapes scaled about their own origin, then moved, in hundredths of a millimeter. */
export const placed = (shapes: string[], scale: number, x: number, y: number): string[] =>
    shapes.map((shape) => shape.replace(/(-?\d+),(-?\d+)/g, (_, across: string, up: string) => `${Math.round(Number(across) * scale + x)},${Math.round(Number(up) * scale + y)}`));

type Point = [number, number];

export interface DecalOptions {
    /** Turns a point of the outlines to where it's seen looking at the face: across, then up, in millimeters. */
    place?: (point: Point) => Point;
    pixelsPerMm?: number;
}

const SUPERSAMPLE = 4;
/** Clear around the art, in pixels, so its edges aren't cut off. */
const BORDER = 2;
/** The largest Onshape takes. */
const MOST_PIXELS = 4096;

export class Decal {
    /** Its image, drawn when it's asked for: what reads a definition for its tables doesn't need it. */
    readonly png: () => Uint8Array;
    /** Its image's, in millimeters. */
    readonly width: number;
    readonly height: number;
    readonly center: Point;

    constructor(layers: readonly ArtLayer[], { place = (point) => point, pixelsPerMm = 20 }: DecalOptions = {}) {
        const drawn = layers.map(({ color, shapes }) => ({
            color: [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)),
            shapes: shapes.map((shape) => shape.split("|").map((loop) => loop.split(" ").map((point) => {
                const [x, y] = point.split(",").map(Number) as Point;
                return place([x / 100, y / 100]);
            })))
        }));
        const points = drawn.flatMap(({ shapes }) => shapes.flat(2));
        const [left, bottom] = [0, 1].map((k) => points.reduce((least, point) => Math.min(least, point[k]!), Infinity)) as Point;
        const [right, top] = [0, 1].map((k) => points.reduce((most, point) => Math.max(most, point[k]!), -Infinity)) as Point;
        const width = Math.ceil((right - left) * pixelsPerMm) + 2 * BORDER;
        const height = Math.ceil((top - bottom) * pixelsPerMm) + 2 * BORDER;
        if (Math.max(width, height) > MOST_PIXELS) throw new Error(`A decal can be at most ${MOST_PIXELS} pixels across`);
        this.width = width / pixelsPerMm;
        this.height = height / pixelsPerMm;
        this.center = [left - BORDER / pixelsPerMm + this.width / 2, top + BORDER / pixelsPerMm - this.height / 2];
        const toPixel = ([x, y]: Point): Point => [(x - left) * pixelsPerMm + BORDER, (top - y) * pixelsPerMm + BORDER];
        this.png = () => {
            const image: Pixels = { width, height, rgba: new Uint8Array(width * height * 4) };
            for (const { color, shapes } of drawn) {
                const covered = new Float32Array(width * height);
                for (const shape of shapes) cover(covered, width, shape.map((loop) => loop.map(toPixel)));
                paint(image, color, covered);
            }
            bleed(image);
            return encodePng(image);
        };
    }

    /** Where it goes, as a FeatureScript map: its image's size, and its center on its face. */
    placement(): string {
        const [x, y] = this.center.map((value) => number(Number(value.toFixed(4))));
        return fsFields({ width: `${number(this.width)} * millimeter`, height: `${number(this.height)} * millimeter`, center: `vector(${x}, ${y}) * millimeter` });
    }
}

/** Adds how much of each pixel a shape covers. */
function cover(covered: Float32Array, width: number, loops: Point[][]): void {
    const edges = loops.flatMap((loop) => loop.map((point, i): [Point, Point] => [point, loop[(i + 1) % loop.length]!]));
    const heights = edges.flat().map(([, y]) => y);
    for (let row = Math.floor(Math.min(...heights) * SUPERSAMPLE); row <= Math.max(...heights) * SUPERSAMPLE; row++) {
        const y = (row + 0.5) / SUPERSAMPLE;
        const crossings = edges
            .filter(([a, b]) => a[1] > y !== b[1] > y)
            .map(([a, b]) => a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]))
            .sort((a, b) => a - b);
        for (let i = 0; i + 1 < crossings.length; i += 2) {
            const [from, to] = [crossings[i]!, crossings[i + 1]!];
            for (let x = Math.floor(from); x < to; x++) {
                covered[Math.floor(y) * width + x]! += Math.max(Math.min(to, x + 1) - Math.max(from, x), 0) / SUPERSAMPLE;
            }
        }
    }
}

function paint({ rgba }: Pixels, color: number[], covered: Float32Array): void {
    covered.forEach((share, i) => {
        const over = Math.min(share, 1);
        if (over === 0) return;
        const under = (rgba[i * 4 + 3]! / 255) * (1 - over);
        for (let k = 0; k < 3; k++) rgba[i * 4 + k] = Math.round((color[k]! * over + rgba[i * 4 + k]! * under) / (over + under));
        rgba[i * 4 + 3] = Math.round((over + under) * 255);
    });
}

/** Colors the clear pixels beside the art as it is, or a viewer smoothing the image would edge it in black. */
function bleed({ width, height, rgba }: Pixels): void {
    const isDrawn = Uint8Array.from({ length: width * height }, (_, i) => rgba[i * 4 + 3]!);
    const beside = [-1, 1, -width, width, -width - 1, 1 - width, width - 1, width + 1];
    // Its border is clear, so none of these is off its edge
    for (let i = width + 1; i < isDrawn.length - width - 1; i++) {
        if (isDrawn[i]) continue;
        for (let k = 0; k < 8; k++) {
            const from = i + beside[k]!;
            if (!isDrawn[from]) continue;
            for (let c = 0; c < 3; c++) rgba[i * 4 + c] = rgba[from * 4 + c]!;
            break;
        }
    }
}
