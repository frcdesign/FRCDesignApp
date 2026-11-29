/**
 * Parses FeatureScript doc comments, and renders them the way Onshape's FsDoc does
 * (https://cad.onshape.com/FsDoc/library.html).
 *
 * Doc comments are written like the std library's: `@param`, `@field`, `@returns` (or `@return`),
 * and `@throws` take an optional `{Type}` (or `{{ fields }}`) and a `:` description; descriptions may
 * say `@optional`, `@requiredif {condition}`, and give examples with `@eg`, `@ex`, or `@example`.
 * `@autocomplete` text is for completions, so it isn't shown. `@value NAME : description` documents
 * an enum's values, and `@internal` marks things which aren't part of a module's interface.
 */

import { isSpace, splitlines } from "../util/text.ts";

// Tags which start a new part of a doc comment
const STRUCTURAL = new Set([
    "param",
    "field",
    "returns",
    "return",
    "throws",
    "seealso",
    "seeAlso",
    "value",
    "type",
    "internal"
]);
// Tags which describe the part they're in
const INLINE = new Set([
    "optional",
    "requiredif",
    "requiredIf",
    "eg",
    "ex",
    "example",
    "autocomplete"
]);
const TAG = /@([A-Za-z]+)/y;
const NAME = /[A-Za-z_][A-Za-z0-9_.]*/y;

/** A documented parameter, map field, return value, thrown error, or enum value. */
export interface DocItem {
    name: string | null;
    type: string | null;
    description: string;
    optional: boolean;
    requiredIf: string | null;
    examples: string[];
    /** A map's documented fields, written in `{{ }}` */
    fields: DocItem[];
}

export function docItem(): DocItem {
    return {
        name: null,
        type: null,
        description: "",
        optional: false,
        requiredIf: null,
        examples: [],
        fields: []
    };
}

export class DocComment {
    description = "";
    examples: string[] = [];
    params: DocItem[] = [];
    returns: DocItem | null = null;
    throws: DocItem[] = [];
    seeAlso: string[] = [];
    values: DocItem[] = [];
    /** Fields documented outside a parameter, as for a type's */
    fields: DocItem[] = [];
    internal = false;

    param(name: string): DocItem | null {
        return this.params.find((param) => param.name === name) ?? null;
    }
}

/** Parses a doc comment's text (without its `/**`, `*\/`, and leading `*`s). */
export function parseDoc(text: string): DocComment {
    const scanner = new Scanner(text);
    const doc = new DocComment();
    const description = scanner.body(0);
    doc.description = description.description;
    doc.examples = description.examples;
    while (!scanner.atEnd()) {
        const tag = scanner.takeTag();
        if (tag === null) break;
        if (tag === "param") doc.params.push(scanner.item(tag, 0));
        else if (tag === "returns" || tag === "return") doc.returns = scanner.item(tag, 0);
        else if (tag === "throws") doc.throws.push(scanner.item(tag, 0));
        else if (tag === "seealso" || tag === "seeAlso") {
            const seeAlso = scanner.body(0).description;
            if (seeAlso) doc.seeAlso.push(seeAlso);
        } else if (tag === "value") doc.values.push(scanner.item(tag, 0));
        else if (tag === "field") doc.fields.push(scanner.item(tag, 0));
        else if (tag === "type") {
            // A type's fields, as `@type {{ @field ... }}`
            const item = scanner.item(tag, 0);
            doc.fields.push(...item.fields);
            if (item.description) {
                doc.description = `${doc.description}\n\n${item.description}`.trim();
            }
        } else if (tag === "internal") {
            doc.internal = true;
            const more = scanner.body(0).description;
            if (more) doc.description = `${doc.description}\n\n${more}`.trim();
        } else {
            const more = scanner.body(0).description;
            if (more) doc.description = `${doc.description}\n\n${more}`.trim();
        }
    }
    return doc;
}

class Scanner {
    position = 0;
    text: string;

    constructor(text: string) {
        this.text = text;
    }

    atEnd(): boolean {
        return this.position >= this.text.length;
    }

    skipSpace(): void {
        while (!this.atEnd() && isSpace(this.text[this.position])) this.position++;
    }

    /** The known tag at position, if any (and it starts a word). */
    tagAt(position: number): string | null {
        TAG.lastIndex = position;
        const match = TAG.exec(this.text);
        if (match === null || !(STRUCTURAL.has(match[1]!) || INLINE.has(match[1]!))) return null;
        if (
            position > 0 &&
            !(isSpace(this.text[position - 1]) || "{(:".includes(this.text[position - 1]!))
        ) {
            return null;
        }
        return match[1]!;
    }

    takeTag(): string | null {
        const tag = this.tagAt(this.position);
        if (tag !== null) this.position += tag.length + 1;
        return tag;
    }

    closing(): boolean {
        return this.text.startsWith("}}", this.position);
    }

