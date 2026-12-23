/**
 * FeatureScript values as plain ones, and back, for the evaluator's geometry: lengths in meters, angles in radians,
 * vectors as arrays.
 */

import { EnumType, EnumValue, FSArray, FSMap, FSType, untag, type Value } from "./values.ts";
import { symbolValue, type Interpreter } from "./interpreter.ts";
import type { Motion } from "./solids.ts";
import { perpendicular, unit, type Vec3 } from "./vectors.ts";
import { join } from "../util/path.ts";

export type FeatureId = readonly string[];

export class OperationError extends Error {}

export function idParts(value: Value): FeatureId {
    value = untag(value);
    if (!(value instanceof FSArray)) throw new OperationError("expected an Id");
    return value.items.map((item) => String(untag(item)));
}

export function number(value: Value | undefined): number {
    value = untag(value);
    if (value instanceof FSMap) {
        const inner = untag(value.getStr("value"));
        if (typeof inner !== "number") throw new OperationError("expected a number or a value with units");
        return inner;
    }
    if (typeof value !== "number") throw new OperationError(`expected a number`);
    return value;
}

export function optionalNumber(value: Value | undefined, fallback: number): number {
    return value === undefined ? fallback : number(value);
}

export function vec3(value: Value | undefined): Vec3 {
    value = untag(value);
    if (!(value instanceof FSArray) || value.items.length !== 3) throw new OperationError("expected a 3D vector");
    return [number(value.items[0]), number(value.items[1]), number(value.items[2])];
}

/** A 3D vector, or undefined for anything else. */
export function tryVec3(value: Value | undefined): Vec3 | undefined {
    const found = untag(value);
    if (!(found instanceof FSArray) || found.items.length !== 3) return undefined;
    const measures = found.items.map((item) => untag(item));
    return measures.every((item) => typeof item === "number" || (item instanceof FSMap && item.getStr("unit") !== undefined)) ? vec3(value) : undefined;
}

export function field(value: Value | undefined, key: string): Value | undefined {
    value = untag(value);
    if (!(value instanceof FSMap)) throw new OperationError(`expected a map with ${key}`);
    return value.getStr(key);
}

/** A `Plane` as (origin, normal, x). */
export function plane(value: Value | undefined): [Vec3, Vec3, Vec3] {
    const normal = vec3(field(value, "normal"));
    const x = field(value, "x");
    return [vec3(field(value, "origin")), unit(normal), unit(x === undefined ? perpendicular(normal) : vec3(x))];
}

/** A `Line` as (origin, direction). */
export function line(value: Value | undefined): [Vec3, Vec3] {
    return [vec3(field(value, "origin")), unit(vec3(field(value, "direction")))];
}

/** A `CoordSystem` as (origin, xAxis, zAxis). */
export function coordSystem(value: Value | undefined): [Vec3, Vec3, Vec3] {
    return [vec3(field(value, "origin")), unit(vec3(field(value, "xAxis"))), unit(vec3(field(value, "zAxis")))];
}

export function enumName(value: Value | undefined): string | undefined {
    value = untag(value);
    if (value === undefined) return undefined;
    if (value instanceof EnumValue) return value.name;
    if (typeof value === "string") return value;
    throw new OperationError("expected an enum value");
}

export function enumNames(value: Value | undefined): string[] {
    value = untag(value);
    if (value instanceof FSArray) return value.items.map((item) => enumName(item)!);
    const name = enumName(value);
    return name === undefined ? [] : [name];
}

export function boolean(value: Value | undefined): boolean {
    value = untag(value);
    return value !== undefined && value !== false;
}

export function items(value: Value | undefined): Value[] {
    value = untag(value);
    return value instanceof FSArray ? [...value.items] : [];
}

/** A `Transform` as a motion. */
export function motion(value: Value | undefined): Motion {
    const linear = items(field(value, "linear")).map((row) => vec3(row));
    if (linear.length !== 3) throw new OperationError("expected a transform");
    return { linear: linear as [Vec3, Vec3, Vec3], translation: vec3(field(value, "translation")) };
}

