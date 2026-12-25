/**
 * The built-in functions std calls (`@size`, `@sqrt`, `@skArc`, ...): each takes the interpreter, its arguments
 * (FeatureScript values), and where it's called from.
 *
 * Only those which compute values are here by default: containers, math, strings, matrices. Built-ins which model
 * geometry are installed by the opt-in backend in `geometry.ts`. Sketches are recorded by default:
 * `@newSketch` makes a `Sketch` which the `@sk...` built-ins add their entities to, as they're given (a circle's center
 * and radius, an arc's start, middle, and end, ...), and `@skSolve` files it in its context's `sketches`, by its id.
 * Constraints are recorded too, but not solved, so only sketches whose entities are fully given come out right.
 */

import { pyFloat, pyFloatRepr, pyStrRepr, pySum } from "../util/py-number.ts";
import type { At } from "./ast.ts";
import { error, toDisplay } from "./errors.ts";
import type { Interpreter } from "./interpreter.ts";
import { Builtin, Context, FSArray, FSMap, equal, keyOf, untag, type Value } from "./values.ts";

export type BuiltinFunction = (interp: Interpreter, args: Value[], at: At) => Value;

export interface SketchEntity {
    type: string;
    id: string;
    value: FSMap;
}

export interface SketchConstraint {
    id: string;
    value: FSMap;
}

/** A sketch, as recorded (see the module's description). */
export class Sketch extends Builtin {
    plane: Value;
    entities: SketchEntity[] = [];
    constraints: SketchConstraint[] = [];
    solved = false;

    constructor(
        public context: Context,
        public id: Value,
        value: FSMap
    ) {
        super();
        this.plane = value.getStr("sketchPlane");
    }

    toString(): string {
        return `<Sketch ${String(this.id)}>`;
    }
}

function number(value: Value, at: At, name = "argument"): number {
    value = untag(value);
    if (typeof value !== "number") throw error(`The ${name} must be a number`, at);
    return value;
}

function array(value: Value, at: At): FSArray {
    value = untag(value);
    if (!(value instanceof FSArray)) throw error("Expected an array", at);
    return value;
}

function map(value: Value, at: At): FSMap {
    value = untag(value);
    if (!(value instanceof FSMap)) throw error("Expected a map", at);
    return value;
}

function string(value: Value, at: At): string {
    value = untag(value);
    if (typeof value !== "string") throw error("Expected a string", at);
    return value;
}

function index(value: Value, at: At): number {
    const n = number(value, at, "index");
    if (!Number.isFinite(n)) throw new RangeError("cannot convert float infinity to integer");
    if (n !== Math.trunc(n)) throw error("An index must be a whole number", at);
    return n;
}

function floatList(value: Value, at: At): number[] {
    return array(value, at).items.map((item) => number(item, at));
}

function matrix(value: Value, at: At): number[][] {
    return array(value, at).items.map((row) => floatList(row, at));
}

function fromMatrix(rows: number[][]): FSArray {
    return new FSArray(rows.map((row) => new FSArray([...row])));
}

// Containers

function bSize(_: Interpreter, args: Value[], at: At): Value {
    const value = untag(args[0]);
    if (value instanceof FSArray) return value.items.length;
    if (value instanceof FSMap) return value.entries.size;
    if (typeof value === "string") return [...value].length;
    throw error("@size of something without a size", at);
}

function bResize(_: Interpreter, args: Value[], at: At): Value {
    const arr = array(args[0], at);
    const size = index(args[1], at);
    const fill = args.length > 2 ? args[2] : undefined;
    const items = arr.items.slice(0, size);
    for (let i = arr.items.length; i < size; i++) items.push(fill);
    return new FSArray(items, arr.tag);
}

function bSubArray(_: Interpreter, args: Value[], at: At): Value {
    const arr = array(args[0], at);
    const start = index(args[1], at);
    const end = args.length > 2 ? index(args[2], at) : arr.items.length;
    if (start < 0 || end > arr.items.length || start > end) throw error("@subArray's range is out of the array", at);
    return new FSArray(arr.items.slice(start, end));
}

