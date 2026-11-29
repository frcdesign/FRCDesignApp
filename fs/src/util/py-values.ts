/**
 * Python's value semantics, where ported code relies on them: dicts keyed by value (`PyMap`), `==`, truthiness,
 * `str`/`repr`, float formatting (`repr` and `format(x, "g")`), and `json.dumps`.
 */

/** A value with its own Python hash key and equality, like a frozen dataclass. */
export interface PyHashable {
    pyKey(): string;
}

/** A value with its own `repr`. */
export interface PyReprable {
    pyRepr(): string;
}

const identities = new WeakMap<object, number>();
let nextIdentity = 0;

function hashKey(value: unknown): string {
    if (typeof value === "string") return "s" + value;
    // Python's True == 1 == 1.0 share a hash
    if (typeof value === "number") return "n" + (Object.is(value, -0) ? "0" : String(value));
    if (typeof value === "boolean") return value ? "n1" : "n0";
    if (value === undefined || value === null) return "z";
    if (typeof value === "object" && typeof (value as Partial<PyHashable>).pyKey === "function") {
        return "h" + (value as PyHashable).pyKey();
    }
    if (typeof value === "object" || typeof value === "function") {
        let id = identities.get(value);
        if (id === undefined) {
            id = nextIdentity++;
            identities.set(value, id);
        }
        return "o" + id;
    }
    return "x" + String(value);
}

/** A Python dict: keys compared by value (`hashKey`), in insertion order, keeping the first key set. */
export class PyMap {
    private entries = new Map<string, [unknown, unknown]>();

    constructor(pairs: Iterable<readonly [unknown, unknown]> = []) {
        for (const [key, value] of pairs) this.set(key, value);
    }

    get size(): number {
        return this.entries.size;
    }

    has(key: unknown): boolean {
        return this.entries.has(hashKey(key));
    }

    get(key: unknown, fallback?: unknown): unknown {
        const entry = this.entries.get(hashKey(key));
        return entry === undefined ? fallback : entry[1];
    }

    set(key: unknown, value: unknown): void {
        const hash = hashKey(key);
        const entry = this.entries.get(hash);
        if (entry) entry[1] = value;
        else this.entries.set(hash, [key, value]);
    }

    delete(key: unknown): void {
        this.entries.delete(hashKey(key));
    }

    keys(): unknown[] {
        return [...this.entries.values()].map(([key]) => key);
    }

    values(): unknown[] {
        return [...this.entries.values()].map(([, value]) => value);
    }

    items(): [unknown, unknown][] {
        return [...this.entries.values()].map(([key, value]) => [key, value]);
    }

    /** `{**self, key: value}` */
    with(key: unknown, value: unknown): PyMap {
        const copy = new PyMap(this.items());
        copy.set(key, value);
        return copy;
    }
}

/** Python's `==`. */
export function pyEquals(a: unknown, b: unknown): boolean {
    if (a === b) return typeof a !== "number" || !Number.isNaN(a);
    const numeric = (value: unknown) => typeof value === "number" || typeof value === "boolean";
    if (numeric(a) && numeric(b)) return Number(a) === Number(b);
    if ((a === undefined || a === null) && (b === undefined || b === null)) return true;
    if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && a.every((item, index) => pyEquals(item, b[index]));
    }
    if (a instanceof PyMap && b instanceof PyMap) {
        return a.size === b.size && a.items().every(([key, value]) => b.has(key) && pyEquals(value, b.get(key)));
    }
    if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
        const equals = (a as { pyEquals?: (other: unknown) => boolean }).pyEquals;
        if (typeof equals === "function") return equals.call(a, b);
        if (typeof (a as Partial<PyHashable>).pyKey === "function" && a.constructor === b.constructor) {
            return (a as PyHashable).pyKey() === (b as PyHashable).pyKey();
        }
    }
    return false;
}

/** Python's `bool(value)`. */
export function truthy(value: unknown): boolean {
    if (value === undefined || value === null || value === false) return false;
    if (typeof value === "number") return value !== 0;
    if (typeof value === "string") return value.length > 0;
    if (Array.isArray(value)) return value.length > 0;
    if (value instanceof PyMap) return value.size > 0;
    return true;
}

/** Python's `repr(float)`: the shortest round-tripping digits, exponent below 1e-4 or from 1e16. */
export function pyFloat(value: number): string {
    if (Number.isNaN(value)) return "nan";
    if (!Number.isFinite(value)) return value > 0 ? "inf" : "-inf";
    const sign = value < 0 || Object.is(value, -0) ? "-" : "";
    const [mantissa, exponentText] = Math.abs(value).toExponential().split("e") as [string, string];
    const exponent = Number(exponentText);
    const digits = mantissa.replace(".", "");
    if (exponent < -4 || exponent >= 16) {
        const shown = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
        return `${sign}${shown}e${exponent < 0 ? "-" : "+"}${String(Math.abs(exponent)).padStart(2, "0")}`;
    }
    return sign + fixed(digits, exponent, true);
}

