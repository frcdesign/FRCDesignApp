/**
 * Extracts Onshape's feature dialog styles and icons from a saved Onshape page, for `fs ui` (see ../ui.ts):
 *
 *     npx tsx fs/src/cli/onshape-ui/extract.ts featurescripts/uiTestBench/uiTestBench.html
 *
 * The page is a snapshot of Onshape with a feature's dialog open (with every stylesheet inlined); uiTestBench's dialog
 * shows every kind of parameter. This keeps the style rules which apply to something in the dialog (judged with the
 * dialog's own elements, ignoring states like :hover), and Onshape's theme variables, and writes them to dialog.css. It
 * writes the SVG symbols the page defines for its icons to icons.svg. Run ../gen-assets.ts after, to embed them.
 *
 * The page is parsed, and selectors matched, by jsdom; the styles are parsed by PostCSS (both dev dependencies).
 */

import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

import postcss, { type AtRule, type ChildNode, type Declaration } from "postcss";

const HERE = fileURLToPath(new URL(".", import.meta.url));

/** Pseudo-classes and elements which depend on state or rendering, removed before matching a selector */
const DYNAMIC = new RegExp(
    String.raw`::?(?:hover|focus(?:-within|-visible)?|active|visited|link|checked|before|after|placeholder|selection|` +
        String.raw`-webkit-[\w-]+|-moz-[\w-]+|-ms-[\w-]+|first-line|first-letter|marker|backdrop|target|indeterminate|` +
        String.raw`placeholder-shown|autofill|focus-ring|scrollbar[\w-]*)(?:\([^)]*\))?`,
    "g"
);

/** The saved page lost a few shorthand properties (it expanded them into longhands without values); these restore them */
const REPAIRS = `
/* Repairs of shorthands lost in the saved page (see extract.ts) */
.btn {border: var(--bs-btn-border-width) solid var(--bs-btn-border-color)}
label.os-param-checkbox .os-checkbox-indicator {border: 1px solid var(--os-parameter-checkbox-border--idle)}
label.os-param-checkbox input.os-param-checkbox-input:checked ~ .os-checkbox-indicator {background-color: var(--os-parameter-checkbox-fill--checked); background-repeat: no-repeat; background-position: center; background-size: 100%}
`;

/**
 * Variables fs ui's own styles use (see onshape-ui/page.css), for things Onshape's page didn't show, like the tooltips
 * of parameters
 */
const OWN_VARIABLES = `
var(--os-tooltip-fill) var(--os-tooltip-text) var(--os-tooltip-padding-top) var(--os-tooltip-padding-bottom)
var(--os-padding-sm) var(--os-radius-xs) var(--os-hover-secondary)
`;

/** Rules which apply to the whole page or define variables, kept whatever they match */
const GLOBAL = /(?:^|[\s,>])(?::root|html|body|\[data-os-theme[^\]]*\])/;

/** The attributes Angular scopes components' styles with, which `fs ui`'s markup doesn't have */
const ANGULAR_SCOPE = /\[_ng(?:content|host)-[\w-]+\]/g;

/** The part of a DOM the selectors are matched against. */
interface Page {
    querySelector(selector: string): unknown;
}

/** Pseudo-elements, and states of forms, which matching can't judge: rules with them are kept */
const UNJUDGED = /::|:(?:in)?valid\b/;

/** A selector list's selectors: split at its commas, but not those inside brackets (as in `:not(a, b)`). */
function splitSelectors(prelude: string): string[] {
    const selectors: string[] = [];
    let depth = 0;
    let start = 0;
    for (let index = 0; index < prelude.length; index++) {
        const char = prelude[index]!;
        if (char === "(" || char === "[") depth += 1;
        else if (char === ")" || char === "]") depth -= 1;
        else if (char === "," && depth === 0) {
            selectors.push(prelude.slice(start, index));
            start = index + 1;
        }
    }
    selectors.push(prelude.slice(start));
    return selectors;
}

/** The selectors of a rule's prelude which match something in the page, without Angular's scoping. */
export function matchingSelectors(prelude: string, page: Page): string[] {
    const kept: string[] = [];
    for (let selector of splitSelectors(prelude)) {
        selector = selector.trim();
        if (!selector) continue;
        if (GLOBAL.test(selector)) {
            kept.push(selector);
            continue;
        }
        let stripped = selector.replace(DYNAMIC, "").trim();
        if (!stripped || /[>+~]$/.test(stripped)) stripped = (stripped + " *").trim();
        if (UNJUDGED.test(stripped)) {
            kept.push(selector.replace(ANGULAR_SCOPE, ""));
            continue;
        }
        try {
            if (page.querySelector(stripped) !== null) kept.push(selector.replace(ANGULAR_SCOPE, ""));
        } catch {
            // A selector jsdom can't evaluate; it can't be judged, so it's kept
            kept.push(selector.replace(ANGULAR_SCOPE, ""));
        }
    }
    return kept;
}

