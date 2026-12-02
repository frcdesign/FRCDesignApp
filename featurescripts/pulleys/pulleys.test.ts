/**
 * Pulleys, built offline as `fs render` builds them (on OpenCascade), measured against their vendors' STEP files: the
 * same size, and within a few percent of their volume (Robot pulley's grooves are a little shallower than most
 * vendors'). Molded and measured ones are checked against what was measured of their models, screws left out (their
 * STEP files aren't kept).
 */

import fs from "node:fs";
import zlib from "node:zlib";
import { beforeAll, expect, it } from "vitest";
import { loadConfig } from "../../fs/src/cli/config.ts";
import { build, configuration, geometryEvaluator, partSetStudios, type StudioRef } from "../../fs/src/cli/render.ts";
import { occ, shapeBounds, subshapes, volumeProperties, type Vec3 } from "../../fs/src/eval/geometry.ts";
import type { Evaluator } from "../../fs/src/eval/index.ts";
import { nodeFiles } from "../../fs/src/util/node-files.ts";
import { join } from "../../fs/src/util/path.ts";
import { MEASURED } from "./pulleyTables.ts";

const config = loadConfig(nodeFiles, process.cwd());
let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    evaluator = await geometryEvaluator(config);
    [studio] = (await partSetStudios(config, "pulleys")) as [StudioRef];
}, 60_000);

/** A gzipped STEP file's bounds and volume, in millimeters, as OpenCascade reads it. */
function stepMeasures(file: string): { size: Vec3; volume: number } {
    const oc = occ();
    oc.FS.writeFile("/pulley.step", zlib.gunzipSync(fs.readFileSync(join(config.codeDir, "pulleys", "vendor", file))));
    const reader = new oc.STEPControl_Reader_1();
    reader.ReadFile("/pulley.step");
    reader.TransferRoots(new oc.Message_ProgressRange_1());
    const shape = reader.OneShape();
    const [lo, hi] = shapeBounds([shape]);
    const volume = volumeProperties(shape).volume;
    reader.delete();
    oc.FS.unlink("/pulley.step");
    return { size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], volume };
}

it.each([
    // A hex boss, the most used
    [{ bore: "HEX_1_2", teeth: "T24_ALUMINUM", width: "MM_9" }, "WCP-0564.step.gz"],
    // No boss: its hub runs to its ends
    [{ bore: "SPLINE_XS", teeth: "T12_ALUMINUM", width: "MM_9" }, "WCP-2576.step.gz"],
    [{ bore: "HEX_1_2", teeth: "T15_ALUMINUM", width: "MM_9" }, "WCP-1420.step.gz"],
    // Pockets, at the wider width
    [{ bore: "SPLINE_XS", teeth: "T36_ALUMINUM", width: "MM_15" }, "WCP-2262.step.gz"]
])("%j measures WCP's model", (choices, file) => {
    const model = build(evaluator, studio, configuration(studio.studio, choices));
    const [part] = model.parts();
    expect(model.parts()).toHaveLength(1);
    expect(part!.properties.get("PART_NUMBER")).toBe(file.replace(".step.gz", ""));
    const [lo, hi] = shapeBounds([part!.shape!]);
    const wcp = stepMeasures(file);
    for (const axis of [0, 1, 2]) expect(Math.abs((hi[axis]! - lo[axis]!) * 1000 - wcp.size[axis]!)).toBeLessThan(0.01);
    const volume = volumeProperties(part!.shape!).volume * 1e9;
    expect(Math.abs(volume / wcp.volume - 1)).toBeLessThan(0.03);
}, 120_000);

// Each molded pulley's volume in WCP's STEP file, in cubic millimeters, its screws left out
const MOLDED_VOLUMES: Record<string, number> = {
    "WCP-2036": 11301.7,
    "WCP-2037": 5955.6,
    "WCP-2038": 18235.8,
    "WCP-2039": 9472.4,
    "WCP-2040": 26855.7,
    "WCP-2041": 14179.2,
    "WCP-2042": 36858.8,
    "WCP-2043": 19243.8,
    "WCP-2044": 59224.4,
    "WCP-2045": 32080.8,
    "WCP-2046": 84132.2,
    "WCP-2047": 44684.9
};

