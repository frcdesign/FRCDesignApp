/** Drives the language server over stdio, like VS Code does. */

import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import * as fs from "node:fs";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pathToUri } from "../../src/lsp/uris.ts";
import { BACKEND_CONFIG, REPO_ROOT, tmpPath, writeText } from "./helpers.ts";

type Message = Record<string, any>;

const SOURCE = [
    "FeatureScript 2909;",
    'import(path : "onshape/std/geometry.fs", version : "2909.0");',
    "export enum MyOption { ONE, TWO }",
    "function helper(value is number) returns number",
    "{",
    "    return value;",
    "}",
    "const a = helper(1);",
    "const b = MyOption.",
    "const c = (1;"
].join("\n");
const URI = "file:///tmp/test.fs";
// FS_LSP_SERVER runs a bundled server (like the extension's out/server.js) instead of the source
const SERVER = process.env.FS_LSP_SERVER
    ? [process.env.FS_LSP_SERVER]
    : ["--import", "tsx", `${REPO_ROOT}/fs/src/lsp/main.ts`];

class Client {
    process: ChildProcessWithoutNullStreams;
    messages: Message[] = [];
    waiters: (() => void)[] = [];
    nextId = 0;
    private buffer = Buffer.alloc(0);

    constructor() {
        this.process = spawn(process.execPath, [...SERVER, "--stdio"], { cwd: REPO_ROOT });
        this.process.stdout.on("data", (chunk: Buffer) => this.read(chunk));
        this.process.stderr.on("data", () => {});
    }

    private read(chunk: Buffer): void {
        this.buffer = Buffer.concat([this.buffer, chunk]);
        for (;;) {
            const end = this.buffer.indexOf("\r\n\r\n");
            if (end < 0) return;
            const length = Number(/content-length:\s*(\d+)/i.exec(this.buffer.subarray(0, end).toString())![1]);
            if (this.buffer.length < end + 4 + length) return;
            this.messages.push(JSON.parse(this.buffer.subarray(end + 4, end + 4 + length).toString("utf-8")));
            this.buffer = this.buffer.subarray(end + 4 + length);
            for (const waiter of this.waiters.splice(0)) waiter();
        }
    }

