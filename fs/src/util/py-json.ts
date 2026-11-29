/**
 * Python value semantics the release tooling needs byte for byte: `repr` of simple values for messages, and JSON that
 * round-trips floats as Python writes them (`1.0` stays `1.0`, where `JSON.parse` would make it `1`).
 */

/** A JSON number Python reads as a float, kept apart from ints so it's written back as Python writes it. */
export class PyFloat {
    constructor(public value: number) {}

    toJSON(): number {
        return this.value;
    }

    valueOf(): number {
        return this.value;
    }
}

/** Python's `repr(float)`: the shortest round-tripping digits, in Python's own layout. */
export function floatRepr(value: number): string {
    if (Number.isNaN(value)) return "nan";
    if (value === Infinity) return "inf";
    if (value === -Infinity) return "-inf";
    if (value === 0) return Object.is(value, -0) ? "-0.0" : "0.0";
    const sign = value < 0 ? "-" : "";
    const [mantissa, exponentText] = Math.abs(value).toExponential().split("e") as [string, string];
    const digits = mantissa.replace(".", "");
    const exponent = Number(exponentText);
    if (exponent < -4 || exponent >= 16) {
        const rest = digits.length > 1 ? "." + digits.slice(1) : "";
        const power = Math.abs(exponent).toString().padStart(2, "0");
        return `${sign}${digits[0]}${rest}e${exponent < 0 ? "-" : "+"}${power}`;
    }
    if (exponent < 0) return `${sign}0.${"0".repeat(-exponent - 1)}${digits}`;
    const whole = digits.slice(0, exponent + 1).padEnd(exponent + 1, "0");
    const fraction = digits.slice(exponent + 1);
    return `${sign}${whole}.${fraction || "0"}`;
}

/** Python's `repr` of a str, list, dict, set, bool, None, int or float. */
export function repr(value: unknown): string {
    if (value === null || value === undefined) return "None";
    if (typeof value === "boolean") return value ? "True" : "False";
    if (typeof value === "number") return Number.isInteger(value) ? String(value) : floatRepr(value);
    if (typeof value === "bigint") return String(value);
    if (value instanceof PyFloat) return floatRepr(value.value);
    if (typeof value === "string") return stringRepr(value);
    if (Array.isArray(value)) return `[${value.map(repr).join(", ")}]`;
    if (value instanceof Set) return value.size ? `{${[...value].map(repr).join(", ")}}` : "set()";
    if (value instanceof Map) return `{${[...value].map(([k, v]) => `${repr(k)}: ${repr(v)}`).join(", ")}}`;
    return `{${Object.entries(value as object)
        .map(([k, v]) => `${repr(k)}: ${repr(v)}`)
        .join(", ")}}`;
}

/** Python's `str()`: a string as itself, anything else as its repr. */
export function str(value: unknown): string {
    return typeof value === "string" ? value : repr(value);
}