function bConcatenateArrays(_: Interpreter, args: Value[], at: At): Value {
    const items: Value[] = [];
    for (const each of array(args[0], at).items) items.push(...array(each, at).items);
    return new FSArray(items);
}

function bIndexOf(_: Interpreter, args: Value[], at: At): Value {
    const arr = array(args[0], at);
    let start = args.length > 2 ? index(args[2], at) : 0;
    if (start < 0) start = Math.max(0, arr.items.length + start);
    for (let i = start; i < arr.items.length; i++) {
        if (equal(arr.items[i], args[1])) return i;
    }
    return -1;
}

function bKeys(_: Interpreter, args: Value[], at: At): Value {
    return new FSArray(map(args[0], at).sortedItems().map(([key]) => key));
}

function bValues(_: Interpreter, args: Value[], at: At): Value {
    return new FSArray(map(args[0], at).sortedItems().map(([, value]) => value));
}

function bMergeMaps(_: Interpreter, args: Value[], at: At): Value {
    const first = map(args[0], at);
    const second = map(args[1], at);
    const entries = new Map(first.entries);
    for (const [key, entry] of second.entries) entries.set(key, entry);
    return new FSMap(entries, first.tag);
}

function bIntersectMaps(_: Interpreter, args: Value[], at: At): Value {
    const maps = array(args[0], at).items.map((m) => map(m, at));
    if (!maps.length) return new FSMap();
    const entries = new Map(
        [...maps[0]!.entries].filter(([key]) => maps.slice(1).every((m) => m.entries.has(key)))
    );
    return new FSMap(entries);
}

function bReverse(_: Interpreter, args: Value[], at: At): Value {
    const arr = array(args[0], at);
    return new FSArray([...arr.items].reverse(), arr.tag);
}

function bRange(interp: Interpreter, args: Value[], at: At): Value {
    const start = args[0];
    const end = args[1];
    const count = index(args[2], at);
    if (count < 1) throw error("@range needs a positive count", at);
    if (count === 1) return new FSArray([start]);
    const span = interp.binary("-", end, start, at);
    const items: Value[] = [];
    for (let i = 0; i < count; i++) {
        // Multiplied before it's divided, so an integer range's values are whole numbers (13, not 12.999999999999998)
        const step = interp.binary("/", interp.binary("*", span, i, at), count - 1, at);
        items.push(interp.binary("+", start, step, at));
    }
    return new FSArray(items);
}

function bTolerantSort(_: Interpreter, args: Value[], at: At): Value {
    const values = floatList(args[0], at);
    const tolerance = number(args[1], at);
    const order = values.map((_, i) => i).sort((a, b) => values[a]! - values[b]!);
    return tolerance >= 0 ? new FSArray(order) : new FSArray();
}

// Math

/** A math function, failing where Python's `math` raises (a domain error or overflow) rather than giving NaN or inf. */
function unaryMath(name: string, fn: (x: number) => number, finiteInput = false): BuiltinFunction {
    return (_, args, at) => {
        const x = number(args[0], at);
        const result = fn(x);
        const failed =
            (Number.isNaN(result) && !Number.isNaN(x)) ||
            (!Number.isFinite(result) && !Number.isNaN(result) && Number.isFinite(x)) ||
            (finiteInput && !Number.isFinite(x));
        if (failed) throw error(`Can't evaluate ${name} of ${pyStr(args[0])}`, at);
        return result;
    };
}

function pyStr(value: Value): string {
    return typeof value === "number" ? pyFloatRepr(value) : String(value);
}

function bHypot(_: Interpreter, args: Value[], at: At): Value {
    return Math.hypot(number(args[0], at), number(args[1], at));
}

function bAtan2(_: Interpreter, args: Value[], at: At): Value {
    return Math.atan2(number(args[0], at), number(args[1], at));
}

