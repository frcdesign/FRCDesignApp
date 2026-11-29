/** Resolves identifiers to declarations within a single file (Go to Definition / Find References). */

import type { AstNode, NodeType, ParsedProgram, SemanticHint } from "./parser.ts";
import { Token, isIdentifierToken } from "./scanner.ts";

export type IndexedKind =
    | "feature"
    | "function"
    | "predicate"
    | "operator"
    | "enum"
    | "enumMember"
    | "type"
    | "variable"
    | "parameter"
    | "definitionProperty";

export type NodeTypes = ReadonlySet<NodeType>;

const FILE_SCOPED_NODE_TYPES: NodeTypes = new Set<NodeType>([
    "FeatureDeclaration",
    "FunctionDeclaration",
    "PredicateDeclaration",
    "OperatorDeclaration",
    "EnumDeclaration",
    "TypeDeclaration",
    "TopLevelConst"
]);

export const LOCAL_SCOPE_NODE_TYPES: NodeTypes = new Set<NodeType>([
    "FeatureDeclaration",
    "FunctionDeclaration",
    "PredicateDeclaration",
    "OperatorDeclaration",
    "FunctionExpression",
    "PreconditionBlock",
    "Block"
]);

export const FUNCTION_NODE_TYPES: NodeTypes = new Set<NodeType>([
    "FunctionDeclaration",
    "PredicateDeclaration",
    "OperatorDeclaration",
    "FunctionExpression",
    "FeatureDeclaration"
]);

export const FUNCTION_LIKE_NODE_TYPES: NodeTypes = new Set<NodeType>([
    "FunctionExpression",
    "FunctionDeclaration",
    "PredicateDeclaration",
    "OperatorDeclaration"
]);

const FEATURE_NODE_TYPES: NodeTypes = new Set<NodeType>(["FeatureDeclaration"]);
const ENUM_NODE_TYPES: NodeTypes = new Set<NodeType>(["EnumDeclaration"]);

const DECLARATION_KINDS: Record<string, IndexedKind> = {
    feature: "feature",
    function: "function",
    predicate: "predicate",
    enum: "enum",
    enumMember: "enumMember",
    type: "type",
    variable: "variable",
    parameter: "parameter"
};

export interface Declaration {
    key: string;
    name: string;
    kind: IndexedKind;
    token: Token;
    scopeStart: number;
    scopeEnd: number;
    visibleFrom: number;
    parent: string | null;
}

export interface Reference {
    token: Token;
    declaration: Declaration;
}

/**
 * Finds the smallest node of a given set of types containing a range.
 *
 * Nodes produced by the (recursive descent) parser nest properly, so the nodes form a tree. The
 * smallest enclosing node is found by locating the last node starting at or before the range and
 * walking up its ancestors.
 */
export class EnclosingNodes {
    nodes: AstNode[];
    starts: number[];
    parents: number[] = [];

    constructor(nodes: Iterable<AstNode>) {
        this.nodes = [...nodes].sort((a, b) => a.start - b.start || b.end - a.end);
        this.starts = this.nodes.map((node) => node.start);
        const stack: number[] = [];
        this.nodes.forEach((node, index) => {
            while (stack.length && this.nodes[stack[stack.length - 1]!]!.end < node.end) {
                stack.pop();
            }
            this.parents.push(stack.length ? stack[stack.length - 1]! : -1);
            stack.push(index);
        });
    }

    find(start: number, end: number): AstNode | null {
        let index = bisectRight(this.starts, start) - 1;
        while (index >= 0) {
            const node = this.nodes[index]!;
            if (node.start <= start && end <= node.end) return node;
            index = this.parents[index]!;
        }
        return null;
    }
}

