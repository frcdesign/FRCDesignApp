/**
 * Runs FeatureScript: loads modules (and what they import, std included), and compiles their syntax trees into
 * closures, which run with FeatureScript's semantics (see `values.ts`).
 *
 * std's own FeatureScript runs as is: units, vectors, transforms, and so on are std's code, on top of the built-ins
 * (`@size`, `@sqrt`, ...) in `builtins.ts`. Built-ins which model geometry (operations, evaluations) are available
 * only with the evaluator's geometry, on brepkit (`geometry.ts`).
 */

import type { Files } from "../util/files.ts";
import { basename, dirname, extname, join, relativeTo } from "../util/path.ts";
import { pngSize, pngUrl } from "../util/png.ts";
import * as ast from "./ast.ts";
import type { At } from "./ast.ts";
import { BUILTINS, type BuiltinFunction } from "./builtins.ts";
import { FSError, error, toDisplay } from "./errors.ts";
import { parse, parseExpression } from "./parser.ts";
import {
    Box,
    Builtin,
    EnumType,
    EnumValue,
    FSArray,
    FSMap,
    FSType,
    Tagged,
    equal,
    formatNumber,
    identity,
    keyOf,
    tagOf,
    typeName,
    untag,
    type Entries,
    type Value
} from "./values.ts";

export { FSError, error, toDisplay };

export const STD_PREFIX = "onshape/std/";
const ELEMENT_ID = /^[0-9a-f]{24}$/;
const BUILTIN_TYPES = new Set(["number", "string", "boolean", "array", "map", "function", "undefined", "box", "builtin"]);

// Control flow signals, returned by compiled statements
class Signal {
    constructor(public name: string) {}
}

export const BREAK = new Signal("break");
export const CONTINUE = new Signal("continue");
/** A predicate's statement was false. */
export const FALSE = new Signal("false");

export class ReturnSignal {
    constructor(public value: Value) {}
}

type Outcome = Signal | ReturnSignal | undefined;
export type ExpressionFn = (scope: Scope) => Value;
export type StatementFn = (scope: Scope) => Outcome;
export type CompiledFunction = (args: Value[], closureScope: Scope | undefined, callAt: At | undefined) => Value;

export const MISSING: unique symbol = Symbol("missing");
type Missing = typeof MISSING;

export class Scope {
    vars = new Map<string, Value>();
    consts: Set<string> | undefined;

    constructor(public parent?: Scope) {}

    lookup(name: string): Value | Missing {
        let scope: Scope | undefined = this;
        while (scope !== undefined) {
            const value = scope.vars.get(name);
            if (value !== undefined || scope.vars.has(name)) return value;
            scope = scope.parent;
        }
        return MISSING;
    }

    declare(name: string, value: Value, isConst: boolean): void {
        this.vars.set(name, value);
        if (isConst) {
            this.consts ??= new Set();
            this.consts.add(name);
        }
    }

    assign(name: string, value: Value, at: At | undefined): void {
        let scope: Scope | undefined = this;
        while (scope !== undefined) {
            if (scope.vars.has(name)) {
                if (scope.consts !== undefined && scope.consts.has(name)) {
                    throw error(`Can't assign to the constant ${name}`, at);
                }
                scope.vars.set(name, value);
                return;
            }
            scope = scope.parent;
        }
        throw error(`${name} isn't declared`, at);
    }
}

// Functions

/** A function value: something `call` can call. */
export abstract class FSFunction {
    abstract get name(): string;
}

/** A function, predicate, or operator declared at the top level of a module. */
export class DeclFunction extends FSFunction {
    private compiledFunction: CompiledFunction | undefined;

    constructor(
        public decl: ast.FunctionDecl,
        public module: Module
    ) {
        super();
    }

    get name(): string {
        return (this.decl.functionKind === "operator" ? "operator" : "") + this.decl.name;
    }

    get params(): ast.Param[] {
        return this.decl.params;
    }

    compiled(): CompiledFunction {
        if (this.compiledFunction === undefined) {
            const decl = this.decl;
            this.compiledFunction = new Compiler(this.module).function(
                decl.functionKind === "predicate",
                decl.params,
                decl.returns,
                decl.precondition,
                decl.body,
                false,
                this.name,
                decl.at
            );
        }
        return this.compiledFunction;
    }

    toString(): string {
        return `<${this.decl.functionKind} ${this.decl.name} (${this.decl.at[0]}:${this.decl.at[1]})>`;
    }
}

/** A name's functions (overloads), from wherever they're visible: calls pick one by their arguments' types. */
export class Overloads extends FSFunction {
    constructor(
        public overloadName: string,
        public functions: DeclFunction[]
    ) {
        super();
    }

    get name(): string {
        return this.overloadName;
    }

    toString(): string {
        return `<function ${this.overloadName}>`;
    }
}

export class Closure extends FSFunction {
    constructor(
        public node: ast.Lambda,
        public scope: Scope,
        public module: Module,
        public compiled: CompiledFunction
    ) {
        super();
    }

    get name(): string {
        return "function expression";
    }

    toString(): string {
        return `<function expression (${this.node.at[0]}:${this.node.at[1]})>`;
    }
}

/** A function written in TypeScript, as a value (like a test's helper). */
export class NativeFunction extends FSFunction {
    constructor(
        public functionName: string,
        public fn: (...args: Value[]) => Value
    ) {
        super();
    }

    get name(): string {
        return this.functionName;
    }
}

// Modules

/** A top-level constant, evaluated when it's first used. */
export class ConstSymbol {
    // 0: not evaluated, 1: evaluating, 2: evaluated
    state = 0;
    value: Value = undefined;

    constructor(
        public decl: ast.ConstDecl,
        public module: Module
    ) {}

    get(): Value {
        if (this.state === 2) return this.value;
        if (this.state === 1) throw error(`${this.decl.name} depends on itself`, this.decl.at);
        this.state = 1;
        let value: Value;
        try {
            const compiler = new Compiler(this.module);
            value = compiler.expression(this.decl.value)(new Scope());
            if (this.decl.type !== undefined) {
                value = compiler.checkType(value, this.decl.type, `the constant ${this.decl.name}`, this.decl.at);
            }
        } catch (caught) {
            this.state = 0;
            throw caught;
        }
        this.value = value;
        this.state = 2;
        return value;
    }
}

