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

/** The Through Bore Gearbox's estimated weight, without motors. */
const THROUGH_BORE = 0.31;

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

const holesOf = (model: GeometryModel) => (metadata(model) as { parts: { threads?: { size: string }[] }[] }).parts[0]!.threads!.map(({ size }) => size);

it.each([
    ["max180Gearbox", "RATIO_1", "NEO", "MAX 180 Degree Gearbox (1:1)", "REV-25-2741", 0.324 + 0.425, [762]],
    ["max180Gearbox", "RATIO_2", "KRAKEN_X60", "MAX 180 Degree Gearbox (2:1)", "REV-25-2741", 0.292 + 0.564, [688]],
    ["throughBoreGearbox", "RATIO_1", "NEO_VORTEX", "Through Bore Gearbox - 2 Motor (1:1)", "REV-21-2099", THROUGH_BORE + 2 * 0.4445, [457, -457]],
    ["throughBoreGearbox", "RATIO_6", "NONE", "Through Bore Gearbox - 2 Motor (6:1)", "REV-21-2099", THROUGH_BORE, [457, -457]]
])("is a %s at %s with %s, one part with its motors where REV's are", async (studio, ratio, motor, name, partNumber, mass, motors) => {
    const model = await make("planetaries", { ratio, motor }, studio);
    const [part, ...others] = (metadata(model) as { parts: { name: string; partNumber: string; mass: number }[] }).parts;
    expect(others).toEqual([]);
    expect([part!.name, part!.partNumber]).toEqual([name, partNumber]);
    expect(part!.mass).toBeCloseTo(mass, 1);
    expect(model.solids.pieces(model.parts()[0]!.shape!.solid!)).toHaveLength(1);
    expect(holesOf(model)).toContain("#10-32");
    expect(originsOf(model)).toEqual(expect.arrayContaining([[0, 0, 0], [0, 0, 413], ...motors.map((x) => [x, 0, 413])]));
}, 60_000);

it.each([
    [{ stages: "STAGES_1", ratio1: "RATIO_3", output: "HEX_5MM", motor: "NONE" }, "UltraPlanetary (3:1)", 0.1355, 260, 3],
    [{ stages: "STAGES_3", ratio1: "RATIO_5", ratio2: "RATIO_5", ratio3: "RATIO_4", output: "HEX_5MM", motor: "NEO_550" }, "UltraPlanetary (100:1)", 0.2065 + 0.142, 460, 10]
])("is an UltraPlanetary %o, named by its ratio, with its cartridges' labels", async (choices, name, mass, top, decals) => {
    const model = await make("planetaries", choices, "ultraPlanetary");
    const [part, ...others] = (metadata(model) as { parts: { name: string; mass: number }[] }).parts;
    expect(others).toEqual([]);
    expect(part!.name).toBe(name);
    expect(part!.mass).toBeCloseTo(mass, 2);
    expect(model.solids.pieces(model.parts()[0]!.shape!.solid!)).toHaveLength(1);
    expect(meshPart(model).decals!).toHaveLength(decals);
    expect(originsOf(model).map(([, , z]) => z).sort((a, b) => a! - b!)).toEqual([-60, 0, top]);
}, 60_000);

it("ends an UltraPlanetary in a 1/2 in hex shaft", async () => {
    const model = await make("planetaries", { stages: "STAGES_1", ratio1: "RATIO_3", output: "HEX_1_2", motor: "NONE" }, "ultraPlanetary");
    expect(model.solids.pieces(model.parts()[0]!.shape!.solid!)).toHaveLength(1);
    expect(Math.min(...originsOf(model).map(([, , z]) => z!))).toBe(-511);
}, 60_000);

it.each([
    ["planetaryX", { stages: "STAGES_1", ratio1: "RATIO_3", motor: "NONE" }, 0.399, [-572, -569, 0]],
    ["thriftyCycloidal", { output: "FACE", motor: "NONE" }, 0.413, [0, 0, 254]],
    ["thriftyCycloidal", { output: "ADAPTER", motor: "KRAKEN_X44", wiring: "RING_TERMINALS" }, 0.871, [-162, 0, 314]]
] as const)("is one solid as a %s with %o", async (studio, choices, mass, origins) => {
    const model = await make("planetaries", choices, studio);
    const [part, ...others] = (metadata(model) as { parts: { mass: number }[] }).parts;
    expect(others).toEqual([]);
    expect(model.solids.pieces(model.parts()[0]!.shape!.solid!)).toHaveLength(1);
    expect(part!.mass).toBeCloseTo(mass, 2);
    expect(originsOf(model).map(([, , z]) => z).sort((a, b) => a! - b!)).toEqual(origins);
}, 60_000);
