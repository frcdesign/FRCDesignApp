/**
 * The strings FeatureScript shows its users: its dialog's, and its messages.
 *
 * Found in the source, not by running it. A string built with `~` is read as its text, with what's put in it in angle
 * brackets: `"The " ~ stock.name ~ " has no length."` is `The <name> has no length.`
 */

import { callArguments, functionNode, mapEntries, predicateNode, type Project } from "./project.ts";
import type { AstNode } from "./parser.ts";
import type { Module } from "./module.ts";
import type { Token } from "./scanner.ts";
import type { Declaration } from "./symbol-index.ts";

/** Annotation keys whose values are shown, by what they're called in `fs strings` */
export const ANNOTATION_KEYS: Record<string, string> = {
    '"Feature Type Name"': "feature name",
    '"Feature Type Description"': "feature description",
    '"Feature Name Template"': "feature name template",
    '"Name"': "name",
    '"Description"': "description",
    '"Group Name"': "group",
    '"Item name"': "array item name",
    '"Item label template"': "array item label",
    '"Column Name"': "column name"
};

/** Lookup table levels' names (in generated tables) */
const TABLE_KEY = '"displayName"';

export type MessageKind = "error" | "warning" | "info";

/** Std's functions whose arguments are shown: the argument's index, and what it's shown as */
const STD_MESSAGES: Record<string, [number, MessageKind]> = {
    regenError: [0, "error"],
    reportFeatureWarning: [2, "warning"],
    reportFeatureInfo: [2, "info"],
    reportFeatureError: [2, "error"],
    verifyNonemptyQuery: [3, "error"],
    verifyNonemptyArray: [3, "error"],
    verify: [1, "error"]
};

/** Functions which write a value out, by the argument which is the value: it's what a message is said to hold */
const FORMATTERS: Record<string, number> = {
    makeValueString: 1,
    lengthString: 1,
    shaftLengthString: 1,
    toString: 0,
    roundToPrecision: 0,
    abs: 0,
    size: 0
};

/** Text, a value put in it (by name), or alternatives */
export type Piece = string | { value: string } | { either: Piece[][] };

export interface UserString {
    /** The token to show it at: its annotation key, or the call showing it */
    token: Token;
    kind: string;
    /** The expression's tokens */
    tokens: Token[];
}

/** The strings a module's annotations, messages and lookup tables show, in order. Lookup table levels are listed once each. */
export function userStrings(project: Project, module: Module): UserString[] {
    const tokens = module.index.tokens;
    const messages = messageFunctions(project);
    const found: UserString[] = [];
    const levels = new Set<string>();
    tokens.forEach((token, index) => {
        const following = tokens[index + 1];
        if (following === undefined) return;
        if (token.kind === "string" && following.value === ":") {
            const expression = expressionFrom(tokens, index + 2);
            if (!expression.length) return;
            if (token.value === TABLE_KEY) {
                const text = expression.map((each) => each.value).join(" ");
                if (levels.has(text)) return;
                levels.add(text);
                found.push({ token, kind: "lookup table level", tokens: expression });
            } else if (Object.hasOwn(ANNOTATION_KEYS, token.value)) {
                let kind = ANNOTATION_KEYS[token.value]!;
                if (kind === "name" && annotatesEnumValue(tokens, index)) kind = "enum value";
                found.push({ token, kind, tokens: expression });
            }
        } else if (token.kind === "identifier" && following.value === "(" && messages.has(token.value)) {
            // Not where it's declared
            if (index > 0 && ["function", "."].includes(tokens[index - 1]!.value)) return;
            const [argument, kind] = messages.get(token.value)!;
            const expression = callArguments(tokens, index + 1)[argument];
            if (expression?.length) found.push({ token, kind, tokens: expression });
        }
    });
    return found;
}

const messageCache = new WeakMap<Project, [Module[], Map<string, [number, MessageKind]>]>();

