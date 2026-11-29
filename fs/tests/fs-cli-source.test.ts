/** Tests for the commands which read and edit the FeatureScripts' source: fs doc, fs rename, and fs check --fix. */

import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { main } from "../src/cli/main.ts";
import { Captured, readFile, tempRepo, writeFile } from "./cli-helpers.ts";

const STD = fileURLToPath(new URL("../std", import.meta.url)).replace(/\\/g, "/");
const FRAME_ID = "a".repeat(24);
const start = process.cwd();
let repo: string;
let capsys: Captured;

/** A repo with a function used in two files, and a released feature; its std is the checked-in one. */
beforeEach(() => {
    repo = tempRepo();
    writeFile(
        `${repo}/fs.toml`,
        `documents.backend = { role = "backend", url = "https://cad.onshape.com/documents/d/w/w" }\nstd = "${STD}"\n`
    );
    writeFile(
        `${repo}/featurescripts/utils.fs`,
        "FeatureScript 2960;\n/** Doubles `x`. */\nexport function double(x is number) { return x * 2; }\n"
    );
    writeFile(
        `${repo}/featurescripts/frame.fs`,
        'FeatureScript 2960;\nimport(path : "onshape/std/common.fs", version : "2960.0");\n' +
            'import(path : "utils.fs", version : "");\n' +
            "export const frame = defineFeature(function(context is Context, id is Id, definition is map)\n" +
            "    precondition\n    {\n" +
            '        annotation { "Name" : "Width", "UIHInt" : ["REMEMBER_PREVIOUS_VALUE"] }\n' +
            "        definition.width is boolean;\n" +
            "    }\n    {\n        println(double(1) + double(2));\n    });\n"
    );
    writeFile(`${repo}/fs-studios.json`, JSON.stringify({ version: 1, studios: { [FRAME_ID]: "frame.fs" }, released: [FRAME_ID] }));
    capsys = new Captured();
});

afterEach(() => {
    process.chdir(start);
    vi.restoreAllMocks();
});

it("doc shows std and project names", async () => {
    expect(await main(["doc", "qCapEntity"])).toBe(0);
    let out = capsys.readouterr().out;
    expect(out).toContain("qCapEntity(featureId is Id");
    expect(out).toContain("From std's query.fs");
    expect(await main(["doc", "double"])).toBe(0);
    out = capsys.readouterr().out;
    expect(out).toContain("featurescripts/utils.fs");
    expect(out).toContain("Doubles `x`.");
    expect(await main(["doc", "noSuchName"])).toBe(1);
});

it("rename dry run and released constants", async () => {
    expect(await main(["rename", "double", "twice", "-n"])).toBe(0);
    expect(capsys.readouterr().out).toContain("Would rename double to twice: 3 uses in 2 files.");
    expect(readFile(`${repo}/featurescripts/utils.fs`)).toContain("function double");
    // Documents store a released feature's constant as its type
    expect(await main(["rename", "frame", "widget", "-n"])).toBe(2);
    expect(capsys.readouterr().err).toContain("released feature's constant");
});

it("rename and fix", async () => {
    const code = `${repo}/featurescripts`;
    expect(await main(["rename", "double", "twice"])).toBe(0);
    expect(readFile(`${code}/frame.fs`)).toContain("twice(1) + twice(2)");
    expect(readFile(`${code}/utils.fs`)).toContain("function twice");
    capsys.readouterr();
    await main(["check", "--fix", "featurescripts/frame.fs"]);
    const out = capsys.readouterr().out;
    expect(out).toContain("Fixed 1 problem");
    expect(readFile(`${code}/frame.fs`)).toContain('"UIHint" : ["REMEMBER_PREVIOUS_VALUE"]');
});
