/** The MAXPlanetary in full detail, built offline against the block MAXPlanetary it stands in for. */

import { beforeAll, expect, it } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { meshPart, metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import type { GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

let make: (set: string, choices: Record<string, string>, studio?: string) => Promise<GeometryModel>;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    make = async (set, choices, name = "maxPlanetary") => {
        const ref = (await partSetStudios(config, set)).find(({ studio }) => studio.name === name)!;
        return build(evaluator, ref, configuration(ref.studio, choices));
    };
}, 60_000);

const originsOf = (model: GeometryModel) => model.mateConnectors().map(({ coordSystem }) => coordSystem![0].map((value) => Math.round(value * 1e4)));

it("is one part where the block MAXPlanetary is, named by its ratio, with each cartridge's label", async () => {
    const detailed = await make("planetaries", { stages: "STAGES_2", ratio1: "RATIO_5", ratio2: "RATIO_9" });
    expect(originsOf(detailed)).toEqual(originsOf(await make("blockPlanetaries", { stages: "STAGES_2" })));
    const [part, ...others] = (metadata(detailed) as { parts: { name: string }[] }).parts;
    expect(others).toEqual([]);
    expect(part!.name).toBe("MAXPlanetary (45:1)");
    expect(detailed.solids.pieces(detailed.parts()[0]!.shape!.solid!)).toHaveLength(1);
    expect(meshPart(detailed).decals).toHaveLength(4);
}, 60_000);

it("takes the motors' own models, with their decals", async () => {
    const model = await make("planetaries", { stages: "STAGES_1", motor: "KRAKEN_X44", wiring: "RING_TERMINALS" });
    expect(model.parts()).toHaveLength(1);
    expect(model.solids.pieces(model.parts()[0]!.shape!.solid!)).toHaveLength(1);
    expect(meshPart(model).decals!.length).toBeGreaterThan(5);
}, 60_000);

it("is the MAX 90 Degree Gearbox, one part with its lettering, its output across its input", async () => {
    const model = await make("planetaries", {}, "max90Gearbox");
    const [part, ...others] = (metadata(model) as { parts: { name: string }[] }).parts;
    expect(others).toEqual([]);
    expect(part!.name).toBe("MAX 90 Degree Gearbox");
    expect(model.solids.pieces(model.parts()[0]!.shape!.solid!)).toHaveLength(1);
    expect(meshPart(model).decals).toHaveLength(1);
    expect(originsOf(model)).toEqual([
        [0, 0, 0],
        [0, -254, 318]
    ]);
}, 60_000);

it.each([
    ["RATIO_4", "NONE", "Sport Gearbox (4:1)", "am-3972_004_1_CN", 0.65, 58.3],
    ["RATIO_16", "CIM", "Sport Gearbox (16:1)", "am-3972_016_1_CN", 0.88 + 2.8, 71],
    ["RATIO_16", "KRAKEN_X60", "Sport Gearbox (16:1)", "am-3972_016_1_KX", 0.88 + 1.2 + 0.044, 71],
    ["RATIO_16", "NEO", "Sport Gearbox (16:1)", "am-3972_016_1_CN", 0.88 + 0.425 / 0.45359, 71]
])("is a Sport Gearbox %s with %s, as long as FRCDesignLib's", async (ratio, motor, name, partNumber, pounds, top) => {
    const model = await make("planetaries", { ratio, shaftLength: "IN_1", motor, wiring: "POWERPOLE_BOARD" }, "sportGearbox");
    const [part, ...others] = (metadata(model) as { parts: { name: string; partNumber: string; mass: number }[] }).parts;
    expect(others).toEqual([]);
    expect([part!.name, part!.partNumber]).toEqual([name, partNumber]);
    expect(part!.mass / 0.45359237).toBeCloseTo(pounds, 1);
    expect(model.solids.pieces(model.parts()[0]!.shape!.solid!)).toHaveLength(1);
    expect(model.solids.bounds([model.parts()[0]!.shape!.solid!])[0][2] * 1000).toBeCloseTo(-35.19, 1);
    const heights = model.mateConnectors().map(({ coordSystem }) => coordSystem![0][2] * 1000);
    expect(heights.sort((a, b) => a - b).map((height) => Math.round(height))).toEqual([-35, -10, Math.round(top)]);
}, 60_000);
