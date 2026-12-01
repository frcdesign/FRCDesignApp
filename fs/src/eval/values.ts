/**
 * FeatureScript's values, in TypeScript.
 *
 * | FeatureScript | TypeScript |
 * | --- | --- |
 * | undefined | `undefined` |
 * | boolean | `boolean` |
 * | number | `number` |
 * | string | `string` |
 * | array | `FSArray` (items, and maybe a type tag) |
 * | map | `FSMap` (entries, and maybe a type tag) |
 * | enum value | `EnumValue` |
 * | box | `Box` (the only mutable value: shared, by reference) |
 * | function | `FSFunction` (see `interpreter.ts`) |
 * | Context | `Context` |
 *
 * Values (but boxes and contexts) are immutable here: FeatureScript has value semantics, so changing an array or map
 * makes a new one (`FSArray.withItem`, `FSMap.withEntry`), and nothing else sees the change.
 *
 * A type tag (`as MyType`) is kept on arrays and maps (`.tag`), and on other values by wrapping them in `Tagged`.
 */

import { pyFloatRepr } from "../util/py-number.ts";

// Anything a FeatureScript expression can evaluate to (functions, from interpreter.ts, are objects here)
export type Value =
    | undefined
    | boolean
    | number
    | string
    | FSArray
    | FSMap
    | EnumValue
    | Tagged
    | Box
    | Builtin
    | FSType
    | ValueObject;

/** A value kept by reference (functions), compared by identity. */
export interface ValueObject {
    readonly name: string;
}

/** A type declared with `type Name typecheck predicate;`, or an enum (`EnumType`). */
export class FSType {
    constructor(
        public name: string,
        public module: unknown,
        /** The typecheck: its expression, until it's first used, then its value (a function). */
        public typecheck: unknown
    ) {}

    toString(): string {
        return `<type ${this.name}>`;
    }
}

export class EnumType extends FSType {
    members: Map<string, EnumValue>;
    private map: FSMap | undefined;

    constructor(name: string, module: unknown, memberNames: string[]) {
        super(name, module, undefined);
        this.members = new Map(memberNames.map((member, i) => [member, new EnumValue(this, member, i)]));
    }

    /**
     * The enum as a value, as FeatureScript has it: a map of its members' names to them (so `values(MyEnum)` and
     * `for (var member in MyEnum)` work).
     */
    asMap(): FSMap {
        this.map ??= FSMap.of(this.members.entries());
        return this.map;
    }

    override toString(): string {
        return `<enum ${this.name}>`;
    }
}

export class EnumValue {
    constructor(
        public enumType: EnumType,
        public name: string,
        public ordinal: number
    ) {}

    toString(): string {
        return `${this.enumType.name}.${this.name}`;
    }
}

/** A value other than an array or map, with a type tag (`"x" as MyString`). */
export class Tagged {
    constructor(
        public value: Value,
        public tag: FSType
    ) {}

    toString(): string {
        return `${String(this.value)} as ${this.tag.name}`;
    }
}

export class Box {
    constructor(public value: Value) {}

    toString(): string {
        return `box(${String(this.value)})`;
    }
}

export class FSArray {
    constructor(
        public items: readonly Value[] = [],
        public tag: FSType | undefined = undefined
    ) {}

    withItem(index: number, value: Value): FSArray {
        const items = [...this.items];
        items[index] = value;
        return new FSArray(items, this.tag);
    }

    get length(): number {
        return this.items.length;
    }

    [Symbol.iterator](): Iterator<Value> {
        return this.items[Symbol.iterator]();
    }

    toString(): string {
        return `[${this.items.map(String).join(", ")}]` + (this.tag ? ` as ${this.tag.name}` : "");
    }
}

export type Entry = [key: Value, value: Value];

/**
 * A map's entries, by each key's `keyOf`. A subclass may override `get` and `has` (to watch what's read), with a
 * `copied()` that copies (by `withEntry` and `without`) keep.
 */
export type Entries = Map<string, Entry> & { copied?(): Entries };

function copyEntries(entries: Entries): Entries {
    return entries.copied ? entries.copied() : new Map(entries);
}

/** A map: `entries` maps each key's `keyOf` to [key, value]. Iterated in key order, as FeatureScript's are. */
export class FSMap {
    constructor(
        public entries: Entries = new Map(),
        public tag: FSType | undefined = undefined
    ) {}

