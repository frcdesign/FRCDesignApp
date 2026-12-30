/** PNG files, written and read without a canvas: 8-bit RGBA, which is all `fs` writes. A leaf, for the browser too. */

import { unzlibSync, zlibSync } from "fflate";

export interface Pixels {
    width: number;
    height: number;
    /** Four bytes a pixel, row by row from the top, not premultiplied */
    rgba: Uint8Array;
}

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const DATA_URL = "data:image/png;base64,";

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

export function encodePng({ width, height, rgba }: Pixels): Uint8Array {
    const row = width * 4;
    const raw = new Uint8Array((row + 1) * height);
    for (let y = 0; y < height; y++) raw.set(rgba.subarray(y * row, (y + 1) * row), y * (row + 1) + 1);
    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, width);
    view.setUint32(4, height);
    header.set([8, 6, 0, 0, 0], 8);
    const parts = [new Uint8Array(SIGNATURE), chunk("IHDR", header), chunk("IDAT", zlibSync(raw, { level: 6 })), chunk("IEND", new Uint8Array())];
    const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
    let offset = 0;
    for (const part of parts) {
        out.set(part, offset);
        offset += part.length;
    }
    return out;
}

/** A PNG saying how large its pixels print, for programs that size an image by it. It mustn't say so already. */
export function withDensity(png: Uint8Array, pixelsPerMeter: number): Uint8Array {
    const data = new Uint8Array(9);
    const view = new DataView(data.buffer);
    view.setUint32(0, pixelsPerMeter);
    view.setUint32(4, pixelsPerMeter);
    data[8] = 1; // The unit is the meter
    const density = chunk("pHYs", data);
    const headerEnd = SIGNATURE.length + 25;
    const out = new Uint8Array(png.length + density.length);
    out.set(png.subarray(0, headerEnd));
    out.set(density, headerEnd);
    out.set(png.subarray(headerEnd), headerEnd + density.length);
    return out;
}

/** A PNG's width and height, from its header alone. */
export function pngSize(png: Uint8Array): [number, number] {
    if (SIGNATURE.some((byte, i) => png[i] !== byte)) throw new Error("It isn't a PNG");
    const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
    return [view.getUint32(16), view.getUint32(20)];
}

/** Reads a PNG that's 8-bit RGB or RGBA, and not interlaced. */
export function decodePng(png: Uint8Array): Pixels {
    const [width, height] = pngSize(png);
    const channels = { 2: 3, 6: 4 }[png[25]!];
    if (png[24] !== 8 || channels === undefined || png[28] !== 0) throw new Error("Only 8-bit RGB and RGBA PNGs which aren't interlaced can be drawn");
    const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
    const data: number[] = [];
    for (let at = 8; at < png.length; at += 12 + view.getUint32(at)) {
        if (String.fromCharCode(...png.subarray(at + 4, at + 8)) !== "IDAT") continue;
        for (const byte of png.subarray(at + 8, at + 8 + view.getUint32(at))) data.push(byte);
    }
    const raw = unzlibSync(Uint8Array.from(data));
    const row = width * channels;
    const rgba = new Uint8Array(width * height * 4).fill(255);
    let above = new Uint8Array(row);
    for (let y = 0; y < height; y++) {
        const start = y * (row + 1);
        const line = raw.slice(start + 1, start + 1 + row);
        for (let i = 0; i < row; i++) {
            const left = i < channels ? 0 : line[i - channels]!;
            line[i]! += predicted(raw[start]!, left, above[i]!, i < channels ? 0 : above[i - channels]!);
        }
        for (let x = 0; x < width; x++) rgba.set(line.subarray(x * channels, (x + 1) * channels), (y * width + x) * 4);
        above = line;
    }
    return { width, height, rgba };
}

/** What a row's filter guesses a byte is, from those to its left, above it, and above that one. */
function predicted(filter: number, left: number, above: number, corner: number): number {
    switch (filter) {
        case 1:
            return left;
        case 2:
            return above;
        case 3:
            return (left + above) >> 1;
        case 4: {
            const guess = left + above - corner;
            const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - above), Math.abs(guess - corner)];
            return a <= b && a <= c ? left : b <= c ? above : corner;
        }
        default:
            return 0;
    }
}

export function base64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
}

/** A PNG as a `data:` URL, which is how one is held where only text can be. */
export function pngUrl(png: Uint8Array): string {
    return DATA_URL + base64(png);
}

export function pngOf(url: string): Uint8Array {
    if (!url.startsWith(DATA_URL)) throw new Error("It isn't a PNG's data URL");
    return Uint8Array.from(atob(url.slice(DATA_URL.length)), (letter) => letter.charCodeAt(0));
}
