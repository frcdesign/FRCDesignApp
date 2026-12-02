/**
 * Writes `fs/src/eval/fonts.ts`, which embeds the outlines of the fonts the evaluator draws `skText` with
 * (`fs/src/eval/text.ts`): each printable ASCII character's TrueType contours and advance, from the fonts in fs/fonts/,
 * so the evaluator reads no files and bundles anywhere. Run it after changing one of them:
 *
 *     npx tsx fs/src/cli/gen-fonts.ts
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { Font, Glyph } from "../eval/text.ts";

/** Each font's name in `skText`'s `fontName`, and its file in fs/fonts/. */
export const FONTS: [string, string][] = [
    ["OpenSans-Regular", "OpenSans-Regular.ttf"],
    ["OpenSans-Bold", "OpenSans-Bold.ttf"]
];

const FONT_DIR = fileURLToPath(new URL("../../fonts/", import.meta.url));
const FONTS_MODULE = fileURLToPath(new URL("../eval/fonts.ts", import.meta.url));

/** Reads a TrueType font's printable ASCII glyphs: its head, hhea, hmtx, cmap (format 4), loca and glyf tables. */
export function readFont(bytes: Uint8Array): Font {
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const tables = new Map<string, number>();
    for (let i = 0; i < data.getUint16(4); i++) {
        const record = 12 + i * 16;
        const tag = String.fromCharCode(...bytes.subarray(record, record + 4));
        tables.set(tag, data.getUint32(record + 8));
    }
    const table = (tag: string): number => {
        const offset = tables.get(tag);
        if (offset === undefined) throw new Error(`The font has no ${tag} table`);
        return offset;
    };

    const head = table("head");
    const unitsPerEm = data.getUint16(head + 18);
    const longLoca = data.getInt16(head + 50) === 1;
    const hhea = table("hhea");
    const metrics = data.getUint16(hhea + 34);
    const hmtx = table("hmtx");
    const advance = (glyph: number): number => data.getUint16(hmtx + 4 * Math.min(glyph, metrics - 1));
    const loca = table("loca");
    const glyf = table("glyf");
    const glyphOffset = (glyph: number): [number, number] =>
        longLoca
            ? [data.getUint32(loca + 4 * glyph), data.getUint32(loca + 4 * glyph + 4)]
            : [data.getUint16(loca + 2 * glyph) * 2, data.getUint16(loca + 2 * glyph + 2) * 2];

    // cmap: the Unicode BMP subtable, format 4
    const cmap = table("cmap");
    let subtable: number | undefined;
    for (let i = 0; i < data.getUint16(cmap + 2); i++) {
        const record = cmap + 4 + i * 8;
        const [platform, encoding] = [data.getUint16(record), data.getUint16(record + 2)];
        if ((platform === 3 && encoding === 1) || platform === 0) subtable = cmap + data.getUint32(record + 4);
    }
    if (subtable === undefined || data.getUint16(subtable) !== 4) throw new Error("The font has no format 4 cmap");
    const segments = data.getUint16(subtable + 6) / 2;
    const ends = subtable + 14;
    const starts = ends + 2 * segments + 2;
    const deltas = starts + 2 * segments;
    const rangeOffsets = deltas + 2 * segments;
    const glyphIndex = (code: number): number => {
        for (let i = 0; i < segments; i++) {
            if (data.getUint16(ends + 2 * i) < code) continue;
            const start = data.getUint16(starts + 2 * i);
            if (start > code) return 0;
            const rangeOffset = data.getUint16(rangeOffsets + 2 * i);
            const delta = data.getInt16(deltas + 2 * i);
            if (rangeOffset === 0) return (code + delta) & 0xffff;
            const index = data.getUint16(rangeOffsets + 2 * i + rangeOffset + 2 * (code - start));
            return index === 0 ? 0 : (index + delta) & 0xffff;
        }
        return 0;
    };

    const contoursOf = (glyph: number): number[][] => {
        const [start, end] = glyphOffset(glyph);
        if (end === start) return [];
        const at = glyf + start;
        const count = data.getInt16(at);
        if (count < 0) {
            // A composite: its components, each moved by its offset
            const contours: number[][] = [];
            let offset = at + 10;
            for (;;) {
                const flags = data.getUint16(offset);
                const component = data.getUint16(offset + 2);
                offset += 4;
                const words = (flags & 1) !== 0;
                if ((flags & 2) === 0) throw new Error("Composite glyphs placed by points aren't supported");
                const dx = words ? data.getInt16(offset) : data.getInt8(offset);
                const dy = words ? data.getInt16(offset + 2) : data.getInt8(offset + 1);
                offset += words ? 4 : 2;
                if ((flags & (0x08 | 0x40 | 0x80)) !== 0) throw new Error("Scaled composite glyphs aren't supported");
                for (const contour of contoursOf(component)) {
                    contours.push(contour.map((value, i) => (i % 3 === 0 ? value + dx : i % 3 === 1 ? value + dy : value)));
                }
                if ((flags & 0x20) === 0) break;
            }
            return contours;
        }
        const endPoints = Array.from({ length: count }, (_, i) => data.getUint16(at + 10 + 2 * i));
        const points = count === 0 ? 0 : endPoints[count - 1]! + 1;
        let offset = at + 10 + 2 * count;
        offset += 2 + data.getUint16(offset);
        const flags: number[] = [];
        while (flags.length < points) {
            const flag = data.getUint8(offset++);
            flags.push(flag);
            if ((flag & 8) !== 0) {
                const repeat = data.getUint8(offset++);
                for (let i = 0; i < repeat; i++) flags.push(flag);
            }
        }
        const coordinates = (short: number, same: number): number[] => {
            const values: number[] = [];
            let value = 0;
            for (const flag of flags) {
                if ((flag & short) !== 0) {
                    const delta = data.getUint8(offset++);
                    value += (flag & same) !== 0 ? delta : -delta;
                } else if ((flag & same) === 0) {
                    value += data.getInt16(offset);
                    offset += 2;
                }
                values.push(value);
            }
            return values;
        };
        const xs = coordinates(2, 16);
        const ys = coordinates(4, 32);
        const contours: number[][] = [];
        let first = 0;
        for (const last of endPoints) {
            const contour: number[] = [];
            for (let i = first; i <= last; i++) contour.push(xs[i]!, ys[i]!, flags[i]! & 1);
            contours.push(contour);
            first = last + 1;
        }
        return contours;
    };

    const glyphs: Record<string, Glyph> = {};
    for (let code = 32; code < 127; code++) {
        const glyph = glyphIndex(code);
        glyphs[String.fromCharCode(code)] = { advance: advance(glyph), contours: contoursOf(glyph) };
    }
    return {
        unitsPerEm,
        ascender: data.getInt16(hhea + 4),
        descender: data.getInt16(hhea + 6),
        lineGap: data.getInt16(hhea + 8),
        glyphs
    };
}

/** The source of fonts.ts. */
export function fontsModule(): string {
    const lines = [
        "// Generated by gen-fonts.ts from the fonts in fs/fonts/. Don't edit; run it again.",
        "",
        'import type { Font } from "./text.ts";',
        "",
        "/** Each font `skText` draws with, by its name without its extension. */",
        "export const FONTS: Record<string, Font> = {"
    ];
    const entries = FONTS.map(([name, file]) => `    ${JSON.stringify(name)}: ${JSON.stringify(readFont(readFileSync(FONT_DIR + file)))}`);
    lines.push(entries.join(",\n"), "};", "");
    return lines.join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    writeFileSync(FONTS_MODULE, fontsModule());
    console.log("Wrote fonts.ts");
}
