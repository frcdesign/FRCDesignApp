/**
 * `fs audit`: one page to audit a feature by: its dialog, which works (clicking dropdowns, checkboxes, tabs, and lookup
 * table levels, and typing values, shows the dialog as it would be), pictures of the parts it builds, the lookup tables
 * its parameters use, its writeup, and its file's `fs check` problems. It's laid out for a phone first: the picture
 * stays in view over the dialog, and the rest is closed until it's wanted.
 *
 * The dialog is drawn by the page's script (see live-dialog.ts): its precondition's conditions are compiled to
 * JavaScript, and each parameter is rendered ahead of time for each of its values, so the script draws any combination
 * of choices as `fs ui --set` would, as they're made. A part set's feature is used through its Part Studios'
 * configurations, so its page shows each studio's configuration panel in its place (see configurations.ts).
 * `dialog-page.js` makes its controls work, as it does in VS Code's feature panel, which shows the same sections
 * (`auditSections`, through the language server's `featurescript/audit`).
 *
 * Runs anywhere: the caller reads nothing but through `Files`, and writes the page itself (see audit-node.ts).
 */

import MarkdownIt from "markdown-it";

import { Evaluator } from "../eval/index.ts";
import type { Module, Project } from "../lsp/project.ts";
import { relative, withSuffix } from "../util/path.ts";
import { htmlEscape } from "../util/text.ts";
import { AUDIT_DIALOG_SCRIPT, AUDIT_PAGE_SCRIPT, AUDIT_PAGE_STYLE, DIALOG_PAGE_SCRIPT as DIALOG_PAGE_SOURCE } from "./assets.ts";
import type { Config } from "./config.ts";
import { configurationPage, configurationScript, type StudioView } from "./configurations.ts";
import { dialogData, pageScript, type DialogData } from "./live-dialog.ts";
import { findTables, findUses, lookupParameters, sourceEvaluator, TABLE_STYLE, type Table, tableSection } from "./lookup-tables.ts";
import type { SetByLoader } from "./set-by.ts";
import type { PartFacts } from "./part-facts.ts";
import { renderFeature } from "./ui.ts";

/** Where a dialog's parameters are, in a page `fs ui` renders */
export const LIST_START = "<os-parameter-list-view>";
export const LIST_END = "</os-parameter-list-view>";

/**
 * Where `fs audit --open` asks VS Code's FeatureScript extension to show a feature's preview: the extension watches
 * for it (see fs/vscode-extension/src/extension.ts)
 */
export const OPEN_REQUEST = ".fs-audit/open.json";

/** Makes a dialog's controls work (see its comment), here and in VS Code's feature panel */
export const DIALOG_PAGE_SCRIPT = DIALOG_PAGE_SOURCE;

/** A rendered dialog page's shell (with `\0` where its parameters go) and its parameters. */
export function splitPage(page: string): [string, string] {
    const start = page.indexOf(LIST_START) + LIST_START.length;
    // The last: an array's items hold lists of their own
    const end = page.lastIndexOf(LIST_END);
    if (start < LIST_START.length || end < 0) throw new Error("Not a rendered dialog page.");
    return [page.slice(0, start) + "\0" + page.slice(end), page.slice(start, end)];
}

const markdown = new MarkdownIt("commonmark", { html: false }).enable(["table", "strikethrough"]);

export function renderMarkdown(text: string): string {
    return markdown.render(text);
}

/** A problem as the page lists it: its line and character (from 0), and its text. */
export type AuditProblem = [line: number, character: number, text: string];

/**
 * A module's `fs check` problems: each one's line and character (from 0), and its text (as `fs check` prints it,
 * without the file).
 */
export function checkProblems(project: Project, module: Module): AuditProblem[] {
    return project.check(module).map((problem): AuditProblem => {
        const [line, character] = module.position(problem.start);
        return [line, character, `${line + 1}:${character + 1}: ${problem.severity}: ${problem.message} [${problem.code}]`];
    });
}

