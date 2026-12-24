/**
 * The part sets' parts, built offline as `fs render` builds them (on brepkit): bearings measure what vendors' STEP
 * files do, and a catalog's files are what FRCDesignApp's loads read.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, expect, it } from "vitest";
import { PICTURE_VIEWS } from "../../src/cli/audit.ts";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { type CosmeticThread, threadAt } from "../../src/cli/cosmetic-thread.ts";
import { type PageMesh, pageMesh } from "../../src/cli/page-mesh.ts";
import { meshPart } from "../../src/cli/part-mesh.ts";
import { render as draw } from "../../src/cli/raster.ts";
import { build, configuration, featureParts, PartBuilder, partSetStudios, renderCommand, type StudioRef } from "../../src/cli/render.ts";
import { PART_FILE_KINDS, partFiles, renderPart, sourceEvaluator } from "../../src/cli/render-part.ts";
import { renderSource } from "../../src/cli/render-source.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import type { Vec3 } from "../../src/eval/vectors.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { join } from "../../src/util/path.ts";
import { readStep } from "../step-reader.ts";

let config: Config;
let evaluator: Evaluator;
let studios: Map<string, StudioRef>;

beforeAll(async () => {
    config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studios = new Map((await partSetStudios(config, "bearings")).map((ref) => [`${ref.partSet.name}/${ref.studio.name}`, ref]));
}, 60_000);

/** Its diameter (the largest size, twice) and its width, smallest. */
function diameterAndWidth([lo, hi]: [Vec3, Vec3]): [number, number] {
    const sizes = [0, 1, 2].map((i) => hi[i]! - lo[i]!).sort((a, b) => a - b);
    return [sizes[2]!, sizes[0]!];
}

it.each([
    ["bearings/bearing", { vendor: "REV", type: "FLANGED", bore: "ROUNDED_HEX", size: "IN_1_2" }, "REV-21-1916.STEP"],
    ["bearings/bearing", { vendor: "WCP", type: "FLANGED", bore: "ROUND", size: "MM_35" }, "WCP-1471.STEP"],
    ["bearings/bearing", { type: "FLANGED", bore: "ROUND", size: "MM_30" }, "WCP-0299.STEP"]
])("%s %j measures its vendor's model", async (label, choices, step) => {
    const ref = studios.get(label)!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const [lo, hi] = model.solids.bounds(model.parts().map((body) => body.shape!.solid!));
    // Vendors' STEP files here are in millimeters
    const [diameter, width] = diameterAndWidth((await readStep(fs.readFileSync(join(config.codeDir, "bearings", "vendor", step)))).bounds);
    expect(Math.abs(hi[0] - lo[0] - diameter / 1000)).toBeLessThan(0.05e-3);
    expect(Math.abs(hi[2] - lo[2] - width / 1000)).toBeLessThan(0.05e-3);
}, 60_000);

it.each([
    ["IN_1_4", "STANDARD", "NO_10_24", "IN_1", "91259A542"],
    ["IN_1_4", "STANDARD", "NO_10_32", "IN_0_375", "94361A112"],
    ["IN_1_4", "LOW", "NO_10_24", "IN_0_25", "94328A911"],
    ["IN_1_4", "ULTRA_LOW", "NO_10_24", "IN_0_25", "90969A110"],
    ["IN_3_8", "STANDARD", "IN_5_16_18", "IN_1", "91259A624"],
    ["IN_3_8", "LOW", "IN_5_16_18", "IN_0_375", "94328A962"],
    ["IN_3_8", "ULTRA_LOW", "IN_5_16_18", "IN_0_25", "90969A280"],
    ["IN_1_4", "STANDARD", "QUARTER_20", "IN_0_375", "REV-29-1237"]
])("a shoulder screw measures its vendor's model (%s %s %s %s, %s)", async (diameter, head, thread, length, partNumber) => {
    const ref = (await partSetStudios(config, "fasteners")).find(({ studio }) => studio.name === "shoulderScrew")!;
    const vendor = partNumber.startsWith("REV") ? "REV" : "MCMASTER";
    const model = build(evaluator, ref, configuration(ref.studio, { vendor, diameter, head, thread, length }));
    const [lo, hi] = model.solids.bounds(model.parts().map((body) => body.shape!.solid!));
    const [overall, headDiameter] = diameterAndWidth((await readStep(fs.readFileSync(join(config.codeDir, "fasteners", "vendor", `${partNumber}.STEP`)))).bounds);
    expect(Math.abs(hi[2] - lo[2] - overall / 1000)).toBeLessThan(0.05e-3);
    expect(Math.abs(hi[0] - lo[0] - headDiameter / 1000)).toBeLessThan(0.05e-3);
}, 60_000);

