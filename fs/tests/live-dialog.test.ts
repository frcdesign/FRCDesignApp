/**
 * Tests for the live dialog (live-dialog.ts): the page's script draws each state of a feature's dialog as `fs ui --set`
 * renders it, byte for byte.
 */

import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

import { afterEach, describe, expect, it } from "vitest";

import { splitPage } from "../src/cli/audit.ts";
import { loadConfig } from "../src/cli/config.ts";
import { shownItems, type ShownItem } from "../src/cli/dialog.ts";
import { dialogData, featureDialog, pageScript } from "../src/cli/live-dialog.ts";
import { renderFeature } from "../src/cli/ui.ts";
import { nodeFiles } from "../src/util/node-files.ts";
import { basename } from "../src/util/path.ts";
import { writeFile } from "./cli-helpers.ts";

/** What clicking a control sets */
const SETTING = /data-set='([^']*)' data-value='([^']*)'/g;

const ROOT = nodeFiles.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const config = loadConfig(nodeFiles, ROOT);
const project = config.project(nodeFiles);

/** A feature's file, wherever in the code folder it is. */
function feature(name: string): string {
    const found = nodeFiles.walk(config.codeDir, ".fs").filter((path) => basename(path) === name);
    expect(found).toHaveLength(1);
    return found[0]!;
}

const FEATURES = [
    // Every kind of parameter and layout
    "uiTestBench.local.fs",
    // The deepest conditions (predicates calling predicates, lookup tables), and a "Set By" parameter
    "robotShaft.fs",
    "robotFrame.fs"
];

/** Inline icons' ids are made unique by a counter, so they differ with the order they're drawn in */
function same(html: string): string {
    return html.replace(/\bi\d+-/g, "i-");
}

function unescape(text: string): string {
    return text.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, entity: string) => {
        if (entity.startsWith("#x")) return String.fromCodePoint(parseInt(entity.slice(2), 16));
        if (entity.startsWith("#")) return String.fromCodePoint(Number(entity.slice(1)));
        return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[entity]!;
    });
}

type Settings = Record<string, string>;

