/**
 * `fs audit`: one page to audit a feature by: its dialog, which works (clicking dropdowns, checkboxes, tabs, and lookup
 * table levels, and typing values, shows the dialog as it would be), the lookup tables its parameters use, its writeup,
 * and its file's `fs check` problems.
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
import { AUDIT_DIALOG_SCRIPT, DIALOG_PAGE_SCRIPT as DIALOG_PAGE_SOURCE } from "./assets.ts";
import type { Config } from "./config.ts";
import { configurationPage, configurationScript, type StudioView } from "./configurations.ts";
import { dialogData, pageScript, type DialogData } from "./live-dialog.ts";
import { findTables, findUses, lookupParameters, sourceEvaluator, TABLE_STYLE, type Table, tableSection } from "./lookup-tables.ts";
import type { SetByLoader } from "./set-by.ts";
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
    const end = page.indexOf(LIST_END, start);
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

/**
 * A Part Studio's configuration panel on the page: its label, its panel's shell and script, and its studio as
 * `fs render` takes it, which the Parts section knows its parts by.
 */
export type ConfigurationPanel = [label: string, shell: string, script: string, target?: string];

/**
 * The audit page: the dialog (in a frame of its own, as its styles are Onshape's), drawn by `script` (see
 * live-dialog.ts's `pageScript`) in `shell` (a page `fs ui` renders, see `splitPage`), and `auditSections`.
 *
 * With `artifact`, it's a claude.ai Artifact's page, to publish (and comment on): without the document around it
 * (`<!doctype>`, `<html>`, `<head>`, and `<body>`, which publishing adds), so the viewer's theme, not `theme` (which
 * only the dialog, Onshape's, takes), sets its colors.
 *
 * With `configurations` (see configurations.ts's `configurationScript`), the page shows those panels in the dialog's
 * place. With `parts` (render.ts's `featurePartsPage`), it shows the parts its Part Studios build in 3D after them, in
 * the configuration a panel chooses.
 */
export function auditPage(
    title: string,
    source: string,
    shell: string,
    script: string,
    writeup: string | null,
    problems: readonly AuditProblem[],
    theme: string,
    tables: readonly Table[] = [],
    artifact = false,
    configurations: readonly ConfigurationPanel[] = [],
    parts?: string
): string {
    let dialogSection: string;
    if (configurations.length) {
        const frames = configurations
            .map(([label, frameShell, frameScript, target]) => `<h3>${htmlEscape(label)}</h3>` + frame(label, frameShell, frameScript, target))
            .join("");
        dialogSection =
            "<h2>Configurations</h2>\n<p class=\"limit\">Its Part Studios' configurations, as <code>fs build</code> writes them to Onshape: " +
            "choose options to see what each shows. Setting an input back to its default unsets it.</p>\n" +
            frames;
    } else {
        dialogSection = "<h2>Dialog</h2>\n" + DIALOG_HELP + frame("Dialog", shell, script);
    }
    if (parts !== undefined) {
        dialogSection +=
            '<h2 id="parts">Parts</h2>\n<p class="limit">Its Part Studios\' parts, built offline from the FeatureScript ' +
            "(<code>fs render</code>, without Onshape): drag to turn one. Choosing in a configuration panel above shows " +
            "that configuration, where it was built for this page.</p>\n" +
            `<iframe class="parts-frame" title="Parts" srcdoc="${htmlEscape(parts, true)}"></iframe>\n`;
    }
    const sections = auditSections(writeup, problems, tables);
    // A part set's audit says so, as its feature's name is often a FeatureScript's too (Bearing, Robot bearing)
    const heading = htmlEscape(configurations.length ? `${title} part` : title);
    // The page's side gutter clears a phone's side system bar (see the style's body)
    const head = pageHead(heading, artifact ? '<meta name="claude:viewport-fit-sides" content="cover">\n' : "");
    const body = pageBody(heading, htmlEscape(source), dialogSection, sections);
    if (artifact) return head + body;
    return documentStart(theme) + head + "</head>\n<body>\n" + body + "</body>\n</html>\n";
}