/** Its size along each axis, smallest first. */
const sortedSizes = ([lo, hi]: [Vec3, Vec3]): number[] => [0, 1, 2].map((i) => hi[i]! - lo[i]!).sort((a, b) => a - b);

it.each([
    ["hardware/shaftEndScrew", { vendor: "REV", type: "V2", length: "IN_0_5" }, "REV-21-2805.STEP"],
    ["hardware/shaftEndScrew", { vendor: "REV", type: "V2", length: "IN_3_75" }, "REV-21-3741.STEP"],
    ["hardware/shaftEndScrew", { vendor: "REV", type: "V1" }, "REV-21-2056.STEP"],
    ["hardware/insert", { vendor: "WCP", type: "RIVET_NUT", thread: "NO_10_32" }, "WCP-0305.step"],
    ["hardware/insert", { vendor: "WCP", type: "RIVET_NUT", thread: "QUARTER_20" }, "WCP-0306.step"],
    ["hardware/tubeNut", { vendor: "REV", direction: "LEFT" }, "REV-21-2383.STEP"],
    ["hardware/tubeNut", { vendor: "WCP", thread: "QUARTER_20", tube: "IN_0_625" }, "WCP-0428.step"],
    ["hardware/tubeNut", { vendor: "WCP", thread: "QUARTER_20", tube: "IN_0_75" }, "WCP-0429.step"],
    ["hardware/tubeNut", { vendor: "WCP", thread: "QUARTER_20", tube: "IN_0_875" }, "WCP-0430.step"],
    ["hardware/tubeNut", { vendor: "WCP", thread: "QUARTER_20", tube: "IN_1_125" }, "WCP-0431.step"],
    ["hardware/rodEnd", { vendor: "REV", direction: "RIGHT" }, "REV-21-2596.STEP"],
    ["hardware/rodEnd", { vendor: "WCP", thread: "NO_10_32" }, "WCP-0019.step"],
    ["hardware/rodEnd", { vendor: "WCP", thread: "QUARTER_28" }, "WCP-0020.step"],
    ["camFollowers/camFollower", { vendor: "WCP" }, "WCP-2073.STEP"],
    ["bearings/bearing", { vendor: "WCP", type: "X_CONTACT", size: "IN_1" }, "WCP-1868.step"],
    ["bearings/bearing", { vendor: "WCP", type: "X_CONTACT", size: "IN_2_1_2", dimensions: "OD_3_125_X_0_313" }, "WCP-1111.step"],
    ["bearings/bearing", { vendor: "WCP", type: "X_CONTACT", size: "IN_3_1_2", seal: "SHIELDED" }, "WCP-0037.step"],
    ["bearings/bearing", { vendor: "WCP", type: "NEEDLE_ROLLER", size: "IN_5_16" }, "WCP-2114.STEP"],
    ["bearings/bearing", { vendor: "WCP", type: "NEEDLE_ROLLER", size: "IN_3_4" }, "WCP-0906.step"],
    ["bearings/bearing", { vendor: "REV", type: "NEEDLE_ROLLER" }, "REV-21-2386.STEP"],
    ["bearings/bearing", { vendor: "THRIFTYBOT", type: "NEEDLE_ROLLER", size: "IN_7_8" }, "TTB-0081.step"],
    ["bearings/bearing", { vendor: "REV", type: "V_GROOVE" }, "REV-29-1014.STEP"],
    ["bearings/bearing", { vendor: "WCP", type: "LINEAR", size: "IN_3_8" }, "WCP-0244.step"],
    ["bearings/bearing", { vendor: "WCP", type: "LINEAR", size: "IN_1_2" }, "WCP-0245.step"],
    ["bearings/bearing", { vendor: "WCP", type: "LINEAR", size: "IN_3_4" }, "WCP-1910.step"],
    ["bearings/bearing", { vendor: "WCP", type: "LINEAR", size: "IN_1" }, "WCP-0246.step"],
    ["ftcBearings/bearing", { vendor: "GOBILDA", type: "V_GROOVE", dimensions: "MM_10_5_X_6" }, "1609-0610-0004.STEP"],
    ["ftcBearings/bearing", { vendor: "GOBILDA", type: "V_GROOVE", dimensions: "MM_13_X_6" }, "1609-0613-0004.STEP"],
    ["bushings/bushing", { vendor: "WCP", type: "DRILL", size: "IN_0_159" }, "WCP-0320.step"],
    ["bushings/bushing", { vendor: "THRIFTYBOT", type: "DRILL", size: "IN_0_191" }, "TTB-0016-3-16.step"],
    ["bushings/bushing", { vendor: "REV", type: "CONCENTRIC" }, "REV-21-1030.STEP"],
    ["bushings/bushing", { vendor: "REV", type: "ECCENTRIC" }, "REV-21-1029.STEP"]
])("%s %j measures its vendor's model", async (label, choices, step) => {
    const [set, studio] = label.split("/") as [string, string];
    const ref = (await partSetStudios(config, set)).find((each) => each.studio.name === studio)!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const made = sortedSizes(model.solids.bounds(parts.map((body) => body.shape!.solid!)));
    const sold = sortedSizes((await readStep(fs.readFileSync(join(config.codeDir, ref.partSet.folder, "vendor", step)))).bounds);
    // The slots of the tube nuts' models round out at the rim
    const tolerance = studio === "tubeNut" ? 0.17e-3 : 0.05e-3;
    sold.forEach((size, index) => expect(Math.abs(made[index]! - size / 1000)).toBeLessThan(tolerance));
}, 60_000);