export type ModuleSymbol = DeclFunction | Overloads | ConstSymbol | FSType;

/** `Name::import(...)`: a module's exports, or an image's (its `BLOB_DATA`). */
export class Namespace {
    constructor(
        public module: Module | undefined,
        public path: string,
        /** The image's data, as Onshape gives it */
        private readonly blob: () => Value
    ) {}

    resolve(name: string, at: At): Value {
        if (this.module !== undefined) {
            const symbol = this.module.exportedSymbol(name);
            if (symbol === undefined) throw error(`${name} isn't exported by ${this.path}`, at);
            return symbolValue(symbol);
        }
        if (name === "BLOB_DATA") return this.blob();
        throw error(`${name} isn't defined by the image ${this.path}`, at);
    }
}

export function symbolValue(symbol: ModuleSymbol): Value {
    if (symbol instanceof ConstSymbol) return symbol.get();
    return symbol;
}

export class Module {
    /** Own declarations: name -> functions (overloads), or a symbol */
    functions = new Map<string, DeclFunction[]>();
    symbols = new Map<string, ModuleSymbol>();
    exported = new Set<string>();
    imports: [Module, boolean][] = [];
    namespaces = new Map<string, Namespace>();
    private visible = new Map<string, ModuleSymbol | Missing>();
    private exports = new Map<string, ModuleSymbol[]>();

    constructor(
        public interpreter: Interpreter,
        public path: string,
        public label: string,
        public program: ast.Program
    ) {}

    /** Declares the module's top-level names, and loads what it imports. */
    declare(): void {
        for (const decl of this.program.declarations) {
            if (decl.kind === "Import") {
                this.interpreter.loadImport(this, decl);
                continue;
            }
            if (decl.kind === "FunctionDecl") {
                const fn = new DeclFunction(decl, this);
                if (decl.functionKind === "operator") {
                    const key = operatorKey(decl.name, decl.params.length);
                    const list = this.interpreter.operators.get(key);
                    if (list) list.push(fn);
                    else this.interpreter.operators.set(key, [fn]);
                    this.interpreter.operatorChoices.clear();
                    continue;
                }
                const list = this.functions.get(decl.name);
                if (list) list.push(fn);
                else this.functions.set(decl.name, [fn]);
            } else if (decl.kind === "ConstDecl") {
                this.symbols.set(decl.name, new ConstSymbol(decl, this));
            } else if (decl.kind === "EnumDecl") {
                this.symbols.set(decl.name, new EnumType(decl.name, this, decl.members));
            } else {
                this.symbols.set(decl.name, new FSType(decl.name, this, decl.typecheck));
            }
            if (decl.exported) this.exported.add(decl.name);
        }
    }

    ownSymbols(name: string, exportedOnly: boolean): ModuleSymbol[] {
        if (exportedOnly && !this.exported.has(name)) return [];
        const functions = this.functions.get(name);
        if (functions !== undefined) return [...functions];
        const symbol = this.symbols.get(name);
        return symbol !== undefined ? [symbol] : [];
    }

    /** What this module exports by name: its own exported declarations, and what it re-exports. */
    exportedSymbols(name: string): ModuleSymbol[] {
        const cached = this.exports.get(name);
        if (cached !== undefined) return cached;
        this.exports.set(name, []); // Guards against import cycles
        const result = this.ownSymbols(name, true);
        for (const [module, exported] of this.imports) {
            if (exported) result.push(...module.exportedSymbols(name));
        }
        this.exports.set(name, result);
        return result;
    }

    exportedSymbol(name: string): ModuleSymbol | undefined {
        return combine(name, this.exportedSymbols(name));
    }

    /** What a name means in this module: its own declaration, or one it imports (or `MISSING`). */
    resolve(name: string): ModuleSymbol | Missing {
        const cached = this.visible.get(name);
        if (cached !== undefined) return cached;
        const symbols = this.ownSymbols(name, false);
        for (const [module] of this.imports) symbols.push(...module.exportedSymbols(name));
        const result = combine(name, symbols) ?? MISSING;
        this.visible.set(name, result);
        return result;
    }
}

function combine(name: string, symbols: ModuleSymbol[]): ModuleSymbol | undefined {
    if (!symbols.length) return undefined;
    const functions = symbols.filter((s): s is DeclFunction => s instanceof DeclFunction);
    if (functions.length) return new Overloads(name, [...new Set(functions)]);
    return symbols[0];
}

function operatorKey(op: string, count: number): string {
    return `${op}/${count}`;
}

/** Parsed programs, by label: a file is parsed again only when its source changes. */
const programCache = new Map<string, { source: string; program: ast.Program }>();

export class Interpreter {
    studios: Record<string, string> = {};
    modules = new Map<string, Module>();
    operators = new Map<string, DeclFunction[]>();
    /** The overload `operator` chose, by the operator and its arguments' types (see `operatorChoice`) */
    operatorChoices = new Map<string, DeclFunction | undefined>();
    builtins: ReadonlyMap<string, BuiltinFunction> = BUILTINS;
    output: string[] = [];
    trace: string[] = [];
    /** The error caught last by a `catch` */
    caught: FSError | undefined;
    private typeCache = new WeakMap<ast.TypeRef, string | FSType>();

    constructor(
        public files: Files,
        public stdDir: string,
        public codeDir?: string,
        studiosPath?: string
    ) {
        if (studiosPath !== undefined && this.files.stat(studiosPath) !== null) {
            const data = JSON.parse(this.files.readText(studiosPath)) as { studios?: Record<string, string> };
            this.studios = data.studios ?? {};
        }
    }

    // Loading

    load(path: string): Module {
        path = this.files.resolve(path);
        const existing = this.modules.get(path);
        if (existing !== undefined) return existing;
        const label = this.label(path);
        const program = this.parse(path, label);
        const module = new Module(this, path, label, program);
        this.modules.set(path, module);
        module.declare();
        return module;
    }

