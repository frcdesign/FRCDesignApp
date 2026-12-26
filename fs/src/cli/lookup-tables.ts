/**
 * Lookup tables (FeatureScript's `LookupTable`s: nested maps of options, each level with a `name`, a `displayName`, a
 * `default`, and `entries`) as flat rows, one per path to a leaf, with the leaf's values: for auditing them (`fs table`).
 *
 * They're found and evaluated with the evaluator (`fs/src/eval`), so a table is shown as FeatureScript builds it,
 * whether it's generated (`fs gen`) or written by hand, and values computed from expressions are shown worked out.
 * Their options are shown as the dialog shows them (`ui.ts`, which reads them as they're written): in the order
 * they're written, which the evaluator's maps don't keep, with each level's default its `default`, or else its first
 * option in key order.
 */

import type { Project } from "../lsp/project.ts";
import { FSError, type Evaluator } from "../eval/index.ts";
import { ConstSymbol, toDisplay } from "../eval/interpreter.ts";
import { EnumValue, FSArray, FSMap, Tagged, formatNumber, untag, type Value } from "../eval/values.ts";
import type { Files } from "../util/files.ts";
import { comparePaths, relativeTo, stem } from "../util/path.ts";
import { pyRound, pyRoundHalfEven } from "../util/py-number.ts";
import { PyMap, pyEquals, pyStr, truthy } from "../util/py-values.ts";
import { htmlEscape } from "../util/text.ts";
import { Evaluator as SourceEvaluator, firstKey, loadDeclarations } from "./ui.ts";

/** Leaf values longer than this are cut short in text and Markdown (HTML shows them whole). */
export const MAX_TEXT_CELL = 48;

export class Row {
    constructor(
        /** The key at each level */
        public path: string[],
        /** Whether each level's key is its default */
        public defaults: boolean[],
        /** The leaf's values, formatted, by field */
        public values: Map<string, string>
    ) {}

    /** Whether it's the table's default: what the dialog starts with. */
    get isDefault(): boolean {
        return this.defaults.every(Boolean);
    }
}

export class Table {
    constructor(
        public name: string,
        /** Where it's defined, relative to the code folder */
        public module: string,
        /** Each level's display name (several, joined with " / ", where branches name a level differently) */
        public levels: string[],
        /** The leaves' fields, in the order they're first seen */
        public fields: string[],
        public rows: Row[],
        /** The parameters which use it, like `released/shaft/robotShaft.fs: Tapped hole` (see `findUses`) */
        public usedBy: string[] = []
    ) {}
}

/** What reads a file's declarations as written (`ui.ts`'s `Evaluator`), to show tables' options in their order. */
export interface WrittenTables {
    name(name: string, scope: Map<string, unknown>): unknown;
}

/** Whether a file name is a local one (like `example.local.fs`), which isn't synced: as `remote.ts`'s `isLocal`. */
function isLocal(name: string): boolean {
    return stem(name).toLowerCase().endsWith(".local");
}

export function isLookupTable(value: Value): boolean {
    value = untag(value);
    return (
        value instanceof FSMap &&
        untag(value.getStr("entries")) instanceof FSMap &&
        typeof value.getStr("name") === "string"
    );
}

/** A lookup table's rows: every path from its top level to a leaf. */
export function flatten(name: string, module: string, table: Value): Table {
    const levels: string[][] = [];
    const fields: string[] = [];
    const rows: Row[] = [];

    const visit = (node: Value, path: string[], defaults: boolean[]): void => {
        node = untag(node);
        if (isLookupTable(node)) {
            const map = node as FSMap;
            const depth = path.length;
            const label = (map.getStr("displayName") || map.getStr("name")) as string;
            while (levels.length <= depth) levels.push([]);
            if (!levels[depth]!.includes(label)) levels[depth]!.push(label);
            const fallback = map.getStr("default");
            for (const [key, child] of (untag(map.getStr("entries")) as FSMap).sortedItems()) {
                visit(child, [...path, formatValue(key)], [...defaults, pyEquals(key, fallback)]);
            }
            return;
        }
        const values = new Map<string, string>();
        if (node instanceof FSMap) {
            for (const [key, value] of node.sortedItems()) {
                const field = formatValue(key);
                if (!fields.includes(field)) fields.push(field);
                values.set(field, formatValue(value));
            }
        } else {
            values.set("value", formatValue(node));
            if (!fields.includes("value")) fields.push("value");
        }
        rows.push(new Row(path, defaults, values));
    };

    visit(table, [], []);
    return new Table(
        name,
        module,
        levels.map((names) => names.join(" / ")),
        fields,
        rows
    );
}

