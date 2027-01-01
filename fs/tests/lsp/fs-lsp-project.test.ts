/** Tests for cross-file analysis (project.ts) on a small repo. */

import * as fs from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { findProject } from "../../src/cli/config.ts";
import { type Module, type Problem, type Project, RenameError } from "../../src/lsp/project.ts";
import { annotationCompletions, definitionHover, projectCompletions } from "../../src/lsp/project-completion.ts";
import { applyFixes, quickFixes } from "../../src/lsp/quick-fixes.ts";
import { buildSemanticTokens } from "../../src/lsp/semantic.ts";
import { basename, join } from "../../src/util/path.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { compareTuples } from "../../src/util/text.ts";
import { BACKEND_CONFIG, STD as REPO_STD, tmpPath, writeText } from "./helpers.ts";

const STD = 'import(path : "onshape/std/common.fs", version : "2909.0");';
const UTILS_ID = "a".repeat(24);
const SHAPES_ID = "b".repeat(24);
const REEXPORT_ID = "c".repeat(24);

const FILES: Record<string, string> = {
    "core/utils.fs": `FeatureScript 2909;
${STD}

/** Doubles a number. */
export function double(value is number) returns number
{
    return value * 2;
}

function hidden() {}
`,
    "core/shapes.fs": `FeatureScript 2909;
${STD}

export enum Shape
{
    CIRCLE,
    SQUARE
}

export operator+(a is Shape, b is Shape) { return a; }
`,
    "core/reexport.fs": `FeatureScript 2909;
export import(path : "${UTILS_ID}", version : "v");
`,
    "feature.fs": `FeatureScript 2909;
${STD}
import(path : "${REEXPORT_ID}", version : "v");
import(path : "${SHAPES_ID}", version : "v");
import(path : "${"d".repeat(24)}", version : "v");

export function run(context is Context)
{
    const x = double(1);
    const shape = Shape.CIRCLE;
    for (var i, value in [1, 2])
    {
        println(i ~ value ~ missing);
    }
    try
    {
        hidden();
    }
    catch (error)
    {
        throw error;
    }
}
`
};

let tmp: string;
let project: Project;

beforeEach(() => {
    tmp = tmpPath();
    writeText(`${tmp}/fs.toml`, BACKEND_CONFIG);
    for (const [path, code] of Object.entries(FILES)) writeText(`${tmp}/featurescripts/${path}`, code);
    const ids = { [UTILS_ID]: "core/utils.fs", [SHAPES_ID]: "core/shapes.fs", [REEXPORT_ID]: "core/reexport.fs" };
    writeText(`${tmp}/fs-studios.json`, JSON.stringify({ version: 1, studios: ids }));
    project = findProject(nodeFiles, `${tmp}/featurescripts/feature.fs`)!;
    expect(project).not.toBeNull();
});

function code(path: string): string {
    return join(project.codeDir, path);
}

function module(path: string): Module {
    return project.module(code(path))!;
}

function write(path: string, text: string): string {
    const full = code(path);
    writeText(full, text);
    return full;
}

function offsetOf(path: string, text: string, skip = 0): number {
    const source = module(path).parsed.source;
    return source.indexOf(text, skip ? source.indexOf(text) + skip : 0);
}

function codes(problems: Problem[], prefix: string): Problem[] {
    return problems.filter((p) => p.code === prefix);
}

function sortTuples<T extends unknown[]>(items: T[]): T[] {
    return [...items].sort(compareTuples);
}