/** `text.replace(find, replacement, 1)`, taking `replacement` as it is (no `$` patterns). */
function replaceFirst(text: string, find: string, replacement: string): string {
    const index = text.indexOf(find);
    return index < 0 ? text : text.slice(0, index) + replacement + text.slice(index + find.length);
}

/**
 * A dialog, in a frame of its own (its styles are Onshape's), drawn by `script` in `shell`; a configuration panel's
 * names its studio (`target`), which the Parts section knows its parts by.
 */
function frame(label: string, shell: string, script: string, target?: string): string {
    let page = shell.replaceAll("\0", "");
    page = replaceFirst(page, "<body>", "<body>" + DIALOG_TOOLBAR);
    page = replaceFirst(page, "</body>", `<script>${script}\n${safe(DIALOG_PAGE_SCRIPT)}\n${DIALOG_SCRIPT}</script></body>`);
    page = replaceFirst(page, "<style>", "<style>" + DIALOG_STYLE);
    const targetAttribute = target !== undefined ? ` data-target="${htmlEscape(target, true)}"` : "";
    return `<iframe class="dialog-frame" title="${htmlEscape(label)}"${targetAttribute} srcdoc="${htmlEscape(page, true)}"></iframe>\n`;
}

const DIALOG_HELP =
    '<p class="limit">Click dropdowns, checkboxes, tabs, and lookup table levels, or type values, to see what each choice ' +
    "shows: any combination works. Setting a parameter back to its default (unchecking it, say) unsets it. Hover a " +
    "parameter for its description, default, and UI hints.</p>\n";

/** A script, safe in a page's script element. */
function safe(script: string): string {
    return script.replaceAll("</", "<\\/");
}

/** The sections' styles, using the page's colors: --fg, --bg, --muted, --line, --head, --code, --accent, and --empty */
export const SECTION_STYLE =
    `
.parts-frame { width: 100%; max-width: 1100px; height: 760px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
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
#fs-note { margin: 0 0 8px; font: 12px system-ui, sans-serif; color: #f59e0b; }
/* A long press shows a tooltip, rather than selecting text or opening the browser's menu */
#feature-dialog { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
/* By touch, typed values' fields are taller, to tap */
@media (pointer: coarse) { #feature-dialog .os-param-number { min-height: 34px; } }
`;

const DIALOG_TOOLBAR = "<div id='fs-note' hidden></div>";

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

function pageHead(title: string, artifactMeta: string): string {
    return `<title>${title} audit</title>
${artifactMeta}<style>
:root { --bg: #ffffff; --fg: #1d2129; --muted: #6b7280; --line: #e5e7eb; --head: #f3f4f6; --code: #f3f4f6; --accent: #2563eb; --empty: #b45309; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --bg: #16181d; --fg: #e5e7eb; --muted: #9ca3af; --line: #2d3139; --head: #1f2229; --code: #23262d; --accent: #60a5fa; --empty: #f59e0b; }
}
:root[data-theme="dark"] { --bg: #16181d; --fg: #e5e7eb; --muted: #9ca3af; --line: #2d3139; --head: #1f2229; --code: #23262d; --accent: #60a5fa; --empty: #f59e0b; }
body { margin: 0; padding-block: 16px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px));
  background: var(--bg); color: var(--fg); font: 14px/1.5 system-ui, sans-serif; }
main { max-width: 1100px; margin: 0 auto; }
h1 { font-size: 20px; margin: 0; }
.source { color: var(--muted); font: 12px ui-monospace, monospace; margin: 2px 0 16px; }
nav { display: flex; gap: 16px; margin-bottom: 16px; }
nav a { color: var(--accent); text-decoration: none; }
section { margin-bottom: 32px; }
section > h2 { font-size: 16px; border-bottom: 1px solid var(--line); padding-bottom: 4px; }
iframe { width: 100%; max-width: 420px; height: 600px; border: 1px solid var(--line); border-radius: 6px; display: block; }
#dialog h3 { font-size: 14px; margin: 16px 0 6px; }
${SECTION_STYLE}
</style>
`;
}