const VARIABLE = /var\(\s*(--[\w-]+)/g;

/** A kept style rule: its selectors (or an at-rule's prelude and rules) and declarations. */
export class Rule {
    constructor(
        public prelude: string,
        public declarations: Declaration[] = [],
        public rules: Rule[] | null = null
    ) {}

    *walk(): Generator<Rule> {
        yield this;
        for (const rule of this.rules ?? []) yield* rule.walk();
    }

    text(variables: ReadonlySet<string>): string {
        if (this.rules !== null) {
            const inner = this.rules.map((rule) => rule.text(variables)).filter(Boolean);
            return inner.length ? `${this.prelude} {\n` + inner.join("\n") + "\n}" : "";
        }
        const kept = this.declarations
            .filter((declaration) => declaration.value.trim() && (!declaration.prop.startsWith("--") || variables.has(declaration.prop)))
            .map((declaration) => `${declaration.prop}: ${declaration.value.trim()}` + (declaration.important ? " !important" : ""));
        return kept.length ? `${this.prelude} {` + kept.join("; ") + "}" : "";
    }
}

export function prune(rules: readonly ChildNode[], page: Page): Rule[] {
    const output: Rule[] = [];
    for (const rule of rules) {
        if (rule.type === "rule") {
            const selectors = matchingSelectors(rule.selector, page);
            if (selectors.length) {
                const declarations = rule.nodes.filter((node): node is Declaration => node.type === "decl");
                output.push(new Rule(selectors.join(", "), declarations));
            }
        } else if (rule.type === "atrule" && ["media", "supports"].includes(rule.name.toLowerCase()) && rule.nodes) {
            const inner = prune((rule as AtRule).nodes!, page);
            if (inner.length) output.push(new Rule(`@${rule.name} ${rule.params.trim()}`, [], inner));
        }
        // @font-face (the fonts aren't available), @keyframes, and @import are left out
    }
    return output;
}

/**
 * The custom properties the rules' other declarations (and `extra`, like the icons' markup) use, directly or through
 * other custom properties.
 */
export function usedVariables(rules: readonly Rule[], extra = ""): Set<string> {
    const definitions = new Map<string, Set<string>>();
    const pending = [...extra.matchAll(VARIABLE)].map((match) => match[1]!);
    for (const rule of rules) {
        for (const each of rule.walk()) {
            for (const declaration of each.declarations) {
                const references = [...declaration.value.matchAll(VARIABLE)].map((match) => match[1]!);
                if (declaration.prop.startsWith("--")) {
                    const defined = definitions.get(declaration.prop) ?? new Set();
                    for (const reference of references) defined.add(reference);
                    definitions.set(declaration.prop, defined);
                } else {
                    pending.push(...references);
                }
            }
        }
    }
    const used = new Set<string>();
    while (pending.length) {
        const name = pending.pop()!;
        if (!used.has(name)) {
            used.add(name);
            pending.push(...(definitions.get(name) ?? []));
        }
    }
    return used;
}

interface JsdomModule {
    JSDOM: new (html: string) => { window: { document: Document } };
}

async function main(): Promise<void> {
    const [pagePath, ...rest] = process.argv.slice(2);
    if (pagePath === undefined || pagePath.startsWith("-")) {
        console.error("Usage: extract.ts PAGE [--out FOLDER]  (the saved Onshape page; writes dialog.css and icons.svg)");
        process.exit(2);
    }
    const out = rest[0] === "--out" && rest[1] ? rest[1] : HERE;
    const jsdom = "jsdom";
    const { JSDOM } = (await import(jsdom)) as JsdomModule;
    const document = new JSDOM(readFileSync(pagePath, "utf-8")).window.document;

    const css = [...document.querySelectorAll("style")].map((style) => style.textContent ?? "").join("\n");
    const rules = postcss.parse(css).nodes.filter((node) => node.type !== "comment");
    const pruned = prune(rules, document);
    const symbols = [...document.querySelectorAll("symbol")].map((symbol) => symbol.outerHTML);
    const variables = usedVariables(pruned, symbols.join("") + OWN_VARIABLES);
    const kept = pruned.map((rule) => rule.text(variables)).filter(Boolean);
    const header = `/* Onshape's feature dialog styles, extracted from ${basename(pagePath)} by extract.ts. Don't edit. */\n`;
    writeFileSync(join(out, "dialog.css"), header + kept.join("\n") + "\n" + REPAIRS);
    const sprite = "<svg xmlns='http://www.w3.org/2000/svg' style='display: none'>\n" + symbols.join("\n") + "\n</svg>\n";
    writeFileSync(join(out, "icons.svg"), sprite);
    const bytes = header.length + kept.reduce((total, text) => total + text.length, 0);
    console.log(`Kept ${kept.length} of ${rules.length} rules (${bytes} bytes) and ${symbols.length} icons.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