    /** Loads a module from source (not cached), as if it were at `path` (which its imports are relative to). */
    loadSource(source: string, label: string, path: string): Module {
        const module = new Module(this, path, label, parse(source, label));
        module.declare();
        return module;
    }

    private label(path: string): string {
        for (const base of [this.stdDir, this.codeDir]) {
            if (base === undefined) continue;
            try {
                return relativeTo(path, this.files.resolve(base));
            } catch {
                // Not in it
            }
        }
        return basename(path);
    }

    private parse(path: string, label: string): ast.Program {
        // As Python's read_text reads it, with universal newlines
        const source = this.files.readText(path).replace(/\r\n?/g, "\n");
        const cached = programCache.get(label);
        if (cached !== undefined && cached.source === source) return cached.program;
        const program = parse(source, label);
        programCache.set(label, { source, program });
        return program;
    }

    private exists(path: string): boolean {
        return this.files.stat(path) !== null;
    }

    resolveImport(path: string): string | undefined {
        if (path.startsWith(STD_PREFIX)) return join(this.stdDir, path.slice(STD_PREFIX.length));
        if (ELEMENT_ID.test(path)) {
            const file = Object.hasOwn(this.studios, path) ? this.studios[path] : undefined;
            return file && this.codeDir !== undefined ? join(this.codeDir, file) : undefined;
        }
        if (this.codeDir !== undefined) return join(this.codeDir, path);
        return undefined;
    }

    loadImport(module: Module, decl: ast.Import): void {
        let resolved = this.resolveImport(decl.path);
        if (resolved !== undefined && !this.exists(resolved) && !decl.path.startsWith(STD_PREFIX)) {
            // A file outside the code folder (like a test) can import files beside it
            const beside = join(dirname(module.path), decl.path);
            if (this.exists(beside)) resolved = beside;
        }
        if (decl.namespace !== undefined) {
            const imported =
                resolved !== undefined && extname(resolved) === ".fs" && this.exists(resolved)
                    ? this.load(resolved)
                    : undefined;
            module.namespaces.set(decl.namespace, new Namespace(imported, decl.path, () => this.imageData(decl.path, resolved)));
            return;
        }
        if (resolved === undefined || !this.exists(resolved)) throw error(`Can't find the import ${decl.path}`, decl.at);
        module.imports.push([this.load(resolved), decl.exported]);
    }

    /** An image's `ImageData`, with a PNG's bytes, which the renderer draws as a decal. */
    private imageData(path: string, file: string | undefined): Value {
        const data: [string, Value][] = [["blob", path]];
        if (file !== undefined && extname(file) === ".png" && this.exists(file)) {
            const png = this.files.readPng(file);
            const [width, height] = pngSize(png);
            data.push(["blobType", "IMAGE"], ["dataId", path], ["mediaType", "image/png"], ["imageWidth", width], ["imageHeight", height], ["dataUrl", pngUrl(png)]);
        }
        return FSMap.of(data);
    }

    // Running

    /** Calls a function value with `args` (FeatureScript values). */
    call(fn: Value, args: Value[], at?: At): Value {
        if (fn instanceof Overloads) {
            const chosen = this.chooseOverload(fn, args, at);
            return this.invoke(chosen.compiled(), args, chosen.name, at);
        }
        if (fn instanceof Closure) return this.invoke(fn.compiled, args, "function expression", at, fn.scope);
        if (fn instanceof DeclFunction) return this.invoke(fn.compiled(), args, fn.name, at);
        if (fn instanceof NativeFunction) return fn.fn(...args);
        if (fn instanceof Tagged) return this.call(fn.value, args, at);
        throw error(`${toDisplay(fn)} isn't a function`, at);
    }

    private invoke(compiled: CompiledFunction, args: Value[], name: string, at: At | undefined, scope?: Scope): Value {
        this.trace.push(at ? `${name} (${at[0]}:${at[1]})` : name);
        try {
            return compiled(args, scope, at);
        } catch (caught) {
            if (caught instanceof FSError) caught.calls.push(this.trace.at(-1)!);
            throw caught;
        } finally {
            this.trace.pop();
        }
    }

    chooseOverload(overloads: Overloads, args: Value[], at: At | undefined): DeclFunction {
        let best: DeclFunction | undefined;
        let bestScore = -1;
        const count = args.length;
        for (const fn of overloads.functions) {
            const params = fn.decl.params;
            if (params.length !== count) continue;
            let score = 0;
            for (let i = 0; i < count; i++) {
                const param = params[i]!;
                if (param.type === undefined) continue;
                const match = this.typeMatches(args[i], param.type, fn.module);
                if (match === 0) {
                    score = -1;
                    break;
                }
                score += match;
            }
            if (score > bestScore) {
                best = fn;
                bestScore = score;
            }
        }
        if (best === undefined) {
            const described = args.map(describe).join(", ");
            throw error(`No overload of ${overloads.name} takes (${described})`, at);
        }
        return best;
    }

    /** A builtin type's name, or an `FSType`. */
    resolveType(typeRef: ast.TypeRef, module: Module): string | FSType {
        if (typeRef.namespace === undefined && BUILTIN_TYPES.has(typeRef.name)) return typeRef.name;
        let resolved: Value | ModuleSymbol | Missing;
        if (typeRef.namespace !== undefined) {
            const namespace = module.namespaces.get(typeRef.namespace);
            if (namespace === undefined) throw error(`${typeRef.namespace} isn't a namespace`, typeRef.at);
            resolved = namespace.resolve(typeRef.name, typeRef.at);
        } else {
            resolved = module.resolve(typeRef.name);
        }
        if (!(resolved instanceof FSType)) throw error(`${typeRef.name} isn't a type`, typeRef.at);
        return resolved;
    }

    private resolvedType(typeRef: ast.TypeRef, module: Module): string | FSType {
        let resolved = this.typeCache.get(typeRef);
        if (resolved === undefined) {
            resolved = this.resolveType(typeRef, module);
            this.typeCache.set(typeRef, resolved);
        }
        return resolved;
    }

