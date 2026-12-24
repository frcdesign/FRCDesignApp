/**
 * Renders a feature's dialog the way Onshape shows it, approximately, from its precondition.
 *
 * The precondition is evaluated rather than run: parameters take their defaults (or values given with `fs ui --set`),
 * predicates are inlined, and `if`s are decided from the parameters' values, the same way Onshape decides which
 * parameters to show. Editing logic doesn't run, so values it would set aren't shown (but for "Set By" parameters,
 * see set-by.ts).
 *
 * Everything here runs in Node, a Worker, and the browser: files are read through `Files`, and the static assets are
 * embedded (assets.ts). Screenshots, which need Chromium, are in ui-node.ts.
 */

import type { Project } from "../lsp/project.ts";
import { scan, type Token } from "../lsp/scanner.ts";
import type { Files } from "../util/files.ts";
import { join } from "../util/path.ts";
import { formatG, PyMap, pyEquals, pyRepr, pyStr, truthy } from "../util/py-values.ts";
import { capitalize, compareStrings, htmlEscape, strip } from "../util/text.ts";
import { DIALOG_CSS, ICONS_SVG, ONSHAPE_ICONS, PAGE_CSS } from "./assets.ts";
import { SetBy, type SetByLoader } from "./set-by.ts";
import { evaluatorSetBy } from "./set-by-eval.ts";

export const STD_PREFIX = "onshape/std/";

export class UiError extends Error {}

// Syntax

export class Node {
    constructor(
        public kind: string,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        public args: any[] = [],
        public token?: Token
    ) {}
}

const BRACKETS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };

/** Parses the parts of FeatureScript a precondition uses: statements and expressions. */
export class Parser {
    static BINARY: string[][] = [
        ["||"],
        ["&&"],
        ["==", "!="],
        ["<", ">", "<=", ">="],
        ["is", "as"],
        ["+", "-", "~"],
        ["*", "/", "%"],
        ["^"]
    ];

    constructor(
        public tokens: Token[],
        public position = 0
    ) {}

    peek(distance = 0): Token {
        return this.tokens[Math.min(this.position + distance, this.tokens.length - 1)]!;
    }

    check(value: string): boolean {
        return this.peek().value === value && this.peek().kind !== "string";
    }

    advance(): Token {
        const token = this.peek();
        this.position += 1;
        return token;
    }

    expect(value: string): Token {
        if (!this.check(value)) {
            const token = this.peek();
            throw new UiError(`Expected ${pyRepr(value)} at line ${token.line + 1}, found ${pyRepr(token.value)}.`);
        }
        return this.advance();
    }

    accept(value: string): boolean {
        if (this.check(value)) {
            this.advance();
            return true;
        }
        return false;
    }

    /** Skips a bracketed group starting at the current token. */
    skipBalanced(): void {
        const opening = this.advance().value;
        const closing = BRACKETS[opening];
        if (closing === undefined) throw new Error(`Not a bracket: ${opening}`);
        const stack = [closing];
        while (stack.length && this.peek().kind !== "eof") {
            const token = this.advance();
            if (token.kind === "string") continue;
            if (token.value in BRACKETS) stack.push(BRACKETS[token.value]!);
            else if (token.value === stack[stack.length - 1]) stack.pop();
        }
    }

    // Statements

    block(): Node {
        this.expect("{");
        const statements: Node[] = [];
        while (!this.check("}") && this.peek().kind !== "eof") statements.push(this.statement());
        this.expect("}");
        return new Node("block", statements);
    }

    statement(): Node {
        const token = this.peek();
        if (this.check("annotation")) {
            this.advance();
            const annotation = this.expression();
            return new Node("annotated", [annotation, this.statement()], token);
        }
        if (this.check("{")) return this.block();
        if (this.check("if")) {
            this.advance();
            this.expect("(");
            const condition = this.expression();
            this.expect(")");
            const then = this.statement();
            const otherwise = this.accept("else") ? this.statement() : null;
            return new Node("if", [condition, then, otherwise], token);
        }
        if (this.check("for") && this.peek(1).value === "(" && this.peek(2).value === "var" && this.peek(4).value === "in") {
            // for (var item in definition.items), as array parameters' items are declared
            this.advance();
            this.expect("(");
            this.advance();
            const variable = this.advance().value;
            this.expect("in");
            const iterable = this.expression();
            this.expect(")");
            return new Node("loop", [this.statement(), variable, iterable], token);
        }
        if (this.check("for") || this.check("while")) {
            this.advance();
            this.skipBalanced();
            return new Node("loop", [this.statement(), null, null], token);
        }
        if (this.check("var") || this.check("const")) {
            this.advance();
            const name = this.advance().value;
            if (this.accept("is")) this.expression();
            const value = this.accept("=") ? this.expression() : null;
            this.accept(";");
            return new Node("declare", [name, value], token);
        }
        if (this.check("return")) {
            this.advance();
            const value = this.check(";") ? null : this.expression();
            this.accept(";");
            return new Node("return", [value], token);
        }
        if (this.check(";")) {
            this.advance();
            return new Node("block", []);
        }
        const expression = this.expression();
        this.accept(";");
        return new Node("expression", [expression], token);
    }

    // Expressions

    // The ternary is left-associative, as in Onshape: `a ? b : c ? d : e` is `(a ? b : c) ? d : e`
    expression(): Node {
        let expression = this.binary(0);
        while (this.accept("?")) {
            const then = this.expression();
            this.expect(":");
            expression = new Node("ternary", [expression, then, this.binary(0)]);
        }
        return expression;
    }

    binary(level: number): Node {
        if (level === Parser.BINARY.length) return this.unary();
        let left = this.binary(level + 1);
        while (this.peek().kind !== "string" && Parser.BINARY[level]!.includes(this.peek().value)) {
            const operator = this.advance().value;
            if (operator === "is" || operator === "as") left = new Node(operator, [left, this.typeName()]);
            else left = new Node("binary", [operator, left, this.binary(level + 1)]);
        }
        return left;
    }

    typeName(): string {
        let name = this.advance().value;
        while (this.check("::")) {
            this.advance();
            name = this.advance().value;
        }
        return name;
    }

    unary(): Node {
        if (this.peek().kind !== "string" && ["!", "-", "+"].includes(this.peek().value)) {
            const operator = this.advance().value;
            return new Node("unary", [operator, this.unary()]);
        }
        return this.postfix(this.primary());
    }

    postfix(node: Node): Node {
        for (;;) {
            if (this.check(".")) {
                this.advance();
                node = new Node("member", [node, this.advance().value]);
            } else if (this.check("[")) {
                this.advance();
                const key = this.expression();
                this.expect("]");
                node = new Node("index", [node, key]);
            } else if (this.check("(")) {
                node = new Node("call", [node, this.arguments()]);
            } else if (this.check("->")) {
                this.advance();
                const callee = this.primary();
                node = new Node("call", [callee, [node, ...this.arguments()]]);
            } else {
                return node;
            }
        }
    }

    arguments(): Node[] {
        this.expect("(");
        const args: Node[] = [];
        while (!this.check(")") && this.peek().kind !== "eof") {
            args.push(this.expression());
            if (!this.accept(",")) break;
        }
        this.expect(")");
        return args;
    }

    primary(): Node {
        const token = this.peek();
        if (token.kind === "string") {
            this.advance();
            return new Node("literal", [stringValue(token.value)], token);
        }
        if (token.kind === "number") {
            this.advance();
            return new Node("literal", [Number(token.value)], token);
        }
        if (this.check("(")) {
            this.advance();
            const node = this.expression();
            this.expect(")");
            return node;
        }
        if (this.check("[")) {
            this.advance();
            const items: Node[] = [];
            while (!this.check("]") && this.peek().kind !== "eof") {
                items.push(this.expression());
                if (!this.accept(",")) break;
            }
            this.expect("]");
            return new Node("array", items, token);
        }
        if (this.check("{")) return this.mapLiteral();
        if (this.check("function")) {
            this.advance();
            while (!this.check("{")) {
                if (this.peek().kind === "eof") throw new UiError(`Unexpected end of file after function at line ${token.line + 1}.`);
                this.advance();
            }
            this.skipBalanced();
            return new Node("unknown", [], token);
        }
        if (token.kind === "identifier" || token.kind === "keyword") {
            this.advance();
            if (this.check("::")) {
                this.advance();
                return new Node("name", [this.advance().value], token);
            }
            return new Node("name", [token.value], token);
        }
        throw new UiError(`Unexpected ${pyRepr(token.value)} at line ${token.line + 1}.`);
    }

    mapLiteral(): Node {
        const token = this.expect("{");
        const entries: [Node, Node][] = [];
        while (!this.check("}") && this.peek().kind !== "eof") {
            let key: Node;
            if ((this.peek().kind === "identifier" || this.peek().kind === "keyword") && this.peek(1).value === ":") {
                key = new Node("literal", [this.advance().value]);
            } else {
                key = this.binary(0);
            }
            this.expect(":");
            entries.push([key, this.expression()]);
            if (!this.accept(",")) break;
        }
        this.expect("}");
        return new Node("map", entries, token);
    }
}

function stringValue(text: string): string {
    const body = text.length >= 2 ? text.slice(1, -1) : "";
    return body.replace(/\\([^\n])/g, "$1");
}

// Declarations

export class EnumType {
    constructor(
        public name: string,
        /** value -> name shown in the UI; hidden values are left out */
        public values: Map<string, string>
    ) {}

    pyEquals(other: unknown): boolean {
        return (
            other instanceof EnumType &&
            other.name === this.name &&
            other.values.size === this.values.size &&
            [...this.values].every(([value, name]) => other.values.get(value) === name)
        );
    }

