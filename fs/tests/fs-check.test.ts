/** Tests for the offline analysis commands: fs check, fs format, fs deps, and fs refs. */

import * as fs from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { main } from "../src/cli/main.ts";
import { Captured, readFile, tempRepo, writeFile } from "./cli-helpers.ts";

const UTILS_ID = "a".repeat(24);
const start = process.cwd();
let repo: string;
let capsys: Captured;

beforeEach(() => {
    repo = tempRepo();
    writeFile(
        `${repo}/fs.toml`,
        'documents.backend = { role = "backend", url = "https://cad.onshape.com/documents/d/w/w" }\n'
    );
    writeFile(`${repo}/featurescripts/core/utils.fs`, "FeatureScript 1;\nexport function double(x is number) { return x * 2; }\n");
    writeFile(
        `${repo}/featurescripts/feature.fs`,
        `FeatureScript 1;\nimport(path : "${UTILS_ID}", version : "v");\nexport const a = double(1);\n`
    );
    writeFile(`${repo}/fs-studios.json`, JSON.stringify({ version: 1, studios: { [UTILS_ID]: "core/utils.fs" } }));
    vi.stubEnv("API_ACCESS_KEY", "");
    capsys = new Captured();
});

afterEach(() => {
    process.chdir(start);
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

it("check", async () => {
    expect(await main(["check"])).toBe(0);
    expect(capsys.readouterr().out).toContain("No problems found.");

    writeFile(
        `${repo}/featurescripts/feature.fs`,
        `FeatureScript 1;\nimport(path : "${UTILS_ID}", version : "v");\nexport const a = triple(1);\n`
    );
    expect(await main(["check", "feature"])).toBe(1);
    const out = capsys.readouterr().out;
    expect(out).toContain("featurescripts/feature.fs:3:18: error: triple isn't defined");
    expect(out).toContain("featurescripts/feature.fs:2:1: warning: Nothing from core/utils.fs is used.");
    expect(out).toContain("1 error and 1 warning in 1 file.");

    // Targets can be folders
    expect(await main(["check", "featurescripts/core"])).toBe(0);
    expect(await main(["check", "nothing"])).toBe(2);
});

it("local files are only checked when named", async () => {
    writeFile(`${repo}/featurescripts/core/example.local.fs`, "FeatureScript 1;\nexport const b = triple(1);\n");
    expect(await main(["check"])).toBe(0);
    expect(await main(["check", "featurescripts/core"])).toBe(0);
    expect(await main(["format", "--check"])).toBe(0);
    capsys.readouterr();
    expect(await main(["check", "featurescripts/core/example.local.fs"])).toBe(1);
    expect(capsys.readouterr().out).toContain("triple isn't defined");
});

it("check notes wording, and fails on a strings file which is out of date", async () => {
    const feature = (message: string): string =>
        `FeatureScript 1;\nimport(path : "onshape/std/common.fs", version : "1.0");\n` +
        `annotation { "Feature Type Name" : "Widget" }\n` +
        `export const widget = defineFeature(function(context is Context, id is Id, definition is map)\n` +
        `    precondition {}\n    { throw regenError("${message}"); });\n`;
    const strings = `${repo}/featurescripts/feature.strings.txt`;
    writeFile(`${repo}/featurescripts/feature.fs`, feature("Select an edge"));
    expect(await main(["check"])).toBe(1);
    let out = capsys.readouterr().out;
    expect(out).toContain("feature.strings.txt: error: isn't the strings feature.fs shows");
    expect(out).toContain("1 error in 1 file");
    expect(out).toContain("1 note on wording to review; `fs check --wording` lists them");

    expect(await main(["gen"])).toBe(0);
    expect(readFile(strings)).toContain("    error:   Select an edge\n");
    capsys.readouterr();
    expect(await main(["check"])).toBe(0);
    expect(capsys.readouterr().out).not.toContain("[wording-period]");
    expect(await main(["check", "--wording"])).toBe(0);
    expect(capsys.readouterr().out).toContain('info: error message "Select an edge" doesn\'t end with a period. [wording-period]');

    writeFile(`${repo}/featurescripts/feature.fs`, feature("Select an edge, face, or point. Then, a plane."));
    expect(await main(["check", "--wording", "--fix"])).toBe(0);
    expect(capsys.readouterr().out).toContain("has a sentence with 2 commas: shorten it, or split it. [wording-commas]");
    writeFile(`${repo}/featurescripts/feature.fs`, feature("Select an edge, or a face. Then, a plane."));
    expect(await main(["check", "--wording", "--fix"])).toBe(0);
    expect(capsys.readouterr().out).not.toContain("wording-commas");

    writeFile(`${repo}/featurescripts/feature.fs`, feature("Select an edge"));
    expect(await main(["gen"])).toBe(0);
    capsys.readouterr();
    const ignored = feature("Select an edge").replace("{ throw", "// fs check: ignore wording (why)\n    { throw");
    writeFile(`${repo}/featurescripts/feature.fs`, ignored);
    expect(await main(["check"])).toBe(0);
    expect(capsys.readouterr().out).not.toContain("to review");

    writeFile(`${repo}/featurescripts/feature.fs`, feature("Select an an edge."));
    expect(await main(["check", "--fix"])).toBe(1);
    expect(capsys.readouterr().out).toContain("[repeated-word]");

    fs.renameSync(strings, `${repo}/featurescripts/old.strings.txt`);
    expect(await main(["gen"])).toBe(0);
    capsys.readouterr();
    expect(await main(["check"])).toBe(1);
    expect(capsys.readouterr().out).toContain("old.strings.txt: error: has no feature beside it");
});

it("check refuses two featurescripts with the same file name", async () => {
    writeFile(`${repo}/featurescripts/other/utils.fs`, "FeatureScript 1;\n");
    expect(await main(["check"])).toBe(1);
    expect(capsys.readouterr().out).toContain("core/utils.fs, other/utils.fs share a file name");
});

it("paths rewrites imports by element id as imports by path", async () => {
    const icon = "b".repeat(24);
    const other = "c".repeat(24);
    writeFile(
        `${repo}/fs-studios.json`,
        JSON.stringify({ version: 1, studios: { [UTILS_ID]: "core/utils.fs" }, images: { [icon]: "core/icon.svg" } })
    );
    writeFile(
        `${repo}/featurescripts/feature.fs`,
        `FeatureScript 1;\nimport(path : "${UTILS_ID}", version : "${"1".repeat(24)}");\n` +
            `Icon::import(path : "${icon}", version : "${"2".repeat(24)}");\n` +
            `import(path : "${other}", version : "${"3".repeat(24)}");\n`
    );
    expect(await main(["paths", "--dry-run"])).toBe(0);
    expect(capsys.readouterr().out).toContain("Would rewrite 2 imports in featurescripts/feature.fs");
    expect(await main(["paths"])).toBe(0);
    expect(readFile(`${repo}/featurescripts/feature.fs`)).toBe(
        'FeatureScript 1;\nimport(path : "core/utils.fs", version : "");\n' +
            'Icon::import(path : "core/icon.svg", version : "");\n' +
            `import(path : "${other}", version : "${"3".repeat(24)}");\n`
    );
    capsys.readouterr();
    expect(await main(["paths"])).toBe(0);
    expect(capsys.readouterr().out).toContain("Every import of a synced tab is by path.");
});

it("format", async () => {
    const utils = `${repo}/featurescripts/core/utils.fs`;
    const formatted = readFile(utils);
    const messy = formatted.replace("(x is number)", "( x is number )") + "\n\n\n";
    writeFile(utils, messy);
    const generated = `${repo}/featurescripts/tables.gen.fs`;
    writeFile(generated, messy);

    expect(await main(["format", "--check"])).toBe(1);
    expect(capsys.readouterr().out).toBe("featurescripts/core/utils.fs\n1 file would be formatted.\n");
    expect(readFile(utils)).toBe(messy);

    expect(await main(["format"])).toBe(0);
    expect(capsys.readouterr().out).toBe("featurescripts/core/utils.fs\nFormatted 1 file.\n");
    expect(readFile(utils)).toBe(formatted);
    // Generated files are formatted by what generates them
    expect(readFile(generated)).toBe(messy);

    expect(await main(["format", "--check"])).toBe(0);
    expect(capsys.readouterr().out).toContain("Everything is formatted.");
});

it("deps", async () => {
    expect(await main(["deps", "utils"])).toBe(0);
    expect(capsys.readouterr().out).toBe("core/utils.fs\n  imports:\n  imported by:\n    feature.fs\n");
    expect(await main(["deps", "featurescripts/feature.fs"])).toBe(0);
    expect(capsys.readouterr().out).toContain("  imports:\n    core/utils.fs\n");
});

it("refs", async () => {
    expect(await main(["refs", "double"])).toBe(0);
    expect(capsys.readouterr().out).toBe(
        "double (function) defined at featurescripts/core/utils.fs:2:17\n" +
            "  featurescripts/feature.fs:3:18: export const a = double(1);\n"
    );
    expect(await main(["refs", "triple"])).toBe(1);
});

it("refs to std", async () => {
    fs.mkdirSync(`${repo}/std`);
    writeFile(
        `${repo}/std/geomOperations.fs`,
        "FeatureScript 1;\nexport const opExtrude = function(context is Context, id is Id, definition is map)\n{\n};\n"
    );
    writeFile(
        `${repo}/featurescripts/core/utils.fs`,
        'FeatureScript 1;\nimport(path : "onshape/std/common.fs", version : "1.0");\n' +
            "export function f(context is Context, id is Id) { opExtrude(context, id, {}); }\n"
    );
    expect(await main(["refs", "opExtrude"])).toBe(0);
    expect(capsys.readouterr().out).toBe(
        "opExtrude (variable) defined at std/geomOperations.fs:2:14\n" +
            "  featurescripts/core/utils.fs:3:51: export function f(context is Context, id is Id) { opExtrude(context, id, {}); }\n"
    );
});

it("checks and formats the scripts Onshape evaluates", async () => {
    writeFile(
        `${repo}/fs.toml`,
        'scripts = ["src"]\ndocuments.backend = { role = "backend", url = "https://cad.onshape.com/documents/d/w/w" }\n'
    );
    const script = `${repo}/src/scan.fs`;
    const lambda =
        "/** Counts the bodies. */\nfunction(context is Context, queries is map)\n{\n" +
        "    return size(evaluateQuery(context, qEverything(EntityType.BODY)));\n}\n";
    writeFile(script, lambda);
    // std's common.fs is in scope with no imports
    expect(await main(["check"])).toBe(0);
    expect(await main(["check", "src"])).toBe(0);
    capsys.readouterr();

    writeFile(script, lambda.replace("qEverything", "qEvrything"));
    expect(await main(["check", "src/scan.fs"])).toBe(1);
    expect(capsys.readouterr().out).toContain("src/scan.fs:4:40: error: qEvrything isn't defined");

    writeFile(script, 'FeatureScript 1;\nimport(path : "onshape/std/common.fs", version : "1.0");\n' + lambda);
    expect(await main(["check", "scan.fs"])).toBe(1);
    expect(capsys.readouterr().out).toContain(
        "src/scan.fs:1:1: error: Onshape evaluates only a lambda, with no header or imports"
    );

    writeFile(script, lambda.replace("context is Context, queries is map", "context") + "const x = 1;\n");
    expect(await main(["check", "scan.fs"])).toBe(1);
    const out = capsys.readouterr().out;
    expect(out).toContain("src/scan.fs:2:9: error: A script takes a context and queries");
    expect(out).toContain("src/scan.fs:6:1: error: Nothing goes after a script's lambda. [script]");

    writeFile(script, lambda.replace("return size(", "return size (").replace("    return", "  return"));
    expect(await main(["format", "--check"])).toBe(1);
    expect(capsys.readouterr().out).toBe("src/scan.fs\n1 file would be formatted.\n");
    expect(await main(["format", "src"])).toBe(0);
    expect(readFile(script)).toBe(lambda);

    // It's no Feature Studio, so nothing else takes it
    expect(await main(["deps", "src/scan.fs"])).toBe(2);
});
