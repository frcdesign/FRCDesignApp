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