// Slices: a 9 mm pulley, twice the layers, takes minutes to build here
it.each([
    [{ bore: "HXL", teeth: "T30_PLASTIC", width: "IN_5_16" }, "WCP-2037"],
    [{ bore: "HXL", teeth: "T60_PLASTIC", width: "IN_5_16" }, "WCP-2045"]
])("%j has WCP's model's pockets", (choices, partNumber) => {
    const model = build(evaluator, studio, configuration(studio.studio, choices));
    const [part] = model.parts();
    expect(model.parts()).toHaveLength(1);
    expect(part!.properties.get("PART_NUMBER")).toBe(partNumber);
    const volume = volumeProperties(part!.shape!).volume * 1e9;
    expect(Math.abs(volume / MOLDED_VOLUMES[partNumber]! - 1)).toBeLessThan(0.03);
}, 120_000);

// One of each vendor and belt, and each kind of bore their models give
it.each([
    [{ vendor: "WCP", belt: "GT2_3MM", bore: "HEX_1_2", teeth: "T36_ALUMINUM", width: "MM_9" }, "WCP-0663"],
    [{ vendor: "WCP", belt: "GT2_3MM", bore: "RS550", teeth: "T12_ALUMINUM", width: "MM_9" }, "WCP-0614"],
    [{ vendor: "WCP", belt: "HTD_5MM", bore: "KEY_8MM", teeth: "T18_ALUMINUM", width: "MM_9" }, "WCP-1659"],
    [{ vendor: "REV", belt: "GT2_3MM", bore: "KEY_8MM", teeth: "T16_ALUMINUM", width: "MM_15" }, "REV-21-1909"],
    [{ vendor: "AM", belt: "HTD_5MM", bore: "HEX_1_2", teeth: "T24_ALUMINUM", width: "MM_9" }, "am-4625"],
    [{ vendor: "AM", belt: "HTD_5MM", bore: "HEX_3_8", teeth: "T14_PLASTIC", width: "MM_9" }, "am-4960"],
    [{ vendor: "LAI", belt: "HTD_5MM", bore: "HEX_1_2", teeth: "T30_ALUMINUM_REINFORCED", width: "MM_9" }, "240329"],
    // TTB's 11T teeth are fuller than Robot pulley's: 7% of so small a pulley
    [{ vendor: "TTB", belt: "HTD_5MM", bore: "FALCON", teeth: "T11_ALUMINUM", width: "MM_18_5" }, "TTB-0062", 0.08],
    [{ vendor: "TTB", belt: "HTD_5MM", bore: "BEARING", teeth: "T48_ALUMINUM", width: "MM_18_5" }, "TTB-48T"]
])("%j measures its vendor's model, %s", (choices, partNumber, tolerance = 0.04) => {
    const model = build(evaluator, studio, configuration(studio.studio, choices));
    const [part] = model.parts();
    expect(model.parts()).toHaveLength(1);
    expect(part!.properties.get("PART_NUMBER")).toBe(partNumber);
    const measured = MEASURED[partNumber]!;
    const [lo, hi] = shapeBounds([part!.shape!]);
    // Its width exactly; across, a vendor's teeth may stand a little proud of Robot pulley's
    expect(Math.abs((hi[2]! - lo[2]!) * 1000 - measured.size[2])).toBeLessThan(0.01);
    for (const axis of [0, 1]) expect(Math.abs((hi[axis]! - lo[axis]!) * 1000 - measured.size[axis]!)).toBeLessThan(0.5);
    const volume = volumeProperties(part!.shape!).volume * 1e9;
    expect(Math.abs(volume / measured.volume - 1)).toBeLessThan(tolerance);
}, 120_000);

it("cuts a countersunk bore's cone smooth, not in steps", () => {
    // AndyMark's 24T aluminum pulley's 1/2 in. hex bore is countersunk 45° each side, from 6.35 mm to 7.747 mm
    const choices = { vendor: "AM", belt: "HTD_5MM", bore: "HEX_1_2", teeth: "T24_ALUMINUM", width: "MM_9" };
    const [part] = build(evaluator, studio, configuration(studio.studio, choices)).parts();
    const oc = occ();
    const cones = subshapes(part!.shape!, "FACE").filter((face) => {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        const found = surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_Cone && Math.abs(Math.abs(surface.Cone().Axis().Direction().Z()) - 1) < 1e-6;
        surface.delete();
        return found;
    });
    expect(cones.length).toBeGreaterThanOrEqual(2);
    const volume = volumeProperties(part!.shape!).volume * 1e9;
    expect(Math.abs(volume / MEASURED["am-4625"]!.volume - 1)).toBeLessThan(0.01);
}, 120_000);