    /**
     * 0 if `value` isn't of the type; otherwise how specific a match it is (1 for a builtin type, 2 for a declared
     * one), to choose between overloads.
     */
    typeMatches(value: Value, typeRef: ast.TypeRef, module: Module): number {
        return this.isType(value, this.resolvedType(typeRef, module));
    }

    isType(value: Value, resolved: string | FSType): number {
        if (typeof resolved === "string") {
            if (resolved === "undefined") return value === undefined ? 1 : 0;
            if (resolved === "function") return untag(value) instanceof FSFunction ? 1 : 0;
            if (resolved === "builtin") return untag(value) instanceof Builtin ? 1 : 0;
            return typeName(value) === resolved ? 1 : 0;
        }
        return tagOf(value) === resolved ? 2 : 0;
    }

    /** `value as Type`. */
    cast(value: Value, typeRef: ast.TypeRef, module: Module, at: At): Value {
        const resolved = this.resolvedType(typeRef, module);
        if (typeof resolved === "string") {
            let plain = untag(value);
            if (plain instanceof FSMap) plain = new FSMap(plain.entries, undefined);
            else if (plain instanceof FSArray) plain = new FSArray(plain.items, undefined);
            if (this.isType(plain, resolved) === 0 && typeName(plain) !== resolved) {
                throw error(`${describe(value)} can't be cast to ${resolved}`, at);
            }
            return plain;
        }
        if (resolved instanceof EnumType) {
            if (value instanceof EnumValue && value.enumType === resolved) return value;
            // Enum values are strings tagged with their enum, so one casts to another enum with a member of its name
            if (value instanceof EnumValue && resolved.members.has(value.name)) return resolved.members.get(value.name);
            const plain = untag(value);
            if (typeof plain === "string" && resolved.members.has(plain)) return resolved.members.get(plain);
            throw error(`${describe(value)} isn't a ${resolved.name}`, at);
        }
        let typecheck = resolved.typecheck;
        if (!(typecheck instanceof FSFunction)) {
            typecheck = new Compiler(resolved.module as Module).expression(typecheck as ast.Expression)(new Scope());
            resolved.typecheck = typecheck;
        }
        const plain = untag(value);
        if (this.call(typecheck as Value, [plain], at) !== true) {
            throw error(`${describe(value)} fails ${resolved.name}'s typecheck`, at);
        }
        if (plain instanceof FSMap) return new FSMap(plain.entries, resolved);
        if (plain instanceof FSArray) return new FSArray(plain.items, resolved);
        if (plain instanceof Builtin) {
            plain.tag = resolved;
            return plain;
        }
        return new Tagged(plain, resolved);
    }

    // Operators

    /** Calls an overloaded operator (like std's `+` for `ValueWithUnits`). */
    operator(op: string, args: Value[], at: At | undefined): Value {
        const overloads = this.operators.get(operatorKey(op, args.length));
        if (overloads !== undefined && overloads.length) {
            // Which overload matches depends only on each argument's kind and type tag (see `isType`)
            const key = op + args.map(choiceKey).join("");
            let best: DeclFunction | undefined;
            if (this.operatorChoices.has(key)) best = this.operatorChoices.get(key);
            else {
                best = this.operatorChoice(overloads, args);
                this.operatorChoices.set(key, best);
            }
            if (best !== undefined) return this.invoke(best.compiled(), args, `operator${op}`, at);
        }
        const described = args.length === 2 ? args.map(describe).join(` ${op} `) : op + describe(args[0]);
        throw error(`Can't evaluate ${described}`, at);
    }

    /** The overload whose parameters' types match the arguments most specifically, or undefined if none match. */
    operatorChoice(overloads: DeclFunction[], args: Value[]): DeclFunction | undefined {
        let best: DeclFunction | undefined;
        let bestScore = -1;
        for (const fn of overloads) {
            let score = 0;
            const params = fn.decl.params;
            for (let i = 0; i < Math.min(params.length, args.length); i++) {
                const param = params[i]!;
                if (param.type === undefined) continue;
                const match = this.typeMatches(args[i], param.type, fn.module);
                if (match === 0) {
                    score = -1;
                    break;
                }
                score += match;
            }
            if (score > bestScore) {
                best = fn;
                bestScore = score;
            }
        }
        return best;
    }

    binary(op: string, a: Value, b: Value, at: At | undefined): Value {
        if (typeof a === "number" && typeof b === "number") {
            switch (op) {
                case "+":
                    return a + b;
                case "-":
                    return a - b;
                case "*":
                    return a * b;
                case "/":
                    if (b === 0) throw error("Division by zero", at);
                    return a / b;
                case "<":
                    return a < b;
                case ">":
                    return a > b;
                case "<=":
                    return a <= b;
                case ">=":
                    return a >= b;
                case "%":
                    if (b === 0) throw error("Division by zero", at);
                    return a % b;
                case "^":
                    return power(a, b, at);
                case "~":
                    return formatNumber(a) + formatNumber(b);
            }
        }
        if (op === "==") return equal(a, b);
        if (op === "!=") return !equal(a, b);
        if (op === "~") return toDisplay(a) + toDisplay(b);
        if (typeof a === "string" && typeof b === "string" && (op === "<" || op === ">" || op === "<=" || op === ">=")) {
            if (op === "<") return a < b;
            if (op === ">") return a > b;
            if (op === "<=") return a <= b;
            return a >= b;
        }
        // Overloads: `>`, `<=`, and `>=` are in terms of `<`
        if (op === ">") return this.less(b, a, at);
        if (op === "<=") return !this.less(b, a, at);
        if (op === ">=") return !this.less(a, b, at);
        if (op === "<") return this.less(a, b, at);
        if (a instanceof Tagged || b instanceof Tagged) {
            const ua = untag(a);
            const ub = untag(b);
            if (typeof ua === "number" && typeof ub === "number" && !this.operators.has(operatorKey(op, 2))) {
                return this.binary(op, ua, ub, at);
            }
        }
        return this.operator(op, [a, b], at);
    }

