/**
 * The part sets' parts, built offline as `fs render` builds them (on OpenCascade): bearings measure what vendors' STEP
 * files do, and a catalog's files are what FRCDesignApp's loads read.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { build, configuration, featurePartsPage, PartBuilder, partSetStudios, renderCommand, type StudioRef } from "../../src/cli/render.ts";
import { PART_FILE_KINDS, partFiles, renderPart, sourceEvaluator } from "../../src/cli/render-part.ts";
import { renderSource } from "../../src/cli/render-source.ts";
import { occ, shapeBounds, toPlain, type Vec3 } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { join } from "../../src/util/path.ts";

let config: Config;
let evaluator: Evaluator;
let studios: Map<string, StudioRef>;

beforeAll(async () => {
    config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const refs = (await Promise.all(["bearings", "standoffs"].map((set) => partSetStudios(config, set)))).flat();
    studios = new Map(refs.map((ref) => [`${ref.partSet.name}/${ref.studio.name}`, ref]));
}, 60_000);

/** A STEP file's shape's bounds, read with OpenCascade, in the file's units. */
function stepBounds(bytes: Uint8Array): [Vec3, Vec3] {
    const oc = occ();
    oc.FS.writeFile("/read.step", bytes);
    const reader = new oc.STEPControl_Reader_1();
    reader.ReadFile("/read.step");
    reader.TransferRoots(new oc.Message_ProgressRange_1());
    const bounds = shapeBounds([reader.OneShape()]);
    reader.delete();
    oc.FS.unlink("/read.step");
    return bounds;
}

/** Its diameter (the largest size, twice) and its width, smallest. */
function diameterAndWidth([lo, hi]: [Vec3, Vec3]): [number, number] {
    const sizes = [0, 1, 2].map((i) => hi[i]! - lo[i]!).sort((a, b) => a - b);
    return [sizes[2]!, sizes[0]!];
}

it.each([
    ["bearings/bearing", { vendor: "REV", type: "FLANGED", bore: "ROUNDED_HEX", size: "IN_1_2" }, "REV-21-1916.STEP"],
    ["bearings/bearing", { vendor: "WCP", type: "FLANGED", bore: "ROUND", size: "MM_35" }, "WCP-1471.STEP"],
    ["bearings/specialtyBearing", { type: "FLANGED", size: "MM_30" }, "WCP-0299.STEP"]
])("%s %j measures its vendor's model", (label, choices, step) => {
    const ref = studios.get(label)!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
    // Vendors' STEP files here are in millimeters
    const [diameter, width] = diameterAndWidth(stepBounds(fs.readFileSync(join(config.codeDir, "bearings", "vendor", step))));
    expect(Math.abs(hi[0] - lo[0] - diameter / 1000)).toBeLessThan(0.05e-3);
    expect(Math.abs(hi[2] - lo[2] - width / 1000)).toBeLessThan(0.05e-3);
}, 60_000);

it.each([
    [{ vendor: "REV", size: "HEX_3_8", length: "IN_3_4" }, "REV-21-2062.STEP"],
    [{ vendor: "REV", size: "HEX_1_2", length: "IN_1_1_2" }, "REV-21-2810.STEP"]
])("standoffs %j measure REV's model %s", (choices, step) => {
    const ref = studios.get("standoffs/standoff")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
    const built = [0, 1, 2].map((i) => hi[i]! - lo[i]!).sort((a, b) => a - b);
    // OpenCascade reads them in millimeters
    const [stepLo, stepHi] = stepBounds(fs.readFileSync(join(config.codeDir, "standoffs", "vendor", step)));
    const measured = [0, 1, 2].map((i) => (stepHi[i]! - stepLo[i]!) / 1000).sort((a, b) => a - b);
    for (const i of [0, 1, 2]) expect(Math.abs(built[i]! - measured[i]!)).toBeLessThan(0.05e-3);
}, 60_000);