function key(settings: Settings): string {
    return JSON.stringify(Object.entries(settings).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/** Settings reached by clicking, breadth first, from the defaults: the dialog's choices, and their combinations. */
function states(render: (settings: Settings) => string, limit: number): Settings[] {
    const found: Settings[] = [{}];
    const seen = new Set([key({})]);
    let index = 0;
    while (index < found.length && found.length < limit) {
        const page = render(found[index]!);
        for (const match of page.matchAll(SETTING)) {
            const name = unescape(match[1]!);
            const value = unescape(match[2]!);
            const settings = { ...found[index]!, [name]: value };
            if (!seen.has(key(settings))) {
                seen.add(key(settings));
                found.push(settings);
            }
        }
        index += 1;
    }
    return found.slice(0, limit);
}

/** What the page's script draws for each of `cases`, run as a page runs it. */
function runScript(script: string, cases: Settings[]): { html: string; shown: string[] }[] {
    const context: Record<string, unknown> = { cases };
    runInNewContext(`${script}\nglobalThis.results = JSON.stringify(cases.map((settings) => renderList(settings)));\n`, context);
    return JSON.parse(context.results as string) as { html: string; shown: string[] }[];
}

function render(path: string, settings: Settings): string {
    return renderFeature(project, config.stdDir, path, null, new Map(Object.entries(settings)))[0];
}

describe("live dialog", () => {
    it.each(FEATURES)("script draws what fs ui renders: %s", (name) => {
        const path = feature(name);
        const rendered = new Map<string, string>();
        const cached = (settings: Settings): string => {
            if (!rendered.has(key(settings))) rendered.set(key(settings), render(path, settings));
            return rendered.get(key(settings))!;
        };
        const cases = states(cached, 40);
        const [data, conditions] = dialogData(project, config.stdDir, path, null);
        const drawn = runScript(pageScript(data, conditions), cases);
        cases.forEach((settings, index) => {
            const expected = splitPage(cached(settings))[1];
            expect(same(drawn[index]!.html), `${name} with ${JSON.stringify(settings)}`).toBe(same(expected));
        });
    });

    it("arrays' items are drawn, each with its own settings", () => {
        const cases: [string, Settings[]][] = [
            [
                "uiTestBench.local.fs",
                [{ items: "2" }, { items: "3", "items.1.itemName": "Bolt <1>", "items.2.itemLength": "2 in", "items.0.itemCheckbox": "true" }]
            ],
            // An item's conditions read its own parameters, and the feature's
            [
                "robotBelt.fs",
                [{ selectionType: "COMPLEX", pulleys: "2", "pulleys.0.beltSide": "OUTSIDE" }, { pulleys: "2", "pulleys.1.selectionType": "ROBOT_PULLEY" }]
            ]
        ];
        for (const [name, states] of cases) {
            const path = feature(name);
            const [data, conditions] = dialogData(project, config.stdDir, path, null);
            const drawn = runScript(pageScript(data, conditions), states);
            states.forEach((settings, index) => {
                expect(same(drawn[index]!.html), `${name} with ${JSON.stringify(settings)}`).toBe(same(splitPage(render(path, settings))[1]));
            });
        }
    });

    it.each([...FEATURES, "robotGear.fs", "robotBelt.fs"])("as data, shows what the script does: %s", (name) => {
        const path = feature(name);
        const cases = states((settings) => render(path, settings), 25);
        const dialog = featureDialog(project, config.stdDir, path, null);
        const keysOf = (items: readonly ShownItem[]): string[] =>
            items.flatMap((item) => (item.t === "g" ? keysOf(item.items) : [item.key, ...(item.items ?? []).flatMap(keysOf)]));
        const [data, conditions] = dialogData(project, config.stdDir, path, null);
        const drawn = runScript(pageScript(data, conditions), cases);
        cases.forEach((settings, index) => {
            expect(keysOf(shownItems(dialog, settings)).sort(), `${name} with ${JSON.stringify(settings)}`).toEqual(
                drawn[index]!.shown.sort()
            );
        });
    });

    it("typed values are drawn", () => {
        const path = feature("uiTestBench.local.fs");
        const [data, conditions] = dialogData(project, config.stdDir, path, null);
        const [result] = runScript(pageScript(data, conditions), [{ length: "1 <in>" }]);
        const expected = splitPage(render(path, { length: "1 <in>" }))[1];
        expect(same(result!.html)).toBe(same(expected));
        expect(result!.html).toContain("1 &lt;in&gt;");
    });

    it("set by parameters follow what their functions read", () => {
        // Robot frame's hidden No top holes is set by editing logic from its "Set By" function, isNoTopHolesFrame (and
        // No side holes likewise): a tube with rows of holes on a face shows their distance, and hides it without, and
        // with neither, the hole parameters too, in fs ui and on the page alike
        const path = feature("robotFrame.fs");
        const custom = { program: "FRC", source: "CUSTOM" };
        const cases: Settings[] = [
            { ...custom, customFrame: "Tube > 2x1" },
            { ...custom, customFrame: "Tube > 1x1 > 0 > 0" },
            { ...custom, customFrame: "Tube > 2x1 > 0 > 1" },
            { ...custom, customFrame: "Tube > Custom", topHoles: "false" },
            { program: "FTC" }
        ];
        const [data, conditions] = dialogData(project, config.stdDir, path, null);
        expect(data.parameters.get("noTopHoles")!.setBy!.get("k")).toBe("program");
        const drawn = runScript(pageScript(data, conditions), cases);
        const rendered = cases.map((settings) => splitPage(render(path, settings))[1]);
        expect(drawn.map((result) => same(result.html))).toEqual(rendered.map(same));
        expect(rendered[0]).toContain("Top row distance");
        expect(rendered[0]).toContain("Distance between holes");
        expect(rendered[1]).not.toContain("Top row distance");
        expect(rendered[1]).not.toContain("Distance between holes");
        for (const page of rendered.slice(2, 4)) {
            expect(page).not.toContain("Top row distance");
            expect(page).toContain("Side row distance");
            expect(page).toContain("Distance between holes");
        }
    });

    it("set by follows a lookup table a level at a time", () => {
        // Its function reads only the belt's supplier, so only that's branched on, however many belts there are
        repo = realpathSync.native(mkdtempSync(`${tmpdir()}/fs-dialog-`)).replace(/\\/g, "/");
        writeFile(`${repo}/fs.toml`, `documents.backend = { role = "backend", url = "https://cad.onshape.com/documents/d/w/w" }\nstd = "${config.stdDir}"\n`);
        writeFile(`${repo}/featurescripts/belt.fs`, CUSTOM_BELT_FEATURE);
        const other = loadConfig(nodeFiles, repo);
        const files = other.project(nodeFiles);
        const path = `${repo}/featurescripts/belt.fs`;
        const cases: Settings[] = [{}, { belt: "Custom" }, { belt: "WCP > 15 mm > 200T" }];
        const [data, conditions] = dialogData(files, other.stdDir, path, null);
        const leaf = (setting: string) => new Map([["v", setting]]);
        expect(data.parameters.get("isCustomBelt")!.setBy).toEqual(
            new Map<string, unknown>([
                ["k", "belt"],
                ["l", "supplier"],
                ["b", new Map([["Custom", leaf("true")], ["WCP", leaf("false")]])]
            ])
        );
        const drawn = runScript(pageScript(data, conditions), cases);
        const rendered = cases.map((settings) => splitPage(renderFeature(files, other.stdDir, path, null, new Map(Object.entries(settings)))[0])[1]);
        expect(drawn.map((result) => same(result.html))).toEqual(rendered.map(same));
        expect(rendered.map((page) => page.includes("Belt teeth"))).toEqual([false, true, false]);
    });
});

let repo: string | undefined;

afterEach(() => {
    if (repo) rmSync(repo, { recursive: true, force: true });
    repo = undefined;
});

const CUSTOM_BELT_FEATURE = `FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

export const beltTable = {
        "name" : "supplier",
        "displayName" : "Supplier",
        "default" : "WCP",
        "entries" : {
            "Custom" : {},
            "WCP" : {
                "name" : "width",
                "displayName" : "Width",
                "default" : "9 mm",
                "entries" : {
                    "9 mm" : { "name" : "teeth", "displayName" : "Teeth", "default" : "100T", "entries" : { "100T" : {}, "200T" : {} } },
                    "15 mm" : { "name" : "teeth", "displayName" : "Teeth", "default" : "100T", "entries" : { "100T" : {}, "200T" : {} } }
                }
            }
        }
    };

export function isCustomBeltChosen(definition is map) returns boolean
{
    return definition.belt.supplier == "Custom";
}

annotation { "Feature Type Name" : "Widget", "Editing Logic Function" : "widgetEditLogic" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Belt", "Lookup Table" : beltTable }
        definition.belt is LookupTablePath;

        annotation { "Name" : "Custom belt", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "isCustomBeltChosen" }
        definition.isCustomBelt is boolean;

        if (definition.isCustomBelt)
        {
            annotation { "Name" : "Belt teeth" }
            isInteger(definition.beltTeeth, POSITIVE_COUNT_BOUNDS);
        }
    }
    {
    });

export function widgetEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean) returns map
{
    definition.isCustomBelt = isCustomBeltChosen(definition);
    return definition;
}
`;
