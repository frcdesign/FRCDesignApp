/** Document symbols (Outline, breadcrumbs, sticky scroll) and folding ranges. */

import type { DocumentSymbol, FoldingRange, Range } from "vscode-languageserver-types";
import { FoldingRangeKind, SymbolKind } from "./protocol.ts";
import type { AstNode, NodeType, ParsedProgram } from "./parser.ts";
import type { Token } from "./scanner.ts";
import { bisectLeft, bisectRight } from "./symbol-index.ts";

const DOCUMENT_SYMBOL_NODE_TYPES: Partial<Record<NodeType, [SymbolKind, string]>> = {
    FeatureDeclaration: [SymbolKind.Function, "FeatureScript feature"],
    FunctionDeclaration: [SymbolKind.Function, ""],
    PredicateDeclaration: [SymbolKind.Function, "predicate"],
    OperatorDeclaration: [SymbolKind.Operator, "operator overload"],
    EnumDeclaration: [SymbolKind.Enum, "enum"],
    TypeDeclaration: [SymbolKind.Struct, "type"],
    TopLevelConst: [SymbolKind.Constant, "const"]
};

const REGION_NODE_TYPES = new Set<NodeType>([
    "FeatureDeclaration",
    "FunctionDeclaration",
    "PredicateDeclaration",
    "OperatorDeclaration",
    "EnumDeclaration",
    "TopLevelConst"
]);
const FOLDING_NODE_TYPES = new Set<NodeType>([
    ...REGION_NODE_TYPES,
    "PreconditionBlock",
    "Block",
    "MapLiteral",
    "AnnotationMap"
]);

/** Fast lookups of tokens by offset. */
export class TokenLookup {
    tokens: Token[];
    ends: number[];
    offsets: number[];

    constructor(parsed: ParsedProgram) {
        this.tokens = parsed.tokens.filter((token) => token.kind !== "eof");
        this.ends = this.tokens.map((token) => token.end);
        this.offsets = this.tokens.map((token) => token.offset);
    }

    /** The last token ending at or before offset. */
    lastEndingBy(offset: number): Token | null {
        const index = bisectRight(this.ends, offset) - 1;
        return index >= 0 ? this.tokens[index]! : null;
    }

    /** The first token inside node with the given value. */
    findIn(node: AstNode, value: string): Token | null {
        let index = bisectLeft(this.offsets, node.start);
        while (index < this.tokens.length && this.tokens[index]!.end <= node.end) {
            if (this.tokens[index]!.value === value) return this.tokens[index]!;
            index++;
        }
        return null;
    }
}

export function tokenRange(start: Token, end: Token | null = null): Range {
    end = end ?? start;
    return {
        start: { line: start.line, character: start.character },
        end: { line: end.endLine, character: end.endCharacter }
    };
}

export function documentSymbols(parsed: ParsedProgram): DocumentSymbol[] {
    const lookup = new TokenLookup(parsed);
    const symbols: DocumentSymbol[] = [];
    const seen = new Set<string>();
    const symbolTokens: [string, number, Token][] = [];
    const symbolKeys = new Set<string>();
    for (const symbol of parsed.symbols.values()) {
        const key = `${symbol.name}\u0000${symbol.token.offset}`;
        if (symbolKeys.has(key)) {
            const existing = symbolTokens.findIndex(([name, offset]) => name === symbol.name && offset === symbol.token.offset);
            symbolTokens[existing] = [symbol.name, symbol.token.offset, symbol.token];
        } else {
            symbolKeys.add(key);
            symbolTokens.push([symbol.name, symbol.token.offset, symbol.token]);
        }
    }
    for (const node of parsed.nodes) {
        const entry = DOCUMENT_SYMBOL_NODE_TYPES[node.type];
        if (!entry || !node.name) continue;
        const end = lookup.lastEndingBy(node.end);
        if (end === null) continue;
        const [kind, detail] = entry;
        const selection = selectionToken(lookup, node, symbolTokens);
        const symbol: DocumentSymbol = {
            name: node.type === "OperatorDeclaration" ? `operator${node.name}` : node.name,
            detail,
            kind,
            range: tokenRange(node.token, end),
            selectionRange: tokenRange(selection),
            children: []
        };
        if (node.type === "EnumDeclaration") {
            symbol.children = parsed.nodes
                .filter(
                    (member) =>
                        member.type === "EnumMember" &&
                        member.name &&
                        node.start <= member.start &&
                        member.end <= node.end
                )
                .map((member) => ({
                    name: member.name ?? "",
                    detail: "enum member",
                    kind: SymbolKind.EnumMember,
                    range: tokenRange(member.token),
                    selectionRange: tokenRange(member.token)
                }));
        }
        const key = [symbol.name, symbol.range.start.line, symbol.range.end.line, kind].join("\u0000");
        if (!seen.has(key)) {
            seen.add(key);
            symbols.push(symbol);
        }
    }
    return symbols;
}

function selectionToken(lookup: TokenLookup, node: AstNode, symbolTokens: [string, number, Token][]): Token {
    if (node.type !== "OperatorDeclaration") {
        for (const [name, offset, token] of symbolTokens) {
            if (name === node.name && node.start <= offset && token.end <= node.end) return token;
        }
    }
    return lookup.findIn(node, node.name!) ?? node.token;
}

export function foldingRanges(parsed: ParsedProgram): FoldingRange[] {
    const lookup = new TokenLookup(parsed);
    const ranges: FoldingRange[] = [];
    const seen = new Set<string>();
    for (const node of parsed.nodes) {
        if (!FOLDING_NODE_TYPES.has(node.type)) continue;
        const end = lookup.lastEndingBy(node.end);
        if (end === null || end.line <= node.token.line) continue;
        const key = [node.token.line, end.line, node.type].join("\u0000");
        if (seen.has(key)) continue;
        seen.add(key);
        const range: FoldingRange = { startLine: node.token.line, endLine: end.line };
        if (REGION_NODE_TYPES.has(node.type)) range.kind = FoldingRangeKind.Region;
        ranges.push(range);
    }
    ranges.sort((a, b) => a.startLine - b.startLine || b.endLine - a.endLine);
    return ranges;
}
