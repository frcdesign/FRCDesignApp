/**
 * The strings a FeatureScript shows its users, for auditing their wording (`fs strings`).
 *
 * Found in the source, not by running it: annotations' names and descriptions, errors, warnings and info messages, the
 * messages of empty selections, and lookup tables' level names. A string built with `~` is shown as written, e.g.
 * `"The " ~ name ~ " has no length."`.
 */

import { scan, type Token } from "../lsp/scanner.ts";
import { strip } from "../util/text.ts";

/** Annotation keys whose values are shown, by what they're called in the output */
export const ANNOTATION_KEYS: Record<string, string> = {
    '"Feature Type Name"': "feature name",
    '"Feature Type Description"': "feature description",
    '"Name"': "name",
    '"Description"': "description",
    '"Group Name"': "group",
    '"Item name"': "array item name",
    '"Item label template"': "array item label",
    '"Column Name"': "column name"
};

/** Calls whose arguments are shown, by the argument's index, and what they're called in the output */
export const CALLS: Record<string, [number, string]> = {
    regenError: [0, "error"],
    reportFeatureWarning: [2, "warning"],
    reportFeatureInfo: [2, "info"],
    reportFeatureError: [2, "error"],
    verifyNonemptyQuery: [3, "empty selection"]
};

/** Lookup table levels' names (in generated tables) */
export const TABLE_KEYS: Record<string, string> = { '"displayName"': "lookup table level" };

export class UserString {
    constructor(
        /** 1-based */
        public line: number,
        public kind: string,
        public text: string
    ) {}
}

/** The user-facing strings in a file's source, in order. Lookup table level names are listed once each. */
export function userStrings(source: string): UserString[] {
    const tokens = scan(source).tokens.filter((token) => token.kind !== "eof");
    const found: UserString[] = [];
    const levels = new Set<string>();
    tokens.forEach((token, index) => {
        const following = tokens[index + 1];
        if (following === undefined) return;
        if (token.kind === "string" && Object.hasOwn(TABLE_KEYS, token.value) && following.value === ":") {
            const text = expression(source, tokens, index + 2, [",", "}"]);
            if (!levels.has(text)) {
                levels.add(text);
                found.push(new UserString(token.line + 1, TABLE_KEYS[token.value]!, text));
            }
        } else if (token.kind === "string" && Object.hasOwn(ANNOTATION_KEYS, token.value) && following.value === ":") {
            let kind = ANNOTATION_KEYS[token.value]!;
            if (kind === "name" && annotatesEnumValue(tokens, index)) kind = "enum value";
            found.push(new UserString(token.line + 1, kind, expression(source, tokens, index + 2, [",", "}"])));
        } else if (token.kind === "identifier" && Object.hasOwn(CALLS, token.value) && following.value === "(") {
            // Not where it's declared
            if (index > 0 && tokens[index - 1]!.value === "function") return;
            const [argument, kind] = CALLS[token.value]!;
            const args = callArguments(source, tokens, index + 1);
            if (argument < args.length && args[argument]) found.push(new UserString(token.line + 1, kind, args[argument]!));
        }
    });
    return found;
}

/** Whether the annotation map with the key at `tokens[key]` is on an enum's value (a name followed by `,` or `}`). */
function annotatesEnumValue(tokens: Token[], key: number): boolean {
    let depth = 0;
    for (let position = key; position < tokens.length; position++) {
        const token = tokens[position]!;
        if (token.kind === "string") continue;
        if (["(", "[", "{"].includes(token.value)) {
            depth += 1;
        } else if ([")", "]", "}"].includes(token.value)) {
            if (depth === 0) {
                const after = tokens.slice(position + 1, position + 3);
                return after.length === 2 && after[0]!.kind === "identifier" && [",", "}"].includes(after[1]!.value);
            }
            depth -= 1;
        }
    }
    return false;
}

/** The source of the expression starting at `tokens[start]`, up to one of `ends` outside brackets. */
function expression(source: string, tokens: Token[], start: number, ends: string[]): string {
    let depth = 0;
    let position = start;
    while (position < tokens.length) {
        const token = tokens[position]!;
        if (token.kind !== "string") {
            if (["(", "[", "{"].includes(token.value)) {
                depth += 1;
            } else if ([")", "]", "}"].includes(token.value)) {
                if (depth === 0) break;
                depth -= 1;
            } else if (depth === 0 && ends.includes(token.value)) {
                break;
            }
        }
        position += 1;
    }
    if (position === start) return "";
    return oneLine(source.slice(tokens[start]!.offset, tokens[position - 1]!.end));
}

/** The source of each argument of the call whose `(` is `tokens[openParen]`. */
function callArguments(source: string, tokens: Token[], openParen: number): string[] {
    const args: string[] = [];
    let position = openParen + 1;
    while (position < tokens.length && tokens[position]!.value !== ")") {
        const start = position;
        let depth = 0;
        while (position < tokens.length) {
            const token = tokens[position]!;
            if (token.kind !== "string") {
                if (["(", "[", "{"].includes(token.value)) {
                    depth += 1;
                } else if ([")", "]", "}"].includes(token.value)) {
                    if (depth === 0) break;
                    depth -= 1;
                } else if (depth === 0 && token.value === ",") {
                    break;
                }
            }
            position += 1;
        }
        args.push(position > start ? oneLine(source.slice(tokens[start]!.offset, tokens[position - 1]!.end)) : "");
        if (position < tokens.length && tokens[position]!.value === ",") position += 1;
    }
    return args;
}

function oneLine(text: string): string {
    return strip(text.replace(/\s+/g, " "));
}