function pageBody(title: string, source: string, dialog: string, sections: { tables: string; writeup: string; problems: string }): string {
    return `<main>
<h1>${title}</h1>
<p class="source">${source}</p>
<nav><a href="#dialog">Dialog</a><a href="#tables">Lookup tables</a><a href="#writeup">Writeup</a><a href="#problems">Problems</a></nav>
<section id="dialog">
${dialog}</section>
<section id="tables">
<h2>Lookup tables</h2>
${sections.tables}
</section>
<section id="writeup" class="writeup">
<h2>Writeup</h2>
${sections.writeup}
</section>
<section id="problems">
<h2>Problems (fs check)</h2>
${sections.problems}
</section>
</main>
<script>
const tableFilter = document.querySelector(".table-filter");
if (tableFilter) {
  tableFilter.addEventListener("input", () => {
    const words = tableFilter.value.toLowerCase().split(/\\s+/).filter(Boolean);
    for (const row of document.querySelectorAll(".lookup tbody tr")) {
      row.classList.toggle("hidden", !words.every((word) => row.dataset.text.includes(word)));
    }
  });
}
window.addEventListener("message", (event) => {
  const frame = [...document.querySelectorAll(".dialog-frame")].find((each) => each.contentWindow === event.source);
  if (frame && event.data && event.data.fsAuditHeight) {
    frame.style.height = Math.max(200, event.data.fsAuditHeight) + "px";
  }
  // A configuration panel's choices: the Parts section shows that configuration
  const parts = document.querySelector(".parts-frame");
  if (frame && parts && event.data && event.data.fsConfiguration && frame.dataset.target) {
    parts.contentWindow.postMessage({ fsShow: { target: frame.dataset.target, values: event.data.fsConfiguration } }, "*");
  }
});
</script>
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
    /** The Parts section's viewer page (render.ts's `featurePartsPage`) */
    parts?: string | undefined;
    setBy?: SetByLoader;
}

export interface Audit {
    page: string;
    data: DialogData;
    conditions: string;
    problems: AuditProblem[];
    configurations: ConfigurationPanel[];
    /** What `fs audit` says it wrote, after its path: like `12 parameters, 3 conditions, 0 problems.` */
    summary: string;
}

/** A feature's audit page (see `auditPage`), as `fs audit` writes it, from the project's files. */
export function auditFeature(config: Config, project: Project, path: string, options: AuditOptions = {}): Audit {
    const files = project.files;
    const feature = options.feature ?? null;
    const theme = options.theme ?? "dark";
    const [shell, data, conditions, problems, tables] = project.snapshot(() => {
        // The dialog's page, without its parameters, which the page's script draws
        const shell = splitPage(renderFeature(project, config.stdDir, path, feature, new Map(), { theme, setBy: options.setBy })[0])[0];
        const [data, conditions] = dialogData(project, config.stdDir, path, feature, theme, options.setBy);
        const module = project.module(files.resolve(path));
        const problems = module !== null ? checkProblems(project, module) : [];
        const tables = module !== null ? featureTables(config, project, module) : [];
        return [shell, data, conditions, problems, tables] as const;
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
    const page = auditPage(
        name,
        source,
        shell,
        pageScript(data, conditions),
        writeup,
        problems,
        theme,
        tables,
        options.artifact,
        configurations,
        configurations.length ? options.parts : undefined
    );
    const shown = configurations.length
        ? `${configurations.length} Part Studio configurations`
        : `${data.parameters.size} parameters, ${conditions.split("(v) =>").length - 1} conditions`;
    const [wording, others] = splitWording(problems);
    const review = wording.length ? ` ${wording.length} notes on wording.` : "";
    return { page, data, conditions, problems, configurations, summary: `${shown}, ${others.length} problems.${review}` };
}
