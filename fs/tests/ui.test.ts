import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { ICONS_SVG, ONSHAPE_ICONS } from "../src/cli/assets.ts";
import { loadConfig } from "../src/cli/config.ts";
import { assetsModule } from "../src/cli/gen-assets.ts";
import {
    BUTTONS,
    ICON_VALUES,
    Node,
    PARAMETER_ICONS,
    Parser,
    renderFeature,
    type RenderInfo,
    SPRITE_ICONS,
    UiError
} from "../src/cli/ui.ts";
import { findChromium, screenshot } from "../src/cli/ui-node.ts";
import { scan } from "../src/lsp/scanner.ts";
import { MemoryFiles } from "../src/util/files.ts";

const FEATURE = `FeatureScript 1;
import(path : "onshape/std/common.fs", version : "1.0");
import(path : "core/shared.fs", version : "");

export enum Placement
{
    annotation { "Name" : "Edge" }
    EDGE,
    annotation { "Name" : "Point" }
    POINT,
    annotation { "Name" : "Old", "Hidden" : true }
    OLD
}

export predicate isPoint(definition is map)
{
    definition.placement == Placement.POINT;
}

annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Placement", "UIHint" : ["HORIZONTAL_ENUM"] }
        definition.placement is Placement;

        annotation { "Name" : "Size", "Lookup Table" : sizeTable }
        definition.size is LookupTablePath;

        if (!isPoint(definition))
        {
            annotation { "Name" : "Edges", "Filter" : EntityType.EDGE }
            definition.edges is Query;

            annotation { "Name" : "Hidden", "UIHint" : UIHint.ALWAYS_HIDDEN }
            isAnything(definition.hidden);
        }
        else
        {
            annotation { "Name" : "Point" }
            definition.point is Query;
        }

        sharedPredicate(definition, "Depth");

        annotation { "Name" : "Second", "Default" : true }
        definition.hasSecond is boolean;

        annotation { "Group Name" : "Second", "Driving Parameter" : "hasSecond", "Collapsed By Default" : false }
        {
            if (definition.hasSecond)
            {
                annotation { "Name" : "Second depth" }
                isLength(definition.secondDepth, LENGTH_BOUNDS);
            }
        }
    }
    {
    }, { "placement" : Placement.EDGE });

export const sizeTable = {
        "name" : "vendor",
        "displayName" : "Vendor",
        "entries" : {
            "WCP" : { "name" : "size", "displayName" : "Size", "default" : "1/2 in.", "entries" : { "3/8 in." : {}, "1/2 in." : {} } },
            "REV" : { "name" : "size", "displayName" : "Size", "entries" : { "3/8 in." : {} } }
        }
    };
`;

const SHARED = `FeatureScript 1;
export predicate sharedPredicate(definition is map, name is string)
{
    annotation { "Name" : name }
    isLength(definition.depth, LENGTH_BOUNDS);

    annotation { "Name" : "Flip", "UIHint" : UIHint.OPPOSITE_DIRECTION }
    definition.flip is boolean;

    annotation { "Name" : "Offset", "UIHint" : ["DISPLAY_SHORT", "FIRST_IN_ROW"] }
    definition.hasOffset is boolean;
    if (definition.hasOffset)
    {
        annotation { "Name" : "Offset", "UIHint" : ["DISPLAY_SHORT"] }
        isLength(definition.offset, LENGTH_BOUNDS);
    }
}
`;

const STD_BOUNDS = `FeatureScript 1;
export const LENGTH_BOUNDS =
{
    (meter)      : [-500, 0.025, 500],
    (inch)       : 1.0
} as LengthBoundSpec;
`;

/** A repo in memory, with widget.fs (FEATURE, or `widget`): the renderer reads nothing else. */
function repo(widget = FEATURE): MemoryFiles {
    return new MemoryFiles(
        {
            "/repo/fs.toml": '[documents.backend]\nrole = "backend"\nurl = "https://cad.onshape.com/documents/d/w/w"\n',
            "/repo/featurescripts/widget.fs": widget,
            "/repo/featurescripts/core/shared.fs": SHARED,
            "/repo/std/common.fs": 'FeatureScript 1;\nexport import(path : "onshape/std/valueBounds.fs", version : "1.0");\n',
            "/repo/std/valueBounds.fs": STD_BOUNDS
        },
        "/repo"
    );
}

