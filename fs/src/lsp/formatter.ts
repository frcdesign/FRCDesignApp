/**
 * Formats FeatureScript source, in the style of Onshape's std library.
 *
 * Line breaks are kept as written. Blocks are indented 4 spaces past the line with their `{`; lines continuing a
 * statement keep their indentation relative to its first line, as written; spacing within a line follows the rules
 * std keeps (see `gap`). Trailing whitespace is removed, tabs in indentation become 4 spaces, runs of more than
 * `MAX_BLANK_LINES` blank lines are shortened, and the file ends with one newline. Formatting is idempotent.
 */

import { type RawGroup, rawTokens } from "./scanner.ts";
import { rstrip, strip, lstrip } from "../util/text.ts";

export const INDENT = 4;
export const MAX_BLANK_LINES = 2;

const SPACED_OPERATORS = new Set([
    "=", "==", "!=", "<=", ">=", "&&", "||", "?", "+=", "-=", "*=", "/=", "^=", "%=", "~=", "??", "??=", "||=", "&&="
]);
const SPACED_KEYWORDS = new Set(["if", "for", "while", "catch", "switch"]);
// Words which aren't function names before a `(`
const NOT_CALLS = new Set([
    "if", "for", "while", "catch", "switch", "return", "in", "is", "as", "throw", "function", "else", "precondition",
    "annotation", "typecheck", "typeconvert", "returns", "new", "case", "silent", "try"
]);
// What can come before a `{` which opens a map (rather than a block)
const LITERAL_BEFORE = new Set(["=", "(", ",", ":", "[", "?", "return", "annotation", "throw", "{", "=>"]);
const OPERATOR_KINDS = new Set<string>(["operator"]);
const OPENERS = new Set(["(", "[", "{"]);
const CLOSERS = new Set([")", "]", "}"]);

interface FToken {
    kind: RawGroup;
    value: string;
    start: number;
    end: number;
    line: number;
}

/** The statement being formatted: its first line's indentation as written and as formatted. */
class Statement {
    open = false;
    depth = 0;
    annotation = false;
    functionLiteral = false;
    constructor(
        public written: number,
        public formatted: number
    ) {}
}

interface Block {
    contents: number;
    close: number;
    outer: Statement;
}

type Bracket = [value: string, isBlock: boolean, indent: number, before: string | null];

function isComment(kind: string): boolean {
    return kind === "line_comment" || kind === "block_comment";
}

function countNewlines(text: string, start: number, end: number): number {
    let count = 0;
    for (let i = text.indexOf("\n", start); i !== -1 && i < end; i = text.indexOf("\n", i + 1)) count++;
    return count;
}

function lex(source: string): FToken[] {
    const tokens: FToken[] = [];
    let line = 0;
    let position = 0;
    for (const match of rawTokens(source)) {
        line += countNewlines(source, position, match.start);
        position = match.start;
        if (match.group !== "space") {
            tokens.push({ kind: match.group, value: match.value, start: match.start, end: match.end, line });
        }
    }
    return tokens;
}

function indentation(line: string): number {
    const expanded = line.replaceAll("\t", " ".repeat(INDENT));
    return expanded.length - lstrip(expanded, " ").length;
}

/** The source, formatted. Only whitespace changes: if anything else would, the source is returned as it is. */
export function formatSource(source: string): string {
    source = source.replaceAll("\r\n", "\n");
    const lines = checkedLines(source);
    return lines === null ? source : joinLines(lines);
}

/** The source's lines, formatted (see `formatLines`), if only whitespace changes (as it should). */
export function checkedLines(source: string): (string | null)[] | null {
    const lines = formatLines(source);
    return sameTokens(source, joinLines(lines)) ? lines : null;
}

export function joinLines(lines: (string | null)[]): string {
    let result = "";
    for (const line of lines) if (line !== null) result += line + "\n";
    return result;
}

/** Whether two sources have the same tokens (ignoring the whitespace starting and ending comments' lines). */
export function sameTokens(source: string, formatted: string): boolean {
    function* values(text: string): Generator<string> {
        for (const match of rawTokens(text)) {
            if (match.group === "space") continue;
            yield isComment(match.group)
                ? match.value
                      .split("\n")
                      .map((line) => strip(line))
                      .join("\n")
                : match.value;
        }
    }
    const a = values(source);
    const b = values(formatted);
    for (;;) {
        const x = a.next();
        const y = b.next();
        if (x.done && y.done) return true;
        if (x.done !== y.done || x.value !== y.value) return false;
    }
}

/** Whether a file is generated (and so formatted by what generates it, like `fs gen`), by its name. */
export function isGenerated(path: string): boolean {
    return path.endsWith(".gen.fs");
}

