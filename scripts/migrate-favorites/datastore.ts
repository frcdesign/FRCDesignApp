/**
 * Reader for a Cloud Datastore export: LevelDB log blocks holding EntityProto.
 *
 * Neither layer is in a library we have, so both are hand-rolled here. The record framing is the LevelDB log format
 * (32KiB blocks, 7-byte headers); the payloads are the app-engine datastore v3 `EntityProto`, whose field numbers are
 * fixed by that (long-stable) schema and hardcoded below.
 *
 * Integers are numbers where they're exact, else bigints (Datastore ids are 64-bit).
 */

import * as fs from "node:fs";

const BLOCK_SIZE = 32768;
const HEADER_SIZE = 7;
const [FULL, FIRST, MIDDLE, LAST] = [1, 2, 3, 4];

export type Fields = Map<number, unknown[]>;
export type PathElement = [string, unknown];

export interface Entity {
    kind: string | null;
    id: unknown;
    path: PathElement[];
    props: Record<string, unknown>;
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
    const joined = new Uint8Array(a.length + b.length);
    joined.set(a);
    joined.set(b, a.length);
    return joined;
}

export function* readRecords(data: Uint8Array): Generator<Uint8Array> {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let pos = 0;
    let pending: Uint8Array = new Uint8Array(0);
    while (pos + HEADER_SIZE <= data.length) {
        const blockLeft = BLOCK_SIZE - (pos % BLOCK_SIZE);
        if (blockLeft < HEADER_SIZE) {
            // zero-padded block tail
            pos += blockLeft;
            continue;
        }
        const length = view.getUint16(pos + 4, true);
        const type = view.getUint8(pos + 6);
        pos += HEADER_SIZE;
        const chunk = data.subarray(pos, pos + length);
        pos += length;
        if (type === FULL) yield chunk;
        else if (type === FIRST) pending = chunk;
        else if (type === MIDDLE) pending = concat(pending, chunk);
        else if (type === LAST) {
            yield concat(pending, chunk);
            pending = new Uint8Array(0);
        }
    }
}

function varint(buf: Uint8Array, pos: number): [bigint, number] {
    let result = 0n;
    let shift = 0n;
    for (;;) {
        const b = buf[pos];
        pos++;
        result |= BigInt(b & 0x7f) << shift;
        if (!(b & 0x80)) return [result, pos];
        shift += 7n;
    }
}

function integer(value: bigint): number | bigint {
    return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : value;
}

/**
 * Wire-level decode into {field number: [value, ...]}.
 *
 * Groups (wire type 3) are returned as their own nested map, which the EntityProto schema needs: Path.Element and
 * PropertyValue's point/user/ref values are all groups, not embedded messages.
 */
export function parseFields(
    buf: Uint8Array,
    start = 0,
    end: number | null = null
): Fields {
    const stop = end ?? buf.length;
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const out: Fields = new Map();
    let pos = start;
    while (pos < stop) {
        const [tag, after] = varint(buf, pos);
        pos = after;
        const field = Number(tag >> 3n);
        const wire = Number(tag & 7n);
        let value: unknown;
        if (wire === 0) {
            const [read, next] = varint(buf, pos);
            value = integer(read);
            pos = next;
        } else if (wire === 1) {
            value = view.getFloat64(pos, true);
            pos += 8;
        } else if (wire === 2) {
            const [length, next] = varint(buf, pos);
            value = buf.subarray(next, next + Number(length));
            pos = next + Number(length);
        } else if (wire === 3) {
            let depth = 1;
            const groupStart = pos;
            while (depth) {
                const [t, next] = varint(buf, pos);
                pos = next;
                const w = Number(t & 7n);
                if (w === 3) depth++;
                else if (w === 4) depth--;
                else if (w === 0) pos = varint(buf, pos)[1];
                else if (w === 1) pos += 8;
                else if (w === 2) {
                    const [length, skip] = varint(buf, pos);
                    pos = skip + Number(length);
                }
            }
            value = parseFields(buf, groupStart, pos - 1);
        } else if (wire === 5) {
            value = view.getFloat32(pos, true);
            pos += 4;
        } else {
            // end-group, consumed by the wire === 3 branch above
            continue;
        }
        if (!out.has(field)) out.set(field, []);
        out.get(field)!.push(value);
    }
    return out;
}

const decoder = new TextDecoder("utf-8", { fatal: false });

function text(value: unknown): string {
    return decoder.decode(value as Uint8Array);
}

function first(fields: Fields, field: number): unknown {
    return fields.get(field)?.[0];
}

function propertyValue(fields: Fields, meaning: unknown = 0): unknown {
    // meaning 19 (ENTITY_PROTO) wraps a whole EntityProto in the string value,
    // which is how a nested object (thumbnailUrls, fastenInfo, a token) is stored.
    if (meaning === 19 && fields.has(3))
        return parseEntity(first(fields, 3) as Uint8Array).props;
    if (fields.has(1)) return first(fields, 1);
    if (fields.has(2)) return Boolean(first(fields, 2));
    if (fields.has(3)) return text(first(fields, 3));
    if (fields.has(4)) return first(fields, 4);
    // ReferenceValue
    if (fields.has(12))
        return { __ref__: pathFromRef(first(fields, 12) as Fields) };
    return null;
}

function pathElements(path: Fields): PathElement[] {
    return (path.get(1) ?? []).map((value) => {
        const element = value as Fields;
        const kind = element.has(2) ? text(first(element, 2)) : "";
        const ident = element.has(4)
            ? text(first(element, 4))
            : (first(element, 3) ?? null);
        return [kind, ident];
    });
}

function pathFromRef(ref: Fields): PathElement[] {
    // ReferenceValue inlines PathElement groups as field 14 rather than a Path.
    return (ref.get(14) ?? []).map((value) => {
        const element = value as Fields;
        const kind = element.has(15) ? text(first(element, 15)) : "";
        const ident = element.has(17)
            ? text(first(element, 17))
            : (first(element, 16) ?? null);
        return [kind, ident];
    });
}

export function parseEntity(buf: Uint8Array): Entity {
    const top = parseFields(buf);
    const key = top.has(13) ? first(top, 13) : new Map();
    const keyFields =
        key instanceof Uint8Array ? parseFields(key) : (key as Fields);
    const path = keyFields.has(14)
        ? parseFields(first(keyFields, 14) as Uint8Array)
        : new Map<number, unknown[]>();
    const elements = pathElements(path);

    const props: Record<string, unknown> = {};
    // property, raw_property
    for (const field of [14, 15]) {
        for (const raw of top.get(field) ?? []) {
            const p = parseFields(raw as Uint8Array);
            const name = text(first(p, 3));
            const meaning = p.has(1) ? first(p, 1) : 0;
            const value = p.has(5)
                ? propertyValue(parseFields(first(p, 5) as Uint8Array), meaning)
                : null;
            const multiple = Boolean(p.has(4) ? first(p, 4) : 0);
            if (multiple) {
                if (!Array.isArray(props[name])) props[name] = [];
                (props[name] as unknown[]).push(value);
            } else {
                props[name] = value;
            }
        }
    }

    const last = elements[elements.length - 1];
    return {
        kind: last ? last[0] : null,
        id: last ? last[1] : null,
        path: elements,
        props
    };
}

export function* iterEntities(paths: Iterable<string>): Generator<Entity> {
    for (const path of paths) {
        for (const record of readRecords(fs.readFileSync(path)))
            yield parseEntity(record);
    }
}