    private less(a: Value, b: Value, at: At | undefined): boolean {
        if (typeof a === "number" && typeof b === "number") return a < b;
        if (typeof a === "string" && typeof b === "string") return a < b;
        const result = this.operator("<", [a, b], at);
        if (typeof result !== "boolean") throw error("< must return a boolean", at);
        return result;
    }

    unary(op: string, value: Value, at: At | undefined): Value {
        if (op === "-") {
            if (typeof value === "number") return -value;
            return this.operator("-", [value], at);
        }
        if (op === "!") {
            if (typeof value !== "boolean") throw error(`! of ${describe(value)}, not a boolean`, at);
            return !value;
        }
        throw error(`Unknown operator ${op}`, at);
    }

    // Entry points

    /** Evaluates an expression in a module's scope. */
    evaluate(source: string, module: Module): Value {
        const node = parseExpression(source);
        return new Compiler(module).expression(node)(new Scope());
    }
}

/** `a ^ b`, failing where Python's float `**` raises (or gives a complex number) rather than giving NaN or inf. */
function power(a: number, b: number, at: At | undefined): number {
    const fail = (): FSError => error(`Can't evaluate ${formatNumber(a)} ^ ${formatNumber(b)}`, at);
    if (b === 0 || a === 1) return 1;
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    if (!Number.isFinite(b)) {
        if (Math.abs(a) === 1) return 1;
        return a ** b;
    }
    if (!Number.isFinite(a)) return a ** b;
    if (a === 0 && b < 0) throw fail();
    if (a < 0 && !Number.isInteger(b)) throw fail();
    const result = a ** b;
    if (!Number.isFinite(result)) throw fail();
    return result;
}

/** What chooses an operator's overload for an argument: its builtin type, and its type tag. */
function choiceKey(arg: Value): string {
    const plain = untag(arg);
    const kind = typeName(plain) + (plain instanceof FSFunction ? "F" : "");
    const tag = tagOf(arg);
    return `|${kind}:${tag !== undefined ? identity(tag) : ""}`;
}

export function describe(value: Value): string {
    const tag = tagOf(value);
    if (tag !== undefined && !(tag instanceof EnumType)) return tag.name;
    if (value instanceof EnumValue) return value.enumType.name;
    return typeName(value);
}

function isStackOverflow(caught: unknown): boolean {
    return caught instanceof RangeError && /call stack/i.test(caught.message);
}

// Compiling

/**
 * Compiles a module's syntax trees into closures: an expression's takes a `Scope` and returns its value, and a
 * statement's takes one and returns undefined, or a signal (`ReturnSignal`, `BREAK`, `CONTINUE`, `FALSE`).
 */
export class Compiler {
    interpreter: Interpreter;

    constructor(public module: Module) {
        this.interpreter = module.interpreter;
    }

    checkType(value: Value, typeRef: ast.TypeRef, what: string, at: At): Value {
        if (this.interpreter.typeMatches(value, typeRef, this.module) === 0) {
            throw error(`${what} should be ${typeRef.name}, but is ${describe(value)}`, at);
        }
        return value;
    }

    // Functions

    /** Compiles a function's body: returns `compiled(args, closureScope, callAt)`. */
    function(
        predicate: boolean,
        params: ast.Param[],
        returns: ast.TypeRef | undefined,
        precondition: ast.Statement | undefined,
        body: ast.Statement | ast.Expression,
        expression: boolean,
        name: string,
        _at: At
    ): CompiledFunction {
        const interpreter = this.interpreter;
        const module = this.module;
        const names = params.map((param) => param.name);
        const types = params.map((param) => param.type);
        const anyTypes = types.some((t) => t !== undefined);
        const checkPrecondition = precondition !== undefined ? this.block(precondition, true) : undefined;
        const bodyExpression = expression ? this.expression(body as ast.Expression) : undefined;
        const runBody = expression ? undefined : this.block(body as ast.Statement, predicate);
        const count = params.length;

        return (args, closureScope, callAt) => {
            if (args.length !== count) throw error(`${name} takes ${count} arguments, not ${args.length}`, callAt);
            const scope = new Scope(closureScope);
            const variables = scope.vars;
            for (let i = 0; i < count; i++) variables.set(names[i]!, args[i]);
            if (anyTypes && closureScope !== undefined) {
                // A declared function's types were checked choosing its overload
                for (let i = 0; i < count; i++) {
                    const type = types[i];
                    if (type !== undefined && interpreter.typeMatches(args[i], type, module) === 0) {
                        throw error(`${name}'s ${names[i]} should be ${type.name}, but is ${describe(args[i])}`, callAt);
                    }
                }
            }
            if (checkPrecondition !== undefined) {
                const signal = checkPrecondition(scope);
                if (signal === FALSE) throw error(`The precondition of ${name} failed`, callAt);
            }
            let result: Value;
            if (bodyExpression !== undefined) {
                result = bodyExpression(scope);
            } else {
                const signal = runBody!(scope);
                if (predicate) {
                    if (signal === FALSE) return false;
                    if (signal instanceof ReturnSignal) return signal.value;
                    return true;
                }
                result = signal instanceof ReturnSignal ? signal.value : undefined;
            }
            if (returns !== undefined && interpreter.typeMatches(result, returns, module) === 0) {
                throw error(`${name} should return ${returns.name}, but returned ${describe(result)}`, callAt);
            }
            return result;
        };
    }

    // Statements

    block(node: ast.Statement, predicate: boolean): StatementFn {
        if (node.kind !== "Block") return this.statement(node, predicate);
        const statements = node.statements.map((s) => this.statement(s, predicate));
        return (scope) => {
            const inner = new Scope(scope);
            for (const statement of statements) {
                const signal = statement(inner);
                if (signal !== undefined) return signal;
            }
            return undefined;
        };
    }