it("draws a screw's cosmetic thread as far up its shank as it's threaded, and a nut's in its bore", async () => {
    const fasteners = await partSetStudios(config, "fasteners");
    const mesh = (name: string, choices: Record<string, string>) => {
        const ref = fasteners.find((each) => each.studio.name === name)!;
        return meshPart(build(evaluator, ref, configuration(ref.studio, { size: "NO_10_32", ...choices })));
    };
    const screw = mesh("screw", { head: "SOCKET", length: "IN_3" });
    const threads = screw.primitives.flatMap((primitive) => primitive.thread ?? []);
    expect(threads).toHaveLength(1);
    const thread = threads[0]!;
    expect(thread.pitch).toBeCloseTo(0.0254 / 32, 9);
    expect(thread.axis).toEqual([0, 0, 1]);
    expect(thread.depth).toBeGreaterThan(0.02);
    expect(thread.depth).toBeLessThan(0.03);
    // The viewers draw it from the mesh file
    expect(pageMesh(screw).primitives.flatMap((primitive) => primitive.thread ?? [])).toEqual([thread]);
    const plain = { ...screw, primitives: screw.primitives.map((primitive) => ({ ...primitive, thread: undefined })) };
    expect(draw(screw, "iso", 300).pixels).not.toEqual(draw(plain, "iso", 300).pixels);
    // Too fine to see, it's left out rather than drawn as noise
    expect(draw(screw, "iso", 70, 40).pixels).toEqual(draw(plain, "iso", 70, 40).pixels);

    expect(mesh("nut", { type: "HEX" }).primitives.filter((primitive) => primitive.thread)).toHaveLength(1);
}, 60_000);

it("shades a cosmetic thread right-handed, and nothing past its ends", () => {
    const thread: CosmeticThread = { origin: [0, 0, 0], axis: [0, 0, 1], xAxis: [1, 0, 0], pitch: 1, depth: 5 };
    const start = threadAt(thread, 1, 0, 1.1)!;
    // A quarter turn counterclockwise, seen from the end of its axis, rises a quarter pitch
    const quarter = threadAt(thread, 0, 1, 1.35)!;
    expect(quarter.tilt).toBeCloseTo(start.tilt, 9);
    expect(quarter.shade).toBeCloseTo(start.shade, 9);
    expect(threadAt(thread, 1, 0, -0.1)).toBeUndefined();
    expect(threadAt(thread, 1, 0, 5.1)).toBeUndefined();
});