/** Each of the source's lines (split on newlines), formatted, or null for ones which are removed. */
function formatLines(source: string): (string | null)[] {
    const lines = source.split("\n");
    const tokens = lex(source);

    // Lines inside a multi-line string or block comment (after its first line) aren't touched, but block comments'
    // lines move with their first line
    const inside = new Map<number, [number, RawGroup]>();
    for (const token of tokens) {
        if ((token.kind === "string" || token.kind === "block_comment") && token.value.includes("\n")) {
            const last = token.line + countNewlines(token.value, 0, token.value.length);
            for (let line = token.line + 1; line <= last; line++) inside.set(line, [token.line, token.kind]);
        }
    }

    const firstToken = new Map<number, number>();
    const lineTokens = new Map<number, FToken[]>();
    tokens.forEach((token, index) => {
        if (!firstToken.has(token.line)) firstToken.set(token.line, index);
        const list = lineTokens.get(token.line);
        if (list) list.push(token);
        else lineTokens.set(token.line, [token]);
    });

    const formattedIndent = new Map<number, number>();
    let statement = new Statement(0, 0);
    const blocks: Block[] = [];
    const brackets: Bracket[] = [];
    let previous: FToken | null = null;
    let closedParenHead: string | null = null;
    let closedBlockIndent = 0;
    let previousClosedBlock = false;

    const blockLevel = (): number => (blocks.length ? blocks[blocks.length - 1]!.contents : 0);

    const opensBlockHere = (): boolean => {
        if (previous !== null && previous.value === ")" && closedParenHead === "switch") return false;
        return opensBlock(previous, !brackets.length || brackets[brackets.length - 1]![1]);
    };

    const headerIndent = (): number | null => {
        if (previous !== null && previous.value === "precondition") {
            return formattedIndent.get(previous.line) ?? statement.formatted;
        }
        if (previous !== null && previous.value === "}" && previousClosedBlock) return closedBlockIndent;
        if (statement.depth === 0 && !statement.functionLiteral) return statement.formatted;
        return null;
    };

    lines.forEach((text, lineNumber) => {
        const insideEntry = inside.get(lineNumber);
        if (insideEntry !== undefined) {
            const [first, kind] = insideEntry;
            if (kind === "block_comment" && formattedIndent.has(first)) {
                const delta = formattedIndent.get(first)! - indentation(lines[first]!);
                formattedIndent.set(lineNumber, strip(text) ? Math.max(0, indentation(text) + delta) : 0);
            }
            return;
        }
        if (!strip(text)) return;
        const firstIndex = firstToken.get(lineNumber);
        const token = firstIndex !== undefined ? tokens[firstIndex]! : null;
        const written = indentation(text);
        if (token === null) {
            formattedIndent.set(lineNumber, written);
            return;
        }

        const isCode = !isComment(token.kind);
        let indent: number;
        let header: number | null;
        if (isCode && token.value === "}" && brackets.length && brackets[brackets.length - 1]![1]) {
            indent = blocks[blocks.length - 1]!.close;
        } else if (isCode && token.value === "{" && opensBlockHere() && (header = headerIndent()) !== null) {
            indent = header;
        } else if (isCode && token.value === "precondition" && statement.open) {
            indent = statement.formatted + (statement.depth > 0 || statement.functionLiteral ? INDENT : 0);
        } else if (statement.open) {
            indent = statement.formatted + Math.max(0, written - statement.written);
        } else {
            indent = blockLevel();
        }
        formattedIndent.set(lineNumber, indent);
        if (!statement.open && !(isCode && (token.value === "}" || token.value === "{"))) {
            statement = new Statement(written, indent);
        }

        let index = firstIndex!;
        while (index < tokens.length && tokens[index]!.line === lineNumber) {
            const current = tokens[index]!;
            index++;
            if (isComment(current.kind)) continue;
            const value = current.value;
            let closedBlock = false;
            if (value === "{" && opensBlockHere()) {
                const blockHeader =
                    token === current || statement.depth > 0 || statement.functionLiteral ? indent : headerIndent()!;
                blocks.push({ contents: blockHeader + INDENT, close: blockHeader, outer: statement });
                brackets.push(["{", true, blockHeader, null]);
                statement = new Statement(written, blockHeader + INDENT);
            } else if (OPENERS.has(value)) {
                brackets.push([value, false, indent, previous !== null ? previous.value : null]);
                statement.depth += 1;
                statement.open = true;
            } else if (CLOSERS.has(value)) {
                if (brackets.length && brackets[brackets.length - 1]![1] && value === "}") {
                    brackets.pop();
                    const block = blocks.pop()!;
                    closedBlockIndent = block.close;
                    closedBlock = true;
                    statement = block.outer;
                    statement.open = statement.depth > 0 || statement.functionLiteral;
                } else if (brackets.length) {
                    closedParenHead = brackets.pop()![3];
                    statement.depth = Math.max(0, statement.depth - 1);
                    if (statement.depth === 0 && statement.annotation && value === "}") statement.open = false;
                }
            } else if (value === ";" && statement.depth === 0) {
                statement.open = false;
            } else {
                if (!statement.open && value === "annotation") statement.annotation = true;
                if (
                    value === "function" &&
                    statement.open &&
                    index < tokens.length &&
                    tokens[index]!.value === "("
                ) {
                    statement.functionLiteral = true;
                }
                statement.open = true;
            }
            previousClosedBlock = closedBlock;
            previous = current;
        }
    });

    const results: (string | null)[] = [];
    let blank = 0;
    lines.forEach((text, lineNumber) => {
        const insideEntry = inside.get(lineNumber);
        if (insideEntry !== undefined && insideEntry[1] === "string") {
            results.push(text);
            blank = 0;
            return;
        }
        const stripped = strip(text);
        if (!stripped) {
            blank += 1;
            results.push(blank <= MAX_BLANK_LINES ? "" : null);
            return;
        }
        blank = 0;
        const content =
            insideEntry !== undefined
                ? lstrip(rstrip(text), " \t")
                : spaceLine(source, lineTokens.get(lineNumber) ?? []);
        results.push(" ".repeat(formattedIndent.get(lineNumber) ?? indentation(text)) + content);
    });
    for (let lineNumber = results.length - 1; lineNumber >= 0; lineNumber--) {
        if (results[lineNumber]) break;
        results[lineNumber] = null;
    }
    return results;
}

