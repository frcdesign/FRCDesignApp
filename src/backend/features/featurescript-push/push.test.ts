import { describe, expect, it } from "vitest";
import {
    fingerprint,
    idImportsToPaths,
    normalize,
    pathImportsToIds
} from "./imports";
import {
    type BundledFile,
    importWaves,
    type PushApi,
    pushFeatureScripts
} from "./push";

const DOC = "d".repeat(24);
const WS = "w".repeat(24);
const id = (n: number) => String(n).padStart(24, "0");

const UTILS = `FeatureScript 2960;\nexport const x = 1;\n`;
const MAIN = `FeatureScript 2960;\nimport(path : "core/utils.fs", version : "");\nexport const y = x;\n`;

interface Tab {
    id: string;
    name: string;
    contents: string;
    microversionId: string;
}

/** Onshape's document, as much of it as the push touches. */
function fakeOnshape(tabs: Tab[]) {
    const writes: { path: string; body: unknown }[] = [];
    let next = 100;
    const api: PushApi = {
        get: <T>(path: string) => {
            if (path === `/documents/${DOC}`) {
                return Promise.resolve({ defaultWorkspace: { id: WS } } as T);
            }
            if (path.endsWith("/elements")) {
                return Promise.resolve(
                    tabs.map((tab) => ({
                        id: tab.id,
                        name: tab.name,
                        elementType: "FEATURESTUDIO",
                        microversionId: tab.microversionId
                    })) as T
                );
            }
            const tab = tabs.find((each) => path.endsWith(`/e/${each.id}`));
            return Promise.resolve({ contents: tab?.contents } as T);
        },
        post: <T>(path: string, options?: { body?: unknown }) => {
            writes.push({ path, body: options?.body });
            const body = options?.body as { name?: string; contents?: string };
            if (body.name) {
                tabs.push({
                    id: id(next++),
                    name: body.name,
                    contents: "",
                    microversionId: id(next++)
                });
            } else {
                const tab = tabs.find((each) =>
                    path.endsWith(`/e/${each.id}`)
                )!;
                tab.contents = body.contents!;
                tab.microversionId = id(next++);
            }
            return Promise.resolve({} as T);
        }
    };
    return { api, writes, tabs };
}

async function file(
    path: string,
    code: string,
    history: string[] = []
): Promise<BundledFile> {
    return { path, code, history: await Promise.all(history.map(fingerprint)) };
}

describe("FeatureScript imports", () => {
    it("round-trip between paths and element ids", () => {
        const ids = pathImportsToIds(
            MAIN,
            new Map([["core/utils.fs", { elementId: id(1), version: id(2) }]])
        );
        expect(ids).toContain(
            `import(path : "${id(1)}", version : "${id(2)}")`
        );
        expect(idImportsToPaths(ids, new Map([[id(1), "core/utils.fs"]]))).toBe(
            MAIN
        );
    });

    it("leave std's imports alone, and ignore versions and line endings in a fingerprint", async () => {
        const std = `import(path : "onshape/std/common.fs", version : "2960.0");\n`;
        expect(pathImportsToIds(std, new Map())).toBe(std);
        const versioned = MAIN.replace(
            'version : ""',
            'version : "abc"'
        ).replace(/\n/g, "\r\n");
        expect(normalize(versioned)).toBe(normalize(MAIN));
        expect(await fingerprint(versioned)).toBe(await fingerprint(MAIN));
    });
});

describe("Push FeatureScripts", () => {
    it("creates missing tabs, and writes importers after what they import, by id", async () => {
        const onshape = fakeOnshape([]);
        const result = await pushFeatureScripts(
            onshape.api,
            {
                files: [
                    await file("app/main.fs", MAIN),
                    await file("core/utils.fs", UTILS)
                ],
                images: []
            },
            DOC,
            new Set()
        );
        expect(result.created.sort()).toEqual(["app/main.fs", "core/utils.fs"]);
        const utils = onshape.tabs.find((tab) => tab.name === "utils.fs")!;
        const main = onshape.tabs.find((tab) => tab.name === "main.fs")!;
        expect(main.contents).toContain(`import(path : "${utils.id}"`);
        const order = onshape.writes.filter(
            (write) =>
                (write.body as { contents?: string }).contents !== undefined
        );
        expect(order[0].path).toContain(utils.id);
    });

    it("overwrites a studio whose Onshape copy is a version on the branch, and skips an unchanged one", async () => {
        const older = UTILS.replace("1", "0");
        const onshape = fakeOnshape([
            {
                id: id(1),
                name: "utils.fs",
                contents: older,
                microversionId: id(2)
            },
            {
                id: id(3),
                name: "main.fs",
                contents: MAIN.replace(
                    '"core/utils.fs", version : ""',
                    `"${id(1)}", version : "${id(2)}"`
                ),
                microversionId: id(4)
            }
        ]);
        const result = await pushFeatureScripts(
            onshape.api,
            {
                files: [
                    await file("core/utils.fs", UTILS, [older]),
                    await file("app/main.fs", MAIN)
                ],
                images: []
            },
            DOC,
            new Set()
        );
        expect(result).toEqual({
            conflicts: [],
            created: [],
            updated: ["core/utils.fs"],
            unchanged: 1
        });
    });

    it("lists a studio changed elsewhere, writes nothing, then overwrites it once asked", async () => {
        const onshape = fakeOnshape([
            {
                id: id(1),
                name: "utils.fs",
                contents: "someone else's",
                microversionId: id(2)
            }
        ]);
        const bundle = {
            files: [await file("core/utils.fs", UTILS)],
            images: []
        };
        const first = await pushFeatureScripts(
            onshape.api,
            bundle,
            DOC,
            new Set()
        );
        expect(first.conflicts).toEqual(["core/utils.fs"]);
        expect(onshape.writes).toEqual([]);
        const second = await pushFeatureScripts(
            onshape.api,
            bundle,
            DOC,
            new Set(["core/utils.fs"])
        );
        expect(second.updated).toEqual(["core/utils.fs"]);
    });

    it("refuses studios that import each other", async () => {
        const a = await file("a.fs", `import(path : "b.fs", version : "");`);
        const b = await file("b.fs", `import(path : "a.fs", version : "");`);
        expect(() => importWaves([a, b])).toThrow(/import each other/);
    });
});
