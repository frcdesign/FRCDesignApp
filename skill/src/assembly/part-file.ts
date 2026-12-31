/** Built parts as files, for the app to serve. Read back, every number is the one that was written. */
import { gunzipSync, gzipSync } from "node:zlib";
import type { KeptPart } from "./load.ts";

type Numbers = Float64Array | Uint32Array;

/** What JSON can't hold, by what `$` says it is. */
type Marked =
    | { $: "map"; of: [unknown, unknown][] }
    /** `-0`, or one that isn't finite. */
    | { $: "number"; of: string }
    /** In the file's arrays, from `at`. */
    | { $: "doubles" | "numbers" | "points"; at: number };

type ArrayKind = "doubles" | "wholes" | "triples";

/** Shorter ones are text. */
const FEWEST = 12;

export function writePart(part: KeptPart): Uint8Array {
    const kinds: [ArrayKind, number, number?][] = [];
    const arrays: Numbers[] = [];
    const add = (values: Float64Array): number => {
        const at = kinds.length;
        const triples = values.length % 3 === 0 && triplesOf(values);
        if (values.every(isWhole)) {
            kinds.push(["wholes", values.length]);
            arrays.push(Uint32Array.from(values));
        } else if (triples) {
            kinds.push(["triples", triples.which.length, triples.own.length]);
            arrays.push(triples.which, triples.own);
        } else {
            kinds.push(["doubles", values.length]);
            arrays.push(values);
        }
        return at;
    };
    const written = (value: unknown): unknown => {
        if (typeof value === "number") {
            return Number.isFinite(value) && !Object.is(value, -0)
                ? value
                : { $: "number", of: Object.is(value, -0) ? "-0" : `${value}` };
        }
        if (typeof value !== "object" || value === null) return value;
        if (value instanceof Float64Array) {
            return { $: "doubles", at: add(value) };
        }
        if (value instanceof Map) {
            const of = [...value].map((each) => each.map(written));
            return { $: "map", of };
        }
        if (Array.isArray(value)) {
            if (value.length >= FEWEST && value.every(isNumber)) {
                return { $: "numbers", at: add(Float64Array.from(value)) };
            }
            if (value.length > 1 && value.every(isPoint)) {
                return {
                    $: "points",
                    at: add(Float64Array.from(value.flat()))
                };
            }
            return value.map(written);
        }
        return Object.fromEntries(
            Object.entries(value).map(([name, each]) => [name, written(each)])
        );
    };
    const body = written(part);
    const header = new TextEncoder().encode(JSON.stringify({ kinds, body }));
    const size = new Uint32Array([header.length]);
    return gzipSync(
        joined([new Uint8Array(size.buffer), header, ...arrays.map(planes)])
    );
}

export function readPart(file: Uint8Array): KeptPart {
    const bytes = new Uint8Array(gunzipSync(file));
    const [length] = new Uint32Array(bytes.slice(0, 4).buffer);
    let at = 4 + length;
    const { kinds, body } = JSON.parse(
        new TextDecoder().decode(bytes.subarray(4, at))
    ) as { kinds: [ArrayKind, number, number?][]; body: unknown };
    const take = <T extends Numbers>(values: T): T => {
        fromPlanes(bytes.subarray(at, at + values.byteLength), values);
        at += values.byteLength;
        return values;
    };
    const arrays = kinds.map(([kind, length, own]): Numbers => {
        if (kind === "wholes") return take(new Uint32Array(length));
        if (kind === "doubles") return take(new Float64Array(length));
        const which = take(new Uint32Array(length));
        const triples = take(new Float64Array(own!));
        const values = new Float64Array(length * 3);
        which.forEach((from, to) => {
            for (let i = 0; i < 3; i++) {
                values[to * 3 + i] = triples[from * 3 + i];
            }
        });
        return values;
    });
    const read = (value: unknown): unknown => {
        if (typeof value !== "object" || value === null) return value;
        if (Array.isArray(value)) return value.map(read);
        if (!("$" in value)) {
            return Object.fromEntries(
                Object.entries(value).map(([name, each]) => [name, read(each)])
            );
        }
        const marked = value as Marked;
        switch (marked.$) {
            case "map":
                return new Map(
                    marked.of.map(([key, each]) => [read(key), read(each)])
                );
            case "number":
                return Number(marked.of);
            case "doubles":
                return Float64Array.from(arrays[marked.at]);
            case "numbers":
                return Array.from(arrays[marked.at]);
            case "points": {
                const all = arrays[marked.at];
                return Array.from({ length: all.length / 3 }, (_, i) => [
                    ...all.subarray(i * 3, i * 3 + 3)
                ]);
            }
        }
    };
    return read(body) as KeptPart;
}

function isNumber(value: unknown): value is number {
    return typeof value === "number";
}

function isPoint(value: unknown): value is number[] {
    return Array.isArray(value) && value.length === 3 && value.every(isNumber);
}

function isWhole(value: number): boolean {
    return value >>> 0 === value && !Object.is(value, -0);
}

/** Each different triple once, and which of them each is: a mesh's corners are its triangles' many times over. */
function triplesOf(
    values: Float64Array
): { which: Uint32Array; own: Float64Array } | undefined {
    const bits = new BigUint64Array(values.slice().buffer);
    const found = new Map<string, number>();
    const own: number[] = [];
    const which = new Uint32Array(values.length / 3);
    for (let i = 0; i < which.length; i++) {
        const at = i * 3;
        // By their bits, as a map's own keys take -0 for 0
        const key = `${bits[at]},${bits[at + 1]},${bits[at + 2]}`;
        let known = found.get(key);
        if (known === undefined) {
            known = found.size;
            found.set(key, known);
            own.push(values[at], values[at + 1], values[at + 2]);
        }
        which[i] = known;
    }
    const isSmaller = which.length * 4 + own.length * 8 < values.length * 8;
    return isSmaller ? { which, own: Float64Array.from(own) } : undefined;
}

/** The first byte of each number, then the second and on, which compresses far better than number by number. */
function planes(values: Numbers): Uint8Array {
    const { length, BYTES_PER_ELEMENT: size } = values;
    const bytes = new Uint8Array(
        values.buffer,
        values.byteOffset,
        values.byteLength
    );
    const made = new Uint8Array(bytes.length);
    for (let i = 0; i < length; i++) {
        for (let k = 0; k < size; k++)
            made[k * length + i] = bytes[i * size + k];
    }
    return made;
}

function fromPlanes(made: Uint8Array, values: Numbers): void {
    const { length, BYTES_PER_ELEMENT: size } = values;
    const bytes = new Uint8Array(values.buffer);
    for (let i = 0; i < length; i++) {
        for (let k = 0; k < size; k++)
            bytes[i * size + k] = made[k * length + i];
    }
}

function joined(parts: Uint8Array[]): Uint8Array {
    const whole = new Uint8Array(
        parts.reduce((total, { length }) => total + length, 0)
    );
    let at = 0;
    for (const part of parts) {
        whole.set(part, at);
        at += part.length;
    }
    return whole;
}