/** The lookup tables a file's parameters use (theirs, or those of files it imports), in the order they're named. */
export function featureTables(config: Config, project: Project, module: Module): Table[] {
    const files = project.files;
    const modules = [module];
    const seen = new Set([module.path]);
    for (let index = 0; index < modules.length; index++) {
        for (const imported of modules[index]!.imports) {
            if (imported.isStd || imported.namespace) continue;
            const target = project.resolve(imported);
            if (target !== null && !seen.has(target.path)) {
                seen.add(target.path);
                modules.push(target);
            }
        }
    }
    const names: string[] = [];
    for (const current of modules) {
        for (const [tableName] of lookupParameters(files.readText(current.path))) {
            if (!names.includes(tableName)) names.push(tableName);
        }
    }
    if (!names.length) return [];
    const evaluator = new Evaluator(files, config.root);
    const found = new Map<string, Table>();
    for (const current of modules) {
        if (files.readText(current.path).includes('"entries"')) {
            const source = sourceEvaluator(project, config.stdDir, current.path);
            for (const table of findTables(evaluator, current.path, config.codeDir, source)) {
                if (!found.has(table.name)) found.set(table.name, table);
            }
        }
    }
    const tables = names.filter((name) => found.has(name)).map((name) => found.get(name)!);
    findUses(files, tables, config.codeDir);
    return tables;
}

/** The problems with wording, which are for the user to judge, and the others. */
export function splitWording(problems: readonly AuditProblem[]): [wording: AuditProblem[], others: AuditProblem[]] {
    const wording = problems.filter(([, , text]) => / \[wording-\w+\]$/.test(text));
    return [wording, problems.filter((problem) => !wording.includes(problem))];
}

function problemList(problems: readonly AuditProblem[]): string {
    const items = problems.map(
        ([line, character, text]) => `<li data-line='${line}' data-character='${character}'><code>${htmlEscape(text)}</code></li>`
    );
    return `<ul class='problems'>${items.join("")}</ul>`;
}

/**
 * The HTML of the sections beside the dialog, styled by `SECTION_STYLE`: `tables` (every option of the lookup tables
 * its parameters use, with a filter), `writeup`, and `problems` (each with its `data-line` and `data-character`).
 */
export function auditSections(
    writeup: string | null,
    problems: readonly AuditProblem[],
    tables: readonly Table[]
): { tables: string; writeup: string; problems: string } {
    let tablesHtml: string;
    if (tables.length) {
        tablesHtml =
            "<p class='limit'>Every option, a row per path through its levels, in the dialog's order. ★ marks each level's " +
            "default (where the dialog goes when you choose the level above), and the bold row is what it starts with.</p>" +
            "<input class='table-filter' type='search' placeholder='Filter rows (all words must match)'>" +
            "<div class='lookup'>" +
            tables.map((table, index) => tableSection(table, `table-${index}`, "h3", false)).join("") +
            "</div>";
    } else {
        tablesHtml = "<p>Its parameters use no lookup tables.</p>";
    }
    const [wording, others] = splitWording(problems);
    const problemsHtml =
        (others.length ? problemList(others) : "<p>No problems found.</p>") +
        (wording.length
            ? "<h3>Wording to review</h3><p>These may be fine as they are. <code>// fs check: ignore wording (why)</code> stops flagging one.</p>" +
              problemList(wording)
            : "");
    const writeupHtml = writeup !== null ? renderMarkdown(writeup) : "<p>It has no writeup (a <code>.md</code> beside it).</p>";
    return { tables: tablesHtml, writeup: writeupHtml, problems: problemsHtml };
}

/** A Part Studio's configuration panel on the page: its label, its panel's shell and script, and its studio as `fs render` takes it. */
export type ConfigurationPanel = [label: string, shell: string, script: string, target: string];

