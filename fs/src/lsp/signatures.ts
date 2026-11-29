/** Signatures of functions, predicates, and features, for hovers and signature help. */

import { leadingDocComment } from "./doc-comments.ts";
import { DocComment, paramMarkdown, parseDoc } from "./fsdoc.ts";
import type { Token } from "./scanner.ts";
import { partition } from "../util/text.ts";

// How many lines a declaration's parameters may span
const MAX_SIGNATURE_LINES = 12;

/** A callable's signature, like FsDoc's: `opExtrude(context is Context, id is Id, definition is map)`. */
export class Signature {
    name: string;
    /** Each parameter as written, e.g. "definition is map" */
    parameters: string[];
    returns: string | null;
    doc: DocComment | null;

    constructor(
        name: string,
        parameters: string[],
        returns: string | null = null,
        doc: DocComment | null = null
    ) {
        this.name = name;
        this.parameters = parameters;
        this.returns = returns;
        this.doc = doc;
    }

    get label(): string {
        const returns = this.returns ? ` returns ${this.returns}` : "";
        return `${this.name}(${this.parameters.join(", ")})${returns}`;
    }

    /** Where each parameter is in the label. */
    parameterOffsets(): [number, number][] {
        const offsets: [number, number][] = [];
        let position = this.name.length + 1;
        for (const parameter of this.parameters) {
            offsets.push([position, position + parameter.length]);
            position += parameter.length + 2;
        }
        return offsets;
    }

    parameterDoc(index: number): string | null {
        if (this.doc === null || index >= this.parameters.length) return null;
        const [name, , type] = partition(this.parameters[index]!, " is ");
        const item = this.doc.param(name.trim());
        return item ? paramMarkdown(item, type.trim() || null) : null;
    }
}

/**
 * The signature of a declaration of name, like `export function f(a is A) returns B`, or
 * `export const f = function(...)`, or a feature's
 * `defineFeature(function(context is Context, id is Id, definition is map)`.
 */
export function parseSignature(name: string, declaration: string): Signature | null {
    let start = declaration.indexOf("(");
    if (start < 0) return null;
    if (declaration.includes("defineFeature")) {
        start = declaration.indexOf("(", Math.max(declaration.indexOf("function"), 0));
        if (declaration.indexOf("function") < 0) {
            // Python's find returns -1, from which it searches the last character
            start = declaration.indexOf("(", declaration.length - 1);
        }
        if (start < 0) return null;
    }
    let depth = 0;
    for (let index = start; index < declaration.length; index++) {
        const char = declaration[index];
        if (char === "(") depth++;
        else if (char === ")") {
            depth--;
            if (depth === 0) {
                const inside = declaration.slice(start + 1, index);
                const returns = /^\s*returns\s+([A-Za-z_][\w.]*)/.exec(declaration.slice(index + 1));
                const parameters = split(inside).map((part) => part.replace(/\s+/g, " ").trim());
                return new Signature(
                    name,
                    parameters.filter((part) => part),
                    returns ? returns[1]! : null
                );
            }
        }
    }
    return null;
}

/** Splits parameters at commas which aren't nested. */
function split(text: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let index = 0; index < text.length; index++) {
        const char = text[index]!;
        if ("([{".includes(char)) depth++;
        else if (")]}".includes(char)) depth--;
        else if (char === "," && depth === 0) {
            parts.push(text.slice(start, index));
            start = index + 1;
        }
    }
    parts.push(text.slice(start));
    return parts;
}

/** A declaration's text up to its body, from the line it starts on. */
export function declarationText(lines: string[], line: number): string {
    const parts: string[] = [];
    let depth = 0;
    for (let text of lines.slice(line, line + MAX_SIGNATURE_LINES)) {
        text = text.replace(/\/\/.*/, "");
        parts.push(text.trim());
        depth += (text.match(/\(/g)?.length ?? 0) - (text.match(/\)/g)?.length ?? 0);
        if (depth <= 0 && text.includes(")")) break;
    }
    return parts.join(" ");
}

/** The signature of the declaration of name on line of source, with its doc comment. */
export function sourceSignature(source: string, name: string, line: number): Signature | null {
    const lines = source.split("\n");
    const signature = parseSignature(name, declarationText(lines, line));
    if (signature !== null) {
        const doc = leadingDocComment(lines, line);
        signature.doc = doc ? parseDoc(doc) : null;
    }
    return signature;
}

/** A call the cursor is in. */
export interface Call {
    callee: Token;
    /** Which argument the cursor is in */
    argument: number;
}

/** The innermost call whose parentheses hold offset. */
export function callAt(tokens: Token[], offset: number): Call | null {
    // [opening token, the token before it, commas]
    let stack: [Token, Token | null, number][] = [];
    let previous: Token | null = null;
    for (const token of tokens) {
        if (token.offset >= offset) break;
        const value = token.value;
        if (value === "(" || value === "[" || value === "{") stack.push([token, previous, 0]);
        else if (value === ")" || value === "]" || value === "}") stack.pop();
        else if (value === "," && stack.length) stack[stack.length - 1]![2]++;
        else if (value === ";") {
            // A statement ended, so any call before it did too
            stack = stack.filter((entry) => entry[0].value === "{");
        }
        previous = token;
    }
    for (const [opening, before, commas] of [...stack].reverse()) {
        if (opening.value === "(") {
            if (before !== null && before.kind === "identifier") return { callee: before, argument: commas };
            return null;
        }
    }
    return null;
}
