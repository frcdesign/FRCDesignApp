/** Small string helpers that match Python's semantics where the ported code depends on them. */

const LINE_BREAK = new RegExp("\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]");

/** Python's `str.splitlines()`: no trailing empty line for a final line break. */
export function splitlines(text: string): string[] {
    if (text === "") return [];
    const lines = text.split(LINE_BREAK);
    if (lines.length && lines[lines.length - 1] === "" && LINE_BREAK.test(text.slice(-2))) {
        lines.pop();
    }
    return lines;
}

/** Python's `str.isspace()` for a single character. */
export function isSpace(char: string | undefined): boolean {
    return char !== undefined && /^[\s\x1c-\x1f\x85]$/.test(char);
}

/** Strips `chars` (or whitespace) from both ends, as Python's `str.strip(chars)`. */
export function strip(text: string, chars?: string): string {
    return lstrip(rstrip(text, chars), chars);
}

export function rstrip(text: string, chars?: string): string {
    let end = text.length;
    while (end > 0 && (chars === undefined ? isSpace(text[end - 1]) : chars.includes(text[end - 1]!))) end--;
    return text.slice(0, end);
}

export function lstrip(text: string, chars?: string): string {
    let start = 0;
    while (
        start < text.length &&
        (chars === undefined ? isSpace(text[start]) : chars.includes(text[start]!))
    ) {
        start++;
    }
    return text.slice(start);
}

export function removePrefix(text: string, prefix: string): string {
    return text.startsWith(prefix) ? text.slice(prefix.length) : text;
}

export function removeSuffix(text: string, suffix: string): string {
    return suffix && text.endsWith(suffix) ? text.slice(0, -suffix.length) : text;
}

/** Python's `str.partition(separator)`. */
export function partition(text: string, separator: string): [string, string, string] {
    const index = text.indexOf(separator);
    if (index < 0) return [text, "", ""];
    return [text.slice(0, index), separator, text.slice(index + separator.length)];
}

/** Python's `str.rpartition(separator)`. */
export function rpartition(text: string, separator: string): [string, string, string] {
    const index = text.lastIndexOf(separator);
    if (index < 0) return ["", "", text];
    return [text.slice(0, index), separator, text.slice(index + separator.length)];
}

export function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
}

/** Python's `html.escape(text, quote)`. */
export function htmlEscape(text: string, quote = true): string {
    let escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    if (quote) escaped = escaped.replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
    return escaped;
}

/** Python's `str.capitalize()`. */
export function capitalize(text: string): string {
    return text.slice(0, 1).toUpperCase() + text.slice(1).toLowerCase();
}

/** Python's `str.title()`. */
export function title(text: string): string {
    return text.replace(/[A-Za-z]+/g, (word) => capitalize(word));
}

/** Compares strings by code point, as Python sorts them. */
export function compareStrings(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

/** Compares arrays of numbers/strings lexicographically, as Python compares tuples. */
export function compareTuples(a: readonly unknown[], b: readonly unknown[]): number {
    const length = Math.min(a.length, b.length);
    for (let i = 0; i < length; i++) {
        const x = a[i] as number | string | boolean;
        const y = b[i] as number | string | boolean;
        if (Array.isArray(x) && Array.isArray(y)) {
            const c = compareTuples(x, y);
            if (c) return c;
            continue;
        }
        if (x < y) return -1;
        if (x > y) return 1;
    }
    return a.length - b.length;
}

/** Sorts a copy by a key, stably, comparing keys as Python would. */
export function sortedBy<T>(items: Iterable<T>, key: (item: T) => unknown): T[] {
    const decorated = [...items].map((item) => ({ item, key: key(item) }));
    decorated.sort((a, b) => compareValues(a.key, b.key));
    return decorated.map(({ item }) => item);
}

export function compareValues(a: unknown, b: unknown): number {
    if (Array.isArray(a) && Array.isArray(b)) return compareTuples(a, b);
    if ((a as number) < (b as number)) return -1;
    if ((a as number) > (b as number)) return 1;
    return 0;
}

export function sorted<T extends string | number>(items: Iterable<T>): T[] {
    return [...items].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Python's `json.dumps` default spacing (`", "` and `": "`), optionally indented. */
export function jsonDumps(value: unknown, indent?: number): string {
    if (indent !== undefined) return pyJson(value, indent, "");
    return pyJson(value, undefined, "");
}

function pyJson(value: unknown, indent: number | undefined, current: string): string {
    if (value === null || value === undefined) return "null";
    if (typeof value === "boolean") return value ? "true" : "false";
    if (typeof value === "number") return pyNumber(value);
    if (typeof value === "string") return pyString(value);
    const next = indent === undefined ? "" : current + " ".repeat(indent);
    if (Array.isArray(value)) {
        if (value.length === 0) return "[]";
        const items = value.map((item) => pyJson(item, indent, next));
        if (indent === undefined) return `[${items.join(", ")}]`;
        return `[\n${next}${items.join(`,\n${next}`)}\n${current}]`;
    }
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return "{}";
    const items = entries.map(([key, item]) => `${pyString(key)}: ${pyJson(item, indent, next)}`);
    if (indent === undefined) return `{${items.join(", ")}}`;
    return `{\n${next}${items.join(`,\n${next}`)}\n${current}}`;
}

/** A float as Python's `repr` writes it (ints stay ints when the value is one). */
export function pyNumber(value: number): string {
    if (Number.isNaN(value)) return "NaN";
    if (value === Infinity) return "Infinity";
    if (value === -Infinity) return "-Infinity";
    return String(value);
}

function pyString(value: string): string {
    // ensure_ascii, as Python's json.dumps defaults to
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
                    if (char.charCodeAt(0) === 0x7f) return char;
                    return "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0");
            }
        }) +
        '"'
    );
}