/** Every function showing one of its arguments: std's, and the project's which pass theirs on to one. */
function messageFunctions(project: Project): Map<string, [number, MessageKind]> {
    const modules = project.modules();
    const cached = messageCache.get(project);
    if (cached && cached[0].length === modules.length && cached[0].every((each, index) => each === modules[index])) {
        return cached[1];
    }
    const found = new Map<string, [number, MessageKind]>(Object.entries(STD_MESSAGES));
    for (let before = 0; before !== found.size; ) {
        before = found.size;
        for (const module of modules) {
            const tokens = module.index.tokens;
            tokens.forEach((token, index) => {
                const message = tokens[index + 1]?.value === "(" ? found.get(token.value) : undefined;
                if (message === undefined || tokens[index - 1]?.value === "function") return;
                const argument = callArguments(tokens, index + 1)[message[0]];
                if (argument?.length !== 1) return;
                const parameter = module.index.declarationForToken(argument[0]!);
                if (parameter?.kind !== "parameter") return;
                const owner = module.parsed.nodes.find(
                    (node) => node.type === "FunctionDeclaration" && node.start === parameter.scopeStart
                );
                if (!owner?.name || found.has(owner.name)) return;
                const position = parametersOf(module, owner).indexOf(parameter.name);
                found.set(owner.name, [position, message[1]]);
            });
        }
    }
    messageCache.set(project, [modules, found]);
    return found;
}

function parametersOf(module: Module, node: AstNode): string[] {
    return module.index.declarations
        .filter((declaration) => declaration.kind === "parameter" && declaration.scopeStart === node.start)
        .sort((a, b) => a.token.offset - b.token.offset)
        .map((declaration) => declaration.name);
}

/** Whether the annotation map with the key at `tokens[key]` is on an enum's value (a name followed by `,` or `}`). */
function annotatesEnumValue(tokens: Token[], key: number): boolean {
    const close = closing(tokens, key);
    const [name, after] = [tokens[close + 1], tokens[close + 2]];
    return name?.kind === "identifier" && (after?.value === "," || after?.value === "}");
}

const OPENERS = new Set(["(", "[", "{", "?["]);
const CLOSERS = new Set([")", "]", "}"]);

/** The index of the bracket closing the region `tokens[start]` is in. */
function closing(tokens: Token[], start: number): number {
    let depth = 0;
    for (let index = start; index < tokens.length; index++) {
        const { value } = tokens[index]!;
        if (OPENERS.has(value)) depth++;
        else if (CLOSERS.has(value) && depth-- === 0) return index;
    }
    return tokens.length;
}

/** The tokens from `tokens[start]` up to a `,`, `;` or closing bracket outside brackets. */
function expressionFrom(tokens: Token[], start: number): Token[] {
    let depth = 0;
    let index = start;
    for (; index < tokens.length; index++) {
        const { value } = tokens[index]!;
        if (OPENERS.has(value)) depth++;
        else if (CLOSERS.has(value)) {
            if (depth-- === 0) break;
        } else if (depth === 0 && (value === "," || value === ";")) break;
    }
    return tokens.slice(start, index);
}

/** Splits tokens at each `separator` outside brackets. */
function split(tokens: Token[], separator: string): Token[][] {
    const parts: Token[][] = [[]];
    let depth = 0;
    for (const token of tokens) {
        if (OPENERS.has(token.value)) depth++;
        else if (CLOSERS.has(token.value)) depth--;
        if (depth === 0 && token.value === separator) parts.push([]);
        else parts.at(-1)!.push(token);
    }
    return parts;
}

// Reading an expression

/** Reads string expressions, noting each literal it reads. */
export class Reader {
    /** The string literals read so far */
    readonly read = new Set<Token>();

    constructor(private project: Project) {}