function dictItems(node: unknown): [unknown, unknown][] | undefined {
    if (node instanceof PyMap) return node.items();
    if (node instanceof Map) return [...node.entries()];
    if (typeof node === "object" && node !== null && !Array.isArray(node)) {
        const prototype = Object.getPrototypeOf(node) as unknown;
        if (prototype === Object.prototype || prototype === null) return Object.entries(node);
    }
    return undefined;
}

function dictGet(node: unknown, key: string): unknown {
    const items = dictItems(node);
    return items?.find(([k]) => pyEquals(k, key))?.[1];
}

/**
 * A lookup table's options, as the dialog shows them: from `ui.ts`'s reading of it (a dict, in the order it's
 * written: a PyMap, Map, or plain object), a row per path from its top level to a leaf, with each level's default its
 * `default`, or else its first option in key order, as Onshape picks. Without values (see `withValues`).
 */
export function options(name: string, module: string, table: unknown): Table {
    const levels: string[][] = [];
    const rows: Row[] = [];

    const visit = (node: unknown, path: string[], defaults: boolean[]): void => {
        const entries = dictItems(node) !== undefined ? dictItems(dictGet(node, "entries")) : undefined;
        if (entries === undefined || !entries.length) {
            rows.push(new Row(path, defaults, new Map()));
            return;
        }
        const depth = path.length;
        const displayName = dictGet(node, "displayName");
        const nodeName = dictGet(node, "name");
        const label = pyStr(truthy(displayName) ? displayName : truthy(nodeName) ? nodeName : "");
        while (levels.length <= depth) levels.push([]);
        if (!levels[depth]!.includes(label)) levels[depth]!.push(label);
        let fallback = dictGet(node, "default");
        if (!entries.some(([key]) => pyEquals(key, fallback))) fallback = firstKey(entries.map(([key]) => key));
        for (const [key, child] of entries) {
            visit(child, [...path, pyStr(key)], [...defaults, pyEquals(key, fallback)]);
        }
    };

    visit(table, [], []);
    return new Table(
        name,
        module,
        levels.map((names) => names.join(" / ")),
        [],
        rows
    );
}

/** `shown`'s options (see `options`), with `evaluated`'s values (see `flatten`), by path. */
export function withValues(shown: Table, evaluated: Table): Table {
    const values = new Map(evaluated.rows.map((row) => [JSON.stringify(row.path), row.values]));
    const rows = shown.rows.map(
        (row) => new Row(row.path, row.defaults, values.get(JSON.stringify(row.path)) ?? new Map())
    );
    return new Table(shown.name, shown.module, shown.levels, evaluated.fields, rows, shown.usedBy);
}

/**
 * The lookup tables a file defines (its constants which are lookup tables), evaluated. With `source` (a `ui.ts`
 * `Evaluator` of the file's declarations), their options are shown as the dialog shows them (see `options`).
 */
export function findTables(evaluator: Evaluator, path: string, codeDir: string, source?: WrittenTables): Table[] {
    const files = evaluator.files;
    const module = evaluator.module(path);
    const relative = relativeTo(files.resolve(path), files.resolve(codeDir));
    const tables: Table[] = [];
    for (const [name, symbol] of module.symbols) {
        if (!(symbol instanceof ConstSymbol)) continue;
        let value: Value;
        try {
            value = evaluator.eval(name, module);
        } catch (caught) {
            if (caught instanceof FSError) continue;
            throw caught;
        }
        if (!isLookupTable(value)) continue;
        const evaluated = flatten(name, relative, value);
        const written = source !== undefined ? source.name(name, new Map()) : undefined;
        tables.push(
            dictItems(written) !== undefined ? withValues(options(name, relative, written), evaluated) : evaluated
        );
    }
    return tables;
}

/** A `ui.ts` `Evaluator` of a file's declarations (and those it imports), to read its tables as written. */
export function sourceEvaluator(project: Project, stdDir: string, path: string): SourceEvaluator {
    return new SourceEvaluator(loadDeclarations(project, stdDir, path));
}

const LOOKUP_ANNOTATION = /annotation\s*\{[^}]*"Lookup Table"\s*:\s*(\w+)[^}]*\}/g;
const NAME = /"Name"\s*:\s*"([^"]*)"/;