/** Whether a `{` after previous opens a block (rather than a map). */
function opensBlock(previous: FToken | null, inBlock: boolean): boolean {
    if (previous === null) return true;
    if (previous.value === "{") return inBlock;
    if (LITERAL_BEFORE.has(previous.value)) return false;
    if (OPERATOR_KINDS.has(previous.kind)) return false;
    return true;
}

/** A line's tokens, with the spacing between them fixed (see `gap`). */
function spaceLine(source: string, tokens: FToken[]): string {
    const parts: string[] = [];
    tokens.forEach((token, index) => {
        if (index) {
            const previous = tokens[index - 1]!;
            parts.push(gap(previous, token, source.slice(previous.end, token.start)));
        }
        parts.push(token.value.split("\n", 1)[0]!);
    });
    return rstrip(parts.join(""));
}

/** The space between two tokens on a line (`written` is what's there). */
function gap(before: FToken, after: FToken, written: string): string {
    const collapsed = written ? " " : "";
    if (isComment(after.kind)) return written || " ";
    if (isComment(before.kind)) return collapsed;
    const a = before.value;
    const b = after.value;
    if (b === "," || b === ";") return "";
    if (a === "," || a === ";") return " ";
    if (a === "(" || a === "[" || b === ")" || b === "]") return "";
    if (b === "(") {
        if (SPACED_KEYWORDS.has(a)) return " ";
        if (before.kind === "identifier" && !NOT_CALLS.has(a)) return "";
        return collapsed;
    }
    // Before an operator or a colon, a run of spaces is kept, for columns lined up (as std's value bounds are)
    if (SPACED_OPERATORS.has(b) || b === ":") return written && strip(written, " ") === "" ? written : " ";
    if (SPACED_OPERATORS.has(a) || a === ":") return " ";
    if (a === "{" && b === "}") return collapsed;
    if (a === "{" || b === "}" || b === "{") return " ";
    return collapsed;
}

/**
 * The changes formatting source makes, as [start, end, new text] replacements of its text, in order: each replaces a
 * run of lines that changed, so an editor's undo and cursor see little change.
 */
export function edits(source: string): [number, number, string][] {
    if (source.includes("\r")) {
        const formatted = formatSource(source);
        return formatted === source ? [] : [[0, source.length, formatted]];
    }
    const lines = checkedLines(source);
    if (lines === null) return [];
    const old = source.split("\n");
    if (source.endsWith("\n")) {
        old.pop();
        lines.pop();
    }
    const starts = [0];
    for (const line of old) starts.push(Math.min(starts[starts.length - 1]! + line.length + 1, source.length));
    const results: [number, number, string][] = [];
    lines.forEach((line, number) => {
        const replacement = line === null ? "" : line + "\n";
        if (source.slice(starts[number], starts[number + 1]) === replacement) return;
        const last = results[results.length - 1];
        if (last && last[1] === starts[number]) {
            results.pop();
            results.push([last[0], starts[number + 1]!, last[2] + replacement]);
        } else {
            results.push([starts[number]!, starts[number + 1]!, replacement]);
        }
    });
    return results;
}