/** A number, or a `ValueWithUnits`'s value. */
function numberOrValue(value: Value, at: At): number {
    value = untag(value);
    if (value instanceof FSMap) value = untag(value.getStr("value"));
    return number(value, at);
}

function bNormalize(_: Interpreter, args: Value[], at: At): Value {
    const values = array(args[0], at).items.map((item) => numberOrValue(item, at));
    const norm = Math.sqrt(pySum(values.map((x) => x * x)));
    if (norm === 0) throw error("Can't normalize a zero vector", at);
    return new FSArray(values.map((x) => x / norm));
}

function bIsMatrix(_: Interpreter, args: Value[]): Value {
    const value = untag(args[0]);
    if (!(value instanceof FSArray) || !value.items.length) return false;
    let width: number | undefined;
    for (let row of value.items) {
        row = untag(row);
        if (!(row instanceof FSArray) || !row.items.length || row.items.some((x) => typeof untag(x) !== "number")) {
            return false;
        }
        if (width === undefined) width = row.items.length;
        else if (row.items.length !== width) return false;
    }
    return true;
}

function bMatrixIdentity(_: Interpreter, args: Value[], at: At): Value {
    const size = index(args[0], at);
    const rows: number[][] = [];
    for (let i = 0; i < size; i++) {
        const row: number[] = [];
        for (let j = 0; j < size; j++) row.push(i === j ? 1 : 0);
        rows.push(row);
    }
    return fromMatrix(rows);
}