    /** An expression's text. `given` is the text of the enclosing function's parameters, where it's known. */
    pieces(module: Module, tokens: Token[], given: Map<string, Piece[]> = new Map(), depth = 0): Piece[] {
        while (tokens[0]?.value === "(" && closing(tokens, 1) === tokens.length - 1) tokens = tokens.slice(1, -1);
        if (!tokens.length || depth > 8) return [{ value: valueName(tokens) }];
        const inner = (part: Token[]): Piece[] => this.pieces(module, part, given, depth + 1);

        const [condition, ...rest] = split(tokens, "?");
        if (rest.length && condition!.length) {
            // The first `:` outside brackets which isn't a ternary's in between
            const branches = tokens.slice(condition!.length + 1);
            const colon = ternaryColon(branches);
            if (colon > 0) return either([inner(branches.slice(0, colon)), inner(branches.slice(colon + 1))]);
        }
        const parts = split(tokens, "~");
        if (parts.length > 1) return joined(parts.flatMap(inner));

        const first = tokens[0]!;
        if (tokens.length === 1) {
            if (first.kind === "string") {
                this.read.add(first);
                return [unquoted(first)];
            }
            if (first.kind === "number") return [first.value];
            const parameter = given.get(first.value);
            if (parameter) return parameter;
            return this.constant(module, first, depth) ?? [{ value: valueName(tokens) }];
        }
        if (first.value === "switch") {
            const body = tokens.findIndex((token) => token.value === "{");
            const cases = body < 0 ? [] : mapEntries(tokens.slice(body)).map((entry) => split(entry, ":").at(-1)!);
            const read = cases.map(inner);
            if (read.length && read.every((each) => each.some((piece) => typeof piece === "string"))) return either(read);
        }
        if (first.kind === "identifier" && tokens[1]!.value === "(" && closing(tokens, 2) === tokens.length - 1) {
            const returned = this.returned(module, first, callArguments(tokens, 1).map(inner), depth);
            if (returned) return returned;
        }
        return [{ value: valueName(tokens) }];
    }

    /** The text of a constant, if it's a string's. */
    private constant(module: Module, token: Token, depth: number): Piece[] | undefined {
        for (const [owner, declaration] of this.project.definitions(module, token.offset)) {
            const tokens = owner.index.tokens;
            const at = tokens.indexOf(declaration.token);
            if (tokens[at - 1]?.value !== "const" || tokens[at + 1]?.value !== "=") continue;
            const pieces = this.unread(() => this.pieces(owner, expressionFrom(tokens, at + 2), new Map(), depth + 1));
            if (pieces) return pieces;
        }
        return undefined;
    }

    /** What a function of the project's returns, if it's a message (or part of one) rather than a value. */
    private returned(module: Module, name: Token, args: Piece[][], depth: number): Piece[] | undefined {
        if (Object.hasOwn(FORMATTERS, name.value)) return undefined;
        for (const [owner, declaration] of this.project.definitions(module, name.offset)) {
            const node = declaration.kind === "function" ? functionNode(owner, declaration) : null;
            if (node === null) continue;
            const given = new Map(parametersOf(owner, node).map((parameter, index) => [parameter, args[index] ?? []]));
            const pieces = this.unread(() => {
                const tokens = owner.index.tokens;
                const returns = tokens.flatMap((token, index) =>
                    token.value === "return" && node.start <= token.offset && token.offset < node.end
                        ? [this.pieces(owner, expressionFrom(tokens, index + 1), given, depth + 1)]
                        : []
                );
                return returns.length ? either(returns) : [];
            });
            if (pieces && variants(pieces).some((text) => /[a-z].* /i.test(text.replace(/<[^>]*>/g, "")))) return pieces;
        }
        return undefined;
    }

    /** What `read` answers, unless it has no text, in which case nothing's noted as read. */
    private unread(read: () => Piece[]): Piece[] | undefined {
        const before = new Set(this.read);
        const pieces = read();
        if (hasText(pieces)) return pieces;
        for (const token of this.read) if (!before.has(token)) this.read.delete(token);
        return undefined;
    }
}

