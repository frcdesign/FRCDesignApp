/** Tests for the fs CLI, run against an in-memory stand-in for Onshape. */

import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Role, loadConfig } from "../src/cli/config.ts";
import { FrcDesign, find } from "../src/cli/cots.ts";
import { main, onshapeRemote, terminal } from "../src/cli/main.ts";
import { OnshapeRemote, RemoteImage, RemoteStudio, type Remote, Version, folderPaths } from "../src/cli/remote.ts";
import { postCalls } from "../src/cli/records.ts";
import { releaseSources } from "../src/cli/parts.ts";
import { InvalidRecordError, parseReleaseRecord } from "../src/cli/release-record.ts";
import { State, contentHash, toPathImports } from "../src/cli/state.ts";
import { StdMetadata } from "../src/cli/std.ts";
import { ReleasedVersion, formatVersion, nextVersion, parseSemVersion } from "../src/cli/versions.ts";
import { RELIST_DELAYS, Status, Workspace, updateStdVersion } from "../src/cli/workspace.ts";
import type { Api } from "../src/onshape-api/api.ts";
import { KeyApi } from "../src/onshape-api/api.ts";
import { InstancePath, STD_PATH, urlToInstancePath } from "../src/onshape-api/paths.ts";
import { nodeFiles } from "../src/util/node-files.ts";
import { Captured, tempRepo } from "./cli-helpers.ts";
import { FakeOnshape, VERSION_CREATED_AT } from "./fake-onshape.ts";

const regenerated: string[] = [];
// Drawing an example needs std, which these repos don't have
vi.mock("../src/cli/examples.ts", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../src/cli/examples.ts")>()),
    exampleThumbnails: async () => ({ small: "c21hbGw=", large: "bGFyZ2U=" })
}));

vi.mock("../src/lsp/tools/update-stdlib.ts", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    regenerate: (stdDir: string) => {
        regenerated.push(stdDir);
        return "ok";
    }
}));

const BACKEND = "https://cad.onshape.com/documents/back/w/bw";
const FRONTEND = "https://cad.onshape.com/documents/front/w/fw";

/** fs.toml: the backend, and the frontend FeatureScripts are released to, then `extra` keys. */
function config(frontend = true, extra = ""): string {
    let documents = `documents.backend = { role = "backend", url = "${BACKEND}" }\nbackend = "backend"\n`;
    if (frontend) documents += `documents.frontend = { role = "frontend", url = "${FRONTEND}" }\nfrontend = "frontend"\n`;
    return documents + extra;
}

const encoder = new TextEncoder();
const bytes = (text: string): Uint8Array => encoder.encode(text);
const text = (data: Uint8Array): string => new TextDecoder().decode(data);

const start = process.cwd();
const savedDelays = [...RELIST_DELAYS];
const savedBranch = process.env.FS_BRANCH;
let repo: string;
let onshape: FakeOnshape;
let capsys: Captured;

beforeEach(() => {
    // Tabs deleted in the fake are gone at once, so don't wait to list them again
    RELIST_DELAYS.splice(0, RELIST_DELAYS.length, 0, 0);
    // The Onshape workflow sets FS_BRANCH for fs, which would put every test on its branch
    delete process.env.FS_BRANCH;
    repo = tempRepo();
    fs.writeFileSync(`${repo}/fs.toml`, config());
    fs.mkdirSync(`${repo}/featurescripts`);
    onshape = new FakeOnshape();
    capsys = new Captured();
    vi.spyOn(terminal, "isatty").mockReturnValue(false);
    // Building a render source needs std, which these repos don't have
    vi.spyOn(releaseSources, "renderSource").mockImplementation(async (_config, _partSet, release) => ({
        release,
        codeDir: "featurescripts",
        stdDir: "fs/std",
        files: {},
        studios: {}
    }));
    regenerated.length = 0;
});

afterEach(() => {
    process.chdir(start);
    RELIST_DELAYS.splice(0, RELIST_DELAYS.length, ...savedDelays);
    if (savedBranch !== undefined) process.env.FS_BRANCH = savedBranch;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

function run(remote: Remote, ...args: string[]): Promise<number> {
    return main(args, remote);
}

function local(file: string): string {
    return `${repo}/featurescripts/${file}`;
}

function read(file: string): string {
    return fs.readFileSync(file, "utf-8");
}

function readBytes(file: string): Uint8Array {
    return new Uint8Array(fs.readFileSync(file));
}

function writeText(file: string, contents: string | Uint8Array): void {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
}

function write(file: string, code: string): void {
    writeText(local(file), code);
}

function appendConfig(extra: string): void {
    fs.appendFileSync(`${repo}/fs.toml`, extra);
}

function git(directory: string, ...args: string[]): void {
    const result = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: directory });
    if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
}

function gitOutput(directory: string, ...args: string[]): string {
    const result = spawnSync("git", args, { cwd: directory, encoding: "utf-8" });
    if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
    return result.stdout;
}

/** Pulls everything and commits it, so B (HEAD, as there's no main branch) is what Onshape holds. */
async function synced(remote: Remote = onshape): Promise<void> {
    expect(await run(remote, "pull")).toBe(0);
    if (!fs.existsSync(`${repo}/.git`)) git(repo, "init", "-q");
    git(repo, "add", "-A");
    git(repo, "commit", "-qm", "Synced", "--allow-empty");
}

function studioFiles(): Record<string, string> {
    return JSON.parse(read(`${repo}/fs-studios.json`)).studios;
}

function releasedIds(): string[] {
    return JSON.parse(read(`${repo}/fs-studios.json`)).released;
}

/** A release record fs wrote. */
function record(app: string, kind: string, name: string): unknown {
    return JSON.parse(read(`${repo}/.fs-releases/${app}/${kind}/${name}.json`));
}

function versionNames(document: string): string[] {
    return (onshape.versionsByDocument.get(document) ?? []).map((version) => version.name);
}

// Syncing

describe("syncing", () => {
    it("pull then push round trip", async () => {
        onshape.add("frame.fs", "FeatureScript 1;\n");
        await synced();
        expect(read(local("frame.fs"))).toBe("FeatureScript 1;\n");

        writeText(local("frame.fs"), "FeatureScript 2;\n");
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.code("frame.fs")).toBe("FeatureScript 2;\n");

        capsys.readouterr();
        expect(await run(onshape, "push")).toBe(0);
        expect(capsys.readouterr().out).toContain("Nothing to push.");
    });

    it("unchanged studios are not downloaded", async () => {
        onshape.add("frame.fs", "a");
        await run(onshape, "pull");
        const pulls = onshape.pulls;
        await run(onshape, "status");
        await run(onshape, "push");
        expect(onshape.pulls).toBe(pulls);
    });

    it("push creates new studios", async () => {
        write("new.fs", "new");
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.code("new.fs")).toBe("new");
    });

    it("push force overwrites onshape changes", async () => {
        const elementId = onshape.add("frame.fs", "a");
        await run(onshape, "pull");
        onshape.edit(elementId, "edited in onshape");
        expect(await run(onshape, "push", "--force")).toBe(0);
        expect(onshape.code("frame.fs")).toBe("a");
    });

    it("conflicts require force", async () => {
        const elementId = onshape.add("frame.fs", "a");
        await run(onshape, "pull");
        onshape.edit(elementId, "remote");
        writeText(local("frame.fs"), "local");

        expect(await run(onshape, "push")).toBe(1);
        expect(await run(onshape, "pull")).toBe(1);
        expect(onshape.code("frame.fs")).toBe("remote");
        expect(read(local("frame.fs"))).toBe("local");

        expect(await run(onshape, "push", "--force")).toBe(0);
        expect(onshape.code("frame.fs")).toBe("local");
    });

    it.each([
        ["", true],
        ["y", true],
        ["n", false]
    ])("push asks to overwrite onshape changes (%j)", async (answer, pushed) => {
        const elementId = onshape.add("frame.fs", "a");
        await run(onshape, "pull");
        onshape.edit(elementId, "remote");
        writeText(local("frame.fs"), "local");

        vi.spyOn(terminal, "isatty").mockReturnValue(true);
        const questions: string[] = [];
        vi.spyOn(terminal, "input").mockImplementation(async (question) => {
            questions.push(question);
            return answer;
        });
        expect(await run(onshape, "push")).toBe(pushed ? 0 : 1);
        expect(capsys.readouterr().out).toContain("frame.fs  changed locally and in Onshape");
        expect(questions.length && questions[0]!.includes("[Y/n]") && questions[0]!.includes("fs pull --force")).toBeTruthy();
        expect(onshape.code("frame.fs")).toBe(pushed ? "local" : "remote");
    });

    it("pull keeps local changes", async () => {
        onshape.add("frame.fs", "a");
        await run(onshape, "pull");
        writeText(local("frame.fs"), "local");
        expect(await run(onshape, "pull")).toBe(1);
        expect(read(local("frame.fs"))).toBe("local");
        expect(await run(onshape, "pull", "--force")).toBe(0);
        expect(read(local("frame.fs"))).toBe("a");
    });

    it("sync pushes and pulls", async () => {
        const remoteId = onshape.add("remote.fs", "r");
        onshape.add("local.fs", "l");
        await synced();
        onshape.edit(remoteId, "r2");
        writeText(local("local.fs"), "l2");

        expect(await run(onshape, "sync")).toBe(0);
        expect(read(local("remote.fs"))).toBe("r2");
        expect(onshape.code("local.fs")).toBe("l2");
    });

    it("dry run changes nothing", async () => {
        onshape.add("remote.fs", "r");
        write("local.fs", "l");
        expect(await run(onshape, "sync", "--dry-run")).toBe(0);
        expect(onshape.names()).toEqual(["remote.fs"]);
        expect(fs.existsSync(local("remote.fs"))).toBe(false);
    });

    it("fresh clone uses git history", async () => {
        // Without sync state, Onshape matching a committed version means local edits are safe to push
        onshape.add("frame.fs", "v1");
        write("frame.fs", "v1");
        git(repo, "init", "-q");
        git(repo, "add", ".");
        git(repo, "commit", "-qm", "v1");

        writeText(local("frame.fs"), "v2");
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.code("frame.fs")).toBe("v2");
    });

    it("studio files are checked in", async () => {
        // Which file each studio is synced with is kept apart from the local sync state
        const elementId = onshape.add("frame.fs", "a");
        await run(onshape, "pull");
        expect(JSON.parse(read(`${repo}/fs-studios.json`))).toEqual({
            version: 1,
            studios: { [elementId]: "frame.fs" },
            released: []
        });
        const state = JSON.parse(read(`${repo}/.fs-cache.json`));
        expect("file" in state.studios[elementId]).toBe(false);

        // Moving the file locally updates it
        write("core/frame.fs", "a");
        fs.unlinkSync(local("frame.fs"));
        await run(onshape, "status");
        expect(studioFiles()).toEqual({ [elementId]: "core/frame.fs" });

        // A fresh clone keeps the studio paired with its file, though another file has the same name
        fs.unlinkSync(`${repo}/.fs-cache.json`);
        write("other/frame.fs", "b");
        capsys.readouterr();
        await run(onshape, "status", "--all");
        const out = capsys.readouterr().out;
        expect(out).toMatch(/core\/frame\.fs\s+in sync/);
        expect(out).toMatch(/other\/frame\.fs\s+new locally/);
    });

    it("fresh clone without history is a conflict", async () => {
        onshape.add("frame.fs", "remote");
        write("frame.fs", "local");
        expect(await run(onshape, "push")).toBe(1);
        expect(onshape.code("frame.fs")).toBe("remote");
    });

    it("deleted in onshape is recreated by push", async () => {
        const elementId = onshape.add("frame.fs", "a");
        await run(onshape, "pull");
        onshape.studios().delete(elementId);
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain(Status.DELETED_IN_ONSHAPE);
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.code("frame.fs")).toBe("a");
    });

    it("recreating a tab repoints the files importing its old one", async () => {
        const utils = onshape.add("utils.fs", "u");
        onshape.add("frame.fs", `import(path : "${utils}", version : "${"a".repeat(24)}");\n`);
        git(repo, "init", "-q");
        writeText(`${repo}/.gitignore`, ".fs-cache.json\n");
        git(repo, "config", "user.name", "t");
        git(repo, "config", "user.email", "t@t");
        await run(onshape, "pull");
        git(repo, "add", "-A");
        git(repo, "commit", "-qm", "Start");
        onshape.studios().delete(utils);
        capsys.readouterr();
        // frame.fs would keep importing a tab that's gone
        expect(await run(onshape, "push")).toBe(2);
        expect(capsys.readouterr().err).toContain(
            `frame.fs imports utils.fs by its old tab (${utils}), which this push makes again under a new id; ` +
                "push frame.fs too."
        );
        expect(onshape.names()).toEqual(["frame.fs"]);

        // The failed push saved fs-studios.json without the old tab; its last commit still names it
        writeText(local("frame.fs"), read(local("frame.fs")) + "// frame\n");
        expect(await run(onshape, "push")).toBe(0);
        const newUtils = [...onshape.studios()].find(([, studio]) => studio.name === "utils.fs")![0];
        // Its version is whichever microversion utils.fs had when frame.fs was pushed, which they race for
        expect(onshape.code("frame.fs")).toContain(`import(path : "${newUtils}", version : "`);
        expect(read(local("frame.fs"))).toContain('import(path : "utils.fs", version : "");');
    });

    it("push deletes tabs of deleted files", async () => {
        onshape.add("frame.fs", "a");
        onshape.add("plate.fs", "b");
        await synced();
        fs.unlinkSync(local("frame.fs"));
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain(Status.DELETED_LOCALLY);

        expect(await run(onshape, "push", "--dry-run")).toBe(0);
        expect(capsys.readouterr().out).toContain("Would delete the frame.fs tab");
        expect(onshape.names()).toEqual(["frame.fs", "plate.fs"]);

        expect(await run(onshape, "push", "--yes")).toBe(0);
        expect(onshape.names()).toEqual(["plate.fs"]);
        capsys.readouterr();
        expect(await run(onshape, "status")).toBe(0);
        expect(capsys.readouterr().out).toContain("everything in sync");
    });

    it("deleting tabs requires confirmation", async () => {
        onshape.add("frame.fs", "a");
        await synced();
        fs.unlinkSync(local("frame.fs"));
        write("plate.fs", "b");
        vi.spyOn(terminal, "isatty").mockReturnValue(false);
        expect(await run(onshape, "push")).toBe(2);
        // Nothing happens until it's confirmed
        expect(onshape.names()).toEqual(["frame.fs"]);
        expect(onshape.calls.get("create")).toBe(0);

        vi.spyOn(terminal, "isatty").mockReturnValue(true);
        vi.spyOn(terminal, "input").mockResolvedValue("y");
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.names()).toEqual(["plate.fs"]);
    });

    it("tabs still imported are not deleted", async () => {
        const utils = onshape.add("utils.fs", "a");
        onshape.add("frame.fs", `import(path : "${utils}", version : "v");\n`);
        await synced();
        fs.unlinkSync(local("utils.fs"));
        capsys.readouterr();
        expect(await run(onshape, "push", "--yes")).toBe(1);
        expect(capsys.readouterr().out).toContain("still imported by frame.fs");
        expect(onshape.names()).toEqual(["frame.fs", "utils.fs"]);

        // Deleting both at once is fine
        fs.unlinkSync(local("frame.fs"));
        expect(await run(onshape, "push", "--yes")).toBe(0);
        expect(onshape.names()).toEqual([]);
    });

    it("deleted locally but changed in onshape", async () => {
        const elementId = onshape.add("frame.fs", "a");
        await run(onshape, "pull");
        fs.unlinkSync(local("frame.fs"));
        onshape.edit(elementId, "b");
        capsys.readouterr();
        expect(await run(onshape, "push", "--yes")).toBe(1);
        expect(capsys.readouterr().out).toContain("changed in Onshape");
        expect(onshape.names()).toEqual(["frame.fs"]);

        expect(await run(onshape, "push", "--force", "--yes")).toBe(0);
        expect(onshape.names()).toEqual([]);
    });

    it("pull force restores deleted files", async () => {
        onshape.add("frame.fs", "a");
        await synced();
        fs.unlinkSync(local("frame.fs"));
        expect(await run(onshape, "pull")).toBe(0);
        expect(fs.existsSync(local("frame.fs"))).toBe(false);
        expect(await run(onshape, "pull", "--force")).toBe(0);
        expect(read(local("frame.fs"))).toBe("a");
    });

    it("sync deletes tabs of deleted files", async () => {
        onshape.add("frame.fs", "a");
        await synced();
        fs.unlinkSync(local("frame.fs"));
        expect(await run(onshape, "sync", "--yes")).toBe(0);
        expect(onshape.names()).toEqual([]);
    });

    it("push commits what it pushed", async () => {
        const utilsId = onshape.add("utils.fs", "u");
        git(repo, "init", "-q");
        writeText(`${repo}/.gitignore`, ".fs-cache.json\n");
        await run(onshape, "pull");
        git(repo, "add", "-A");
        git(repo, "commit", "-qm", "Start");
        write("frame.fs", 'import(path : "utils.fs", version : "");\n');
        // Not pushed, so not committed
        writeText(`${repo}/notes.txt`, "notes");
        git(repo, "add", "notes.txt");
        git(repo, "config", "user.name", "t");
        git(repo, "config", "user.email", "t@t");
        capsys.readouterr();
        expect(await run(onshape, "push")).toBe(0);
        expect(capsys.readouterr().out).toContain("Committed what was pushed");
        expect(gitOutput(repo, "log", "-1", "--format=%s")).toBe("Push frame.fs to Onshape\n");
        const committed = gitOutput(repo, "show", "--name-only", "--format=", "HEAD").split(/\s+/).filter(Boolean);
        expect(committed).toEqual(["featurescripts/frame.fs", "fs-studios.json"]);
        // Its import stays by path; only what's sent names the tab
        expect(gitOutput(repo, "show", "HEAD:featurescripts/frame.fs")).toBe('import(path : "utils.fs", version : "");\n');
        expect(onshape.code("frame.fs")).toContain(utilsId);
        expect(gitOutput(repo, "status", "--porcelain")).toBe("A  notes.txt\n");
        // Nothing pushed, nothing committed
        expect(await run(onshape, "push")).toBe(0);
        expect(gitOutput(repo, "log", "-1", "--format=%s")).toBe("Push frame.fs to Onshape\n");
    });

    it("push resolves imports by path", async () => {
        const utilsId = onshape.add("utils.fs", "u");
        await run(onshape, "pull");
        write("core/shapes.fs", "s");
        write("frame.fs", 'import(path : "utils.fs", version : "");\nimport(path : "core/shapes.fs", version : "");\n');
        expect(await run(onshape, "push")).toBe(0);
        const shapesId = [...onshape.studios()].find(([, studio]) => studio.name === "shapes.fs")![0];
        const utilsMv = onshape.studios().get(utilsId)!.mv;
        const code = onshape.code("frame.fs");
        expect(code).toContain(`import(path : "${utilsId}", version : "${utilsMv}");`);
        expect(code).toContain(`import(path : "${shapesId}", version : "`);
        // Only what's sent is resolved, and the local file is still in sync
        expect(read(local("frame.fs"))).toBe(
            'import(path : "utils.fs", version : "");\nimport(path : "core/shapes.fs", version : "");\n'
        );
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("everything in sync");
    });

    it("imports by path must be pushable", async () => {
        write("shapes.fs", "s");
        write("frame.fs", 'import(path : "shapes.fs", version : "");\n');
        write("plate.fs", 'import(path : "missing.fs", version : "");\n');
        expect(await run(onshape, "push", "frame.fs", "plate.fs")).toBe(2);
        const err = capsys.readouterr().err;
        expect(err).toContain("frame.fs imports shapes.fs, which isn't in Onshape yet; push it too.");
        expect(err).toContain("plate.fs imports missing.fs, which doesn't exist.");
        expect(onshape.names()).toEqual([]);
    });

    it("import version updates after a push are not downloaded", async () => {
        const utils = onshape.add("utils.fs", "u");
        const frame = onshape.add("frame.fs", `import(path : "${utils}", version : "aaa");\n`);
        await synced();
        writeText(local("utils.fs"), "u2");
        expect(await run(onshape, "push")).toBe(0);
        // Onshape updated frame.fs's import of utils.fs, changing its microversion
        expect(onshape.code("frame.fs")).not.toContain('"aaa"');

        const pulls = onshape.pulls;
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("everything in sync");
        expect(onshape.pulls).toBe(pulls);

        // Edits in Onshape (outside a push) are still downloaded and noticed
        onshape.edit(frame, `import(path : "${utils}", version : "bbb");\nchanged\n`);
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain(Status.REMOTE_CHANGES);
    });
});