/** The views a part's pictures are drawn from (raster.ts's `VIEWS`), with their labels. */
export const PICTURE_VIEWS: readonly [view: string, label: string][] = [
    ["iso", "Iso"],
    ["under", "Under"],
    ["front", "Front"],
    ["right", "Right"],
    ["top", "Top"]
];

/** A configuration `fs audit` built for the page (render.ts's `featureParts`), and what its feature said of it. */
export interface AuditPart {
    /** Its studio, as `fs render` takes it (`SET/STUDIO`) */
    target: string;
    /** Input id to option id */
    configuration: Readonly<Record<string, string>>;
    name: string;
    facts: PartFacts;
    /** Each of `PICTURE_VIEWS`, as a PNG's data URI */
    pictures: Record<string, string>;
    /** An error's part wasn't built: its pictures, if it has any, are of what's wrong */
    status?: { type: "ERROR" | "WARNING" | "INFO"; message: string };
}

/** The settings each dialog opens at: by its studio's target, or `""` for a feature's own dialog. */
export type OpenSettings = Readonly<Record<string, Readonly<Record<string, string>>>>;

/**
 * FRCDesignApp's insert menu for the page's studios (app-preview.ts), each part deflated and in base64: its page, its
 * data (`PreviewData`, as JSON), and the solid modeler's WebAssembly.
 */
export interface AppPreview {
    page: string;
    data: string;
    kernel: string;
}

export interface AuditPage {
    title: string;
    /** The Feature Studio's path, from the repo root */
    source: string;
    /** The feature's dialog: a page `fs ui` renders (see `splitPage`), and what draws it (live-dialog.ts's `pageScript`) */
    shell: string;
    script: string;
    writeup: string | null;
    problems: readonly AuditProblem[];
    /** The document's theme; an Artifact's is its viewer's */
    theme: string;
    tables?: readonly Table[];
    /**
     * A claude.ai Artifact's page, to publish (and comment on): without the document around it (`<!doctype>`, `<html>`,
     * `<head>`, and `<body>`), which publishing adds
     */
    artifact?: boolean;
    /** Shown in the dialog's place (configurations.ts's `configurationScript`) */
    configurations?: readonly ConfigurationPanel[];
    /** The parts built for the page: a studio's first is what its panel opens at */
    parts?: readonly AuditPart[];
    open?: OpenSettings;
    /** Shown first, with the configuration panels a click away */
    app?: AppPreview;
}

/**
 * The audit page: the dialog (in a frame of its own, as its styles are Onshape's), or its Part Studios' configuration
 * panels, one at a time, each beside pictures of the part it chooses; then `auditSections`.
 *
 * A choice whose part wasn't built says so. Where the page has a database (a published Artifact which declares `db`),
 * every choice is saved in its `choices` collection, for Claude to build; elsewhere, a button copies it.
 *
 * With `app`, a part set's page opens on the app's insert menu, which builds whatever is chosen in it.
 */
