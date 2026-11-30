import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readManifest } from "./seed-manifest.ts";

const FS_TOML = readFileSync("fs.toml", "utf8");

describe("the seed manifest", () => {
    it("names its documents through fs.toml, with nothing wrong but a library with no group", () => {
        const manifest = readManifest(
            readFileSync("seed.toml", "utf8"),
            FS_TOML
        );
        expect(manifest.groups.length).toBeGreaterThan(0);
        expect(manifest.featureScriptsDocumentId).toBe(
            "9cffa92db8b62219498f89af"
        );
        for (const problem of manifest.problems)
            expect(problem).toMatch(/has no group/);
    });

    it("takes a url for a document fs.toml doesn't name, and a pinned version", () => {
        const manifest = readManifest(
            `[[groups]]\nlibrary = "mkcad"\nurl = "https://cad.onshape.com/documents/${"a".repeat(24)}"\nversion = "${"b".repeat(24)}"\n`,
            FS_TOML
        );
        expect(manifest.groups).toEqual([
            {
                libraryId: "mkcad",
                documentId: "a".repeat(24),
                versionId: "b".repeat(24)
            }
        ]);
        expect(manifest.problems).toEqual([
            "frc-design-lib has no group: add one of its test documents.",
            "config-lib has no group: add one of its test documents."
        ]);
    });

    it("refuses a name fs.toml doesn't have, and a document twice", () => {
        const manifest = readManifest(
            '[[groups]]\nlibrary = "mkcad"\ndocument = "nowhere"\n' +
                '[[groups]]\nlibrary = "mkcad"\ndocument = "library"\n' +
                '[[groups]]\nlibrary = "mkcad"\ndocument = "library"\n',
            FS_TOML
        );
        expect(manifest.problems).toContain(
            "groups[0]: fs.toml names no document nowhere."
        );
        expect(
            manifest.problems.some((problem) => problem.includes("twice"))
        ).toBe(true);
    });
});
