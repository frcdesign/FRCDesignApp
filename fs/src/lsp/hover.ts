/** Hover tooltips for local declarations and standard library symbols. */

import { enumMembersFor, escapeMarkdown, featureFieldsFor } from "./completion.ts";
import { leadingDocComment } from "./doc-comments.ts";
import { paramMarkdown, parseDoc, renderMarkdown } from "./fsdoc.ts";
import type { ParsedProgram } from "./parser.ts";
import type { Token } from "./scanner.ts";
import { parseSignature, sourceSignature } from "./signatures.ts";
import {
    type EnumMember,
    type FeatureField,
    type StdlibSymbol,
    builtInType,
    chooseSymbol,
    stdlib,
    topLevelFields
} from "./stdlib.ts";
import type { Declaration, SymbolIndex } from "./symbol-index.ts";

export const MAX_ENUM_MEMBERS = 80;
export const MAX_FEATURE_FIELDS = 24;

const KIND_LABELS: Record<string, string> = { definitionProperty: "feature parameter", enumMember: "enum member" };

const CALLABLE_KINDS = new Set(["function", "predicate", "feature"]);

// A parameter's name, and its type, if it has one: `context is Context`
const PARAMETER = /[A-Za-z_]\w*(?:\s+is\s+([A-Za-z_][\w.]*))?/y;

/** The hover contents (as markdown) and the token being hovered. */
export function hoverMarkdown(parsed: ParsedProgram, index: SymbolIndex, offset: number): [string, Token] | null {
    const token = index.tokenAt(offset);
    if (token === null || index.ignoredOffsets.has(token.offset)) return null;

    const local = index.declarationForToken(token);
    if (local) return [declarationMarkdown(parsed, local), token];

    const symbol = stdlibSymbol(parsed, index, token);
    if (symbol) return [stdlibMarkdown(symbol), token];
    return null;
}

function codeBlock(code: string): string {
    return `\`\`\`featurescript\n${code}\n\`\`\``;
}

function joinSections(sections: (string | null | undefined)[]): string {
    return sections.filter((section) => section).join("\n\n");
}

export function declarationMarkdown(parsed: ParsedProgram, declaration: Declaration): string {
    const lines = parsed.source.split("\n");
    if (declaration.kind === "parameter") return parameterMarkdown(parsed, lines, declaration);
    const signature = CALLABLE_KINDS.has(declaration.kind)
        ? sourceSignature(parsed.source, declaration.name, declaration.token.line)
        : null;
    const sections: (string | null)[] = [
        `**FeatureScript ${KIND_LABELS[declaration.kind] ?? declaration.kind}**`,
        codeBlock(signature ? signature.label : localSignature(lines, declaration))
    ];
    const doc = leadingDocComment(lines, declaration.token.line);
    if (doc) sections.push(renderMarkdown(parseDoc(doc), signature ? signature.label : null));
    if (declaration.kind === "enum") {
        sections.push(enumMembers(declaration.name, enumMembersFor(parsed, declaration.name)));
    }
    if (declaration.kind === "feature") sections.push(featureFields(featureFieldsFor(parsed, declaration.name)));
    return joinSections(sections);
}

/**
 * A parameter's own declaration (`name is Type`), and its `@param` from its function's doc comment: not the
 * function's whole doc, which is on the same line as its first parameters.
 */
function parameterMarkdown(parsed: ParsedProgram, lines: string[], declaration: Declaration): string {
    PARAMETER.lastIndex = declaration.token.offset;
    const match = PARAMETER.exec(parsed.source);
    const type = match?.[1] ?? null;
    const sections: (string | null)[] = [
        "**FeatureScript parameter**",
        codeBlock(type ? `${declaration.name} is ${type}` : declaration.name)
    ];
    // Its function's doc comment precedes the line the function starts on
    const functionLine = parsed.source.slice(0, declaration.scopeStart).split("\n").length - 1;
    const doc = leadingDocComment(lines, functionLine);
    const param = doc ? parseDoc(doc).param(declaration.name) : null;
    if (param !== null) sections.push(paramMarkdown(param, type));
    return joinSections(sections);
}

