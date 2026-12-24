/**
 * Tests for `fs audit`: a feature's dialog (drawn by the page's script, see live-dialog.test.ts), its writeup, and its
 * problems, on one page. They audit the UI test bench, a feature which has every kind of parameter, so that changing
 * the robot features doesn't change what these see.
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { afterAll, describe, expect, it } from "vitest";

import { previewData } from "../src/cli/app-preview.ts";
import { type Audit, auditFeature, auditPage, auditSections } from "../src/cli/audit.ts";
import { openInVsCode } from "../src/cli/audit-node.ts";
import { loadConfig } from "../src/cli/config.ts";
import { loadPartSetViews } from "../src/cli/configurations-node.ts";
import { findChromium } from "../src/cli/ui-node.ts";
import { featureStudios } from "../src/cli/render.ts";
import { nodeFiles } from "../src/util/node-files.ts";

const ROOT = nodeFiles.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const BENCH = `${ROOT}/featurescripts/uiTestBench/uiTestBench.local.fs`;
const config = loadConfig(nodeFiles, ROOT);

function unescape(text: string): string {
    return text.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, entity: string) => {
        if (entity.startsWith("#x")) return String.fromCodePoint(parseInt(entity.slice(2), 16));
        if (entity.startsWith("#")) return String.fromCodePoint(Number(entity.slice(1)));
        return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[entity]!;
    });
}

/** The dialog's page, from the audit page's frame. */
function dialogPage(page: string): string {
    return unescape(/srcdoc="([\s\S]*?)"/.exec(page)![1]!);
}

interface Data {
    parameters: Record<string, { html: Record<string, string>; tree: { name: string; entries: [string, unknown][] } }>;
}

function dialogData(page: string): Data {
    return JSON.parse(/const DIALOG = (\{[\s\S]*?\});\n/.exec(dialogPage(page))![1]!.replaceAll("<\\/", "</")) as Data;
}

async function audit(artifact = false): Promise<Audit> {
    const project = config.project(nodeFiles);
    const views = await loadPartSetViews(config, nodeFiles, BENCH);
    return auditFeature(config, project, BENCH, { artifact, views });
}

/** What `fs audit` writes for the test bench */
const written = await audit();
const page = written.page;