describe("project", () => {
    it("problems", () => {
        const feature = module("feature.fs");
        const problems = new Set(
            project.check(feature).map((p) => JSON.stringify([p.code, feature.parsed.source.slice(p.start, p.end)]))
        );
        expect(problems).toEqual(
            new Set(
                [
                    // Loop and catch variables are declared; hidden isn't exported
                    ["undefined", "missing"],
                    ["undefined", "hidden"],
                    ["unknown-import", `"${"d".repeat(24)}"`],
                    // ... and set but never used
                    ["unused-variable", "x"],
                    ["unused-variable", "shape"]
                ].map((entry) => JSON.stringify(entry))
            )
        );
    });

    it("std names need their module visible", () => {
        // ModifyFilletType is in modifyFillet.fs, which common.fs doesn't export; max's overloads are in math.fs,
        // which it does
        const body = "export function f() { return [ModifyFilletType.CHANGE_RADIUS, max(1, 2), max([1, 2])]; }\n";
        const path = write("fillet.fs", `FeatureScript 2909;\n${STD}\n${body}`);
        const undefinedMessages = codes(project.check(project.module(path)!), "undefined").map((p) => p.message);
        expect(undefinedMessages).toEqual(["ModifyFilletType isn't defined in this file or anything it imports."]);
        write(
            "fillet.fs",
            `FeatureScript 2909;\n${STD}\nimport(path : "onshape/std/modifyFillet.fs", version : "2909.0");\n${body}`
        );
        expect(codes(project.check(project.module(path)!), "undefined")).toEqual([]);
    });

    it("unused imports", () => {
        const feature = module("feature.fs");
        write("feature.fs", feature.parsed.source.replace("double(1)", "1"));
        const unused = codes(project.check(module("feature.fs")), "unused-import");
        expect(unused.map((p) => p.message)).toEqual(["Nothing from core/reexport.fs is used."]);
        // Re-exports are never unused
        expect(project.check(module("core/reexport.fs"))).toEqual([]);
    });

    it("unknown imports need studios", () => {
        fs.unlinkSync(project.studiosPath);
        expect(project.check(module("feature.fs")).some((p) => p.code === "unknown-import")).toBe(false);
    });

    it("definitions follow reexports", () => {
        const feature = module("feature.fs");
        const found = project.definitions(feature, offsetOf("feature.fs", "double"));
        expect(found.map(([owner, declaration]) => [owner.relative, declaration.name])).toEqual([["core/utils.fs", "double"]]);
        const members = project.definitions(feature, offsetOf("feature.fs", "CIRCLE"));
        expect(members.map(([owner, member]) => [owner.relative, member.kind])).toEqual([["core/shapes.fs", "enumMember"]]);
    });

    it("references across files", () => {
        const utils = module("core/utils.fs");
        const references = project.references(utils, offsetOf("core/utils.fs", "double"));
        expect(references.map(([owner]) => owner.relative).sort()).toEqual(["core/utils.fs", "feature.fs"]);
        const named = project.referencesToName("double");
        expect(named).toHaveLength(1);
        expect(named[0]![2].map(([owner]) => owner.relative)).toEqual(["feature.fs"]);
    });

    it("overlays", () => {
        const path = nodeFiles.resolve(code("feature.fs"));
        project.overlays.set(path, module("feature.fs").parsed.source.replaceAll("missing", "1"));
        const problems = project.check(module("feature.fs"));
        expect(problems.some((p) => p.code === "undefined" && p.message.startsWith("missing"))).toBe(false);
    });

    it("importers", () => {
        expect(project.importers(module("core/utils.fs")).map((m) => m.relative)).toEqual(["core/reexport.fs"]);
    });

    it("imports by path", () => {
        const path = write(
            "byPath.fs",
            'FeatureScript 2909;\nimport(path : "core/utils.fs", version : "");\n' +
                'import(path : "core/nope.fs", version : "");\nexport const a = double(1);\n'
        );
        const byPath = project.module(path)!;
        expect(project.check(byPath).map((p) => [p.code, p.message])).toEqual([
            ["unknown-import", "core/nope.fs doesn't exist in the code folder."]
        ]);
        const found = project.definitions(byPath, byPath.parsed.source.indexOf("double"));
        expect(found.map(([owner]) => owner.relative)).toEqual(["core/utils.fs"]);
    });

    it("images imported by path", () => {
        write("icon.svg", "<svg/>");
        const path = write(
            "withIcon.fs",
            'FeatureScript 2909;\nexport Icon::import(path : "icon.svg", version : "");\n' +
                'export Missing::import(path : "core/nope.svg", version : "");\n'
        );
        expect(project.check(project.module(path)!).map((p) => [p.code, p.message])).toEqual([
            ["unknown-import", "core/nope.svg doesn't exist in the code folder."]
        ]);
    });

    it("part studios of other documents", () => {
        // Imported by document, version, and element id: nothing here can check them
        const path = write(
            "withPartStudio.fs",
            'FeatureScript 2909;\nexport Block::import(path : "5e3874e07384706ec3840340/5657eb187a0b8ed8fb95125a/' +
                'c0895459c41bc1da9850fd7e", version : "4173ef57af8115dabb532b5d");\n'
        );
        expect(project.check(project.module(path)!)).toEqual([]);
    });

    it("bare map keys", () => {
        const path = write(
            "keys.fs",
            'FeatureScript 2909;\nconst KEY = "k";\nconst a = { KEY : 1, (KEY) : 2, "KEY" : 3, other : 4 };\n'
        );
        const problems = codes(project.check(project.module(path)!), "bare-key");
        expect(problems).toHaveLength(1);
        expect(problems[0]!.message.startsWith('This key is the string "KEY"')).toBe(true);
    });

    it("variables are visible after their declaration", () => {
        const path = write(
            "scope.fs",
            "FeatureScript 2909;\n" +
                "function twice(x) { return x * 2; }\n" +
                "export function run()\n{\n" +
                "    if (true)\n    {\n    }\n" +
                // After a block, and calling the function of the same name
                "    const twice = twice(1);\n" +
                "    return twice;\n}\n"
        );
        const scoped = project.module(path)!;
        expect(project.check(scoped)).toEqual([]);
        const source = scoped.parsed.source;
        let found = project.definitions(scoped, source.indexOf("twice(1)"));
        expect(found.map(([, d]) => d.kind)).toEqual(["function"]);
        found = project.definitions(scoped, source.indexOf("return twice") + 7);
        expect(found.map(([, d]) => d.kind)).toEqual(["variable"]);
    });

    it("imported names are highlighted", () => {
        write("core/shapes.fs", "FeatureScript 2909;\nexport enum Shape { CIRCLE }\nexport const SIDES = 4;\n");
        const path = write(
            "use.fs",
            `FeatureScript 2909;\nimport(path : "${SHAPES_ID}", version : "v");\n` +
                "export const a = [SIDES, Shape.CIRCLE];\n"
        );
        const used = project.module(path)!;
        const tokens = new Map(
            buildSemanticTokens(used.parsed, project.importedNames(used)).map((t) => [t.token.value, [t.type, t.modifiers]])
        );
        expect(tokens.get("SIDES")).toEqual(["variable", ["readonly"]]);
        expect(tokens.get("Shape")![0]).toBe("enum");
        expect(tokens.get("CIRCLE")).toEqual(["enumMember", ["readonly"]]);
    });

    it("imports and namespaces are highlighted", () => {
        const path = write(
            "icons.fs",
            'FeatureScript 2909;\nIcon::import(path : "abc", version : "def");\n' +
                "export const a = [Icon::BLOB_DATA, Icon::build];\n" +
                "export function b() { try silent { return 1; } }\n"
        );
        const icons = project.module(path)!;
        const tokens = new Map(buildSemanticTokens(icons.parsed).map((t) => [`${t.token.value}:${t.token.line}`, t.type]));
        expect(tokens.get("path:1")).toBe("property");
        expect(tokens.get("version:1")).toBe("property");
        expect(tokens.get("BLOB_DATA:2")).toBe("variable");
        expect(tokens.get("build:2")).toBe("function");
        expect(tokens.get("silent:3")).toBe("keyword");
    });

    it("lints", () => {
        const path = write(
            "lint.fs",
            "FeatureScript 2909;\n" +
                'const SIZES = { "a" : true };\n' +
                "predicate isBig(definition is map) { definition.size > 1; }\n" +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                "        if (SIZES[definition.size]) { }\n" +
                "        if (isBig(definition) && definition.flag) { }\n" +
                "        for (var item in definition.items) { if (item.on) { } }\n" +
                "    }\n    {\n" +
                "        if (definition.flag == true) { }\n" +
                "        const chained = definition.a ? 1 : definition.b ? 2 : 3;\n" +
                '        const fine = [definition.a ? 1 : (definition.b ? 2 : 3), definition.a ? definition.b ? 1 : 2 : 3, { "k" : definition.a ? 1 : 2 }];\n' +
                "    });\n"
        );
        const linted = project.module(path)!;
        const problems = project.check(linted).map((p) => [p.code, linted.parsed.source.slice(p.start, p.end)]);
        expect(problems).toContainEqual(["precondition", "SIZES"]);
        expect(problems.some(([c, text]) => c === "precondition" && text !== "SIZES")).toBe(false);
        expect(problems).toContainEqual(["boolean-comparison", "== true"]);
        const chained = linted.parsed.source.indexOf("definition.b ? 2 : 3;") + "definition.b ".length;
        expect(project.check(linted).filter((p) => p.code === "chained-ternary").map((p) => p.start)).toEqual([chained]);
    });

    it("length bounds have inch and millimeter defaults", () => {
        const path = write(
            "bounds.fs",
            "FeatureScript 2909;\n" +
                "export const BOTH = { (meter) : [0, 0.0127, 500], (inch) : 0.5, (millimeter) : 12 } as LengthBoundSpec;\n" +
                "export const INCH = { (inch) : [0, 1, 1e4] } as LengthBoundSpec;\n" +
                "export const METRIC = {\n    (meter) : [0, 0.001, 500],\n    (millimeter) : 1\n} as LengthBoundSpec;\n" +
                // Units inside the range don't count, and other bounds aren't lengths
                "export const NESTED = { (meter) : [(inch) / meter, 1, 2] } as LengthBoundSpec;\n" +
                "export const ANGLE = { (degree) : [0, 1, 2] } as AngleBoundSpec;\n"
        );
        const bounds = project.module(path)!;
        const problems = codes(project.check(bounds), "bound-defaults").map((p) => [
            bounds.parsed.source.slice(p.start, p.end).split(/\s+/)[0],
            p.message
        ]);
        expect(problems.map(([text]) => text)).toEqual(["{", "{", "{"]);
        const messages = problems.map(([, message]) => message!);
        expect(messages[0]).toContain("(millimeter)");
        expect(messages[0]).not.toContain("(inch)");
        expect(messages[1]).toContain("(inch)");
        expect(messages[1]).not.toContain("(millimeter)");
        expect(messages[2]).toContain("(inch) and (millimeter)");
    });

    it("small constants are flagged but in bounds and where ignored", () => {
        const path = write(
            "small.fs",
            "FeatureScript 2909;\n" +
                "export const NEAR = 1e-6 * meter;\n" +
                "export const ALSO = 0.001 * inch;\n" +
                // Not small: a real size, and 0
                "export const WALL = 0.002 * inch;\n" +
                "export const NONE = 0 * meter;\n" +
                // Bounds start at std's minimum
                "export const B = { (meter) : [1e-5, 0.0127, 500], (inch) : 0.5, (millimeter) : 12 } as LengthBoundSpec;\n" +
                "// fs check: ignore small-constant: a display precision\n" +
                "export const SHOWN = 0.001 * inch;\n"
        );
        const module = project.module(path)!;
        const flagged = codes(project.check(module), "small-constant").map((p) =>
            module.parsed.source.slice(p.start, p.end)
        );
        expect(flagged).toEqual(["1e-6", "0.001"]);
    });

    it("parameter enums must be exported", () => {
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\nexport enum Shape { CIRCLE }\n" +
                "export predicate shapePredicate(definition is map) { definition.other is Shape; }\n"
        );
        const feature = (imports: string): string =>
            `FeatureScript 2909;\n${imports}` +
            "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
            "    precondition\n    {\n        definition.shape is Shape;\n        shapePredicate(definition);\n    }\n" +
            "    {\n    });\n";
        const path = write("feature2.fs", feature(`import(path : "${SHAPES_ID}", version : "v");\n`));
        const problems = codes(project.check(project.module(path)!), "unexported-parameter-enum");
        const source = project.module(path)!.parsed.source;
        // Reported where it's used directly, and at the predicate call
        expect(problems.map((p) => source.slice(p.start, p.end)).sort()).toEqual(["Shape", "shapePredicate"]);

        write("feature2.fs", feature(`export import(path : "${SHAPES_ID}", version : "v");\n`));
        expect(codes(project.check(project.module(path)!), "unexported-parameter-enum")).toEqual([]);
    });

    it("duplicate parameters", () => {
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\n" +
                "export predicate offsetPredicate(definition is map) { definition.offset is boolean; }\n" +
                "export predicate stockPredicate(settings is map, name is string)\n" +
                '{\n    annotation { "Name" : name }\n    offsetPredicate(settings);\n}\n'
        );
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\nimport(path : "${SHAPES_ID}", version : "v");\n` +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                "        if (definition.edge)\n        {\n" +
                "            isLength(definition.offset, LENGTH_BOUNDS);\n" +
                "            definition.width is boolean;\n" +
                "        }\n        else\n        {\n" +
                '            stockPredicate(definition, "strip");\n' +
                "        }\n" +
                "        if (definition.offset is boolean) { }\n" +
                "    }\n    {\n    });\n"
        );
        const source = project.module(path)!.parsed.source;
        const problems = codes(project.check(project.module(path)!), "duplicate-parameter");
        // Reported at the predicate call which declares it again, even in the other branch of an if
        expect(problems.map((p) => source.slice(p.start, p.end))).toEqual(["stockPredicate"]);
        expect(problems[0]!.message).toContain("offset");
        expect(problems[0]!.message).toContain("line 8");
    });

    it("editing logic keys", () => {
        // A helper in another file which sets keys (one set to undefined before returning), keys built from strings,
        // and maps which don't go back into the result
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\n" +
                "export function withUnits(definition is map) returns map\n{\n" +
                "    definition.units = 1;\n    definition.scratch = 2;\n    return definition;\n}\n"
        );
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\nimport(path : "${SHAPES_ID}", version : "v");\n` +
                'annotation { "Feature Type Name" : "F", "Editing Logic Function" : "fEdit", ' +
                '"Manipulator Change Function" : "fManipulators" }\n' +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                "        definition.depth is boolean;\n" +
                "        definition.firstEndDiameter is boolean;\n" +
                "    }\n    {\n    });\n" +
                "function setWidth(settings is map) returns map\n{\n    settings.width = 1;\n    return settings;\n}\n" +
                "function oldWidth(definition is map) returns map\n{\n    definition.unused = 1;\n    return definition;\n}\n" +
                "export function fEdit(context is Context, id is Id, oldDefinition is map, definition is map) returns map\n{\n" +
                "    definition.depth = true;\n" +
                "    oldDefinition.ignored = 1;\n" +
                '    definition["end" ~ "Diameter"] = 1;\n' +
                '    definition["end" ~ "Radius"] = 1;\n' +
                "    definition = withUnits(definition);\n" +
                "    const other = oldWidth(definition);\n" +
                "    definition.scratch = undefined;\n" +
                "    return setWidth(definition);\n}\n" +
                "export function fManipulators(context is Context, definition is map, newManipulators is map) returns map\n{\n" +
                '    definition["length"] = 1;\n    return definition;\n}\n'
        );
        const logic = project.module(path)!;
        const problems = codes(project.check(logic), "unknown-parameter");
        const reported = sortTuples(
            problems.map((p) => [logic.parsed.source.slice(p.start, p.end), p.message.split(",")[0]!])
        );
        expect(reported).toEqual([
            ['"Radius"', 'fEdit sets a key ending "Radius"'],
            // Set in another file: reported at the annotation naming the function
            ['"fEdit"', "fEdit sets units (in withUnits)"],
            ['"length"', "fManipulators sets length"],
            ["width", "fEdit sets width (in setWidth)"]
        ]);
        expect(problems.every((p) => p.message.includes("Unknown parameter"))).toBe(true);
    });

    function setByFeature(
        logic: string,
        setBy = "isWide",
        hint = ', "UIHint" : ["ALWAYS_HIDDEN"]'
    ): [Module, Problem[]] {
        const path = write(
            "setBy.fs",
            "FeatureScript 2909;\n" +
                'annotation { "Feature Type Name" : "F", "Editing Logic Function" : "fEdit" }\n' +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n        definition.size is boolean;\n" +
                `        annotation { "Name" : "Wide"${hint}, "Set By" : "${setBy}" }\n` +
                "        definition.wide is boolean;\n    }\n    {\n    });\n" +
                "export function isWide(definition is map) returns boolean\n{\n    return definition.size;\n}\n" +
                "export function wideCount(definition is map) returns number\n{\n    return 1;\n}\n" +
                logic
        );
        const setByModule = project.module(path)!;
        return [setByModule, project.check(setByModule).filter((p) => p.code.startsWith("set-by"))];
    }

    it("set by", () => {
        // Editing logic setting the hidden parameter from its function, first thing: nothing to report
        const logic =
            "export function fEdit(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean) returns map\n" +
            "{\n    definition.wide = isWide(definition);\n    return definition;\n}\n";
        expect(setByFeature(logic)[1]).toEqual([]);
        // Unknown, or of the wrong type, and shown
        let [, problems] = setByFeature(logic, "isNarrow");
        expect(problems.map((p) => p.message)).toEqual(["wide is set by isNarrow, which isn't a function this file sees."]);
        [, problems] = setByFeature(logic.replace("isWide(", "wideCount("), "wideCount", "");
        expect(problems.map((p) => p.message.split(",")[0])).toEqual([
            "wideCount must return boolean",
            "wide is set by wideCount"
        ]);
        expect(problems[1]!.severity).toBe("warning");
        // Set too late (after a return), or in a branch, and without isCreating (so editing logic only runs on creation)
        const late =
            "export function fEdit(context is Context, id is Id, oldDefinition is map, definition is map) returns map\n" +
            "{\n    if (oldDefinition == {})\n    {\n        return definition;\n    }\n" +
            "    if (true)\n    {\n        definition.wide = isWide(definition);\n    }\n    return definition;\n}\n";
        const [lateModule, lateProblems] = setByFeature(late);
        const source = lateModule.parsed.source;
        expect(lateProblems.map((p) => [source.slice(p.start, p.end), p.code])).toEqual([
            ["fEdit", "set-by"],
            ["fEdit", "set-by-missing"]
        ]);
        expect(lateProblems[1]!.message).toBe(
            "fEdit must set wide first thing, before anything returns: definition.wide = isWide(definition);"
        );
    });

    it("set by fix", () => {
        const logic =
            "export function fEdit(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean) returns map\n" +
            "{\n    return definition;\n}\n";
        const [setByModule, problems] = setByFeature(logic);
        const [fixed, count] = applyFixes(setByModule.parsed.source, quickFixes(project, setByModule, problems));
        expect(count).toBe(1);
        expect(fixed.endsWith("{\n    definition.wide = isWide(definition);\n    return definition;\n}\n")).toBe(true);
    });

    it("buttons", () => {
        const path = write(
            "buttons.fs",
            "FeatureScript 2909;\n" +
                'annotation { "Feature Type Name" : "F", "Editing Logic Function" : "fEdit" }\n' +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                '        annotation { "Name" : "Reset" }\n        isButton(definition.reset);\n' +
                '        annotation { "Name" : "Recalculate" }\n        isButton(definition.recalculate);\n' +
                '        annotation { "Name" : "Unused" }\n        isButton(definition.unused);\n' +
                "    }\n    {\n        if (definition.reset == undefined) { }\n    });\n" +
                "export function fEdit(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean,\n" +
                "    specifiedParameters is map, hiddenBodies is Query, clickedButton is string) returns map\n{\n" +
                '    if (clickedButton == "reset")\n    {\n        definition.recalculate = true;\n    }\n' +
                "    return clicked(definition, clickedButton);\n}\n" +
                "function clicked(definition is map, button is string) returns map\n{\n" +
                '    if ("recalclate" == button)\n    {\n        return definition;\n    }\n    return definition;\n}\n'
        );
        const buttons = project.module(path)!;
        const problems = project.check(buttons).filter((p) => p.code.startsWith("button"));
        const source = buttons.parsed.source;
        const line = (p: Problem): number => buttons.position(p.start)[0];
        expect(sortTuples(problems.map((p) => [line(p), source.slice(p.start, p.end), p.code, p.severity]))).toEqual([
            // Misspelled where clickedButton's passed on, so Recalculate does nothing; Unused does nothing; and
            // buttons have no value, read in the body or set by editing logic
            [8, "recalculate", "button", "warning"],
            [10, "unused", "button", "warning"],
            [13, "reset", "button-value", "error"],
            [20, "recalculate", "button-value", "error"],
            [26, '"recalclate"', "button", "error"]
        ]);
        const misspelled = problems.find((p) => p.severity === "error" && p.code === "button")!;
        expect(misspelled.message).toBe(
            'recalclate isn\'t a button of f, so clickedButton is never "recalclate". Did you mean "recalculate"?'
        );
        const [fixed, count] = applyFixes(source, quickFixes(project, buttons, [misspelled]));
        expect(count).toBe(1);
        expect(fixed).toContain('"recalculate" == button');
    });

    it("unknown definition keys", () => {
        // Reads of keys a feature's definition can't have: not parameters, nor set anywhere it reaches. A helper two
        // features share may read a parameter only one has
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\n" +
                "export function shared(definition is map)\n{\n    return definition.depth;\n}\n" +
                "export function withUnits(definition is map) returns map\n{\n" +
                '    definition.units = 1;\n    return mergeMaps(definition, { "scale" : 2 });\n}\n'
        );
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\nimport(path : "${SHAPES_ID}", version : "v");\n` +
                'annotation { "Feature Type Name" : "F" }\n' +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n        definition.depth is boolean;\n        if (definition.dpeth) { }\n    }\n" +
                "    {\n        definition = withUnits(definition);\n        shared(definition);\n" +
                '        definition.offset = 1;\n        definition["angle"] = 2;\n' +
                "        const a = definition.units + definition.offset + definition.angle + definition?.optional;\n" +
                "        const b = other.missing + definition.missing;\n    });\n" +
                'annotation { "Feature Type Name" : "G" }\n' +
                "export const g = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n        definition.width is boolean;\n    }\n    {\n        shared(definition);\n    });\n"
        );
        const keys = project.module(path)!;
        const problems = codes(project.check(keys), "unknown-key");
        const source = keys.parsed.source;
        expect(problems.map((p) => source.slice(p.start, p.end))).toEqual(["dpeth", "missing"]);
        expect(problems[0]!.message).toBe(
            "dpeth isn't a parameter of f, or set on its definition anywhere it reaches: did you mean depth?"
        );
        expect(source.indexOf("definition.missing") + "definition.".length).toBe(problems[1]!.start);
        const shapes = project.module(code("core/shapes.fs"))!;
        expect(codes(project.check(shapes), "unknown-key")).toEqual([]);
    });

    it("tolerant parameters", () => {
        // A copy of std's source, where std's own predicates are read from
        const std = `${project.root}/std`;
        writeText(
            `${std}/extrudeCommon.fs`,
            "FeatureScript 2909;\n" +
                "export predicate extrudeBoundParametersPredicate(definition is map)\n{\n" +
                '    annotation { "Name" : "Depth", "UIHint" : UIHint.CAN_BE_TOLERANT }\n' +
                "    isLength(definition.depth, LENGTH_BOUNDS);\n}\n"
        );
        project.stdDir = std;
        const path = write(
            "feature2.fs",
            'FeatureScript 2909;\nimport(path : "onshape/std/extrudeCommon.fs", version : "1.0");\n' +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                '        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "CAN_BE_TOLERANT"] }\n' +
                "        isLength(definition.width, LENGTH_BOUNDS);\n" +
                "        extrudeBoundParametersPredicate(definition);\n" +
                "    }\n    {\n    });\n"
        );
        const source = project.module(path)!.parsed.source;
        const problems = codes(project.check(project.module(path)!), "tolerant-parameter");
        // The hint itself, and the call to a std predicate declaring a tolerant parameter
        expect(problems.map((p) => source.slice(p.start, p.end))).toEqual([
            '"CAN_BE_TOLERANT"',
            "extrudeBoundParametersPredicate"
        ]);
    });

    it("nested predicates in conditions", () => {
        const path = write(
            "feature2.fs",
            "FeatureScript 2909;\n" +
                "predicate isCustom(definition is map) { definition.source == 1; }\n" +
                "predicate isCustomTube(definition is map) { isCustom(definition); definition.profile == 2; }\n" +
                "predicate tubePredicate(definition is map) { if (isCustomTube(definition)) { definition.wall is boolean; } }\n" +
                "predicate isItem(value is map) { isCustom(value); }\n" +
                "predicate canBeItem(value) { if (isItem(value)) { value.size is number; } }\n" +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                "        if (isCustom(definition) || isCustomTube(definition)) { }\n" +
                "        tubePredicate(definition);\n" +
                "    }\n    {\n" +
                "        if (isCustomTube(definition)) { }\n" +
                "    });\n"
        );
        const source = project.module(path)!.parsed.source;
        const problems = codes(project.check(project.module(path)!), "nested-predicate");
        // In the precondition and the predicate it calls, but not in the feature's body or a type predicate
        expect(problems.map((p) => [source.slice(p.start, p.end), module("feature2.fs").position(p.start)[0]])).toEqual([
            ["isCustomTube", 3],
            ["isCustomTube", 9]
        ]);
        expect(problems[0]!.message).toContain("isCustom");
    });

    it("feature annotation must be right before defineFeature", () => {
        const path = write(
            "feature3.fs",
            "FeatureScript 2909;\n" +
                'annotation { "Feature Type Name" : "Good" }\n' +
                "export const good = defineFeature(function(context is Context, id is Id, definition is map) {});\n" +
                'annotation { "Feature Type Name" : "Bad" }\n' +
                "// A comment is fine, but a declaration takes the annotation\n" +
                "const BOUNDS = 1;\n" +
                "export const bad = defineFeature(function(context is Context, id is Id, definition is map) {});\n"
        );
        const problems = codes(project.check(project.module(path)!), "feature-annotation");
        expect(problems.map((p) => module("feature3.fs").position(p.start)[0])).toEqual([3]);
        expect(problems[0]!.message).toContain("BOUNDS");
    });

    it("parameter fields in preconditions", () => {
        const path = write(
            "feature4.fs",
            "FeatureScript 2909;\n" +
                'predicate hasGrooves(definition is map) { definition.shaft["type"] == "e-clip"; }\n' +
                "predicate isPreset(definition is map) { definition.preset; }\n" +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                "        if (definition.shaft.length != undefined || hasGrooves(definition) || isPreset(definition)) { }\n" +
                "    }\n    {\n" +
                "        if (definition.shaft.length != undefined) { }\n" +
                "    });\n"
        );
        const problems = codes(project.check(project.module(path)!), "parameter-field");
        // In the predicate and the precondition, but not the feature's body
        expect(problems.map((p) => module("feature4.fs").position(p.start)[0])).toEqual([1, 6]);
    });

    it("duplicate top-level symbols", () => {
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\nexport const SIZE = 1;\nexport function area(x is number) returns number { return x; }\n" +
                "export const libraryPart = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition {}\n    {});\n"
        );
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\n${STD}\nimport(path : "${SHAPES_ID}", version : "v");\n` +
                // Std constants visible through common.fs, and the project's constants, can't be redeclared
                "const LENGTH_BOUNDS = 1;\n" +
                "const SIZE = 2;\n" +
                "const WIDTH = 1;\n" +
                "const WIDTH = 2;\n" +
                // Overloads, std names common.fs doesn't export, and std enum members are fine
                "function area(x is string) returns string { return x; }\n" +
                "enum TransformType { ONE }\n" +
                "const BLACK = 3;\n" +
                // A feature is a constant, so a function can't share its name
                "function libraryPart(x is number) returns number { return x; }\n"
        );
        const source = project.module(path)!.parsed.source;
        const problems = codes(project.check(project.module(path)!), "duplicate-symbol");
        expect(
            problems.map((p) => [source.slice(p.start, p.end), p.message.split(": ")[1]!.split(" already")[0]])
        ).toEqual([
            ["LENGTH_BOUNDS", "the std library (valueBounds.fs)"],
            ["SIZE", "core/shapes.fs"],
            ["WIDTH", "this file (line 6)"],
            ["libraryPart", "core/shapes.fs"]
        ]);
    });

    it("groups in array items", () => {
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\n${STD}\n` +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                '        annotation { "Group Name" : "Outside" }\n        {\n            definition.a is boolean;\n        }\n' +
                "        definition.items is array;\n" +
                "        for (var item in definition.items)\n        {\n" +
                '            annotation { "Group Name" : "Inside" }\n            {\n                item.b is boolean;\n            }\n' +
                "        }\n" +
                "    }\n    {\n    });\n"
        );
        const source = project.module(path)!.parsed.source;
        const problems = codes(project.check(project.module(path)!), "array-group");
        expect(problems.map((p) => [source.slice(p.start, p.end), project.module(path)!.position(p.start)[0]])).toEqual([
            ['"Group Name"', 12]
        ]);
    });

    it("duplicate overloads", () => {
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\n" +
                "export function area(x is number) returns number { return x; }\n" +
                "export predicate sizePredicate(definition is map) { definition.size is boolean; }\n"
        );
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\n${STD}\nimport(path : "${SHAPES_ID}", version : "v");\n` +
                // Overloads with the same parameter types as the project's, or each other, can't be told apart
                "predicate sizePredicate(definition is map) { definition.size is boolean; }\n" +
                "function volume(x is number, y) returns number { return x; }\n" +
                "function volume(x is number, y) returns number { return x; }\n" +
                // Different parameter types are fine
                "function area(x is string) returns string { return x; }\n" +
                "function volume(x is number) returns number { return x; }\n"
        );
        const source = project.module(path)!.parsed.source;
        const problems = codes(project.check(project.module(path)!), "duplicate-overload");
        expect(
            problems.map((p) => [
                source.slice(p.start, p.end),
                p.message.split(": ")[0],
                p.message.split(": ")[1]!.split(" already")[0]
            ])
        ).toEqual([
            ["sizePredicate", "Duplicate predicate sizePredicate(map)", "core/shapes.fs"],
            ["volume", "Duplicate function volume(number, )", "this file (line 5)"]
        ]);
    });

    it("std parameter enums must be exported", () => {
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\n" +
                'export import(path : "onshape/std/mateconnectoraxistype.gen.fs", version : "2909.0");\n'
        );
        const feature = (imports: string): string =>
            "FeatureScript 2909;\n" +
            STD +
            "\n" +
            imports +
            "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
            "    precondition\n    {\n        definition.axis is MateConnectorAxisType;\n    }\n" +
            "    {\n    });\n";
        const problems = (imports: string): string[] => {
            const path = write("feature2.fs", feature(imports));
            return project
                .check(project.module(path)!)
                .filter((p) => p.code !== "unused-import")
                .map((p) => p.code)
                .sort();
        };
        expect(problems("")).toEqual(["unexported-parameter-enum"]);
        expect(problems('export import(path : "onshape/std/mateconnectoraxistype.gen.fs", version : "2909.0");\n')).toEqual([]);
        // Through a project file which re-exports the std module
        expect(problems(`export import(path : "${SHAPES_ID}", version : "v");\n`)).toEqual([]);
        // Exporting common.fs exports the enum, but everything else in std too
        expect(problems('export import(path : "onshape/std/common.fs", version : "2909.0");\n')).toEqual([
            "exported-common"
        ]);
    });

    it("manipulator change functions take three arguments", () => {
        write(
            "core/utils.fs",
            "FeatureScript 2909;\nexport function sharedChange(definition is map, newManipulators is map) returns map\n" +
                "{\n    return definition;\n}\n"
        );
        const reported = (change: string): string[] => {
            const path = write(
                "feature2.fs",
                `FeatureScript 2909;\n${STD}\nimport(path : "${UTILS_ID}", version : "v");\n` +
                    `annotation { "Feature Type Name" : "F", "Manipulator Change Function" : "${change}" }\n` +
                    "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                    "    precondition\n    {\n        definition.flag is boolean;\n    }\n    {\n    });\n" +
                    // A lambda's parameters aren't the function's
                    "export function localChange(context is Context, definition is map, newManipulators is map) returns map\n" +
                    "{\n    mapArray([], value => value);\n    return sharedChange(definition, newManipulators);\n}\n"
            );
            return codes(project.check(project.module(path)!), "manipulator-change-arguments").map((p) => p.message);
        };
        expect(reported("localChange")).toEqual([]);
        expect(reported("sharedChange")).toEqual([expect.stringContaining("sharedChange takes 2 arguments")]);
    });

    it("annotation strings resolve", () => {
        write(
            "core/utils.fs",
            "FeatureScript 2909;\nexport function sharedChange(context is Context, definition is map, newManipulators is map) returns map\n" +
                "{\n    return definition;\n}\n"
        );
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\n${STD}\nimport(path : "${UTILS_ID}", version : "v");\n` +
                'annotation { "Feature Type Name" : "F", "Manipulator Change Function" : "localChange",\n' +
                '        "Editing Logic Function" : "sharedChange" }\n' +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                '    precondition\n    {\n        annotation { "Name" : "Flag", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_LABEL"] }\n' +
                "        definition.flag is boolean;\n    }\n    {\n    });\n" +
                "export function localChange(context is Context, definition is map, newManipulators is map) returns map\n" +
                "{\n    return definition;\n}\n"
        );
        writeText(
            `${tmp}/std/uihint.gen.fs`,
            "FeatureScript 2909;\nexport enum UIHint\n{\n    REMEMBER_PREVIOUS_VALUE,\n    SHOW_LABEL\n}\n"
        );
        const annotated = project.module(path)!;
        const source = annotated.parsed.source;
        const definitions = (text: string): [string, string][] =>
            project
                .definitions(annotated, source.indexOf(text) + 2)
                .map(([owner, declaration]) => [owner.relative, declaration.name]);
        expect(definitions('"localChange"')).toEqual([["feature2.fs", "localChange"]]);
        expect(definitions('"sharedChange"')).toEqual([["core/utils.fs", "sharedChange"]]);
        // Other strings in annotations aren't names
        expect(definitions('"F"')).toEqual([]);

        const found = project.stdDefinitions(annotated, source.indexOf('"SHOW_LABEL"') + 2);
        expect(found).toHaveLength(1);
        const [owner, member] = found[0]!;
        expect(basename(owner.path)).toBe("uihint.gen.fs");
        expect(owner.position(member.token.offset)).toEqual([4, 4]);
        expect(project.stdDefinitions(annotated, source.indexOf('"Flag"') + 2)).toEqual([]);
    });

    it("functions used as values", () => {
        const path = write(
            "feature2.fs",
            "FeatureScript 2909;\n" +
                "function name(k is number) returns string { return '' ~ k; }\n" +
                "predicate canBeThing(value) { value is map; }\n" +
                "export type Thing typecheck canBeThing;\n" +
                "const named = function(k) { return name(k); };\n" +
                "export function run() returns array\n" +
                "{\n" +
                "    const a = mapArray([1, 2], name);\n" +
                "    const b = mapArray([1, 2], named);\n" +
                "    const c = mapArray([1, 2], function(k) { return name(k); });\n" +
                "    return concatenateArrays([a, b, c]);\n" +
                "}\n"
        );
        const values = project.module(path)!;
        const problems = codes(project.check(values), "function-value");
        // Only `name` passed as a value: not calls, function values, or the type's typecheck predicate
        expect(problems.map((p) => [values.parsed.source.slice(p.start, p.end), values.position(p.start)[0]])).toEqual([
            ["name", 7]
        ]);
    });

    it("std calls, values and redeclarations", () => {
        const path = write(
            "feature2.fs",
            "FeatureScript 2909;\n" +
                'import(path : "onshape/std/common.fs", version : "2909.0");\n' +
                "export function run(context is Context, points is array, ends is Query, plane is Plane) returns array\n" +
                "{\n" +
                "    const lengths = mapArray(points, norm);\n" +
                "    const kept = mapArray(points, point => norm(point));\n" +
                "    const world = planeToWorld3D(plane, vector(0, 0, 0) * meter);\n" +
                "    const piped = ends->qUnion(ends);\n" +
                "    var ends = [];\n" +
                "    return filter(kept, ends => ends > 0);\n" +
                "}\n" +
                'annotation { "Feature Type Name" : "F" }\n' +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n" +
                "    {\n" +
                '        annotation { "Name" : "Angle", "Description" : "In degrees: 20°." }\n' +
                "        definition.flag is boolean;\n" +
                "    }\n" +
                "    {\n" +
                "    });\n"
        );
        const calls = project.module(path)!;
        const problems = project.check(calls);
        const found = (c: string): [string, number][] =>
            problems.filter((p) => p.code === c).map((p) => [calls.parsed.source.slice(p.start, p.end), calls.position(p.start)[0]]);
        // A std function passed as a value; not one called in a lambda
        expect(found("function-value")).toEqual([["norm", 4]]);
        // planeToWorld3D takes just a plane; `a->f(b)` passes a too, so qUnion has two
        expect(found("std-arity")).toEqual([["planeToWorld3D", 6]]);
        // A variable named as a parameter; not a lambda's parameter
        expect(found("redeclared")).toEqual([["ends", 8]]);
        expect(found("annotation-ascii").map(([, line]) => line)).toEqual([15]);
    });

    it("write-only variables and unused std imports", () => {
        const path = write(
            "feature2.fs",
            "FeatureScript 2909;\n" +
                'import(path : "onshape/std/common.fs", version : "2909.0");\n' +
                'import(path : "onshape/std/modifyFillet.fs", version : "2909.0");\n' +
                'import(path : "onshape/std/chamfer.fs", version : "2909.0");\n' +
                "export function run(items is array) returns array\n" +
                "{\n" +
                "    var ids = [];\n" +
                "    var count = 0;\n" +
                "    var kept = [];\n" +
                "    for (var item in items)\n" +
                "    {\n" +
                "        ids = append(ids, item);\n" +
                "        count += 1;\n" +
                "        kept = append(kept, item);\n" +
                "    }\n" +
                "    const kind = ModifyFilletType.CHANGE_RADIUS;\n" +
                "    const type = ChamferType.EQUAL_OFFSETS;\n" +
                "    return [kept, kind, type];\n" +
                "}\n"
        );
        const written = project.module(path)!;
        const problems = project.check(written);
        const found = (c: string): [string, number][] =>
            problems
                .filter((p) => p.code === c)
                .map((p) => [written.parsed.source.slice(p.start, p.end).split("\n")[0]!, written.position(p.start)[0]]);
        // Only ever set from themselves; not one returned
        expect(found("unused-variable")).toEqual([
            ["ids", 6],
            ["count", 7]
        ]);
        // modifyFillet.fs gives ModifyFilletType, which common.fs doesn't; chamfer.fs gives ChamferType, which it does
        expect(found("unused-import").map(([, line]) => line)).toEqual([3]);
    });

    it("snapshots see files once", () => {
        const added = code("new.fs");
        project.snapshot(() => {
            const before = project.listFiles();
            expect(project.module(added)).toBeNull();
            writeText(added, "FeatureScript 2909;\nexport const n = 1;\n");
            // Inside a snapshot, what's been looked up stays as it was
            expect(project.listFiles()).toEqual(before);
            expect(project.module(added)).toBeNull();
        });
        // Afterwards, changes are seen again
        expect(project.listFiles()).toContain(nodeFiles.resolve(added));
        expect(project.module(added)).not.toBeNull();
    });

    it("keyword keys", () => {
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\n${STD}\n` +
                "export function f(bound is map) returns map\n" +
                "{\n" +
                '    const a = { "type" : 1, "kind" : 2 };\n' +
                "    // fs check: ignore keyword-key (std needs it)\n" +
                '    const b = { "type" : 1 };\n' +
                '    return { "c" : bound.type + bound["type"] + a.kind + b["type"] };\n' +
                "}\n"
        );
        const keywords = project.module(path)!;
        const problems = codes(project.check(keywords), "keyword-key");
        expect(
            problems.map((p) => [keywords.position(p.start)[0], p.severity, keywords.parsed.source.slice(p.start, p.end)])
        ).toEqual([
            // A keyword as a map key, unless ignored
            [4, "warning", '"type"'],
            // After a ".", which Onshape can't parse
            [7, "error", "type"]
        ]);

        // Generated files need keys like "default"
        const generated = write("tables.gen.fs", `FeatureScript 2909;\n${STD}\nexport const t = { "default" : "a" };\n`);
        expect(codes(project.check(project.module(generated)!), "keyword-key")).toEqual([]);
    });

    it.skipIf(!fs.existsSync(REPO_STD))("std navigation", () => {
        // Std's declarations are found in its source, parsed as they're needed, and std's files navigate like ours
        project.stdDir = REPO_STD;
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\n${STD}\n` +
                `import(path : "${UTILS_ID}", version : "v");\n` +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                '        annotation { "Name" : "Faces", "Filter" : EntityType.FACE, "UIHint" : ["ALWAYS_HIDDEN"] }\n' +
                "        definition.faces is Query;\n" +
                "    }\n    {\n" +
                '        opDeleteBodies(context, id + "delete", { "entities" : qCreatedBy(id, EntityType.BODY) });\n' +
                "        double(1);\n" +
                "    });\n"
        );
        const feature = project.module(path)!;
        const definitions = (text: string, skip = 0): [string, string, string][] => {
            const offset = offsetOf("feature2.fs", text, skip);
            let found = project.definitions(feature, offset);
            if (!found.length) found = project.stdDefinitions(feature, offset);
            return found.map(([owner, declaration]) => [owner.relative, declaration.name, declaration.kind]);
        };
        expect(definitions("Context")).toEqual([["onshape/std/context.fs", "Context", "type"]]);
        expect(definitions("opDeleteBodies")).toEqual([["onshape/std/geomOperations.fs", "opDeleteBodies", "variable"]]);
        expect(definitions("FACE")).toEqual([["onshape/std/query.fs", "FACE", "enumMember"]]);
        expect(definitions("BODY")).toEqual([["onshape/std/query.fs", "BODY", "enumMember"]]);
        expect(definitions("ALWAYS_HIDDEN")).toEqual([["onshape/std/uihint.gen.fs", "ALWAYS_HIDDEN", "enumMember"]]);
        // Ours come first
        expect(definitions("double")).toEqual([["core/utils.fs", "double", "function"]]);
        // Keys and the like aren't references
        expect(definitions('"entities"')).toEqual([]);

        // Every use in the project, and std's own
        const references = project.references(feature, offsetOf("feature2.fs", "opDeleteBodies"));
        expect(references.map(([owner, token]) => [owner.relative, token.value])).toContainEqual([
            "feature2.fs",
            "opDeleteBodies"
        ]);
        expect(references.map(([owner]) => owner.relative)).toContain("onshape/std/geomOperations.fs");

        // Std's files see each other, and aren't the project's
        const extrude = project.stdModule("onshape/std/extrude.fs");
        expect(extrude).not.toBeNull();
        expect(extrude!.relative).toBe("onshape/std/extrude.fs");
        const offset = extrude!.parsed.source.indexOf("opExtrude(");
        expect(project.stdDefinitions(extrude!, offset).map(([owner]) => owner.relative)).toEqual([
            "onshape/std/geomOperations.fs"
        ]);
        expect(project.modules()).not.toContain(extrude);
    });

    it("unused variables", () => {
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\n${STD}\n` +
                "export const TOP = 1;\n" +
                "export function f(rows is map, unusedParameter) returns number\n" +
                "{\n" +
                "    const unused = 1;\n" +
                "    var onlySet = 1;\n" +
                "    onlySet = 2;\n" +
                "    var total = 0;\n" +
                "    for (var key, row in rows)\n" +
                "    {\n" +
                "        total += row;\n" +
                "    }\n" +
                "    for (var _, row in rows)\n" +
                "    {\n" +
                "        total += row;\n" +
                "    }\n" +
                "    return total;\n" +
                "}\n"
        );
        const variables = project.module(path)!;
        const problems = codes(project.check(variables), "unused-variable");
        // Not top-level constants, parameters, or _
        expect(problems.map((p) => variables.parsed.source.slice(p.start, p.end))).toEqual(["unused", "onlySet", "key"]);
    });

    it("horizontal enums go at the top", () => {
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\n" +
                "export enum Mode { A, B }\n" +
                'export predicate modePredicate(definition is map)\n{\n    annotation { "Name" : "Mode", "UIHint" : ["HORIZONTAL_ENUM"] }\n' +
                "    definition.mode is Mode;\n}\n"
        );
        const feature = (body: string): string =>
            `FeatureScript 2909;\nexport import(path : "${SHAPES_ID}", version : "v");\n` +
            "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
            `    precondition\n    {\n${body}    }\n    {\n    });\n`;
        const hidden =
            '        annotation { "Name" : "Hidden", "UIHint" : "ALWAYS_HIDDEN" }\n        definition.hidden is boolean;\n';
        const shown = '        annotation { "Name" : "Shown" }\n        definition.shown is boolean;\n';
        const horizontal =
            '        annotation { "Name" : "Other", "UIHint" : ["HORIZONTAL_ENUM"] }\n        definition.other is Mode;\n';
        const problems = (body: string): string[] => {
            const path = write("feature2.fs", feature(body));
            const source = project.module(path)!.parsed.source;
            return codes(project.check(project.module(path)!), "horizontal-enum-order").map((p) => source.slice(p.start, p.end));
        };
        // At the top (after hidden parameters, and through predicates), they're fine
        expect(problems(hidden + "        modePredicate(definition);\n" + horizontal + shown)).toEqual([]);
        // After anything shown, they're reported, at the predicate call for one a predicate declares
        expect(problems(shown + horizontal + "        modePredicate(definition);\n")).toEqual(["other", "modePredicate"]);
    });

    it("conditions read only parameters declared before them", () => {
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\n" +
                "export predicate sizePredicate(definition is map)\n{\n" +
                "    definition.size is boolean;\n}\n" +
                "export predicate widthPredicate(definition is map)\n{\n" +
                "    if (definition.wide)\n    {\n        definition.width is boolean;\n    }\n}\n"
        );
        const feature = (body: string): string =>
            `FeatureScript 2909;\nexport import(path : "${SHAPES_ID}", version : "v");\n` +
            "predicate isBig(definition is map)\n{\n    definition.big;\n}\n" +
            "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
            `    precondition\n    {\n${body}    }\n    {\n    });\n`;
        const problems = (body: string): string[] => {
            const path = write("feature2.fs", feature(body));
            const source = project.module(path)!.parsed.source;
            return codes(project.check(project.module(path)!), "parameter-order").map((p) => source.slice(p.start, p.end));
        };
        const big = "        definition.big is boolean;\n";
        const wide = "        definition.wide is boolean;\n";
        const shownIf = (condition: string): string =>
            `        if (${condition})\n        {\n            definition.shown is boolean;\n        }\n`;
        // Declared before (directly, or by a predicate called before), they're fine
        expect(problems(big + shownIf("definition.big"))).toEqual([]);
        expect(problems("        sizePredicate(definition);\n" + shownIf("definition.size"))).toEqual([]);
        expect(problems(wide + "        widthPredicate(definition);\n")).toEqual([]);
        // Declared after, they're reported: at the read, at a predicate in the condition, or at the call reaching
        // another file's predicate whose condition reads it
        expect(problems(shownIf("definition.big") + big)).toEqual(["big"]);
        expect(problems(shownIf("isBig(definition)") + big)).toEqual(["isBig"]);
        expect(problems("        widthPredicate(definition);\n" + wide)).toEqual(["widthPredicate"]);
    });

    it("horizontal enums go in no groups or arrays", () => {
        const path = write(
            "feature2.fs",
            "FeatureScript 2909;\nexport enum Mode { A, B }\n" +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                '        annotation { "Group Name" : "Options" }\n        {\n' +
                '            annotation { "Name" : "In a group", "UIHint" : ["HORIZONTAL_ENUM"] }\n' +
                "            definition.grouped is Mode;\n        }\n" +
                '        annotation { "Name" : "Items", "Item name" : "item" }\n        definition.items is array;\n' +
                "        for (var item in definition.items)\n        {\n" +
                '            annotation { "Name" : "In an item", "UIHint" : ["HORIZONTAL_ENUM"] }\n' +
                "            item.mode is Mode;\n        }\n" +
                "    }\n    {\n    });\n"
        );
        const messages = codes(project.check(project.module(path)!), "horizontal-enum-order").map((p) => p.message);
        expect(messages.sort()).toEqual([
            "Horizontal enums go at the top of the dialog, not in array parameters' items.",
            "Horizontal enums go at the top of the dialog, not in groups."
        ]);
    });

    it("array items' parameters are feature parameters", () => {
        const path = write(
            "feature2.fs",
            "FeatureScript 2909;\n" +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                '        annotation { "Name" : "Edges" }\n        definition.edges is Query;\n' +
                '        annotation { "Name" : "Items", "Item name" : "item" }\n        definition.items is array;\n' +
                "        for (var item in definition.items)\n        {\n" +
                '            annotation { "Name" : "Edges" }\n            item.edges is Query;\n' +
                '            annotation { "Name" : "Width" }\n            isLength(item.width, LENGTH_BOUNDS);\n' +
                "        }\n" +
                "    }\n    {\n    });\n"
        );
        const source = project.module(path)!.parsed.source;
        const problems = codes(project.check(project.module(path)!), "duplicate-parameter");
        // An item's parameter can't share a name with any other parameter
        expect(problems.map((p) => source.slice(p.start, p.end))).toEqual(["edges"]);
        expect(problems[0]!.message).toContain("line 6");
    });

    it("unknown annotation keys", () => {
        const path = write(
            "feature2.fs",
            "FeatureScript 2909;\n" +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                '        annotation { "Name" : "Items", "Item name" : "item", "Driving query" : "edges" }\n' +
                "        definition.items is array;\n" +
                "        for (var item in definition.items)\n        {\n" +
                '            annotation { "Name" : "Edges", "UIHInt" : ["ALWAYS_HIDDEN"], "Filter" : { "x" : 1 } }\n' +
                "            item.edges is Query;\n        }\n" +
                "    }\n    {\n    });\n"
        );
        const problems = codes(project.check(project.module(path)!), "annotation-key");
        // Keys of maps inside an annotation (like "x") aren't its keys
        expect(problems.map((p) => p.message)).toEqual([
            'Onshape doesn\'t know the annotation key "Driving query", so it does nothing. Did you mean "Driven query"?',
            'Onshape doesn\'t know the annotation key "UIHInt", so it does nothing. Did you mean "UIHint"?'
        ]);
    });

    it("support annotations say what the feature does", () => {
        write(
            "core/declare.fs",
            `FeatureScript 2909;\n${STD}\nexport function declarePart(context is Context) {}\n` +
                "export predicate simplificationPredicate(definition is map)\n{\n" +
                '    annotation { "Name" : "Allow simplification", "Default" : true }\n' +
                "    definition.allowSimplification is boolean;\n}\n" +
                "export predicate showPreviewPredicate(definition is map)\n{\n" +
                '    annotation { "Name" : "Show preview" }\n' +
                "    definition.showPreview is boolean;\n}\n"
        );
        write(
            "core/helper.fs",
            `FeatureScript 2909;\n${STD}\nexport import(path : "core/declare.fs", version : "");\n` +
                "export function place(context is Context) { declarePart(context); }\n"
        );
        const feature = (annotation: string, precondition = "", body = "", imported = "core/helper.fs"): string[] => {
            const path = write(
                "feature2.fs",
                `FeatureScript 2909;\n${STD}\nimport(path : "${imported}", version : "");\n` +
                    `annotation { "Feature Type Name" : "Thing"${annotation} }\n` +
                    "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                    `    precondition\n    {\n${precondition}    }\n    {\n${body}    });\n`
            );
            return codes(project.check(project.module(path)!), "support-annotation").map((p) => p.message);
        };
        // Declaring parts through a project module it imports counts, and so does the predicate's parameter
        expect(
            feature(
                ', "Auto Assembly" : true, "Simplification" : true',
                "        simplificationPredicate(definition);\n        showPreviewPredicate(definition);\n",
                "        place(context);\n"
            )
        ).toEqual([]);
        // Every feature which declares parts previews them
        expect(feature(', "Auto Assembly" : true', "", "        place(context);\n")).toEqual([
            "The feature declares parts, so its precondition needs Show preview (showPreviewPredicate, from " +
                "core/autoAssembly.fs)."
        ]);
        const both = "        simplificationPredicate(definition);\n        showPreviewPredicate(definition);\n";
        expect(feature("", both, "        place(context);\n")).toEqual([
            'The feature declares parts, so its annotation needs "Auto Assembly" : true, for FRCDesignApp to show it.',
            'The feature allows simplification, so its annotation needs "Simplification" : true, for FRCDesignApp to ' +
                "show it."
        ]);
        // A file importing a module that declares parts is taken to declare them
        expect(feature(', "Simplification" : true, "Auto Assembly" : 1', "", "", "core/utils.fs")).toEqual([
            'The feature says "Simplification" : true, but it doesn\'t allow simplification (its precondition never calls ' +
                "simplificationPredicate, from core/simplify.fs).",
            '"Auto Assembly" must be true or false.'
        ]);
    });

    it("vendor is asked first", () => {
        const problems = (precondition: string): string[] => {
            const path = write(
                "feature2.fs",
                `FeatureScript 2909;\n${STD}\n` +
                    "export enum ScrewVendor\n{\n    WCP\n}\n" +
                    "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                    `    precondition\n    {\n${precondition}    }\n    {\n    });\n`
            );
            return codes(project.check(project.module(path)!), "vendor-order").map((p) => p.message);
        };
        const width = '        annotation { "Name" : "Width" }\n        isLength(definition.width, LENGTH_BOUNDS);\n';
        const vendor = '        annotation { "Name" : "Vendor" }\n        definition.vendor is ScrewVendor;\n';
        expect(problems(vendor + width)).toEqual([]);
        expect(problems(width + vendor)).toEqual(["Vendor goes first, before Width."]);
        // A part's vendor is first among its part's parameters alone
        const screw = '        annotation { "Name" : "Screw vendor" }\n        definition.screwVendor is ScrewVendor;\n';
        const head = '        annotation { "Name" : "Screw head" }\n        isLength(definition.screwHead, LENGTH_BOUNDS);\n';
        expect(problems(width + screw + head)).toEqual([]);
        expect(problems(width + head + screw)).toEqual(["Vendor goes first, before Screw head."]);
    });

    it("quick fixes", () => {
        write("core/unused.fs", `FeatureScript 2909;\n${STD}\nexport function nothing() {}\n`);
        const path = write(
            "feature2.fs",
            `FeatureScript 2909;\n${STD}\n` +
                'import(path : "core/unused.fs", version : "");\n' +
                "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
                "    precondition\n    {\n" +
                '        annotation { "Name" : "Width", "UIHInt" : ["REMEMBER_PREVIOUS_VALUE"] }\n' +
                "        definition.width is boolean;\n" +
                "    }\n    {\n        println(double(1) ~ double(2));\n    });\n"
        );
        let fixable = project.module(path)!;
        const fixes = quickFixes(project, fixable, project.check(fixable));
        expect(fixes.map((fix) => fix.title).sort()).toEqual([
            'Change to "UIHint"',
            "Import core/utils.fs",
            "Import core/utils.fs",
            "Remove the unused import"
        ]);
        const [fixed, count] = applyFixes(fixable.parsed.source, fixes);
        // The second use's import is the same fix, so it's applied once
        expect(count).toBe(3);
        expect(fixed).toContain('"UIHint" : ["REMEMBER_PREVIOUS_VALUE"]');
        expect(fixed).not.toContain("core/unused.fs");
        expect(fixed.split('import(path : "core/utils.fs", version : "");').length - 1).toBe(1);
        write("feature2.fs", fixed);
        fixable = project.module(path)!;
        expect(project.check(fixable).map((p) => p.code)).toEqual([]);
    });

    it("project completions", () => {
        const source =
            `FeatureScript 2909;\n${STD}\n` +
            `import(path : "${SHAPES_ID}", version : "v");\n` +
            `import(path : "${UTILS_ID}", version : "v");\n` +
            "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
            "    precondition\n    {\n" +
            '        annotation { "Name" : "Width" }\n' +
            "        definition.width is boolean;\n" +
            "    }\n    {\n        const shape = Shape.SQUARE;\n        const w = definition.width;\n        dou(1);\n    });\n";
        const path = write("feature2.fs", source);
        const completed = project.module(path)!;
        const labels = (marker: string, after: number): string[] =>
            (projectCompletions(project, completed, source, source.indexOf(marker) + after) ?? []).map((item) => item.label);

        // An imported enum's members, a feature's parameters, and names (from imports and std)
        expect(labels("Shape.SQUARE", "Shape.".length)).toEqual(["CIRCLE", "SQUARE"]);
        expect(labels("definition.width;", "definition.".length)).toEqual(["width"]);
        const names = labels("dou(1)", 3);
        expect(names).toContain("double");
        expect(names).toContain("opExtrude");
        expect(names).toContain("shape");
        expect(names).not.toContain("hidden");
        // Std's internal names too, marked as such
        const internal = projectCompletions(project, completed, source, source.indexOf("dou(1)") + 3)!.find(
            (item) => item.label === "opExtractSurface"
        )!;
        expect(internal.detail!.endsWith(", internal)")).toBe(true);
        const text = 'annotation { "Name" : "x", "Dri';
        const keys = annotationCompletions(text, text.length)!;
        expect(keys.map((item) => item.label)).toContain("Driven query");
    });

    it("definition completions and hover", () => {
        // Each feature's own parameters where its definition reaches: its body, its editing logic, a helper it passes
        // the definition to (in another file), and a predicate its precondition calls; with their types and names
        write(
            "core/shapes.fs",
            "FeatureScript 2909;\n" +
                "export function helper(definition is map) returns map\n{\n    return definition.depth;\n}\n" +
                "export function unused(definition is map) returns map\n{\n    return definition.depth;\n}\n"
        );
        const source =
            `FeatureScript 2909;\nimport(path : "${SHAPES_ID}", version : "v");\n` +
            "predicate depthPredicate(definition is map)\n{\n" +
            '    if (definition.width)\n    {\n        annotation { "Name" : "Hidden", "UIHint" : ["ALWAYS_HIDDEN"] }\n' +
            "        definition.hidden is boolean;\n    }\n" +
            '    annotation { "Name" : "Depth" }\n    isLength(definition.depth, LENGTH_BOUNDS);\n}\n' +
            'annotation { "Feature Type Name" : "F", "Editing Logic Function" : "fEdit" }\n' +
            "export const f = defineFeature(function(context is Context, id is Id, definition is map)\n" +
            "    precondition\n    {\n" +
            '        annotation { "Name" : "Width" }\n        definition.width is boolean;\n' +
            "        depthPredicate(definition);\n" +
            "    }\n    {\n        helper(definition);\n    });\n" +
            'annotation { "Feature Type Name" : "G" }\n' +
            "export const g = defineFeature(function(context is Context, id is Id, definition is map)\n" +
            "    precondition\n    {\n        definition.count is boolean;\n    }\n    {\n        definition.count;\n    });\n" +
            "export function fEdit(context is Context, id is Id, oldDefinition is map, definition is map) returns map\n{\n" +
            "    definition.width = true;\n    return definition;\n}\n";
        const path = write("feature2.fs", source);
        const completed = project.module(path)!;
        const details = (marker: string): [string, string | undefined][] =>
            (projectCompletions(project, completed, source, source.indexOf(marker) + "definition.".length) ?? []).map(
                (item) => [item.label, item.detail]
            );

        const f: [string, string][] = [
            ["width", "boolean - Width"],
            ["hidden", "boolean - Hidden"],
            ["depth", "length - Depth"]
        ];
        expect(details("definition.width = true")).toEqual(f);
        expect(details("definition.width)")).toEqual(f);
        expect(details("definition.count;\n    });")).toEqual([["count", "boolean"]]);
        const shapes = project.module(code("core/shapes.fs"))!;
        const helper = shapes.parsed.source;
        expect(
            projectCompletions(project, shapes, helper, helper.indexOf("definition.depth") + 11)!.map((item) => item.label)
        ).toEqual(["width", "hidden", "depth"]);
        // Nothing passes unused a feature's definition
        expect(projectCompletions(project, shapes, helper, helper.lastIndexOf("definition.depth") + 11)).toBeNull();

        const hover = definitionHover(project, completed, source.indexOf("definition.depth, LENGTH") + "definition.d".length);
        expect(hover).not.toBeNull();
        expect(hover).toContain("isLength(definition.depth, ...)");
        expect(hover).toContain("**Depth**");
        expect(hover).toContain("Parameter of `f`");
        const hidden = definitionHover(project, completed, source.indexOf("definition.hidden") + "definition.h".length);
        expect(hidden).not.toBeNull();
        expect(hidden).toContain("ALWAYS_HIDDEN");
        expect(definitionHover(project, completed, source.indexOf("helper(definition)") + 2)).toBeNull();
    });

    it("rename edits", () => {
        const feature = project.module(code("feature.fs"))!;
        const source = feature.parsed.source;
        const edits = project.renameEdits(feature, source.indexOf("double(1)"), "twice");
        // Its declaration, and its use through the re-exporting file
        expect([...edits.keys()].map((path) => basename(path)).sort()).toEqual(["feature.fs", "utils.fs"]);
        for (const [bad, message] of [
            ["1x", "isn't a valid name"],
            ["hidden", "already declares"]
        ] as const) {
            expect(() => project.renameEdits(feature, source.indexOf("double(1)"), bad)).toThrow(RenameError);
            expect(() => project.renameEdits(feature, source.indexOf("double(1)"), bad)).toThrow(message);
        }
        expect(() => project.renameEdits(feature, source.indexOf("println"), "say")).toThrow("std's");
    });

    it("operations under an id must be contiguous", () => {
        const path = write(
            "feature2.fs",
            "FeatureScript 2909;\n" +
                'import(path : "onshape/std/common.fs", version : "2909.0");\n' +
                "function piece(context is Context, id is Id)\n" +
                "{\n" +
                '    opExtrude(context, id + "extrude", {});\n' +
                "}\n" +
                "function tag(context is Context, id is Id)\n" +
                "{\n" +
                "}\n" +
                "export function run(context is Context, id is Id, count is number)\n" +
                "{\n" +
                '    const cellId = id + "cell";\n' +
                "    piece(context, cellId);\n" +
                '    piece(context, id + "start");\n' +
                '    opBoolean(context, cellId + "join", {});\n' +
                "    for (var i = 0; i < count; i += 1)\n" +
                "    {\n" +
                '        opPattern(context, id + "copies" + ("c" ~ i), {});\n' +
                '        opBoolean(context, id + "joins" + ("j" ~ i), {});\n' +
                "    }\n" +
                '    tag(context, id + "start");\n' +
                '    reportFeatureInfo(context, id, "");\n' +
                "    if (count == 0)\n" +
                "    {\n" +
                '        opBoolean(context, id + "end", {});\n' +
                '        throw regenError("");\n' +
                "    }\n" +
                '    opBoolean(context, id + "other", {});\n' +
                '    opBoolean(context, id + "end", {});\n' +
                "}\n"
        );
        const ids = project.module(path)!;
        const found = codes(project.check(ids), "id-order").map((p) => [
            ids.parsed.source.slice(p.start, p.end),
            ids.position(p.start)[0]
        ]);
        // "cell" resumes after "start", through its alias; a loop's body repeats, so "copies" and "joins" each resume
        // after the other. Not `tag` (it makes no operations), the id alone, or "end" after a branch which throws
        expect(found).toEqual([
            ["cellId", 14],
            ["id", 17],
            ["id", 18]
        ]);
    });
});