/** A std symbol's hover (also `fs doc`'s). */
export function stdlibMarkdown(symbol: StdlibSymbol): string {
    const index = stdlib();
    const feature = index.features.get(symbol.name);
    let signature = symbol.signature || (symbol.parent ? `${symbol.parent}.${symbol.name}` : symbol.name);
    if ((symbol.kind === "function" || symbol.kind === "predicate") && symbol.signature) {
        const parsedSignature = parseSignature(symbol.name, symbol.signature);
        if (parsedSignature) signature = parsedSignature.label;
    }
    const sections: (string | null | undefined)[] = [
        `**FeatureScript stdlib ${feature ? "feature" : symbol.kind}**`,
        codeBlock(signature)
    ];
    if (symbol.doc) sections.push(renderMarkdown(parseDoc(symbol.doc), signature));
    else if (feature && feature.description) sections.push(feature.description);
    const details: string[] = [];
    if (symbol.parent) details.push(`Parent: ${symbol.parent}`);
    if (symbol.module) details.push(`Module: ${symbol.module}`);
    if (details.length) sections.push(details.map(escapeMarkdown).join("  \n"));
    if (symbol.kind === "enum") sections.push(enumMembers(symbol.name, index.enums.get(symbol.name) ?? []));
    if (feature) sections.push(featureFields(topLevelFields(feature)));
    return joinSections(sections);
}

function localSignature(lines: string[], declaration: Declaration): string {
    if (declaration.kind === "definitionProperty") return `definition.${declaration.name}`;
    if (declaration.kind === "enumMember" && declaration.parent) return `${declaration.parent}.${declaration.name}`;
    const lineNumber = declaration.token.line;
    const line = lineNumber < lines.length ? lines[lineNumber]!.trim() : "";
    return line || declaration.name;
}

function stdlibSymbol(parsed: ParsedProgram, index: SymbolIndex, token: Token): StdlibSymbol | null {
    const library = stdlib();
    const previous = index.previousToken(token);
    const nextValue = index.nextToken(token)?.value ?? null;
    if (previous !== null && (previous.value === "." || previous.value === "?.")) {
        const parent = index.previousToken(previous);
        if (parent !== null && library.enumNames.has(parent.value)) {
            return chooseSymbol(
                library.lookup(token.value).filter((symbol) => symbol.parent === parent.value),
                nextValue
            );
        }
    }
    if (!parsed.importsStdlib && !builtInType(token.value)) return null;
    return library.choose(token.value, nextValue) ?? builtInType(token.value);
}

function enumMembers(enumName: string, members: EnumMember[]): string | null {
    if (!members.length) return null;
    const shown = members.slice(0, MAX_ENUM_MEMBERS);
    const lines = [`**${escapeMarkdown(enumName)} variants (${members.length})**`, ""];
    for (const member of shown) lines.push(`- \`${member.name}\``);
    if (members.length > shown.length) lines.push(`- ... ${members.length - shown.length} more`);
    return lines.join("\n");
}

function featureFields(fields: FeatureField[]): string | null {
    if (!fields.length) return null;
    const shown = fields.slice(0, MAX_FEATURE_FIELDS);
    const lines = [`**Definition fields (${fields.length})**`, ""];
    for (const field of shown) {
        const type = field.type ? `: \`${field.type}\`` : "";
        const label = field.label ? ` - ${escapeMarkdown(field.label)}` : "";
        const source = field.predicate ? ` (${escapeMarkdown(field.predicate)})` : "";
        lines.push(`- \`${field.name}\`${type}${label}${source}`);
    }
    if (fields.length > shown.length) lines.push(`- ... ${fields.length - shown.length} more`);
    return lines.join("\n");
}
