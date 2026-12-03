/**
 * Pulleys, built offline as `fs render` builds them (on OpenCascade), measured against what was measured of their
 * vendors' STEP files, which aren't kept: the same size, and within a few percent of their volume (Robot pulley's
 * grooves are a little shallower than most vendors'). Molded and measured ones' screws are left out. The turned kind's
 * pulleys are checked here, the molded ones in molded.test.ts.
 */

import { beforeAll, expect, it } from "vitest";
import { loadConfig } from "../../fs/src/cli/config.ts";
import { build, configuration, geometryEvaluator, partSetStudios, type StudioRef } from "../../fs/src/cli/render.ts";
import { occ, shapeBounds, subshapes, volumeProperties, type Vec3 } from "../../fs/src/eval/geometry.ts";
import type { Evaluator } from "../../fs/src/eval/index.ts";
import { nodeFiles } from "../../fs/src/util/node-files.ts";
import { itBuildsKind } from "./lib/kindTests.ts";
import { TURNED } from "./lib/turned.ts";
import { MEASURED } from "./pulleyTables.ts";

const config = loadConfig(nodeFiles, process.cwd());
let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    evaluator = await geometryEvaluator(config);
    [studio] = (await partSetStudios(config, "pulleys")) as [StudioRef];
}, 60_000);

/**
 * WCP's aluminum HTD pulleys' sizes and volumes, in millimeters, as OpenCascade read their STEP files
 * (`https://wcproducts.info/files/frc/cad/<part number>.step`).
 */
const WCP_MODELS: Record<string, { size: Vec3; volume: number }> = {
    "WCP-0564": { size: [42, 42, 14.2875], volume: 11696.6 },
    "WCP-2576": { size: [23, 23, 14.288], volume: 2396.5 },
    "WCP-1420": { size: [28, 28, 14.2875], volume: 3018.6 },
    "WCP-2262": { size: [60, 60, 22.225], volume: 24715.1 }
};

it.each([
    // A hex boss, the most used
    [{ bore: "HEX_1_2", teeth: "T24_ALUMINUM", width: "MM_9" }, "WCP-0564"],
    // No boss: its hub runs to its ends
    [{ bore: "SPLINE_XS", teeth: "T12_ALUMINUM", width: "MM_9" }, "WCP-2576"],
    [{ bore: "HEX_1_2", teeth: "T15_ALUMINUM", width: "MM_9" }, "WCP-1420"],
    // Pockets, at the wider width
    [{ bore: "SPLINE_XS", teeth: "T36_ALUMINUM", width: "MM_15" }, "WCP-2262"]
])("%j measures WCP's model", (choices, partNumber) => {
    const model = build(evaluator, studio, configuration(studio.studio, choices));
    const [part] = model.parts();
    expect(model.parts()).toHaveLength(1);
    expect(part!.properties.get("PART_NUMBER")).toBe(partNumber);
    const [lo, hi] = shapeBounds([part!.shape!]);
    const wcp = WCP_MODELS[partNumber]!;
    for (const axis of [0, 1, 2]) expect(Math.abs((hi[axis]! - lo[axis]!) * 1000 - wcp.size[axis]!)).toBeLessThan(0.01);
    const volume = volumeProperties(part!.shape!).volume * 1e9;
    expect(Math.abs(volume / wcp.volume - 1)).toBeLessThan(0.03);
}, 120_000);

itBuildsKind(TURNED);

// AndyMark's 39T kit, which no kind builds, is left to `fs render`: from its layers, it takes minutes to build here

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
