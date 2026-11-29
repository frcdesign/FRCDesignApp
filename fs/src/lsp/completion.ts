/** Completions for enum members (`BoundingType.|`) and feature definition-map keys (`extrude(context, id, { | })`). */

import type { CompletionItem, MarkupContent, Range } from "vscode-languageserver-types";
import { CompletionItemKind, InsertTextFormat, MarkupKind } from "./protocol.ts";
import type { AstNode, ParsedProgram } from "./parser.ts";
import { type Token, isIdentifierToken } from "./scanner.ts";
import { type EnumMember, type FeatureField, dedupeFields, stdlib, topLevelFields } from "./stdlib.ts";
import { compareStrings } from "../util/text.ts";

export const VALIDATOR_TYPES: Record<string, string> = {
    isLength: "ValueWithUnits",
    isAngle: "ValueWithUnits",
    isInteger: "number",
    isReal: "number",
    isRealInRange: "number",
    isNonNegativeInteger: "number",
    isPositiveInteger: "number"
};

export const NON_ENUM_TYPES = new Set([
    "Context",
    "Id",
    "Query",
    "Vector",
    "Transform",
    "Line",
    "Plane",
    "ValueWithUnits",
    "LengthBoundSpec",
    "PartStudioData",
    "boolean",
    "number",
    "string",
    "array",
    "map",
    "box",
    "function"
]);

const ENUM_TYPE_NAME = /^[A-Z][A-Za-z0-9_]*$/;

export class EnumCompletion {
    constructor(
        public enumName: string,
        public members: EnumMember[],
        public replacementStart: number,
        public replacementEnd: number
    ) {}
}

export class FeatureMapCompletion {
    constructor(
        public featureName: string,
        public fields: FeatureField[],
        public replacementStart: number,
        public replacementEnd: number
    ) {}
}

export function completionData(
    parsed: ParsedProgram,
    offset: number
): EnumCompletion | FeatureMapCompletion | null {
    const state = lexicalState(parsed.source, offset);
    if (state === "comment") return null;
    const tokens = parsed.tokens.filter((token) => token.kind !== "eof");
    const mapContext = featureMapContext(parsed, tokens, offset);
    if (mapContext) return mapContext;
    if (state === "string") return null;
    return enumContext(parsed, tokens, offset);
}

export function enumMembersFor(parsed: ParsedProgram, enumName: string): EnumMember[] {
    const members: EnumMember[] = (parsed.enumMembers.get(enumName) ?? []).map((name) => ({ name }));
    if (parsed.importsStdlib) members.push(...(stdlib().enums.get(enumName) ?? []));
    const unique = new Map<string, EnumMember>();
    for (const member of members) if (!unique.has(member.name)) unique.set(member.name, member);
    return [...unique.values()].sort((a, b) => compareStrings(a.name, b.name));
}

export function featureFieldsFor(parsed: ParsedProgram, featureName: string): FeatureField[] {
    const fields = localFeatureFields(parsed, featureName);
    if (parsed.importsStdlib) {
        const feature = stdlib().features.get(featureName);
        if (feature) fields.push(...topLevelFields(feature));
    }
    return dedupeFields(fields);
}

// LSP items

export function completionItems(
    data: EnumCompletion | FeatureMapCompletion,
    replaceRange: Range
): CompletionItem[] {
    if (data instanceof EnumCompletion) {
        return data.members.map((member) => ({
            label: member.name,
            kind: CompletionItemKind.EnumMember,
            detail: `${data.enumName} enum member`,
            sortText: `0_${member.name}`,
            textEdit: { range: replaceRange, newText: member.name },
            documentation: markdown(
                `\`\`\`featurescript\n${data.enumName}.${member.name}\n\`\`\``,
                member.doc,
                member.module ? `Module: ${member.module}` : null
            )
        }));
    }
    return data.fields.map((field) => ({
        label: field.name,
        kind: CompletionItemKind.Field,
        detail: field.type ? `${data.featureName} field: ${field.type}` : `${data.featureName} field`,
        sortText: `0_${field.name}`,
        insertTextFormat: InsertTextFormat.Snippet,
        textEdit: { range: replaceRange, newText: `"${field.name}" : $0` },
        documentation: fieldMarkdown(field, data.featureName)
    }));
}

function fieldMarkdown(field: FeatureField, featureName: string): MarkupContent {
    const details: string[] = [];
    if (field.label) details.push(`Label: ${field.label}`);
    if (field.required != null) details.push(`Required: ${field.required ? "yes" : "no"}`);
    if (field.condition) details.push(`Condition: ${field.condition}`);
    if (field.defaultValue) details.push(`Default: ${field.defaultValue}`);
    if (field.predicate) details.push(`From predicate: ${field.predicate}`);
    details.push(`Feature: ${featureName}`);
    return markdown(
        `\`\`\`featurescript\n"${field.name}" : ${field.type || "value"}\n\`\`\``,
        details.map(escapeMarkdown).join("  \n"),
        field.description
    );
}