/** The parameters in FeatureScript source which are lookup tables: each the table's name and the parameter's. */
export function lookupParameters(source: string): [string, string][] {
    const uses: [string, string][] = [];
    for (const match of source.matchAll(LOOKUP_ANNOTATION)) {
        const name = NAME.exec(match[0]);
        uses.push([match[1]!, name ? name[1]! : "?"]);
    }
    return uses;
}

/**
 * Fills in each table's `usedBy`: the parameters whose annotations name it as their `"Lookup Table"`, by name (so a
 * table another file defines with the same name would be matched too). Local files aren't searched, but those the
 * tables are in.
 */
export function findUses(files: Files, tables: Table[], codeDir: string): void {
    const byName = new Map<string, Table[]>();
    for (const table of tables) {
        const list = byName.get(table.name);
        if (list) list.push(table);
        else byName.set(table.name, [table]);
    }
    const sources = new Set(tables.map((table) => table.module));
    const root = files.resolve(codeDir);
    for (const path of files.walk(root, ".fs").sort(comparePaths)) {
        const relative = relativeTo(path, root);
        if (isLocal(path.slice(path.lastIndexOf("/") + 1)) && !sources.has(relative)) continue;
        for (const match of files.readText(path).matchAll(LOOKUP_ANNOTATION)) {
            for (const table of byName.get(match[1]!) ?? []) {
                const name = NAME.exec(match[0]);
                table.usedBy.push(`${relative}: ${name ? name[1]! : "?"}`);
            }
        }
    }
}

// Values

export function formatValue(value: Value): string {
    if (value instanceof Tagged) return formatValue(value.value);
    if (typeof value === "string") return value;
    if (typeof value === "number") return formatNumber(value);
    if (typeof value === "boolean") return value ? "true" : "false";
    if (value === undefined) return "undefined";
    if (value instanceof EnumValue) return `${value.enumType.name}.${value.name}`;
    if (value instanceof FSArray) {
        if (value.items.length > 4) return `[${value.items.length} items]`;
        return "[" + value.items.map(formatValue).join(", ") + "]";
    }
    if (value instanceof FSMap) {
        const tagName = value.tag?.name;
        if (tagName === "ValueWithUnits") return formatQuantity(value);
        if (tagName === "Color") {
            const channels = ["red", "green", "blue"].map((channel) => value.getStr(channel));
            if (channels.every((channel) => typeof channel === "number")) {
                return (
                    "#" +
                    (channels as number[])
                        .map((channel) => pyRoundHalfEven(channel * 255).toString(16).padStart(2, "0"))
                        .join("")
                );
            }
        }
        if (tagName === "Material") {
            return `${formatValue(value.getStr("name"))} (${formatValue(value.getStr("density"))})`;
        }
        const tag = value.tag !== undefined ? `${value.tag.name} ` : "";
        return tag + "{" + value.sortedItems().map(([k, v]) => `${formatValue(k)}: ${formatValue(v)}`).join(", ") + "}";
    }
    return toDisplay(value);
}

function unitIs(unit: [Value, Value][], expected: [string, number][]): boolean {
    return (
        unit.length === expected.length &&
        expected.every(([name, exponent]) => unit.some(([k, v]) => k === name && v === exponent))
    );
}

/**
 * A `ValueWithUnits` in the unit it was most likely written in: a length in inches if it's a round number of them (to
 * 4 places), else in millimeters; an angle in degrees.
 */
export function formatQuantity(value: FSMap): string {
    const number = value.getStr("value") as number;
    const unit = (untag(value.getStr("unit")) as FSMap).sortedItems();
    if (unitIs(unit, [["meter", 1]])) {
        const inches = number / 0.0254;
        if (isRound(inches, 4)) return `${round(inches, 4)} in`;
        return `${round(number * 1000, 4)} mm`;
    }
    if (unitIs(unit, [["radian", 1]])) return `${round(number * (180 / Math.PI), 4)} deg`;
    if (unitIs(unit, [["kilogram", 1], ["meter", -3]])) return `${round(number / 1000, 4)} g/cm³`;
    let text = formatNumber(Number(number.toPrecision(6)));
    for (const [name, exponent] of unit) {
        text += " " + (name as string) + (exponent === 1 ? "" : "^" + formatNumber(exponent as number));
    }
    return text;
}

function isRound(number: number, places: number): boolean {
    return Math.abs(pyRound(number, places) - number) < 1e-9 * Math.max(1.0, Math.abs(number));
}

function round(number: number, places: number): string {
    return formatNumber(pyRound(number, places) + 0);
}