function stringRepr(value: string): string {
    const quote = value.includes("'") && !value.includes('"') ? '"' : "'";
    let out = quote;
    for (const char of value) {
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

/** Structural equality, as Python's `==` on JSON-like values. */
export function deepEqual(a: unknown, b: unknown): boolean {
    if (a instanceof PyFloat) a = a.value;
    if (b instanceof PyFloat) b = b.value;
    if (a === b) return true;
    if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
        const other = b as unknown[];
        return a.length === other.length && a.every((item, index) => deepEqual(item, other[index]));
    }
    const x = a as Record<string, unknown>;
    const y = b as Record<string, unknown>;
    const keys = Object.keys(x);
    return keys.length === Object.keys(y).length && keys.every((key) => key in y && deepEqual(x[key], y[key]));
}

/** `json.loads`, with floats as `PyFloat`s (ints stay numbers). */
export function parseJson(text: string): any {
    let index = 0;
    const fail = (): never => {
        throw new SyntaxError(`Invalid JSON at ${index}`);
    };
    const space = (): void => {
        while (index < text.length && " \t\n\r".includes(text[index]!)) index++;
    };
    const string = (): string => {
        const match = /^"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/.exec(text.slice(index));
        if (!match) return fail();
        index += match[0].length;
        return JSON.parse(match[0]) as string;
    };
    const value = (): unknown => {
        space();
        const char = text[index];
        if (char === "{") {
            index++;
            const object: Record<string, unknown> = {};
            space();
            if (text[index] === "}") {
                index++;
                return object;
            }
            for (;;) {
                space();
                if (text[index] !== '"') fail();
                const key = string();
                space();
                if (text[index++] !== ":") fail();
                object[key] = value();
                space();
                const next = text[index++];
                if (next === "}") return object;
                if (next !== ",") fail();
            }
        }
        if (char === "[") {
            index++;
            const array: unknown[] = [];
            space();
            if (text[index] === "]") {
                index++;
                return array;
            }
            for (;;) {
                array.push(value());
                space();
                const next = text[index++];
                if (next === "]") return array;
                if (next !== ",") fail();
            }
        }
        if (char === '"') return string();
        const words: [string, unknown][] = [
            ["true", true],
            ["false", false],
            ["null", null],
            ["NaN", new PyFloat(NaN)],
            ["Infinity", new PyFloat(Infinity)],
            ["-Infinity", new PyFloat(-Infinity)]
        ];
        for (const [word, result] of words) {
            if (text.startsWith(word, index)) {
                index += word.length;
                return result;
            }
        }
        const match = /^-?(?:0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?/.exec(text.slice(index, index + 400));
        if (!match) return fail();
        index += match[0].length;
        const number = Number(match[0]);
        if (match[1] !== undefined || match[2] !== undefined) return new PyFloat(number);
        // Python's ints are unbounded
        return Number.isSafeInteger(number) ? number : BigInt(match[0]);
    };
    const result = value();
    space();
    if (index !== text.length) fail();
    return result;
}

/** `json.dumps(value, indent=indent)`: Python's separators, ensure_ascii, and float repr. */
export function dumpJson(value: unknown, indent?: number): string {
    return dump(value, indent, "");
}

function dump(value: unknown, indent: number | undefined, current: string): string {
    if (value === null || value === undefined) return "null";
    if (typeof value === "boolean") return value ? "true" : "false";
    if (value instanceof PyFloat) return jsonFloat(value.value);
    if (typeof value === "number") return Number.isInteger(value) ? String(value) : jsonFloat(value);
    if (typeof value === "bigint") return String(value);
    if (typeof value === "string") return jsonString(value);
    const next = indent === undefined ? "" : current + " ".repeat(indent);
    const separator = indent === undefined ? ", " : `,\n${next}`;
    if (Array.isArray(value)) {
        if (value.length === 0) return "[]";
        const items = value.map((item) => dump(item, indent, next));
        return indent === undefined ? `[${items.join(separator)}]` : `[\n${next}${items.join(separator)}\n${current}]`;
    }
    const entries = Object.entries(value as Record<string, unknown>).filter(([, item]) => item !== undefined);
    if (entries.length === 0) return "{}";
    const items = entries.map(([key, item]) => `${jsonString(key)}: ${dump(item, indent, next)}`);
    return indent === undefined ? `{${items.join(separator)}}` : `{\n${next}${items.join(separator)}\n${current}}`;
}

function jsonFloat(value: number): string {
    if (Number.isNaN(value)) return "NaN";
    if (value === Infinity) return "Infinity";
    if (value === -Infinity) return "-Infinity";
    return floatRepr(value);
}

function jsonString(value: string): string {
    return (
        '"' +
        value.replace(/[\\"\u0000-\u001f\u0080-￿]/g, (char) => {
            switch (char) {
                case "\\":
                    return "\\\\";
                case '"':
                    return '\\"';
                case "\n":
                    return "\\n";
                case "\r":
                    return "\\r";
                case "\t":
                    return "\\t";
                case "\b":
                    return "\\b";
                case "\f":
                    return "\\f";
                default:
                    return "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0");
            }
        }) +
        '"'
    );
}