    pyRepr(): string {
        const values = [...this.values].map(([value, name]) => `${pyRepr(value)}: ${pyRepr(name)}`).join(", ");
        return `EnumType(name=${pyRepr(this.name)}, values={${values}})`;
    }
}

export class EnumValue {
    constructor(
        public type: string,
        public value: string
    ) {}

    pyKey(): string {
        return `EnumValue\u0000${this.type}\u0000${this.value}`;
    }

    pyRepr(): string {
        return `EnumValue(type=${pyRepr(this.type)}, value=${pyRepr(this.value)})`;
    }
}

export class Unit {
    constructor(public name: string) {}

    pyKey(): string {
        return `Unit\u0000${this.name}`;
    }

    pyRepr(): string {
        return `Unit(name=${pyRepr(this.name)})`;
    }
}

export class Predicate {
    constructor(
        public name: string,
        public parameters: string[],
        public body: Node
    ) {}
}

export class Feature {
    constructor(
        public name: string,
        public annotation: Node | null,
        public precondition: Node,
        public defaults: Node | null
    ) {}
}

/**
 * A constant's value, as its file's tokens and where it starts: parsed when it's first read, and kept (as each file's
 * declarations are, see parseFile), since lookup tables are long.
 */
export class Constant {
    parsed: Node | null = null;

    constructor(
        public tokens: Token[],
        public start: number
    ) {}

    expression(): Node {
        this.parsed ??= new Parser(this.tokens, this.start).expression();
        return this.parsed;
    }
}

export const UNITS = new Set(["meter", "centimeter", "millimeter", "inch", "foot", "yard", "degree", "radian", "unitless"]);

function setDefault<V>(map: Map<string, V>, key: string, value: V): void {
    if (!map.has(key)) map.set(key, value);
}

/**
 * The predicates, enums, constants and features of a set of files, parsed lazily.
 *
 * The first file added to declare a name wins, so files should be added nearest first (as `loadDeclarations` does),
 * the way a file's own declarations hide those of files it imports.
 */
export class Declarations {
    predicates = new Map<string, Predicate>();
    enums = new Map<string, EnumType>();
    constants = new Map<string, Constant>();
    features = new Map<string, Feature>();

    /** Adds another file's declarations, after this one's (so this one's win). */
    merge(other: Declarations): void {
        for (const [key, value] of other.predicates) setDefault(this.predicates, key, value);
        for (const [key, value] of other.enums) setDefault(this.enums, key, value);
        for (const [key, value] of other.constants) setDefault(this.constants, key, value);
        for (const [key, value] of other.features) setDefault(this.features, key, value);
    }

    addSource(source: string): void {
        const tokens = scan(source).tokens;
        const parser = new Parser(tokens);
        let annotation: Node | null = null;
        while (parser.peek().kind !== "eof") {
            const token = parser.peek();
            if (token.value === "export" || token.value === "import" || token.kind === "string") {
                parser.advance();
                continue;
            }
            if (token.value === "annotation") {
                parser.advance();
                annotation = parser.check("{") ? parser.mapLiteral() : null;
                continue;
            }
            try {
                if (token.value === "predicate") this.predicate(parser);
                else if (token.value === "enum") this.enum(parser);
                else if (token.value === "const") this.constant(parser, tokens, annotation);
                else if (token.value in BRACKETS) parser.skipBalanced();
                else parser.advance();
            } catch (error) {
                // Skip what can't be parsed; it's rarely needed for a dialog
                if (!(error instanceof UiError)) throw error;
            }
            annotation = null;
        }
    }

    private predicate(parser: Parser): void {
        parser.advance();
        const name = parser.advance().value;
        parser.expect("(");
        const parameters: string[] = [];
        while (!parser.check(")")) {
            parameters.push(parser.advance().value);
            while (!parser.check(",") && !parser.check(")")) parser.advance();
            parser.accept(",");
        }
        parser.expect(")");
        const body = parser.block();
        setDefault(this.predicates, name, new Predicate(name, parameters, body));
    }

    private enum(parser: Parser): void {
        parser.advance();
        const name = parser.advance().value;
        parser.expect("{");
        const values = new Map<string, string>();
        let annotation = new PyMap();
        while (!parser.check("}") && parser.peek().kind !== "eof") {
            if (parser.accept("annotation")) {
                annotation = literalMap(parser.mapLiteral());
                continue;
            }
            const value = parser.advance().value;
            if (value !== ",") {
                if (!truthy(annotation.get("Hidden"))) values.set(value, annotation.get("Name", value) as string);
                annotation = new PyMap();
            }
        }
        parser.expect("}");
        setDefault(this.enums, name, new EnumType(name, values));
    }

    private constant(parser: Parser, tokens: Token[], annotation: Node | null): void {
        parser.advance();
        const name = parser.advance().value;
        if (parser.accept("is")) parser.typeName();
        parser.expect("=");
        const start = parser.position;
        if (parser.check("defineFeature")) {
            const feature = this.feature(parser, name, annotation);
            setDefault(this.features, name, feature);
            return;
        }
        setDefault(this.constants, name, new Constant(tokens, start));
        // Skip to the end of the constant
        while (!parser.check(";") && parser.peek().kind !== "eof") {
            if (parser.peek().value in BRACKETS) parser.skipBalanced();
            else parser.advance();
        }
    }

    private feature(parser: Parser, name: string, annotation: Node | null): Feature {
        parser.expect("defineFeature");
        parser.expect("(");
        parser.expect("function");
        parser.skipBalanced(); // The parameters
        let precondition = new Node("block", []);
        if (parser.accept("precondition")) precondition = parser.block();
        parser.skipBalanced(); // The body
        let defaults: Node | null = null;
        if (parser.accept(",") && parser.check("{")) defaults = parser.mapLiteral();
        return new Feature(name, annotation, precondition, defaults);
    }
}

/** Evaluates a map of literals (and enum values), e.g. an enum value's annotation. */
function literalMap(node: Node): PyMap {
    const value = new Evaluator(new Declarations()).value(node, new Map());
    return (truthy(value) ? value : new PyMap()) as PyMap;
}

const IMPORT = /(\w+\s*::\s*)?\bimport\s*\(\s*path\s*:\s*"([^"]+)"/g;

export class ParsedFile {
    constructor(
        public declarations: Declarations,
        /** (namespace, path) of each import */
        public imports: [string, string][]
    ) {}
}

// Each file's parsed declarations, with its stat key (or the source) they were parsed from. Parsing the std library
// takes seconds, so the language server keeps these between renders.
const parsedFiles = new WeakMap<Files, Map<string, [string, ParsedFile]>>();

/** A file's declarations and imports (from `source`, its unsaved contents, if given), cached. `path` is resolved. */
export function parseFile(files: Files, path: string, source?: string): ParsedFile | null {
    let key: string;
    if (source === undefined) {
        const stat = files.stat(path);
        if (stat === null || !stat.isFile) return null;
        key = "stat\u0000" + stat.key;
    } else {
        key = "source\u0000" + source;
    }
    let cache = parsedFiles.get(files);
    if (!cache) {
        cache = new Map();
        parsedFiles.set(files, cache);
    }
    const cached = cache.get(path);
    if (cached !== undefined && cached[0] === key) return cached[1];
    if (source === undefined) {
        try {
            source = files.readText(path);
        } catch {
            return null;
        }
    }
    const declarations = new Declarations();
    declarations.addSource(source);
    const imports = [...source.matchAll(IMPORT)].map((match): [string, string] => [match[1] ?? "", match[2]!]);
    const parsed = new ParsedFile(declarations, imports);
    cache.set(path, [key, parsed]);
    return parsed;
}

/** Unsaved contents of files, by resolved path. */
export type Sources = ReadonlyMap<string, string>;

/** Parses `path` and every file it imports, directly or not. */
export function loadDeclarations(project: Project, stdDir: string, path: string, sources?: Sources): Declarations {
    const files = project.files;
    const declarations = new Declarations();
    const elementIds = project.elementIds();
    const seen = new Set<string>();
    // Paths as imports name them, as std's files import the same files many times over
    const queued = new Set([path]);
    const pending = [path];
    while (pending.length) {
        const current = files.resolve(pending.shift()!);
        if (seen.has(current)) continue;
        seen.add(current);
        const parsed = parseFile(files, current, sources?.get(current));
        if (parsed === null) continue;
        declarations.merge(parsed.declarations);
        for (const [namespace, imported] of parsed.imports) {
            if (namespace) continue;
            let found: string;
            if (imported.startsWith(STD_PREFIX)) found = join(stdDir, imported.slice(STD_PREFIX.length));
            else if (elementIds.has(imported)) found = elementIds.get(imported)!;
            else if (imported.endsWith(".fs")) found = join(project.codeDir, imported);
            else continue;
            if (!queued.has(found)) {
                queued.add(found);
                pending.push(found);
            }
        }
    }
    return declarations;
}

// Evaluation

/**
 * The `definition` map (or an array item's): each parameter's current value. `prefix` is what its parameters' keys
 * start with (see Parameter.key).
 */
export class Definition {
    constructor(
        public values: Map<string, unknown> = new Map(),
        public prefix = ""
    ) {}

    get(key: unknown): unknown {
        return typeof key === "string" ? this.values.get(key) : undefined;
    }
}

/** What the evaluator can't work out. */
export const UNKNOWN: unique symbol = Symbol("unknown");

/** A scope's names (a predicate's parameters, a precondition's variables), as Python's dict of them. */
export type Scope = Map<string, unknown>;

function isNumber(value: unknown): value is number {
    return typeof value === "number";
}

function pyMod(a: number, b: number): number {
    const remainder = a % b;
    return remainder !== 0 && remainder < 0 !== b < 0 ? remainder + b : remainder;
}

