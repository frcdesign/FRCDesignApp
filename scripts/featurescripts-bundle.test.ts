import { describe, expect, it } from "vitest";
import {
    splitRecord as fsSplitRecord,
    withRecord as fsWithRecord
} from "../fs/src/cli/push-record.ts";
import { contentHash as fsContentHash } from "../fs/src/cli/state.ts";
import {
    contentHash,
    splitRecord,
    withRecord
} from "../src/backend/features/featurescript-push/imports.ts";

const id = (n: number) => String(n).padStart(24, "0");

// A push record written by either side is checked by the other.
describe("fs and Push FeatureScripts", () => {
    const paths = new Map([[id(1), "core/utils.fs"]]);
    const codes = [
        "FeatureScript 2960;\n",
        'import(path : "core/utils.fs", version : "");\nx\n',
        `import(path : "${id(1)}", version : "${id(2)}");\r\nx\r\n`,
        `Ns::import(path:"${id(1)}",version:"${id(3)}");\n`,
        `import(path : "${id(9)}", version : "${id(2)}");\n`,
        'import(path : "onshape/std/common.fs", version : "2960.0");\n'
    ];

    it.each(codes)("hash alike: %j", async (code) => {
        expect(await contentHash(code, paths)).toBe(fsContentHash(code, paths));
    });

    it("read each other's records", () => {
        const record = { branch: "feature/x", hash: "a".repeat(64) };
        expect(splitRecord(fsWithRecord("code\n", record))).toEqual({
            code: "code\n",
            record
        });
        expect(fsSplitRecord(withRecord("code", record))).toEqual({
            code: "code",
            record
        });
    });
});

// Every renderer, in the browser and the Container, is fs's; the server keys the cache by its version
describe("the renderer and the parts cache", () => {
    it("agree on the renderer, its OpenCascade, and the kinds of file", async () => {
        const fs = await import("../fs/src/cli/renderer-version.ts");
        const cache =
            await import("../src/backend/features/generated-parts/render-contract.ts");
        const { readFileSync } = await import("node:fs");
        const pkg = JSON.parse(readFileSync("package.json", "utf-8")) as {
            dependencies: Record<string, string>;
            devDependencies?: Record<string, string>;
        };
        expect(cache.RENDERER_VERSION).toBe(fs.RENDERER_VERSION);
        expect(cache.PART_FILE_KINDS).toEqual(fs.PART_FILE_KINDS);
        expect(cache.OPENCASCADE_VERSION).toBe(
            pkg.devDependencies?.["opencascade.js"] ??
                pkg.dependencies["opencascade.js"]
        );
        // The renderer Container installs its own; a different OpenCascade would render other bytes
        const container = JSON.parse(
            readFileSync("containers/renderer/package.json", "utf-8")
        ) as { dependencies: Record<string, string> };
        expect(container.dependencies["opencascade.js"]).toBe(
            cache.OPENCASCADE_VERSION
        );
        expect(container.dependencies.fflate).toBe(
            pkg.dependencies.fflate.replace(/^\^/, "")
        );
    });
});