function ternaryColon(tokens: Token[]): number {
    let depth = 0;
    let nested = 0;
    for (const [index, { value }] of tokens.entries()) {
        if (OPENERS.has(value)) depth++;
        else if (CLOSERS.has(value)) depth--;
        else if (depth === 0 && value === "?") nested++;
        else if (depth === 0 && value === ":" && nested-- === 0) return index;
    }
    return -1;
}

function unquoted(token: Token): string {
    return token.value.slice(1, -1).replace(/\\(.)/g, (_, escaped: string) => (escaped === "n" ? "\n" : escaped));
}

const UNITS = new Set(["inch", "foot", "meter", "centimeter", "millimeter", "degree", "radian"]);

/** What to call a value: `definition.boltCount` is "bolt count", and `makeValueString(units, offset)` is "offset". */
function valueName(tokens: Token[]): string {
    const operands = ["+", "-", "*", "/"]
        .reduce((parts, operator) => parts.flatMap((part) => split(part, operator)), [tokens])
        .filter((part) => part.length && part[0]!.kind !== "number" && !UNITS.has(part[0]!.value));
    const operand = operands[0];
    if (operands.length !== 1 || operand?.[0]!.kind !== "identifier") return "value";
    let last = 0;
    while (operand[last + 1]?.value === "." && operand[last + 2]?.kind === "identifier") last += 2;
    const name = operand[last]!.value;
    if (operand[last + 1]?.value === "(") {
        const value = callArguments(operand, last + 1)[FORMATTERS[name] ?? -1];
        if (value?.length) return valueName(value);
        // A calculation (`norm(...)`), not something with a name (`getBeltTypeName(...)`)
        if (!/[A-Z]/.test(name)) return "value";
    }
    return name
        .replace(/^(?:get|make)(?=[A-Z])/, "")
        .replace(/(?<=[a-z])(?:String|Text)$/, "")
        .replace(/_/g, " ")
        .replace(/(?<=[a-z0-9])(?=[A-Z])/g, " ")
        .toLowerCase();
}

/** Alternatives, or the one thing they all are. */
function either(options: Piece[][]): Piece[] {
    const flat = options.flatMap((option) =>
        option.length === 1 && typeof option[0] === "object" && "either" in option[0] ? option[0].either : [option]
    );
    const unique = [...new Map(flat.map((option) => [pieceText(option), option])).values()];
    return unique.length === 1 ? unique[0]! : [{ either: unique }];
}

function joined(pieces: Piece[]): Piece[] {
    const result: Piece[] = [];
    for (const piece of pieces) {
        if (typeof piece === "string" && typeof result.at(-1) === "string") result.push((result.pop() as string) + piece);
        else result.push(piece);
    }
    return result;
}

/** Whether pieces have any text of their own, not just values. */
export function hasText(pieces: Piece[]): boolean {
    return pieces.some((piece) =>
        typeof piece === "string" ? /[a-z]/i.test(piece) : "either" in piece && piece.either.some(hasText)
    );
}

/** Pieces as one readable string: `The <name> is too <long|short>. [Text only there sometimes.]` */
export function pieceText(pieces: Piece[]): string {
    return pieces
        .map((piece) => {
            if (typeof piece === "string") return piece;
            if ("value" in piece) return `<${piece.value}>`;
            const texts = piece.either.map(pieceText);
            if (texts.length === 2 && texts.includes("")) {
                // Only there sometimes
                return texts.join("").replace(/^(\s*)(.*?)(\s*)$/s, "$1[$2]$3");
            }
            return `<${piece.either.map((option) => pieceText(option).replace(/^<([^<>]*)>$/, "$1")).join("|")}>`;
        })
        .join("");
}

/** Pieces as every string they can be, with alternatives spelled out (up to a limit), and values as `<name>`. */
export function variants(pieces: Piece[]): string[] {
    let texts = [""];
    for (const piece of pieces) {
        const options =
            typeof piece === "string" ? [piece] : "value" in piece ? [`<${piece.value}>`] : piece.either.flatMap(variants);
        texts = texts.flatMap((text) => options.map((option) => text + option)).slice(0, 16);
    }
    return texts;
}