function render(files: MemoryFiles, settings: string[] = [], info?: Partial<RenderInfo>): [string, string[]] {
    const config = loadConfig(files, "/repo");
    const overrides = new Map(settings.map((setting) => {
        const index = setting.indexOf("=");
        return [setting.slice(0, index), setting.slice(index + 1)] as [string, string];
    }));
    return renderFeature(config.project(files), config.stdDir, "/repo/featurescripts/widget.fs", null, overrides, { info });
}

/** The text shown in a dialog: its text and its inputs' values, without dropdowns' (closed) options or icons. */
function texts(page: string): string[] {
    let body = page.slice(page.indexOf("<body>"));
    body = body.replace(/<ul class='os-select-choices.*?<\/ul>/g, "");
    body = body.replace(/<svg[\s\S]*?<\/svg>/g, "");
    body = body.replace(/<input[^>]* value='([^']*)'[^>]*>/g, "<i>$1</i>");
    return body.split(/<[^>]+>/).filter((text) => text.trim());
}

/** The markup of a parameter in a list. */
function parameter(page: string, name: string): string {
    let start = page.indexOf(` data-parameter-id='${name}'`);
    expect(start).toBeGreaterThanOrEqual(0);
    start = page.lastIndexOf("<div class='os-parameter-list-item", start);
    const ends = ["<div class='os-parameter-list-item", "</os-parameter-group>"]
        .map((marker) => page.indexOf(marker, start + 1))
        .filter((end) => end >= 0);
    return page.slice(start, Math.min(...ends));
}

function count(text: string, part: string): number {
    return text.split(part).length - 1;
}