/** A counterclockwise rotation (looking against the axis) about `axis` by `angle` radians: Rodrigues' formula. */
function bMatrixRotation3d(_: Interpreter, args: Value[], at: At): Value {
    const axis = floatList(args[0], at);
    if (axis.length !== 3) throw new TypeError(`expected 3 values to unpack, got ${axis.length}`);
    let [x, y, z] = axis as [number, number, number];
    const length = Math.sqrt(x * x + y * y + z * z);
    if (length === 0) throw error("Can't rotate about a zero vector", at);
    [x, y, z] = [x / length, y / length, z / length];
    const angle = number(args[1], at);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const t = 1 - Math.cos(angle);
    return fromMatrix([
        [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
        [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
        [t * x * z - s * y, t * y * z + s * x, t * z * z + c]
    ]);
}

function bMatrixMultiply(_: Interpreter, args: Value[], at: At): Value {
    const left = untag(args[0]);
    const right = untag(args[1]);
    if (typeof right === "number") return fromMatrix(matrix(left, at).map((row) => row.map((x) => x * right)));
    if (typeof left === "number") return fromMatrix(matrix(right, at).map((row) => row.map((x) => x * left)));
    const a = matrix(left, at);
    const rightItems = array(right, at).items;
    if (rightItems.length && typeof untag(rightItems[0]) === "number") {
        const vector = floatList(right, at);
        return new FSArray(a.map((row) => pySum(vector.map((v, j) => indexed(row, j) * v))));
    }
    const b = matrix(right, at);
    const columns = indexed(b, 0).length;
    return fromMatrix(
        a.map((row) => {
            const out: number[] = [];
            for (let j = 0; j < columns; j++) out.push(pySum(b.map((bRow, k) => indexed(row, k) * indexed(bRow, j))));
            return out;
        })
    );
}

/** `list[i]`, failing as Python's IndexError would. */
function indexed<T>(list: readonly T[], i: number): T {
    if (i >= list.length) throw new RangeError("list index out of range");
    return list[i]!;
}

function elementwise(fn: (x: number, y: number) => number): BuiltinFunction {
    return (_, args, at) => {
        const a = matrix(args[0], at);
        const b = matrix(args[1], at);
        const rows: number[][] = [];
        for (let i = 0; i < Math.min(a.length, b.length); i++) {
            const ra = a[i]!;
            const rb = b[i]!;
            const row: number[] = [];
            for (let j = 0; j < Math.min(ra.length, rb.length); j++) row.push(fn(ra[j]!, rb[j]!));
            rows.push(row);
        }
        return fromMatrix(rows);
    };
}

function bMatrixNegate(_: Interpreter, args: Value[], at: At): Value {
    return fromMatrix(matrix(args[0], at).map((row) => row.map((x) => -x)));
}

function bMatrixTranspose(_: Interpreter, args: Value[], at: At): Value {
    const m = matrix(args[0], at);
    if (!m.length) return fromMatrix([]);
    const width = Math.min(...m.map((row) => row.length));
    const rows: number[][] = [];
    for (let j = 0; j < width; j++) rows.push(m.map((row) => row[j]!));
    return fromMatrix(rows);
}

function bMatrixSquaredNorm(_: Interpreter, args: Value[], at: At): Value {
    return pySum(matrix(args[0], at).flatMap((row) => row.map((x) => x * x)));
}

function argmaxAbs(m: number[][], from: number, column: number): number {
    let best = from;
    for (let r = from + 1; r < m.length; r++) {
        if (Math.abs(m[r]![column]!) > Math.abs(m[best]![column]!)) best = r;
    }
    return best;
}

function determinant(input: number[][]): number {
    const n = input.length;
    const m = input.map((row) => [...row]);
    let det = 1;
    for (let i = 0; i < n; i++) {
        const pivot = argmaxAbs(m, i, i);
        if (m[pivot]![i] === 0) return 0;
        if (pivot !== i) {
            [m[i], m[pivot]] = [m[pivot]!, m[i]!];
            det = -det;
        }
        det *= m[i]![i]!;
        for (let r = i + 1; r < n; r++) {
            const factor = m[r]![i]! / m[i]![i]!;
            for (let c = i; c < n; c++) m[r]![c]! -= factor * m[i]![c]!;
        }
    }
    return det;
}

function bMatrixDeterminant(_: Interpreter, args: Value[], at: At): Value {
    return determinant(matrix(args[0], at));
}

function bMatrixInverse(_: Interpreter, args: Value[], at: At): Value {
    const m = matrix(args[0], at);
    const n = m.length;
    let augmented = m.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let i = 0; i < n; i++) {
        const pivot = argmaxAbs(augmented, i, i);
        if (Math.abs(augmented[pivot]![i]!) < 1e-300) throw error("The matrix can't be inverted", at);
        [augmented[i], augmented[pivot]] = [augmented[pivot]!, augmented[i]!];
        const scale = augmented[i]![i]!;
        augmented[i] = augmented[i]!.map((x) => x / scale);
        const pivotRow = augmented[i]!;
        augmented = augmented.map((row, r) => {
            if (r === i) return row;
            const factor = row[i]!;
            return row.map((x, k) => x - factor * pivotRow[k]!);
        });
    }
    return fromMatrix(augmented.map((row) => row.slice(n)));
}

/** The indices of points, in groups within a tolerance of their first. */
function bClusterPoints(_: Interpreter, args: Value[], at: At): Value {
    const points = matrix(args[0], at);
    const tolerance = untag(args[1]) as number;
    const clusters: number[][] = [];
    points.forEach((point, i) => {
        const near = clusters.find(([first]) => Math.hypot(...point.map((x, k) => x - points[first!]![k]!)) <= tolerance);
        if (near === undefined) clusters.push([i]);
        else near.push(i);
    });
    return new FSArray(clusters.map((cluster) => new FSArray(cluster)));
}

// Strings

function bStringToNumber(_: Interpreter, args: Value[], at: At): Value {
    const text = string(args[0], at).trim();
    const parsed = pyFloat(text);
    if (parsed === undefined) throw error(`${pyStrRepr(text)} isn't a number`, at);
    return parsed;
}

function bLength(_: Interpreter, args: Value[], at: At): Value {
    return [...string(args[0], at)].length;
}

function bSubstring(_: Interpreter, args: Value[], at: At): Value {
    // By code point, as `@length` counts
    const characters = [...string(args[0], at)];
    const start = index(args[1], at);
    const end = args.length > 2 ? index(args[2], at) : characters.length;
    return characters.slice(start, end).join("");
}

function bStartsWith(_: Interpreter, args: Value[], at: At): Value {
    return string(args[0], at).startsWith(string(args[1], at));
}

function bEndsWith(_: Interpreter, args: Value[], at: At): Value {
    return string(args[0], at).endsWith(string(args[1], at));
}

function bSplitIntoCharacters(_: Interpreter, args: Value[], at: At): Value {
    return new FSArray([...string(args[0], at)]);
}

/** A regular expression in Java's syntax (FeatureScript's), which is mostly JavaScript's too. */
function regex(pattern: string, flags = ""): RegExp {
    return new RegExp(pattern, flags);
}

/** Every match, as Python's `finditer` finds them (an empty match is followed by a search one character on). */
function findAll(pattern: RegExp, text: string): RegExpExecArray[] {
    const global = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g");
    const matches: RegExpExecArray[] = [];
    let found: RegExpExecArray | null;
    while ((found = global.exec(text)) !== null) {
        matches.push(found);
        if (found[0] === "") global.lastIndex = found.index + 1;
        if (global.lastIndex > text.length) break;
    }
    return matches;
}

function bSplitByRegexp(_: Interpreter, args: Value[], at: At): Value {
    const text = string(args[0], at);
    const parts: Value[] = [];
    let last = 0;
    for (const found of findAll(regex(string(args[1], at)), text)) {
        parts.push(text.slice(last, found.index));
        parts.push(...found.slice(1));
        last = found.index + found[0].length;
    }
    parts.push(text.slice(last));
    // Like Java's split, without trailing empty strings
    while (parts.length && parts[parts.length - 1] === "") parts.pop();
    return new FSArray(parts);
}

function bIndexOfString(_: Interpreter, args: Value[], at: At): Value {
    let start = args.length > 2 ? index(args[2], at) : 0;
    const text = string(args[0], at);
    const sought = string(args[1], at);
    if (start < 0) start = Math.max(0, text.length + start);
    if (start > text.length) return -1;
    return text.indexOf(sought, start);
}

function bIndexOfRegexp(_: Interpreter, args: Value[], at: At): Value {
    const start = args.length > 2 ? index(args[2], at) : 0;
    const pattern = regex(string(args[1], at), "g");
    pattern.lastIndex = Math.max(0, start);
    const found = pattern.exec(string(args[0], at));
    return found ? found.index : -1;
}

function bRepeatString(_: Interpreter, args: Value[], at: At): Value {
    return string(args[0], at).repeat(Math.max(0, index(args[1], at)));
}

function bMatch(_: Interpreter, args: Value[], at: At): Value {
    const text = string(args[0], at);
    // The whole string must match, as with Java's `matches`
    const found = regex(`^(?:${string(args[1], at)})$`).exec(text);
    if (found === null) {
        return FSMap.of([
            ["hasMatch", false],
            ["captures", new FSArray()]
        ]);
    }
    const captures = found.map((group) => group ?? "");
    return FSMap.of([
        ["hasMatch", true],
        ["captures", new FSArray(captures)]
    ]);
}

function bReplace(_: Interpreter, args: Value[], at: At): Value {
    const replacement = string(args[2], at);
    const text = string(args[0], at);
    const expand = (found: RegExpExecArray): string => {
        // $n is a group; anything else is literal (std passes regexes, backslashes and all, as replacements)
        let out = "";
        let i = 0;
        while (i < replacement.length) {
            const char = replacement[i]!;
            if (char === "$" && i + 1 < replacement.length && /[0-9]/.test(replacement[i + 1]!)) {
                const group = Number(replacement[i + 1]);
                if (group >= found.length) throw new RangeError("no such group");
                out += found[group] ?? "";
                i += 2;
            } else {
                out += char;
                i += 1;
            }
        }
        return out;
    };
    let out = "";
    let last = 0;
    for (const found of findAll(regex(string(args[1], at)), text)) {
        out += text.slice(last, found.index) + expand(found);
        last = found.index + found[0].length;
    }
    return out + text.slice(last);
}

function bParseJson(_: Interpreter, args: Value[], at: At): Value {
    const convert = (value: unknown): Value => {
        if (value === null) return undefined;
        if (typeof value === "boolean" || typeof value === "string" || typeof value === "number") return value;
        if (Array.isArray(value)) return new FSArray(value.map(convert));
        return FSMap.of(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, convert(v)] as const));
    };
    return convert(JSON.parse(string(args[0], at)));
}