/** Digits `d.ddd` times 10^exponent, in fixed notation; with `point`, a whole number keeps `.0`. */
function fixed(digits: string, exponent: number, point: boolean): string {
    let whole: string;
    let fraction: string;
    if (exponent >= 0) {
        const padded = digits.padEnd(exponent + 1, "0");
        whole = padded.slice(0, exponent + 1);
        fraction = padded.slice(exponent + 1);
    } else {
        whole = "0";
        fraction = "0".repeat(-exponent - 1) + digits;
    }
    fraction = fraction.replace(/0+$/, "");
    if (fraction) return `${whole}.${fraction}`;
    return point ? `${whole}.0` : whole;
}

/** Python's `format(value, "g")`: 6 significant digits, rounded half to even, trailing zeros dropped. */
export function formatG(value: number, precision = 6): string {
    if (Number.isNaN(value)) return "nan";
    if (!Number.isFinite(value)) return value > 0 ? "inf" : "-inf";
    const sign = value < 0 || Object.is(value, -0) ? "-" : "";
    if (value === 0) return sign + "0";
    let [digits, exponent] = roundedDigits(Math.abs(value), precision);
    if (exponent < -4 || exponent >= precision) {
        digits = digits.replace(/0+$/, "");
        const shown = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
        return `${sign}${shown}e${exponent < 0 ? "-" : "+"}${String(Math.abs(exponent)).padStart(2, "0")}`;
    }
    return sign + fixed(digits, exponent, false);
}

/** A positive number's first `precision` significant digits, rounded half to even, and its decimal exponent. */
function roundedDigits(value: number, precision: number): [string, number] {
    // 100 digits holds a double's exact value at any magnitude a dialog shows
    const [mantissa, exponentText] = value.toExponential(100).split("e") as [string, string];
    let exponent = Number(exponentText);
    const all = mantissa.replace(".", "");
    let kept = all.slice(0, precision);
    const rest = all.slice(precision);
    const up = rest[0]! > "5" || (rest[0] === "5" && (/[1-9]/.test(rest.slice(1)) || Number(kept.at(-1)) % 2 === 1));
    if (up) {
        const bumped = (BigInt(kept) + 1n).toString();
        if (bumped.length > kept.length) {
            exponent += 1;
            kept = bumped.slice(0, precision);
        } else {
            kept = bumped;
        }
    }
    return [kept, exponent];
}

/** Python's `repr(text)`. */
export function pyStringRepr(text: string): string {
    const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
    let out = "";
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
    return quote + out + quote;
}

/** Python's `repr(value)`. */
export function pyRepr(value: unknown): string {
    if (typeof value === "string") return pyStringRepr(value);
    return pyStr(value, pyRepr);
}

/** Python's `str(value)`. */
export function pyStr(value: unknown, inner: (value: unknown) => string = pyRepr): string {
    if (typeof value === "string") return value;
    if (typeof value === "number") return pyFloat(value);
    if (typeof value === "boolean") return value ? "True" : "False";
    if (value === undefined || value === null) return "None";
    if (Array.isArray(value)) return "[" + value.map(inner).join(", ") + "]";
    if (value instanceof PyMap) return "{" + value.items().map(([key, item]) => `${inner(key)}: ${inner(item)}`).join(", ") + "}";
    if (typeof value === "object" && typeof (value as Partial<PyReprable>).pyRepr === "function") {
        return (value as PyReprable).pyRepr();
    }
    return String(value);
}

export interface JsonOptions {
    /** `separators=(",", ":")` */
    compact?: boolean;
    /** Numbers are Python floats (`1.0`), not ints (`1`) */
    floats?: boolean;
}

/** Python's `json.dumps` (ensure_ascii), of arrays, plain objects, `Map`s and `PyMap`s (keys as strings). */
export function pyJson(value: unknown, options: JsonOptions = {}): string {
    const [item, key] = options.compact ? [",", ":"] : [", ", ": "];
    const write = (value: unknown): string => {
        if (value === null || value === undefined) return "null";
        if (typeof value === "boolean") return value ? "true" : "false";
        if (typeof value === "number") {
            if (Number.isNaN(value)) return "NaN";
            if (!Number.isFinite(value)) return value > 0 ? "Infinity" : "-Infinity";
            return options.floats ? pyFloat(value) : String(value);
        }
        if (typeof value === "string") return jsonString(value);
        if (Array.isArray(value)) return "[" + value.map(write).join(item) + "]";
        const entries: [unknown, unknown][] =
            value instanceof PyMap
                ? value.items()
                : value instanceof Map
                  ? [...(value as Map<unknown, unknown>).entries()]
                  : Object.entries(value as Record<string, unknown>);
        return "{" + entries.map(([name, entry]) => jsonString(String(name)) + key + write(entry)).join(item) + "}";
    };
    return write(value);
}

function jsonString(value: string): string {
    return (
        '"' +
        value.replace(/[\\"\u0000-\u001f\u007f-￿]/g, (char) => {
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
                    if (char === "\u007f") return char;
                    return "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0");
            }
        }) +
        '"'
    );
}
