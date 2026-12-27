/**
 * What `fs check` asks of the strings FeatureScript shows (docs/featurescripts/featurescript-style.md's "Sentence case",
 * "Descriptions" and "Errors").
 *
 * What they find is for a person to review, so a rule can flag strings which are fine as they are. Each was tried on
 * every feature, and the message ones on std's own errors, first.
 */

import type { Module } from "./module.ts";
import { Problem, type Project } from "./project.ts";
import { EVERYTHING, FeatureReader, Reader, pieceText, userStrings, variants, type Piece } from "./user-strings.ts";
import type { Token } from "./scanner.ts";

/** Longer than all but 1% of std's errors */
const MAX_LENGTH = 120;

const LABELS = new Set(["name", "group", "enum value", "feature name", "lookup table level", "column name"]);

/**
 * Names keeping their capitals within a label or message, besides those with one inside (UltraHex, FRCDesign), and
 * labels which messages quote
 */
const NAMES = [
    "Auto Assembly",
    "Part Studio",
    "Feature Studio",
    "Block Motor",
    "Hex Lite",
    "Last Anvil",
    "Alex Kempen",
    "Robot",
    "Opposite direction"
];

/** Words which can be left out, or said plainly */
const FILLER = /\b(?:please|successfully|basically|simply|actually|robustly|in order to|and\/or|whether to|if (?:true|false)|note (?:that|you)|useful (?:for|when))\b/i;

/** A clause saying why, or what follows */
const CLAUSE = /, (?:so|which)\b|\brather than\b|\binstead of\b/;

/** A sentence with this many is flagged */
const MANY_COMMAS = 2;

/** Words a description repeats its label without adding to: "Whether to use a snap on" for "Snap on" */
const EMPTY_WORDS = new Set(
    "a an the to of for in on at by with and or is are be this that it its if true false whether use used using enable set select".split(" ")
);

export function wordingProblems(project: Project, module: Module): Problem[] {
    if (module.script) return [];
    const problems: Problem[] = [];
    const report = (token: Token, kind: string, pieces: Piece[], code: string, message: string): void => {
        // A word twice is a typo; the rest is for a person to judge
        const [severity, name] = code === "repeated" ? (["warning", "repeated-word"] as const) : (["info", `wording-${code}`] as const);
        problems.push(new Problem(token.offset, token.end, severity, `${shownAs(kind)} "${pieceText(pieces)}" ${message}`, name));
    };
    const reader = new Reader(project);
    let label = "";
    for (const { token, kind, tokens } of userStrings(project, module)) {
        if (kind === "error" || kind === "warning" || kind === "info") continue;
        const pieces = reader.pieces(module, tokens);
        const text = pieceText(pieces);
        if (LABELS.has(kind)) {
            if (kind === "name") label = text;
            // A part's own name, with its number, is a title
            const partName = kind === "enum value" && /\([^)]*\d[^)]*\)$/.test(text);
            const word = partName ? undefined : capitalized(text);
            if (word) report(token, kind, pieces, "case", `is sentence case, but for names: "${word}" is "${word.toLowerCase()}".`);
        } else if (kind === "description" || kind === "feature description") {
            checkText(pieces, (code, message) => report(token, kind, pieces, code, message), kind === "description");
            if (kind === "description" && restates(label, text)) {
                report(token, kind, pieces, "restates", `says no more than its label, "${label}": leave it out.`);
            }
        }
    }
    if (project.isPart(module.path)) return problems;
    for (const { token, kind, pieces, std } of new FeatureReader(project).messagesIn([[module, EVERYTHING]])) {
        if (std) continue;
        const found = (code: string, message: string): void => report(token, kind, pieces, code, message);
        checkText(pieces, found, true);
        const word = capitalized(variants(pieces)[0]!);
        if (word) found("case", `is sentence case, but for names: "${word}" is "${word.toLowerCase()}".`);
    }
    return problems;
}

/** What a string is, as its note says: "warning message", so it doesn't read as the note's own severity. */
function shownAs(kind: string): string {
    if (kind === "error" || kind === "warning" || kind === "info") return `${kind} message`;
    return kind === "name" ? "label" : kind;
}

/** What's asked of descriptions and messages both; `short` for those which are one sentence. */
function checkText(pieces: Piece[], found: (code: string, message: string) => void, short: boolean): void {
    const texts = variants(pieces);
    // A period added only where there isn't one is always there
    const complete = texts.filter((text) => !texts.includes(`${text}.`)).map((text) => text.replace(/(?:<br>|\s)+$/, ""));
    // A value right after a sentence's end is another sentence, or nothing: `fits the belt.<note>`
    if (complete.some((text) => !/[.!?]\)?(?:<[^<>]*>)?$/.test(text))) found("period", "doesn't end with a period.");
    const repeated = texts.map((text) => /\b([a-z]+) \1\b/i.exec(text)).find(Boolean);
    if (repeated) found("repeated", `says "${repeated[1]}" twice.`);
    const filler = texts.map((text) => FILLER.exec(text)).find(Boolean);
    if (filler) found("filler", `has filler: leave out "${filler[0]}", or say it plainly.`);
    const sentences = texts.flatMap((text) => text.split(/(?<=[.!?]\)?)(?:\s+|<br>)/));
    const commas = Math.max(...sentences.map((sentence) => sentence.split(/,\s/).length - 1));
    if (commas >= MANY_COMMAS) found("commas", `has a sentence with ${commas} commas: shorten it, or split it.`);
    if (!short) return;
    const length = Math.max(...texts.map((text) => text.length));
    if (length > MAX_LENGTH) found("length", `is ${length} characters: keep it under ${MAX_LENGTH}.`);
    const clause = texts.map((text) => CLAUSE.exec(text)).find(Boolean);
    if (clause) found("clause", `tacks on a second idea ("${clause[0].replace(/^, /, "")}"): say only what's wrong, or what it does.`);
}

/** The first word within a sentence capitalized as only a name is. */
function capitalized(text: string): string | undefined {
    for (const name of NAMES) text = text.replaceAll(name, (found) => found.toLowerCase());
    return /(?<=[a-z,] )[A-Z][a-z]+\b(?!-)/.exec(text)?.[0];
}

function restates(label: string, description: string): boolean {
    const words = (text: string): string[] =>
        (text.toLowerCase().match(/[a-z]+/g) ?? [])
            .filter((word) => !EMPTY_WORDS.has(word))
            .map((word) => word.replace(/(?:able|ing|ed|es|s)$/, ""));
    const known = new Set(words(label));
    return known.size > 0 && words(description).filter((word) => !known.has(word)).length <= 1;
}