it("writes a catalog FRCDesignApp loads: each configuration's thumbnails and STEP file, named in index.json", async () => {
    const output = fs.mkdtempSync(path.join(os.tmpdir(), "fs-render-")).replace(/\\/g, "/");
    const code = await renderCommand(config, {
        targets: ["bearings/bearing"],
        set: ["vendor=WCP", "type=FLANGED", "bore=ROUND", "size=MM_30"],
        all: true,
        checkAll: false,
        step: false,
        view: "iso",
        size: 640,
        limit: 60,
        output
    });
    expect(code).toBe(0);
    const index = JSON.parse(fs.readFileSync(`${output}/index.json`, "utf8")) as {
        configurations: { studio: string; configuration: Record<string, string>; files: Record<string, string> }[];
    };
    expect(index.configurations.length).toBeGreaterThan(0);
    for (const entry of index.configurations) {
        expect(entry.studio).toBe("bearing");
        expect(entry.configuration).toMatchObject({ vendor: "WCP", type: "FLANGED", size: "MM_30" });
        expect(Object.keys(entry.files).sort()).toEqual(["300x300", "70x40", "json", "step"]);
        for (const [kind, size] of [["300x300", [300, 300]], ["70x40", [70, 40]]] as const) {
            const png = fs.readFileSync(`${output}/${entry.files[kind]}`);
            expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(size);
        }
        const metadata = JSON.parse(fs.readFileSync(`${output}/${entry.files.json}`, "utf8")) as { bounds: { size: Vec3 } };
        const [diameter, width] = diameterAndWidth((await readStep(fs.readFileSync(`${output}/${entry.files.step}`))).bounds);
        const sizes = [...metadata.bounds.size].sort((a, b) => a - b);
        // Written in millimeters, from a model in meters
        expect(Math.abs(diameter / 1000 - sizes[2]!)).toBeLessThan(1e-6);
        expect(Math.abs(width / 1000 - sizes[0]!)).toBeLessThan(1e-6);
    }
    fs.rmSync(output, { recursive: true, force: true });
}, 120_000);

it("writes a 3D page of the configurations rendered, each option of an --each input among them", async () => {
    const output = fs.mkdtempSync(path.join(os.tmpdir(), "fs-render-")).replace(/\\/g, "/");
    const args = { targets: ["bearings/bearing"], set: ["vendor=GENERIC"], each: ["bore"], all: false, checkAll: false, step: false, view: "iso", size: 64, limit: 60 };
    expect(await renderCommand(config, { ...args, output })).toBe(0);
    const page = fs.readFileSync(`${output}/index.html`, "utf8");
    const data = JSON.parse(/<script type="application\/json" id="parts-data">([\s\S]*?)<\/script>/.exec(page)![1]!) as {
        parts: { target: string; configuration: Record<string, string>; mesh: { primitives: { positions: string }[] } }[];
    };
    expect(new Set(data.parts.map((part) => part.configuration.bore))).toEqual(new Set(["HEX", "ROUNDED_HEX", "ROUND"]));
    for (const part of data.parts) {
        expect(part.target).toBe("bearings/bearing");
        expect(part.configuration.vendor).toBe("GENERIC");
        expect(Buffer.from(part.mesh.primitives[0]!.positions, "base64").length).toBeGreaterThan(0);
    }
    // An Artifact's page fetches its data from parts.json
    expect(await renderCommand(config, { ...args, each: [], artifact: true, output: `${output}/artifact` })).toBe(0);
    expect(fs.readFileSync(`${output}/artifact/index.html`, "utf8")).not.toContain("<!doctype");
    expect(JSON.parse(fs.readFileSync(`${output}/artifact/parts.json`, "utf8")).parts).toHaveLength(1);
    fs.rmSync(output, { recursive: true, force: true });
}, 120_000);