function bPrint(interp: Interpreter, args: Value[], at: At): Value {
    interp.output.push(string(args[0], at));
    return undefined;
}

// Contexts and sketches

function context(value: Value): Context {
    const found = untag(value);
    if (!(found instanceof Context)) throw new TypeError(`${toDisplay(found)} isn't a context`);
    return found;
}

function bIsContext(_: Interpreter, args: Value[]): Value {
    return untag(args[0]) instanceof Context;
}

function bNewContext(_: Interpreter, args: Value[]): Value {
    return new Context(args.length ? args[0] : undefined);
}

function bIsAtVersionOrLater(): Value {
    return true;
}

function bGetCurrentVersion(_: Interpreter, args: Value[]): Value {
    return context(args[0]).version;
}

function bIsInSheetMetalFeature(): Value {
    return false;
}

function bNewSketch(_: Interpreter, args: Value[], at: At): Value {
    return new Sketch(context(args[0]), args[1], map(args[2], at));
}

function bIsSketch(_: Interpreter, args: Value[]): Value {
    return untag(args[0]) instanceof Sketch;
}

function sketchEntity(kind: string): BuiltinFunction {
    return (_, args, at) => {
        const sketch = untag(args[0]);
        if (!(sketch instanceof Sketch)) throw error("Expected a sketch", at);
        sketch.entities.push({ type: kind, id: string(args[1], at), value: map(args[2], at) });
        return undefined;
    };
}