// Output

function header(table: Table): string[] {
    return [...table.levels, ...table.fields];
}

function cells(table: Table, row: Row, short: boolean): string[] {
    const keys = row.path.map((key, i) => key + (row.defaults[i] ? " *" : ""));
    while (keys.length < table.levels.length) keys.push("");
    let values = table.fields.map((field) => row.values.get(field) ?? "");
    if (short) {
        values = values.map((value) =>
            [...value].length <= MAX_TEXT_CELL ? value : [...value].slice(0, MAX_TEXT_CELL - 1).join("") + "…"
        );
    }
    return [...keys, ...values];
}

function width(text: string): number {
    return [...text].length;
}

function ljust(text: string, size: number): string {
    return text + " ".repeat(Math.max(0, size - width(text)));
}

/** Aligned columns, a table at a time, with each level's default marked *. */
export function toText(tables: Table[]): string {
    const out: string[] = [];
    for (const table of tables) {
        const head = header(table);
        const rows = table.rows.map((row) => cells(table, row, true));
        const widths = head.map((cell, i) => Math.max(width(cell), ...rows.map((row) => width(row[i] ?? ""))));
        out.push(`${table.name}  (${table.module}, ${count(table)})`);
        out.push(`Used by: ${uses(table)}`);
        out.push(head.map((cell, i) => ljust(cell, widths[i]!)).join("  ").trimEnd());
        out.push(widths.map((w) => "-".repeat(w)).join("  "));
        for (const row of rows) out.push(row.map((cell, i) => ljust(cell, widths[i]!)).join("  ").trimEnd());
        out.push("");
    }
    return out.join("\n");
}

export function toMarkdown(tables: Table[]): string {
    const out: string[] = [];
    for (const table of tables) {
        out.push(
            `### ${table.name}\n\n\`${table.module}\`, ${count(table)}. Used by: ${uses(table)}. Each level's default is marked *.\n`
        );
        const head = header(table);
        out.push("| " + head.join(" | ") + " |");
        out.push("| " + head.map(() => "---").join(" | ") + " |");
        for (const row of table.rows) {
            const escaped = cells(table, row, true).map((cell) => cell.replaceAll("|", "\\|"));
            out.push("| " + escaped.join(" | ") + " |");
        }
        out.push("");
    }
    return out.join("\n");
}

function uses(table: Table): string {
    return table.usedBy.join("; ") || "nothing (no parameter's Lookup Table)";
}

function optionCount(table: Table): string {
    return `${table.rows.length} option` + (table.rows.length === 1 ? "" : "s");
}

function count(table: Table): string {
    return `${table.rows.length} row` + (table.rows.length === 1 ? "" : "s");
}

/**
 * One page with every table: a filter, and each table's rows with repeated path prefixes dimmed, defaults bold, and
 * empty leaves called out.
 */
export function toHtml(tables: Table[], title = "Lookup tables"): string {
    const nav = tables.map((table, index) => `<a href="#t${index}">${htmlEscape(table.name)}</a>`).join("");
    const sections = tables.map((table, index) => tableSection(table, `t${index}`)).join("");
    return page(htmlEscape(title), nav, sections);
}

/**
 * A table's section of a page (in an element with the `lookup` class, styled by `TABLE_STYLE`): its rows, with
 * repeated path prefixes dimmed, defaults bold, and empty leaves called out; or without `values`, just its options
 * (each path through its levels). Each row's `data-text` is its text, to filter by.
 */