/** Pieces as the messages they can be: a choice between whole messages is several, and one within a message is `<a|b>`. */
export function messageTexts(pieces: Piece[]): string[] {
    const only = pieces.length === 1 ? pieces[0]! : undefined;
    if (typeof only !== "object" || !("either" in only)) return [pieceText(pieces)];
    const texts = only.either.flatMap(messageTexts);
    // A period added only where there isn't one is always there
    return texts.filter((text) => !texts.includes(`${text}.`));
}

// A feature's strings

export interface DialogItem {
    type: "parameter" | "group";
    label: string;
    /** The parameter's name */
    name?: string;
    description?: string;
    /** An array parameter's item's name and label */
    item?: string;
    column?: string;
    /** An enum's options, or a lookup table's levels */
    options: string[];
    children: DialogItem[];
}

export interface Message {
    module: Module;
    /** "message" where what shows it isn't plain from the code (a map's `message`, a variable built in steps) */
    kind: MessageKind | "message";
    /** The token to show it at */
    token: Token;
    pieces: Piece[];
    /** Each message it can be */
    texts: string[];
    /** Std's own message, not ours */
    std: boolean;
}

export interface FeatureStrings {
    name: string;
    description?: string;
    template?: string;
    dialog: DialogItem[];
    messages: Message[];
}

/** Part of a module, by its offsets */
interface Region {
    start: number;
    end: number;
}

export const EVERYTHING: Region = { start: 0, end: Infinity };

export class FeatureReader {
    private references = new Map<Declaration, [Module, Declaration, AstNode][]>();
    private stringsByModule = new Map<Module, UserString[]>();

    /** @param stdMessages Each `ErrorStringEnum` value's message */
    constructor(
        private project: Project,
        private stdMessages = new Map<string, string>()
    ) {}

    feature(module: Module, feature: AstNode, annotation: AstNode, precondition: AstNode | null): FeatureStrings {
        const entries = this.annotation(module, annotation);
        const text = (key: string): string | undefined => {
            const value = entries.get(key);
            return value && this.text(module, value);
        };
        return {
            name: text("Feature Type Name") ?? feature.name ?? "",
            description: text("Feature Type Description"),
            template: text("Feature Name Template"),
            dialog: precondition ? merged(this.walk(module, precondition.start, precondition.end)) : [],
            messages: this.messages(module, feature)
        };
    }

    private text(module: Module, tokens: Token[], given?: Map<string, Piece[]>): string {
        return pieceText(new Reader(this.project).pieces(module, tokens, given));
    }

    /** An annotation map's values, by key. */
    private annotation(module: Module, node: Region): Map<string, Token[]> {
        const tokens = module.index.tokens.filter((token) => node.start <= token.offset && token.offset < node.end);
        const open = tokens.findIndex((token) => token.value === "{");
        const entries = mapEntries(tokens.slice(open));
        return new Map(entries.filter((entry) => entry[0]!.kind === "string").map((entry) => [unquoted(entry[0]!), entry.slice(2)]));
    }

    // The dialog

