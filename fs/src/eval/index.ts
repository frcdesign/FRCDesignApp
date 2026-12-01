/**
 * A FeatureScript evaluator: runs FeatureScript locally, for unit tests of code which doesn't model geometry (math,
 * lookup tables, editing logic, manipulator change functions) and of recorded sketches; with `geometry`, of parts built
 * on OpenCascade. See `interpreter.ts`, `geometry.ts`, and `docs/featurescripts/testing.md`.
 *
 * ```
 * const evaluator = new Evaluator(files, root);
 * const loop = evaluator.module("core/loop.fs");
 * evaluator.eval("getSprocketRadius(0.25 * inch, 16) / inch", "chain/robotChain.fs");
 * ```
 */

import { loadConfig, type Config } from "../cli/config.ts";
import type { Files } from "../util/files.ts";
import { isAbsolute, join } from "../util/path.ts";
import { Compiler, FSError, Interpreter, Module, NativeFunction, Scope, STD_PREFIX, toDisplay } from "./interpreter.ts";
import { parseExpression } from "./parser.ts";
import { FSArray, FSMap, untag, type Value } from "./values.ts";
import { geometryBuiltins, hasGeometryKernel } from "./geometry.ts";

export { FSError, toDisplay };

/** Runs a repo's FeatureScripts (its code folder, and its copy of std), parsing each file once. */
export class Evaluator {
    config: Config;
    interpreter: Interpreter;

    constructor(
        public files: Files,
        start: string,
        options: { geometry?: boolean } = {}
    ) {
        this.config = loadConfig(files, start);
        this.interpreter = new Interpreter(files, this.config.stdDir, this.config.codeDir, this.config.studiosPath);
        if (options.geometry) {
            if (!hasGeometryKernel()) throw new Error("Modeling geometry needs OpenCascade: await loadGeometryKernel() first");
            this.interpreter.builtins = geometryBuiltins(this.interpreter.builtins);
        }
    }

    /** Loads a module (and everything it imports), by its path in the code folder, or any path. */
    module(path: string): Module {
        if (!isAbsolute(path)) {
            const inCode = join(this.config.codeDir, path);
            path = this.files.stat(inCode) !== null ? inCode : join(this.config.root, path);
        }
        return this.interpreter.load(path);
    }

    /** Loads a module from FeatureScript source, as if it were in the code folder. */
    source(source: string, label = "<source>"): Module {
        return this.interpreter.loadSource(source, label, join(this.config.codeDir, label));
    }

    /**
     * Evaluates an expression where `module`'s names are visible (std's, by default), with `variables` (TypeScript
     * values, converted with `toFs`) defined too.
     */
    eval(expression: string, module: string | Module = "onshape/std/common.fs", variables: Record<string, unknown> = {}): Value {
        if (!(module instanceof Module)) {
            module = module.startsWith(STD_PREFIX)
                ? this.interpreter.load(join(this.config.stdDir, module.slice(STD_PREFIX.length)))
                : this.module(module);
        }
        const scope = new Scope();
        for (const [name, value] of Object.entries(variables)) scope.vars.set(name, toFs(value));
        return new Compiler(module).expression(parseExpression(expression))(scope);
    }

    /** Calls a FeatureScript function value with arguments (converted with `toFs`). */
    call(fn: Value, ...args: unknown[]): Value {
        return this.interpreter.call(
            fn,
            args.map((arg) => toFs(arg))
        );
    }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    if (typeof value !== "object" || value === null) return false;
    const prototype = Object.getPrototypeOf(value) as unknown;
    return prototype === Object.prototype || prototype === null;
}

/**
 * A TypeScript value as FeatureScript's: numbers, strings, booleans, undefined (or null), arrays, plain objects and
 * Maps (and FeatureScript values, as they are). A TypeScript function becomes a FeatureScript function.
 */
export function toFs(value: unknown): Value {
    if (value === null || value === undefined) return undefined;
    if (typeof value === "boolean" || typeof value === "string" || typeof value === "number") return value;
    if (Array.isArray(value)) return new FSArray(value.map(toFs));
    if (value instanceof Map) return FSMap.of([...value].map(([k, v]) => [toFs(k), toFs(v)] as const));
    if (isPlainObject(value)) return FSMap.of(Object.entries(value).map(([k, v]) => [k, toFs(v)] as const));
    if (typeof value === "function") {
        const fn = value as (...args: Value[]) => unknown;
        return new NativeFunction(fn.name || "native", (...args) => toFs(fn(...args)));
    }
    return value as Value;
}

/**
 * A FeatureScript value as TypeScript's: arrays as arrays, maps as plain objects (keyed by their keys as strings), and a
 * `ValueWithUnits` as its value in std's base units (meters, radians, ...), or with `unit` given (like "inch"), in it.
 */
export function toPython(value: Value, unit?: keyof typeof UNITS): unknown {
    value = untag(value);
    if (value instanceof FSMap) {
        const number = value.getStr("value");
        if (value.getStr("unit") !== undefined && typeof number === "number") {
            return unit ? number / UNITS[unit] : number;
        }
        const out: Record<string, unknown> = {};
        for (const [k, v] of value.sortedItems()) out[String(toPython(k))] = toPython(v, unit);
        return out;
    }
    if (value instanceof FSArray) return value.items.map((item) => toPython(item, unit));
    return value;
}

export const toJs = toPython;

const UNITS = {
    meter: 1.0,
    centimeter: 0.01,
    millimeter: 0.001,
    inch: 0.0254,
    foot: 0.3048,
    radian: 1.0,
    degree: 0.0174532925199432957692
} as const;
