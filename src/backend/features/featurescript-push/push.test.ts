import { describe, expect, it } from "vitest";
import {
    contentHash,
    idImportsToPaths,
    pathImportsToIds,
    splitRecord,
    withRecord
} from "./imports";
import {
    type BundledFile,
    type FeatureScriptBundle,
    importWaves,
    type PushApi,
    pushFeatureScripts
} from "./push";

const DOC = "d".repeat(24);
const WS = "w".repeat(24);
const id = (n: number) => String(n).padStart(24, "0");
const BRANCH = "feature";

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
    base?: string
): Promise<BundledFile> {
    return {
        path,
        code,
        base: base === undefined ? undefined : await contentHash(base)
    };
}

function bundle(
    files: BundledFile[],
    unchanged: string[] = []
): FeatureScriptBundle {
    return {
        branch: BRANCH,
        files,
        paths: [...files.map((each) => each.path), ...unchanged],
        backendElementIds: {},
        commit: "c0ffee",
        partSets: [],
        features: []
    };
}

async function recorded(code: string, branch: string): Promise<string> {
    return withRecord(code, { branch, hash: await contentHash(code) });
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

    it("leave std's imports alone, and ignore versions and line endings in a hash", async () => {
        const std = `import(path : "onshape/std/common.fs", version : "2960.0");\n`;
        expect(pathImportsToIds(std, new Map())).toBe(std);
        const versioned = MAIN.replace(
            'version : ""',
            'version : "abc"'
        ).replace(/\n/g, "\r\n");
        expect(await contentHash(versioned)).toBe(await contentHash(MAIN));
    });

    it("hash Onshape's spelling as git's", async () => {
        const ids = pathImportsToIds(
            MAIN,
            new Map([["core/utils.fs", { elementId: id(1), version: id(2) }]])
        );
        expect(
            await contentHash(ids, new Map([[id(1), "core/utils.fs"]]))
        ).toBe(await contentHash(MAIN));
    });

    it("split off the push record, giving back what was pushed", async () => {
        expect(splitRecord(await recorded(UTILS, BRANCH))).toEqual({
            code: UTILS,
            record: { branch: BRANCH, hash: await contentHash(UTILS) }
        });
        expect(splitRecord(UTILS)).toEqual({ code: UTILS, record: undefined });
    });
});

describe("Push FeatureScripts", () => {
    it("creates missing tabs, and writes importers after what they import, by id, with a record", async () => {
        const onshape = fakeOnshape([]);
        const result = await pushFeatureScripts(
            onshape.api,
            bundle([
                await file("app/main.fs", MAIN),
                await file("core/utils.fs", UTILS)
            ]),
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
        expect(splitRecord(utils.contents)).toEqual({
            code: UTILS,
            record: { branch: BRANCH, hash: await contentHash(UTILS) }
        });
    });

    it("overwrites a studio whose Onshape copy is what the branch started from, and skips an unchanged one", async () => {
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
            bundle([
                await file("core/utils.fs", UTILS, older),
                await file("app/main.fs", MAIN)
            ]),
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

    it("overwrites this branch's own last push, and lists another branch's", async () => {
        const older = UTILS.replace("1", "0");
        const onshape = fakeOnshape([
            {
                id: id(1),
                name: "utils.fs",
                contents: await recorded(older, BRANCH),
                microversionId: id(2)
            },
            {
                id: id(3),
                name: "other.fs",
                contents: await recorded(older, "someone-else"),
                microversionId: id(4)
            }
        ]);
        const result = await pushFeatureScripts(
            onshape.api,
            bundle([
                await file("core/utils.fs", UTILS),
                await file("core/other.fs", UTILS)
            ]),
            DOC,
            new Set()
        );
        expect(result.conflicts).toEqual([
            { path: "core/other.fs", lastPushedFrom: "someone-else" }
        ]);
        expect(onshape.writes).toEqual([]);
    });

    it("counts a record that no longer matches Onshape's copy as edited in Onshape", async () => {
        const onshape = fakeOnshape([
            {
                id: id(1),
                name: "utils.fs",
                contents: withRecord("edited", {
                    branch: BRANCH,
                    hash: await contentHash("pushed")
                }),
                microversionId: id(2)
            }
        ]);
        const result = await pushFeatureScripts(
            onshape.api,
            bundle([await file("core/utils.fs", UTILS)]),
            DOC,
            new Set()
        );
        expect(result.conflicts).toEqual([
            { path: "core/utils.fs", lastPushedFrom: undefined }
        ]);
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
        const branchBundle = bundle([await file("core/utils.fs", UTILS)]);
        const first = await pushFeatureScripts(
            onshape.api,
            branchBundle,
            DOC,
            new Set()
        );
        expect(first.conflicts.map((conflict) => conflict.path)).toEqual([
            "core/utils.fs"
        ]);
        expect(onshape.writes).toEqual([]);
        const second = await pushFeatureScripts(
            onshape.api,
            branchBundle,
            DOC,
            new Set(["core/utils.fs"])
        );
        expect(second.updated).toEqual(["core/utils.fs"]);
    });

    it("resolves imports of studios the branch didn't change, and compares through them", async () => {
        const older = MAIN.replace("y = x", "y = x + 0");
        const asOnshape = (code: string) =>
            code.replace(
                '"core/utils.fs", version : ""',
                `"${id(1)}", version : "${id(2)}"`
            );
        const onshape = fakeOnshape([
            {
                id: id(1),
                name: "utils.fs",
                contents: UTILS,
                microversionId: id(2)
            },
            {
                id: id(3),
                name: "main.fs",
                contents: asOnshape(older),
                microversionId: id(4)
            }
        ]);
        const result = await pushFeatureScripts(
            onshape.api,
            bundle([await file("app/main.fs", MAIN, older)], ["core/utils.fs"]),
            DOC,
            new Set()
        );
        expect(result).toEqual({
            conflicts: [],
            created: [],
            updated: ["app/main.fs"],
            unchanged: 0
        });
        const main = onshape.tabs.find((tab) => tab.id === id(3))!;
        expect(main.contents).toContain(`import(path : "${id(1)}"`);
    });

    it("pairs a renamed tab by the element id fs-studios.json gives it", async () => {
        const onshape = fakeOnshape([
            {
                id: id(1),
                name: "Utilities",
                contents: UTILS.replace("1", "0"),
                microversionId: id(2)
            }
        ]);
        const result = await pushFeatureScripts(
            onshape.api,
            bundle([
                await file("core/utils.fs", UTILS, UTILS.replace("1", "0"))
            ]),
            DOC,
            new Set(),
            { "core/utils.fs": id(1) }
        );
        expect(result.updated).toEqual(["core/utils.fs"]);
        expect(onshape.tabs).toHaveLength(1);
    });

    it("refuses studios that import each other", async () => {
        const a = await file("a.fs", `import(path : "b.fs", version : "");`);
        const b = await file("b.fs", `import(path : "a.fs", version : "");`);
        expect(() => importWaves([a, b])).toThrow(/import each other/);
    });
});