it("shows what's wrong with a configuration its feature refuses, on the page and in a picture", async () => {
    const output = fs.mkdtempSync(path.join(os.tmpdir(), "fs-render-")).replace(/\\/g, "/");
    const args = { targets: ["customPulleys/customPulley"], all: false, checkAll: false, step: false, view: "iso", size: 64, limit: 60, output };
    expect(await renderCommand(config, { ...args, set: ["boreType=HEX_CUSTOM", "hexWidth=2 in"] })).toBe(1);
    expect(fs.readdirSync(output).filter((file) => file.endsWith(".png"))).toHaveLength(1);
    const page = fs.readFileSync(`${output}/index.html`, "utf8");
    const { parts } = JSON.parse(/<script type="application\/json" id="parts-data">([\s\S]*?)<\/script>/.exec(page)![1]!) as {
        parts: { mesh: PageMesh }[];
    };
    expect(parts).toHaveLength(1);
    expect(parts[0]!.mesh.status).toEqual({
        type: "ERROR",
        message: "Bore is bigger than the pulley, shrink it or add teeth.",
        parameters: ["teeth", "hexWidth"]
    });
    expect(parts[0]!.mesh.highlights!.primitives.length).toBeGreaterThan(1);
    fs.rmSync(output, { recursive: true, force: true });
    // As VS Code's preview builds it
    const built = await new PartBuilder(config).build("customPulleys/customPulley", { boreType: "HEX_CUSTOM", hexWidth: "2 in" });
    expect(built.mesh.status?.type).toBe("ERROR");
}, 120_000);

it("builds the part a configuration panel chooses, and an audit's parts", async () => {
    const builder = new PartBuilder(config);
    // A choice the panel shows but the configuration doesn't offer takes what the panel shows
    const part = await builder.build("bearings/bearing", { vendor: "GENERIC", bore: "HEX", seal: "NOT_AN_OPTION" });
    expect(part.configuration).toMatchObject({ vendor: "GENERIC", bore: "HEX" });
    expect(part.configuration.seal).not.toBe("NOT_AN_OPTION");
    expect(part.key).toBe(`bearings/bearing:${part.label}`);
    const path = join(config.codeDir, "bearings", "bearings.fs");
    // What's chosen, then the default; a studio which doesn't offer the choices has its default alone
    const { parts, open } = (await featureParts(config, path, "libraryBearing", { vendor: "WCP", bore: "ROUND", size: "MM_35" }))!;
    expect(parts.map((each) => [each.target, each.configuration.vendor])).toEqual([
        ["bearings/bearing", "WCP"],
        ["bearings/bearing", "GENERIC"],
        ["bearings/thrustBearing", "GENERIC"],
        ["ftcBearings/bearing", "GOBILDA"]
    ]);
    expect(Object.keys(open)).toEqual(["bearings/bearing"]);
    expect(parts[0]!.facts).toContainEqual(["Part number", "WCP-1471", expect.stringMatching(/^https:/)]);
    for (const [view] of PICTURE_VIEWS) expect(parts[0]!.pictures[view]).toMatch(/^data:image\/png;base64,/);
    await expect(featureParts(config, path, "libraryBearing", { size: "NOT_AN_OPTION" })).rejects.toThrow("isn't offered");
    expect(await featureParts(config, join(config.codeDir, "uiTestBench", "uiTestBench.local.fs"))).toBeUndefined();
}, 120_000);

it("a release's render source renders alone what the repo renders", async () => {
    const partSet = config.parts.find((each) => each.name === "bearings")!;
    const source = await renderSource(config, partSet, "bearings/v1.0.0");
    const choices = { vendor: "WCP", type: "FLANGED", bore: "ROUND", size: "MM_35" };
    // Only the source's files, as the browser and the renderer Container have
    const alone = renderPart(sourceEvaluator(JSON.parse(JSON.stringify(source))), source, "bearing", choices);
    const ref = studios.get("bearings/bearing")!;
    const direct = partFiles(build(evaluator, ref, configuration(ref.studio, choices)));
    for (const kind of PART_FILE_KINDS) expect(alone.files[kind]).toEqual(direct.files[kind]);
    expect(Object.keys(source.files).some((file) => file.startsWith("fs/std/"))).toBe(true);
    expect(new TextEncoder().encode(JSON.stringify(source)).length).toBeLessThan(8 * 1024 * 1024);
}, 120_000);