    /**
     * The parameters and groups a precondition or predicate declares, in order. `given` is what a predicate's
     * parameters are called with, and `inside` the predicates being walked.
     */
    private walk(
        module: Module,
        start: number,
        end: number,
        given = new Map<string, Piece[]>(),
        inside = new Set<Declaration>()
    ): DialogItem[] {
        const tokens = module.index.tokens;
        const items: DialogItem[] = [];
        for (let index = tokens.findIndex((token) => token.offset >= start); index < tokens.length; index++) {
            const token = tokens[index]!;
            if (token.offset >= end) break;
            const next = tokens[index + 1]?.value;
            if (token.value === "annotation" && next === "{") {
                const close = closing(tokens, index + 2);
                const entries = this.annotation(module, { start: tokens[index + 1]!.offset, end: tokens[close]!.end });
                const after = close + 1;
                const group = entries.get("Group Name");
                if (group && tokens[after]?.value === "{") {
                    const blockEnd = closing(tokens, after + 1);
                    items.push({
                        type: "group",
                        label: this.text(module, group, given),
                        options: [],
                        children: this.walk(module, tokens[after]!.end, tokens[blockEnd]!.offset, given, inside)
                    });
                    index = blockEnd;
                    continue;
                }
                const item = this.parameter(module, entries, tokens, after, given);
                if (item) items.push(item);
                // On to what follows the declaration
                index = after;
                while (index < tokens.length && tokens[index]!.value !== ";") index++;
            } else if (token.value === "for" && next === "(") {
                // An array parameter's items: `for (var item in definition.items)`
                const close = closing(tokens, index + 2);
                const array = tokens[close - 1]!.value;
                const open = close + 1;
                const blockEnd = closing(tokens, open + 1);
                const children = this.walk(module, tokens[open]!.end, tokens[blockEnd]!.offset, given, inside);
                const owner = items.findLast((item) => item.name === array);
                (owner?.children ?? items).push(...children);
                index = blockEnd;
            } else if (token.kind === "identifier" && next === "(") {
                for (const [owner, declaration] of this.project.definitions(module, token.offset)) {
                    if (declaration.kind !== "predicate" || inside.has(declaration)) continue;
                    const node = predicateNode(owner, declaration);
                    if (!node) continue;
                    const reader = new Reader(this.project);
                    const args = callArguments(tokens, index + 1).map((arg) => reader.pieces(module, arg, given));
                    const named = parametersOf(owner, node).map((name, at): [string, Piece[]] => [name, args[at] ?? []]);
                    items.push(...this.walk(owner, node.start, node.end, new Map(named), new Set([...inside, declaration])));
                }
            }
        }
        return items;
    }

    /** The parameter an annotation is on, declared from `tokens[at]`; none when it's hidden, so its strings never show. */
    private parameter(
        module: Module,
        entries: Map<string, Token[]>,
        tokens: Token[],
        at: number,
        given: Map<string, Piece[]>
    ): DialogItem | undefined {
        const hints = entries.get("UIHint") ?? [];
        if (!entries.has("Name") || hints.some((token) => /^"?ALWAYS_HIDDEN"?$/.test(token.value))) return undefined;
        const text = (key: string): string | undefined => {
            const value = entries.get(key);
            return value && this.text(module, value, given);
        };
        const declared = expressionFrom(tokens, at);
        const dot = declared.findIndex((token) => token.value === ".");
        const is = declared.findIndex((token) => token.value === "is");
        const item = [text("Item name"), text("Item label template")].filter((each) => each !== undefined);
        const options = is < 0 ? [] : this.enumOptions(module, declared[is + 1]!);
        return {
            type: "parameter",
            label: text("Name")!,
            name: declared[dot + 1]?.value,
            description: text("Description"),
            item: item.length ? item.join(", ") : undefined,
            column: text("Column Name"),
            options: options.length ? options : this.tableLevels(module, entries.get("Lookup Table")),
            children: []
        };
    }

    private enumOptions(module: Module, type: Token): string[] {
        for (const [owner, declaration] of this.project.definitions(module, type.offset)) {
            if (declaration.kind !== "enum") continue;
            const node = owner.parsed.nodes.find(
                (each) => each.type === "EnumDeclaration" && each.start <= declaration.token.offset && declaration.token.offset < each.end
            );
            if (!node) continue;
            return this.strings(owner)
                .filter((string) => string.kind === "enum value" && node.start <= string.token.offset && string.token.offset < node.end)
                .map((string) => this.text(owner, string.tokens));
        }
        return [];
    }