    send(message: Message): void {
        const body = Buffer.from(JSON.stringify({ jsonrpc: "2.0", ...message }), "utf-8");
        this.process.stdin.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`), body]));
    }

    notify(method: string, params: unknown): void {
        this.send({ method, params });
    }

    /** The first message (not yet taken) matching predicate, waiting for it. */
    async waitFor(predicate: (message: Message) => boolean, timeout = 20000): Promise<Message> {
        const deadline = Date.now() + timeout;
        for (;;) {
            const index = this.messages.findIndex(predicate);
            if (index >= 0) return this.messages.splice(index, 1)[0]!;
            const left = deadline - Date.now();
            if (left <= 0) throw new Error("Timed out waiting for a message");
            await new Promise<void>((resolve) => {
                const timer = setTimeout(resolve, left);
                this.waiters.push(() => {
                    clearTimeout(timer);
                    resolve();
                });
            });
        }
    }

    async request(method: string, params: unknown): Promise<any> {
        const id = ++this.nextId;
        this.send({ id, method, params });
        const response = await this.waitFor((m) => m.id === id && !("method" in m));
        expect(response.error, JSON.stringify(response)).toBeUndefined();
        return response.result;
    }

    async close(): Promise<void> {
        await this.request("shutdown", null);
        this.notify("exit", null);
        await new Promise((resolve) => {
            if (this.process.exitCode !== null) resolve(null);
            else this.process.once("exit", resolve);
        });
    }
}

function position(line: number, character: number) {
    return { textDocument: { uri: URI }, position: { line, character } };
}

function open(client: Client, uri: string, text: string): void {
    client.notify("textDocument/didOpen", {
        textDocument: { uri, languageId: "featurescript", version: 1, text }
    });
}

async function initialized(root: string | null, capabilities: unknown = {}): Promise<[Client, any]> {
    const client = new Client();
    const result = await client.request("initialize", {
        processId: null,
        rootUri: root === null ? null : pathToUri(root),
        capabilities
    });
    client.notify("initialized", {});
    return [client, result];
}

/** A repo with an fs config, a code folder, and a copy of std. */
function repo(): string {
    const root = tmpPath();
    writeText(`${root}/fs.toml`, BACKEND_CONFIG);
    fs.mkdirSync(`${root}/featurescripts`);
    fs.mkdirSync(`${root}/std`);
    return root;
}

/** Whether the modules the dialog preview needs are ported yet. */
const HAS_PREVIEW = ["audit.ts", "configurations.ts", "ui.ts"].every((name) =>
    fs.existsSync(`${REPO_ROOT}/fs/src/cli/${name}`)
);

describe("one file, no project", () => {
    let client: Client;
    beforeAll(async () => {
        [client] = await initialized(null);
        open(client, URI, SOURCE);
    });
    afterAll(async () => {
        await client.close();
    });

    it("diagnostics are published", async () => {
        const message = await client.waitFor((m) => m.method === "textDocument/publishDiagnostics");
        expect(message.params.diagnostics.some((d: Message) => d.message.includes("never closed"))).toBe(true);
    });

    it("semantic tokens", async () => {
        const result = await client.request("textDocument/semanticTokens/full", { textDocument: { uri: URI } });
        expect(result.data.length).toBeGreaterThan(0);
        expect(result.data.length % 5).toBe(0);
    });

    it("hover, definition and references", async () => {
        const hover = await client.request("textDocument/hover", position(7, 11));
        expect(hover.contents.value).toContain("helper(value is number) returns number");

        const definition = await client.request("textDocument/definition", position(7, 11));
        expect(definition[0].targetRange.start).toEqual({ line: 3, character: 9 });

        const references = await client.request("textDocument/references", {
            ...position(3, 10),
            context: { includeDeclaration: true }
        });
        expect(references).toHaveLength(2);
    });

    it("completion", async () => {
        const items = await client.request("textDocument/completion", position(8, 19));
        expect(items.map((item: Message) => item.label)).toEqual(["ONE", "TWO"]);
    });

    it("document symbols", async () => {
        const symbols = await client.request("textDocument/documentSymbol", { textDocument: { uri: URI } });
        const names = new Set(symbols.map((s: Message) => s.name));
        for (const name of ["MyOption", "helper", "a"]) expect(names).toContain(name);
    });

    it("signature help", async () => {
        // In helper's parentheses, on its first argument
        const result = await client.request("textDocument/signatureHelp", position(7, 17));
        expect(result.signatures).toHaveLength(1);
        const [signature] = result.signatures;
        expect(signature.label).toBe("helper(value is number) returns number");
        expect(signature.parameters[0].label).toEqual([7, 22]);
        expect(result.activeParameter).toBe(0);
        // Not in a call
        expect(await client.request("textDocument/signatureHelp", position(8, 4))).toBeNull();
    });
});

describe("projects", () => {
    it("cross file navigation", async () => {
        // Definitions, hovers, and diagnostics across files in a repo with an fs config
        const utilsId = "a".repeat(24);
        const root = repo();
        const codeDir = `${root}/featurescripts`;
        writeText(
            `${codeDir}/utils.fs`,
            "FeatureScript 2909;\n/** Doubles. */\nexport function double(x is number) { return x * 2; }\n"
        );
        const featureSource =
            `FeatureScript 2909;\nimport(path : "${utilsId}", version : "v");\n` + "export const a = double(1) + missing;\n";
        writeText(`${codeDir}/feature.fs`, featureSource);
        writeText(`${root}/fs-studios.json`, JSON.stringify({ version: 1, studios: { [utilsId]: "utils.fs" } }));
        const uri = pathToUri(`${codeDir}/feature.fs`);
        const [client] = await initialized(root);
        try {
            open(client, uri, featureSource);
            const message = await client.waitFor((m) => m.method === "textDocument/publishDiagnostics");
            expect(message.params.diagnostics.map((d: Message) => d.code)).toEqual(["undefined"]);

            const at = { textDocument: { uri }, position: { line: 2, character: 18 } };
            const links = await client.request("textDocument/definition", at);
            expect(links).toHaveLength(1);
            expect(links[0].targetUri.endsWith("/utils.fs")).toBe(true);
            expect(links[0].targetRange.start).toEqual({ line: 2, character: 16 });
            const hover = (await client.request("textDocument/hover", at)).contents.value;
            expect(hover).toContain("Doubles.");
            expect(hover).toContain("utils.fs");

            const importAt = { textDocument: { uri }, position: { line: 1, character: 16 } };
            expect((await client.request("textDocument/hover", importAt)).contents.value).toContain("utils.fs");

            const symbols = await client.request("workspace/symbol", { query: "doub" });
            expect(symbols.map((symbol: Message) => symbol.name)).toEqual(["double"]);
        } finally {
            await client.close();
        }
    });

    it("scripts Onshape evaluates", async () => {
        // A lambda in a scripts folder sees std's common.fs, with no header or imports
        const root = repo();
        writeText(`${root}/fs.toml`, 'scripts = ["src"]\n' + BACKEND_CONFIG);
        const source =
            "function(context is Context, queries is map)\n{\n" +
            "    return size(evaluateQuery(context, qEverything(EntityType.BODY))) + missing;\n}\n";
        writeText(`${root}/src/scan.fs`, source);
        const uri = pathToUri(`${root}/src/scan.fs`);
        const [client] = await initialized(root);
        try {
            open(client, uri, source);
            const message = await client.waitFor((m) => m.method === "textDocument/publishDiagnostics");
            expect(message.params.diagnostics.map((d: Message) => d.message)).toEqual([
                "missing isn't defined in this file or anything it imports."
            ]);
            const at = { textDocument: { uri }, position: { line: 2, character: 20 } };
            expect((await client.request("textDocument/hover", at)).contents.value).toContain("evaluateQuery");
        } finally {
            await client.close();
        }
    });

    it("std navigation", async () => {
        // Go to Definition into the copy of std, and in std's files, which get no diagnostics
        const root = repo();
        const stdSource =
            "FeatureScript 2909;\n" +
            'import(path : "onshape/std/context.fs", version : "");\n' +
            "export const opDeleteBodies = function(context is Context, id is Id, definition is map)\n" +
            "{\n    undefinedInStd(definition);\n};\n";
        writeText(`${root}/std/geomOperations.fs`, stdSource);
        writeText(`${root}/std/context.fs`, "FeatureScript 2909;\nexport type Context typecheck canBeContext;\n");
        const featureSource =
            'FeatureScript 2909;\nimport(path : "onshape/std/geomOperations.fs", version : "2909.0");\n' +
            "export function f(context is Context, id is Id) { opDeleteBodies(context, id, {}); }\n";
        writeText(`${root}/featurescripts/feature.fs`, featureSource);
        const uri = pathToUri(`${root}/featurescripts/feature.fs`);
        const stdUri = pathToUri(`${root}/std/geomOperations.fs`);
        const [client] = await initialized(root);
        try {
            open(client, uri, featureSource);
            let links = await client.request("textDocument/definition", {
                textDocument: { uri },
                position: { line: 2, character: 52 }
            });
            expect(links).toHaveLength(1);
            expect(links[0].targetUri).toBe(stdUri);
            expect(links[0].targetRange.start).toEqual({ line: 2, character: 13 });
            // The file an import of std refers to
            links = await client.request("textDocument/definition", {
                textDocument: { uri },
                position: { line: 1, character: 20 }
            });
            expect(links).toHaveLength(1);
            expect(links[0].targetUri).toBe(stdUri);

            open(client, stdUri, stdSource);
            const message = await client.waitFor(
                (m) => m.method === "textDocument/publishDiagnostics" && m.params.uri === stdUri
            );
            expect(message.params.diagnostics).toEqual([]);
            links = await client.request("textDocument/definition", {
                textDocument: { uri: stdUri },
                position: { line: 2, character: 50 }
            });
            expect(links).toHaveLength(1);
            expect(links[0].targetUri).toBe(pathToUri(`${root}/std/context.fs`));
        } finally {
            await client.close();
        }
    });

    it("renames keep studios and imports", async () => {
        // Renaming files and folders in the editor updates fs-studios.json and imports by path
        const utilsId = "a".repeat(24);
        const root = repo();
        const codeDir = `${root}/featurescripts`;
        writeText(`${codeDir}/core/utils.fs`, "FeatureScript 2909;\n");
        writeText(`${codeDir}/feature.fs`, 'FeatureScript 2909;\nimport(path : "core/utils.fs", version : "");\n');
        writeText(`${root}/fs-studios.json`, JSON.stringify({ version: 1, studios: { [utilsId]: "core/utils.fs" } }));
        const old = pathToUri(`${codeDir}/core`);
        const now = pathToUri(`${codeDir}/shared`);
        // Like VS Code's
        const [client, result] = await initialized(root, {
            workspace: { fileOperations: { willRename: true, didRename: true } }
        });
        try {
            expect(result.capabilities.workspace.fileOperations.willRename).toBeTruthy();
            expect(result.capabilities.workspace.fileOperations.didRename).toBeTruthy();

            const edit = await client.request("workspace/willRenameFiles", { files: [{ oldUri: old, newUri: now }] });
            const changes = Object.entries(edit.changes) as [string, Message[]][];
            expect(changes).toHaveLength(1);
            const [uri, edits] = changes[0]!;
            expect(uri.endsWith("/feature.fs")).toBe(true);
            expect(edits).toEqual([
                {
                    range: { start: { line: 1, character: 15 }, end: { line: 1, character: 28 } },
                    newText: "shared/utils.fs"
                }
            ]);

            fs.renameSync(`${codeDir}/core`, `${codeDir}/shared`);
            client.notify("workspace/didRenameFiles", { files: [{ oldUri: old, newUri: now }] });
            // Notifications aren't answered, so make a request to know it's been handled
            await client.request("workspace/symbol", { query: "" });
            const studios = JSON.parse(fs.readFileSync(`${root}/fs-studios.json`, "utf-8")).studios;
            expect(studios).toEqual({ [utilsId]: "shared/utils.fs" });
        } finally {
            await client.close();
        }
    });

    it("formatting", async () => {
        // Formatting fixes whitespace, by changed lines, but not in std's files, generated files, or while there are
        // syntax errors
        const root = repo();
        const messy = "FeatureScript 2909;\nfunction f(a,b)\n{\n  return a;  \n}\n";
        const files: Record<string, string> = {
            "featurescripts/feature.fs": messy,
            "featurescripts/tables.gen.fs": messy,
            "std/geometry.fs": messy,
            "featurescripts/broken.fs": messy + "const c = (1;\n"
        };
        const [client, result] = await initialized(root);
        try {
            expect(result.capabilities.documentFormattingProvider).toBeTruthy();
            expect(result.capabilities.documentRangeFormattingProvider).toBeTruthy();
            const options = { tabSize: 4, insertSpaces: true };
            const edits: Record<string, unknown> = {};
            for (const [name, text] of Object.entries(files)) {
                writeText(`${root}/${name}`, text);
                const uri = pathToUri(`${root}/${name}`);
                open(client, uri, text);
                edits[name] = await client.request("textDocument/formatting", { textDocument: { uri }, options });
            }
            expect(edits["featurescripts/feature.fs"]).toEqual([
                {
                    range: { start: { line: 1, character: 0 }, end: { line: 2, character: 0 } },
                    newText: "function f(a, b)\n"
                },
                {
                    range: { start: { line: 3, character: 0 }, end: { line: 4, character: 0 } },
                    newText: "    return a;\n"
                }
            ]);
            expect(edits["featurescripts/tables.gen.fs"]).toEqual([]);
            expect(edits["std/geometry.fs"]).toEqual([]);
            expect(edits["featurescripts/broken.fs"]).toEqual([]);

            const uri = pathToUri(`${root}/featurescripts/feature.fs`);
            const selected = { start: { line: 3, character: 0 }, end: { line: 3, character: 2 } };
            const ranged = await client.request("textDocument/rangeFormatting", {
                textDocument: { uri },
                range: selected,
                options
            });
            expect(ranged).toHaveLength(1);
            expect(ranged[0].newText).toBe("    return a;\n");
        } finally {
            await client.close();
        }
    });

    it("rename, quick fixes, links and names", async () => {
        // Renames across files, quick fixes, import links, and names from imports
        const utilsId = "a".repeat(24);
        const root = repo();
        const codeDir = `${root}/featurescripts`;
        writeText(`${codeDir}/utils.fs`, "FeatureScript 2909;\nexport function double(x is number) { return x * 2; }\n");
        writeText(`${codeDir}/other.fs`, "FeatureScript 2909;\nexport const missing = 1;\n");
        const featureSource =
            `FeatureScript 2909;\nimport(path : "${utilsId}", version : "v");\n` +
            "export const a = double(1) + missing;\nexport const b = dou;\n";
        writeText(`${codeDir}/feature.fs`, featureSource);
        writeText(`${root}/fs-studios.json`, JSON.stringify({ version: 1, studios: { [utilsId]: "utils.fs" } }));
        const uri = pathToUri(`${codeDir}/feature.fs`);
        const [client] = await initialized(root);
        try {
            open(client, uri, featureSource);
            const at = { textDocument: { uri }, position: { line: 2, character: 18 } };
            expect((await client.request("textDocument/prepareRename", at)).start).toEqual({ line: 2, character: 17 });
            const edit = await client.request("textDocument/rename", { ...at, newName: "twice" });
            expect(Object.keys(edit.changes).map((path) => path.slice(path.lastIndexOf("/") + 1)).sort()).toEqual([
                "feature.fs",
                "utils.fs"
            ]);
            for (const changes of Object.values(edit.changes) as Message[][]) {
                for (const change of changes) expect(change.newText).toBe("twice");
            }

            const whole = { start: { line: 0, character: 0 }, end: { line: 4, character: 0 } };
            const actions = await client.request("textDocument/codeAction", {
                textDocument: { uri },
                range: whole,
                context: { diagnostics: [] }
            });
            expect(actions.map((action: Message) => action.title)).toEqual(["Import other.fs"]);

            const links = await client.request("textDocument/documentLink", { textDocument: { uri } });
            expect(links).toHaveLength(1);
            expect(links[0].target.endsWith("/utils.fs")).toBe(true);

            const items = await client.request("textDocument/completion", {
                textDocument: { uri },
                position: { line: 3, character: 20 }
            });
            expect(items.map((item: Message) => item.label)).toContain("double");
        } finally {
            await client.close();
        }
    });
});

const WIDGET = `FeatureScript 1;
import(path : "onshape/std/common.fs", version : "1.0");

export enum Placement
{
    annotation { "Name" : "Edge" }
    EDGE,
    annotation { "Name" : "Point" }
    POINT
}

annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Placement", "UIHint" : ["HORIZONTAL_ENUM"] }
        definition.placement is Placement;

        if (definition.placement == Placement.POINT)
        {
            annotation { "Name" : "Point" }
            definition.point is Query;
        }
    }
    {
    });