    /** Text up to the next known tag, or (in a `{{ }}`) its end, skipping over code. */
    textUntilTag(depth: number): string {
        const start = this.position;
        while (!this.atEnd()) {
            if (this.text.startsWith("```", this.position)) {
                const end = this.text.indexOf("```", this.position + 3);
                this.position = end < 0 ? this.text.length : end + 3;
                continue;
            }
            const char = this.text[this.position];
            if (char === "`") {
                const end = this.text.indexOf("`", this.position + 1);
                this.position = end < 0 ? this.text.length : end + 1;
                continue;
            }
            if (char === "@" && this.tagAt(this.position)) break;
            if (depth > 0 && this.closing()) break;
            this.position++;
        }
        return this.text.slice(start, this.position);
    }

    /** The text inside a `{...}` at the position, with nested braces. */
    braced(): string {
        let depth = 0;
        const start = this.position;
        while (!this.atEnd()) {
            const char = this.text[this.position];
            if (char === "`") {
                const end = this.text.indexOf("`", this.position + 1);
                this.position = end < 0 ? this.text.length : end + 1;
                continue;
            }
            this.position++;
            if (char === "{") depth++;
            else if (char === "}") {
                depth--;
                if (depth === 0) return this.text.slice(start + 1, this.position - 1).trim();
            }
        }
        return this.text.slice(start + 1).trim();
    }

    /** A description, with what its inline tags say. */
    body(depth: number): DocItem {
        const item = docItem();
        const parts: string[] = [];
        for (;;) {
            parts.push(this.textUntilTag(depth));
            const tag = this.tagAt(this.position);
            if (tag === null || !INLINE.has(tag)) break;
            this.takeTag();
            if (tag === "optional") item.optional = true;
            else if (tag === "requiredif" || tag === "requiredIf") {
                this.skipSpace();
                if (
                    this.text.startsWith("{", this.position) &&
                    !this.text.startsWith("{{", this.position)
                ) {
                    item.requiredIf = clean(this.braced());
                } else {
                    item.requiredIf = clean(this.textUntilTag(depth));
                }
            } else if (tag === "eg" || tag === "ex" || tag === "example") {
                const example = clean(this.textUntilTag(depth));
                if (example) item.examples.push(example);
            } else {
                // Completion text, which isn't shown
                this.textUntilTag(depth);
            }
        }
        item.description = clean(parts.join(""));
        return item;
    }

    /** A `@param`, `@field`, `@returns`, `@throws`, or `@value`, after its tag. */
    item(tag: string, depth: number): DocItem {
        this.skipSpace();
        let name: string | null = null;
        if (tag === "param" || tag === "field" || tag === "value") {
            NAME.lastIndex = this.position;
            const match = NAME.exec(this.text);
            if (match) {
                name = match[0];
                this.position = NAME.lastIndex;
            }
        }
        this.skipSpace();
        let type: string | null = null;
        let fields: DocItem[] = [];
        if (this.text.startsWith("{{", this.position)) {
            this.position += 2;
            fields = this.fields(depth + 1);
            if (this.closing()) this.position += 2;
            this.skipSpace();
        } else if (this.text.startsWith("{", this.position)) {
            type = this.braced();
            this.skipSpace();
        }
        let item: DocItem;
        if (this.text.startsWith(":", this.position)) {
            this.position++;
            item = this.body(depth);
        } else {
            item = docItem();
        }
        item.name = name;
        item.type = type;
        item.fields = fields;
        return item;
    }

    /** The fields in a `{{ }}`, up to its end. */
    fields(depth: number): DocItem[] {
        const fields: DocItem[] = [];
        while (!this.atEnd()) {
            this.textUntilTag(depth);
            if (this.closing() || this.atEnd()) break;
            const tag = this.takeTag();
            if (tag === null) break;
            if (INLINE.has(tag)) {
                // Describes the last field, e.g. an example written after it
                this.position -= tag.length + 1;
                const extra = this.body(depth);
                const last = fields[fields.length - 1];
                if (last) {
                    last.examples.push(...extra.examples);
                    last.optional = last.optional || extra.optional;
                }
                continue;
            }
            fields.push(this.item(tag, depth));
        }
        return fields;
    }
}

/** Joins wrapped lines into paragraphs (keeping code blocks as they are). */
function clean(text: string): string {
    const paragraphs: string[] = [];
    for (const block of text.trim().split(/(```[\s\S]*?```)/)) {
        if (block.startsWith("```")) {
            paragraphs.push(block);
            continue;
        }
        for (const paragraph of block.split(/\n\s*\n/)) {
            const joined = splitlines(paragraph)
                .map((line) => line.trim())
                .filter((line) => line)
                .join(" ");
            if (joined) paragraphs.push(joined);
        }
    }
    return paragraphs.join("\n\n");
}

// Rendering