function sketchOf(value: Value): Sketch {
    const sketch = untag(value);
    if (!(sketch instanceof Sketch)) throw new TypeError(`${toDisplay(sketch)} isn't a sketch`);
    return sketch;
}

function bSkConstraint(_: Interpreter, args: Value[], at: At): Value {
    sketchOf(args[0]).constraints.push({ id: string(args[1], at), value: map(args[2], at) });
    return undefined;
}

function bSkSolve(_: Interpreter, args: Value[]): Value {
    const sketch = sketchOf(args[0]);
    sketch.solved = true;
    sketch.context.sketches.set(keyOf(sketch.id), sketch);
    return undefined;
}

function bNoop(): Value {
    return undefined;
}

function bSetVariable(_: Interpreter, args: Value[], at: At): Value {
    context(args[0]).variables.set(string(args[1], at), args[2]);
    return undefined;
}

function bGetVariable(_: Interpreter, args: Value[], at: At): Value {
    const variables = context(args[0]).variables;
    const name = string(args[1], at);
    if (!variables.has(name)) {
        if (args.length > 2) return args[2];
        throw error(`The variable ${name} isn't set`, at);
    }
    return variables.get(name);
}

export const BUILTINS: ReadonlyMap<string, BuiltinFunction> = new Map<string, BuiltinFunction>([
    // Containers
    ["size", bSize],
    ["resize", bResize],
    ["subArray", bSubArray],
    ["concatenateArrays", bConcatenateArrays],
    ["indexOf", bIndexOf],
    ["keys", bKeys],
    ["values", bValues],
    ["mergeMaps", bMergeMaps],
    ["intersectMaps", bIntersectMaps],
    ["reverse", bReverse],
    ["range", bRange],
    ["tolerantSort", bTolerantSort],
    // Math
    ["floor", unaryMath("floor", Math.floor, true)],
    ["ceil", unaryMath("ceil", Math.ceil, true)],
    ["sqrt", unaryMath("sqrt", Math.sqrt)],
    ["log", unaryMath("log", Math.log)],
    ["log10", unaryMath("log10", Math.log10)],
    ["exp", unaryMath("exp", Math.exp)],
    ["exp2", unaryMath("<lambda>", (x) => 2 ** x)],
    ["sin", unaryMath("sin", Math.sin)],
    ["cos", unaryMath("cos", Math.cos)],
    ["tan", unaryMath("tan", Math.tan)],
    ["asin", unaryMath("asin", Math.asin)],
    ["acos", unaryMath("acos", Math.acos)],
    ["atan", unaryMath("atan", Math.atan)],
    ["sinh", unaryMath("sinh", Math.sinh)],
    ["cosh", unaryMath("cosh", Math.cosh)],
    ["tanh", unaryMath("tanh", Math.tanh)],
    ["asinh", unaryMath("asinh", Math.asinh)],
    ["acosh", unaryMath("acosh", Math.acosh)],
    ["atanh", unaryMath("atanh", Math.atanh)],
    ["hypot", bHypot],
    ["atan2", bAtan2],
    ["normalize", bNormalize],
    // Matrices
    ["isMatrix", bIsMatrix],
    ["matrixIdentity", bMatrixIdentity],
    ["matrixRotation3d", bMatrixRotation3d],
    ["matrixMultiply", bMatrixMultiply],
    ["matrixSum", elementwise((x, y) => x + y)],
    ["matrixDifference", elementwise((x, y) => x - y)],
    ["matrixCwiseProduct", elementwise((x, y) => x * y)],
    ["matrixNegate", bMatrixNegate],
    ["matrixTranspose", bMatrixTranspose],
    ["matrixSquaredNorm", bMatrixSquaredNorm],
    ["matrixDeterminant", bMatrixDeterminant],
    ["matrixInverse", bMatrixInverse],
    ["clusterPoints", bClusterPoints],
    // Strings
    ["stringToNumber", bStringToNumber],
    ["length", bLength],
    ["substring", bSubstring],
    ["startsWith", bStartsWith],
    ["endsWith", bEndsWith],
    ["splitIntoCharacters", bSplitIntoCharacters],
    ["splitByRegexp", bSplitByRegexp],
    ["indexOfString", bIndexOfString],
    ["indexOfRegexp", bIndexOfRegexp],
    ["repeatString", bRepeatString],
    ["match", bMatch],
    ["replace", bReplace],
    ["parseJson", bParseJson],
    ["print", bPrint],
    // Contexts
    ["transientIdToString", (_interpreter, [id]) => String(untag(id!))],
    ["isContext", bIsContext],
    ["newContext", bNewContext],
    ["isAtVersionOrLater", bIsAtVersionOrLater],
    ["getCurrentVersion", bGetCurrentVersion],
    ["isInSheetMetalFeature", bIsInSheetMetalFeature],
    ["setVariable", bSetVariable],
    ["getVariable", bGetVariable],
    ["setExternalDisambiguation", bNoop],
    ["addDebugEntities", bNoop],
    // Sketches
    ["newSketch", bNewSketch],
    ["isSketch", bIsSketch],
    ["skPoint", sketchEntity("point")],
    ["skLineSegment", sketchEntity("line")],
    ["skCircle", sketchEntity("circle")],
    ["skEllipse", sketchEntity("ellipse")],
    ["skArc", sketchEntity("arc")],
    ["skEllipticalArc", sketchEntity("ellipticalArc")],
    ["skFitSpline", sketchEntity("fitSpline")],
    ["skSpline", sketchEntity("spline")],
    ["skSplineSegment", sketchEntity("splineSegment")],
    ["skInterpolatedSpline", sketchEntity("interpolatedSpline")],
    ["skBezier", sketchEntity("bezier")],
    ["skText", sketchEntity("text")],
    ["skConstraint", bSkConstraint],
    ["skSetInitialGuess", bNoop],
    ["skSolve", bSkSolve]
]);