export class Evaluator {
    constantValues = new Map<string, unknown>();

    constructor(public declarations: Declarations) {}

    value(node: Node | null | undefined, scope: Scope): unknown {
        if (node === null || node === undefined) return undefined;
        const kind = node.kind;
        if (kind === "literal") return node.args[0];
        if (kind === "name") return this.name(node.args[0], scope);
        if (kind === "map") {
            const result = new PyMap();
            for (const [key, value] of node.args as [Node, Node][]) {
                const keyValue = this.value(key, scope);
                if (keyValue === UNKNOWN) continue;
                result.set(keyValue, this.value(value, scope));
            }
            return result;
        }
        if (kind === "array") return (node.args as Node[]).map((item) => this.value(item, scope));
        if (kind === "member") {
            const target = this.value(node.args[0], scope);
            const name = node.args[1] as string;
            if (target instanceof Definition) return target.get(name);
            if (target instanceof EnumType) return new EnumValue(target.name, name);
            if (target instanceof PyMap) return target.get(name);
            return UNKNOWN;
        }
        if (kind === "index") {
            const target = this.value(node.args[0], scope);
            const key = this.value(node.args[1], scope);
            if (target instanceof Definition) return target.get(key);
            if (target instanceof PyMap) return target.get(key);
            if (Array.isArray(target) && isNumber(key) && key >= 0 && key < target.length) {
                return target[Math.floor(key)];
            }
            return UNKNOWN;
        }
        if (kind === "unary") {
            const [operator, operand] = node.args as [string, Node];
            const value = this.value(operand, scope);
            if (operator === "!") return value === UNKNOWN ? UNKNOWN : !truthy(value);
            if (operator === "-" && isNumber(value)) return -value;
            return operator === "+" ? value : UNKNOWN;
        }
        if (kind === "binary") return this.binary(node.args[0], node.args[1], node.args[2], scope);
        if (kind === "ternary") {
            const condition = this.value(node.args[0], scope);
            if (condition === UNKNOWN) return UNKNOWN;
            return this.value(truthy(condition) ? node.args[1] : node.args[2], scope);
        }
        if (kind === "is") return UNKNOWN;
        if (kind === "as") return this.value(node.args[0], scope);
        if (kind === "call") {
            const [callee, args] = node.args as [Node, Node[]];
            if (callee.kind === "name" && this.declarations.predicates.has(callee.args[0])) {
                return this.predicateValue(callee.args[0], args, scope);
            }
            return UNKNOWN;
        }
        return UNKNOWN;
    }

    name(name: string, scope: Scope): unknown {
        if (scope.has(name)) return scope.get(name);
        if (name === "true") return true;
        if (name === "false") return false;
        if (name === "undefined") return undefined;
        if (UNITS.has(name)) return new Unit(name);
        const enumType = this.declarations.enums.get(name);
        if (enumType !== undefined) return enumType;
        if (name === "UIHint") return new EnumType(name, new Map());
        const constant = this.declarations.constants.get(name);
        if (constant !== undefined) {
            if (!this.constantValues.has(name)) {
                this.constantValues.set(name, UNKNOWN); // Guards against cycles
                try {
                    this.constantValues.set(name, this.value(constant.expression(), new Map()));
                } catch (error) {
                    if (!(error instanceof UiError)) throw error;
                }
            }
            return this.constantValues.get(name);
        }
        if (/^[A-Z][A-Za-z0-9_]*$/.test(name)) {
            // An enum from a file that wasn't loaded, e.g. UIHint
            return new EnumType(name, new Map());
        }
        return UNKNOWN;
    }

    binary(operator: string, left: Node, right: Node, scope: Scope): unknown {
        if (operator === "&&" || operator === "||") {
            const first = this.value(left, scope);
            if (first === UNKNOWN) return UNKNOWN;
            if (operator === "&&" && !truthy(first)) return false;
            if (operator === "||" && truthy(first)) return true;
            return this.value(right, scope);
        }
        const a = this.value(left, scope);
        const b = this.value(right, scope);
        if (a === UNKNOWN || b === UNKNOWN) return UNKNOWN;
        if (operator === "==") return pyEquals(a, b);
        if (operator === "!=") return !pyEquals(a, b);
        if (operator === "~") return text(a) + text(b);
        if (isNumber(a) && isNumber(b)) {
            switch (operator) {
                case "+":
                    return a + b;
                case "-":
                    return a - b;
                case "*":
                    return a * b;
                case "/":
                    return b ? a / b : UNKNOWN;
                case "%":
                    return b ? pyMod(a, b) : UNKNOWN;
                case "^":
                    return a ** b;
                case "<":
                    return a < b;
                case ">":
                    return a > b;
                case "<=":
                    return a <= b;
                case ">=":
                    return a >= b;
            }
            throw new Error(`Unknown operator ${operator}`);
        }
        return UNKNOWN;
    }

    /** The value of a predicate used as a condition: whether every statement in it holds. */
    predicateValue(name: string, args: Node[], scope: Scope): unknown {
        const predicate = this.declarations.predicates.get(name)!;
        return this.statementsHold(predicate.body, this.bind(predicate, args, scope));
    }

    /** A predicate's scope: its parameters, with the arguments' values (`dict(zip(...))`). */
    bind(predicate: Predicate, args: Node[], scope: Scope): Scope {
        const inner: Scope = new Map();
        const count = Math.min(predicate.parameters.length, args.length);
        for (let index = 0; index < count; index++) inner.set(predicate.parameters[index]!, this.value(args[index]!, scope));
        return inner;
    }

    /**
     * The keys of the parameters an expression reads, wherever they're read (not only where it's evaluated, as `&&`
     * and `||` stop early), through the predicates it calls.
     */
    reads(node: Node, scope: Scope, seen: ReadonlySet<string> = new Set()): Set<string> {
        const found = new Set<string>();
        const visit = (value: unknown): void => {
            if (value instanceof Node) {
                if (value.kind === "member" || value.kind === "index") {
                    const target = this.value(value.args[0], scope);
                    const name = value.kind === "member" ? value.args[1] : this.value(value.args[1], scope);
                    if (target instanceof Definition && typeof name === "string") found.add(target.prefix + name);
                }
                if (value.kind === "call" && value.args[0].kind === "name" && !seen.has(value.args[0].args[0])) {
                    const predicate = this.declarations.predicates.get(value.args[0].args[0]);
                    if (predicate !== undefined) {
                        const inner = this.bind(predicate, value.args[1], scope);
                        for (const key of this.reads(predicate.body, inner, new Set([...seen, predicate.name]))) {
                            found.add(key);
                        }
                    }
                }
                for (const arg of value.args) visit(arg);
            } else if (Array.isArray(value)) {
                for (const item of value) visit(item);
            }
        };
        visit(node);
        return found;
    }

    statementsHold(node: Node, scope: Scope): unknown {
        if (node.kind === "block") {
            let result: unknown = true;
            for (const statement of node.args as Node[]) {
                const held = this.statementsHold(statement, scope);
                if (held === false) return false;
                if (held === UNKNOWN) result = UNKNOWN;
            }
            return result;
        }
        if (node.kind === "expression") return this.value(node.args[0], scope);
        if (node.kind === "annotated") return this.statementsHold(node.args[1], scope);
        if (node.kind === "if") {
            const condition = this.value(node.args[0], scope);
            if (condition === UNKNOWN) return UNKNOWN;
            const branch = truthy(condition) ? node.args[1] : node.args[2];
            return branch === null ? true : this.statementsHold(branch, scope);
        }
        return true;
    }
}

/** A value as text, as `~` joins it: numbers as `format(x, "g")`, the rest as Python's `str`. */
export function text(value: unknown): string {
    if (typeof value === "number") return formatG(value);
    return pyStr(value);
}

// The dialog

export type ParameterKind =
    | "enum"
    | "boolean"
    | "query"
    | "length"
    | "angle"
    | "integer"
    | "real"
    | "lookup"
    | "string"
    | "reference"
    | "button"
    | "array"
    | "other";

/** A lookup table level: its label, choice, and choices. */
export type Level = [label: string, choice: string, choices: string[]];

export class Parameter {
    value: unknown = undefined;
    enum: EnumType | null = null;
    /** For lookup tables, the label, choice, and choices of each level */
    levels: Level[] = [];
    /** For arrays, how many items to show, and each one's parameters */
    count = 0;
    items: Item[][] = [];
    /** What sets it with `fs ui --set`: its name, or for an array item's parameter, like `items.0.length` */
    key: string;
    /** Its default, as text, if it has one (for the preview's tooltips) */
    default = "";
    /**
     * Its default, as `fs ui --set` takes it (for an enum, its value, not its name), so the preview can tell when a
     * setting does nothing
     */
    defaultSetting = "";
    /** A number's bounds, by unit, which hold its default */
    bounds: unknown = undefined;

    constructor(
        public name: string,
        public kind: ParameterKind,
        public annotation: PyMap,
        key = ""
    ) {
        this.key = key || name;
    }

    get label(): string {
        return pyStr(this.annotation.get("Name", this.name));
    }

    get hints(): Set<string> {
        return new Set(this.hintNames);
    }

    /** Its UI hints, in the order its annotation gives them. */
    get hintNames(): string[] {
        let hints = this.annotation.get("UIHint", []);
        if (!Array.isArray(hints)) hints = [hints];
        return (hints as unknown[]).map((hint) => (hint instanceof EnumValue ? hint.value : pyStr(hint)));
    }

    /** A shallow copy, as `copy.copy`. */
    copy(): Parameter {
        return Object.assign(Object.create(Parameter.prototype) as Parameter, this);
    }
}

