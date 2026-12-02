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
import { meshPart, metadata } from "../../src/cli/part-mesh.ts";
import { pageMesh } from "../../src/cli/part-page.ts";
import { render } from "../../src/cli/raster.ts";
import { PART_FILE_KINDS, partFiles, renderPart, sourceEvaluator } from "../../src/cli/render-part.ts";
import { renderSource } from "../../src/cli/render-source.ts";
import { geometryType, occ, shapeBounds, toPlain, volumeProperties, type Vec3 } from "../../src/eval/geometry.ts";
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
    studios = new Map(
        (await Promise.all(["bearings", "fasteners", "tubePlugs"].map((set) => partSetStudios(config, set))))
            .flat()
            .map((ref) => [`${ref.partSet.name}/${ref.studio.name}`, ref])
    );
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

it("tube plugs are their section and length, less their holes", async () => {
    const { PLUGS, LENGTH, TABLE } = await import("../../../featurescripts/tubePlugs/tubePlugTables.ts");
    const ref = studios.get("tubePlugs/tubePlug")!;
    for (const [key, plug] of PLUGS.items()) {
        const model = build(evaluator, ref, configuration(ref.studio, TABLE.shown(key)));
        const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
        const inches = [0, 1, 2].map((i) => (hi[i]! - lo[i]!) / 0.0254);
        expect(inches[0]).toBeCloseTo(plug.section[0], 4);
        expect(inches[1]).toBeCloseTo(plug.section[1], 4);
        expect(inches[2]).toBeCloseTo(LENGTH, 4);
        const volume = volumeProperties(model.parts()[0]!.shape!).volume / 0.0254 ** 3;
        // Each hole takes something out of the block
        expect(volume).toBeLessThan(plug.section[0] * plug.section[1] * LENGTH - 0.01 * (plug.endHoles.length + plug.sideHoles.length));
    }
}, 300_000);

it.each([
    // Its center end hole and both side holes cross, and two of its end holes are clearance holes
    [{ vendor: "TTB", dimensions: "TUBE_1X1", wall: "WALL_1_8" }, 5, 2],
    [{ vendor: "TTB", dimensions: "TUBE_2X2", wall: "WALL_1_8" }, 15, 0]
])("tube plug %j marks its holes tapped #10-32 or #10 clearance", (choices, tappedCount, clearanceCount) => {
    const ref = studios.get("tubePlugs/tubePlug")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const holes = new Map<string, { attribute: Record<string, unknown>; faces: string[] }>();
    for (const each of model.attributes) {
        if (each.name !== undefined) continue;
        const attribute = toPlain(each.value) as Record<string, unknown>;
        const hole = holes.get(attribute.attributeId as string) ?? { attribute, faces: [] };
        hole.faces.push(each.entity);
        holes.set(attribute.attributeId as string, hole);
    }
    const threaded = new Set(model.attributes.filter((each) => each.name === "cosmeticThreadAttribute").map((each) => each.entity));
    const tapped = [...holes.values()].filter((hole) => hole.attribute.isTappedHole === true);
    const clearance = [...holes.values()].filter((hole) => hole.attribute.isTappedHole === false);
    expect([tapped.length, clearance.length]).toEqual([tappedCount, clearanceCount]);
    const faces = [...holes.values()].flatMap((hole) => hole.faces);
    // No face is two holes'
    expect(new Set(faces).size).toBe(faces.length);
    for (const hole of holes.values()) {
        expect(hole.faces.length).toBeGreaterThan(0);
        for (const face of hole.faces) expect(geometryType(model, face)).toBe("CYLINDER");
        expect(hole.attribute.endType).toBe("THROUGH");
        expect(hole.attribute.standardComponentSizeDesignation).toBe("#10");
    }
    for (const hole of tapped) {
        expect(hole.attribute.holeDiameter).toBeCloseTo(0.159 * 0.0254, 9);
        expect(hole.attribute.tapSize).toContain("#10");
        for (const face of hole.faces) expect(threaded.has(face)).toBe(true);
    }
    for (const hole of clearance) {
        expect(hole.attribute.holeDiameter).toBeCloseTo(0.201 * 0.0254, 9);
        for (const face of hole.faces) expect(threaded.has(face)).toBe(false);
    }
}, 120_000);

it("draws a screw's and a nut's cosmetic threads as helices at their pitch, outside the shank and inside the bore", () => {
    const pitch = 0.0254 / 20;
    const major = 0.0254 / 4;
    for (const [label, choices, external] of [
        ["fasteners/screw", { size: "QUARTER_20", head: "SOCKET", length: "IN_1_5" }, true],
        ["fasteners/nut", { size: "QUARTER_20" }, false]
    ] as const) {
        const ref = studios.get(label)!;
        const model = build(evaluator, ref, configuration(ref.studio, choices));
        const mesh = meshPart(model);
        expect(mesh.threads.length).toBeGreaterThan(0);
        const points = mesh.threads.flat();
        // Both fasteners' threads run along Z, about the origin
        const radii = points.map(([x, y]) => Math.hypot(x, y));
        for (const radius of radii) {
            if (external) expect(radius).toBeGreaterThan(major / 2);
            else expect(radius).toBeLessThan(major / 2);
            expect(Math.abs(radius - major / 2)).toBeLessThan(major * 0.15);
        }
        // A turn a pitch: right-handed, so the angle grows with Z
        const line = mesh.threads[0]!;
        const turn = (Math.atan2(line[1]![1], line[1]![0]) - Math.atan2(line[0]![1], line[0]![0]) + 2 * Math.PI) % (2 * Math.PI);
        expect((turn / (2 * Math.PI)) * pitch).toBeCloseTo(line[1]![2] - line[0]![2], 9);
        // As long as the thread its hole attribute says, or the nut is tall
        const zs = points.map((p) => p[2]);
        const span = Math.max(...zs) - Math.min(...zs);
        const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
        const thread = ((metadata(model).parts as { threads: { depth?: number }[] }[])[0]!.threads[0] ?? {}) as { depth?: number };
        if (external) expect(span).toBeCloseTo(thread.depth!, 3);
        else expect(span).toBeGreaterThan((hi[2] - lo[2]) * 0.5);
        // The page carries them as line segments
        expect(Buffer.from(pageMesh(mesh).threads, "base64").length).toBeGreaterThan(0);
        // And the PNG draws them, and mate connectors, only when asked
        const pixels = (options: Parameters<typeof render>[5]) => render(mesh, "iso", 96, 96, 2, options).pixels;
        const plain = pixels({ threads: false });
        expect(pixels({ threads: true })).not.toEqual(plain);
        expect(pixels({ threads: false, mateConnectors: true })).not.toEqual(plain);
    }
}, 120_000);