    static of(pairs: Iterable<readonly [Value, Value]>, tag?: FSType): FSMap {
        const entries: Entries = new Map();
        for (const [key, value] of pairs) {
            if (value !== undefined) entries.set(keyOf(key), [key, value]);
        }
        return new FSMap(entries, tag);
    }

    get(key: Value): Value {
        return this.entries.get(keyOf(key))?.[1];
    }

    getStr(key: string): Value {
        return this.entries.get("s" + key)?.[1];
    }

    /** A copy with `key` set to `value`, or removed, if it's undefined (maps don't hold undefined). */
    withEntry(key: Value, value: Value): FSMap {
        const entries = copyEntries(this.entries);
        if (value === undefined) entries.delete(keyOf(key));
        else entries.set(keyOf(key), [key, value]);
        return new FSMap(entries, this.tag);
    }

    without(key: Value): FSMap {
        const entries = copyEntries(this.entries);
        entries.delete(keyOf(key));
        return new FSMap(entries, this.tag);
    }

    sortedItems(): Entry[] {
        return [...this.entries.values()].sort((a, b) => compareKeys(a[0], b[0]));
    }

    get size(): number {
        return this.entries.size;
    }

    toString(): string {
        const inner = this.sortedItems()
            .map(([k, v]) => `${String(k)}: ${String(v)}`)
            .join(", ");
        return "{" + inner + "}" + (this.tag ? ` as ${this.tag.name}` : "");
    }
}

/** A builtin value (`is builtin`), like a context or a sketch: shared, by reference, and tagged in place. */
export abstract class Builtin {
    tag: FSType | undefined = undefined;
}

/**
 * A Part Studio's context: here, only what the evaluator's built-ins record (sketches, attributes, variables), since
 * nothing's modeled.
 */
export class Context extends Builtin {
    sketches = new Map<string, unknown>();
    variables = new Map<string, Value>();
    attributes: unknown[] = [];
    /** Installed by the geometry-enabled evaluator; kept unknown here to avoid a runtime import cycle. */
    model: unknown;

    constructor(public version: Value) {
        super();
    }

    toString(): string {
        return "<Context>";
    }
}

export function untag(value: Value): Value {
    return value instanceof Tagged ? value.value : value;
}

export function tagOf(value: Value): FSType | undefined {
    if (value instanceof FSMap || value instanceof FSArray || value instanceof Tagged) return value.tag;
    if (value instanceof EnumValue) return value.enumType;
    if (value instanceof Builtin) return value.tag;
    return undefined;
}

const identities = new WeakMap<object, number>();
let nextIdentity = 0;

/** A number for an object, as Python's `id()`: unique while it lives, in order of first being asked for. */
export function identity(value: object): number {
    let id = identities.get(value);
    if (id === undefined) {
        id = nextIdentity++;
        identities.set(value, id);
    }
    return id;
}

/**
 * A string standing in for a value, equal for values FeatureScript considers equal (ignoring type tags): a map's
 * entries are keyed by it. A string is `"s"` and itself.
 */
export function keyOf(value: Value): string {
    switch (typeof value) {
        case "string":
            return "s" + value;
        case "number":
            return "n" + String(value);
        case "undefined":
            return "u";
        case "boolean":
            return value ? "t" : "f";
    }
    if (value instanceof Tagged) return keyOf(value.value);
    if (value instanceof FSArray) return "[" + value.items.map(nestedKey).join(",") + "]";
    if (value instanceof FSMap) {
        const pairs = [...value.entries.entries()]
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
            .map(([, [k, v]]) => nestedKey(k) + ":" + nestedKey(v));
        return "{" + pairs.join(",") + "}";
    }
    if (value instanceof EnumValue) return "e" + value.ordinal + JSON.stringify(value.enumType.name);
    // Boxes, functions, contexts, and types: by identity
    return "#" + identity(value as object);
}

function nestedKey(value: Value): string {
    return typeof value === "string" ? JSON.stringify(value) : keyOf(value);
}

function rank(value: Value): number {
    switch (typeof value) {
        case "undefined":
            return 0;
        case "boolean":
            return 1;
        case "number":
            return 2;
        case "string":
            return 3;
    }
    if (value instanceof EnumValue) return 4;
    if (value instanceof FSArray) return 5;
    if (value instanceof FSMap) return 6;
    return 7;
}