export class Group {
    children: Item[] = [];

    constructor(
        public name: string,
        public annotation: PyMap
    ) {}
}

export type Item = Parameter | Group;

export const VALUE_CHECKS: Record<string, ParameterKind> = {
    isLength: "length",
    isAngle: "angle",
    isInteger: "integer",
    isReal: "real",
    isAnything: "other",
    // std's button parameters, which editing logic gets clicks of (its `clickedButton`)
    isButton: "button"
};

/** The settings `fs ui --set` takes, by parameter key. */
export type Overrides = ReadonlyMap<string, string>;

/** Walks a precondition, collecting the parameters (and groups) Onshape would show. */
export class DialogBuilder {
    evaluator: Evaluator;
    definition = new Definition();
    /** The values the feature's defaults map gives parameters */
    featureDefaults = new Map<string, unknown>();
    warnings: string[] = [];
    declared = new Set<string>();
    arrays = new Map<string, Parameter>();
    /** The prefix of the keys (see Parameter.key) of the parameters being declared, inside an array's item */
    prefix = "";
    /** The keys of the parameters shown, and of every parameter, to warn about settings which do nothing */
    keys = new Set<string>();
    allKeys = new Set<string>();
    /** Whether to walk both branches of every if, to declare every parameter (see build) */
    everyBranch = false;
    /** The keys of the parameters any condition reads */
    conditionKeys = new Set<string>();
    /** Every parameter declared, by key */
    parameters = new Map<string, Parameter>();
    /**
     * Called once every parameter's declared, before the dialog's laid out, to set values editing logic would (see
     * set-by.ts)
     */
    afterDeclaring: ((builder: DialogBuilder) => void) | null = null;

    constructor(
        public declarations: Declarations,
        public overrides: Overrides
    ) {
        this.evaluator = new Evaluator(declarations);
    }

    build(feature: Feature): Item[] {
        if (feature.defaults !== null) {
            const defaults = this.evaluator.value(feature.defaults, new Map());
            if (defaults instanceof PyMap) {
                for (const [key, value] of defaults.items()) {
                    if (typeof key === "string" && value !== UNKNOWN) {
                        this.definition.values.set(key, value);
                        this.featureDefaults.set(key, value);
                    }
                }
            }
        }
        // The definition is a map with a key for every parameter, which has a value (its default, until it's set) even
        // where it isn't shown. So first every parameter is declared, down every branch, for conditions which read
        // ones declared after them or in other branches; then the dialog is walked as Onshape shows it.
        const warnings = [...this.warnings];
        this.everyBranch = true;
        this.walk(feature.precondition, new Map([["definition", this.definition]]), [], new PyMap());
        this.everyBranch = false;
        this.warnings = warnings;
        this.declared = new Set();
        this.arrays = new Map();
        this.allKeys = this.keys;
        this.keys = new Set();
        this.afterDeclaring?.(this);
        const items: Item[] = [];
        this.walk(feature.precondition, new Map([["definition", this.definition]]), items, new PyMap());
        return items;
    }

    walk(node: Node, scope: Scope, items: Item[], annotation: PyMap): void {
        const kind = node.kind;
        if (kind === "block") {
            for (const statement of node.args as Node[]) this.walk(statement, scope, items, new PyMap());
        } else if (kind === "annotated") {
            const value = this.evaluator.value(node.args[0], scope);
            annotation = value instanceof PyMap ? value : new PyMap();
            if (node.args[0].kind === "map") {
                for (const [key, entry] of node.args[0].args as [Node, Node][]) {
                    if (key.kind === "literal" && key.args[0] === "Filter") {
                        // Usually too complex to evaluate, but its text says what it accepts
                        annotation = annotation.with(FILTER_TEXT, describe(entry));
                    }
                }
            }
            const inner = node.args[1] as Node;
            if (annotation.has("Group Name") && inner.kind === "block") {
                const group = new Group(pyStr(annotation.get("Group Name")), annotation);
                items.push(group);
                this.walk(inner, scope, group.children, new PyMap());
            } else {
                this.walk(inner, scope, items, annotation);
            }
        } else if (kind === "if" && this.everyBranch) {
            for (const key of this.evaluator.reads(node.args[0], scope)) this.conditionKeys.add(key);
            for (const branch of node.args.slice(1) as (Node | null)[]) {
                if (branch !== null) this.walk(branch, scope, [], new PyMap());
            }
        } else if (kind === "if") {
            for (const key of this.evaluator.reads(node.args[0], scope)) this.conditionKeys.add(key);
            let condition = this.evaluator.value(node.args[0], scope);
            if (condition === UNKNOWN) {
                this.warnings.push(`Couldn't decide if (${describe(node.args[0])}); showing its first branch.`);
                condition = true;
            }
            const branch = (truthy(condition) ? node.args[1] : node.args[2]) as Node | null;
            if (!truthy(condition)) {
                // Onshape still shows the header of a group driven by a parameter which is off (but shown), where the
                // group is: before what an else branch shows
                items.push(...this.drivingGroups(node.args[1], scope));
            }
            if (branch !== null) this.walk(branch, scope, items, new PyMap());
        } else if (kind === "declare") {
            const [name, value] = node.args as [string, Node | null];
            scope.set(name, this.evaluator.value(value, scope));
        } else if (kind === "expression") {
            this.expression(node.args[0], scope, items, annotation);
        } else if (kind === "loop") {
            const [body, variable, iterable] = node.args as [Node, string | null, Node | null];
            const name = iterable !== null ? this.parameterName(iterable, scope) : null;
            if (name !== null && this.arrays.has(name)) this.arrayItems(this.arrays.get(name)!, body, variable!, scope);
        }
    }

    /**
     * The groups with driving parameters directly in a block (or statement), empty, whose driving parameters are
     * shown: a group whose driving parameter is hidden with it (like extrude's second end position, when it's
     * symmetric) is hidden entirely.
     */
    drivingGroups(node: Node, scope: Scope): Group[] {
        const statements = node.kind === "block" ? (node.args as Node[]) : [node];
        const groups: Group[] = [];
        for (const statement of statements) {
            if (statement.kind === "annotated" && statement.args[1].kind === "block") {
                const annotation = this.evaluator.value(statement.args[0], scope);
                const driving = annotation instanceof PyMap ? annotation.get("Driving Parameter") : undefined;
                if (
                    truthy(driving) &&
                    (annotation as PyMap).has("Group Name") &&
                    this.keys.has(this.prefix + pyStr(driving))
                ) {
                    groups.push(new Group(pyStr((annotation as PyMap).get("Group Name")), annotation as PyMap));
                }
            }
        }
        return groups;
    }

    /** Walks an array parameter's loop once for each item, as each item's parameters are declared in it. */
    arrayItems(array: Parameter, body: Node, variable: string, scope: Scope): void {
        const outer = [this.definition, this.declared, this.prefix] as const;
        for (let index = 0; index < array.count; index++) {
            this.prefix = `${array.key}.${index}.`;
            this.definition = new Definition(new Map(), this.prefix);
            this.declared = new Set();
            const children: Item[] = [];
            this.walk(body, new Map([...scope, [variable, this.definition]]), children, new PyMap());
            array.items.push(children);
        }
        [this.definition, this.declared, this.prefix] = outer;
    }

    expression(node: Node, scope: Scope, items: Item[], annotation: PyMap): void {
        if (node.kind === "is") {
            const [target, typeName] = node.args as [Node, string];
            const name = this.parameterName(target, scope);
            if (name !== null) this.declare(name, typeName, annotation, items);
            return;
        }
        if (node.kind !== "call") return;
        const [callee, args] = node.args as [Node, Node[]];
        if (callee.kind !== "name") return;
        const fn = callee.args[0] as string;
        if (Object.hasOwn(VALUE_CHECKS, fn) && args.length) {
            const name = this.parameterName(args[0]!, scope);
            if (name !== null) {
                const bounds = args.length > 1 ? this.evaluator.value(args[1], scope) : undefined;
                this.declare(name, VALUE_CHECKS[fn]!, annotation, items, bounds);
            }
            return;
        }
        const predicate = this.declarations.predicates.get(fn);
        if (predicate !== undefined) {
            this.walk(predicate.body, this.evaluator.bind(predicate, args, scope), items, new PyMap());
        }
    }

    parameterName(node: Node, scope: Scope): string | null {
        let target: Node;
        let name: unknown;
        if (node.kind === "member") {
            [target, name] = node.args as [Node, string];
        } else if (node.kind === "index") {
            target = node.args[0];
            name = this.evaluator.value(node.args[1], scope);
        } else {
            return null;
        }
        if (this.evaluator.value(target, scope) instanceof Definition && typeof name === "string") return name;
        return null;
    }