    private tableLevels(module: Module, table: Token[] | undefined): string[] {
        if (table?.length !== 1) return [];
        const levels = new Set<string>();
        const seen = new Set<Declaration>();
        const visit = (from: Module, token: Token): void => {
            for (const [owner, declaration] of this.project.definitions(from, token.offset)) {
                if (declaration.kind !== "variable" || !owner.isTopLevel(declaration) || seen.has(declaration)) continue;
                seen.add(declaration);
                const tokens = owner.index.tokens;
                const value = expressionFrom(tokens, tokens.indexOf(declaration.token) + 2);
                value.forEach((each, index) => {
                    if (each.value === TABLE_KEY) levels.add(this.text(owner, expressionFrom(value, index + 2)));
                    else if (each.kind === "identifier") visit(owner, each);
                });
            }
        };
        visit(module, table[0]!);
        return [...levels];
    }

    // The messages

    private strings(module: Module): UserString[] {
        let strings = this.stringsByModule.get(module);
        if (!strings) this.stringsByModule.set(module, (strings = userStrings(this.project, module)));
        return strings;
    }

    /** The messages in the code a feature runs, its editing logic's included, or in all of a module's and what that uses. */
    messages(module: Module, feature?: AstNode): Message[] {
        const start: [Module, Region][] = [[module, feature ?? EVERYTHING]];
        for (const [, , owner, declaration] of feature ? this.project.featureFunctions(module, feature) : []) {
            const node = functionNode(owner, declaration);
            if (node) start.push([owner, node]);
        }
        return this.messagesIn(this.reached(start));
    }

    /** The messages in regions of code, and any other sentences there, in order. */
    messagesIn(regions: [Module, Region][]): Message[] {
        const reader = new Reader(this.project);
        const found: Message[] = [];
        for (const [module, { start, end }] of regions) {
            for (const { token, kind, tokens } of this.strings(module)) {
                if (token.offset < start || token.offset >= end) continue;
                if (kind !== "error" && kind !== "warning" && kind !== "info") continue;
                const std = tokens[0]!.value === "ErrorStringEnum" ? tokens[2]?.value : undefined;
                if (std !== undefined) {
                    const text = this.stdMessages.get(std) ?? std;
                    found.push({ module, token, kind, pieces: [text], texts: [text], std: true });
                    continue;
                }
                const pieces = reader.pieces(module, tokens);
                if (hasText(pieces)) found.push({ module, token, kind, pieces, texts: messageTexts(pieces), std: false });
            }
        }
        // What's left, once each message shown has been read
        for (const [module, { start, end }] of regions) {
            const tokens = module.index.tokens;
            for (const [index, token] of tokens.entries()) {
                if (token.offset < start || token.offset >= end || token.kind !== "string") continue;
                if (reader.read.has(token) || !isProse(module, tokens, index)) continue;
                const pieces = reader.pieces(module, concatenation(tokens, index));
                if (!variants(pieces).some(isSentence)) continue;
                found.push({ module, token, kind: "message", pieces, texts: messageTexts(pieces), std: false });
            }
        }
        return found.sort((a, b) => a.token.offset - b.token.offset);
    }

    /** The regions themselves, and the functions and constants they use, directly or not. */
    private reached(regions: [Module, Region][]): [Module, Region][] {
        const found = [...regions];
        const seen = new Set<Declaration>();
        const visit = (references: [Module, Declaration, AstNode][]): void => {
            for (const [owner, declaration, node] of references) {
                if (seen.has(declaration)) continue;
                seen.add(declaration);
                found.push([owner, node]);
                let next = this.references.get(declaration);
                if (!next) this.references.set(declaration, (next = this.referencesIn(owner, node)));
                visit(next);
            }
        };
        for (const [module, region] of regions) visit(this.referencesIn(module, region));
        return found;
    }