const scratch = mkdtempSync(join(tmpdir(), "fs-audit-test-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe("fs audit", () => {
    it("command", () => {
        expect(written.summary).toMatch(/\d+ parameters, \d+ conditions, \d+ problems\./);
        expect(page).toContain("<h1>UI test bench</h1>");
        // It has no writeup, so no section for one
        expect(page).not.toContain('<details id="writeup">');
        // The dialog's parameters, each with its HTML for each value, and its conditions, compiled
        const data = dialogData(page);
        expect(new Set(Object.keys(data.parameters.checkbox!.html))).toEqual(new Set(["true", "false"]));
        const frame = dialogPage(page);
        expect(frame).toContain("const CONDITIONS = [");
        expect(frame).toContain("function renderList(");
    });

    it("lists wording apart from other problems", () => {
        const unused: [number, number, string] = [1, 0, "2:1: warning: x isn't used. [unused-variable]"];
        const wording: [number, number, string] = [2, 0, '3:1: info: "Pick" doesn\'t end with a period. [wording-period]'];
        const [problems, review] = auditSections(null, [wording, unused], []).problems.split("Wording to review");
        expect(problems).toContain("[unused-variable]");
        expect(problems).not.toContain("[wording-period]");
        expect(review).toContain("[wording-period]");
        expect(auditSections(null, [unused], []).problems).not.toContain("Wording to review");
        // Nor does the page count it as a problem
        const badge = (problems: [number, number, string][]) =>
            auditPage({ title: "", source: "", shell: "", script: "", writeup: null, problems, theme: "dark" });
        expect(badge([wording, unused])).toContain('<details id="problems" open><summary>Problems<span class="count bad">1</span>');
        expect(badge([wording])).toContain('<details id="problems"><summary>Problems<span class="count">1 on wording</span>');
    });

    it("command shows lookup tables", () => {
        // Every table its parameters use, with a row per option
        expect([...page.matchAll(/<h3>(\w+)<\/h3>/g)].map((match) => match[1])).toEqual(["TEST_TABLE"]);
        expect(page).toContain('<tr data-text="wcp 3/8 in. rounded">');
        expect(page).toContain("class='table-filter'");
        // Its lookup tables are drawn by the page's script, from their levels: in order, with their names
        const tree = dialogData(page).parameters.lookup!.tree;
        expect(tree.name).toBe("vendor");
        expect(tree.entries[0]![0]).toBe("WCP");
    });

    it("artifact is a page without its document", async () => {
        const artifact = (await audit(true)).page;
        // Publishing wraps it in a document of its own, whose theme is the viewer's: its title first, with no theme forced
        expect(artifact.startsWith('<title>UI test bench audit</title>\n<meta name="claude:viewport-fit-sides" content="cover">')).toBe(true);
        const outside = artifact.split("<iframe")[0]! + artifact.split("</iframe>")[1]!;
        for (const tag of ["<!doctype", "<html", "<head", "<body", 'data-theme="dark">']) expect(outside).not.toContain(tag);
        // The same sections and dialog as the page
        expect(Object.keys(dialogData(artifact).parameters)).toEqual(Object.keys(dialogData(page).parameters));
        expect(page.startsWith("<!doctype html>")).toBe(true);
        expect(page.endsWith("</html>\n")).toBe(true);
    });

    it("a part set's audit is titled a part audit", async () => {
        const path = `${ROOT}/featurescripts/bearingHats/bearingHats.fs`;
        const views = await loadPartSetViews(config, nodeFiles, path);
        const audited = auditFeature(config, config.project(nodeFiles), path, { artifact: true, views });
        expect(audited.summary).toMatch(/^\d+ Part Studio configurations/);
        expect(audited.page.startsWith("<title>Bearing hat part audit</title>")).toBe(true);
        expect(audited.page).toContain("<h1>Bearing hat part</h1>");
        expect(page).toContain("<title>UI test bench audit</title>");
        // It opens on the app's insert menu, where it has one
        expect(audited.page).toContain('<section class="bench">');
        const app = { page: "PAGE", data: "DATA", kernel: "KERNEL" };
        const withApp = auditFeature(config, config.project(nodeFiles), path, { views, app }).page;
        expect(withApp).toContain('<section class="bench in-app">');
        expect(withApp).toContain(`<script type="application/json" id="app-data">${JSON.stringify(app)}</script>`);
    });

    it("the app's preview has each studio as a release records it, and what it renders from", async () => {
        const refs = await featureStudios(config, `${ROOT}/featurescripts/customPulleys/customPulley.fs`);
        const target = "ftcCustomPulleys/customPulley";
        const { studios, sources, files } = await previewData(config, refs, { [target]: { teeth: "30" } });
        expect(studios.map((studio) => [studio.target, studio.isFtc, studio.selection])).toEqual([
            ["customPulleys/customPulley", false, undefined],
            [target, true, { teeth: "30" }]
        ]);
        expect(studios[0]!.record.groups?.map((group) => group.name)).toEqual(["Flanges", "Bore", "Entrance chamfer", "Front boss", "Back boss"]);
        expect(studios[0]!.record.records.length).toBeGreaterThan(0);
        expect(Object.keys(sources)).toEqual(["customPulleys", "ftcCustomPulleys"]);
        expect(files).toHaveProperty("featurescripts/customPulleys/customPulley.fs");
    });

    it("open asks VS Code for the preview", () => {
        const request = join(scratch, "open.json");
        expect(openInVsCode(ROOT, BENCH, null, { TERM_PROGRAM: "vscode" }, request)).toContain(
            "Showed it in VS Code's feature preview"
        );
        const asked = JSON.parse(readFileSync(request, "utf-8")) as { file: string; feature: string | null };
        expect(asked.file.endsWith("featurescripts/uiTestBench/uiTestBench.local.fs")).toBe(true);
        expect(asked.feature).toBeNull();

        // Outside VS Code, it says so
        rmSync(request);
        expect(openInVsCode(ROOT, BENCH, null, {}, request)).toContain("Not running in VS Code");
        expect(existsSync(request)).toBe(false);
    });

    /** The dialog's page, with `script` run after it loads, as Chromium leaves it. */
    function dump(script: string): string {
        const [chromium] = findChromium();
        const path = join(scratch, "dialog.html");
        writeFileSync(path, dialogPage(page).replace("</body>", () => `<script>${script}</script></body>`));
        return spawnSync(chromium, ["--headless", "--no-sandbox", "--disable-gpu", "--dump-dom", pathToFileURL(path).href], {
            encoding: "utf-8",
            timeout: 120_000,
            maxBuffer: 1 << 28
        }).stdout;
    }

    function chromium(): boolean {
        try {
            findChromium();
            return true;
        } catch {
            return false;
        }
    }

    it.skipIf(!chromium())("clicks set and unset", () => {
        const script = `
        const results = [];
        const checkbox = () => document.querySelector('[data-set="checkbox"] input');
        const record = () => results.push([checkbox().checked, settings.checkbox ?? null]);
        record();
        checkbox().closest("[data-set]").click();
        record();
        // Clicking it again sets it back to its default, which unsets it
        checkbox().closest("[data-set]").click();
        record();
        document.body.dataset.results = JSON.stringify(results);
        `;
        const dom = dump(script);
        const results = JSON.parse(unescape(/data-results="(.*?)"/.exec(dom)![1]!)) as unknown;
        expect(results).toEqual([
            [false, null],
            [true, "true"],
            [false, null]
        ]);
    });

    it.skipIf(!chromium())("starts arrays with two items, which can be added and removed", () => {
        const script = `
        const results = [];
        const record = () => results.push([...document.querySelectorAll(".os-param-array-item-title")].map((title) => title.textContent));
        record();
        const second = document.querySelector('input[data-set="items.1.itemName"]');
        second.value = "Second";
        second.dispatchEvent(new Event("change", { bubbles: true }));
        document.querySelector(".os-param-array-add-button").click();
        record();
        // The item after it moves up, with its settings
        document.querySelector('[data-remove="items"][data-index="0"]').click();
        record();
        document.querySelector(".os-param-array-clear-button").click();
        record();
        document.body.dataset.results = JSON.stringify([results, settings]);
        `;
        const [titles, settings] = JSON.parse(unescape(/data-results="(.*?)"/.exec(dump(script))![1]!)) as unknown[];
        expect(titles).toEqual([["Item", "Item"], ["Item", "Second", "Item"], ["Second", "Item"], []]);
        expect(settings).toEqual({ items: "0" });
    });

    it.skipIf(!chromium())("a panel shows its choice's part, or saves it for Claude to build", async () => {
        const path = `${ROOT}/featurescripts/bearingHats/bearingHats.fs`;
        const views = await loadPartSetViews(config, nodeFiles, path);
        const target = views[0]!.target;
        const part = (vendor: string) => ({ target, configuration: { vendor }, name: vendor, facts: [], pictures: { iso: `data:,${vendor}`, top: `data:,${vendor}-top` } });
        const { page: hats } = auditFeature(config, config.project(nodeFiles), path, { views, parts: [part("WCP"), part("TTB")] });
        const script = `
        const stage = document.querySelector(".stage"), asked = document.querySelector(".request");
        const results = [];
        const record = () => results.push([stage.querySelector("img").getAttribute("src"), stage.classList.contains("stale"), asked.hidden ? null : asked.textContent]);
        const choose = (vendor) => window.dispatchEvent(new MessageEvent("message", {
          data: { fsChosen: { vendor } }, source: document.querySelector(".dialog-frame").contentWindow
        }));
        record();
        choose("TTB");
        record();
        choose("REV");
        record();
        document.querySelector('.views [data-view="top"]').click();
        choose("WCP");
        record();
        choose("REV");
        setTimeout(() => {
          document.body.dataset.results = JSON.stringify({ results, saved, height: document.querySelector(".dialog-frame").style.height });
        }, 1500);
        `;
        const database = `
        const saved = [];
        window.claude = { use: async () => ({ doc: (path) => ({ set: async ({ target, values }) => { saved.push([path, target, values]); } }) }) };
        `;
        const run = (before: string) => {
            const file = join(scratch, "hats.html");
            writeFileSync(file, hats.replace("<body>", () => `<body><script>${before}</script>`).replace("</body>\n</html>", () => `<script>${script}</script></body></html>`));
            const dom = spawnSync(findChromium()[0], ["--headless", "--no-sandbox", "--disable-gpu", "--virtual-time-budget=5000", "--dump-dom", pathToFileURL(file).href], {
                encoding: "utf-8",
                timeout: 120_000,
                maxBuffer: 1 << 28
            }).stdout;
            return JSON.parse(unescape(/data-results="(.*?)"/.exec(dom)![1]!)) as { results: unknown[][]; saved: unknown[]; height: string };
        };
        const withDatabase = run(database);
        expect(withDatabase.results.slice(0, 2)).toEqual([["data:,WCP", false, null], ["data:,TTB", false, null]]);
        expect(withDatabase.results[2]!.slice(0, 2)).toEqual(["data:,TTB", true]);
        // The view chosen stays, from part to part
        expect(withDatabase.results[3]).toEqual(["data:,WCP-top", false, null]);
        // Saved once, as chosen last
        expect(withDatabase.saved).toEqual([[`choices/${target.replace("/", "-")}`, target, { vendor: "REV" }]]);
        // Its frame fits the dialog
        expect(parseInt(withDatabase.height)).toBeGreaterThan(100);
        // Without a database, there's a request to copy
        const without = run("const saved = [];");
        expect(without.results[2]![2]).toBe("Not built yet.Copy for Claude");
        expect(without.saved).toEqual([]);
    });

    it.skipIf(!chromium())("tapping a typed value's label focuses its field", () => {
        const script = `
        const item = document.querySelector('.os-param-container[data-parameter-id="count"]');
        item.querySelector("label").click();
        document.body.dataset.results = JSON.stringify(document.activeElement.dataset.set || null);
        `;
        const dom = dump(script);
        expect(JSON.parse(unescape(/data-results="(.*?)"/.exec(dom)![1]!))).toBe("count");
    });
});