    declare(name: string, typeName: string, annotation: PyMap, items: Item[], bounds?: unknown): void {
        if (this.declared.has(name)) return;
        this.declared.add(name);
        const key = this.prefix + name;
        this.keys.add(key);
        const parameter = new Parameter(name, "other", annotation, key);
        this.parameters.set(key, parameter);
        // An array item's parameters take only their annotations' defaults
        const featureDefault = !this.prefix ? this.featureDefaults.get(name) : undefined;
        const values = this.definition.values;
        const enumType = this.declarations.enums.get(typeName);
        const override = this.overrides.get(key);
        if (enumType !== undefined) {
            parameter.kind = "enum";
            parameter.enum = enumType;
            const fallback = annotation.get("Default");
            let value: string | undefined =
                fallback instanceof EnumValue ? fallback.value : enumType.values.keys().next().value;
            const defaultValue =
                featureDefault instanceof EnumValue && !(fallback instanceof EnumValue) ? featureDefault.value : value;
            parameter.default =
                defaultValue !== undefined && enumType.values.has(defaultValue)
                    ? enumType.values.get(defaultValue)!
                    : defaultValue || "";
            parameter.defaultSetting = defaultValue || "";
            if (override !== undefined) {
                value = override;
                if (!enumType.values.has(value)) throw new UiError(`${name} is a ${enumType.name}, which has no value ${value}.`);
            }
            const current = values.get(name);
            if (override === undefined && current instanceof EnumValue) value = current.value;
            parameter.value = value;
            values.set(name, new EnumValue(enumType.name, value as string));
        } else if (typeName === "boolean") {
            parameter.kind = "boolean";
            parameter.default = truthy(annotation.get("Default", truthy(featureDefault) ? featureDefault : false))
                ? "true"
                : "false";
            let value = truthy(annotation.get("Default", values.has(name) ? values.get(name) : false));
            if (override !== undefined) value = ["true", "1", "yes"].includes(override.toLowerCase());
            parameter.value = value;
            values.set(name, value);
        } else if (typeName === "Query") {
            parameter.kind = "query";
        } else if (typeName === "LookupTablePath") {
            parameter.kind = "lookup";
            const table = annotation.get("Lookup Table");
            const choices = override ? override.split(">").map((part) => strip(part)) : [];
            if (table instanceof PyMap) {
                parameter.levels = lookupLevels(table, choices);
                parameter.default = lookupLevels(table, [])
                    .map(([, choice]) => choice)
                    .join(" > ");
                // What conditions read: each level's choice, by its name
                values.set(name, lookupValue(table, choices));
            }
        } else if (typeName === "array") {
            parameter.kind = "array";
            const count = override ?? "0";
            if (!/^\d+$/.test(count)) {
                throw new UiError(`${name} is an array, so --set it to how many items to show, not ${count}.`);
            }
            parameter.count = Number(count);
            parameter.defaultSetting = "0";
            this.arrays.set(name, parameter);
        } else if (typeName === "button") {
            parameter.kind = "button";
        } else if (typeName === "PartStudioData") {
            parameter.kind = "reference";
        } else if (typeName === "string") {
            parameter.kind = "string";
            parameter.default = text(annotation.get("Default", truthy(featureDefault) ? featureDefault : ""));
            parameter.value = override !== undefined ? override : annotation.get("Default", "");
        } else if (["length", "angle", "integer", "real"].includes(typeName)) {
            parameter.kind = typeName as ParameterKind;
            parameter.bounds = bounds;
            parameter.default = formatBounds(typeName, bounds);
            parameter.value = override || parameter.default;
        }
        if (["boolean", "lookup", "string", "length", "angle", "integer", "real"].includes(parameter.kind)) {
            parameter.defaultSetting = parameter.default;
        }
        items.push(parameter);
    }
}

/** Roughly the code an expression was parsed from, for messages. */
export function describe(node: Node): string {
    const args = node.args;
    switch (node.kind) {
        case "literal":
            return typeof args[0] === "string" ? pyRepr(args[0]) : text(args[0]);
        case "name":
            return args[0];
        case "member":
            return `${describe(args[0])}.${args[1]}`;
        case "index":
            return `${describe(args[0])}[${describe(args[1])}]`;
        case "call":
            return `${describe(args[0])}(${(args[1] as Node[]).map(describe).join(", ")})`;
        case "unary":
            return `${args[0]}${describe(args[1])}`;
        case "binary":
            return `${describe(args[1])} ${args[0]} ${describe(args[2])}`;
        case "group":
            return `(${describe(args[0])})`;
    }
    return "...";
}

/** The label, choice, and choices of each level of a lookup table, following `choices` (then defaults). */
export function lookupLevels(table: PyMap, choices: string[]): Level[] {
    const levels: Level[] = [];
    let node: unknown = table;
    while (node instanceof PyMap && node.get("entries") instanceof PyMap) {
        const entries = node.get("entries") as PyMap;
        if (!entries.size) break;
        const index = levels.length;
        let choice: unknown = index < choices.length ? choices[index] : node.get("default");
        if (!entries.has(choice)) {
            if (index < choices.length) {
                throw new UiError(
                    `The lookup table has no ${pyRepr(choices[index])} at level ${index + 1}; choose one of ${pyRepr(entries.keys())}.`
                );
            }
            choice = firstKey(entries.keys());
        }
        levels.push([pyStr(node.get("displayName", node.get("name", ""))), pyStr(choice), entries.keys().map((entry) => pyStr(entry))]);
        node = entries.get(choice);
    }
    return levels;
}

/** Onshape's default for a level which names none: the first in key order, as FeatureScript maps are sorted. */
export function firstKey(keys: readonly unknown[]): unknown {
    return [...keys].sort((a, b) => compareStrings(pyStr(a), pyStr(b)))[0];
}

/**
 * A lookup table path's value, as conditions read it (`definition.motor.version`): each level's name, and its choice,
 * following `choices` (then defaults), as `lookupLevels` chooses them.
 */
export function lookupValue(table: PyMap, choices: string[]): PyMap {
    const value = new PyMap();
    let node = table;
    for (const [, choice] of lookupLevels(table, choices)) {
        value.set(pyStr(node.get("name", "")), choice);
        node = (node.get("entries") as PyMap).get(choice) as PyMap;
    }
    return value;
}

const DISPLAY_UNITS: Record<string, [string, string]> = { length: ["inch", "in"], angle: ["degree", "deg"] };

export function formatBounds(kind: string, bounds: unknown): string {
    if (!(bounds instanceof PyMap)) return "";
    const display = DISPLAY_UNITS[kind];
    if (display !== undefined) {
        const [unit, suffix] = display;
        let value = bounds.get(new Unit(unit));
        if (Array.isArray(value) && value.length === 3) value = value[1];
        return isNumber(value) ? `${formatG(value)} ${suffix}` : "";
    }
    const value = bounds.get(new Unit("unitless"));
    if (Array.isArray(value) && value.length === 3) return isNumber(value[1]) ? formatG(value[1]) : text(value[1]);
    return "";
}

// Rendering
//
// The dialog is written with Onshape's own markup (its elements and classes, from a saved Onshape page; see
// onshape-ui/extract.ts), and styled with Onshape's own styles, so it looks the same. Controls carry `data-set` (the
// parameter, or for an array's items `items.0.name`) and `data-value` attributes saying what clicking them sets, for
// the VS Code extension's preview to change them (see fs/vscode-extension/src/uiPreview.ts).

/** Icons Onshape's page defines (see onshape-ui/icons.svg), by name */
export const SPRITE_ICONS: Record<string, string> = {
    "hole/diameter": "hole-diameter",
    "hole/depth": "hole-depth",
    "hole/tapDrillDiameter": "hole-tap-diameter"
};

/** Buttons for enum and boolean parameters with these UI hints, by the icon Onshape shows */
export const BUTTONS: Record<string, string> = {
    OPPOSITE_DIRECTION: "flip-direction-opposite",
    OPPOSITE_DIRECTION_CIRCULAR: "flip-rotation-opposite",
    PRIMARY_AXIS: "flip-direction-opposite",
    MATE_CONNECTOR_AXIS_TYPE: "realign-mate-dialog"
};

/** Parameters Onshape shows with an icon instead of a label, by id (std's versioned ids, like holeDiameterV2, too) */
export const PARAMETER_ICONS: Record<string, string> = {
    holeDiameter: "hole/diameter",
    holeDepth: "hole/depth",
    cBoreDiameter: "hole/counterboreDiameter",
    cBoreDepth: "hole/counterboreDepth",
    cSinkDiameter: "hole/countersinkDiameter",
    cSinkAngle: "hole/countersinkAngle",
    tapDrillDiameter: "hole/tapDrillDiameter",
    tappedDepth: "hole/tappedDepth"
};

/** Icons chosen with a parameter's "Icon" annotation, by std's Icon enum value */
export const ICON_VALUES: Record<string, string> = {
    HOLE_DIAMETER: "hole/diameter",
    HOLE_DEPTH: "hole/depth",
    HOLE_DRILL_ANGLE: "hole/drillAngle",
    HOLE_COUNTERBORE_DIAMETER: "hole/counterboreDiameter",
    HOLE_COUNTERBORE_DEPTH: "hole/counterboreDepth",
    HOLE_COUNTERSINK_DIAMETER: "hole/countersinkDiameter",
    HOLE_COUNTERSINK_ANGLE: "hole/countersinkAngle",
    HOLE_TAP_DIAMETER: "hole/tapDrillDiameter",
    HOLE_TAPPED_DEPTH: "hole/tappedDepth",
    HOLE_TAP_CLEARANCE: "hole/tapClearance"
};

/** The annotation key holding the source of a query's filter */
export const FILTER_TEXT = "__filter";

/**
 * Styles of our own, on top of Onshape's: the page around the dialog, open dropdowns (which Onshape's page didn't have
 * open), and the preview's tooltips (see onshape-ui/page.css).
 */
export const PAGE_STYLE = PAGE_CSS;

let inlined = 0;

/**
 * An icon's SVG (from fs/onshape_icons/), inline. Its ids are made unique, since icons often reuse the same ones (like
 * `id="a"`) and references to them would find another icon's on the page.
 */
export function icon(name: string): string {
    const source = ONSHAPE_ICONS[name];
    if (source === undefined) return "";
    let svg = source.replace(/<\?xml[^>]*>/g, "");
    const prefix = `i${inlined++}-`;
    svg = svg.replace(/\bid="([^"]+)"/g, (_, id: string) => `id="${prefix}${id}"`);
    return svg.replace(/(href="#|url\(#)([^")]+)/g, (_, start: string, id: string) => `${start}${prefix}${id}`);
}

