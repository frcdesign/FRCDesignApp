// Tests for `fs table`: lookup tables as flat rows
import { expect, it } from "vitest";
import {
    findTables,
    findUses,
    flatten,
    lookupParameters,
    options,
    sourceEvaluator,
    toHtml,
    toMarkdown,
    toText,
    withValues
} from "../src/cli/lookup-tables.ts";
import { sharedEvaluator } from "../src/eval/testing.ts";
import { join } from "../src/util/path.ts";

const SOURCE = `FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

export const sizeTable = {
        "name" : "size",
        "displayName" : "Size",
        "default" : "#10",
        "entries" : {
            "#10" : {
                "name" : "pitch",
                "displayName" : "Threads/inch",
                "default" : "32",
                "entries" : {
                    "24" : { "diameter" : 0.19 * inch, "angle" : 30 * degree },
                    "32" : { "diameter" : 0.19 * inch, "color" : color(1, 0, 0.5) },
                },
            },
            "M5" : { "diameter" : 5 * millimeter },
            "none" : {},
        },
    };

export const notATable = { "name" : "size" };
`;

function table() {
    const evaluator = sharedEvaluator();
    const module = evaluator.source(SOURCE, "tableTest.fs");
    return flatten("sizeTable", "tableTest.fs", evaluator.eval("sizeTable", module));
}

const entries = (values: Map<string, string>) => Object.fromEntries(values);

it("flatten", () => {
    const flat = table();
    expect(flat.levels).toEqual(["Size", "Threads/inch"]);
    expect(flat.fields).toEqual(["angle", "diameter", "color"]);
    expect(flat.rows.map((row) => row.path)).toEqual([["#10", "24"], ["#10", "32"], ["M5"], ["none"]]);
    expect(flat.rows.map((row) => row.defaults)).toEqual([[true, false], [true, true], [false], [false]]);
    // Lengths in inches when they're round in them, else millimeters; angles in degrees; colors in hex
    expect(entries(flat.rows[0]!.values)).toEqual({ angle: "30 deg", diameter: "0.19 in" });
    expect(entries(flat.rows[1]!.values)).toEqual({ diameter: "0.19 in", color: "#ff0080" });
    expect(entries(flat.rows[2]!.values)).toEqual({ diameter: "5 mm" });
    expect(entries(flat.rows[3]!.values)).toEqual({});
});

it("outputs", () => {
    const flat = table();
    const text = toText([flat]);
    expect(text).toContain("Size   Threads/inch  angle   diameter  color");
    expect(text).toContain("#10 *  32 *          ");
    expect(toMarkdown([flat])).toContain("| M5 |  |  | 5 mm |  |");
    const page = toHtml([flat]);
    expect(page).toContain('class="level default"');
    expect(page).toContain("no values");
    expect(page).toContain('style="background:#ff0080"');
});

// The UI test bench (a feature with every kind of parameter) has a lookup table among its bounds and enums
const BENCH = "uiTestBench/uiTestBench.local.fs";

it("find tables skips other constants", () => {
    const evaluator = sharedEvaluator();
    const codeDir = evaluator.config.codeDir;
    expect(findTables(evaluator, join(codeDir, BENCH), codeDir).map((found) => found.name)).toEqual(["TEST_TABLE"]);
});

it("command", () => {
    // What `fs table featurescripts/uiTestBench/uiTestBench.local.fs --name TEST` prints (as cli.py's `table` runs it)
    const evaluator = sharedEvaluator();
    const config = evaluator.config;
    const path = join(config.root, "featurescripts/uiTestBench/uiTestBench.local.fs");
    const source = sourceEvaluator(config.project(evaluator.files), config.stdDir, path);
    const tables = findTables(evaluator, path, config.codeDir, source).filter((found) =>
        found.name.toLowerCase().includes("test")
    );
    findUses(evaluator.files, tables, config.codeDir);
    const out = toText(tables) + "\n";
    expect(out.startsWith(`TEST_TABLE  (${BENCH}, 4 rows)\nUsed by: ${BENCH}: Lookup table\n`)).toBe(true);
    // REV: without a default, the first vendor in key order, as Onshape picks
    expect(out).toContain("REV *   1/2 in. *             4");
});

it("lookup parameters", () => {
    const source = `annotation { "Name" : "Hole table", "Lookup Table" : holeTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.hole is LookupTablePath;
    annotation { "Name" : "Size" }
    isLength(definition.size, LENGTH_BOUNDS);`;
    expect(lookupParameters(source)).toEqual([["holeTable", "Hole table"]]);
});

it("options are shown as the dialog shows them", () => {
    // In the order they're written, with a level's first option in key order its default when it names none, as
    // Onshape picks (FeatureScript maps are sorted): "#10" before "#8"
    const written = {
        name: "size",
        displayName: "Size",
        entries: {
            "#8": { name: "pitch", displayName: "Threads/inch", entries: { "32": {}, "36": {} } },
            "#10": { name: "pitch", displayName: "Threads/inch", default: "32", entries: { "24": {}, "32": {} } }
        }
    };
    const shown = options("sizes", "sizes.fs", written);
    expect(shown.rows.map((row) => row.path)).toEqual([["#8", "32"], ["#8", "36"], ["#10", "24"], ["#10", "32"]]);
    expect(shown.rows.map((row) => row.defaults)).toEqual([[false, true], [false, false], [true, false], [true, true]]);
    expect(shown.rows.map((row) => row.isDefault)).toEqual([false, false, false, true]);
    // Values are matched to them by path
    const merged = withValues(shown, table());
    expect(entries(merged.rows[3]!.values)).toEqual({ diameter: "0.19 in", color: "#ff0080" });
    expect(entries(merged.rows[0]!.values)).toEqual({});
    expect(merged.fields).toEqual(["angle", "diameter", "color"]);
});