// Folders

describe("folders", () => {
    it("first pull mirrors folders", async () => {
        onshape.add("frame.fs", "f", { folders: ["Robot", "Structure"] });
        onshape.add("util.fs", "u");
        await synced();
        expect(read(local("Robot/Structure/frame.fs"))).toBe("f");
        expect(read(local("util.fs"))).toBe("u");

        writeText(local("Robot/Structure/frame.fs"), "f2");
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.code("frame.fs")).toBe("f2");
    });

    it("api calls are minimal", async () => {
        onshape.add("a.fs", "a", { folders: ["Robot"] });
        onshape.add("b.fs", "b");
        await synced();
        // Folders are only looked up because these studios are new to the repo
        expect(onshape.calls.toObject()).toEqual({ list_studios: 1, studio_folders: 1, pull: 2, list_images: 1 });

        onshape.calls.clear();
        await run(onshape, "status");
        await run(onshape, "push");
        // Pushing only lists images when there are any
        expect(onshape.calls.toObject()).toEqual({ list_studios: 2, list_images: 1 });

        onshape.calls.clear();
        writeText(local("Robot/a.fs"), "a2");
        await run(onshape, "push");
        // List, push, then list until two agree to record the new microversion
        expect(onshape.calls.toObject()).toEqual({ list_studios: 3, push: 1 });
    });

    it("local moves and renames are followed", async () => {
        onshape.add("frame.fs", "f", { folders: ["Robot"] });
        await synced();

        fs.renameSync(local("Robot/frame.fs"), local("frame.fs"));
        writeText(local("frame.fs"), "moved");
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.names()).toEqual(["frame.fs"]);
        expect(onshape.code("frame.fs")).toBe("moved");

        fs.renameSync(local("frame.fs"), local("renamed.fs"));
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("renamed.fs  in sync, renamed from frame.fs");
        writeText(local("renamed.fs"), "renamed");
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.names()).toEqual(["frame.fs"]);
        expect(onshape.code("frame.fs")).toBe("renamed");
    });

    const FRAME = Array.from({ length: 20 }, (_, i) => `line ${i}\n`).join("");

    it("renamed and edited files are followed", async () => {
        // Paired with its studio by similarity to its last committed contents, rather than deleting the tab
        const elementId = onshape.add("frame.fs", FRAME);
        await run(onshape, "pull");
        git(repo, "init", "-q");
        git(repo, "add", ".");
        git(repo, "commit", "-qm", "frame");

        fs.unlinkSync(local("frame.fs"));
        write("core/tube.fs", FRAME.replace("line 3", "changed"));
        write("other.fs", "something else entirely");
        const calls = onshape.calls.get("pull");
        expect(await run(onshape, "push", "--yes")).toBe(0);
        expect(onshape.calls.get("pull")).toBe(calls); // Compared with git, not Onshape
        expect(onshape.code("frame.fs")).toBe(FRAME.replace("line 3", "changed"));
        expect(onshape.names()).toEqual(["frame.fs", "other.fs"]);
        expect(studioFiles()[elementId]).toBe("core/tube.fs");
    });

    it("fresh clone matches files by name", async () => {
        // Without sync state, a studio pairs with the one local file of the same name, wherever it is
        onshape.add("frame.fs", "f", { folders: ["Robot"] });
        write("Elsewhere/frame.fs", "f");
        git(repo, "init", "-q");
        git(repo, "add", "-A");
        git(repo, "commit", "-qm", "Start");
        expect(await run(onshape, "status")).toBe(0);
        write("Elsewhere/frame.fs", "f2");
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.names()).toEqual(["frame.fs"]);
        expect(onshape.code("frame.fs")).toBe("f2");
    });

    it("studio folders from contents", async () => {
        const contents = {
            elements: [{ id: "e1", name: "a.fs", elementType: "FEATURESTUDIO", microversionId: "m1" }],
            folders: { groups: [{ groupName: "Robot", groups: [{ elementId: "e1" }] }] }
        };
        const requests: string[] = [];
        const api = {
            async get(apiPath: string) {
                requests.push(apiPath.split("/").pop()!);
                return ({ contents } as Record<string, unknown>)[apiPath.split("/").pop()!];
            }
        } as unknown as Api;
        const folders = await new OnshapeRemote(api).studioFolders(urlToInstancePath(BACKEND));
        expect(Object.fromEntries(folders)).toEqual({ e1: ["Robot"] });
    });
});

// Same-document imports

const A_ID = "a".repeat(24);
const OLD = "0".repeat(24);
const NEW = "1".repeat(24);

function importing(version: string, body = ""): string {
    return `FeatureScript 2909;\nimport(path : "${A_ID}", version : "${version}");\n${body}`;
}

describe("same-document imports", () => {
    it("imports by element id and by path hash alike", () => {
        const paths = new Map([[A_ID, "core/a.fs"]]);
        const byPath = 'Icon::import(path : "core/a.fs", version : "");\nbody\n';
        expect(toPathImports(`Icon::import(path : "${A_ID}", version : "${OLD}");\nbody\n`, paths)).toBe(byPath);
        expect(contentHash(`Icon::import(path : "${A_ID}", version : "${NEW}");\nbody\n`, paths)).toBe(contentHash(byPath));
        // Without the tab's file, an import by element id is a different import
        expect(contentHash(`Icon::import(path : "${A_ID}", version : "${NEW}");\nbody\n`)).not.toBe(contentHash(byPath));
        expect(contentHash(byPath.replace('version : ""', `version : "${OLD}"`))).toBe(contentHash(byPath));
    });

    it("import version changes are not conflicts", async () => {
        // Onshape may bump the import versions in tabs which import a changed tab
        const elementId = onshape.add("b.fs", importing(OLD));
        await synced();
        onshape.edit(elementId, importing(NEW));

        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("import versions updated in Onshape");
        expect(read(local("b.fs"))).toBe(importing(OLD));

        // Push doesn't download it (it's unchanged locally), so pull applies them
        expect(await run(onshape, "pull")).toBe(0);
        expect(capsys.readouterr().out).toContain("Updated import versions in b.fs");
        expect(read(local("b.fs"))).toBe(importing(NEW));
        expect(onshape.code("b.fs")).toBe(importing(NEW));

        onshape.calls.clear();
        await run(onshape, "status");
        expect(onshape.calls.toObject()).toEqual({ list_studios: 1, list_images: 1 });
    });

    it("pushing a tab with its importer sends the version onshape gives the import", async () => {
        const utils = onshape.add("utils.fs", "utils");
        onshape.add("frame.fs", `import(path : "${utils}", version : "${OLD}");\nframe\n`);
        await synced();
        expect(read(local("frame.fs"))).toBe('import(path : "utils.fs", version : "");\nframe\n');
        writeText(local("utils.fs"), "utils2");
        writeText(local("frame.fs"), 'import(path : "utils.fs", version : "");\nframe2\n');

        expect(await run(onshape, "push")).toBe(0);
        expect(read(local("frame.fs"))).toBe('import(path : "utils.fs", version : "");\nframe2\n');
        expect(onshape.code("frame.fs")).toBe(
            `import(path : "${utils}", version : "${onshape.studios().get(utils)!.mv}");\nframe2\n`
        );

        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("everything in sync");
    });

    it("a push with nothing to push commits the import versions it took", async () => {
        // So the tree is clean after it, as `fs releases --run` needs between releases
        gitRepo();
        const elementId = onshape.add("b.fs", importing(OLD));
        await run(onshape, "pull");
        commitAll("Pull");
        onshape.edit(elementId, importing(NEW));

        expect(await run(onshape, "push", "--force")).toBe(0);
        expect(read(local("b.fs"))).toBe(importing(NEW));
        expect(gitOutput(repo, "status", "--porcelain")).toBe("");
        expect(gitOutput(repo, "log", "-1", "--format=%s")).toBe("Take import versions from Onshape\n");
    });

    it("pushing keeps onshape's import versions", async () => {
        const elementId = onshape.add("b.fs", importing(OLD));
        await synced();
        onshape.edit(elementId, importing(NEW));
        writeText(local("b.fs"), importing(OLD, "// local edit\n"));

        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.code("b.fs")).toBe(importing(NEW, "// local edit\n"));
        expect(read(local("b.fs"))).toBe(importing(NEW, "// local edit\n"));
    });

    it("folder paths from contents", () => {
        const tree = {
            groupName: "",
            groups: [
                { btType: "BTDocumentElementReference-2484", elementId: "a" },
                {
                    btType: "BTElementGroup-1458",
                    groupName: "Robot",
                    groups: [{ elementId: "b" }, { groupName: "Inner", groups: [{ elementId: "c" }] }]
                }
            ]
        };
        expect(Object.fromEntries(folderPaths(tree))).toEqual({ a: [], b: ["Robot"], c: ["Robot", "Inner"] });
        expect(folderPaths(null).size).toBe(0);
    });
});

// Targets

describe("targets", () => {
    it("targets limit scope", async () => {
        write("a.fs", "a");
        write("Robot/b.fs", "b");
        write("Robot/c.fs", "c");
        expect(await run(onshape, "push", "featurescripts/a.fs")).toBe(0);
        expect(onshape.names()).toEqual(["a.fs"]);
        expect(await run(onshape, "push", "featurescripts/Robot")).toBe(0);
        expect(onshape.names()).toEqual(["a.fs", "b.fs", "c.fs"]);
    });

    it("status", async () => {
        onshape.add("remote.fs", "r");
        write("new.fs", "n");
        await run(onshape, "status");
        const out = capsys.readouterr().out;
        expect(out).toContain("remote.fs");
        expect(out).toContain(Status.REMOTE_ONLY);
        expect(out).toContain("new.fs");
        expect(out).toContain(Status.LOCAL_ONLY);
    });
});

// Updating the std

describe("std", () => {
    it("update std version", () => {
        const code =
            "FeatureScript 1234;\n" +
            'import(path : "onshape/std/common.fs", version : "1234.0");\n' +
            'import(path : "abc", version : "0123456789abcdef01234567");\n';
        expect(updateStdVersion(code, "2909")).toBe(
            "FeatureScript 2909;\n" +
                'import(path : "onshape/std/common.fs", version : "2909.0");\n' +
                'import(path : "abc", version : "0123456789abcdef01234567");\n'
        );
    });

    it("update std uses the checked in std version", async () => {
        write("a.fs", "FeatureScript 1000;\n");
        expect(await run(onshape, "update-std")).toBe(2);
        expect(capsys.readouterr().err).toContain("fs pull-std");
        new StdMetadata("2960.0").save(`${repo}/std`);
        expect(await run(onshape, "update-std")).toBe(0);
        expect(read(local("a.fs"))).toBe("FeatureScript 2960;\n");
        expect(onshape.calls.has("latest_std_version")).toBe(false);
    });

    it("pull std from onshape only downloads changed files", async () => {
        const [std, workspace] = [STD_PATH.documentId, STD_PATH.instanceId];
        const geometry = onshape.add("geometry.fs", "geometry v1", { document: std, instance: workspace });
        onshape.add("math.fs", "math v1", { document: std, instance: workspace });
        onshape.versionsByDocument.set(std, []);
        onshape.makeVersion(STD_PATH, "2960.0", "");

        onshape.calls.clear();
        expect(await run(onshape, "pull-std", "--from-onshape", "-y")).toBe(0);
        expect(read(`${repo}/std/geometry.fs`)).toBe("geometry v1");
        expect(StdMetadata.load(`${repo}/std`).version).toBe("2960.0");
        expect(onshape.calls.get("pull")).toBe(2);
        expect(regenerated).toEqual([`${repo}/std`]);

        // A new version where only geometry.fs changed
        onshape.edit(geometry, "geometry v2", std, workspace);
        onshape.makeVersion(STD_PATH, "2970.0", "");
        onshape.calls.clear();
        expect(await run(onshape, "pull-std", "--from-onshape", "-y")).toBe(0);
        expect(read(`${repo}/std/geometry.fs`)).toBe("geometry v2");
        expect(onshape.calls.toObject()).toEqual({ versions: 1, list_studios: 1, pull: 1 });

        onshape.calls.clear();
        expect(await run(onshape, "pull-std", "--from-onshape", "-y")).toBe(0);
        expect(onshape.calls.has("pull")).toBe(false);
    });
});