/** An icon from Onshape's page (onshape-ui/icons.svg), by its symbol's name without `svg-icon-`. */
export function sprite(name: string, attributes = ""): string {
    return `<svg${attributes}><use href='#svg-icon-${name}'></use></svg>`;
}

/** The icon a parameter is shown with instead of its label, if any. */
export function parameterIcon(name: string, annotation: PyMap): string | null {
    const chosen = annotation.get("Icon");
    if (chosen instanceof EnumValue) return ICON_VALUES[chosen.value] ?? null;
    return PARAMETER_ICONS[name.replace(/V\d+$/, "")] ?? null;
}

export function attribute(value: unknown): string {
    return htmlEscape(text(value), true);
}

/** Attributes saying what clicking a control sets. */
export function setting(key: string, value: unknown): string {
    return ` data-set='${attribute(key)}' data-value='${attribute(value)}'`;
}

/**
 * Attributes giving what the preview's tooltip for a parameter shows: its name and description, as Onshape's does,
 * then its default and UI hints.
 */
export function tooltip(item: Parameter): string {
    const contents: [string, unknown][] = [
        ["name", item.label],
        ["description", item.annotation.get("Description", "")],
        ["default", item.default],
        ["hints", item.hintNames.join(", ")]
    ];
    return contents
        .filter(([key, value]) => truthy(value) || key === "name")
        .map(([key, value]) => ` data-tip-${key}='${attribute(value)}'`)
        .join("");
}

/** Whether a parameter is shown as an icon button (like a flip button), in the right column. */
export function isButton(item: Parameter): boolean {
    return (item.kind === "boolean" || item.kind === "enum") && item.hintNames.some((hint) => hint in BUTTONS);
}

/** Whether a query's filter accepts mate connectors, as `BodyType.MATE_CONNECTOR` and some compound filters do. */
function allowsMateConnectors(filter: string): boolean {
    return ["MATE_CONNECTOR", "ALLOWS_AXIS", "ALLOWS_PLANE", "ALLOWS_VERTEX"].some((name) => filter.includes(name));
}

/** The parameters among `items` which drive groups among them (shown in the groups' headers), by name. */
function drivingParameters(items: Item[]): Map<string, Parameter> {
    const driving = items.filter((item) => item instanceof Group).map((group) => group.annotation.get("Driving Parameter"));
    const found = new Map<string, Parameter>();
    for (const item of items) {
        if (item instanceof Parameter && driving.some((name) => pyEquals(name, item.name))) found.set(item.name, item);
    }
    return found;
}

function isCheckbox(item: Parameter): boolean {
    return item.kind === "boolean" && !isButton(item);
}

/** Writes a dialog's parameters with Onshape's markup. */
export class Renderer {
    focused = false;

    constructor(public theme = "dark") {}

    page(title: string, items: Item[]): string {
        const style = DIALOG_CSS + PAGE_STYLE;
        return (
            `<!doctype html><html data-os-theme='${this.theme}'><head><meta charset='utf-8'><style>${style}</style></head>` +
            `<body>${ICONS_SVG}` +
            "<div id='feature-dialog' class='ns-dialog-panel feature-dialog feature-dialog-resize has-resized'><div class='feature-dialog-main ns-dialog-frame'>" +
            "<div class='ns-dialog-header'><div class='ns-drag-area'><div class='ns-dialog-title-container'>" +
            `<span class='ns-dialog-title'>${htmlEscape(title)}</span></div></div>` +
            "<div class='ns-dialog-button-ok button-ok'><osc-svg-icon class='osc-svg-vertical-align' style='display: inline-flex;'>" +
            `${sprite("ok-button", " height=24 width=28")}</osc-svg-icon></div>` +
            "<div class='ns-dialog-button-cancel backbone-cancel'><osc-svg-icon class='osc-svg-vertical-align' style='display: inline-flex;'>" +
            `${sprite("cancel-button", " height=24 width=28")}</osc-svg-icon></div></div>` +
            "<div class='ns-dialog-fixed-content'><ul class='ns-parameter-list'><os-parameter-list-view>" +
            this.items(items) +
            "</os-parameter-list-view></ul>" +
            "<div class='ns-preview-control'><div><div class='clearfix'></div><div class='ns-preview-slider-container'>" +
            "<div class='ns-preview-alpha-slider active noUi-target'><div class='noUi-base noUi-background noUi-horizontal'>" +
            "<div class='noUi-origin noUi-origin-lower' style='left: 70%;'><div class='noUi-handle noUi-handle-lower'></div></div>" +
            "</div></div></div><div class='clearfix'></div></div></div><div class='clearfix'></div>" +
            "</div></div></div></body></html>"
        );
    }

    /** A list of parameters and groups: runs of parameters are each a parameter group, as are groups. */
    items(items: Item[]): string {
        const parts: string[] = [];
        let run: Parameter[] = [];
        const driving = drivingParameters(items);
        const flush = () => {
            if (run.length) {
                parts.push(`<os-parameter-group>${this.parameters(run)}</os-parameter-group>`);
                run = [];
            }
        };
        for (const item of items) {
            if (item instanceof Group) {
                flush();
                parts.push(`<os-parameter-group>${this.group(item, driving)}</os-parameter-group>`);
            } else if (!driving.has(item.name) && !item.hints.has("ALWAYS_HIDDEN")) {
                run.push(item);
            }
        }
        flush();
        return parts.join("");
    }

    parameters(items: Parameter[]): string {
        const pieces: string[] = [];
        let index = 0;
        while (index < items.length) {
            const item = items[index]!;
            if (isButton(item) && item.hints.has("FIRST_IN_ROW")) {
                // A button which starts a row, with the buttons after it beside it (like std's mate connector's Flip
                // primary axis and Reorient secondary axis)
                let end = index + 1;
                while (end < items.length && isButton(items[end]!) && !items[end]!.hints.has("FIRST_IN_ROW")) end += 1;
                const buttons = items
                    .slice(index, end)
                    .map((button) => this.listItem(button, null, true))
                    .join("");
                pieces.push(
                    "<div class='os-parameter-list-item os-param-fill-both-columns os-param-button-row' " +
                        `style='display: flex; align-items: center; gap: 6px'>${buttons}</div>`
                );
                index = end;
                continue;
            }
            pieces.push(this.listItem(item, index + 1 < items.length ? items[index + 1]! : null));
            index += 1;
        }
        return pieces.join("");
    }

    /** A collapsible group, with its driving parameter (a checkbox) in its header, if it has one. */
    group(group: Group, drivingParameters_: Map<string, Parameter>): string {
        const drivingName = group.annotation.get("Driving Parameter");
        const driving = typeof drivingName === "string" ? drivingParameters_.get(drivingName) : undefined;
        const enabled = driving === undefined || truthy(driving.value);
        const expanded = enabled && group.annotation.get("Collapsed By Default") !== true;
        const expander =
            `<div class='node-expander-wrapper'><node-expander class='os-param-group-expander${enabled ? "" : " node-expander-disabled"}'` +
            `${enabled ? " data-toggle" : ""}>` +
            `<div class='os-center-content'>${sprite("collapsed", ` class="os-svg-icon${expanded ? " expanded" : ""}"`)}</div>` +
            "</node-expander></div>";
        let name: string;
        if (driving === undefined) {
            name = `<span class='os-param-group-name'>${htmlEscape(group.name)}</span>`;
        } else {
            name =
                `<div class='os-param-group-driving-parameter os-parameter-list-item' data-parameter-id='${attribute(driving.name)}'` +
                `${tooltip(driving)}>` +
                `${this.boolean(driving)}</div>`;
        }
        const nestedDriving = drivingParameters(group.children);
        const rows = this.subgroupRows(
            group.children.filter(
                (item) => item instanceof Group || (!nestedDriving.has(item.name) && !item.hints.has("ALWAYS_HIDDEN"))
            ),
            nestedDriving
        );
        return (
            `<div class='os-param-group-collapsible-container' data-group='${attribute(group.name)}'>` +
            `<div class='os-param-group-header' data-driving-parameter-id='${attribute(driving ? driving.name : "")}'>` +
            `${expander}${name}</div>` +
            `<div class='os-param-group-collapsible-contents${expanded ? "" : " ng-hide"}'>${rows}</div></div>`
        );
    }

    /**
     * A group's parameters and nested groups, in rows of the indent line beside them: as Onshape splits them, each
     * checkbox (and the short parameters beside it) and each nested group is a row of its own, and the last row ends
     * the line.
     */
    subgroupRows(items: Item[], drivingParameters_: Map<string, Parameter>): string {
        const rows: Item[][] = [];
        for (const item of items) {
            const previous = rows.length ? rows[rows.length - 1]![0]! : null;
            if (item instanceof Group || previous === null || previous instanceof Group) {
                rows.push([item]);
                continue;
            }
            const joinsCheckbox = isCheckbox(previous) && item.hints.has("DISPLAY_SHORT") && !item.hints.has("FIRST_IN_ROW");
            // A button (like an opposite direction button) goes beside what's before it, unless it starts a row
            const beside = isButton(item) && !item.hints.has("FIRST_IN_ROW");
            if (joinsCheckbox || beside || (!isCheckbox(item) && !isCheckbox(previous))) rows[rows.length - 1]!.push(item);
            else rows.push([item]);
        }
        return rows
            .map(
                (row, index) =>
                    "<div class='os-param-subgroup-row'>" +
                    `<div class='os-param-group-indent ${index === rows.length - 1 ? "node-indent-line-end" : "node-indent-line"}'></div>` +
                    "<os-parameter-group>" +
                    (row[0] instanceof Group ? this.group(row[0], drivingParameters_) : this.parameters(row as Parameter[])) +
                    "</os-parameter-group></div>"
            )
            .join("");
    }