export function auditPage(page: AuditPage): string {
    const { source, tables = [], artifact = false, configurations = [], parts = [], open = {}, app } = page;
    const panels: ConfigurationPanel[] = configurations.length ? [...configurations] : [["Dialog", page.shell, page.script, ""]];
    const tabs =
        panels.length > 1
            ? `<div class="studios">${panels
                  .map(([label], index) => `<button type="button" aria-pressed="${index === 0}">${htmlEscape(label)}</button>`)
                  .join("")}</div>\n`
            : "";
    const bench = panels
        .map(([label, shell, script, target], index) => {
            const built = parts.some((part) => part.target === target);
            return (
                `<div class="studio${built ? " built" : ""}" data-target="${htmlEscape(target || source, true)}"${index ? " hidden" : ""}>\n` +
                (built ? PICTURE : "") +
                frame(label, shell, script, open[target] ?? {}) +
                (built ? '<div class="facts"></div>\n' : "") +
                "</div>\n"
            );
        })
        .join("");
    // A part set's audit says so, as its feature's name is often a FeatureScript's too (Bearing, Robot bearing)
    const heading = htmlEscape(configurations.length ? `${page.title} part` : page.title);
    const sections = auditSections(page.writeup, page.problems, tables);
    const [wording, others] = splitWording(page.problems);
    const count = others.length
        ? `<span class="count bad">${others.length}</span>`
        : `<span class="count">${wording.length ? `${wording.length} on wording` : "None"}</span>`;
    const body = `<main data-file="${htmlEscape(source, true)}">
<h1>${heading}</h1>
<p class="source">${htmlEscape(source)}</p>
<section class="bench${app ? " in-app" : ""}">
${app ? APP_MODES : ""}${tabs}${app ? APP_BENCH : ""}${bench}</section>
${section("problems", "Problems", sections.problems, count, others.length > 0)}${
        tables.length ? section("tables", "Lookup tables", sections.tables, `<span class="count">${tables.length}</span>`) : ""
    }${page.writeup !== null ? section("writeup", "Writeup", sections.writeup) : ""}</main>
<script type="application/json" id="parts-data">${jsonScript(parts)}</script>${
        app ? `\n<script type="application/json" id="app-data">${jsonScript(app)}</script>` : ""
    }
<script>${safe(AUDIT_PAGE_SCRIPT)}</script>
`;
    // The page's side gutter clears a phone's side system bar (see the style's body)
    const head = `<title>${heading} audit</title>
${artifact ? '<meta name="claude:viewport-fit-sides" content="cover">\n<meta name="claude:search" content="An audit of a FeatureScript feature or part: its working dialog, pictures of the parts it builds, its writeup, lookup tables and problems.">\n' : ""}<style>
${AUDIT_PAGE_STYLE}${SECTION_STYLE}
</style>
`;
    if (artifact) return head + body;
    return documentStart(page.theme) + head + "</head>\n<body>\n" + body + "</body>\n</html>\n";
}

function section(id: string, title: string, content: string, count = "", open = false): string {
    return `<details id="${id}"${open ? " open" : ""}><summary>${title}${count}</summary><div class="section ${id}">${content}</div></details>\n`;
}

/** The picture of a panel's part, its views, and what's said over it when its part isn't built */
const PICTURE =
    '<figure class="picture"><div class="stage"><img alt=""><div class="status" hidden></div>' +
    '<div class="request" hidden><span>Not built yet.</span><button type="button">Copy for Claude</button></div></div>' +
    `<div class="views">${PICTURE_VIEWS.map(
        ([view, label], index) => `<button type="button" data-view="${view}" aria-pressed="${index === 0}">${label}</button>`
    ).join("")}</div></figure>\n`;

/** Which of a part set's two dialogs the page shows: the app's insert menu, or Onshape's configuration panels */
const APP_MODES =
    '<div class="modes"><button type="button" data-mode="app" aria-pressed="true">In the app</button>' +
    '<button type="button" data-mode="onshape" aria-pressed="false">In Onshape</button></div>\n';

const APP_BENCH =
    '<div class="app"><div class="app-stage"><p class="app-note">Loading the app’s insert menu…</p></div><div class="facts"></div></div>\n';

/** `text.replace(find, replacement, 1)`, taking `replacement` as it is (no `$` patterns). */
function replaceFirst(text: string, find: string, replacement: string): string {
    const index = text.indexOf(find);
    return index < 0 ? text : text.slice(0, index) + replacement + text.slice(index + find.length);
}

/** A dialog, in a frame of its own (its styles are Onshape's), drawn by `script` in `shell`, opening at `settings`. */
function frame(label: string, shell: string, script: string, settings: Readonly<Record<string, string>>): string {
    return `<iframe class="dialog-frame" title="${htmlEscape(label)}" srcdoc="${htmlEscape(dialogDocument(shell, script, settings), true)}"></iframe>\n`;
}