/** A FeatureScript value as JSON: numbers with units in base units, enums by name, maps keyed by strings. */
export function toPlain(value: Value): unknown {
    value = untag(value);
    if (value instanceof FSMap) {
        const inner = value.getStr("value");
        if (value.getStr("unit") !== undefined && inner !== undefined) return untag(inner);
        return Object.fromEntries(value.sortedItems().map(([k, v]) => [String(toPlain(k)), toPlain(v)]));
    }
    if (value instanceof FSArray) return value.items.map(toPlain);
    if (value instanceof EnumValue) return value.name;
    return value;
}

/** Makes std's typed values (vectors with units, planes, cylinders, queries) with std's own constructors. */
export class Maker {
    private symbols = new Map<string, Value>();

    constructor(private interpreter: Interpreter) {}

    private symbol(file: string, name: string): Value {
        const key = `${file}:${name}`;
        let found = this.symbols.get(key);
        if (found === undefined) {
            const symbol = this.interpreter.load(join(this.interpreter.stdDir, file)).exportedSymbol(name);
            if (symbol === undefined) throw new OperationError(`std's ${file} doesn't export ${name}`);
            found = symbolValue(symbol);
            this.symbols.set(key, found);
        }
        return found;
    }

    call(file: string, name: string, ...args: Value[]): Value {
        return this.interpreter.call(this.symbol(file, name), args);
    }

    private unit(name: string): Value {
        return this.symbol("units.fs", name);
    }

    length(meters: number): Value {
        return this.interpreter.binary("*", meters, this.unit("meter"), undefined);
    }

    angle(radians: number): Value {
        return this.interpreter.binary("*", radians, this.unit("radian"), undefined);
    }

    /** A value in meters to a power: an area, or a volume. */
    power(value: number, power: number): Value {
        return this.interpreter.binary("*", value, this.interpreter.binary("^", this.unit("meter"), power, undefined), undefined);
    }

    /** A map as one of std's types. */
    typed(file: string, type: string, pairs: readonly (readonly [Value, Value])[]): Value {
        const found = this.symbol(file, type);
        return FSMap.of(pairs, found instanceof FSType ? found : undefined);
    }

    enumValue(file: string, type: string, name: string): Value {
        const found = this.symbol(file, type);
        const value = found instanceof EnumType ? found.members.get(name) : undefined;
        if (value === undefined) throw new OperationError(`std's ${file} doesn't export ${type}.${name}`);
        return value;
    }

    point(p: Vec3): Value {
        return this.call("vector.fs", "vector", ...p.map((c) => this.length(c)));
    }

    direction(d: Vec3): Value {
        return this.call("vector.fs", "vector", ...d);
    }

    coordSystem(origin: Vec3, x: Vec3, z: Vec3): Value {
        return this.call("coordSystem.fs", "coordSystem", this.point(origin), this.direction(x), this.direction(z));
    }

    plane(origin: Vec3, normal: Vec3, x: Vec3): Value {
        return this.call("surfaceGeometry.fs", "plane", this.point(origin), this.direction(normal), this.direction(x));
    }

    line(origin: Vec3, direction: Vec3): Value {
        return this.call("curveGeometry.fs", "line", this.point(origin), this.direction(direction));
    }

    circle(center: Vec3, x: Vec3, axis: Vec3, radius: number): Value {
        return this.call("curveGeometry.fs", "circle", this.coordSystem(center, x, axis), this.length(radius));
    }

    transient(tid: string): Value {
        return this.call("query.fs", "qTransient", tid);
    }
}

const makers = new WeakMap<Interpreter, Maker>();

export function makerOf(interpreter: Interpreter): Maker {
    let maker = makers.get(interpreter);
    if (maker === undefined) {
        maker = new Maker(interpreter);
        makers.set(interpreter, maker);
    }
    return maker;
}
