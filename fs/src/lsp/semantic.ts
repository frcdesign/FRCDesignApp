/**
 * Semantic token classification.
 *
 * Combines the parser's explicit hints (declarations, map keys, ...) with contextual inference for
 * every other token (stdlib symbols, enum members, references to local declarations).
 */

import type { ParsedProgram, SemanticHint, SemanticModifier, SemanticType } from "./parser.ts";
import { ASSIGNMENT_OPERATORS, Token, isIdentifierToken } from "./scanner.ts";
import { type StdlibSymbol, builtInType, stdlib } from "./stdlib.ts";

export const TOKEN_TYPES: SemanticType[] = [
    "namespace",
    "enum",
    "enumMember",
    "type",
    "function",
    "variable",
    "parameter",
    "property",
    "decorator",
    "keyword",
    "string",
    "number",
    "operator",
    "feature",
    "predicate",
    "annotationKey",
    "mapKey"
];

export const TOKEN_MODIFIERS: SemanticModifier[] = [
    "declaration",
    "definition",
    "readonly",
    "modification",
    "documentation",
    "defaultLibrary"
];

const TYPE_INDEX = new Map(TOKEN_TYPES.map((name, index) => [name, index]));
const MODIFIER_BITS = new Map(TOKEN_MODIFIERS.map((name, index) => [name, 1 << index]));

const LITERAL_KEYWORDS = new Set(["false", "true", "undefined", "inf"]);

/** What a file can use from the files it imports (see project). */
export class ImportedNames {
    /** The semantic type of each name, and whether it's readonly (a constant). */
    names = new Map<string, [SemanticType, boolean]>();
    /** The members of each imported enum. */
    enumMembers = new Map<string, Set<string>>();
}

export interface SemanticToken {
    token: Token;
    type: SemanticType;
    modifiers: SemanticModifier[];
}

function unique(...modifiers: SemanticModifier[]): SemanticModifier[] {
    return [...new Set(modifiers)];
}

export function buildSemanticTokens(
    parsed: ParsedProgram,
    imported: ImportedNames | null = null
): SemanticToken[] {
    const explicit = new Map<number, SemanticHint>();
    for (const hint of parsed.hints) explicit.set(hint.token.offset, withDefaultLibrary(hint, parsed));

    const built: SemanticToken[] = [];
    const tokens = parsed.tokens;
    tokens.forEach((token, index) => {
        if (token.kind === "eof") return;
        const hint = explicit.get(token.offset);
        if (hint) {
            built.push(upgradeExplicitHint(parsed, hint, index, imported ?? new ImportedNames()));
            return;
        }
        const inferred = infer(parsed, token, index, imported ?? new ImportedNames());
        if (inferred) built.push(inferred);
    });
    return built;
}

/** Encodes tokens in the LSP relative format. Multi-line tokens are skipped. */
export function encode(tokens: SemanticToken[]): number[] {
    const data: number[] = [];
    let previousLine = 0;
    let previousCharacter = 0;
    for (const entry of tokens) {
        const token = entry.token;
        if (token.line !== token.endLine) continue;
        const deltaLine = token.line - previousLine;
        const deltaCharacter =
            deltaLine === 0 ? token.character - previousCharacter : token.character;
        let modifiers = 0;
        for (const modifier of entry.modifiers) modifiers |= MODIFIER_BITS.get(modifier)!;
        data.push(
            deltaLine,
            deltaCharacter,
            Math.max(1, token.endCharacter - token.character),
            TYPE_INDEX.get(entry.type)!,
            modifiers
        );
        previousLine = token.line;
        previousCharacter = token.character;
    }
    return data;
}

function previousOf(tokens: Token[], index: number): Token | null {
    return index > 0 ? tokens[index - 1]! : null;
}

function nextOf(tokens: Token[], index: number): Token | null {
    const nextIndex = index + 1;
    if (nextIndex < tokens.length && tokens[nextIndex]!.kind !== "eof") return tokens[nextIndex]!;
    return null;
}

function enumMemberToken(
    parsed: ParsedProgram,
    token: Token,
    parent: string,
    extra: SemanticModifier[]
): SemanticToken | null {
    const index = stdlib();
    if (parsed.enums.has(parent) || index.enumNames.has(parent)) {
        const defaultLibrary: SemanticModifier[] = index.enumNames.has(parent)
            ? ["defaultLibrary"]
            : [];
        return { token, type: "enumMember", modifiers: unique("readonly", ...defaultLibrary, ...extra) };
    }
    return null;
}