// Releasing

function releasedFrame(): Promise<string> {
    const elementId = onshape.add("robotFrame.fs", "frame", { folders: ["Robot"], features: ["robotFrame"] });
    return run(onshape, "pull").then(() => elementId);
}

const PART_FRONTEND = "abcdef0123456789abcdef01";
const OTHER_FRONTEND = "bcdef0123456789abcdef012";
const OTHER_BACKEND = "0123456789abcdef01234567";
const ENTERPRISE_DOCUMENT = "89abcdef0123456789abcdef";

/**
 * Another backend reached with the usual keys, which must be public or link-shared, and an Enterprise's, with keys of
 * its own.
 */
function withOtherBackends(): void {
    appendConfig(
        `\n[documents.public]\nrole = "backend"\nurl = "https://cad.onshape.com/documents/${OTHER_BACKEND}/w/${"1".repeat(24)}"\n` +
            `\n[documents.enterprise]\nrole = "backend"\n` +
            `url = "https://frcdesign.onshape.com/documents/${ENTERPRISE_DOCUMENT}/w/${"2".repeat(24)}"\nkeys = "FRCDESIGN"\n`
    );
}

/** The files a release before release records wrote, which the next deletes. */
function oldPartFiles(): void {
    for (const name of ["parts.render.json", "parts.parts.json"]) {
        void onshape.putFile(new InstancePath(PART_FRONTEND, "lw"), name, bytes("{}"), "application/json");
    }
}

function writes(): number {
    return ["push", "create", "upload_image", "update_image", "delete"].reduce((sum, call) => sum + onshape.calls.get(call), 0);
}