describe("fs ui", () => {
    it("dialog follows the precondition", () => {
        const [page, warnings] = render(repo());
        expect(warnings).toEqual([]);
        expect(texts(page)).toEqual([
            "Widget 1",
            // A horizontal enum, without the hidden value
            "Edge",
            "Point",
            // Each level of the lookup table, at its default: with none named, the first in key order, as Onshape picks
            "Vendor",
            "REV",
            "Size",
            "3/8 in.",
            // The branch for edges, without the hidden parameter
            "Edges",
            // From the predicate in another file, with its argument; the flip button joins its row
            "Depth",
            "1 in",
            "Offset",
            // The group's driving parameter is its header
            "Second",
            "Second depth",
            "1 in"
        ]);
        // Onshape's markup: the chosen tab is active, and clicking a tab sets it
        expect(page).toContain(
            "<div class='option os-active os-param-form-item' data-enum-param-value='EDGE' data-set='placement' data-value='EDGE'>"
        );
        // The flip button, with Onshape's icon, in the column beside the depth
        const flip = parameter(page, "flip");
        expect(flip).toContain("os-param-fits-in-right-column");
        expect(flip).toContain("#svg-icon-flip-direction-opposite");
        expect(flip).toContain("data-set='flip' data-value='true'");
        expect(parameter(page, "depth")).toContain("os-param-fill-first-column");
        // The group's driving parameter is a checkbox in its header
        expect(page).toContain(
            "<div class='os-param-group-driving-parameter os-parameter-list-item' data-parameter-id='hasSecond' data-tip-name='Second'"
        );
    });

    it("buttons which start rows", () => {
        // As std's mate connector's: Flip primary axis starts a row after a query, and Reorient secondary axis joins it
        const files = repo(`FeatureScript 1;
import(path : "onshape/std/common.fs", version : "1.0");

annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Location", "Filter" : EntityType.VERTEX, "MaxNumberOfPicks" : 1 }
        definition.location is Query;

        annotation { "Name" : "Flip primary axis", "UIHint" : ["OPPOSITE_DIRECTION", "FIRST_IN_ROW"] }
        definition.flipPrimaryAxis is boolean;

        annotation { "Name" : "Reorient secondary axis", "UIHint" : ["MATE_CONNECTOR_AXIS_TYPE"] }
        definition.secondaryMateAxis is boolean;
    }
    {
    });
`);
        const [page] = render(files);
        const location = parameter(page, "location");
        expect(location).toContain("os-param-fill-both-columns");
        expect(location).not.toContain("os-param-fill-first-column");
        // Both buttons, side by side in a row of their own
        let row = page.slice(page.indexOf("os-param-button-row"));
        row = row.slice(0, row.indexOf("</os-parameter-group>"));
        expect(row).toContain("data-parameter-id='flipPrimaryAxis'");
        expect(row).toContain("data-parameter-id='secondaryMateAxis'");
        expect(row).not.toContain("os-param-fits-in-right-column");
    });

    it("short parameters share a row", () => {
        const [page] = render(repo(), ["hasOffset=true"]);
        // Onshape lays out short parameters beside each other, and doesn't label short values
        const hasOffset = parameter(page, "hasOffset");
        const offset = parameter(page, "offset");
        expect(hasOffset).toContain("os-param-display-short");
        expect(offset).toContain("os-param-display-short");
        expect(texts("<body>" + hasOffset)).toEqual(["Offset"]);
        expect(hasOffset).toContain(" checked");
        expect(texts("<body>" + offset)).toEqual(["1 in"]);
    });

    it("settings change the dialog", () => {
        const [page] = render(repo(), ["placement=POINT", "size=REV > 3/8 in.", "hasSecond=false", "depth=2 in"]);
        const shown = texts(page);
        expect(shown).not.toContain("Edges");
        expect(shown).toContain("Point");
        expect(shown[shown.indexOf("Vendor") + 1]).toBe("REV");
        expect(shown).not.toContain("Second depth");
        expect(shown).toContain("2 in");
        // The unchecked group keeps its header, closed
        expect(shown).toContain("Second");
        expect(page).toContain("os-param-group-expander node-expander-disabled");
        expect(page).toContain("<div class='os-param-group-collapsible-contents ng-hide'>");
    });

    it("the ternary is left-associative, as in Onshape", () => {
        const names = (node: Node): unknown => (node.kind === "name" ? node.args[0] : node.args.map(names));
        expect(names(new Parser(scan("a ? b : c ? d : e").tokens).expression())).toEqual([["a", "b", "c"], "d", "e"]);
        expect(names(new Parser(scan("a ? b ? c : d : e").tokens).expression())).toEqual(["a", ["b", "c", "d"], "e"]);
    });

    it("groups inside false conditions keep their headers", () => {
        const files = repo(DRIVEN_GROUP_FEATURE);
        let [page] = render(files);
        expect(texts(page).slice(1)).toEqual(["Extra"]);
        expect(page).toContain("data-driving-parameter-id='hasExtra'");
        expect(page).toContain("ng-hide");
        [page] = render(files, ["hasExtra=true"]);
        expect(texts(page).slice(1)).toEqual(["Extra", "Extra depth", "1 in"]);
    });

    it("a driven group's header comes before its else branch", () => {
        // An off group's header is where its driving parameter is declared, then what the else shows
        const files = repo(
            DRIVEN_GROUP_FEATURE.replace(
                `            }
        }
    }`,
                `            }
        }
        else
        {
            annotation { "Name" : "Plain" }
            definition.plain is boolean;
        }
    }`
            )
        );
        const [page, warnings] = render(files);
        expect(warnings).toEqual([]);
        expect(texts(page).slice(1)).toEqual(["Extra", "Plain"]);
    });

    it("groups hidden with their driving parameters", () => {
        const files = repo(HIDDEN_DRIVEN_GROUP_FEATURE);
        let [page] = render(files, ["hasSecond=true"]);
        expect(texts(page).slice(1)).toEqual(["Symmetric", "Second", "Offset", "1 in"]);
        // A button after a checkbox and a short value stays in their row
        let row = page.slice(page.indexOf("data-parameter-id='hasOffset'"));
        row = row.slice(0, row.indexOf("</os-parameter-group>"));
        expect(row).toContain("data-parameter-id='offsetOpposite'");
        // Hiding the group's driving parameter hides the group, header and all
        [page] = render(files, ["symmetric=true", "hasSecond=true"]);
        expect(texts(page).slice(1)).toEqual(["Symmetric"]);
        expect(page).not.toContain("data-group=");
    });

    it("nested groups", () => {
        const files = repo(NESTED_GROUP_FEATURE);
        let [page, warnings] = render(files);
        expect(warnings).toEqual([]);
        expect(texts(page).slice(1)).toEqual(["Outer", "Outer depth", "1 in", "Inner", "Inner depth", "1 in", "Extra"]);
        // Each nested group is a row of the outer group, with its driving parameter in its header
        expect(count(page, " data-group=")).toBe(3);
        const inner = page.indexOf("data-group='Inner'");
        expect(page.lastIndexOf("<div class='os-param-subgroup-row'>", inner)).toBeGreaterThan(page.indexOf("data-group='Outer'"));
        expect(page).toContain("data-driving-parameter-id='hasExtra'");
        [page] = render(files, ["hasExtra=true"]);
        expect(texts(page).slice(1)).toEqual([
            "Outer",
            "Outer depth",
            "1 in",
            "Inner",
            "Inner depth",
            "1 in",
            "Extra",
            "Extra depth",
            "1 in"
        ]);
    });

    it("bad settings are reported", () => {
        expect(() => render(repo(), ["placement=SIDEWAYS"])).toThrow(UiError);
        expect(() => render(repo(), ["placement=SIDEWAYS"])).toThrow(/no value SIDEWAYS/);
        expect(() => render(repo(), ["size=AndyMark"])).toThrow(/no 'AndyMark'/);
        const [, warnings] = render(repo(), ["point=x", "nothing=1"]);
        expect(warnings).toEqual([
            "nothing isn't a parameter, so --set nothing did nothing.",
            "point isn't shown, so --set point did nothing."
        ]);
    });

    it("conditions read parameters declared anywhere", () => {
        // Every parameter has a value, even where it isn't shown, and conditions before its declaration read it
        const files = repo(FORWARD_FEATURE);
        let [page, warnings] = render(files);
        expect(warnings).toEqual([]);
        expect(texts(page).slice(1)).toEqual(["Shown by a later default", "Flag"]);
        [page] = render(files, ["flag=false"]);
        expect(texts(page).slice(1)).toEqual(["Flag"]);
    });

    it("arrays", () => {
        const files = repo(ARRAY_FEATURE);
        let [page, warnings] = render(files);
        expect(warnings).toEqual([]);
        // New features start with no items
        expect(texts(page).slice(1)).toEqual(["Holes", "CLEAR", "Add hole", "Total", "1 in"]);
        expect(parameter(page, "total")).toContain("os-param-readonly");
        [page] = render(files, ["holes=2", "holes.1.name=Big", "holes.1.depth=2 in"]);
        expect(texts(page).slice(1)).toEqual([
            "Holes",
            "CLEAR",
            "Hole (1 in)",
            "&times;",
            "Name",
            "Hole",
            "Depth",
            "1 in",
            // Each item's parameters can be set
            "Big (2 in)",
            "&times;",
            "Name",
            "Big",
            "Depth",
            "2 in",
            "Add hole",
            "Total",
            "1 in"
        ]);
        expect(page).toContain("data-set='holes.1.depth'");
        expect(page).toContain("data-remove='holes' data-index='1'");
        expect(page).toContain("data-set='holes' data-value='3'>Add hole");
        expect(page).toContain("#svg-icon-hole-tolerance-precision");
        expect(() => render(files, ["holes=many"])).toThrow(/how many items/);
    });

    it("screenshot", (context) => {
        try {
            findChromium();
        } catch (error) {
            if (!(error instanceof UiError)) throw error;
            context.skip("Chromium isn't installed");
        }
        const [page] = render(repo());
        const directory = mkdtempSync(join(tmpdir(), "fs-ui-test-"));
        try {
            const output = join(directory, "widget.png");
            screenshot(page, output);
            expect([...readFileSync(output).subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        } finally {
            rmSync(directory, { recursive: true, force: true });
        }
    });

    it("icons exist", () => {
        for (const name of new Set([...Object.values(PARAMETER_ICONS), ...Object.values(ICON_VALUES)])) {
            expect(ONSHAPE_ICONS[name], name).toBeDefined();
        }
        const names = new Set([
            ...Object.values(BUTTONS),
            ...Object.values(SPRITE_ICONS),
            "collapsed",
            "mate-connector-button",
            "ok-button"
        ]);
        for (const name of names) expect(ICONS_SVG, name).toContain(`id="svg-icon-${name}"`);
    });

    it("assets.ts is generated from the files it embeds", () => {
        const assets = fileURLToPath(new URL("../src/cli/assets.ts", import.meta.url));
        expect(existsSync(assets)).toBe(true);
        // A Windows checkout writes it with CRLF
        expect(readFileSync(assets, "utf-8").replace(/\r\n/g, "\n"), "run npx tsx fs/src/cli/gen-assets.ts").toBe(assetsModule());
    });

    it("html for the preview", () => {
        // The dialog's HTML (for the VS Code extension's preview, `fs ui -o -`)
        const [page] = render(repo(), ["placement=POINT"]);
        expect(page.startsWith("<!doctype html>")).toBe(true);
        // Controls say which parameter they set, and to what
        expect(page).toContain("data-set='placement' data-value='EDGE'><span>Edge</span>");
    });

    it("tooltips", () => {
        // Each parameter says what the preview's tooltip for it shows: its name, its default, and its UI hints
        const [page] = render(repo(), ["placement=POINT", "size=REV", "depth=3 in", "hasSecond=false"]);
        const tips: Record<string, Record<string, string>> = {};
        for (const name of ["placement", "size", "depth", "flip", "hasSecond"]) {
            const tag = new RegExp(`<div [^>]*data-parameter-id='${name}' data-tip-[^>]*>`).exec(page)![0];
            tips[name] = Object.fromEntries([...tag.matchAll(/ data-tip-(\w+)='([^']*)'/g)].map((match) => [match[1]!, match[2]!]));
        }
        expect(tips).toEqual({
            // The feature's defaults map gives placement's default
            placement: { name: "Placement", default: "Edge", hints: "HORIZONTAL_ENUM" },
            size: { name: "Size", default: "REV &gt; 3/8 in." },
            depth: { name: "Depth", default: "1 in" },
            flip: { name: "Flip", default: "false", hints: "OPPOSITE_DIRECTION" },
            hasSecond: { name: "Second", default: "true" }
        });
    });

    it("render reports what conditions read", () => {
        const info: Partial<RenderInfo> = {};
        render(repo(), ["hasSecond=false"], info);
        // Every condition's parameters, even those of branches not shown, and in predicates in other files
        expect(info.conditions).toEqual(new Set(["placement", "hasSecond", "hasOffset"]));
        expect(info.parameters!.get("hasSecond")!.kind).toBe("boolean");
    });
});

describe("the renderer runs anywhere", () => {
    // What a Worker or the browser calls: renderFeature on a project whose files are in memory
    it("renders a dialog from a MemoryFiles project", () => {
        const files = new MemoryFiles(
            {
                "/r/fs.toml": '[documents.backend]\nrole = "backend"\nurl = "https://cad.onshape.com/documents/d/w/w"\n',
                "/r/featurescripts/f.fs": `FeatureScript 1;
annotation { "Feature Type Name" : "Thing" }
export const thing = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Big" }
        definition.big is boolean;
    }
    {
    });
`
            },
            "/r"
        );
        const config = loadConfig(files, "/r");
        const [page, warnings] = renderFeature(config.project(files), config.stdDir, "/r/featurescripts/f.fs", null, new Map([["big", "true"]]));
        expect(warnings).toEqual([]);
        expect(page).toContain("<span class='ns-dialog-title'>Thing 1</span>");
        expect(page).toContain("<span class='os-param-checkbox-label'>Big</span>");
        expect(page).toContain(" checked");
    });

    it("imports no Node modules", () => {
        // The modules the render path loads, and everything they import
        const roots = ["ui.ts", "live-dialog.ts", "configurations.ts", "set-by.ts", "set-by-eval.ts", "audit.ts", "strings.ts"];
        const seen = new Set<string>();
        const pending = roots.map((root) => fileURLToPath(new URL(`../src/cli/${root}`, import.meta.url)));
        const found: string[] = [];
        while (pending.length) {
            const path = pending.pop()!;
            if (seen.has(path)) continue;
            seen.add(path);
            const source = readFileSync(path, "utf-8");
            for (const match of source.matchAll(/(?:^|\n)\s*(?:import|export)\b[^;]*?from\s+"([^"]+)"|\bimport\(\s*"([^"]+)"\s*\)/g)) {
                const specifier = match[1] ?? match[2]!;
                if (specifier.startsWith(".")) pending.push(join(path, "..", specifier));
                else if (specifier.startsWith("node:") || ["fs", "path", "os", "child_process", "url"].includes(specifier)) {
                    found.push(`${path}: ${specifier}`);
                }
            }
        }
        expect(found).toEqual([]);
    });
});

const HIDDEN_DRIVEN_GROUP_FEATURE = `FeatureScript 1;
import(path : "onshape/std/common.fs", version : "1.0");

annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Symmetric" }
        definition.symmetric is boolean;

        if (!definition.symmetric)
        {
            annotation { "Name" : "Second" }
            definition.hasSecond is boolean;

            annotation { "Group Name" : "Group", "Driving Parameter" : "hasSecond", "Collapsed By Default" : false }
            {
                annotation { "Name" : "Offset", "UIHint" : ["DISPLAY_SHORT", "FIRST_IN_ROW"], "Default" : true }
                definition.hasOffset is boolean;

                annotation { "Name" : "Offset", "UIHint" : ["DISPLAY_SHORT"] }
                isLength(definition.offset, LENGTH_BOUNDS);

                annotation { "Name" : "Opposite direction", "UIHint" : UIHint.OPPOSITE_DIRECTION }
                definition.offsetOpposite is boolean;
            }
        }
    }
    {
    });
`;

const DRIVEN_GROUP_FEATURE = `FeatureScript 1;
import(path : "onshape/std/common.fs", version : "1.0");

annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Extra" }
        definition.hasExtra is boolean;

        if (definition.hasExtra)
        {
            annotation { "Group Name" : "Extra", "Driving Parameter" : "hasExtra", "Collapsed By Default" : false }
            {
                annotation { "Name" : "Extra depth" }
                isLength(definition.extraDepth, LENGTH_BOUNDS);
            }
        }
    }
    {
    });
`;

const NESTED_GROUP_FEATURE = `FeatureScript 1;
import(path : "onshape/std/common.fs", version : "1.0");

annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Group Name" : "Outer", "Collapsed By Default" : false }
        {
            annotation { "Name" : "Outer depth" }
            isLength(definition.outerDepth, LENGTH_BOUNDS);

            annotation { "Group Name" : "Inner", "Collapsed By Default" : false }
            {
                annotation { "Name" : "Inner depth" }
                isLength(definition.innerDepth, LENGTH_BOUNDS);
            }

            annotation { "Name" : "Extra" }
            definition.hasExtra is boolean;

            annotation { "Group Name" : "Extra", "Driving Parameter" : "hasExtra", "Collapsed By Default" : false }
            {
                if (definition.hasExtra)
                {
                    annotation { "Name" : "Extra depth" }
                    isLength(definition.extraDepth, LENGTH_BOUNDS);
                }
            }
        }
    }
    {
    });
`;

const FORWARD_FEATURE = `FeatureScript 1;
import(path : "onshape/std/common.fs", version : "1.0");

annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        if (definition.flag)
        {
            annotation { "Name" : "Shown by a later default" }
            definition.shown is boolean;
        }

        annotation { "Name" : "Flag", "Default" : true }
        definition.flag is boolean;
    }
    {
    });
`;

const ARRAY_FEATURE = `FeatureScript 1;
import(path : "onshape/std/common.fs", version : "1.0");

annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Holes", "Item name" : "hole", "Item label template" : "#name (#depth)" }
        definition.holes is array;
        for (var hole in definition.holes)
        {
            annotation { "Name" : "Name", "Default" : "Hole" }
            hole.name is string;

            annotation { "Name" : "Depth", "UIHint" : ["CAN_BE_TOLERANT"] }
            isLength(hole.depth, LENGTH_BOUNDS);
        }

        annotation { "Name" : "Total", "UIHint" : ["READ_ONLY"] }
        isLength(definition.total, LENGTH_BOUNDS);
    }
    {
    });
`;