/** A dialog's page, for a frame: it posts its parent its height, as `fsAuditHeight`, and what's set in it, as `fsChosen`. */
function dialogDocument(shell: string, script: string, settings: Readonly<Record<string, string>>): string {
    const page = shell.replaceAll("\0", "");
    const open = `const OPEN_SETTINGS = ${safe(JSON.stringify(settings))};`;
    return replaceFirst(
        replaceFirst(page, "</body>", `<script>${script}\n${safe(DIALOG_PAGE_SCRIPT)}\n${open}\n${DIALOG_SCRIPT}</script></body>`),
        "<style>",
        "<style>" + DIALOG_STYLE
    );
}

/**
 * A feature's working dialog alone, for FRCDesignApp to show in a frame (scripts/featurescript-dialogs.ts): the audit
 * page's, without the UI hints its tooltips tell a feature's author.
 */
export function featureDialogDocument(config: Config, project: Project, path: string, feature: string, theme: string): string {
    return project.snapshot(() => {
        const [rendered] = renderFeature(project, config.stdDir, path, feature, new Map(), { theme });
        const [data, conditions] = dialogData(project, config.stdDir, path, feature, theme);
        for (const parameter of data.parameters.values()) {
            parameter.tip = parameter.tip.replace(/ data-tip-hints='[^']*'/, "");
        }
        const shell = replaceFirst(splitPage(rendered)[0], "</head>", `<style>${APP_DIALOG_STYLE}</style></head>`);
        return dialogDocument(shell, pageScript(data, conditions), {});
    });
}

/** A script, safe in a page's script element. */
function safe(script: string): string {
    return script.replaceAll("</", "<\\/");
}

/** A value as JSON, in a page's `application/json` script element: nothing in it reads as markup. */
function jsonScript(value: unknown): string {
    return JSON.stringify(value).replaceAll("<", "\\u003c");
}

/** The sections' styles, using the page's colors: --fg, --bg, --muted, --line, --head, --code, --accent, and --empty */
export const SECTION_STYLE =
    `
.limit { color: var(--muted); font-size: 12px; margin: 4px 0; }
.writeup table { border-collapse: collapse; font-size: 13px; display: block; overflow-x: auto; }
.writeup th, .writeup td { border: 1px solid var(--line); padding: 4px 8px; text-align: left; vertical-align: top; }
.writeup th { background: var(--head); }
.writeup code { background: var(--code); padding: 1px 4px; border-radius: 3px; font-size: 12px; }
.writeup pre { background: var(--code); padding: 8px; border-radius: 6px; overflow-x: auto; }
.writeup pre code { padding: 0; }
.writeup h1 { font-size: 18px; }
.writeup h2 { font-size: 16px; margin-top: 24px; }
.writeup h3 { font-size: 14px; }
.problems code { background: var(--code); padding: 1px 4px; border-radius: 3px; }
.table-filter { width: 100%; max-width: 420px; box-sizing: border-box; padding: 6px 8px; margin-bottom: 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--fg); }
.lookup h3 { font-size: 14px; margin: 16px 0 2px; font-family: ui-monospace, monospace; }
` + TABLE_STYLE;

const DIALOG_STYLE = `
/* A long press shows a tooltip, rather than selecting text or opening the browser's menu */
#feature-dialog { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
/* The frame fits the dialog, so its list needn't scroll */
#feature-dialog .ns-parameter-list { overflow: visible; }
/* By touch, typed values' fields are taller, to tap */
@media (pointer: coarse) { #feature-dialog .os-param-number { min-height: 34px; } }
`;

/** On the app's own background, in its color scheme */
const APP_DIALOG_STYLE = `
html { color-scheme: light; }
html[data-os-theme="dark"] { color-scheme: dark; }
html, body { background: transparent !important; }
html[data-os-theme] body { padding: 4px; }
#feature-dialog { margin-inline: auto; }
`;

