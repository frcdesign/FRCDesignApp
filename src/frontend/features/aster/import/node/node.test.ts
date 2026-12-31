import { createHash as nodeHash } from "node:crypto";
import * as nodePath from "node:path/posix";
import { expect, it, vi } from "vitest";
import { applyChanges } from "../../agent/apply-changes";
import { createHash } from "./crypto";
import { gunzipSync, gzipSync } from "./zlib";
import * as fs from "./fs";
import * as path from "./path";

it("hashes as Node does, at every length its blocks end on", () => {
    for (const length of [0, 1, 55, 56, 63, 64, 65, 119, 120, 1000]) {
        const bytes = new Uint8Array(length).map((_, i) => i * 7);
        expect(createHash("sha256").update(bytes).digest()).toBe(
            nodeHash("sha256").update(bytes).digest("hex")
        );
    }
});

it("compresses the same content to the same file, whenever it does", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1e12);
    const file = gzipSync("robot");
    now.mockReturnValue(2e12);
    expect(gzipSync("robot")).toEqual(file);
    now.mockRestore();
    expect(new TextDecoder().decode(gunzipSync(file))).toBe("robot");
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

it("lists a folder by the names of what's in it", () => {
    fs.writeFileSync("/robot/checks/long.js", "");
    fs.writeFileSync("/robot/checks/old/short.js", "");
    fs.writeFileSync("/robots/other.json", "");
    expect(fs.existsSync("/robot/checks")).toBe(true);
    expect(fs.existsSync("/rob")).toBe(false);
    expect(fs.readdirSync("/robot/checks")).toEqual(["long.js", "old"]);
    fs.rmSync("/robot");
    expect(fs.existsSync("/robot")).toBe(false);
    expect(fs.existsSync("/robots/other.json")).toBe(true);
});

it("makes an agent's changes in order, and only where they're plain", () => {
    const files = { "Robot.assembly.json": "a b a" };
    const path = "Robot.assembly.json";
    const changed = applyChanges(files, [
        { path, edits: [{ old: "b", new: "$&" }] },
        { path, edits: [{ old: "$&", new: "c" }] },
        { path: "New.json", content: "{}" }
    ]);
    expect([...changed]).toEqual([
        [path, "a c a"],
        ["New.json", "{}"]
    ]);
    expect(() =>
        applyChanges(files, [{ path, edits: [{ old: "a", new: "d" }] }])
    ).toThrow("2 times");
    expect(() => applyChanges(files, [{ path: "No.json" }])).toThrow(
        "has no No.json"
    );
    expect(applyChanges(files, [{ path, isDeleted: true }]).size).toBe(0);
});