describe("releasing", () => {
    it("next version", () => {
        const v = parseSemVersion;
        const previous = new ReleasedVersion("Robot frame", v("1.2.3"));
        expect(formatVersion(nextVersion(null, "minor"))).toBe("0.1.0");
        expect(formatVersion(nextVersion(previous, "patch"))).toBe("1.2.4");
        expect(formatVersion(nextVersion(previous, "major"))).toBe("2.0.0");
        expect(() => nextVersion(previous, null)).toThrow();
    });

    it("release", async () => {
        const elementId = await releasedFrame();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y", "-d", "First")).toBe(0);

        const [version] = onshape.versionsByDocument.get("back")!;
        expect(onshape.versionsByDocument.get("back")!.length).toBe(1);
        expect(version!.name).toBe("Robot frame - v0.1.0");
        const released = onshape.studios("back", version!.id).get(elementId)!;
        const code = onshape.code("robotFrame.fs", "front", "fw");
        expect(code.startsWith("FeatureScript 2909;\n")).toBe(true);
        expect(code).toContain(" * Robot frame - v0.1.0\n");
        expect(code).toContain(`export import(path : "back/${version!.id}/${elementId}", version : "${released.mv}");`);
        expect(onshape.versionsByDocument.has("front")).toBe(false);

        expect(await run(onshape, "release", "featurescripts/Robot/robotFrame.fs", "--patch", "-y", "--hard")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot frame - v0.1.1"]);
        expect(onshape.names("front", "fw")).toEqual(["robotFrame.fs"]);
    });

    it("release links github", async () => {
        // With github, the frontend studio links the repo on GitHub
        appendConfig('github = "https://github.com/robot-education/robot-code/"\n');
        await releasedFrame();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y", "-d", "First")).toBe(0);
        expect(onshape.code("robotFrame.fs", "front", "fw")).toContain(
            " * Source code (GitHub): https://github.com/robot-education/robot-code\n"
        );
    });

    it("release dry run", async () => {
        await releasedFrame();
        expect(await run(onshape, "release", "robotFrame", "--major", "--dry-run")).toBe(0);
        expect(capsys.readouterr().out).toContain("Robot frame - v1.0.0");
        expect(onshape.versionsByDocument.has("back")).toBe(false);
    });

    it("release pushes what it releases over onshape", async () => {
        const utils = onshape.add("utils.fs", "u");
        onshape.add("other.fs", "o");
        onshape.add("gone.fs", "g");
        onshape.add("robotFrame.fs", `import(path : "${utils}", version : "${"a".repeat(24)}");\nframe\n`, {
            folders: ["Robot"],
            features: ["robotFrame"]
        });
        await run(onshape, "pull");
        const frame = local("Robot/robotFrame.fs");
        writeText(frame, read(frame).replace("frame", "frame 2"));
        writeText(local("utils.fs"), "u 2");
        writeText(local("other.fs"), "o 2");
        fs.unlinkSync(local("gone.fs"));
        // Changed in Onshape too: the repo's goes over it
        onshape.edit(utils, "u in Onshape");

        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(onshape.code("robotFrame.fs")).toContain("frame 2");
        expect(onshape.code("utils.fs")).toBe("u 2");
        // What it doesn't import isn't pushed, and nothing's deleted
        expect(onshape.code("other.fs")).toBe("o");
        expect(onshape.names()).toContain("gone.fs");
        expect(versionNames("back").at(-1)).toBe("Robot frame - v0.1.0");
    });
});

describe("pushing to another backend", () => {
    it("push to another backend pushes a script and what it imports", async () => {
        withOtherBackends();
        const utils = onshape.add("utils.fs", "FeatureScript 1;\nutils\n");
        const icon = onshape.addImage("robotIcon.svg", bytes("<svg/>"));
        onshape.add("other.fs", "other");
        const frame =
            `import(path : "${utils}", version : "${"a".repeat(24)}");\n` +
            `Icon::import(path : "${icon}", version : "${"b".repeat(24)}");\n` +
            'import(path : "core/helper.fs", version : "");\nframe\n';
        onshape.add("robotFrame.fs", frame);
        await run(onshape, "pull");
        write("core/helper.fs", "helper");
        writeText(local("utils.fs"), "FeatureScript 1;\nutils 2\n");
        const backend = structuredClone(onshape.studios());
        const studiosJson = read(`${repo}/fs-studios.json`);
        capsys.readouterr();

        expect(await run(onshape, "push", "robotFrame", "--to", "public")).toBe(0);
        const out = capsys.readouterr().out;
        expect(out).toContain("Pushing to public");
        expect(out).toContain("core/helper.fs (new)");
        expect(out).not.toContain("other.fs");
        const target = onshape.studios(OTHER_BACKEND, "1".repeat(24));
        const byName = new Map([...target].map(([elementId, studio]) => [studio.name, [elementId, studio] as const]));
        expect([...byName.keys()].sort()).toEqual(["helper.fs", "robotFrame.fs", "utils.fs"]);
        expect(byName.get("utils.fs")![1].code).toBe("FeatureScript 1;\nutils 2\n");
        const pushedFrame = byName.get("robotFrame.fs")![1].code;
        // Imports of the target's tabs, at the versions they were pushed as
        const [targetUtils, utilsStudio] = byName.get("utils.fs")!;
        const [targetHelper, helperStudio] = byName.get("helper.fs")!;
        expect(pushedFrame).toContain(`import(path : "${targetUtils}", version : "${utilsStudio.mv}")`);
        expect(pushedFrame).toContain(`import(path : "${targetHelper}", version : "${helperStudio.mv}")`);
        const images = [...onshape.images(OTHER_BACKEND, "1".repeat(24))];
        expect(images.length).toBe(1);
        const [targetIcon, image] = images[0]!;
        expect(image.name).toBe("robotIcon.svg");
        expect(pushedFrame).toContain(`Icon::import(path : "${targetIcon}", version : "${image.mv}")`);
        // Nothing local, and nothing in the backend, changed
        expect(onshape.studios()).toEqual(backend);
        expect(read(local("robotFrame.fs"))).toContain('import(path : "core/helper.fs", version : "")');
        expect(read(`${repo}/fs-studios.json`)).toBe(studiosJson);

        // Again: the tabs of the same names are updated, and the unchanged image isn't uploaded
        writeText(local("utils.fs"), "FeatureScript 1;\nutils 3\n");
        const before = onshape.calls.toObject();
        expect(await run(onshape, "push", "robotFrame", "--to", "public")).toBe(0);
        expect(onshape.calls.get("create")).toBe(before.create);
        expect(onshape.calls.get("upload_image")).toBe(before.upload_image);
        expect(onshape.calls.get("update_image")).toBe(before.update_image ?? 0);
        expect(onshape.studios(OTHER_BACKEND, "1".repeat(24)).size).toBe(3);
        expect(onshape.code("utils.fs", OTHER_BACKEND, "1".repeat(24))).toBe("FeatureScript 1;\nutils 3\n");
        expect(capsys.readouterr().out).toContain("1 image already the same");
    });

    it("push to the backend is a push", async () => {
        write("robotFrame.fs", "frame");
        expect(await run(onshape, "push", "--to", "backend")).toBe(0);
        expect(onshape.code("robotFrame.fs")).toBe("frame");
    });

    it("push to a backend with keys of its own does not check it is shared", async () => {
        withOtherBackends();
        write("robotFrame.fs", "frame");
        onshape.privateDocuments.add(ENTERPRISE_DOCUMENT);
        expect(await run(onshape, "push", "robotFrame", "--to", "enterprise")).toBe(0);
        expect(onshape.code("robotFrame.fs", ENTERPRISE_DOCUMENT, "2".repeat(24))).toBe("frame");
        expect(onshape.calls.get("shared_document")).toBe(0);
    });

    it("a document's keys reach its domain, signing every request", () => {
        withOtherBackends();
        vi.stubEnv("FRCDESIGN_API_ACCESS_KEY", "access");
        vi.stubEnv("FRCDESIGN_API_SECRET_KEY", "secret");
        const target = loadConfig(nodeFiles, process.cwd()).findDocument("enterprise", Role.BACKEND);
        const api = onshapeRemote(false, target).api as unknown as Record<string, unknown>;
        expect(api).toBeInstanceOf(KeyApi);
        expect(String(api.baseUrl).startsWith("https://frcdesign.onshape.com/api")).toBe(true);
        expect(api.accessKey).toBe("access");
        expect(api.anonymous).toBe(false);
        vi.stubEnv("FRCDESIGN_API_SECRET_KEY", "");
        expect(() => onshapeRemote(false, target)).toThrow(/FRCDESIGN_API_SECRET_KEY/);
    });

    it("each document is reached its own way", () => {
        // A document reached as the backend is shares its remote; one with keys of its own, or on another domain, gets
        // its own, made once
        withOtherBackends();
        const loaded = loadConfig(nodeFiles, process.cwd());
        const made: string[] = [];
        const connect = (document: { name: string }): Remote => {
            made.push(document.name);
            return {} as Remote;
        };
        const backendRemote = {} as Remote;
        const workspace = new Workspace(loaded, State.load(loaded.statePath, loaded.studiosPath), backendRemote, true, connect);
        expect(workspace.remoteFor(loaded.findDocument("frontend", Role.FRONTEND))).toBe(backendRemote);
        const enterprise = loaded.findDocument("enterprise", Role.BACKEND);
        expect(workspace.remoteFor(enterprise)).toBe(workspace.remoteFor(enterprise));
        expect(workspace.remoteFor(enterprise)).not.toBe(backendRemote);
        expect(made).toEqual(["enterprise"]);
    });

    it("push to dry run changes nothing", async () => {
        withOtherBackends();
        write("robotFrame.fs", "frame");
        expect(await run(onshape, "push", "robotFrame", "--to", "public", "--dry-run")).toBe(0);
        expect(capsys.readouterr().out).toContain("Would push");
        expect(writes()).toBe(0);
    });

    it("push to refuses a document reached with the usual keys which is not shared", async () => {
        withOtherBackends();
        write("robotFrame.fs", "frame");
        onshape.privateDocuments.add(OTHER_BACKEND);
        expect(await run(onshape, "push", "robotFrame", "--to", "public")).toBe(2);
        expect(capsys.readouterr().err).toContain("neither public nor link-shared");
        expect(writes()).toBe(0);
        expect(onshape.calls.get("list_studios")).toBe(0);
    });

    it("push to needs scripts and a backend", async () => {
        write("robotFrame.fs", "frame");
        expect(await run(onshape, "push", "robotFrame", "--to", "public")).toBe(2);
        expect(capsys.readouterr().err).toContain("No document named public");
        withOtherBackends();
        expect(await run(onshape, "push", "--to", "public")).toBe(2);
        expect(capsys.readouterr().err).toContain("Name the FeatureScripts");
        expect(await run(onshape, "push", "robotFrame", "--to", "frontend")).toBe(2);
        expect(capsys.readouterr().err).toContain("frontend is a frontend document, not a backend document");
        expect(writes()).toBe(0);
    });

    it.each([
        ['documents.other = { role = "backend", url = "https://cad.onshape.com/documents/back/w/xw" }\n', "the same document"],
        ['documents.other = { role = "branch", url = "https://cad.onshape.com/documents/o" }\n', "role must be"],
        ['documents.other = { role = "frontend", url = "https://cad.onshape.com/documents/o/v/v" }\n', "url must be its url"],
        ['documents.other = { role = "frontend", url = "https://cad.onshape.com/documents/o", key = "K" }\n', "unknown keys: key"],
        ['frontend = "backend"\n', "backend is a backend document, not a frontend document"],
        ['backend = "nowhere"\n', "backend must name a backend document"]
    ])("documents are checked (%s)", async (documents, error) => {
        let contents = config(false, documents);
        if (documents.startsWith("backend =")) contents = contents.replace('backend = "backend"\n', "");
        fs.writeFileSync(`${repo}/fs.toml`, contents);
        expect(await run(onshape, "status")).toBe(2);
        expect(capsys.readouterr().err).toContain(error);
    });

    it("the backend names its workspace", async () => {
        fs.writeFileSync(`${repo}/fs.toml`, 'documents.backend = { role = "backend", url = "https://cad.onshape.com/documents/back" }\n');
        expect(await run(onshape, "status")).toBe(2);
        expect(capsys.readouterr().err).toContain("must name its workspace");
    });
});

// Part sets

function withPartSet(frontend = true): void {
    appendConfig(
        `\n[documents.parts-frontend]\nrole = "frontend"\nurl = "https://cad.onshape.com/documents/${PART_FRONTEND}"\n` +
            '\n[parts.parts]\ntitle = "Parts"\nfolder = "Parts"\n' +
            (frontend ? 'frontend = "parts-frontend"\n' : "")
    );
}

const CONFIGURED_STUDIOS = pathToFileURL(path.resolve(import.meta.dirname, "../src/cli/configured-studios.ts")).href;

// A definition configuring a Part Studio of a part set's feature, as fastenerTables.ts does
const PART_TABLES = `import { ConfiguredStudio, Input, Option } from "${CONFIGURED_STUDIOS}";

export const CONTENTS = [];
export const STUDIOS = {
    "screw": new ConfiguredStudio({
        name: "screw",
        feature: "partScrew",
        inputs: [new Input({ id: "size", name: "Size", parameter: "size", options: [new Option({ id: "A", name: "A", value: "A" })], enumName: "Size" })]
    })
};
export const EXPORTS = {
    "parts.gen.json": '{"studios": {"screw": {"name": "Screw", "feature": "partScrew", "mateConnector": "mc", "location": null, "records": [{"values": {"size": "A"}, "name": "A"}]}}, "sizes": [{"id": "A"}]}\\n'
};
`;
const PART_MAKER = "FeatureScript 1;\nexport const partScrew = defineFeature(function(context, id, definition) {});\n";

async function partSet(frontend = true): Promise<string> {
    withPartSet(frontend);
    const elementId = onshape.add("partMaker.fs", PART_MAKER, { folders: ["Parts"], features: ["Screw"] });
    await run(onshape, "pull");
    write("Parts/partTables.ts", PART_TABLES);
    return elementId;
}

/**
 * Two part sets sharing a folder and its FeatureScript, as FRC's and FTC's fasteners do, each released into a
 * frontend document of its own.
 */
async function twoPartSets(): Promise<string> {
    const elementId = await partSet();
    write("Parts/otherTables.ts", PART_TABLES.replaceAll('"screw"', '"bolt"').replace("export const CONTENTS = [];\n", ""));
    const contents = read(`${repo}/fs.toml`).replace('folder = "Parts"\n', 'folder = "Parts"\ndefinition = "partTables.ts"\n');
    fs.writeFileSync(
        `${repo}/fs.toml`,
        contents +
            `\n[documents.others-frontend]\nrole = "frontend"\nurl = "https://cad.onshape.com/documents/${OTHER_FRONTEND}"\n` +
            '\n[parts.others]\ntitle = "Others"\nfolder = "Parts"\ndefinition = "otherTables.ts"\nfrontend = "others-frontend"\n'
    );
    return elementId;
}

describe("part sets", () => {
    it("a part set is built in the backend as test part studios", async () => {
        const elementId = await partSet();

        expect(await run(onshape, "build", "parts", "-y")).toBe(0);
        expect(onshape.builds).toEqual([["back", "screw", elementId, onshape.studios().get(elementId)!.mv]]);
        expect([...onshape.partStudiosOf("back", "bw").keys()]).toEqual(["Screw (TEST)"]);
        expect(capsys.readouterr().out).toContain("Screw (TEST) (created, OK): https://cad.onshape.com/documents/back/w/bw/e/");
        // Nothing recorded, and nothing versioned
        expect(fs.existsSync(local("Parts/partTables.studios.json"))).toBe(false);
        expect(onshape.versionsByDocument.size).toBe(0);
    });

    it("a part set is built in another backend from its featurescript pushed there", async () => {
        await partSet();
        withOtherBackends();
        const backend = structuredClone(onshape.studios());

        expect(await run(onshape, "build", "parts", "--to", "enterprise", "-y")).toBe(0);
        const target = [ENTERPRISE_DOCUMENT, "2".repeat(24)] as const;
        const copies = [...onshape.studios(...target)];
        expect(copies.length).toBe(1);
        const [copied, studio] = copies[0]!;
        expect(studio.name).toBe("partMaker.fs");
        expect(onshape.builds).toEqual([[ENTERPRISE_DOCUMENT, "screw", copied, studio.mv]]);
        expect([...onshape.partStudiosOf(...target).keys()]).toEqual(["Screw (TEST)"]);
        expect(capsys.readouterr().out).toContain(`https://frcdesign.onshape.com/documents/${ENTERPRISE_DOCUMENT}/w/${"2".repeat(24)}/e/`);
        expect(onshape.studios()).toEqual(backend);
        expect(await run(onshape, "build", "parts", "--to", "parts-frontend", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain("not a backend document");
    });

    it("a part set's configurations are diagnosed", async () => {
        await partSet();
        withOtherBackends();
        expect(await run(onshape, "build", "parts", "--diagnose", "-y")).toBe(0);
        expect(await run(onshape, "build", "parts", "--diagnose", "--to", "enterprise", "-y")).toBe(0);
        expect(onshape.diagnoses).toEqual([
            ["back", "screw", "Screw (TEST)"],
            [ENTERPRISE_DOCUMENT, "screw", "Screw (TEST)"]
        ]);
        expect(capsys.readouterr().out).toContain("  accepted no conditions");
        expect(onshape.builds).toEqual([]);
    });

    it("part sets are released into their own frontends", async () => {
        await twoPartSets();

        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(await run(onshape, "release", "others", "--minor", "-y")).toBe(0);
        expect(versionNames("back")).toEqual(["Parts - v0.1.0", "Others - v0.1.0"]);
        expect([...onshape.partStudiosOf(PART_FRONTEND, "lw").keys()]).toEqual(["Screw"]);
        expect([...onshape.partStudiosOf(OTHER_FRONTEND, "lw").keys()]).toEqual(["Bolt"]);
        expect(JSON.parse(read(local("Parts/partTables.studios.json"))).documentId).toBe(PART_FRONTEND);
        expect(JSON.parse(read(local("Parts/otherTables.studios.json"))).documentId).toBe(OTHER_FRONTEND);
    });

    /** Moves the part set to another frontend, as fs.toml would. */
    const moveParts = () =>
        fs.writeFileSync(
            `${repo}/fs.toml`,
            read(`${repo}/fs.toml`).replace('frontend = "parts-frontend"', 'frontend = "moved-frontend"') +
                `\n[documents.moved-frontend]\nrole = "frontend"\nurl = "https://cad.onshape.com/documents/${OTHER_FRONTEND}"\n`
        );
    const tabNames = async (document: string) =>
        (await onshape.frontendTabs(new InstancePath(document, "lw"))).map(({ name }) => name).sort();

    it("a part set that moves takes tabs no version holds out of its old frontend", async () => {
        await partSet();
        await run(onshape, "release", "parts", "--minor", "-y");
        onshape.addPartStudio("Made by hand", [], PART_FRONTEND, "lw");
        moveParts();
        capsys.readouterr();

        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(capsys.readouterr().out).toContain("Delete the tabs it no longer uses");
        expect(await tabNames(PART_FRONTEND)).toEqual(["Made by hand"]);
        expect(await tabNames(OTHER_FRONTEND)).toEqual(["Screw", "partMaker.fs"]);
        expect([...onshape.partStudiosOf("back", "bw").keys()]).toEqual(["Screw (Parts)"]);
    });

    it("a part set that moves deprecates the tabs its old frontend's versions hold", async () => {
        await partSet();
        await run(onshape, "release", "parts", "--minor", "--hard", "-y");
        moveParts();

        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(await tabNames(PART_FRONTEND)).toEqual(["DEPRECATED Screw", "DEPRECATED partMaker.fs"]);
        expect(capsys.readouterr().out).toContain("Version the frontend document (parts-frontend)");
    });

    it("a part set of a raised edition is released into new tabs, its old ones kept as they were", async () => {
        await partSet();
        const raise = () =>
            fs.writeFileSync(`${repo}/fs.toml`, read(`${repo}/fs.toml`).replace('folder = "Parts"\n', 'folder = "Parts"\nedition = 2\n'));
        const recorded = () => JSON.parse(read(local("Parts/partTables.studios.json")));
        await run(onshape, "release", "parts", "--minor", "--hard", "-y");
        const old = recorded().elements.screw;
        const [oldStudio, { code }] = [...onshape.studios(PART_FRONTEND, "lw")][0]!;
        raise();
        const refused = vi.spyOn(onshape, "rename").mockRejectedValueOnce(new Error("no editable Name property"));
        await expect(run(onshape, "release", "parts", "--minor", "-y")).rejects.toThrow("no editable Name");
        expect(versionNames("back")).toEqual(["Parts - v0.1.0"]);
        refused.mockRestore();
        capsys.readouterr();

        // Onshape's listing lags behind the rename at first
        const list = onshape.listStudios.bind(onshape);
        const renames = vi.spyOn(onshape, "rename");
        let lags = 2;
        const listing = vi.spyOn(onshape, "listStudios").mockImplementation(async (instance) => {
            const studios = await list(instance);
            if (instance.documentId !== PART_FRONTEND || !renames.mock.calls.length || lags-- <= 0) return studios;
            return studios.map((each) => new RemoteStudio(each.elementId, each.name.replace("DEPRECATED ", ""), each.microversionId));
        });
        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(lags).toBeLessThan(0);
        listing.mockRestore();
        renames.mockRestore();
        expect(capsys.readouterr().out).toContain("and leave them as they are");
        const tabs = ["DEPRECATED Screw", "DEPRECATED partMaker.fs", "Screw", "partMaker.fs"];
        expect(await tabNames(PART_FRONTEND)).toEqual(tabs);
        expect(onshape.studios(PART_FRONTEND, "lw").get(oldStudio)).toMatchObject({ name: "DEPRECATED partMaker.fs", code });
        expect(recorded()).toMatchObject({ edition: 2, former: { screw: [old] } });
        expect(recorded().elements.screw).not.toBe(old);

        // The next release stays in the new tabs
        const cut = recorded();
        const stale = vi.spyOn(onshape, "listStudios").mockImplementation(async (instance) =>
            (await list(instance)).map((each) => new RemoteStudio(each.elementId, each.name.replace("DEPRECATED ", ""), each.microversionId))
        );
        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        stale.mockRestore();
        expect(onshape.studios(PART_FRONTEND, "lw").get(oldStudio)!.code).toBe(code);
        expect(await tabNames(PART_FRONTEND)).toEqual(tabs);
        expect(recorded()).toEqual(cut);
    });

    it("a release removes the tabs of a studio its set dropped, but not one another set took", async () => {
        await twoPartSets();
        const both = PART_TABLES.replace("export const STUDIOS = {", "const OLD = {").replace(
            "export const EXPORTS",
            'export const STUDIOS = { ...OLD, washer: OLD.screw.replace({ name: "washer" }), nut: OLD.screw.replace({ name: "nut" }) };\nexport const EXPORTS'
        );
        const manifest = '"screw": {"name": "Screw"';
        const entry = (name: string) => both.slice(both.indexOf(manifest), both.indexOf('}, "sizes"')).replaceAll('"screw"', `"${name}"`);
        write("Parts/partTables.ts", both.replace(manifest, `${entry("washer")}, ${entry("nut")}, ${manifest}`));
        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(await tabNames(PART_FRONTEND)).toEqual(["Nut", "Screw", "Washer", "partMaker.fs"]);

        const recorded = JSON.parse(read(local("Parts/partTables.studios.json")));
        write(
            "Parts/otherTables.studios.json",
            JSON.stringify({ documentId: PART_FRONTEND, elements: { nut: recorded.elements.nut } })
        );
        write("Parts/partTables.ts", PART_TABLES);
        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(await tabNames(PART_FRONTEND)).toEqual(["Nut", "Screw", "partMaker.fs"]);
        expect([...onshape.partStudiosOf("back", "bw").keys()]).toEqual(["Screw (Parts)"]);
    });

    it("a part set is built only once pushed", async () => {
        await partSet();
        write("Parts/partMaker.fs", PART_MAKER + "// edited\n");

        expect(await run(onshape, "build", "parts", "-y")).not.toBe(0);
        expect(capsys.readouterr().err).toContain("Parts/partMaker.fs isn't in sync with the backend document");
        expect(onshape.builds).toEqual([]);
    });

    it("a part set builds after onshape changes its featurescript's import versions", async () => {
        const elementId = await partSet();
        git(repo, "init", "-q");
        commitAll("Start");
        const utils = onshape.add("utils.fs", "utils", { folders: ["Parts"] });
        onshape.edit(elementId, `import(path : "${utils}", version : "${OLD}");\n` + PART_MAKER);
        await synced();
        onshape.edit(elementId, `import(path : "${utils}", version : "${NEW}");\n` + PART_MAKER);

        expect(await run(onshape, "build", "parts", "-y")).toBe(0);
        expect(read(local("Parts/partMaker.fs"))).toBe('import(path : "Parts/utils.fs", version : "");\n' + PART_MAKER);
        onshape.calls.clear();
        await run(onshape, "status");
        expect(onshape.calls.has("pull")).toBe(false);
    });

    it("a part set release waits for its new frontend tab to list", async () => {
        await partSet();
        onshape.listingLag = 2;

        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect([...onshape.partStudiosOf(PART_FRONTEND, "lw").keys()]).toEqual(["Screw"]);
    });

    it("a part set release pushes its featurescript over onshape", async () => {
        await partSet();
        write("Parts/partMaker.fs", PART_MAKER + "// edited\n");

        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(onshape.code("partMaker.fs").endsWith("// edited\n")).toBe(true);
        expect(versionNames("back")).toEqual(["Parts - v0.1.0"]);
    });

    it("a part set is released into its frontend document", async () => {
        gitRepo();
        const elementId = await partSet();
        commitAll("Parts");
        const head = gitOutput(repo, "rev-parse", "HEAD").trim();
        oldPartFiles();

        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);

        const backendVersions = onshape.versionsByDocument.get("back")!;
        expect(backendVersions.length).toBe(1);
        const backendVersion = backendVersions[0]!;
        expect(backendVersion.name).toBe("Parts - v0.1.0");
        const frontendStudio = [...onshape.studios(PART_FRONTEND, "lw")].find(([, studio]) => studio.name === "partMaker.fs")![0];
        expect(onshape.code("partMaker.fs", PART_FRONTEND, "lw")).toContain(`"back/${backendVersion.id}/${elementId}"`);
        // First in the backend, named for the set, so its version holds them; then in the frontend, from the frontend
        // document's own studio as pushed
        expect(onshape.builds).toEqual([
            ["back", "screw", elementId, onshape.studios().get(elementId)!.mv],
            [PART_FRONTEND, "screw", frontendStudio, onshape.studios(PART_FRONTEND, "lw").get(frontendStudio)!.mv]
        ]);
        const backendScrew = onshape.partStudiosOf("back", "bw").get("Screw (Parts)")!;
        expect(onshape.partStudiosOf("back", backendVersion.id).get("Screw (Parts)")).toBe(backendScrew);
        // The frontend is left for its owner to version
        expect(onshape.versionsByDocument.has(PART_FRONTEND)).toBe(false);
        const screw = onshape.partStudiosOf(PART_FRONTEND, "lw").get("Screw")!;
        expect(JSON.parse(read(local("Parts/partTables.studios.json")))).toEqual({
            documentId: PART_FRONTEND,
            elements: { screw },
            backend: { documentId: "back", elements: { screw: backendScrew } }
        });
        const out = capsys.readouterr().out;
        expect(out).toContain("  1. Build Screw (Parts) in the backend document");
        expect(out).toContain(
            "  4. Build Screw in the frontend document (parts-frontend), and delete its old manifest and render source there"
        );
        expect(out).toContain("  6. Write its release record to .fs-releases/");
        expect(out).not.toContain("Create version Parts - v0.1.0 in the frontend document");
        expect(onshape.versionsByDocument.has("front")).toBe(false);
        // The app reads the record alone, so the files it read before are deleted
        expect([...onshape.filesOf(PART_FRONTEND, "lw").values()]).toEqual([]);
        const records = [{ values: { size: "A" }, name: "A" }];
        // Staging's record, inserting from the backend's version
        expect(record("staging", "parts", "parts")).toEqual({
            schemaVersion: 1,
            commit: head,
            releasedAt: VERSION_CREATED_AT,
            kind: "parts",
            track: "released",
            version: "0.1.0",
            source: { documentId: "back", versionId: backendVersion.id },
            set: "parts",
            partFiles: "parts/v0.1.0",
            frontend: PART_FRONTEND,
            studios: {
                screw: {
                    name: "Screw",
                    feature: "partScrew",
                    mateConnector: "mc",
                    frontendElementId: screw,
                    elementId: backendScrew,
                    microversionId: onshape.partStudioMvs.get(backendScrew),
                    featureId: "F" + backendScrew,
                    configuration: onshape.configurations.get(backendScrew),
                    records
                }
            },
            catalog: { sizes: [{ id: "A" }] },
            renderSource: { release: "parts/v0.1.0", codeDir: "featurescripts", stdDir: "fs/std", files: {}, studios: {} }
        });
        expect(fs.existsSync(`${repo}/.fs-releases/production`)).toBe(false);

        // The next is numbered from the backend's versions
        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(versionNames("back")).toEqual(["Parts - v0.1.0", "Parts - v0.2.0"]);
        expect(onshape.versionsByDocument.has(PART_FRONTEND)).toBe(false);
    });

    it("a part set release flags a tab named otherwise", async () => {
        await partSet();
        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        const screw = onshape.partStudiosOf(PART_FRONTEND, "lw").get("Screw");
        write("Parts/partTables.ts", PART_TABLES.replace('enumName: "Size" })]', 'enumName: "Size" })], tab: "Bolt"'));

        // Found where it's recorded, and left named as it is
        expect(await run(onshape, "release", "parts", "--patch", "-y")).toBe(0);
        expect(Object.fromEntries(onshape.partStudiosOf(PART_FRONTEND, "lw"))).toEqual({ Screw: screw });
        expect(capsys.readouterr().out).toContain("Bolt is built in the tab named Screw: FRCDesignApp shows Bolt");
    });

    it("a hard part set release versions its frontend", async () => {
        gitRepo();
        await partSet();
        git(repo, "add", "-A");
        git(repo, "commit", "-qm", "Parts");

        expect(await run(onshape, "release", "parts", "--minor", "--hard", "-y")).toBe(0);
        expect(versionNames(PART_FRONTEND)).toEqual(["Parts - v0.1.0"]);
        expect(capsys.readouterr().out).toContain("Hard release of the parts part set");
    });

    it("a soft part set release is published later", async () => {
        gitRepo();
        await twoPartSets();
        git(repo, "add", "-A");
        git(repo, "commit", "-qm", "Parts");

        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        expect(capsys.readouterr().out).toContain("It's a soft release");
        expect(await run(onshape, "release", "others", "--minor", "-y")).toBe(0);
        expect(onshape.versionsByDocument.has(PART_FRONTEND)).toBe(false);
        // Each in its own frontend, and just the ones named
        expect(await run(onshape, "publish", "parts", "-y")).toBe(0);
        expect(versionNames(PART_FRONTEND)).toEqual(["Parts - v0.1.0"]);
        expect(onshape.versionsByDocument.has(OTHER_FRONTEND)).toBe(false);
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(versionNames(OTHER_FRONTEND)).toEqual(["Others - v0.1.0"]);
    });

    it("a part set without a frontend isn't released", async () => {
        await partSet(false);
        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain("has no frontend document yet");
        expect(onshape.versionsByDocument.size).toBe(0);
    });

    it("a part set release stops at a part studio that fails to regenerate", async () => {
        await partSet();
        onshape.buildStatus = "ERROR";

        expect(await run(onshape, "release", "parts", "--minor", "-y")).not.toBe(0);
        // In the backend, before it's versioned
        expect(capsys.readouterr().err).toContain("Screw (Parts)'s partScrew fails to regenerate in its default configuration");
        expect(onshape.versionsByDocument.size).toBe(0);
        expect(fs.existsSync(local("Parts/partTables.studios.json"))).toBe(false);
    });

    it("a part set's featurescript is released with its part set", async () => {
        await twoPartSets();
        expect(await run(onshape, "release", "partMaker", "--minor", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain("release the part set (parts, others) instead");
        expect(onshape.versionsByDocument.size).toBe(0);
        expect(writes()).toBe(0);
    });

});

describe("publishing", () => {
    it("publish leaves out part set releases", async () => {
        withPartSet();
        onshape.versionsByDocument.set("back", [
            new Version("1", "Robot frame - v1.0.0"),
            new Version("2", "Parts - v0.1.0"),
            new Version("3", "Robot frame - v1.1.0")
        ]);
        onshape.versionsByDocument.set("front", [new Version("9", "Robot frame - v1.0.0")]);
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot frame - v1.0.0", "Robot frame - v1.1.0"]);
    });

    it("publish", async () => {
        onshape.versionsByDocument.set("back", [
            new Version("1", "Robot frame - v1.0.0"),
            new Version("2", "Unrelated version"),
            new Version("3", "Robot frame - v1.1.0", "Things"),
            new Version("4", "Robot bore - v0.1.0")
        ]);
        onshape.versionsByDocument.set("front", [new Version("9", "Robot frame - v1.0.0")]);
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot frame - v1.0.0", "Robot frame - v1.1.0", "Robot bore - v0.1.0"]);
        expect(onshape.versionsByDocument.get("front")![1]!.description).toBe("Things");
    });

    it("publish finds releases older than another feature's published one", async () => {
        // Robot frame released soft twice, then Robot bore released hard
        onshape.versionsByDocument.set("back", [
            new Version("1", "Robot frame - v1.0.0"),
            new Version("2", "Robot bore - v0.1.0"),
            new Version("3", "Robot frame - v1.1.0"),
            new Version("4", "Robot frame - v1.1.1"),
            new Version("5", "Robot bore - v0.1.1")
        ]);
        onshape.versionsByDocument.set("front", [new Version("8", "Robot frame - v1.0.0"), new Version("9", "Robot bore - v0.1.1")]);
        expect(await run(onshape, "publish", "-y")).toBe(0);
        // Only the newest: a version of v1.1.0 made now would import v1.1.1
        expect(versionNames("front")).toEqual(["Robot frame - v1.0.0", "Robot bore - v0.1.1", "Robot frame - v1.1.1"]);
    });

    it("publish publishes a deprecation rather than the releases before it", async () => {
        onshape.versionsByDocument.set("back", [
            new Version("1", "Robot bore - v0.1.0"),
            new Version("2", "Robot bore - v0.2.0"),
            new Version("3", "DEPRECATED Robot bore", "Use Robot hole")
        ]);
        onshape.versionsByDocument.set("front", [new Version("9", "Robot bore - v0.1.0")]);
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot bore - v0.1.0", "DEPRECATED Robot bore"]);
        expect(onshape.versionsByDocument.get("front")![1]!.description).toBe("Use Robot hole");
        // Published once
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(onshape.versionsByDocument.get("front")!.length).toBe(2);
    });

    it("publish some features", async () => {
        onshape.versionsByDocument.set("back", [new Version("1", "Robot frame - v1.0.0"), new Version("2", "Robot bore - v0.1.0")]);
        onshape.versionsByDocument.set("front", []);
        expect(await run(onshape, "publish", "robotFrame", "-y")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot frame - v1.0.0"]);
        expect(await run(onshape, "publish", "Robot bore", "-y")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot frame - v1.0.0", "Robot bore - v0.1.0"]);
    });
});

// Tagging releases in git

function gitRepo(): void {
    git(repo, "init", "-q");
    git(repo, "config", "user.name", "t");
    git(repo, "config", "user.email", "t@t");
    writeText(`${repo}/.gitignore`, ".fs-cache.json\n");
}

describe("soft and hard releases", () => {
    it("a soft release says publishing makes it hard", async () => {
        await releasedFrame();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(capsys.readouterr().out).toContain("`fs publish` on the publish branch versions the frontend for it");
        expect(onshape.versionsByDocument.has("front")).toBe(false);
    });

    it("a first release is soft", async () => {
        await releasedFrame();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y", "--hard")).toBe(2);
        expect(capsys.readouterr().err).toContain("never been released");
        // Nothing made
        expect(onshape.versionsByDocument.has("back")).toBe(false);
        // Released, and then a later one can be
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(await run(onshape, "release", "robotFrame", "--patch", "-y", "--hard")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot frame - v0.1.1"]);
    });

    it("publish holds back a release whose example is empty", async () => {
        await appFrame();
        onshape.versionsByDocument.set("back", [new Version("1", "Robot bore - v0.1.0")]);
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(await run(onshape, "publish", "-y")).toBe(1);
        expect(capsys.readouterr().out).toContain("Held back, as their examples in the frontend are empty");
        // Robot bore isn't synced with a file, so its example goes unchecked
        expect(versionNames("front")).toEqual(["Robot bore - v0.1.0"]);
        onshape.model();
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot bore - v0.1.0", "Robot frame - v0.1.0"]);
    });

    it("publish makes only each feature's newest release", async () => {
        gitRepo();
        await releasedFrame();
        git(repo, "add", "-A");
        git(repo, "commit", "-qm", "Frame");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(await run(onshape, "release", "robotFrame", "--patch", "-y")).toBe(0);
        onshape.model();
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot frame - v0.1.1"]);
    });

    it("changes diffs against the publish branch", async () => {
        gitRepo();
        await releasedFrame();
        appendConfig('publish_branch = "prod"\n');
        git(repo, "add", "-A");
        git(repo, "commit", "-qm", "Frame");
        git(repo, "branch", "prod");
        writeText(local("Robot/robotFrame.fs"), "frame 2\n");
        capsys.readouterr();
        const before = [onshape.calls.get("pull"), onshape.calls.get("versions")];
        expect(await run(onshape, "changes", "robotFrame")).toBe(0);
        const out = capsys.readouterr().out;
        expect(out).toContain("Changes since prod:");
        expect(out).toContain("-frame");
        expect(out).toContain("+frame 2");
        // From git, not Onshape
        expect([onshape.calls.get("pull"), onshape.calls.get("versions")]).toEqual(before);
    });
});

// Renaming with fs mv

describe("fs mv", () => {
    it("mv follows files and imports by path", async () => {
        const utils = onshape.add("utils.fs", "u");
        onshape.add("feature.fs", 'import(path : "core/old.fs", version : "");');
        await run(onshape, "pull");
        write("uses.fs", 'import(path : "utils.fs", version : "");\nimport(path : "onshape/std/common.fs", version : "1");');

        expect(await main(["mv", "featurescripts/utils.fs", "featurescripts/core/new.fs"])).toBe(0);
        expect(read(local("core/new.fs"))).toBe("u");
        expect(fs.existsSync(local("utils.fs"))).toBe(false);
        expect(studioFiles()[utils]).toBe("core/new.fs");
        expect(read(local("uses.fs")).startsWith('import(path : "core/new.fs", version : "");')).toBe(true);
        expect(read(local("uses.fs"))).toContain("onshape/std/common.fs");

        // The tab is kept
        expect(await run(onshape, "push", "--yes")).toBe(0);
        expect(onshape.names()).toEqual(["feature.fs", "uses.fs", "utils.fs"]);
    });

    it("mv moves folders", async () => {
        const utils = onshape.add("utils.fs", "u", { folders: ["Core"] });
        await run(onshape, "pull");
        expect(await main(["mv", "featurescripts/Core", "featurescripts/Shared"])).toBe(0);
        expect(studioFiles()[utils]).toBe("Shared/utils.fs");
        expect(read(local("Shared/utils.fs"))).toBe("u");
    });
});

// Released FeatureScripts

describe("released featurescripts", () => {
    it("release marks released", async () => {
        const elementId = await releasedFrame();
        expect(releasedIds()).toEqual([]);
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(releasedIds()).toEqual([elementId]);
    });

    it("push keeps released tabs of deleted files", async () => {
        const elementId = await releasedFrame();
        expect(await main(["mark-released", "robotFrame"])).toBe(0);
        git(repo, "init", "-q");
        git(repo, "add", "-A");
        git(repo, "commit", "-qm", "Start");
        fs.unlinkSync(local("Robot/robotFrame.fs"));
        capsys.readouterr();
        expect(await run(onshape, "push", "--yes")).toBe(1);
        expect(capsys.readouterr().out).toContain("it's released");
        expect(onshape.studios().has(elementId)).toBe(true);
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("released");
    });

    it("push doesn't recreate released tabs", async () => {
        const elementId = await releasedFrame();
        expect(await main(["mark-released", "featurescripts/Robot/robotFrame.fs"])).toBe(0);
        await onshape.delete(urlToInstancePath(BACKEND), elementId);
        capsys.readouterr();
        expect(await run(onshape, "push")).toBe(1);
        expect(capsys.readouterr().out.toLowerCase()).toContain("restore the tab from the document's history");
        expect(onshape.names()).toEqual([]);
        // Still recorded, so the next push doesn't recreate it either
        expect(studioFiles()[elementId]).toBe("Robot/robotFrame.fs");
        expect(await run(onshape, "push")).toBe(1);

        expect(await main(["mark-released", "robotFrame", "--remove"])).toBe(0);
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.names()).toEqual(["robotFrame.fs"]);
    });

    it("mark-released lists, marks and unmarks", async () => {
        const frame = await releasedFrame();
        onshape.add("robotBore.fs", "bore");
        await run(onshape, "pull");
        capsys.readouterr();
        expect(await main(["mark-released"])).toBe(0);
        expect(capsys.readouterr().out).toContain("Nothing is released");

        const calls = onshape.calls.total();
        expect(await main(["mark-released", "robotFrame", "robotBore"])).toBe(0);
        expect(await main(["mark-released", "robotBore", "--remove"])).toBe(0);
        expect(onshape.calls.total()).toBe(calls);
        expect(releasedIds()).toEqual([frame]);
        capsys.readouterr();
        expect(await main(["mark-released"])).toBe(0);
        expect(capsys.readouterr().out).toBe("Robot/robotFrame.fs\n");
        expect(await main(["mark-released", "nothing"])).toBe(2);
    });

    it("mv keeps released", async () => {
        const elementId = await releasedFrame();
        await main(["mark-released", "robotFrame"]);
        expect(await main(["mv", "featurescripts/Robot/robotFrame.fs", "featurescripts/frame.fs"])).toBe(0);
        expect(releasedIds()).toEqual([elementId]);
        expect(studioFiles()[elementId]).toBe("frame.fs");
    });
});

// Matching tabs with files by hand

describe("matching tabs with files", () => {
    it("tabs lists what isn't paired", async () => {
        onshape.add("frame.fs", "frame");
        onshape.add("gone.fs", "gone");
        const released = onshape.add("robotFrame.fs", "rf");
        await run(onshape, "pull");
        await main(["mark-released", "robotFrame"]);
        onshape.add("remoteOnly.fs", "r");
        await main(["mv", "featurescripts/frame.fs", "featurescripts/tube.fs"]);
        await main(["mv", "featurescripts/robotFrame.fs", "featurescripts/robotTube.fs"]);
        fs.unlinkSync(local("gone.fs"));
        write("new.fs", "new");
        capsys.readouterr();
        const listings = onshape.calls.get("list_studios");
        expect(await run(onshape, "tabs")).toBe(0);
        expect(onshape.calls.get("list_studios") - listings).toBe(1);
        let out = capsys.readouterr().out;
        expect(out).toContain("Tabs only in Onshape");
        expect(out).toContain("remoteOnly.fs  (");
        expect(out).toContain("Tabs whose files were deleted");
        expect(out).toContain("was gone.fs");
        expect(out).toContain("Files not in Onshape");
        expect(out).toContain("  new.fs");
        expect(out).toContain("  tube.fs  (tab frame.fs)");
        expect(out).toContain("  robotTube.fs  (tab robotFrame.fs)  [released]");

        expect(await run(onshape, "tabs", "--rename", "--yes")).toBe(0);
        out = capsys.readouterr().out;
        expect(out).toContain("Not renaming robotFrame.fs: it's released");
        expect(onshape.names()).toEqual(["gone.fs", "remoteOnly.fs", "robotFrame.fs", "tube.fs"]);
        expect(onshape.studios().get(released)!.name).toBe("robotFrame.fs");
        expect(await run(onshape, "tabs")).toBe(0);
        expect(capsys.readouterr().out).not.toContain("tube.fs");
    });

    it("link pairs a file with a tab", async () => {
        const tab = onshape.add("frame.fs", "same");
        write("tube.fs", "same");
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("only in Onshape");

        expect(await run(onshape, "link", "featurescripts/tube.fs", "frame.fs")).toBe(0);
        expect(studioFiles()[tab]).toBe("tube.fs");
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("everything in sync");
        // Pushing doesn't create a tab for the file
        expect(await run(onshape, "push")).toBe(0);
        expect(onshape.names()).toEqual(["frame.fs"]);

        // Relinking the file moves it to the other tab
        const other = onshape.add("other.fs", "o");
        expect(await run(onshape, "link", "featurescripts/tube.fs", other)).toBe(0);
        expect(studioFiles()).toEqual({ [other]: "tube.fs" });
        expect(capsys.readouterr().out).toContain("no longer synced with the frame.fs tab");

        expect(await run(onshape, "link", "featurescripts/tube.fs", "missing")).toBe(2);
        expect(await run(onshape, "link", "elsewhere/tube.fs", "frame.fs")).toBe(2);
    });
});

// Deprecating

const FEATURE = 'annotation { "Feature Type Name" : "Robot frame" }\nexport const robotFrame = defineFeature();\n';

async function deprecatableFrame(): Promise<string> {
    const elementId = onshape.add("robotFrame.fs", FEATURE, { features: ["Robot frame"] });
    onshape.addPartStudio("Robot frame");
    onshape.model();
    await run(onshape, "pull");
    expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
    expect(await run(onshape, "publish", "-y")).toBe(0);
    return elementId;
}

describe("deprecating", () => {
    it("deprecate", async () => {
        const elementId = await deprecatableFrame();
        const frontendId = [...onshape.studios("front", "fw").keys()][0]!;
        expect(await run(onshape, "deprecate", "robotFrame", "-y", "--hard", "-d", "Use robot tube")).toBe(0);

        const version = onshape.versionsByDocument.get("back")!.at(-1)!;
        expect(version.name).toBe("DEPRECATED Robot frame");
        const deprecated = onshape.studios("back", version.id).get(elementId)!;
        expect(deprecated.code).toContain('"Feature Type Name" : "DEPRECATED Robot frame"');
        // The frontend studio is kept (with its id), renamed, and imports the deprecated version
        const frontend = onshape.studios("front", "fw");
        expect([...frontend.keys()]).toEqual([frontendId]);
        expect(frontend.get(frontendId)!.name).toBe("DEPRECATED robotFrame.fs");
        expect(frontend.get(frontendId)!.code).toContain(`"back/${version.id}/${elementId}", version : "${deprecated.mv}"`);
        expect(versionNames("front")).toEqual(["Robot frame - v0.1.0", "DEPRECATED Robot frame"]);
        // Then it's gone from the backend
        expect(onshape.names()).toEqual([]);
        expect(fs.existsSync(local("robotFrame.fs"))).toBe(false);
        expect(releasedIds()).toEqual([]);
        expect(studioFiles()).toEqual({});
    });

    it("deprecate checks first", async () => {
        onshape.add("robotFrame.fs", FEATURE, { features: ["Robot frame"] });
        await run(onshape, "pull");
        expect(await run(onshape, "deprecate", "robotFrame", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain("isn't released");

        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        write("uses.fs", `import(path : "${[...onshape.studios().keys()][0]}", version : "");`);
        await run(onshape, "push");
        expect(await run(onshape, "deprecate", "robotFrame", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain("is imported by uses.fs");

        const versions = onshape.versionsByDocument.get("back")!.length;
        expect(await run(onshape, "deprecate", "robotFrame", "--dry-run", "--keep-backend")).toBe(0);
        const out = capsys.readouterr().out;
        expect(out).toContain("Rename it DEPRECATED robotFrame.fs");
        expect(out).toContain("Rename its tab in the backend document DEPRECATED robotFrame.fs");
        expect(out).toContain("By hand: rename any folders");
        expect(out).not.toContain("Delete its tab");
        expect(onshape.versionsByDocument.get("back")!.length).toBe(versions);
    });
});

// COTS research

it("cots ranks parts and shows options", async () => {
    const responses: Record<string, unknown> = {
        "/library-version/library/frc-design-lib": { version: 3 },
        "/library-data/library/frc-design-lib": {
            groups: { g: { name: "Extrusions & Shafts" } },
            insertables: {
                a: { id: "a", elementId: "ea", groupId: "g", name: "Hex Shaft (WCP)", vendors: ["WCP"] },
                b: { id: "b", elementId: "eb", groupId: "g", name: "Hex Shaft (REV)", vendors: ["REV"] },
                c: { id: "c", elementId: "ec", groupId: "g", name: "Box Tube", vendors: [] }
            }
        },
        "/analytics/parts/library/frc-design-lib": [
            { path: { elementId: "ea" }, useCount: 800 },
            { path: { elementId: "eb" }, useCount: 300 }
        ],
        "/analytics/insertable/library/frc-design-lib/element/ea": {
            parameters: [
                {
                    name: "Type",
                    type: "enum",
                    path: [],
                    total: 3,
                    values: [
                        { label: '1/2" Hex', count: 1 },
                        { label: '1/2" Rounded Hex', count: 2 }
                    ]
                },
                { name: "Length", type: "quantity" }
            ]
        },
        "/configuration/insertable/a": {
            parameters: [{ id: "List_a", name: "Type", options: [{ id: "Rounded", name: '1/2" Rounded Hex' }] }],
            records: [
                { partNumber: "WCP-0913", name: '1/2" Hex', url: "u", configurationKey: "" },
                { partNumber: "WCP-0914", name: '1/2" Rounded Hex', url: "u", configurationKey: "List_a=Rounded" }
            ]
        }
    };
    const paths: string[] = [];
    const session = {
        async get(url: string) {
            const apiPath = url.replace("https://app.frcdesign.org/api", "");
            paths.push(apiPath);
            return { status: apiPath in responses ? 200 : 404, text: "", json: () => structuredClone(responses[apiPath]) };
        }
    };
    const library = new FrcDesign("frc", 365, session);
    const parts = find(await library.parts(), "hex shaft");
    expect(parts.map((part) => [part.name, part.uses])).toEqual([
        ["Hex Shaft (WCP)", 800],
        ["Hex Shaft (REV)", 300]
    ]);
    expect(await library.options(parts[0]!)).toEqual(['Type (3): 1/2" Rounded Hex = 2, 1/2" Hex = 1', "Length (quantity)"]);
    const records = await library.records(parts[0]!);
    expect(records.map((record) => [record.partNumber, record.options])).toEqual([
        ["WCP-0913", ""],
        ["WCP-0914", 'Type = 1/2" Rounded Hex']
    ]);
});

// Images

const ICON = bytes("<svg>robot</svg>");

function imageImport(elementId: string, version: string): string {
    return `Icon::import(path : "${elementId}", version : "${version}");\n`;
}

describe("images", () => {
    it("pull places images beside their importers", async () => {
        const icon = onshape.addImage("robotIcon.svg", ICON);
        const version = onshape.images().get(icon)!.mv;
        onshape.add("robotFeature.fs", imageImport(icon, version), { folders: ["core"] });
        onshape.addImage("unused.svg", bytes("<svg/>"));
        expect(await run(onshape, "pull")).toBe(0);
        expect(capsys.readouterr().out).toContain("Pulled core/robotIcon.svg");
        expect(readBytes(local("core/robotIcon.svg"))).toEqual(ICON);
        expect(readBytes(local("unused.svg"))).toEqual(bytes("<svg/>"));
        expect(JSON.parse(read(`${repo}/fs-studios.json`)).images[icon]).toBe("core/robotIcon.svg");

        onshape.calls.clear();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("everything in sync");
        // Unchanged images aren't downloaded
        expect(onshape.calls.toObject()).toEqual({ list_studios: 1, list_images: 1 });
    });

    it("push uploads images imported by path", async () => {
        write("grid/gridIcon.svg", "<svg>grid</svg>");
        write("grid/grid.fs", 'Icon::import(path : "grid/gridIcon.svg", version : "");\n');
        expect(await run(onshape, "push")).toBe(0);
        const images = [...onshape.images()];
        expect(images.length).toBe(1);
        const [icon, image] = images[0]!;
        expect([image.name, text(image.data)]).toEqual(["gridIcon.svg", "<svg>grid</svg>"]);
        expect(onshape.code("grid.fs")).toBe(imageImport(icon, image.mv));
        expect(read(local("grid/grid.fs"))).toBe('Icon::import(path : "grid/gridIcon.svg", version : "");\n');
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("everything in sync");
    });

    it("local images are not synced", async () => {
        write("grid/screenshot.local.png", "png");
        write("grid/gridIcon.png", "png");
        await run(onshape, "status");
        const out = capsys.readouterr().out;
        expect(out).toContain("grid/gridIcon.png");
        expect(out).not.toContain("screenshot");
        expect(await run(onshape, "push", "-y")).toBe(0);
        expect([...onshape.images().values()].map((image) => image.name)).toEqual(["gridIcon.png"]);
    });

    it("local featurescripts are not synced", async () => {
        write("lighten/example.local.fs", "FeatureScript 1;\n");
        write("lighten/lighten.fs", "FeatureScript 1;\n");
        await run(onshape, "status");
        const out = capsys.readouterr().out;
        expect(out).toContain("lighten/lighten.fs");
        expect(out).not.toContain("example");
        expect(await run(onshape, "push", "-y")).toBe(0);
        expect([...onshape.studios().values()].map((studio) => studio.name)).toEqual(["lighten.fs"]);
        expect(await run(onshape, "push", local("lighten/example.local.fs"))).toBe(2);
        expect(capsys.readouterr().err).toContain("is a local file");
    });

    it("pushing a changed image updates its imports", async () => {
        const icon = onshape.addImage("robotIcon.svg", ICON);
        const old = onshape.images().get(icon)!.mv;
        onshape.add("robotFeature.fs", imageImport(icon, old));
        await synced();
        writeText(local("robotIcon.svg"), "<svg>new</svg>");
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toMatch(new RegExp(`robotIcon.svg +${Status.LOCAL_CHANGES}`));

        expect(await run(onshape, "push")).toBe(0);
        const fresh = onshape.images().get(icon)!.mv;
        expect(fresh).not.toBe(old);
        expect(text(onshape.images().get(icon)!.data)).toBe("<svg>new</svg>");
        // The importer was in sync, but now imports the new version
        expect(onshape.code("robotFeature.fs")).toBe(imageImport(icon, fresh));
        expect(read(local("robotFeature.fs"))).toBe('Icon::import(path : "robotIcon.svg", version : "");\n');
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("everything in sync");
    });

    it("images changed in onshape are pulled", async () => {
        const icon = onshape.addImage("robotIcon.svg", ICON);
        await synced();
        const image = onshape.images().get(icon)!;
        image.data = bytes("<svg>edited</svg>");
        image.mv = "f".repeat(24);
        capsys.readouterr();
        expect(await run(onshape, "push")).toBe(1);
        expect(capsys.readouterr().out).toContain("Skipping robotIcon.svg: changed in Onshape");
        expect(await run(onshape, "pull")).toBe(0);
        expect(read(local("robotIcon.svg"))).toBe("<svg>edited</svg>");
    });

    it("deleted images are deleted once not imported", async () => {
        const icon = onshape.addImage("robotIcon.svg", ICON);
        onshape.add("robotFeature.fs", imageImport(icon, onshape.images().get(icon)!.mv));
        await synced();
        fs.unlinkSync(local("robotIcon.svg"));
        capsys.readouterr();
        await run(onshape, "push", "-y");
        expect(capsys.readouterr().out).toContain(
            "Skipping deleting robotIcon.svg in Onshape: it's still imported by robotFeature.fs."
        );
        expect(onshape.images().has(icon)).toBe(true);

        writeText(local("robotFeature.fs"), "x");
        expect(await run(onshape, "push", "-y")).toBe(0);
        expect(onshape.images().size).toBe(0);
        expect("images" in JSON.parse(read(`${repo}/fs-studios.json`))).toBe(false);
    });

    it("images deleted in onshape are recreated", async () => {
        const icon = onshape.addImage("robotIcon.svg", ICON);
        onshape.add("robotFeature.fs", imageImport(icon, onshape.images().get(icon)!.mv));
        await run(onshape, "pull");
        onshape.images().delete(icon);
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toMatch(new RegExp(`robotIcon.svg +${Status.DELETED_IN_ONSHAPE}`));

        expect(await run(onshape, "push")).toBe(0);
        const images = [...onshape.images()];
        expect(images.length).toBe(1);
        const [newIcon, image] = images[0]!;
        expect(newIcon).not.toBe(icon);
        expect(image.data).toEqual(ICON);
        // Its importer imports the new tab
        expect(onshape.code("robotFeature.fs")).toBe(imageImport(newIcon, image.mv));
        expect(read(local("robotFeature.fs"))).toBe('Icon::import(path : "robotIcon.svg", version : "");\n');
    });

    it("moved images are followed", async () => {
        const icon = onshape.addImage("robotIcon.svg", ICON);
        await run(onshape, "pull");
        write("core/robotIcon.svg", "");
        fs.renameSync(local("robotIcon.svg"), local("core/robotIcon.svg"));
        capsys.readouterr();
        await run(onshape, "status");
        expect(capsys.readouterr().out).toContain("renamed from robotIcon.svg");
        expect(await run(onshape, "push")).toBe(0);
        expect(JSON.parse(read(`${repo}/fs-studios.json`)).images).toEqual({ [icon]: "core/robotIcon.svg" });
        expect(onshape.calls.get("update_image")).toBe(0);
    });

    it("mv follows images", async () => {
        const icon = onshape.addImage("robotIcon.svg", ICON);
        await run(onshape, "pull");
        write("a.fs", 'Icon::import(path : "robotIcon.svg", version : "");\n');
        expect(await run(onshape, "mv", "featurescripts/robotIcon.svg", "featurescripts/core/robotIcon.svg")).toBe(0);
        expect(JSON.parse(read(`${repo}/fs-studios.json`)).images).toEqual({ [icon]: "core/robotIcon.svg" });
        expect(read(local("a.fs"))).toBe('Icon::import(path : "core/robotIcon.svg", version : "");\n');
    });

    it("onshape remote images", async () => {
        const instance = urlToInstancePath(BACKEND);
        const recording = (response: unknown) => {
            const requests: [string, string, Record<string, any>][] = [];
            const api = {
                async get(apiPath: string, options: Record<string, unknown> = {}) {
                    requests.push(["get", apiPath, options]);
                    return response;
                },
                async post(apiPath: string, body: unknown = "", options: Record<string, unknown> = {}) {
                    requests.push(["post", apiPath, { body, ...options }]);
                    return response;
                }
            } as unknown as Api;
            return { api, requests };
        };
        const elements = [
            { id: "i1", name: "icon.svg", elementType: "BLOB", microversionId: "m1", dataType: "image/svg+xml" },
            { id: "i2", name: "part.step", elementType: "BLOB", microversionId: "m2", dataType: "application/step" }
        ];
        let { api, requests } = recording(elements);
        expect(await new OnshapeRemote(api).listImages(instance)).toEqual([new RemoteImage("i1", "icon.svg", "m1", "image/svg+xml")]);
        expect(requests[0]![2].query.elementType).toBe("BLOB");

        ({ api, requests } = recording({ id: "i3", name: "new.svg", microversionId: "m3" }));
        expect(await new OnshapeRemote(api).uploadImage(instance, "new.svg", bytes("<svg/>"))).toEqual(
            new RemoteImage("i3", "new.svg", "m3")
        );
        const [method, apiPath, kwargs] = requests[0]!;
        expect([method, apiPath]).toEqual(["post", "/blobelements/d/back/w/bw"]);
        expect(kwargs.headers["Content-Type"].startsWith("multipart/form-data; boundary=")).toBe(true);
        const body = text(kwargs.body);
        expect(body).toContain('name="file"; filename="new.svg"');
        expect(body).toContain("<svg/>");

        await new OnshapeRemote(api).updateImage(instance, "i3", "new.svg", bytes("<svg>2</svg>"));
        expect(requests[1]![1]).toBe("/blobelements/d/back/w/bw/e/i3");
        await expect(new OnshapeRemote(api).uploadImage(instance, "part.step", new Uint8Array())).rejects.toThrow(
            /isn't an image/
        );
    });
});

// Branches

/** A repo releasing from main, on `branch`. */
function branched(branch = "feature", frontend = false): void {
    fs.writeFileSync(`${repo}/fs.toml`, config(frontend, 'main_branch = "main"\n'));
    writeText(`${repo}/.gitignore`, ".fs-cache.json\n");
    git(repo, "init", "-q", "-b", "main");
    git(repo, "config", "user.name", "t");
    git(repo, "config", "user.email", "t@t");
    git(repo, "add", "-A");
    git(repo, "commit", "-qm", "Start");
    if (branch !== "main") git(repo, "checkout", "-qb", branch);
}

/** Gives the repo an origin, with main pushed to it. */
function withOrigin(): void {
    const origin = fs.mkdtempSync(path.join(os.tmpdir(), "fs-origin-")).replace(/\\/g, "/");
    git(origin, "init", "-q", "--bare");
    git(repo, "remote", "add", "origin", origin);
    git(repo, "push", "-q", "origin", "main");
}

function commitAll(message: string): void {
    git(repo, "add", "-A");
    git(repo, "commit", "-qm", message, "--allow-empty");
}

describe("branches", () => {
    it("a branch refuses to write the backend", async () => {
        onshape.add("frame.fs", "1");
        expect(await run(onshape, "pull")).toBe(0);
        branched();
        writeText(local("frame.fs"), "2");
        for (const command of [["push"], ["push", "--to", "backend"], ["build", "fasteners"]]) {
            capsys.readouterr();
            expect(await run(onshape, ...command)).toBe(2);
            expect(capsys.readouterr().err).toContain("Only main write the backend, and this is feature");
        }
        expect(onshape.code("frame.fs")).toBe("1");
    });

    it("main downloads only what changed in Onshape since its last push, given that push's cache", async () => {
        onshape.add("frame.fs", "1");
        const plate = onshape.add("plate.fs", "1");
        onshape.add("tube.fs", "1");
        expect(await run(onshape, "pull")).toBe(0);
        branched("main");
        writeText(local("frame.fs"), "2");
        commitAll("Change the frame");
        onshape.calls.clear();
        expect(await run(onshape, "push", "--force", "--yes")).toBe(0);
        expect([onshape.calls.get("pull"), onshape.calls.get("push")]).toEqual([0, 1]);

        // An edit made in Onshape is still found, and put back
        onshape.edit(plate, "edited");
        onshape.calls.clear();
        expect(await run(onshape, "push", "--force", "--yes")).toBe(0);
        expect([onshape.calls.get("pull"), onshape.calls.get("push")]).toEqual([1, 1]);
        expect(onshape.code("plate.fs")).toBe("1");

        // Without the cache, every one is downloaded to compare
        fs.unlinkSync(`${repo}/.fs-cache.json`);
        onshape.calls.clear();
        expect(await run(onshape, "push", "--force", "--yes")).toBe(0);
        expect([onshape.calls.get("pull"), onshape.calls.get("push")]).toEqual([3, 0]);
    });

    it("a branch pushes what it changed to FS_DOCUMENT, leaving the backend", async () => {
        onshape.add("frame.fs", "f");
        onshape.add("plate.fs", "p");
        expect(await run(onshape, "pull")).toBe(0);
        branched();
        writeText(local("frame.fs"), "f2");
        vi.stubEnv("FS_DOCUMENT", `https://cad.onshape.com/documents/${OTHER_BACKEND}/w/${"1".repeat(24)}`);
        capsys.readouterr();
        expect(await run(onshape, "push")).toBe(0);
        expect(capsys.readouterr().out).toContain("Writing FS_DOCUMENT");
        expect(onshape.code("frame.fs", OTHER_BACKEND, "1".repeat(24))).toBe("f2");
        expect(onshape.code("frame.fs")).toBe("f");
        const names = [...onshape.studios(OTHER_BACKEND, "1".repeat(24)).values()].map((studio) => studio.name);
        expect(names).toEqual(["frame.fs"]);

        vi.stubEnv("FS_DOCUMENT", "not a document");
        expect(await run(onshape, "push")).toBe(2);
        expect(capsys.readouterr().err).toContain("isn't an Onshape document's url or id");
    });

    it("releasing to a frontend runs only on main", async () => {
        await appFrame();
        branched("feature", true);
        for (const command of [["publish"], ["releases", "--run"], ["deprecate", "robotFrame"], ["release", "robotFrame", "--minor"]]) {
            expect(await run(onshape, ...command, command[0] !== "releases" ? "-y" : "--dry-run")).toBe(2);
            expect(capsys.readouterr().err).toContain("runs only on main");
        }
        expect(onshape.versionsByDocument.size).toBe(0);
    });

    it("with a publish branch releases are soft and only it publishes", async () => {
        await appFrame();
        branched("main", true);
        appendConfig('publish_branch = "prod"\n');
        for (const command of [["release", "robotFrame", "--minor", "--hard"], ["deprecate", "robotFrame", "--hard"]]) {
            expect(await run(onshape, ...command, "-y")).toBe(2);
            expect(capsys.readouterr().err).toContain("Releases on main are soft: prod makes them hard");
        }
        fs.mkdirSync(`${repo}/releases`);
        writeText(`${repo}/releases/frame.toml`, 'name = "robotFrame"\nbump = "minor"\nhard = true\n');
        expect(await run(onshape, "releases")).toBe(2);
        expect(capsys.readouterr().err).toContain("prod makes them hard: leave out hard");
        expect(await run(onshape, "publish", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain("runs only on prod");
        expect(onshape.versionsByDocument.size).toBe(0);
    });

    it("releases are cut only from what origin has", async () => {
        onshape.add("robotFrame.fs", "frame", { folders: ["Robot"], features: ["robotFrame"] });
        branched("main", true);
        await run(onshape, "pull");
        commitAll("Pull");
        withOrigin();

        writeText(local("Robot/robotFrame.fs"), "frame 2");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain("Commit and push your changes first");
        commitAll("Frame 2");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain("isn't origin's");
        expect(onshape.versionsByDocument.has("back")).toBe(false);

        git(repo, "push", "-q", "origin", "main");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(onshape.code("robotFrame.fs")).toBe("frame 2");
        expect(versionNames("back").at(-1)).toBe("Robot frame - v0.1.0");
    });
});

// Release files

describe("release files", () => {
    it("releases lists and checks release files", async () => {
        fs.mkdirSync(`${repo}/releases`);
        writeText(`${repo}/releases/frame.toml`, 'name = "robotFrame"\nbump = "minor"\n');
        expect(await run(onshape, "releases")).toBe(0);
        expect(capsys.readouterr().out).toContain("releases/frame.toml: FeatureScript robotFrame, minor release");
        withPartSet();
        writeText(`${repo}/releases/frame.toml`, 'name = "parts"\nbump = "minor"\n');
        expect(await run(onshape, "releases")).toBe(0);
        expect(capsys.readouterr().out).toContain("releases/frame.toml: part set parts, minor release");
        for (const [contents, problem] of [
            ['bump = "minor"\n', "must name what it releases"],
            ['name = "robotFrame"\nbump = "huge"\n', "major, minor, or patch"],
            ['name = "robotFrame"\nversion = "1"\n', "unknown keys: version"],
            ['name = "parts"\nhard = "yes"\n', "hard is true or false"],
            ['name = "parts"\npublish = true\n', "unknown keys: publish"]
        ]) {
            writeText(`${repo}/releases/frame.toml`, contents!);
            expect(await run(onshape, "releases")).toBe(2);
            expect(capsys.readouterr().err).toContain(problem);
        }
    });

    it("release files don't hard release a first release", async () => {
        const elementId = onshape.add("robotFrame.fs", "frame", { folders: ["Robot"], features: ["robotFrame"] });
        await run(onshape, "pull");
        fs.mkdirSync(`${repo}/releases`);
        writeText(`${repo}/releases/frame.toml`, 'name = "robotFrame"\nbump = "minor"\nhard = true\n');
        expect(await run(onshape, "releases")).toBe(2);
        expect(capsys.readouterr().err).toContain("never been released");
        // Once it's been released, it can be
        expect(await run(onshape, "mark-released", "robotFrame")).toBe(0);
        expect(JSON.parse(read(`${repo}/fs-studios.json`)).released).toContain(elementId);
        expect(await run(onshape, "releases")).toBe(0);
    });

    it("run releases are soft unless hard", async () => {
        onshape.add("robotFrame.fs", "frame", { folders: ["Robot"], features: ["robotFrame"] });
        branched("main", true);
        await run(onshape, "pull");
        fs.mkdirSync(`${repo}/releases`);
        writeText(`${repo}/releases/frame.toml`, 'name = "robotFrame"\nbump = "minor"\n');
        commitAll("Ask for a release");
        withOrigin();
        expect(await run(onshape, "releases", "--run")).toBe(0);
        expect(versionNames("back").at(-1)).toBe("Robot frame - v0.1.0");
        // A soft release: its frontend studio points at it, but the frontend isn't versioned until `fs publish`
        expect(onshape.code("robotFrame.fs", "front", "fw")).toContain("Robot frame - v0.1.0");
        expect(onshape.versionsByDocument.has("front")).toBe(false);
    });

    it("releases a renamed feature by its file's name, to the frontend studio documents have", async () => {
        onshape.add("robotFrame.fs", "frame", { folders: ["Robot"], features: ["robotFrame"] });
        branched("main", true);
        await run(onshape, "pull");
        commitAll("Frame");
        withOrigin();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        const frontend = [...onshape.studios("front", "fw").keys()];

        fs.renameSync(local("Robot/robotFrame.fs"), local("Robot/robotChassis.fs"));
        fs.mkdirSync(`${repo}/releases`);
        writeText(`${repo}/releases/chassis.toml`, 'name = "robotChassis"\nbump = "major"\n');
        expect(await run(onshape, "push", "--force", "--yes")).toBe(0);
        commitAll("Rename it");
        git(repo, "push", "-q", "--force", "origin", "main");

        expect(await run(onshape, "releases", "--run")).toBe(0);
        expect(versionNames("back").at(-1)).toBe("Robot frame - v1.0.0");
        expect([...onshape.studios("front", "fw").keys()]).toEqual(frontend);
        expect(onshape.code("robotFrame.fs", "front", "fw")).toContain("Robot frame - v1.0.0");
    });

    it("run releases makes each release once", async () => {
        const elementId = onshape.add("robotFrame.fs", "frame", { folders: ["Robot"], features: ["robotFrame"] });
        branched("main", true);
        await run(onshape, "pull");
        fs.mkdirSync(`${repo}/releases`);
        writeText(`${repo}/releases/frame.toml`, 'name = "robotFrame"\nbump = "minor"\ndescription = "First"\nhard = false\n');
        commitAll("Ask for a release");
        withOrigin();
        const asked = gitOutput(repo, "rev-parse", "HEAD").trim().slice(0, 12);

        expect(await run(onshape, "releases", "--run")).toBe(0);
        const released = onshape.versionsByDocument.get("back")!.at(-1)!;
        expect(released.name).toBe("Robot frame - v0.1.0");
        // Naming the commit it was released at, before the marker that ends it
        expect(released.description).toMatch(new RegExp(`^First \\[commit [0-9a-f]{40}\\] \\[releases/frame\\.toml ${asked}\\]$`));
        expect(onshape.studios("back", released.id).has(elementId)).toBe(true);
        expect(fs.existsSync(`${repo}/releases/frame.toml`)).toBe(false);
        expect(gitOutput(repo, "log", "-1", "--format=%s")).toBe("Release robotFrame (releases/frame.toml)\n");
        expect(gitOutput(repo, "status", "--porcelain")).toBe("");

        // Run again before its file was deleted, as after a run that stopped partway: it's found made, not made twice
        git(repo, "reset", "-q", "--hard", "HEAD~1");
        capsys.readouterr();
        expect(await run(onshape, "releases", "--run")).toBe(2);
        expect(capsys.readouterr().err).toContain("already made Robot frame - v0.1.0");

        // A file of the same name asking for a later release makes it
        git(repo, "rm", "-q", "releases/frame.toml");
        commitAll("Released by hand");
        fs.mkdirSync(`${repo}/releases`, { recursive: true });
        writeText(`${repo}/releases/frame.toml`, 'name = "robotFrame"\nbump = "minor"\n');
        commitAll("Ask again");
        git(repo, "push", "-q", "--force", "origin", "main");
        expect(await run(onshape, "releases", "--run")).toBe(0);
        expect(versionNames("back").at(-1)).toBe("Robot frame - v0.2.0");
    });
});

// FRCDesignApp's side of a release (frontend.ts)

const ICON_SVG = bytes("<svg/>");

async function appFrame(): Promise<string> {
    appendConfig('github = "https://github.com/robot-education/robot-code"\n');
    const icon = onshape.addImage("robotFrameIcon.svg", ICON_SVG);
    const code =
        `Icon::import(path : "${icon}", version : "${onshape.images().get(icon)!.mv}");\n` +
        'annotation { "Feature Type Name" : "Robot frame", ' +
        '"Feature Type Description" : "Add tube.<br>Or channel." ~ CREDIT, "Icon" : Icon::BLOB_DATA }\n' +
        "export const robotFrame = defineFeature();\n";
    const elementId = onshape.add("robotFrame.fs", code, { folders: ["released", "frame"], features: ["Robot frame"] });
    await run(onshape, "pull");
    return elementId;
}

/** What the frontend's files are named. */
function frontendFiles(): string[] {
    return [...onshape.filesOf("front", "fw").values()].map(([name]) => name);
}

/** The files a release before release records wrote, which the next deletes. */
function oldFeatureFiles(...names: string[]): void {
    for (const name of names) void onshape.putFile(new InstancePath("front", "fw"), name, bytes("{}"), "application/json");
}

describe("frcdesignapp's side of a release", () => {
    it("release makes an empty example and deletes the files the app read before records", async () => {
        await appFrame();
        oldFeatureFiles("featurescripts.json", "Robot frame icon.svg", "Robot grid icon.svg");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);

        expect(capsys.readouterr().out).toContain(
            "Create an empty example Part Studio, Robot frame, in the frontend document (frontend)"
        );
        expect([...onshape.partStudiosOf("front", "fw").keys()]).toEqual(["Robot frame"]);
        // Another feature's icon waits for its own release
        expect(frontendFiles()).toEqual(["Robot grid icon.svg"]);

        // The next release keeps the example it made
        expect(await run(onshape, "release", "robotFrame", "--patch", "-y", "--hard")).toBe(0);
        expect([...onshape.partStudiosOf("front", "fw").keys()]).toEqual(["Robot frame"]);
        expect(versionNames("front")).toEqual(["Robot frame - v0.1.1"]);
    });

    it("release refuses a hard release of a feature with no example", async () => {
        await appFrame();
        onshape.versionsByDocument.set("back", [new Version("1", "Robot frame - v0.1.0")]);
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y", "--hard")).toBe(2);
        expect(capsys.readouterr().err).toContain("has no example in the frontend document");
        expect(onshape.versionsByDocument.has("front")).toBe(false);
        expect(onshape.calls.get("create_version")).toBe(0);
    });

    it("an icon another studio exports is found", async () => {
        gitRepo();
        // Like RobotIcon, which robotFeature.fs exports for features without an icon of their own
        const icon = onshape.addImage("robotIcon.svg", ICON_SVG);
        const core = onshape.add(
            "robotFeature.fs",
            `export RobotIcon::import(path : "${icon}", version : "${onshape.images().get(icon)!.mv}");\n`
        );
        const code =
            `export import(path : "${core}", version : "v");\n` +
            'annotation { "Feature Type Name" : "Robot grid", "Icon" : RobotIcon::BLOB_DATA }\n' +
            "export const robotGrid = defineFeature();\n";
        onshape.add("robotGrid.fs", code, { features: ["Robot grid"] });
        await run(onshape, "pull");
        commitAll("Grid");
        expect(await run(onshape, "release", "robotGrid", "--minor", "-y")).toBe(0);
        expect(record("staging", "featurescripts", "robotGrid")).toMatchObject({ icon: text(ICON_SVG) });
    });

    it("a feature without an icon gets the default icon", async () => {
        gitRepo();
        appendConfig('default_icon = "core/robotIcon.svg"\n');
        write("core/robotIcon.svg", text(ICON_SVG));
        onshape.add(
            "robotGrid.fs",
            'annotation { "Feature Type Name" : "Robot grid" }\nexport const robotGrid = defineFeature();\n',
            { features: ["Robot grid"] }
        );
        await run(onshape, "pull");
        commitAll("Grid");
        expect(await run(onshape, "release", "robotGrid", "--minor", "-y")).toBe(0);
        expect(record("staging", "featurescripts", "robotGrid")).toMatchObject({ icon: text(ICON_SVG) });
    });

    it("deprecate takes the feature's tabs out of the app's way", async () => {
        await appFrame();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        // In a folder of its own, so the frame's example isn't its too
        onshape.add("robotTube.fs", "", { folders: ["Tubes"], document: "front", instance: "fw" });
        oldFeatureFiles("Robot frame icon.svg");

        expect(await run(onshape, "deprecate", "robotFrame", "-y", "--keep-backend")).toBe(0);

        expect([...onshape.partStudiosOf("front", "fw").keys()]).toEqual(["DEPRECATED Robot frame"]);
        expect(frontendFiles()).toEqual([]);
    });

    it("deprecate keeps an example another feature shares", async () => {
        await appFrame();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        // At the top level beside the frame, before its example, so the example is its too
        onshape.add("robotTube.fs", "", { document: "front", instance: "fw" });

        expect(await run(onshape, "deprecate", "robotFrame", "-y", "--keep-backend")).toBe(0);

        expect([...onshape.partStudiosOf("front", "fw").keys()]).toEqual(["Robot frame"]);
    });

    it("held features are refused by release and release files and skipped by publish", async () => {
        await appFrame();
        appendConfig('\n[held]\nrobotFrame = "Its hubs aren\'t tried yet."\n');
        capsys.readouterr();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(2);
        expect(capsys.readouterr().err).toContain(
            "robotFrame is held back from release ([held] in fs.toml): Its hubs aren't tried yet."
        );
        fs.mkdirSync(`${repo}/releases`);
        fs.writeFileSync(`${repo}/releases/frame.toml`, 'name = "robotFrame"\nbump = "minor"\n');
        expect(await run(onshape, "releases")).toBe(2);
        expect(capsys.readouterr().err).toContain("held back from release");
        // A soft release made before it was held isn't published
        onshape.versionsByDocument.set("back", [
            new Version("1", "Robot frame - v1.1.0"),
            new Version("2", "Robot bore - v0.1.0")
        ]);
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(capsys.readouterr().out).toContain("Held back ([held] in fs.toml):\n  Robot frame - v1.1.0");
        expect(versionNames("front")).toEqual(["Robot bore - v0.1.0"]);
    });

    it("held must say why", async () => {
        appendConfig("\n[held]\nrobotFrame = true\n");
        capsys.readouterr();
        expect(await run(onshape, "releases")).toBe(2);
        expect(capsys.readouterr().err).toContain("[held] maps each name held back from release to why");
    });
});

describe("release records", () => {
    /** Each post the apps were sent: its url, token and record. */
    let posts: { url: string; token: string; record: Record<string, unknown> }[];
    /** What the next post answers. */
    let answer: () => Response;

    beforeEach(() => {
        appendConfig('apps.staging = "https://staging.test"\napps.production = "https://app.test"\n');
        vi.stubEnv("RELEASE_TOKEN_STAGING", "staging-token");
        vi.stubEnv("RELEASE_TOKEN_PRODUCTION", "production-token");
        posts = [];
        answer = () => Response.json({ placing: 0 });
        vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
            posts.push({
                url: String(url),
                token: new Headers(init?.headers).get("Authorization") ?? "",
                record: JSON.parse(String(init?.body))
            });
            return answer();
        });
    });

    const postedTo = (url: string) => posts.filter((each) => each.url === url).map((each) => each.record);

    it("tells staging alone what a command spent", async () => {
        const calls = new Map([["GET featurestudios", 250]]);
        await postCalls(loadConfig(nodeFiles, repo), "push", calls);
        expect(posts).toEqual([
            {
                url: "https://staging.test/api/onshape-calls",
                token: "Bearer staging-token",
                record: { command: "push", calls: { "GET featurestudios": 250 } }
            }
        ]);
    });

    it("a featurescript's release writes staging's record, publishing production's, and post makes them again", async () => {
        gitRepo();
        const elementId = await appFrame();
        commitAll("Frame");
        const head = gitOutput(repo, "rev-parse", "HEAD").trim();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        const [backendVersion] = onshape.versionsByDocument.get("back")!;
        const frontendStudio = [...onshape.studios("front", "fw").keys()][0]!;
        const described = {
            schemaVersion: 1,
            commit: head,
            releasedAt: VERSION_CREATED_AT,
            kind: "featurescript",
            track: "released",
            version: "0.1.0",
            featureType: "robotFrame",
            name: "Robot frame",
            description: "Add tube.\nOr channel.",
            sourceUrl: "https://github.com/robot-education/robot-code/blob/main/featurescripts/released/frame/robotFrame.fs",
            autoAssembly: false,
            simplification: false,
            frontendElementId: frontendStudio,
            icon: "<svg/>"
        };
        // The empty example the release made, as the frontend workspace holds it
        const [exampleId] = onshape.partStudiosOf("front", "fw").values();
        const base64 = (text: string) => Buffer.from(text).toString("base64");
        const example = {
            workspaceId: "fw",
            elementId: exampleId,
            microversionId: onshape.partStudioMvs.get(exampleId!) ?? `m${exampleId}`
        };
        const soft = record("staging", "featurescripts", "robotFrame");
        expect(soft).toEqual({
            ...described,
            source: { documentId: "back", versionId: backendVersion!.id },
            elementId,
            microversionId: onshape.studios("back", backendVersion!.id).get(elementId)!.mv,
            example
        });
        expect(fs.existsSync(`${repo}/.fs-releases/production`)).toBe(false);
        expect(posts).toEqual([{ url: "https://staging.test/api/releases", token: "Bearer staging-token", record: soft }]);

        onshape.model();
        expect(await run(onshape, "publish", "-y")).toBe(0);
        const [frontendVersion] = onshape.versionsByDocument.get("front")!;
        const thumbnails = { small: base64(`${exampleId} 70x40`), large: base64(`${exampleId} 300x300`) };
        const staging = record("staging", "featurescripts", "robotFrame");
        expect(staging).toEqual({ ...(soft as object), example: { ...example, thumbnails } });
        const production = record("production", "featurescripts", "robotFrame");
        expect(production).toEqual({
            ...described,
            source: { documentId: "front", versionId: frontendVersion!.id },
            elementId: frontendStudio,
            microversionId: onshape.studios("front", frontendVersion!.id).get(frontendStudio)!.mv,
            example: { ...example, thumbnails }
        });
        // Staging's again, for an example modeled since
        expect(posts.slice(1)).toEqual([
            { url: "https://staging.test/api/releases", token: "Bearer staging-token", record: staging },
            { url: "https://app.test/api/releases", token: "Bearer production-token", record: production }
        ]);

        // From the versions alone, a thumbnail Onshape won't render at the version taken from the workspace
        fs.rmSync(`${repo}/.fs-releases`, { recursive: true });
        onshape.unrenderable.add(frontendVersion!.id);
        posts = [];
        expect(await run(onshape, "post", "robotFrame", "--to", "staging")).toBe(0);
        expect(await run(onshape, "post", "featurescripts/released/frame/robotFrame.fs", "--to", "production")).toBe(0);
        expect(record("staging", "featurescripts", "robotFrame")).toEqual(staging);
        expect(record("production", "featurescripts", "robotFrame")).toEqual(production);
        expect(postedTo("https://staging.test/api/releases")).toEqual([staging]);
        expect(postedTo("https://app.test/api/releases")).toEqual([production]);

        posts = [];
        expect(await run(onshape, "post", "--all", "--to", "production")).toBe(0);
        expect(postedTo("https://app.test/api/releases")).toEqual([production]);
    });

    it("a first release's record names the empty example it made, before Onshape lists it or has its thumbnail", async () => {
        gitRepo();
        await appFrame();
        commitAll("Frame");
        onshape.unrenderable.add("fw");
        onshape.listingLag = 2;
        capsys.readouterr();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        const { err } = capsys.readouterr();
        expect(err).not.toContain("Failed to send");
        const [exampleId] = onshape.partStudiosOf("front", "fw").values();
        const [first] = postedTo("https://staging.test/api/releases");
        expect(first).toMatchObject({ version: "0.1.0", example: { workspaceId: "fw", elementId: exampleId } });
        expect(first).not.toHaveProperty("example.thumbnails");

        // Posted again once listed, still with no thumbnail
        onshape.unlisted.clear();
        posts = [];
        expect(await run(onshape, "post", "robotFrame", "--to", "staging")).toBe(0);
        expect(capsys.readouterr().out).toContain("Robot frame's release record goes without its example's thumbnail");
        expect(postedTo("https://staging.test/api/releases")).toEqual([first]);

        // Modeled since, publishing sends staging its thumbnails
        onshape.unrenderable.clear();
        onshape.model();
        posts = [];
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(postedTo("https://staging.test/api/releases")).toEqual([
            expect.objectContaining({ example: expect.objectContaining({ thumbnails: expect.anything() }) })
        ]);
    });

    it("draws an example in code, needing no Part Studio to release or publish", async () => {
        gitRepo();
        await appFrame();
        write("released/frame/robotFrame.example.local.fs", "FeatureScript 1;\n");
        commitAll("Frame");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(capsys.readouterr().out).toContain("Draw its example, featurescripts/released/frame/robotFrame.example.local.fs");
        expect([...onshape.partStudiosOf("front", "fw").keys()]).toEqual([]);

        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(versionNames("front")).toEqual(["Robot frame - v0.1.0"]);
        const drawnExample = { small: "c21hbGw=", large: "bGFyZ2U=" };
        const [production] = postedTo("https://app.test/api/releases");
        expect(production).toMatchObject({ drawnExample });
        expect(production).not.toHaveProperty("example");
    });

    it("a failed post leaves the release done, and says how to send it again", async () => {
        gitRepo();
        await appFrame();
        commitAll("Frame");
        answer = () => Response.json({ message: "Unrecognized release token" }, { status: 403 });
        capsys.readouterr();
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        const { err } = capsys.readouterr();
        expect(err).toContain("https://staging.test/api/releases answered 403: Unrecognized release token");
        expect(err).toContain("Run `fs post robotFrame --to staging` to send it again.");
        expect(record("staging", "featurescripts", "robotFrame")).toMatchObject({ version: "0.1.0" });

        expect(await run(onshape, "post", "robotFrame", "--to", "staging")).toBe(1);
        expect(capsys.readouterr().err).toContain("answered 403");

        vi.stubEnv("RELEASE_TOKEN_STAGING", "");
        answer = () => Response.json({ placing: 0 });
        expect(await run(onshape, "post", "robotFrame", "--to", "staging")).toBe(1);
        expect(capsys.readouterr().err).toContain("RELEASE_TOKEN_STAGING is unset.");
        expect(posts).toHaveLength(2);
    });

    it("post --all skips a release whose Feature Studio the frontend no longer has", async () => {
        gitRepo();
        await appFrame();
        commitAll("Frame");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        const [frontendStudio] = onshape.studios("front", "fw").values();
        // Renamed since, as a renamed feature's tab is
        frontendStudio!.name = "robotChassis.fs";
        posts = [];
        capsys.readouterr();

        expect(await run(onshape, "post", "--all", "--to", "staging")).toBe(0);

        const { out } = capsys.readouterr();
        expect(out).toContain("Skipped Robot frame - v0.1.0: The ");
        expect(out).toContain(" document has no robotFrame.fs.");
        expect(out).toContain("Posted 0 releases to staging; skipped 1 the frontend no longer has.");
        expect(posts).toEqual([]);
    });

    it("post --all skips a hard release whose Feature Studio the frontend's workspace no longer has", async () => {
        gitRepo();
        await appFrame();
        commitAll("Frame");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(await run(onshape, "release", "robotFrame", "--patch", "-y", "--hard")).toBe(0);
        const front = onshape.studios("front", "fw");
        const [elementId] = [...front].find(([, studio]) => studio.name === "robotFrame.fs")!;
        // Deleted from the workspace; the frontend's version still holds it
        front.delete(elementId);
        posts = [];
        capsys.readouterr();

        expect(await run(onshape, "post", "--all", "--to", "production")).toBe(0);

        const { out } = capsys.readouterr();
        expect(out).toContain("Skipped Robot frame - v0.1.1: The ");
        expect(out).toContain("Posted 0 releases to production; skipped 1 the frontend no longer has.");
        expect(posts).toEqual([]);
    });

    it("post names one release, or --all", async () => {
        await releasedFrame();
        capsys.readouterr();
        expect(await run(onshape, "post", "--to", "staging")).toBe(2);
        expect(capsys.readouterr().err).toContain("Name a FeatureScript or part set to post, or pass --all.");
        expect(await run(onshape, "post", "robotFrame", "--all", "--to", "staging")).toBe(2);
    });

    it("a hard release writes both apps' records", async () => {
        gitRepo();
        await appFrame();
        commitAll("Frame");
        expect(await run(onshape, "release", "robotFrame", "--minor", "-y")).toBe(0);
        expect(await run(onshape, "release", "robotFrame", "--patch", "-y", "--hard")).toBe(0);
        const [frontendVersion] = onshape.versionsByDocument.get("front")!;
        expect(record("staging", "featurescripts", "robotFrame")).toMatchObject({ version: "0.1.1", source: { documentId: "back" } });
        expect(record("production", "featurescripts", "robotFrame")).toMatchObject({
            version: "0.1.1",
            source: { documentId: "front", versionId: frontendVersion!.id }
        });
    });

    it("deprecating writes a record taking the feature out", async () => {
        gitRepo();
        const elementId = await deprecatableFrame();
        commitAll("Frame");
        expect(await run(onshape, "deprecate", "robotFrame", "-y")).toBe(0);
        const version = onshape.versionsByDocument.get("back")!.at(-1)!;
        const taken = { name: "DEPRECATED Robot frame", version: "0.1.0", deprecated: true };
        expect(record("staging", "featurescripts", "robotFrame")).toMatchObject({
            ...taken,
            source: { documentId: "back", versionId: version.id },
            elementId
        });

        // Its file and backend tab are gone by now, but the version holds them
        expect(await run(onshape, "publish", "-y")).toBe(0);
        expect(record("production", "featurescripts", "robotFrame")).toMatchObject({
            ...taken,
            source: { documentId: "front", versionId: onshape.versionsByDocument.get("front")!.at(-1)!.id }
        });
    });

    it("a part set's records point at the backend's version, then the frontend's, and post makes them again", async () => {
        gitRepo();
        await partSet();
        commitAll("Parts");
        expect(await run(onshape, "release", "parts", "--minor", "-y")).toBe(0);
        const staging = record("staging", "parts", "parts");

        expect(await run(onshape, "publish", "parts", "-y")).toBe(0);
        const [frontendVersion] = onshape.versionsByDocument.get(PART_FRONTEND)!;
        const screw = onshape.partStudiosOf(PART_FRONTEND, "lw").get("Screw")!;
        const production = record("production", "parts", "parts");
        expect(production).toMatchObject({
            version: "0.1.0",
            source: { documentId: PART_FRONTEND, versionId: frontendVersion!.id },
            studios: {
                screw: {
                    frontendElementId: screw,
                    elementId: screw,
                    microversionId: onshape.partStudioMvs.get(screw),
                    featureId: "F" + screw,
                    configuration: onshape.configurations.get(screw)
                }
            }
        });

        expect(postedTo("https://staging.test/api/releases")).toEqual([staging]);
        expect(postedTo("https://app.test/api/releases")).toEqual([production]);

        fs.rmSync(`${repo}/.fs-releases`, { recursive: true });
        expect(await run(onshape, "post", "parts", "--to", "staging")).toBe(0);
        expect(await run(onshape, "post", "parts", "--to", "production")).toBe(0);
        expect(record("staging", "parts", "parts")).toEqual(staging);
        expect(record("production", "parts", "parts")).toEqual(production);

        posts = [];
        expect(await run(onshape, "post", "--all", "--to", "staging")).toBe(0);
        expect(await run(onshape, "post", "--all", "--to", "production")).toBe(0);
        expect(postedTo("https://staging.test/api/releases")).toEqual([staging]);
        expect(postedTo("https://app.test/api/releases")).toEqual([production]);

        // Built from the checkout, so only at the commit it was released at
        const released = (staging as { commit: string }).commit;
        commitAll("Later");
        capsys.readouterr();
        expect(await run(onshape, "post", "parts", "--to", "staging")).toBe(2);
        expect(capsys.readouterr().err).toContain(`Parts - v0.1.0 was released at ${released}, but HEAD is `);
        posts = [];
        expect(await run(onshape, "post", "--all", "--to", "staging")).toBe(1);
        expect(capsys.readouterr().out).toContain(
            "Posted 0 releases to staging; 1 left to post from the commit each was released at.\n" +
                "Post those from their commits, then check this one out again:\n" +
                `  git checkout ${released}\n` +
                "  npm run fs -- post parts --to staging\n"
        );
        expect(posts).toEqual([]);
        git(repo, "checkout", "-q", released);
        expect(await run(onshape, "post", "parts", "--to", "staging")).toBe(0);
        expect(record("staging", "parts", "parts")).toEqual(staging);
    });

    it("post names an app, and a release it has", async () => {
        await releasedFrame();
        capsys.readouterr();
        expect(await run(onshape, "post", "robotFrame", "--to", "prod")).toBe(2);
        expect(capsys.readouterr().err).toContain("Name the app with --to: staging or production, not prod.");
        expect(await run(onshape, "post", "robotFrame")).toBe(2);
        expect(await run(onshape, "post", "robotFrame", "--to", "staging")).toBe(2);
        expect(capsys.readouterr().err).toContain("robotFrame has no release for staging to post.");
    });

    it("the app parses records as fs writes them, and refuses others", () => {
        const branch = {
            schemaVersion: 1,
            commit: "1a2b3c4",
            releasedAt: "2026-11-30T12:00:00Z",
            kind: "featurescript",
            track: "branch",
            version: { branch: "my-branch", commit: "1a2b3c4" },
            source: { documentId: "d", versionId: "v" },
            featureType: "robotFrame",
            name: "Robot frame",
            description: "",
            autoAssembly: false,
            simplification: false,
            frontendElementId: "f",
            elementId: "e",
            microversionId: "m"
        };
        expect(parseReleaseRecord({ ...branch, unknown: 1 })).toEqual(branch);
        expect(() => parseReleaseRecord({ ...branch, version: "1.0.0" })).toThrow(InvalidRecordError);
        expect(() => parseReleaseRecord({ ...branch, deprecated: false })).toThrow(InvalidRecordError);
        expect(() => parseReleaseRecord({ ...branch, kind: "parts" })).toThrow(/set/);
        expect(() => parseReleaseRecord({ ...branch, commit: undefined })).toThrow(/commit/);
        expect(() => parseReleaseRecord({ ...branch, releasedAt: "yesterday" })).toThrow(/releasedAt/);
        expect(() => parseReleaseRecord({ ...branch, schemaVersion: 2 })).toThrow(
            "Release record schema version 2; this app reads version 1."
        );
    });
});