function markdown(...sections: (string | null | undefined)[]): MarkupContent {
    return { kind: MarkupKind.Markdown, value: sections.filter((section) => section).join("\n\n") };
}

export function escapeMarkdown(value: string): string {
    return value.replace(/([\\`*_{}[\]()#+\-.!|])/g, "\\$1");
}

// Context detection

function enumContext(parsed: ParsedProgram, tokens: Token[], offset: number): EnumCompletion | null {
    const currentIndex = tokenIndexAtCursor(tokens, offset);
    let dotIndex = -1;
    let replacementStart = offset;
    let replacementEnd = offset;

    if (currentIndex > 0 && isIdentifierToken(tokens[currentIndex])) {
        const previous = tokens[currentIndex - 1]!;
        if (previous.value === "." || previous.value === "?.") {
            dotIndex = currentIndex - 1;
            replacementStart = tokens[currentIndex]!.offset;
            replacementEnd = tokens[currentIndex]!.end;
        }
    }

    if (dotIndex < 0) {
        const index = lastTokenEndingBy(tokens, offset);
        if (index >= 0 && (tokens[index]!.value === "." || tokens[index]!.value === "?.")) dotIndex = index;
    }

    if (dotIndex < 1) return null;
    const enumToken = tokens[dotIndex - 1];
    if (!isIdentifierToken(enumToken)) return null;
    const members = enumMembersFor(parsed, enumToken.value);
    if (!members.length) return null;
    return new EnumCompletion(enumToken.value, members, replacementStart, replacementEnd);
}

function featureMapContext(parsed: ParsedProgram, tokens: Token[], offset: number): FeatureMapCompletion | null {
    const openIndex = currentOpenBrace(tokens, offset);
    if (openIndex < 0 || !expectingMapKey(tokens, openIndex, offset)) return null;
    const call = callForMap(tokens, openIndex);
    if (!call || call[1] !== 2) return null;
    const featureName = call[0];
    const fields = featureFieldsFor(parsed, featureName);
    if (!fields.length) return null;
    const existing = existingTopLevelKeys(tokens, openIndex);
    const available = fields.filter((field) => !existing.has(field.name));
    if (!available.length) return null;
    const [start, end] = mapKeyReplacement(tokens, openIndex, offset);
    return new FeatureMapCompletion(featureName, available, start, end);
}

function localFeatureFields(parsed: ParsedProgram, featureName: string): FeatureField[] {
    const node = parsed.nodes.find((node) => node.type === "FeatureDeclaration" && node.name === featureName);
    return node ? fieldsFromDefinitionTokens(parsed.tokens, node) : [];
}

function fieldsFromDefinitionTokens(tokens: Token[], node: AstNode): FeatureField[] {
    const scoped = tokens.filter((token) => node.start <= token.offset && token.end <= node.end);
    const at = (index: number): Token | undefined => scoped[index];
    const value = (index: number): string | null => at(index)?.value ?? null;
    const isDot = (index: number): boolean => value(index) === "." || value(index) === "?.";

    const fields: FeatureField[] = [];
    scoped.forEach((token, index) => {
        if (token.value === "definition") {
            const prop = at(index + 2);
            const typeToken = at(index + 4);
            if (isDot(index + 1) && isIdentifierToken(prop) && value(index + 3) === "is" && isIdentifierToken(typeToken)) {
                fields.push(definitionField(prop.value, typeToken.value));
            }
        }
        if (Object.hasOwn(VALIDATOR_TYPES, token.value) && value(index + 1) === "(" && value(index + 2) === "definition") {
            const prop = at(index + 4);
            if (isDot(index + 3) && isIdentifierToken(prop)) {
                fields.push(definitionField(prop.value, VALIDATOR_TYPES[token.value]!));
            }
        }
    });
    return dedupeFields(fields);
}

function definitionField(name: string, type: string | null): FeatureField {
    const field: FeatureField = { name, source: "precondition", type };
    if (type && ENUM_TYPE_NAME.test(type) && !NON_ENUM_TYPES.has(type)) field.enumType = type;
    return field;
}

function currentOpenBrace(tokens: Token[], offset: number): number {
    const stack: number[] = [];
    for (let index = 0; index < tokens.length; index++) {
        const token = tokens[index]!;
        if (token.offset >= offset) break;
        if (token.value === "{") stack.push(index);
        else if (token.value === "}" && stack.length) stack.pop();
    }
    return stack.length ? stack[stack.length - 1]! : -1;
}

function expectingMapKey(tokens: Token[], openIndex: number, offset: number): boolean {
    let expectingKey = true;
    let paren = 0;
    let bracket = 0;
    let brace = 0;
    for (const token of tokens.slice(openIndex + 1)) {
        if (token.offset >= offset) break;
        const value = token.value;
        if (value === "{") brace++;
        else if (value === "}") {
            if (brace === 0) break;
            brace--;
        } else if (value === "(") paren++;
        else if (value === ")") paren = Math.max(0, paren - 1);
        else if (value === "[") bracket++;
        else if (value === "]") bracket = Math.max(0, bracket - 1);
        else if (paren === 0 && bracket === 0 && brace === 0) {
            if (value === ":") expectingKey = false;
            else if (value === ",") expectingKey = true;
        }
    }
    return expectingKey;
}

/** The name of the function call containing the map, and which argument it is. */
function callForMap(tokens: Token[], openIndex: number): [string, number] | null {
    let depth = 0;
    let callOpen = -1;
    for (let index = openIndex - 1; index >= 0; index--) {
        const value = tokens[index]!.value;
        if (value === ")") depth++;
        else if (value === "(") {
            if (depth === 0) {
                callOpen = index;
                break;
            }
            depth--;
        }
    }
    if (callOpen < 1) return null;
    const callToken = tokens[callOpen - 1];
    if (!isIdentifierToken(callToken)) return null;
    return [callToken.value, argumentIndex(tokens, callOpen, openIndex)];
}

function argumentIndex(tokens: Token[], openParen: number, target: number): number {
    let argument = 0;
    let paren = 0;
    let bracket = 0;
    let brace = 0;
    for (const token of tokens.slice(openParen + 1, target)) {
        const value = token.value;
        if (value === "(") paren++;
        else if (value === ")") paren = Math.max(0, paren - 1);
        else if (value === "[") bracket++;
        else if (value === "]") bracket = Math.max(0, bracket - 1);
        else if (value === "{") brace++;
        else if (value === "}") brace = Math.max(0, brace - 1);
        else if (value === "," && paren === 0 && bracket === 0 && brace === 0) argument++;
    }
    return argument;
}

function existingTopLevelKeys(tokens: Token[], openIndex: number): Set<string> {
    const keys = new Set<string>();
    const close = matchingBrace(tokens, openIndex);
    const stop = close < 0 ? tokens.length : close;
    let paren = 0;
    let bracket = 0;
    let brace = 0;
    for (let index = openIndex + 1; index < stop; index++) {
        const token = tokens[index]!;
        const value = token.value;
        if (value === "{") brace++;
        else if (value === "}") brace = Math.max(0, brace - 1);
        else if (value === "(") paren++;
        else if (value === ")") paren = Math.max(0, paren - 1);
        else if (value === "[") bracket++;
        else if (value === "]") bracket = Math.max(0, bracket - 1);
        if (paren || bracket || brace) continue;
        const nextToken = tokens[index + 1];
        if ((token.kind === "string" || isIdentifierToken(token)) && nextToken !== undefined && nextToken.value === ":") {
            keys.add(unquote(value));
        }
    }
    return keys;
}

function mapKeyReplacement(tokens: Token[], openIndex: number, offset: number): [number, number] {
    const index = tokenIndexAtCursor(tokens, offset);
    if (index > openIndex) {
        const token = tokens[index]!;
        if (token.kind === "string") {
            const quote = token.value[0]!;
            const closed = token.value.length > 1 && token.value.endsWith(quote);
            return [token.offset, closed ? token.end : offset];
        }
        if (isIdentifierToken(token)) return [token.offset, token.end];
    }
    return [offset, offset];
}

function matchingBrace(tokens: Token[], openIndex: number): number {
    let depth = 0;
    for (let index = openIndex; index < tokens.length; index++) {
        if (tokens[index]!.value === "{") depth++;
        else if (tokens[index]!.value === "}") {
            depth--;
            if (depth === 0) return index;
        }
    }
    return -1;
}

function tokenIndexAtCursor(tokens: Token[], offset: number): number {
    return tokens.findIndex((token) => token.offset <= offset && offset <= token.end && token.end > token.offset);
}

function lastTokenEndingBy(tokens: Token[], offset: number): number {
    for (let index = tokens.length - 1; index >= 0; index--) if (tokens[index]!.end <= offset) return index;
    return -1;
}

function unquote(value: string): string {
    if (value.length >= 2 && value[0] === value[value.length - 1] && (value[0] === '"' || value[0] === "'")) {
        return value.slice(1, -1);
    }
    return value;
}

/** "comment", "string", or "normal" for the text just before offset. */
function lexicalState(source: string, offset: number): "comment" | "string" | "normal" {
    let state: "normal" | "line_comment" | "block_comment" | "string" = "normal";
    let quote = "";
    let index = 0;
    const limit = Math.min(offset, source.length);
    while (index < limit) {
        const char = source[index]!;
        const following = index + 1 < source.length ? source[index + 1]! : "";
        if (state === "line_comment") {
            if (char === "\n") state = "normal";
        } else if (state === "block_comment") {
            if (char === "*" && following === "/") {
                index++;
                state = "normal";
            }
        } else if (state === "string") {
            if (char === "\\") index++;
            else if (char === quote) state = "normal";
        } else if (char === "/" && following === "/") {
            index++;
            state = "line_comment";
        } else if (char === "/" && following === "*") {
            index++;
            state = "block_comment";
        } else if (char === '"' || char === "'") {
            quote = char;
            state = "string";
        }
        index++;
    }
    if (state === "line_comment" || state === "block_comment") return "comment";
    return state;
}
