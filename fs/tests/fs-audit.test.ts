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

import { type Audit, auditFeature, auditSections } from "../src/cli/audit.ts";
import { openInVsCode } from "../src/cli/audit-node.ts";
import { loadConfig } from "../src/cli/config.ts";
import { loadPartSetViews } from "../src/cli/configurations-node.ts";
import { findChromium } from "../src/cli/ui-node.ts";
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
        expect(page).toContain("It has no writeup");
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