function infer(
    parsed: ParsedProgram,
    token: Token,
    index: number,
    imported: ImportedNames
): SemanticToken | null {
    const kind = token.kind;
    if (kind === "number") return { token, type: "number", modifiers: [] };
    if (kind === "string") return { token, type: "string", modifiers: [] };
    if (kind === "operator") return { token, type: "operator", modifiers: [] };
    if (kind === "keyword" && !LITERAL_KEYWORDS.has(token.value)) {
        return { token, type: "keyword", modifiers: [] };
    }
    if (!isIdentifierToken(token)) return null;

    const tokens = parsed.tokens;
    const previous = previousOf(tokens, index);
    const next = nextOf(tokens, index);
    const nextValue = next ? next.value : null;
    const modifiers: SemanticModifier[] =
        nextValue !== null && ASSIGNMENT_OPERATORS.has(nextValue) ? ["modification"] : [];

    if (nextValue === "::") return { token, type: "namespace", modifiers };

    if (previous !== null && previous.value === "::") {
        // A member of a namespaced import: a Part Studio's build function, or an image's BLOB_DATA
        if (token.value === "build" || nextValue === "(") return { token, type: "function", modifiers };
        return { token, type: "variable", modifiers: unique("readonly", ...modifiers) };
    }

    if (token.value === "silent" && previous !== null && previous.value === "try") {
        return { token, type: "keyword", modifiers: [] };
    }

    if ((token.value === "path" || token.value === "version") && nextValue === ":" && inImport(parsed, token)) {
        return { token, type: "property", modifiers: [] };
    }

    if (previous !== null && (previous.value === "." || previous.value === "?.")) {
        const beforePrevious = previousOf(tokens, index - 1);
        if (beforePrevious !== null) {
            const member = enumMemberToken(parsed, token, beforePrevious.value, modifiers);
            if (member) return member;
            if (imported.enumMembers.get(beforePrevious.value)?.has(token.value)) {
                return { token, type: "enumMember", modifiers: unique("readonly", ...modifiers) };
            }
        }
        return { token, type: "property", modifiers };
    }

    if (previous !== null && (previous.value === "is" || previous.value === "as" || previous.value === "returns")) {
        return typeToken(token, modifiers, parsed);
    }

    if (parsed.parameters.has(token.value)) return { token, type: "parameter", modifiers };

    const variable = parsed.variables.get(token.value);
    if (variable) {
        const readonly: SemanticModifier[] = variable.readonly ? ["readonly"] : [];
        return {
            token,
            type: variable.kind === "feature" ? "feature" : "variable",
            modifiers: unique(...readonly, ...modifiers)
        };
    }

    const symbol = parsed.symbols.get(token.value);
    if (symbol) {
        const readonly: SemanticModifier[] = symbol.readonly ? ["readonly"] : [];
        return { token, type: symbolType(symbol.kind), modifiers: unique(...readonly, ...modifiers) };
    }

    const importedName = imported.names.get(token.value);
    if (importedName) {
        const [type, readonly] = importedName;
        return { token, type, modifiers: unique(...(readonly ? ["readonly" as const] : []), ...modifiers) };
    }

    const librarySymbol = parsed.importsStdlib
        ? stdlib().choose(token.value, nextValue)
        : builtInType(token.value);
    if (librarySymbol) return stdlibToken(token, librarySymbol, modifiers);

    if (nextValue === "(") return { token, type: "function", modifiers };
    return null;
}

function inImport(parsed: ParsedProgram, token: Token): boolean {
    return parsed.nodes.some(
        (node) =>
            (node.type === "ImportDeclaration" || node.type === "NamespacedImportDeclaration") &&
            node.start <= token.offset &&
            token.offset < node.end
    );
}

function upgradeExplicitHint(
    parsed: ParsedProgram,
    hint: SemanticHint,
    index: number,
    imported: ImportedNames
): SemanticToken {
    if (hint.type === "property" && index >= 2) {
        const beforePrevious = parsed.tokens[index - 2]!;
        const member = enumMemberToken(parsed, hint.token, beforePrevious.value, hint.modifiers);
        if (member) return member;
        if (imported.enumMembers.get(beforePrevious.value)?.has(hint.token.value)) {
            return { token: hint.token, type: "enumMember", modifiers: unique("readonly", ...hint.modifiers) };
        }
    }
    return { token: hint.token, type: hint.type, modifiers: hint.modifiers };
}

function withDefaultLibrary(hint: SemanticHint, parsed: ParsedProgram): SemanticHint {
    if (!["type", "predicate", "function", "enum", "enumMember", "variable"].includes(hint.type)) {
        return hint;
    }
    const name = hint.token.value;
    const builtIn = builtInType(name);
    if (!parsed.importsStdlib && !builtIn) return hint;
    const candidates = stdlib().lookup(name);
    const librarySymbol = candidates.length ? candidates[0]! : builtIn;
    if (!librarySymbol) return hint;
    const readonly: SemanticModifier[] = ["enumMember", "constant", "unit"].includes(librarySymbol.kind)
        ? ["readonly"]
        : [];
    return { token: hint.token, type: hint.type, modifiers: unique(...hint.modifiers, "defaultLibrary", ...readonly) };
}

function typeToken(token: Token, modifiers: SemanticModifier[], parsed: ParsedProgram): SemanticToken {
    const isLibrary = parsed.importsStdlib
        ? stdlib().lookup(token.value).some((symbol) => symbol.kind === "type")
        : builtInType(token.value) !== null;
    const defaultLibrary: SemanticModifier[] = isLibrary ? ["defaultLibrary"] : [];
    return { token, type: "type", modifiers: unique(...modifiers, ...defaultLibrary) };
}

function stdlibToken(token: Token, symbol: StdlibSymbol, modifiers: SemanticModifier[]): SemanticToken {
    const kind = symbol.kind;
    if (kind === "function" || kind === "predicate" || kind === "type" || kind === "enum") {
        return { token, type: kind, modifiers: unique(...modifiers, "defaultLibrary") };
    }
    if (kind === "enumMember") {
        return { token, type: "enumMember", modifiers: unique(...modifiers, "readonly", "defaultLibrary") };
    }
    if (kind === "constant" || kind === "unit") {
        return { token, type: "variable", modifiers: unique(...modifiers, "readonly", "defaultLibrary") };
    }
    return { token, type: "variable", modifiers: unique(...modifiers, "defaultLibrary") };
}

function symbolType(kind: string): SemanticType {
    if (["feature", "predicate", "enum", "enumMember", "type", "function", "parameter"].includes(kind)) {
        return kind as SemanticType;
    }
    return "variable";
}