    statement(node: ast.Statement, predicate: boolean): StatementFn {
        switch (node.kind) {
            case "Block":
                return this.block(node, predicate);
            case "ExpressionStatement":
                return this.sExpressionStatement(node, predicate);
            case "VarDecl":
                return this.sVarDecl(node);
            case "Assign":
                return this.sAssign(node);
            case "If":
                return this.sIf(node, predicate);
            case "For":
                return this.sFor(node, predicate);
            case "ForIn":
                return this.sForIn(node, predicate);
            case "While":
                return this.sWhile(node, predicate);
            case "Return":
                return this.sReturn(node);
            case "Break":
                return () => BREAK;
            case "Continue":
                return () => CONTINUE;
            case "Throw":
                return this.sThrow(node);
            case "Try":
                return this.sTry(node, predicate);
        }
    }

    private sExpressionStatement(node: ast.ExpressionStatement, predicate: boolean): StatementFn {
        const value = this.expression(node.value);
        if (!predicate) {
            return (scope) => {
                value(scope);
                return undefined;
            };
        }
        return (scope) => (value(scope) !== true ? FALSE : undefined);
    }

    private sVarDecl(node: ast.VarDecl): StatementFn {
        const name = node.name;
        const isConst = node.isConst;
        const value = node.value !== undefined ? this.expression(node.value) : undefined;
        const typeRef = node.type;
        const at = node.at;
        return (scope) => {
            const result = value !== undefined ? value(scope) : undefined;
            if (typeRef !== undefined && value !== undefined) this.checkType(result, typeRef, name, at);
            scope.declare(name, result, isConst);
            return undefined;
        };
    }

    private sAssign(node: ast.Assign): StatementFn {
        const op = node.op;
        const value = this.expression(node.value);
        const at = node.at;
        const interpreter = this.interpreter;
        let compute: ExpressionFn;
        if (op === "=") {
            compute = value;
        } else if (op === "||=" || op === "&&=" || op === "??=") {
            const logical = new ast.Logical(op.slice(0, -1), node.target, node.value);
            logical.at = at;
            compute = this.eLogical(logical);
        } else {
            const current = this.expression(node.target);
            const binaryOp = op.slice(0, -1);
            compute = (scope) => interpreter.binary(binaryOp, current(scope), value(scope), at);
        }
        const store = this.assigner(node.target);
        return (scope) => {
            store(scope, compute(scope));
            return undefined;
        };
    }

    /**
     * Returns `store(scope, value)`, which sets `target` (a name, field, index, or box) to `value`: an array's or
     * map's is set by setting the whole array or map, changed (they're values).
     */
    assigner(target: ast.Expression): (scope: Scope, value: Value) => void {
        const at = target.at;
        switch (target.kind) {
            case "Name": {
                const name = target.name;
                return (scope, value) => scope.assign(name, value, at);
            }
            case "BoxGet": {
                const getBox = this.expression(target.target);
                return (scope, value) => {
                    const box = getBox(scope);
                    if (!(box instanceof Box)) throw error(`[] of ${describe(box)}, not a box`, at);
                    box.value = value;
                };
            }
            case "Member": {
                const getContainer = this.expression(target.target);
                const storeContainer = this.assigner(target.target);
                const name = target.name;
                return (scope, value) => {
                    const container = getContainer(scope);
                    if (container instanceof FSMap) storeContainer(scope, container.withEntry(name, value));
                    else if (container === undefined) throw error(`Can't set ${name} of undefined`, at);
                    else throw error(`Can't set the field ${name} of ${describe(container)}`, at);
                };
            }
            case "Index": {
                const getContainer = this.expression(target.target);
                const storeContainer = this.assigner(target.target);
                const getIndex = this.expression(target.index);
                return (scope, value) => {
                    const container = getContainer(scope);
                    const index = getIndex(scope);
                    if (container instanceof FSMap) storeContainer(scope, container.withEntry(index, value));
                    else if (container instanceof FSArray) {
                        storeContainer(scope, container.withItem(arrayIndex(container, index, at), value));
                    } else throw error(`Can't index ${describe(container)}`, at);
                };
            }
        }
        throw error("Can't assign to this", at);
    }

    private sIf(node: ast.If, predicate: boolean): StatementFn {
        const condition = this.expression(node.condition);
        const then = this.block(node.then, predicate);
        const otherwise = node.otherwise !== undefined ? this.block(node.otherwise, predicate) : undefined;
        const at = node.at;
        return (scope) => {
            const test = condition(scope);
            if (test === true) return then(scope);
            if (test !== false) throw error(`if needs a boolean, not ${describe(test)}`, at);
            if (otherwise !== undefined) return otherwise(scope);
            return undefined;
        };
    }

    private sFor(node: ast.For, predicate: boolean): StatementFn {
        const init = node.init !== undefined ? this.statement(node.init, predicate) : undefined;
        const condition = node.condition !== undefined ? this.expression(node.condition) : undefined;
        const update = node.update !== undefined ? this.statement(node.update, false) : undefined;
        const body = this.block(node.body, predicate);
        const at = node.at;
        return (scope) => {
            const loop = new Scope(scope);
            if (init !== undefined) init(loop);
            for (;;) {
                if (condition !== undefined) {
                    const test = condition(loop);
                    if (test === false) break;
                    if (test !== true) throw error(`for needs a boolean condition, not ${describe(test)}`, at);
                }
                const signal = body(loop);
                if (signal !== undefined) {
                    if (signal === BREAK) break;
                    if (signal !== CONTINUE) return signal;
                }
                if (update !== undefined) update(loop);
            }
            return undefined;
        };
    }

