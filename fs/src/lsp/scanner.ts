/**
 * Tokenizes FeatureScript source.
 *
 * Offsets index into the JavaScript string (UTF-16 code units), so `line`/`character` follow
 * the LSP convention as they are and can be sent to the client as-is.
 */

export type TokenKind =
    | "identifier"
    | "atIdentifier"
    | "keyword"
    | "number"
    | "string"
    | "operator"
    | "punctuation"
    | "invalid"
    | "eof";

export const KEYWORDS: ReadonlySet<string> = new Set([
    "FeatureScript",
    "annotation",
    "enum",
    "export",
    "function",
    "import",
    "operator",
    "precondition",
    "predicate",
    "returns",
    "type",
    "typecheck",
    "typeconvert",
    "as",
    "is",
    "new",
    "if",
    "else",
    "break",
    "const",
    "continue",
    "for",
    "in",
    "return",
    "var",
    "while",
    "try",
    "catch",
    "throw",
    "false",
    "true",
    "undefined",
    "inf",
    "assert",
    "case",
    "default",
    "do",
    "switch"
]);

export const ASSIGNMENT_OPERATORS: ReadonlySet<string> = new Set([
    "=",
    "+=",
    "-=",
    "*=",
    "/=",
    "^=",
    "%=",
    "||=",
    "&&=",
    "??=",
    "~="
]);

// Order matters: earlier entries win when several match
export const MULTI_CHAR_OPERATORS = [
    "?[]",
    "??=",
    "||=",
    "&&=",
    "?.",
    "?[",
    "::",
    "=>",
    "->",
    "<=",
    ">=",
    "==",
    "!=",
    "+=",
    "-=",
    "*=",
    "/=",
    "^=",
    "%=",
    "~=",
    "??",
    "&&",
    "||",
    "++",
    "--"
];
const SINGLE_CHAR_OPERATORS = "+-*/%^~<>!=?:";
const PUNCTUATION = "{}()[],;.";

export class Token {
    constructor(
        public kind: TokenKind,
        public value: string,
        public offset: number,
        public end: number,
        public line: number,
        public character: number,
        public endLine: number,
        public endCharacter: number
    ) {}

    toString(): string {
        return `Token(${this.kind}, ${JSON.stringify(this.value)}, ${this.line}:${this.character})`;
    }
}

export function isIdentifierToken(token: Token | null | undefined): token is Token {
    return token != null && (token.kind === "identifier" || token.kind === "keyword");
}

function escapeRegex(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
}

const GROUPS = [
    "space",
    "line_comment",
    "block_comment",
    "string",
    "number",
    "at_identifier",
    "identifier",
    "operator",
    "punctuation",
    "invalid"
] as const;

const TOKEN_PATTERN = new RegExp(
    [
        String.raw`([ \t\r\n]+)`,
        String.raw`(//[^\n]*)`,
        String.raw`(/\*[\s\S]*?(?:\*/|$))`,
        String.raw`("(?:[^"\\]|\\[\s\S])*(?:"|$)|'(?:[^'\\]|\\[\s\S])*(?:'|$))`,
        String.raw`((?:\d+|\.\d+)(?:\.\d+|\.)?(?:[eE][+-]?\d+)?)`,
        String.raw`(@[A-Za-z_][A-Za-z0-9_]*)`,
        String.raw`([A-Za-z_][A-Za-z0-9_]*)`,
        "(" +
            MULTI_CHAR_OPERATORS.map(escapeRegex).join("|") +
            "|[" +
            escapeRegex(SINGLE_CHAR_OPERATORS) +
            "])",
        "([" + escapeRegex(PUNCTUATION) + "])",
        String.raw`([\s\S])`
    ].join("|"),
    "gy"
);

/** Converts string offsets into (line, UTF-16 character) positions. */
export class LineMap {
    readonly lineStarts: number[];

    constructor(readonly source: string) {
        this.lineStarts = [0];
        for (let i = source.indexOf("\n"); i !== -1; i = source.indexOf("\n", i + 1)) {
            this.lineStarts.push(i + 1);
        }
    }