export function tableSection(table: Table, anchor: string, heading = "h2", values = true): string {
    const fields = values ? table.fields : [];
    let head = table.levels.map((level) => `<th class="level">${htmlEscape(level)}</th>`).join("");
    head += fields.map((field) => `<th>${htmlEscape(field)}</th>`).join("");
    const body: string[] = [];
    let previous: string[] = [];
    for (const row of table.rows) {
        const rowCells: string[] = [];
        for (let depth = 0; depth < table.levels.length; depth++) {
            if (depth >= row.path.length) {
                rowCells.push('<td class="level"></td>');
                continue;
            }
            const key = row.path[depth]!;
            const classes = ["level"];
            const repeated = JSON.stringify(previous.slice(0, depth + 1)) === JSON.stringify(row.path.slice(0, depth + 1));
            if (repeated) classes.push("repeat");
            else if (row.defaults[depth]) classes.push("default");
            rowCells.push(`<td class="${classes.join(" ")}">${htmlEscape(key)}</td>`);
        }
        if (!values) {
            // Options only
        } else if (!row.values.size) {
            rowCells.push(`<td class="empty" colspan="${Math.max(1, fields.length)}">no values</td>`);
        } else {
            for (const field of fields) rowCells.push(`<td class="value">${valueHtml(row.values.get(field) ?? "")}</td>`);
        }
        previous = row.path;
        const text = [...row.path, ...(values ? row.values.values() : [])].join(" ").toLowerCase();
        const rowClass = row.isDefault ? ' class="default-row"' : "";
        body.push(`<tr${rowClass} data-text="${htmlEscape(text)}">${rowCells.join("")}</tr>`);
    }
    return (
        `<section id="${anchor}"><${heading}>${htmlEscape(table.name)}</${heading}>` +
        `<p class="meta">${htmlEscape(table.module)} · ${values ? count(table) : optionCount(table)} · ` +
        "★ marks each level&#39;s default, and the bold row is the table&#39;s<br>" +
        `Used by: ${htmlEscape(uses(table))}</p>` +
        `<div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${body.join("")}</tbody></table></div>` +
        "</section>"
    );
}

/** A value's cell, with a swatch for a color. */
function valueHtml(value: string): string {
    if (/^#[0-9a-f]{6}$/.test(value)) return `<span class="swatch" style="background:${value}"></span>${value}`;
    return htmlEscape(value);
}

/** Tables' styles, under `.lookup`, using the page's colors: --muted, --line, --head, --accent, and --empty */
export const TABLE_STYLE = `
.lookup .meta { margin: 0 0 8px; color: var(--muted); font-size: 12px; }
.lookup .scroll { overflow-x: auto; }
.lookup table { border-collapse: collapse; font-size: 13px; }
.lookup th, .lookup td { border-bottom: 1px solid var(--line); padding: 4px 10px; text-align: left; white-space: nowrap; vertical-align: top; }
.lookup td.value { white-space: normal; min-width: 80px; max-width: 360px; overflow-wrap: anywhere; }
.lookup .swatch { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; border: 1px solid var(--line); }
.lookup th { background: var(--head); position: sticky; top: 0; }
.lookup td.level { font-weight: 500; }
.lookup td.repeat { color: var(--muted); opacity: 0.45; }
.lookup tr.default-row td { font-weight: 700; }
.lookup td.default::after { content: " ★"; color: var(--accent); font-size: 11px; }
.lookup td.empty { color: var(--empty); font-style: italic; }
.lookup tr.hidden { display: none; }
`;

function page(title: string, nav: string, sections: string): string {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
:root { --bg: #ffffff; --fg: #1d2129; --muted: #6b7280; --line: #e5e7eb; --head: #f3f4f6; --accent: #2563eb; --empty: #b45309; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --bg: #16181d; --fg: #e5e7eb; --muted: #9ca3af; --line: #2d3139; --head: #1f2229; --accent: #60a5fa; --empty: #f59e0b; }
}
:root[data-theme="dark"] { --bg: #16181d; --fg: #e5e7eb; --muted: #9ca3af; --line: #2d3139; --head: #1f2229; --accent: #60a5fa; --empty: #f59e0b; }
body { margin: 0; padding: 16px; background: var(--bg); color: var(--fg); font: 14px/1.4 system-ui, sans-serif; }
header { position: sticky; top: 0; background: var(--bg); padding-bottom: 8px; z-index: 2; }
h1 { font-size: 18px; margin: 0 0 8px; }
nav { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-bottom: 8px; }
nav a { color: var(--accent); text-decoration: none; font-family: ui-monospace, monospace; font-size: 13px; }
input { width: 100%; max-width: 420px; box-sizing: border-box; padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--fg); }
h2 { font-size: 15px; margin: 24px 0 2px; font-family: ui-monospace, monospace; }
${TABLE_STYLE}</style>
</head>
<body>
<header>
<h1>${title}</h1>
<nav>${nav}</nav>
<input id="filter" type="search" placeholder="Filter rows (all words must match)">
</header>
<div class="lookup">${sections}</div>
<script>
const filter = document.getElementById("filter");
filter.addEventListener("input", () => {
  const words = filter.value.toLowerCase().split(/\\s+/).filter(Boolean);
  for (const row of document.querySelectorAll("tbody tr")) {
    const text = row.dataset.text;
    row.classList.toggle("hidden", !words.every(word => text.includes(word)));
  }
});
</script>
</body>
</html>
`;
}