    private sForIn(node: ast.ForIn, predicate: boolean): StatementFn {
        const iterable = this.expression(node.iterable);
        const body = this.block(node.body, predicate);
        const keyName = node.key;
        const valueName = node.value;
        const declared = node.declared;
        const at = node.at;
        return (scope) => {
            const container = untag(iterable(scope));
            let pairs: [Value, Value][];
            if (container instanceof FSArray) {
                pairs = container.items.map((item, i) => [i, item]);
            } else if (container instanceof FSMap) {
                if (keyName === undefined) {
                    pairs = container.sortedItems().map(([k, v]) => [
                        undefined,
                        FSMap.of([
                            ["key", k],
                            ["value", v]
                        ])
                    ]);
                } else {
                    pairs = container.sortedItems();
                }
            } else {
                throw error(`Can't iterate over ${describe(container)}`, at);
            }
            for (const [key, value] of pairs) {
                const loop = new Scope(scope);
                if (declared) {
                    loop.vars.set(valueName, value);
                    if (keyName !== undefined) loop.vars.set(keyName, key);
                } else {
                    scope.assign(valueName, value, at);
                    if (keyName !== undefined) scope.assign(keyName, key, at);
                }
                const signal = body(loop);
                if (signal !== undefined) {
                    if (signal === BREAK) break;
                    if (signal !== CONTINUE) return signal;
                }
            }
            return undefined;
        };
    }

    private sWhile(node: ast.While, predicate: boolean): StatementFn {
        const condition = this.expression(node.condition);
        const body = this.block(node.body, predicate);
        const isDo = node.isDo;
        const at = node.at;
        return (scope) => {
            let first = isDo;
            for (;;) {
                if (!first) {
                    const test = condition(scope);
                    if (test === false) break;
                    if (test !== true) throw error(`while needs a boolean, not ${describe(test)}`, at);
                }
                first = false;
                const signal = body(scope);
                if (signal !== undefined) {
                    if (signal === BREAK) break;
                    if (signal !== CONTINUE) return signal;
                }
            }
            return undefined;
        };
    }

    private sReturn(node: ast.Return): StatementFn {
        const value = node.value !== undefined ? this.expression(node.value) : undefined;
        return (scope) => new ReturnSignal(value !== undefined ? value(scope) : undefined);
    }

    private sThrow(node: ast.Throw): StatementFn {
        const value = this.expression(node.value);
        const interpreter = this.interpreter;
        const at = node.at;
        return (scope) => {
            throw new FSError(value(scope), [...interpreter.trace, `${at[0]}:${at[1]}`]);
        };
    }

    private sTry(node: ast.Try, predicate: boolean): StatementFn {
        const body = this.block(node.body, predicate);
        const catchBody = node.catchBody !== undefined ? this.block(node.catchBody, predicate) : undefined;
        const catchName = node.catchName;
        const interpreter = this.interpreter;
        return (scope) => {
            const depth = interpreter.trace.length;
            try {
                return body(scope);
            } catch (caught) {
                interpreter.trace.length = depth;
                if (!(caught instanceof FSError)) throw caught;
                if (catchBody === undefined) return undefined;
                interpreter.caught = caught;
                const inner = new Scope(scope);
                if (catchName !== undefined) inner.vars.set(catchName, caught.value);
                return catchBody(inner);
            }
        };
    }

    // Expressions

    expression(node: ast.Expression): ExpressionFn {
        switch (node.kind) {
            case "Literal": {
                const value = node.value;
                return () => value;
            }
            case "Name":
                return this.eName(node);
            case "NamespaceName":
                return this.eNamespaceName(node);
            case "Member":
                return this.eMember(node);
            case "Index":
                return this.eIndex(node);
            case "BoxGet":
                return this.eBoxGet(node);
            case "Call":
                return this.eCall(node);
            case "BuiltinCall":
                return this.eBuiltinCall(node);
            case "Unary":
                return this.eUnary(node);
            case "Binary": {
                const left = this.expression(node.left);
                const right = this.expression(node.right);
                const op = node.op;
                const interpreter = this.interpreter;
                const at = node.at;
                return (scope) => interpreter.binary(op, left(scope), right(scope), at);
            }
            case "Logical":
                return this.eLogical(node);
            case "Ternary":
                return this.eTernary(node);
            case "Is": {
                const value = this.expression(node.value);
                const typeRef = node.type;
                const interpreter = this.interpreter;
                const module = this.module;
                return (scope) => interpreter.typeMatches(value(scope), typeRef, module) !== 0;
            }
            case "As": {
                const value = this.expression(node.value);
                const typeRef = node.type;
                const interpreter = this.interpreter;
                const module = this.module;
                const at = node.at;
                return (scope) => interpreter.cast(value(scope), typeRef, module, at);
            }
            case "MapLiteral":
                return this.eMapLiteral(node);
            case "ArrayLiteral": {
                const items = node.items.map((item) => this.expression(item));
                return (scope) => new FSArray(items.map((item) => item(scope)));
            }
            case "Lambda": {
                const compiled = this.function(
                    false,
                    node.params,
                    node.returns,
                    node.precondition,
                    node.body,
                    node.expression,
                    "function expression",
                    node.at
                );
                const module = this.module;
                return (scope) => new Closure(node, scope, module, compiled);
            }
            case "NewBox": {
                const value = this.expression(node.value);
                return (scope) => new Box(value(scope));
            }
            case "Switch":
                return this.eSwitch(node);
            case "TryExpression":
                return this.eTryExpression(node);
        }
    }

    private eName(node: ast.Name): ExpressionFn {
        const name = node.name;
        const module = this.module;
        const at = node.at;
        return (scope) => {
            const value = scope.lookup(name);
            if (value !== MISSING) return value;
            const symbol = module.resolve(name);
            if (symbol === MISSING) throw error(`${name} isn't defined`, at);
            if (symbol instanceof ConstSymbol) return symbol.get();
            if (symbol instanceof EnumType) return symbol.asMap();
            return symbol;
        };
    }

    private eNamespaceName(node: ast.NamespaceName): ExpressionFn {
        const module = this.module;
        const namespaceName = node.namespace;
        const name = node.name;
        const at = node.at;
        return () => {
            const namespace = module.namespaces.get(namespaceName);
            if (namespace === undefined) throw error(`${namespaceName} isn't a namespace`, at);
            const symbol = namespace.resolve(name, at);
            if (symbol instanceof EnumType) return symbol.asMap();
            return symbol;
        };
    }