it.each([
    // Tapped through by its vendor; where its taps meet; and from each end, each tap a face of its own
    [{ vendor: "REV", size: "HEX_3_8", length: "IN_2" }, [["THROUGH", 0]]],
    [{ vendor: "MCMASTER", size: "ROUND_1_4", length: "IN_1_2" }, [["THROUGH", 0]]],
    [{ vendor: "WCP", size: "HEX_3_8", length: "IN_2" }, [["BLIND", 0.5], ["BLIND", 0.5]]],
    [{ vendor: "SWYFT", size: "ROUND_7_MM", length: "IN_3" }, [["BLIND", 0.75], ["BLIND", 0.75]]]
])("standoffs %j are tapped #10-32 %j, with cosmetic threads", (choices, taps) => {
    const ref = studios.get("standoffs/standoff")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const faces = new Set(model.parts().flatMap((body) => body.faces));
    const onFaces = model.attributes.filter((each) => faces.has(each.entity));
    const holes = onFaces
        .map((each) => ({ entity: each.entity, value: toPlain(each.value) as Record<string, any> }))
        .filter(({ value }) => typeof value === "object" && value !== null && value.tapSize === "#10-32");
    expect(holes.map(({ value }) => [value.endType, Math.round((value.tappedDepth / 0.0254) * 1000) / 1000])).toEqual(taps);
    // Each tapped face has its own cosmetic thread
    expect(new Set(holes.map(({ entity }) => entity)).size).toBe(taps.length);
    const cosmetic = new Set(onFaces.filter((each) => each.name !== undefined).map((each) => each.entity));
    for (const { entity } of holes) expect(cosmetic.has(entity)).toBe(true);
}, 60_000);

it("writes a catalog FRCDesignApp loads: each configuration's thumbnails and STEP file, named in index.json", async () => {
    const output = fs.mkdtempSync(path.join(os.tmpdir(), "fs-render-")).replace(/\\/g, "/");
    const code = await renderCommand(config, {
        targets: ["bearings/specialtyBearing"],
        set: ["vendor=WCP", "type=FLANGED", "size=MM_30"],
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
        expect(entry.studio).toBe("specialtyBearing");
        expect(entry.configuration).toMatchObject({ vendor: "WCP", type: "FLANGED", size: "MM_30" });
        expect(Object.keys(entry.files).sort()).toEqual(["300x300", "70x40", "json", "step"]);
        for (const [kind, size] of [["300x300", [300, 300]], ["70x40", [70, 40]]] as const) {
            const png = fs.readFileSync(`${output}/${entry.files[kind]}`);
            expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(size);
        }
        const metadata = JSON.parse(fs.readFileSync(`${output}/${entry.files.json}`, "utf8")) as { bounds: { size: Vec3 } };
        const [diameter, width] = diameterAndWidth(stepBounds(fs.readFileSync(`${output}/${entry.files.step}`)));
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

it("builds the part a configuration panel chooses, and an audit's parts", async () => {
    const builder = new PartBuilder(config);
    // A choice the panel shows but the configuration doesn't offer takes what the panel shows
    const part = await builder.build("bearings/bearing", { vendor: "GENERIC", bore: "HEX", seal: "NOT_AN_OPTION" });
    expect(part.configuration).toMatchObject({ vendor: "GENERIC", bore: "HEX" });
    expect(part.configuration.seal).not.toBe("NOT_AN_OPTION");
    expect(part.key).toBe(`bearings/bearing:${part.label}`);
    const page = await featurePartsPage(config, join(config.codeDir, "bearings", "bearings.fs"));
    for (const target of ["bearings/bearing", "bearings/specialtyBearing", "ftcBearings/bearing"]) expect(page).toContain(`"target":"${target}"`);
    expect(await featurePartsPage(config, join(config.codeDir, "uiTestBench", "uiTestBench.local.fs"))).toBeUndefined();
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
