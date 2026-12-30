import { createHash as nodeHash } from "node:crypto";
import * as nodePath from "node:path/posix";
import { expect, it } from "vitest";
import { createHash } from "./crypto";
import * as path from "./path";

it("hashes as Node does, at every length its blocks end on", () => {
    for (const length of [0, 1, 55, 56, 63, 64, 65, 119, 120, 1000]) {
        const bytes = new Uint8Array(length).map((_, i) => i * 7);
        expect(createHash("sha256").update(bytes).digest()).toBe(
            nodeHash("sha256").update(bytes).digest("hex")
        );
    }
});

it("reads paths as Node does", () => {
    expect(path.resolve("/a/b", "../c", "./d")).toBe("/a/c/d");
    expect(path.resolve("/a", "/b")).toBe("/b");
    expect(path.join("step", "x.step")).toBe("step/x.step");
    for (const each of ["/a/b.c.step", "/a", "/a/none"]) {
        expect(path.dirname(each)).toBe(nodePath.dirname(each));
        expect(path.basename(each, ".step")).toBe(
            nodePath.basename(each, ".step")
        );
        expect(path.extname(each)).toBe(nodePath.extname(each));
    }
    expect(path.join("/a/b", "../c.step")).toBe(
        nodePath.join("/a/b", "../c.step")
    );
    expect(path.relative("/a/b", "/a/c/d")).toBe("../c/d");
});
