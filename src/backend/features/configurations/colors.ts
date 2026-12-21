const HEX = /^\s*#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\s*$/i;
const RGB_CALL = /^\s*rgba?\s*\((.*)\)\s*$/i;
const CHANNEL = "\\s*(\\d{1,3})\\s*";
const CHANNELS = new RegExp(
    `^${CHANNEL}[,\\s]${CHANNEL}[,\\s]${CHANNEL}(?:[,\\s]\\s*(\\d*\\.?\\d+)\\s*)?$`
);

function hexByte(value: number): string {
    return value.toString(16).padStart(2, "0").toUpperCase();
}

/** Red, green and blue from 0 to 255, then an opacity from 0 to 1. */
export type Rgba = [number, number, number, number];

/**
 * The color `text` spells, as `parseColor` in featurescripts/color/colors.fs
 * reads it: a hex code with an optional opacity (`4DD188`, `#4d8`,
 * `#4DD18880`), or red, green and blue from 0 to 255 with an optional opacity
 * from 0 to 1 (`77, 209, 136`, `rgba(77, 209, 136, 0.5)`).
 */
export function parseRgba(text: string): Rgba | undefined {
    const hex = HEX.exec(text)?.[1];
    if (hex !== undefined) {
        const digits =
            hex.length <= 4
                ? [...hex].map((digit) => digit + digit).join("")
                : hex;
        const bytes = digits.match(/../g)!.map((pair) => parseInt(pair, 16));
        return [bytes[0], bytes[1], bytes[2], (bytes[3] ?? 255) / 255];
    }
    const found = CHANNELS.exec(RGB_CALL.exec(text)?.[1] ?? text);
    if (found === null) {
        return undefined;
    }
    const channels = found.slice(1, 4).map(Number);
    const alpha = found[4] === undefined ? 1 : Number(found[4]);
    if (channels.some((channel) => channel > 255) || alpha > 1) {
        return undefined;
    }
    return [channels[0], channels[1], channels[2], alpha];
}

/** A color as a Color parameter is sent it: six upper case hex digits, then two of its opacity when it has one. */
export function colorText([red, green, blue, alpha]: Rgba): string {
    const opacity = Math.round(alpha * 255);
    return (
        hexByte(red) +
        hexByte(green) +
        hexByte(blue) +
        (opacity === 255 ? "" : hexByte(opacity))
    );
}

/** The color `text` spells (see `parseRgba`), as `colorText` spells it; undefined for anything else. */
export function parseColor(text: string): string | undefined {
    const rgba = parseRgba(text);
    return rgba === undefined ? undefined : colorText(rgba);
}