/** The page's glue (audit-dialog.js): clicks set settings, and the dialog is drawn again (`renderList`) */
const DIALOG_SCRIPT = AUDIT_DIALOG_SCRIPT;

function documentStart(theme: string): string {
    return `<!doctype html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
`;
}

// The whole audit, as `fs audit` makes it

export interface AuditOptions {
    /** The feature, if the file defines several */
    feature?: string | null;
    /** The dialog's Onshape theme */
    theme?: string;
    /** A claude.ai Artifact's page (see `auditPage`) */
    artifact?: boolean;
    /** The Part Studios of the part sets using the file's features (configurations-node.ts's `loadPartSetViews`) */
    views?: readonly StudioView[];
    /** What its Part Studios build (render.ts's `featureParts`) */
    parts?: readonly AuditPart[] | undefined;
    /** What its dialogs open at, checked by the caller */
    open?: OpenSettings;
    /** The app's insert menu for its Part Studios (app-preview.ts) */
    app?: AppPreview | undefined;
    setBy?: SetByLoader;
}

export interface Audit {
    page: string;
    data: DialogData;
    conditions: string;
    problems: AuditProblem[];
    configurations: ConfigurationPanel[];
    parts: readonly AuditPart[];
    /** What's wrong with the settings its dialog opens at */
    warnings: string[];
    /** What `fs audit` says it wrote, after its path: like `12 parameters, 3 conditions, 0 problems.` */
    summary: string;
}

/** A feature's audit page (see `auditPage`), as `fs audit` writes it, from the project's files. */
export function auditFeature(config: Config, project: Project, path: string, options: AuditOptions = {}): Audit {
    const files = project.files;
    const feature = options.feature ?? null;
    const theme = options.theme ?? "dark";
    const [shell, warnings, data, conditions, problems, tables] = project.snapshot(() => {
        // The dialog's page, without its parameters, which the page's script draws; and what's wrong with its settings
        const settings = new Map(Object.entries(options.open?.[""] ?? {}));
        const [rendered, warnings] = renderFeature(project, config.stdDir, path, feature, settings, { theme, setBy: options.setBy });
        const shell = splitPage(rendered)[0];
        const [data, conditions] = dialogData(project, config.stdDir, path, feature, theme, options.setBy);
        const module = project.module(files.resolve(path));
        const problems = module !== null ? checkProblems(project, module) : [];
        const tables = module !== null ? featureTables(config, project, module) : [];
        return [shell, warnings, data, conditions, problems, tables] as const;
    });
    const name = data.title.endsWith(" 1") ? data.title.slice(0, -2) : data.title;
    const writeupPath = withSuffix(files.resolve(path), ".md");
    const writeup = files.stat(writeupPath)?.isFile ? files.readText(writeupPath) : null;
    const source = relative(config.root, files.resolve(path));
    const configurations = (options.views ?? [])
        .filter((view) => feature === null || view.feature === feature)
        .map((view): ConfigurationPanel => [
            view.label,
            splitPage(configurationPage(view.tab, view.configuration, new Map(), theme))[0],
            configurationScript(view.configuration, theme),
            view.target
        ]);
    const page = auditPage({
        title: name,
        source,
        shell,
        script: pageScript(data, conditions),
        writeup,
        problems,
        theme,
        tables,
        configurations,
        ...(options.artifact ? { artifact: true } : {}),
        ...(options.parts ? { parts: options.parts } : {}),
        ...(options.open ? { open: options.open } : {}),
        ...(options.app ? { app: options.app } : {})
    });
    const shown = configurations.length
        ? `${configurations.length} Part Studio configurations`
        : `${data.parameters.size} parameters, ${conditions.split("(v) =>").length - 1} conditions`;
    const [wording, others] = splitWording(problems);
    const review = wording.length ? ` ${wording.length} notes on wording.` : "";
    return { page, data, conditions, problems, configurations, parts: options.parts ?? [], warnings, summary: `${shown}, ${others.length} problems.${review}` };
}
