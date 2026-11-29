/**
 * Cheap, high-confidence syntax diagnostics.
 *
 * The parser is deliberately tolerant, so this only reports problems which are unambiguous from
 * the token stream: unbalanced brackets, unterminated strings/comments, and characters or
 * operators FeatureScript doesn't have. Real compile errors still come from Onshape (see `fs push`).
 */

import type { ParsedProgram } from "./parser.ts";
import type { Token } from "./scanner.ts";

export const SOURCE = "featurescript";

export interface Position {
    line: number;
    character: number;
}

export interface Range {
    start: Position;
    end: Position;
}

/** The shape of an LSP diagnostic, without depending on the protocol's packages. */
export interface Diagnostic {
    range: Range;
    message: string;
    /** 1: error, 2: warning, 3: information, 4: hint */
    severity: 1 | 2 | 3 | 4;
    source: string;
    code?: string;
    tags?: number[];
}

// Built-in type names, which Onshape's parser treats as their own token, so they can't name anything
const RESERVED_TYPE_NAMES = new Set(["boolean", "number", "string", "array", "map", "box", "builtin"]);

const OPENERS: Record<string, string> = { "(": ")", "[": "]", "{": "}", "?[": "]" };
const CLOSERS = new Set([")", "]", "}"]);

/** Python's `repr` of a short string, for messages. */
export function pyRepr(value: string): string {
    if (value.includes("'") && !value.includes('"')) return `"${value}"`;
    return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

export function diagnostics(parsed: ParsedProgram): Diagnostic[] {
    const results: Diagnostic[] = [];
    const lineMap = parsed.lineMap;

    const offsetsRange = (start: number, end: number): Range => {
        const [startLine, startCharacter] = lineMap.position(start);
        const [endLine, endCharacter] = lineMap.position(end);
        return {
            start: { line: startLine, character: startCharacter },
            end: { line: endLine, character: endCharacter }
        };
    };

    const error = (token: Token, message: string): void => {
        results.push({
            range: offsetsRange(token.offset, token.end),
            message,
            severity: 1,
            source: SOURCE
        });
    };

    for (const [start, end, kind] of parsed.unterminated) {
        results.push({
            range: offsetsRange(start, Math.min(end, start + 2)),
            message: `Unterminated ${kind}.`,
            severity: 1,
            source: SOURCE
        });
    }

    const previous = new Map<number, string | null>();
    parsed.tokens.forEach((token, index) => {
        previous.set(token.offset, index ? parsed.tokens[index - 1]!.value : null);
    });
    for (const hint of parsed.hints) {
        const before = previous.get(hint.token.offset);
        if (
            hint.modifiers.includes("declaration") &&
            RESERVED_TYPE_NAMES.has(hint.token.value) &&
            // A type, e.g. in an arrow function's parameters: `(name is string) => ...`
            !(before === "is" || before === "returns" || before === "as")
        ) {
            error(
                hint.token,
                `'${hint.token.value}' is a built-in type name, which FeatureScript reserves; rename it.`
            );
        }
    }

    const stack: Token[] = [];
    for (const token of parsed.tokens) {
        if (token.kind === "invalid") {
            if (token.value === "++" || token.value === "--") {
                error(
                    token,
                    `FeatureScript has no ${token.value} operator; use ${token.value[0]}= 1 instead.`
                );
            } else {
                error(token, `Unexpected character ${pyRepr(token.value)}.`);
            }
        } else if (token.kind === "operator" || token.kind === "punctuation") {
            if (token.value in OPENERS) {
                stack.push(token);
            } else if (CLOSERS.has(token.value)) {
                if (stack.length && OPENERS[stack[stack.length - 1]!.value] === token.value) {
                    stack.pop();
                } else if (stack.some((opener) => OPENERS[opener.value] === token.value)) {
                    // Recover by closing everything opened since the matching bracket
                    while (OPENERS[stack[stack.length - 1]!.value] !== token.value) {
                        const unclosed = stack.pop()!;
                        error(
                            unclosed,
                            `'${unclosed.value}' is never closed (expected '${OPENERS[unclosed.value]}').`
                        );
                    }
                    stack.pop();
                } else {
                    error(token, `Unmatched '${token.value}'.`);
                }
            }
        }
    }
    for (const unclosed of stack) {
        error(unclosed, `'${unclosed.value}' is never closed (expected '${OPENERS[unclosed.value]}').`);
    }
    return results;
}