export function bisectRight(values: readonly number[], value: number): number {
    let lo = 0;
    let hi = values.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (value < values[mid]!) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

export function bisectLeft(values: readonly number[], value: number): number {
    let lo = 0;
    let hi = values.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (values[mid]! < value) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

export function pushTo<K, V>(map: Map<K, V[]>, key: K, value: V): void {
    const list = map.get(key);
    if (list) list.push(value);
    else map.set(key, [value]);
}

export class SymbolIndex {
    parsed: ParsedProgram;
    tokens: Token[];
    tokenOffsets: number[];
    tokenIndexByOffset = new Map<number, number>();
    ignoredOffsets: Set<number>;
    private enclosingCache = new Map<NodeTypes, EnclosingNodes>();
    /** The end of each local `const`/`var` statement, by the offset of its keyword */
    private statementEnds = new Map<number, number>();
    private fileScoped = new Map<string, AstNode[]>();
    declarations: Declaration[];
    declarationByOffset = new Map<number, Declaration>();
    declarationsByName = new Map<string, Declaration[]>();
    references: Reference[] = [];
    referencesByKey = new Map<string, Reference[]>();

    constructor(parsed: ParsedProgram) {
        this.parsed = parsed;
        this.tokens = parsed.tokens.filter((token) => token.kind !== "eof");
        this.tokenOffsets = this.tokens.map((token) => token.offset);
        this.tokens.forEach((token, index) => this.tokenIndexByOffset.set(token.offset, index));
        this.ignoredOffsets = new Set(
            parsed.hints
                .filter((hint) => hint.type === "mapKey" || hint.type === "annotationKey")
                .map((hint) => hint.token.offset)
        );
        for (const node of parsed.nodes) {
            if (node.type === "Block" && node.name) this.statementEnds.set(node.start, node.end);
        }
        for (const node of parsed.nodes) {
            if (FILE_SCOPED_NODE_TYPES.has(node.type) && node.name) {
                pushTo(this.fileScoped, node.name, node);
            }
        }

        this.declarations = this.declarationHints();
        this.declarations.push(...this.definitionPropertyDeclarations());
        this.declarations.sort((a, b) => a.token.offset - b.token.offset);

        for (const declaration of this.declarations) {
            if (!this.declarationByOffset.has(declaration.token.offset)) {
                this.declarationByOffset.set(declaration.token.offset, declaration);
            }
            pushTo(this.declarationsByName, declaration.name, declaration);
        }

        for (const token of this.tokens) {
            const declaration = this.declarationForToken(token);
            if (declaration) {
                const reference = { token, declaration };
                this.references.push(reference);
                pushTo(this.referencesByKey, declaration.key, reference);
            }
        }
    }

    // Queries

    /** Returns the token containing offset, or ending at it. */
    tokenAt(offset: number): Token | null {
        const index = bisectRight(this.tokenOffsets, offset) - 1;
        if (index >= 0) {
            const token = this.tokens[index]!;
            if (token.offset <= offset && offset < token.end) return token;
            if (offset === token.end && offset > token.offset) return token;
        }
        return null;
    }

    definitionAt(offset: number): Declaration | null {
        const token = this.tokenAt(offset);
        return token ? this.declarationForToken(token) : null;
    }

    referencesAt(offset: number, includeDeclaration: boolean): Reference[] {
        const declaration = this.definitionAt(offset);
        if (!declaration) return [];
        const references = this.referencesByKey.get(declaration.key) ?? [];
        if (includeDeclaration) return [...references];
        return references.filter(
            (reference) => reference.token.offset !== declaration.token.offset
        );
    }

    previousToken(token: Token): Token | null {
        const index = this.tokenIndexByOffset.get(token.offset);
        return index ? this.tokens[index - 1]! : null;
    }

    nextToken(token: Token): Token | null {
        const index = this.tokenIndexByOffset.get(token.offset);
        if (index === undefined || index + 1 >= this.tokens.length) return null;
        return this.tokens[index + 1]!;
    }

    enclosing(token: Token, types: NodeTypes): AstNode | null {
        let finder = this.enclosingCache.get(types);
        if (finder === undefined) {
            finder = new EnclosingNodes(
                this.parsed.nodes.filter(
                    (node) => types.has(node.type) && !(node.type === "Block" && node.name)
                )
            );
            this.enclosingCache.set(types, finder);
        }
        return finder.find(token.offset, token.end);
    }

    // Resolution

    declarationForToken(token: Token): Declaration | null {
        const direct = this.declarationByOffset.get(token.offset);
        if (direct) return direct;
        if (this.ignoredOffsets.has(token.offset) || !isIdentifierToken(token)) return null;
        const previous = this.previousToken(token);
        if (previous !== null && (previous.value === "." || previous.value === "?.")) {
            const beforePrevious = this.previousToken(previous);
            if (beforePrevious === null) return null;
            if (beforePrevious.value === "definition") {
                return this.choose(
                    token,
                    (d) =>
                        d.kind === "definitionProperty" &&
                        d.scopeStart <= token.offset &&
                        token.offset <= d.scopeEnd
                );
            }
            return this.choose(
                token,
                (d) =>
                    d.kind === "enumMember" &&
                    d.parent === beforePrevious.value &&
                    d.scopeStart <= token.offset &&
                    token.offset <= d.scopeEnd
            );
        }
        const next = this.nextToken(token);
        if (next !== null && next.value === "::") return null;
        return this.choose(
            token,
            (d) =>
                d.kind !== "enumMember" &&
                d.kind !== "operator" &&
                d.kind !== "definitionProperty" &&
                d.visibleFrom <= token.offset &&
                token.offset <= d.scopeEnd
        );
    }

    private choose(token: Token, predicate: (d: Declaration) => boolean): Declaration | null {
        let best: Declaration | null = null;
        for (const declaration of this.declarationsByName.get(token.value) ?? []) {
            if (!predicate(declaration)) continue;
            // Prefer the innermost scope, then the most recent declaration
            if (
                best === null ||
                declaration.scopeEnd - declaration.scopeStart < best.scopeEnd - best.scopeStart ||
                (declaration.scopeEnd - declaration.scopeStart ===
                    best.scopeEnd - best.scopeStart &&
                    declaration.visibleFrom > best.visibleFrom)
            ) {
                best = declaration;
            }
        }
        return best;
    }

    // Building declarations

    private declarationHints(): Declaration[] {
        const declarations: Declaration[] = [];
        const seen = new Set<number>();
        for (const hint of this.parsed.hints) {
            const offset = hint.token.offset;
            if (
                !hint.modifiers.includes("declaration") ||
                this.ignoredOffsets.has(offset) ||
                seen.has(offset)
            ) {
                continue;
            }
            const kind = this.declarationKind(hint);
            if (!kind) continue;
            let parent: string | null = null;
            if (kind === "enumMember") {
                const enumNode = this.enclosing(hint.token, ENUM_NODE_TYPES);
                parent = enumNode ? enumNode.name : null;
            }
            const [scopeStart, scopeEnd, visibleFrom] = this.scope(hint.token, kind);
            declarations.push({
                key: declarationKey(kind, hint.token.value, scopeStart, parent),
                name: hint.token.value,
                kind,
                token: hint.token,
                scopeStart,
                scopeEnd,
                visibleFrom,
                parent
            });
            seen.add(offset);
        }
        return declarations;
    }

    private declarationKind(hint: SemanticHint): IndexedKind | null {
        if (hint.type === "function") {
            const previous = this.previousToken(hint.token);
            if (previous !== null && previous.value === "operator") return "operator";
        }
        return DECLARATION_KINDS[hint.type] ?? null;
    }

    /** Treats `definition.foo is ...` in a feature's precondition as declaring foo. */
    private definitionPropertyDeclarations(): Declaration[] {
        const declarations: Declaration[] = [];
        const seen = new Set<string>();
        const parsed = this.parsed;
        this.tokens.forEach((token, index) => {
            if (
                index < 2 ||
                this.ignoredOffsets.has(token.offset) ||
                !isIdentifierToken(token) ||
                (this.tokens[index - 1]!.value !== "." && this.tokens[index - 1]!.value !== "?.") ||
                this.tokens[index - 2]!.value !== "definition" ||
                index + 1 >= this.tokens.length ||
                this.tokens[index + 1]!.value !== "is"
            ) {
                return;
            }
            const scopeNode =
                this.enclosing(token, FEATURE_NODE_TYPES) ??
                this.enclosing(token, FUNCTION_LIKE_NODE_TYPES);
            const scopeStart = scopeNode ? scopeNode.start : parsed.start;
            const scopeEnd = scopeNode ? scopeNode.end : parsed.end;
            const seenKey = `${scopeStart}\u0000${token.value}`;
            if (seen.has(seenKey)) return;
            seen.add(seenKey);
            declarations.push({
                key: declarationKey("definitionProperty", token.value, scopeStart),
                name: token.value,
                kind: "definitionProperty",
                token,
                scopeStart,
                scopeEnd,
                visibleFrom: scopeStart,
                parent: "definition"
            });
        });
        return declarations;
    }

    private scope(token: Token, kind: IndexedKind): [number, number, number] {
        const parsed = this.parsed;
        if (kind === "parameter") {
            const node = this.enclosing(token, FUNCTION_NODE_TYPES);
            const start = node ? node.start : parsed.start;
            const end = node ? node.end : parsed.end;
            return [start, end, start];
        }
        if (this.isFileScoped(token, kind)) return [parsed.start, parsed.end, parsed.start];
        const node = this.enclosing(token, LOCAL_SCOPE_NODE_TYPES);
        let visibleFrom = token.offset;
        const keyword = this.previousToken(token);
        if (
            kind === "variable" &&
            keyword !== null &&
            (keyword.value === "const" || keyword.value === "var")
        ) {
            // A variable isn't visible in its own initializer: `const f = f(x);` calls the function f
            visibleFrom = this.statementEnds.get(keyword.offset) ?? visibleFrom;
        }
        return [node ? node.start : token.offset, node ? node.end : parsed.end, visibleFrom];
    }

    private isFileScoped(token: Token, kind: IndexedKind): boolean {
        if (kind === "enumMember" || kind === "operator") return true;
        return (this.fileScoped.get(token.value) ?? []).some(
            (node) => node.start <= token.offset && token.end <= node.end
        );
    }
}

export function declarationKey(
    kind: IndexedKind,
    name: string,
    scopeStart: number,
    parent: string | null = null
): string {
    if (kind === "enumMember") return `enumMember:${parent ?? ""}.${name}`;
    if (kind === "definitionProperty") return `definition:${scopeStart}.${name}`;
    if (kind === "parameter" || kind === "variable") return `${kind}:${scopeStart}.${name}`;
    return `${kind}:${name}`;
}