    /**
     * A parameter in a list, with the classes which lay it out (as Onshape's do); `inline` for a button in a row of
     * buttons.
     */
    listItem(item: Parameter, following: Parameter | null, inline = false): string {
        const classes = ["os-parameter-list-item"];
        const hints = item.hints;
        const fillsBoth =
            ["query", "reference", "lookup", "array", "button"].includes(item.kind) ||
            (item.kind === "enum" && hints.has("HORIZONTAL_ENUM"));
        if (inline) {
            // A button in a row of buttons
        } else if (isButton(item)) {
            classes.push("os-param-fits-in-right-column");
        } else if (hints.has("DISPLAY_SHORT")) {
            classes.push("os-param-display-short");
        } else {
            const beside = following !== null && isButton(following) && !following.hints.has("FIRST_IN_ROW");
            if (!fillsBoth || beside) classes.push("os-param-fill-first-column");
            if (fillsBoth) classes.push("os-param-fill-both-columns");
        }
        if (["query", "reference", "array"].includes(item.kind)) classes.push("os-param-requires-margin");
        return (
            `<div class='${classes.join(" ")}' data-parameter-id='${attribute(item.name)}'${tooltip(item)}>` +
            `${this.parameter(item)}</div>`
        );
    }

    parameter(item: Parameter): string {
        if (item.kind === "enum" && item.enum !== null) return this.enum(item);
        if (item.kind === "boolean") return this.boolean(item);
        if (item.kind === "query" || item.kind === "reference") return this.query(item);
        if (item.kind === "lookup") return this.lookup(item);
        if (item.kind === "array") return this.array(item);
        if (item.kind === "string") {
            return (
                "<osx-string-parameter data-parameter-type='os-string-parameter'>" +
                `<span class='os-param-wrapper os-param-container' data-parameter-id='${attribute(item.name)}'>` +
                `<label class='os-param-label'>${htmlEscape(item.label)}</label>` +
                `<input type='text' class='os-param-text os-param-form-item' value='${attribute(truthy(item.value) ? item.value : "")}' data-set='${attribute(item.key)}'>` +
                "</span></osx-string-parameter>"
            );
        }
        if (["length", "angle", "integer", "real"].includes(item.kind)) return this.quantity(item);
        if (item.kind === "button") {
            // Like an array's Add button; clicking it runs editing logic, which a preview doesn't
            return (
                "<os-button-parameter data-parameter-type='os-button-parameter'>" +
                `<div class='os-param-wrapper os-param-container' data-parameter-id='${attribute(item.name)}'>` +
                `<button class='btn btn-secondary os-param-button os-no-shrink'>${htmlEscape(item.label)}</button>` +
                "</div></os-button-parameter>"
            );
        }
        return `<span class='os-param-wrapper os-param-container'><label class='os-param-label'>${htmlEscape(item.label)}</label></span>`;
    }

    label(item: Parameter): string {
        const chosen = parameterIcon(item.name, item.annotation);
        if (chosen === null) return `<label class='os-param-label'><span>${htmlEscape(item.label)}</span></label>`;
        const graphic =
            chosen in SPRITE_ICONS
                ? sprite(SPRITE_ICONS[chosen]!, " class='os-parameter-icon os-svg-icon'")
                : `<span class='os-parameter-icon os-svg-icon'>${icon(chosen)}</span>`;
        return `<label class='ns-parameter-label icon-label' title='${attribute(item.label)}'>${graphic}</label>`;
    }

    quantity(item: Parameter): string {
        const hints = item.hints;
        const readOnly = hints.has("READ_ONLY");
        const tolerant = hints.has("CAN_BE_TOLERANT");
        const expander = tolerant
            ? `<node-expander class='node-expander-disabled pe-none'><div class='os-center-content'>${sprite("collapsed", " class=os-svg-icon")}</div></node-expander>`
            : "";
        // Short parameters share a row, without labels
        const label = hints.has("DISPLAY_SHORT") ? "" : this.label(item);
        const toggle = tolerant
            ? `<button class='parameter-state-toggle is-button pe-auto'>${sprite("hole-tolerance-precision", " class=os-svg-icon")}</button>`
            : "";
        return (
            "<os-quantity-parameter data-parameter-type='os-quantity-parameter'>" +
            `<div class='os-param-wrapper os-param-container${readOnly ? " os-param-readonly" : ""}' data-parameter-id='${attribute(item.name)}'>` +
            `${expander}${label}<div class='quantity-autocomplete-holder dropdown'>` +
            `<input class='os-param-number dropdown-source os-param-form-item' type='text' value='${attribute(truthy(item.value) ? item.value : "")}'` +
            `${readOnly ? " readonly" : ` data-set='${attribute(item.key)}'`}>` +
            `</div>${toggle}</div></os-quantity-parameter>`
        );
    }

    boolean(item: Parameter): string {
        const on = truthy(item.value);
        const toggle = setting(item.key, on ? "false" : "true");
        const hints = item.hints;
        const button = Object.keys(BUTTONS).find((hint) => hints.has(hint));
        if (button !== undefined) {
            return (
                "<osx-boolean-parameter data-parameter-type='os-boolean-parameter'>" +
                `<div class='os-param-wrapper os-param-container' data-parameter-id='${attribute(item.name)}'>` +
                "<div class='os-inline-icon-button-wrapper'><osc-svg-icon class='os-param-icon-button os-inline-icon-button'" +
                ` style='display: inline-flex;' title='${attribute(item.label)}'${toggle}>${sprite(BUTTONS[button]!, " height=100% width=100%")}` +
                "</osc-svg-icon></div></div></osx-boolean-parameter>"
            );
        }
        return (
            "<osx-boolean-parameter data-parameter-type='os-boolean-parameter'>" +
            `<div class='os-param-wrapper os-param-container' data-parameter-id='${attribute(item.name)}'>` +
            `<label class='os-param-checkbox'${toggle}>` +
            `<input type='checkbox' class='os-param-checkbox-input' data-parameter-value='${on ? "true" : "false"}'${on ? " checked" : ""}>` +
            `<span class='os-checkbox-indicator'></span><span class='os-param-checkbox-label'>${htmlEscape(item.label)}</span>` +
            "</label></div></osx-boolean-parameter>"
        );
    }

    enum(item: Parameter): string {
        const names = item.enum!.values;
        const hints = item.hints;
        if (hints.has("MATE_CONNECTOR_AXIS_TYPE")) {
            // A button which steps through the values
            const values = [...names.keys()];
            const index = values.indexOf(item.value as string);
            const following = index >= 0 ? values[(index + 1) % values.length] : values[0];
            return (
                "<os-enum-parameter data-parameter-type='os-enum-parameter'>" +
                `<div class='os-param-container os-row' data-parameter-id='${attribute(item.name)}' title='${attribute(item.label)}'` +
                `${setting(item.key, following)}>${sprite(BUTTONS.MATE_CONNECTOR_AXIS_TYPE!, ' class="os-param-icon-button ns-dialog-button-rotatexy os-svg-icon"')}` +
                "</div></os-enum-parameter>"
            );
        }
        if (hints.has("HORIZONTAL_ENUM")) {
            const options = [...names]
                .map(
                    ([value, name]) =>
                        `<div class='option${value === item.value ? " os-active" : ""} os-param-form-item' data-enum-param-value='${attribute(value)}'` +
                        `${setting(item.key, value)}><span>${htmlEscape(name)}</span></div>`
                )
                .join("");
            return (
                "<os-enum-parameter data-parameter-type='os-enum-parameter'>" +
                `<span class='os-param-wrapper os-param-container' data-parameter-id='${attribute(item.name)}'>` +
                `<div class='os-param-tabs'>${options}</div></span></os-enum-parameter>`
            );
        }
        const label = hints.has("SHOW_LABEL") ? this.label(item) : "";
        const options: [string, string][] = [...names].map(([value, name]) => [name, setting(item.key, value)]);
        const selected = names.get(item.value as string) ?? (truthy(item.value) ? (item.value as string) : "");
        const select = this.select(item.name, selected, options, "select-input ");
        return (
            "<os-enum-parameter data-parameter-type='os-enum-parameter'><span class='os-param-wrapper os-param-select'>" +
            `${label}<div class='select-container-wrapper'>${select}</div></span></os-enum-parameter>`
        );
    }

    /** A dropdown, showing `selected`, with `options` (each its text and the attributes setting it). */
    select(name: string, selected: string, options: [string, string][], classes = ""): string {
        const rows = options.map(([label, attributes]) => `<div class='os-select-choices-row'${attributes}>${htmlEscape(label)}</div>`).join("");
        return (
            `<div class='${classes}os-select-container os-select-bootstrap dropdown' data-parameter-id='${attribute(name)}'>` +
            "<div class='os-select-match'><span class='btn btn-secondary form-control os-select-toggle' style='outline: 0;'>" +
            `<span class='os-select-match-text float-start'><span>${htmlEscape(selected)}</span></span><i class='caret float-end'></i>` +
            "</span></div>" +
            "<span class='os-spinner-small os-spinner-spinning ng-hide'></span>" +
            "<input type='search' class='form-control os-select-search ng-hide'>" +
            "<ul class='os-select-choices os-select-choices-content os-select-dropdown dropdown-menu ng-hide'>" +
            `<li class='os-select-choices-group'>${rows}</li></ul>` +
            // Onshape's hidden parts, which affect the layout
            "<div class='os-select-no-choice'></div><os-select-single></os-select-single>" +
            "<input class='os-select-focusser os-select-offscreen' type='text' tabindex='-1'></div>"
        );
    }