    private eMember(node: ast.Member): ExpressionFn {
        const target = this.expression(node.target);
        const name = node.name;
        const key = keyOf(name);
        const safe = node.safe;
        const at = node.at;
        return (scope) => {
            const container = target(scope);
            if (container instanceof FSMap) return container.entries.get(key)?.[1];
            if (container === undefined) {
                if (safe) return undefined;
                throw error(`Can't get ${name} of undefined`, at);
            }
            if (container instanceof EnumType) {
                const member = container.members.get(name);
                if (member === undefined) throw error(`${name} isn't a member of ${container.name}`, at);
                return member;
            }
            if (container instanceof Tagged) {
                const inner = container.value;
                if (inner instanceof FSMap) return inner.getStr(name);
            }
            throw error(`Can't get the field ${name} of ${describe(container)}`, at);
        };
    }

    private eIndex(node: ast.Index): ExpressionFn {
        const target = this.expression(node.target);
        const index = this.expression(node.index);
        const safe = node.safe;
        const at = node.at;
        return (scope) => {
            const container = untag(target(scope));
            const key = index(scope);
            if (container instanceof FSArray) return container.items[arrayIndex(container, key, at)];
            if (container instanceof FSMap) return container.get(key);
            if (container === undefined && safe) return undefined;
            throw error(`Can't index ${describe(container)}`, at);
        };
    }

    private eBoxGet(node: ast.BoxGet): ExpressionFn {
        const target = this.expression(node.target);
        const safe = node.safe;
        const at = node.at;
        return (scope) => {
            const box = target(scope);
            if (box instanceof Box) return box.value;
            if (box === undefined && safe) return undefined;
            throw error(`[] of ${describe(box)}, not a box`, at);
        };
    }

    private eCall(node: ast.Call): ExpressionFn {
        const fn = this.expression(node.func);
        const args = node.args.map((arg) => this.expression(arg));
        const interpreter = this.interpreter;
        const at = node.at;
        return (scope) =>
            interpreter.call(
                fn(scope),
                args.map((arg) => arg(scope)),
                at
            );
    }

    private eBuiltinCall(node: ast.BuiltinCall): ExpressionFn {
        const builtin = this.interpreter.builtins.get(node.name);
        const args = node.args.map((arg) => this.expression(arg));
        const interpreter = this.interpreter;
        const name = node.name;
        const at = node.at;
        return (scope) => {
            if (builtin === undefined) throw error(`@${name} isn't available in the evaluator`, at);
            const values = args.map((arg) => arg(scope));
            try {
                return builtin(interpreter, values, at);
            } catch (caught) {
                if (caught instanceof FSError) throw caught;
                // What Python's built-ins failed with as TypeError, ValueError, IndexError, and the like
                if (
                    caught instanceof TypeError ||
                    caught instanceof SyntaxError ||
                    (caught instanceof RangeError && !isStackOverflow(caught))
                ) {
                    throw error(`@${name} failed: ${caught.message}`, at);
                }
                throw caught;
            }
        };
    }

    private eUnary(node: ast.Unary): ExpressionFn {
        const operand = this.expression(node.operand);
        const op = node.op;
        const interpreter = this.interpreter;
        const at = node.at;
        if (op === "-") {
            return (scope) => {
                const value = operand(scope);
                if (typeof value === "number") return -value;
                return interpreter.unary("-", value, at);
            };
        }
        return (scope) => interpreter.unary(op, operand(scope), at);
    }

    private eLogical(node: ast.Logical): ExpressionFn {
        const left = this.expression(node.left);
        const right = this.expression(node.right);
        const op = node.op;
        const at = node.at;
        if (op === "??") {
            return (scope) => {
                const value = left(scope);
                return value === undefined ? right(scope) : value;
            };
        }
        const check = (value: Value): boolean => {
            if (typeof value !== "boolean") throw error(`${op} needs booleans, not ${describe(value)}`, at);
            return value;
        };
        if (op === "&&") return (scope) => check(left(scope)) && check(right(scope));
        return (scope) => check(left(scope)) || check(right(scope));
    }

    private eTernary(node: ast.Ternary): ExpressionFn {
        const condition = this.expression(node.condition);
        const then = this.expression(node.then);
        const otherwise = this.expression(node.otherwise);
        const at = node.at;
        return (scope) => {
            const test = condition(scope);
            if (test === true) return then(scope);
            if (test === false) return otherwise(scope);
            throw error(`? needs a boolean, not ${describe(test)}`, at);
        };
    }

    private eMapLiteral(node: ast.MapLiteral): ExpressionFn {
        const entries = node.entries.map(([k, v]) => {
            const constantKey = k.kind === "Literal" ? keyOf(k.value) : undefined;
            return [this.expression(k), this.expression(v), constantKey] as const;
        });
        return (scope) => {
            const result: Entries = new Map();
            for (const [key, value, constantKey] of entries) {
                const k = key(scope);
                const v = value(scope);
                // Maps don't hold undefined
                if (v !== undefined) result.set(constantKey ?? keyOf(k), [k, v]);
            }
            return new FSMap(result);
        };
    }

    private eSwitch(node: ast.Switch): ExpressionFn {
        const subject = this.expression(node.subject);
        const entries = node.entries.map(([k, v]) => [this.expression(k), this.expression(v)] as const);
        return (scope) => {
            const value = subject(scope);
            for (const [key, result] of entries) {
                if (equal(key(scope), value)) return result(scope);
            }
            return undefined;
        };
    }

    private eTryExpression(node: ast.TryExpression): ExpressionFn {
        const value = this.expression(node.value);
        const interpreter = this.interpreter;
        return (scope) => {
            const depth = interpreter.trace.length;
            try {
                return value(scope);
            } catch (caught) {
                interpreter.trace.length = depth;
                if (caught instanceof FSError) return undefined;
                throw caught;
            }
        };
    }
}

function arrayIndex(array: FSArray, index: Value, at: At): number {
    if (typeof index !== "number" || !Number.isInteger(index)) {
        throw error(`An array index must be a whole number, not ${toDisplay(index)}`, at);
    }
    const i = index === 0 ? 0 : index;
    if (i < 0 || i >= array.items.length) {
        throw error(`Index ${i} is out of range for an array of ${array.items.length}`, at);
    }
    return i;
}
