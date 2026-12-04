/**
 * `skText`'s text, laid out as the evaluator draws it: each character's outline from `fonts.ts`, as lines, and a
 * construction box round it, as Onshape draws one. Its quadratic curves are drawn as short lines: OpenCascade's booleans
 * cut planar faces many times faster than splines', and an engraving's curves are too small to tell apart.
 *
 * The first line fills the box's height: from the font's ascender down to its descender, its baseline that far below
 * the box's top. Characters follow one another by their advances, without kerning, and one the font has no glyph for
 * takes no room. A font `fonts.ts` doesn't have is
 * drawn in Open Sans, bold where its name says so. How Onshape fits a font to the box is unverified (docs/ONSHAPE.md).
 */

import { FONTS } from "./fonts.ts";
import type { Point } from "./sketch.ts";

/** A glyph: its advance, and its contours, each its points as `[x, y, onCurve]` flattened, in font units. */
export interface Glyph {
    advance: number;
    contours: number[][];
}

/** A font's metrics, in font units, and its glyphs by character (`fs/src/cli/gen-fonts.ts` reads them). */
export interface Font {
    unitsPerEm: number;
    ascender: number;
    descender: number;
    lineGap: number;
    glyphs: Record<string, Glyph>;
}

/** A line of a character's outline. */
export type Outline = [Point, Point];

export interface TextLayout {
    outlines: Outline[];
    /** The construction box round the text, as lines: its left, top, right and bottom. */
    box: [Point, Point][];
}

export interface TextOptions {
    text: string;
    fontName: string;
    firstCorner: Point;
    secondCorner: Point;
    mirrorHorizontal: boolean;
    mirrorVertical: boolean;
}

/** The font `fontName` (like `OpenSans-Bold.ttf`) is drawn in. */
export function fontFor(fontName: string): Font {
    const name = fontName.replace(/\.(ttf|otf)$/i, "");
    return FONTS[name] ?? FONTS[/bold/i.test(name) ? "OpenSans-Bold" : "OpenSans-Regular"]!;
}

// Lines each quadratic curve is drawn as
const CURVE_SEGMENTS = 6;

/** A contour's outline, in font units: lines between its points on the curve, and along its quadratic curves. */
function contourOutlines(contour: readonly number[]): Outline[] {
    const points: { x: number; y: number; on: boolean }[] = [];
    for (let i = 0; i < contour.length; i += 3) points.push({ x: contour[i]!, y: contour[i + 1]!, on: contour[i + 2] === 1 });
    if (points.length < 2) return [];
    // Between two points off the curve is one on it, halfway
    const expanded: typeof points = [];
    for (let i = 0; i < points.length; i++) {
        const point = points[i]!;
        const next = points[(i + 1) % points.length]!;
        expanded.push(point);
        if (!point.on && !next.on) expanded.push({ x: (point.x + next.x) / 2, y: (point.y + next.y) / 2, on: true });
    }
    const start = expanded.findIndex((point) => point.on);
    const ordered = [...expanded.slice(start), ...expanded.slice(0, start)];
    const outlines: Outline[] = [];
    let i = 0;
    while (i < ordered.length) {
        const from = ordered[i]!;
        const next = ordered[(i + 1) % ordered.length]!;
        if (next.on) {
            if (from.x !== next.x || from.y !== next.y) {
                outlines.push([[from.x, from.y], [next.x, next.y]]);
            }
            i += 1;
            continue;
        }
        const to = ordered[(i + 2) % ordered.length]!;
        let previous: Point = [from.x, from.y];
        for (let k = 1; k <= CURVE_SEGMENTS; k++) {
            const t = k / CURVE_SEGMENTS;
            const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
            const point: Point = [a * from.x + b * next.x + c * to.x, a * from.y + b * next.y + c * to.y];
            outlines.push([previous, point]);
            previous = point;
        }
        i += 2;
    }
    return outlines;
}

/** Lays `text` out in its box, in the sketch's units (meters). */
export function layOutText(options: TextOptions): TextLayout {
    const font = fontFor(options.fontName);
    const left = Math.min(options.firstCorner[0], options.secondCorner[0]);
    const [bottom, top] = [Math.min(options.firstCorner[1], options.secondCorner[1]), Math.max(options.firstCorner[1], options.secondCorner[1])];
    const scale = (top - bottom) / (font.ascender - font.descender);
    const lineHeight = (font.ascender - font.descender + font.lineGap) * scale;

    const lines = options.text.split("\n");
    let width = 0;
    const placed: Outline[] = [];
    lines.forEach((line, row) => {
        const baseline = top - font.ascender * scale - row * lineHeight;
        let x = left;
        for (const character of line) {
            // Drawn as nothing, as `arcTextLayout` (core/text.fs) takes Onshape to draw it
            const glyph = font.glyphs[character];
            if (glyph === undefined) continue;
            for (const contour of glyph.contours) {
                for (const outline of contourOutlines(contour)) {
                    placed.push(outline.map(([u, v]): Point => [x + u * scale, baseline + v * scale]) as Outline);
                }
            }
            x += glyph.advance * scale;
        }
        width = Math.max(width, x - left);
    });

    // Mirrored about the middle of the text, across or up and down
    const middle: Point = [left + width / 2, (top + bottom) / 2];
    const place = ([x, y]: Point): Point => [options.mirrorHorizontal ? 2 * middle[0] - x : x, options.mirrorVertical ? 2 * middle[1] - y : y];
    const outlines = placed.map(([start, end]): Outline => [place(start), place(end)]);
    const corners: Point[] = [place([left, bottom]), place([left, top]), place([left + width, top]), place([left + width, bottom])];
    const box: [Point, Point][] = [
        [corners[0]!, corners[1]!],
        [corners[1]!, corners[2]!],
        [corners[2]!, corners[3]!],
        [corners[3]!, corners[0]!]
    ];
    return { outlines, box };
}