    /**
     * A lookup table: a dropdown for each level. Choosing a value keeps the levels above it, and takes the defaults
     * below.
     */
    lookup(item: Parameter): string {
        const rows = item.levels.map(([level, choice, choices], index) => {
            const above = item.levels.slice(0, index).map(([, chosen]) => chosen);
            const options: [string, string][] = choices.map((option) => [option, setting(item.key, [...above, option].join(" > "))]);
            return (
                "<tr class='os-param-lookup-table-selector-container'>" +
                `<td class='os-param-table-label'><span>${htmlEscape(level)}</span></td>` +
                `<td class='os-param-table-value'><div class='os-param-lookup-table-selector'>${this.select(level, choice, options)}</div></td></tr>`
            );
        });
        return (
            "<os-lookup-table-parameter data-parameter-type='os-lookup-table-parameter'>" +
            `<table class='os-param-lookup-table' data-parameter-id='${attribute(item.name)}'><tbody>${rows.join("")}</tbody></table>` +
            "</os-lookup-table-parameter>"
        );
    }

    query(item: Parameter): string {
        const focus = !this.focused;
        this.focused = true;
        const side = allowsMateConnectors(pyStr(item.annotation.get(FILTER_TEXT, "")))
            ? "<osc-svg-icon class='query-side-button' style='display: inline-flex;' title='Create mate connector'>" +
              `${sprite("mate-connector-button", " height=20 width=20")}</osc-svg-icon>`
            : "";
        return (
            "<os-query-list-parameter data-parameter-type='os-query-list-parameter'>" +
            `<div class='os-param-wrapper os-param-query-list-container os-param-container' data-parameter-id='${attribute(item.name)}'>` +
            "<div class='os-row os-grow'>" +
            `<div class='os-param-query-list os-param-selection-list os-grow os-param-query-list-resize${focus ? " os-param-query-list-focus" : ""}'>` +
            "<div class='slimScrollDiv' style='position: relative; overflow: hidden; width: auto;'>" +
            "<div class='os-param-query-list-scroll-box' style='overflow: hidden; width: calc(100% + 20px); padding-right: 20px; height: auto; min-height: auto;'>" +
            `<div class='os-param-query-list-header'><label class='os-param-query-list-label os-grow'>${htmlEscape(item.label)}</label></div>` +
            "<ul class='os-param-list-container'></ul></div></div></div>" +
            `${side}</div></div></os-query-list-parameter>`
        );
    }

    /**
     * An array parameter: its items, each under a header labeled by its "Item label template", and a button to add
     * one.
     */
    array(array: Parameter): string {
        const template = array.annotation.get("Item label template");
        const entries = array.items.map((children, index) => {
            // As the dialog shows them: an enum by its name
            const values = new Map<string, string>();
            for (const child of children) {
                if (child instanceof Parameter) {
                    const shown = child.enum !== null ? (child.enum.values.get(child.value as string) ?? child.value) : child.value;
                    values.set(child.name, shown === undefined || shown === null ? "" : text(shown));
                }
            }
            const label =
                typeof template === "string" ? template.replace(/#(\w+)/g, (whole, name: string) => values.get(name) ?? whole).trim() : "";
            return this.arrayItem(array, index, label || `${itemName(array)} ${index + 1}`, this.items(children));
        });
        return this.arrayList(array, entries.join(""), array.count + 1);
    }

    /** An array's item, under a header with its label. */
    arrayItem(array: Parameter, index: number | string, label: string, contents: string): string {
        return (
            `<li class='os-param-array-item' data-parent-parameter-id='${attribute(array.name)}'>` +
            "<div class='os-param-selection-list-entry'>" +
            "<node-expander class='os-param-array-item-expander hidden-on-init visible' data-toggle>" +
            `<div class='os-center-content'>${sprite("collapsed", ' class="os-svg-icon expanded"')}</div></node-expander>` +
            `<span class='os-param-query-list-entry-text os-param-array-item-title'>${htmlEscape(label)}</span>` +
            `<span class='os-param-selection-list-entry-delete' data-remove='${attribute(array.key)}' data-index='${index}'>&times;</span></div>` +
            `<div class='os-param-array-item-contents'><os-parameter-list-view>${contents}</os-parameter-list-view></div></li>`
        );
    }

    /** An array's items under its label, and a button which adds one, making it `next` long. */
    arrayList(array: Parameter, entries: string, next: number | string): string {
        return (
            "<os-array-parameter data-parameter-type='os-array-parameter'>" +
            `<div class='os-param-array os-param-container os-param-query-list-resize os-param-selection-list' data-parameter-id='${attribute(array.name)}'>` +
            "<div class='os-param-query-list-scroll-box os-param-array-list' style='overflow: hidden; width: calc(100% + 20px); padding-right: 20px; height: auto; min-height: auto;'>" +
            "<div class='os-param-query-list-header'>" +
            `<label class='os-param-query-list-label os-grow os-param-query-list-small-label'>${htmlEscape(array.label)}</label>` +
            `<button class='os-param-query-list-reorder-button'>${sprite("reorder-items-button", " class=os-svg-icon")}</button>` +
            `<button class='os-param-array-clear-button'${setting(array.key, 0)}><small>CLEAR</small></button></div>` +
            `<ul class='os-param-list-container'>${entries}</ul>` +
            `<button class='btn btn-secondary os-param-button os-param-array-add-button os-no-shrink'${setting(array.key, next)}>` +
            `Add ${htmlEscape(pyStr(array.annotation.get("Item name", "item")))}</button></div></div></os-array-parameter>`
        );
    }
}

/** What an array calls an item with no label of its own, before its number. */
export function itemName(array: Parameter): string {
    return capitalize(pyStr(array.annotation.get("Item name", "item")));
}

// Rendering a feature

export interface RenderInfo {
    /** The keys of the parameters any condition reads (wherever it is) */
    conditions: Set<string>;
    /** Every parameter declared (shown or not), by key */
    parameters: Map<string, Parameter>;
}

export interface RenderOptions {
    /** Onshape's `dark` or `light` theme */
    theme?: string;
    /** Unsaved contents of files, by resolved path */
    sources?: Sources;
    /** Filled in with what conditions read, and every parameter */
    info?: Partial<RenderInfo>;
    /** Runs "Set By" functions (see set-by.ts): by default, the evaluator, reading the project's files */
    setBy?: SetByLoader;
}

/** The HTML of a feature's dialog, and any warnings. */
export function renderFeature(
    project: Project,
    stdDir: string,
    path: string,
    featureName: string | null,
    overrides: Overrides,
    options: RenderOptions = {}
): [string, string[]] {
    const [declarations, feature, name] = loadFeature(project, stdDir, path, featureName, options.sources);
    const builder = new DialogBuilder(declarations, overrides);
    const setByWarnings: string[] = [];
    const setBy = options.setBy ?? evaluatorSetBy(project.files);
    builder.afterDeclaring = (built) => setByWarnings.push(...applySetBy(path, built, overrides, setBy));
    const items = builder.build(feature);
    if (options.info !== undefined) {
        options.info.conditions = builder.conditionKeys;
        options.info.parameters = builder.parameters;
    }
    const title = featureTitle(builder.evaluator, feature, name);
    const unused = [...overrides.keys()].filter((key) => !builder.keys.has(key)).sort();
    const warnings = [
        ...builder.warnings,
        ...setByWarnings,
        ...unused.map((key) =>
            builder.allKeys.has(key)
                ? `${key} isn't shown, so --set ${key} did nothing.`
                : `${key} isn't a parameter, so --set ${key} did nothing.`
        )
    ];
    return [new Renderer(options.theme ?? "dark").page(title, items), warnings];
}

/**
 * Sets the parameters a "Set By" annotation names a function for, as editing logic would (see set-by.ts), and returns
 * warnings for those it couldn't.
 */
export function applySetBy(path: string, builder: DialogBuilder, overrides: Overrides, loader?: SetByLoader): string[] {
    if (![...builder.parameters.values()].some((parameter) => parameter.annotation.has("Set By"))) return [];
    return new SetBy(path, builder, loader).apply(overrides);
}

/** The declarations a feature's file sees, the feature (the file's only one, or `featureName`), and its name. */
export function loadFeature(
    project: Project,
    stdDir: string,
    path: string,
    featureName: string | null,
    sources?: Sources
): [Declarations, Feature, string] {
    const files = project.files;
    const declarations = loadDeclarations(project, stdDir, path, sources);
    const resolved = files.resolve(path);
    const parsed = parseFile(files, resolved, sources?.get(resolved));
    const fileName = resolved.slice(resolved.lastIndexOf("/") + 1);
    if (parsed === null) throw new UiError(`Couldn't read ${path}.`);
    const own = parsed.declarations;
    if (!own.features.size) throw new UiError(`${fileName} doesn't define a feature.`);
    if (featureName === null) {
        if (own.features.size > 1) {
            throw new UiError(`${fileName} defines ${[...own.features.keys()].join(", ")}; choose one with --feature.`);
        }
        featureName = own.features.keys().next().value!;
    }
    const feature = own.features.get(featureName);
    if (feature === undefined) throw new UiError(`${fileName} doesn't define ${featureName}.`);
    return [declarations, declarations.features.get(featureName) ?? feature, featureName];
}

/** The title of a new feature's dialog: its Feature Type Name, numbered as Onshape numbers a new feature. */
export function featureTitle(evaluator: Evaluator, feature: Feature, featureName: string): string {
    const annotation = feature.annotation ? evaluator.value(feature.annotation, new Map()) : new PyMap();
    const title = annotation instanceof PyMap ? annotation.get("Feature Type Name", featureName) : featureName;
    return `${pyStr(title)} 1`;
}