    private referencesIn(module: Module, node: Region): [Module, Declaration, AstNode][] {
        const found = new Map<Declaration, [Module, Declaration, AstNode]>();
        const names = new Set<string>();
        const tokens = module.index.tokens;
        for (const [index, token] of tokens.entries()) {
            if (token.offset < node.start || token.offset >= node.end || token.kind !== "identifier") continue;
            if ([".", "?."].includes(tokens[index - 1]?.value ?? "")) continue;
            const local = module.index.declarationForToken(token);
            if (local && !module.isTopLevel(local)) continue;
            if (names.has(token.value)) continue;
            names.add(token.value);
            for (const [owner, declaration] of this.project.definitions(module, token.offset)) {
                if (found.has(declaration) || !owner.isTopLevel(declaration)) continue;
                const target = declarationNode(owner, declaration);
                if (target) found.set(declaration, [owner, declaration, target]);
            }
            // Every overload, not just the ones the token's file resolves it to
            for (const declaration of module.topLevel.get(token.value) ?? []) {
                const target = found.has(declaration) ? null : declarationNode(module, declaration);
                if (target) found.set(declaration, [module, declaration, target]);
            }
        }
        return [...found.values()];
    }
}

function declarationNode(module: Module, declaration: Declaration): AstNode | null {
    if (declaration.kind === "function") return functionNode(module, declaration);
    if (declaration.kind !== "variable") return null;
    return (
        module.parsed.nodes.find(
            (node) => node.type === "TopLevelConst" && node.start <= declaration.token.offset && declaration.token.offset < node.end
        ) ?? null
    );
}

/** Leaves out what's declared again, as in each branch of an `if`. */
function merged(items: DialogItem[]): DialogItem[] {
    const found: DialogItem[] = [];
    for (const item of items) {
        const same = found.find(
            (other) =>
                other.type === item.type &&
                other.label === item.label &&
                other.name === item.name &&
                other.description === item.description &&
                other.options.join() === item.options.join()
        );
        if (same) same.children.push(...item.children);
        else found.push({ ...item, children: [...item.children] });
    }
    for (const item of found) item.children = merged(item.children);
    return found;
}

/** Functions whose strings only a developer sees */
const LOGGING = new Set(["print", "println", "debug", "log", "logQuery"]);

/** Whether a string literal in code reads as text for people: a few words, not in an annotation, or logged. */
function isProse(module: Module, tokens: Token[], index: number): boolean {
    const token = tokens[index]!;
    if (module.relative.endsWith(".gen.fs") || !/[a-z]{2,} [a-z]|[a-z]\.$/i.test(unquoted(token))) return false;
    if (module.parsed.nodes.some((node) => node.type === "AnnotationMap" && node.start <= token.offset && token.offset < node.end)) {
        return false;
    }
    return !LOGGING.has(enclosingCall(tokens, index) ?? "");
}

/** Whether text ends like a sentence, with at least three words of its own. */
function isSentence(text: string): boolean {
    return text.endsWith(".") && /(?:[a-z]+\W+){3,}/i.test(text.replace(/<[^>]*>/g, ""));
}

/** The function a token is an argument of. */
function enclosingCall(tokens: Token[], index: number): string | undefined {
    let depth = 0;
    for (let at = index - 1; at >= 0; at--) {
        const { value } = tokens[at]!;
        if (CLOSERS.has(value)) depth++;
        else if (OPENERS.has(value) && depth-- === 0) return value === "(" ? tokens[at - 1]?.value : undefined;
        else if (value === ";" && depth === 0) return undefined;
    }
    return undefined;
}

/** The whole `~` expression the token at `index` is in. */
function concatenation(tokens: Token[], index: number): Token[] {
    let start = index;
    for (let depth = 0; start > 0; start--) {
        const { value } = tokens[start - 1]!;
        if (CLOSERS.has(value)) depth++;
        else if (OPENERS.has(value)) {
            if (depth-- === 0) break;
        } else if (depth === 0 && [",", ";", "=", ":", "?", "return", "+=", "~=", "=="].includes(value)) break;
    }
    const rest = expressionFrom(tokens, index);
    const end = rest.findIndex((token, at) => token.value === ":" && ternaryColon(rest.slice(0, at + 1)) === at);
    return [...tokens.slice(start, index), ...(end < 0 ? rest : rest.slice(0, end))];
}