/** Orders values as FeatureScript orders map keys (and as Python's `fs_eval` ordered their `key_of`s). */
export function compareKeys(a: Value, b: Value): number {
    a = untag(a);
    b = untag(b);
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    switch (ra) {
        case 0:
            return 0;
        case 1:
            return Number(a) - Number(b);
        case 2:
            return (a as number) < (b as number) ? -1 : (a as number) > (b as number) ? 1 : 0;
        case 3:
            return (a as string) < (b as string) ? -1 : (a as string) > (b as string) ? 1 : 0;
        case 4: {
            const x = a as EnumValue;
            const y = b as EnumValue;
            const names = x.enumType.name < y.enumType.name ? -1 : x.enumType.name > y.enumType.name ? 1 : 0;
            return names || x.ordinal - y.ordinal;
        }
        case 5: {
            const x = (a as FSArray).items;
            const y = (b as FSArray).items;
            for (let i = 0; i < Math.min(x.length, y.length); i++) {
                const c = compareKeys(x[i], y[i]);
                if (c) return c;
            }
            return x.length - y.length;
        }
        case 6: {
            const x = (a as FSMap).sortedItems();
            const y = (b as FSMap).sortedItems();
            for (let i = 0; i < Math.min(x.length, y.length); i++) {
                const c = compareKeys(x[i]![0], y[i]![0]) || compareKeys(x[i]![1], y[i]![1]);
                if (c) return c;
            }
            return x.length - y.length;
        }
        default:
            return identity(a as object) - identity(b as object);
    }
}

const mapGet = Map.prototype.get;

/**
 * Whether FeatureScript considers two values equal, without building either's `keyOf`: arrays and maps (such as
 * lookup tables) are compared item by item, stopping at the first difference.
 */
export function equal(a: Value, b: Value): boolean {
    if (a === b && typeof a !== "number") return true;
    if (a instanceof Tagged) return equal(a.value, b);
    if (b instanceof Tagged) return equal(a, b.value);
    const ta = typeof a;
    if (ta !== "object" || typeof b !== "object") {
        if (ta === typeof b && ta !== "object") {
            // NaN isn't equal to itself
            return a === b;
        }
        if (a instanceof FSArray || a instanceof FSMap || b instanceof FSArray || b instanceof FSMap) return false;
        return keyOf(a) === keyOf(b);
    }
    if (a instanceof FSArray) {
        if (!(b instanceof FSArray)) return false;
        if (a.items.length !== b.items.length) return false;
        for (let i = 0; i < a.items.length; i++) if (!equal(a.items[i], b.items[i])) return false;
        return true;
    }
    if (a instanceof FSMap) {
        if (!(b instanceof FSMap)) return false;
        if (a.entries.size !== b.entries.size) return false;
        // As keyOf reads them: past a subclass's own `get` (which may watch reads)
        for (const [key, [, value]] of Map.prototype.entries.call(a.entries) as IterableIterator<[string, Entry]>) {
            const other = mapGet.call(b.entries, key) as Entry | undefined;
            if (other === undefined || !equal(value, other[1])) return false;
        }
        return true;
    }
    if (b instanceof FSArray || b instanceof FSMap) return false;
    if (a instanceof EnumValue && b instanceof EnumValue) return a.enumType === b.enumType && a.name === b.name;
    return keyOf(a) === keyOf(b);
}

/** A number as FeatureScript writes it: whole numbers without a point, others as Python's `repr`. */
export function formatNumber(value: number): string {
    if (value === Infinity) return "inf";
    if (value === -Infinity) return "-inf";
    if (Number.isInteger(value) && Math.abs(value) < 1e16) return String(value);
    return pyFloatRepr(value);
}

/** The builtin type of a value, as `is` names it. */
export function typeName(value: Value): string {
    if (value instanceof Tagged) return typeName(value.value);
    switch (typeof value) {
        case "undefined":
            return "undefined";
        case "boolean":
            return "boolean";
        case "number":
            return "number";
        case "string":
            return "string";
    }
    if (value instanceof FSArray) return "array";
    if (value instanceof FSMap) return "map";
    if (value instanceof Box) return "box";
    if (value instanceof EnumValue) return "enum";
    if (value instanceof Builtin) return "builtin";
    return "function";
}