    position(offset: number): [number, number] {
        // bisect_right(lineStarts, offset) - 1
        let lo = 0;
        let hi = this.lineStarts.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (offset < this.lineStarts[mid]!) hi = mid;
            else lo = mid + 1;
        }
        const line = lo - 1;
        return [line, offset - this.lineStarts[line]!];
    }

    /** The inverse of position. */
    offset(line: number, character: number): number {
        line = Math.min(Math.max(line, 0), this.lineStarts.length - 1);
        return Math.min(this.lineStarts[line]! + character, this.source.length);
    }
}

export type Unterminated = [start: number, end: number, kind: "comment" | "string"];

export class ScanResult {
    /**
     * @param tokens The tokens, ending with an eof token. Comments and whitespace are dropped.
     * @param lineMap Converts offsets in the source to positions.
     * @param unterminated The (start, end) offsets of unterminated strings and block comments.
     */
    constructor(
        public tokens: Token[],
        public lineMap: LineMap,
        public unterminated: Unterminated[]
    ) {}
}

export type RawGroup = (typeof GROUPS)[number];

/** A match of the token pattern, including spaces and comments (the formatter needs them). */
export interface RawToken {
    group: RawGroup;
    value: string;
    start: number;
    end: number;
}

/** Every match of the token pattern, as Python's `_TOKEN_PATTERN.finditer`, with its group's name. */
export function* rawTokens(source: string): Generator<RawToken> {
    const pattern = new RegExp(TOKEN_PATTERN);
    pattern.lastIndex = 0;
    while (pattern.lastIndex < source.length) {
        const match = pattern.exec(source);
        if (!match) break;
        let groupIndex = 1;
        while (match[groupIndex] === undefined) groupIndex++;
        yield { group: GROUPS[groupIndex - 1]!, value: match[0], start: match.index, end: match.index + match[0].length };
    }
}

export function scan(source: string): ScanResult {
    const lineMap = new LineMap(source);
    const tokens: Token[] = [];
    const unterminated: Unterminated[] = [];
    const pattern = new RegExp(TOKEN_PATTERN);
    pattern.lastIndex = 0;
    while (pattern.lastIndex < source.length) {
        const match = pattern.exec(source);
        if (!match) break;
        const start = match.index;
        const end = start + match[0].length;
        const value = match[0];
        let groupIndex = 1;
        while (match[groupIndex] === undefined) groupIndex++;
        const group = GROUPS[groupIndex - 1]!;
        if (group === "block_comment") {
            if (!value.endsWith("*/") || value.length < 4) {
                unterminated.push([start, end, "comment"]);
            }
            continue;
        }
        if (group === "space" || group === "line_comment") continue;
        if (
            group === "string" &&
            (value.length < 2 || value[value.length - 1] !== value[0] || escapedEnd(value))
        ) {
            unterminated.push([start, end, "string"]);
        }
        let kind: TokenKind;
        if (group === "at_identifier") kind = "atIdentifier";
        else if (group === "identifier") kind = KEYWORDS.has(value) ? "keyword" : "identifier";
        else if (group === "operator") kind = value === "++" || value === "--" ? "invalid" : "operator";
        else kind = group as TokenKind;
        tokens.push(makeToken(lineMap, kind, value, start, end));
    }
    tokens.push(makeToken(lineMap, "eof", "", source.length, source.length));
    return new ScanResult(tokens, lineMap, unterminated);
}

/** True if a string token's final quote is escaped (and thus doesn't close it). */
function escapedEnd(value: string): boolean {
    const body = value.slice(0, -1);
    const stripped = body.replace(/\\+$/, "");
    const backslashes = body.length - stripped.length;
    return backslashes % 2 === 1;
}

function makeToken(
    lineMap: LineMap,
    kind: TokenKind,
    value: string,
    start: number,
    end: number
): Token {
    const [line, character] = lineMap.position(start);
    let endLine: number;
    let endCharacter: number;
    if (value.includes("\n")) {
        [endLine, endCharacter] = lineMap.position(end);
    } else {
        endLine = line;
        endCharacter = character + end - start;
    }
    return new Token(kind, value, start, end, line, character, endLine, endCharacter);
}