`;

// Imported by url, as the server imports it, so its classes are the same ones
const PART_TABLES = `import { ConfiguredStudio, Input, Option } from "${pathToFileURL(`${REPO_ROOT}/fs/src/cli/configured-studios.ts`).href}";

export const STUDIOS = {
    part: new ConfiguredStudio({
        name: "part",
        feature: "widget",
        inputs: [
            new Input({
                id: "size",
                name: "Size",
                parameter: "size",
                options: [
                    new Option({ id: "SMALL", name: "Small", value: "SMALL" }),
                    new Option({ id: "LARGE", name: "Large", value: "LARGE" })
                ],
                enumName: "Size"
            })
        ]
    })
};
`;

describe.skipIf(!HAS_PREVIEW)("preview", () => {
    it("render ui", async () => {
        // The extension's dialog preview renders through the server, with unsaved changes
        const root = repo();
        writeText(`${root}/std/common.fs`, "FeatureScript 1;\n");
        const path = `${root}/featurescripts/widget.fs`;
        writeText(path, "FeatureScript 1;\n");
        const uri = pathToUri(path);
        const [client] = await initialized(root);
        try {
            open(client, uri, WIDGET);
            let result = await client.request("featurescript/renderUi", {
                uri,
                settings: [
                    ["placement", "POINT"],
                    ["nothing", "1"]
                ],
                theme: "light"
            });
            expect(result.features).toEqual(["widget"]);
            expect(result.feature).toBe("widget");
            expect(result.html).toContain("data-os-theme='light'");
            expect(result.html).toContain("os-param-query-list-label os-grow'>Point<");
            expect(result.warnings).toEqual(["nothing isn't a parameter, so --set nothing did nothing."]);
            expect(result.settings).toEqual([
                ["placement", "POINT"],
                ["nothing", "1"]
            ]);

            // A parameter set to its default is unset
            result = await client.request("featurescript/renderUi", { uri, settings: [["placement", "EDGE"]] });
            expect(result.settings).toEqual([]);

            // Unsaved changes are rendered
            client.notify("textDocument/didChange", {
                textDocument: { uri, version: 2 },
                contentChanges: [
                    {
                        text: WIDGET.replace(
                            '"Name" : "Point" }\n            definition',
                            '"Name" : "Spot" }\n            definition'
                        )
                    }
                ]
            });
            result = await client.request("featurescript/renderUi", { uri, settings: [["placement", "POINT"]] });
            expect(result.html).toContain("os-param-query-list-label os-grow'>Spot<");
        } finally {
            await client.close();
        }
    });

    it("render ui shows a part set's configurations", async () => {
        // A part set's Feature Studio previews its Part Studios' configurations, each chosen as a feature is
        const root = repo();
        writeText(
            `${root}/fs.toml`,
            BACKEND_CONFIG + '[parts.parts]\ntitle = "Parts"\nfolder = "parts"\ndefinition = "partTables.ts"\n'
        );
        const folder = `${root}/featurescripts/parts`;
        writeText(`${root}/std/common.fs`, "FeatureScript 1;\n");
        // An ES module, as the repo's definitions are
        writeText(`${root}/package.json`, '{ "type": "module" }\n');
        writeText(`${folder}/partTables.ts`, PART_TABLES);
        const path = `${folder}/widget.fs`;
        writeText(path, WIDGET);
        const uri = pathToUri(path);
        const [client] = await initialized(root);
        try {
            open(client, uri, WIDGET);
            let result = await client.request("featurescript/renderUi", { uri, settings: [["size", "LARGE"]] });
            expect(result.features).toEqual(["Parts: Part"]);
            expect(result.feature).toBe("Parts: Part");
            expect(result.html).toContain("<span class='ns-dialog-title'>Part</span>");
            expect(result.html).toContain("data-set='size' data-value='SMALL'");
            expect(result.settings).toEqual([["size", "LARGE"]]);
            expect(result.partSet).toBe(true);
            // Its default unsets it
            result = await client.request("featurescript/renderUi", { uri, settings: [["size", "SMALL"]] });
            expect(result.settings).toEqual([]);
        } finally {
            await client.close();
        }
    });

    it("audit", async () => {
        // The extension's preview gets the dialog's script, and `fs audit`'s other sections, through the server
        const root = repo();
        writeText(`${root}/std/common.fs`, "FeatureScript 1;\n");
        const path = `${root}/featurescripts/widget.fs`;
        writeText(path, WIDGET);
        writeText(`${root}/featurescripts/widget.md`, "# Widget\n\nPlaces *things*.\n");
        const uri = pathToUri(path);
        const [client] = await initialized(root);
        try {
            const page = await client.request("featurescript/previewPage", {});
            expect(page.script).toContain("function dialogPage(root, host)");
            expect(page.style).toContain(".writeup");
            expect(page.partsPage).toContain("Building the part");
            // Only a part set's Feature Studio has parts to build
            expect(await client.request("featurescript/buildPart", { uri, settings: [] })).toEqual({
                error: "widget.fs isn't a part set's Feature Studio."
            });

            open(client, uri, WIDGET + "const x = ;\n");
            const result = await client.request("featurescript/audit", { uri });
            expect(result.tables).toBe(0);
            expect(result.html.writeup).toContain("<em>things</em>");
            expect(result.html.tables).toContain("no lookup tables");
            // The unsaved file's problems, each with where it is
            expect(result.problems).toBeGreaterThanOrEqual(1);
            expect(result.html.problems).toContain("data-line='26'");
        } finally {
            await client.close();
        }
    });
});
