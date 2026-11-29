/** Number helpers with Python's semantics, where ported code's output depends on them. */

/** A float as Python's `repr` writes it: `1.0`, `1e-05`, `1e+16`, `nan`, `inf`. */
export function pyFloatRepr(x: number): string {
    if (Number.isNaN(x)) return "nan";
    if (x === Infinity) return "inf";
    if (x === -Infinity) return "-inf";
    if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
    // toExponential() without digits gives the shortest round-tripping ones, as repr does
    const [mantissa, exponentText] = x.toExponential().split("e") as [string, string];
    const exponent = Number(exponentText);
    const negative = mantissa.startsWith("-");
    const digits = mantissa.replace("-", "").replace(".", "");
    let text: string;
    if (exponent >= -4 && exponent < 16) {
        if (exponent >= 0) {
            text =
                digits.length <= exponent + 1
                    ? digits + "0".repeat(exponent + 1 - digits.length) + ".0"
                    : digits.slice(0, exponent + 1) + "." + digits.slice(exponent + 1);
        } else {
            text = "0." + "0".repeat(-exponent - 1) + digits;
        }
    } else {
        text =
            digits[0]! +
            (digits.length > 1 ? "." + digits.slice(1) : "") +
            "e" +
            (exponent < 0 ? "-" : "+") +
            String(Math.abs(exponent)).padStart(2, "0");
    }
    return (negative ? "-" : "") + text;
}

/** Python's `round(x)`: to the nearest integer, ties to even. */
export function pyRoundHalfEven(x: number): number {
    if (!Number.isFinite(x)) return x;
    const floor = Math.floor(x);
    const difference = x - floor;
    if (difference < 0.5) return floor;
    if (difference > 0.5) return floor + 1;
    return floor % 2 === 0 ? floor : floor + 1;
}

/** Python's `round(x, places)`: correctly rounded to `places` decimals, exact ties to even. */
export function pyRound(x: number, places: number): number {
    if (!Number.isFinite(x) || Math.abs(x) >= 1e21) return x;
    const fixed = x.toFixed(places);
    // toFixed breaks exact ties away from zero; Python breaks them to even
    const exact = x.toFixed(Math.min(100, places + 25));
    const tail = exact.slice(exact.length - 25);
    if (tail === "5" + "0".repeat(24)) {
        const truncated = exact.slice(0, exact.length - 25);
        const lastDigit = Number(truncated[truncated.length - 1] === "." ? truncated[truncated.length - 2] : truncated[truncated.length - 1]);
        if (lastDigit % 2 === 0) return Number(truncated) + 0;
    }
    return Number(fixed);
}

/** Python's float `%`: the result has the divisor's sign. */
export function pyMod(a: number, b: number): number {
    let mod = a % b;
    if (mod) {
        if (b < 0 !== mod < 0) mod += b;
    } else {
        mod = b < 0 ? -0 : 0;
    }
    return mod;
}

/** Python's `sum()` of floats (3.12+): Neumaier's compensated summation. */
export function pySum(values: Iterable<number>): number {
    let result = 0;
    let compensation = 0;
    for (const x of values) {
        const total = result + x;
        if (Math.abs(result) >= Math.abs(x)) compensation += result - total + x;
        else compensation += x - total + result;
        result = total;
    }
    if (compensation && Number.isFinite(compensation)) result += compensation;
    return result;
}

const FLOAT_TEXT = /^[+-]?(?:(?:\d(?:_?\d)*)?\.?\d(?:_?\d)*|\d(?:_?\d)*\.)(?:[eE][+-]?\d(?:_?\d)*)?$/;

/** Python's `float(text)`, or undefined where it raises ValueError. */
export function pyFloat(text: string): number | undefined {
    const stripped = text.trim();
    const lower = stripped.toLowerCase();
    const sign = lower.startsWith("-") ? -1 : 1;
    const unsigned = lower.replace(/^[+-]/, "");
    if (unsigned === "inf" || unsigned === "infinity") return sign * Infinity;
    if (unsigned === "nan") return NaN;
    if (!FLOAT_TEXT.test(stripped)) return undefined;
    return Number(stripped.replace(/_/g, ""));
}

/** Python's `repr()` of a string. */
export function pyStrRepr(text: string): string {
    const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
    let out = quote;
    for (const char of text) {
        const code = char.codePointAt(0)!;
        if (char === "\\") out += "\\\\";
        else if (char === quote) out += "\\" + quote;
        else if (char === "\n") out += "\\n";
        else if (char === "\r") out += "\\r";
        else if (char === "\t") out += "\\t";
        else if (code < 0x20 || code === 0x7f) out += "\\x" + code.toString(16).padStart(2, "0");
        else out += char;
    }
    return out + quote;
}