const REFERENCE = /\[([A-Za-z_][A-Za-z0-9_.]*)(\([^\]\n]*\))?\](?!\()/g;

/** FsDoc's `[name]` links, as code. */
export function references(text: string): string {
    return text.replace(REFERENCE, (_, name: string) => `\`${name}\``);
}

/** The type of each parameter in a signature, e.g. `{"context": "Context"}`. */
export function parameterTypes(signature: string): Map<string, string> {
    const inside = signature.includes("(") ? signature.slice(signature.indexOf("(") + 1) : "";
    const types = new Map<string, string>();
    for (const match of inside
        .split(")")[0]!
        .matchAll(/([A-Za-z_]\w*)\s+is\s+([A-Za-z_][\w.]*)/g)) {
        types.set(match[1]!, match[2]!);
    }
    return types;
}

export function returnType(signature: string): string | null {
    const match = /\)\s*returns\s+([A-Za-z_][\w.]*)/.exec(signature);
    return match ? match[1]! : null;
}

/**
 * The doc as markdown laid out like FsDoc: its description, See also, then tables of its
 * parameters, return value, and errors.
 */
export function renderMarkdown(doc: DocComment, signature: string | null = null): string {
    const types = parameterTypes(signature ?? "");
    const sections: string[] = [];
    if (doc.description) sections.push(references(doc.description));
    sections.push(...examples(doc.examples));
    if (doc.seeAlso.length) {
        sections.push("**See also**\n\n" + doc.seeAlso.map((see) => references(see)).join("\n\n"));
    }
    let rows: string[][] = [];
    for (const param of doc.params) {
        if (!(param.description || param.fields.length || param.examples.length || param.type)) {
            // Only completion text, like an id's
            continue;
        }
        rows.push(...docRows(param, param.type || types.get(param.name ?? "") || null, 0));
    }
    if (rows.length) sections.push(table(["Parameter", "Type", "Additional Info"], rows));
    if (doc.fields.length) {
        sections.push(
            table(
                ["Field", "Type", "Additional Info"],
                doc.fields.flatMap((field) => docRows(field, field.type, 0))
            )
        );
    }
    if (doc.values.length) {
        sections.push(
            table(
                ["Value", "Description"],
                doc.values.map((value) => [`\`${value.name}\``, info(value)])
            )
        );
    }
    const returns = doc.returns;
    if (returns !== null || returnType(signature ?? "")) {
        const returned = returns ?? docItem();
        const type =
            returned.type || returnType(signature ?? "") || (returned.fields.length ? "map" : "");
        if (returned.fields.length) {
            rows = [["", type ? `\`${type}\`` : "", info(returned)]];
            rows.push(...returned.fields.flatMap((field) => docRows(field, field.type, 1)));
            sections.push(table(["Return", "Type", "Description"], rows));
        } else if (returned.description) {
            sections.push(
                table(["Return type", "Description"], [[type ? `\`${type}\`` : "", info(returned)]])
            );
        }
    }
    if (doc.throws.length) {
        sections.push(
            table(
                ["Throws", "Description"],
                doc.throws.map((error) => [`\`${error.type ?? ""}\``, info(error)])
            )
        );
    }
    if (doc.internal) sections.push("*Internal*");
    return sections.filter((section) => section).join("\n\n");
}

/** A parameter's documentation on its own, e.g. for signature help. */
export function paramMarkdown(item: DocItem, type: string | null = null): string {
    const rows = docRows(item, item.type || type, 0);
    if (rows.length === 1) return info(item);
    return table(["Parameter", "Type", "Additional Info"], rows);
}

function docRows(item: DocItem, type: string | null, depth: number): string[][] {
    const rows = [
        [bullet(item.name, depth), type ? `\`${type}\`` : item.fields.length ? "`map`" : "", info(item)]
    ];
    for (const field of item.fields) rows.push(...docRows(field, field.type, depth + 1));
    return rows;
}

function bullet(name: string | null, depth: number): string {
    const code = name ? `\`${name}\`` : "";
    return (depth ? "&nbsp;".repeat(4 * (depth - 1)) + "• " : "") + code;
}

function info(item: DocItem): string {
    const parts: string[] = [];
    if (item.optional) parts.push("*Optional*");
    if (item.requiredIf) {
        parts.push(`*Required if ${references(item.requiredIf).replace(/\.+$/, "")}.*`);
    }
    if (item.description) parts.push(references(item.description));
    parts.push(...item.examples.map((example) => `**EXAMPLE** ${references(example)}`));
    return parts.join(" ");
}

function examples(items: string[]): string[] {
    return items.map((example) => `**EXAMPLE**\n\n${references(example)}`);
}

function table(headings: string[], rows: string[][]): string {
    // Tables can't hold line breaks or unescaped pipes
    const cell = (text: string): string => text.replace(/\s*\n\s*/g, " ").replace(/\|/g, "\\|");
    const lines = ["| " + headings.join(" | ") + " |", "|" + " --- |".repeat(headings.length)];
    lines.push(...rows.map((row) => "| " + row.map(cell).join(" | ") + " |"));
    return lines.join("\n");
}
