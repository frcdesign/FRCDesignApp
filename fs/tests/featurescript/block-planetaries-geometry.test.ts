/**
 * The block planetaries, built offline, measure what FRCDesignLib's block document's do in the same configurations:
 * their volumes and bounds here are Onshape's, read from it.
 */

import { beforeAll, describe, expect, it } from "vitest";
import * as DEFINITION from "../../../featurescripts/blockPlanetaries/blockPlanetaryTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { MOTORS } from "../../../featurescripts/blockMotors/blockMotorTables.ts";
import { expectHolesMarked } from "./block-modules.ts";

const INCH = 0.0254;

let evaluator: Evaluator;
let studios: Map<string, StudioRef>;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studios = new Map((await partSetStudios(config, "blockPlanetaries")).map((ref) => [ref.studio.name, ref]));
}, 60_000);

const kitBounds = (bottom: number, top: number) => [
    [-1.21875, -1, bottom],
    [1.21875, 1, top]
];
const pxBounds = (bottom: number, top: number, left = -1) => [
    [left, -1.25, bottom],
    [1, 1.25, top]
];

describe("block planetaries", () => {
    it.each([
        ["maxPlanetary", { inputKit: "STANDARD", stages: "STAGES_3", output: "HEX_BORE" }, 11.9795, 16, kitBounds(-2.25, 0.75)],
        ["maxPlanetary", { inputKit: "VORTEX", stages: "STAGES_2", output: "HEX_BORE" }, 8.1214, 10, kitBounds(-1.75, 0.2756)],
        ["maxPlanetary", { inputKit: "X44_MINION", stages: "STAGES_1", output: "HEX_BORE" }, 9.4291, 16, kitBounds(-1.25, 1.125)],
        ["maxPlanetary", { inputKit: "MOTOR_775_550", stages: "STAGES_4", output: "HEX_BORE" }, 14.2827, 16, kitBounds(-2.75, 0.8681)],
        [
            "maxPlanetary",
            { inputKit: "STANDARD", stages: "STAGES_1", output: "MAX_90_DEGREE_GEARBOX" },
            16.9309, 14,
            [
                [-1.25, -1, -3],
                [1.25, 1, 0.75]
            ]
        ],
        ["planetaryX", { input: "MOTOR", stages: "STAGES_1" }, 10.7827, 30, pxBounds(-2.25, 0)],
        ["planetaryX", { input: "HEX_MALE", stages: "STAGES_2" }, 14.8409, 30, pxBounds(-3, 1.4961)],
        ["planetaryX", { input: "HEX_FEMALE", stages: "STAGES_3" }, 18.1422, 30, pxBounds(-3.75, 0)],
        ["planetaryX", { input: "GEARBOX_180_DEGREE", stages: "STAGES_1" }, 13.8325, 26, pxBounds(-2.25, 1.4961, -3.802)]
    ] as const)("%s %j measures the block document's", (name, choices, volume, holes, bounds) => {
        const ref = studios.get(name)!;
        const model = build(evaluator, ref, configuration(ref.studio, choices));
        const parts = model.parts();
        expect(parts).toHaveLength(1);
        const solid = parts[0]!.shape!.solid!;
        // The marked seams and bores, and the holes the 180 Degree Gearbox covers, are the difference
        expect(Math.abs(model.solids.volume(solid).volume / INCH ** 3 / volume - 1)).toBeLessThan(0.003);
        const [lo, hi] = model.solids.bounds([solid]);
        for (const axis of [0, 1, 2]) {
            expect(lo[axis]! / INCH).toBeCloseTo(bounds[0]![axis]!, 3);
            expect(hi[axis]! / INCH).toBeCloseTo(bounds[1]![axis]!, 3);
        }
        expect([...model.bodies.values()].filter((body) => body.bodyType === "MATE_CONNECTOR")).toHaveLength(2);
        expect(expectHolesMarked(model)).toEqual(new Map([["#10-32", holes]]));
    }, 60_000);

    it("offers each planetary's inputs, stages and outputs", () => {
        const { maxPlanetary, planetaryX } = DEFINITION.STUDIOS;
        expect(maxPlanetary.combinations().filter(({ motor }) => motor === "NONE")).toHaveLength(4 * 4 * 2);
        expect(maxPlanetary.defaults()).toEqual({ inputKit: "STANDARD", stages: "STAGES_3", output: "HEX_BORE", motor: "NONE", wiring: "POWERPOLE_BOARD" });
        expect(planetaryX.combinations().filter(({ motor }) => (motor ?? "NONE") === "NONE")).toHaveLength(4 * 3);
        expect(planetaryX.defaults()).toEqual({ input: "MOTOR", stages: "STAGES_1", motor: "NONE", wiring: "POWERPOLE_BOARD" });
    });

    it("offers the motors each input kit takes", () => {
        const motor = DEFINITION.STUDIOS.maxPlanetary.inputs.find(({ id }) => id === "motor")!;
        const offered = (inputKit: string) =>
            motor.options.filter(({ shownWhen }) => shownWhen === undefined || shownWhen.some((when) => when.inputKit === inputKit)).map(({ id }) => id);
        expect(offered("STANDARD")).toEqual(["NONE", "KRAKEN_X60", "NEO_VORTEX", "NEO_2_0", "FALCON_500_V1_V2", "FALCON_500_V3", "NEO", "NEO_1_0", "CIM"]);
        expect(offered("X44_MINION")).toEqual(["NONE", "KRAKEN_X44"]);
    });

    it.each([
        ["maxPlanetary", { inputKit: "X44_MINION", motor: "KRAKEN_X44" }, 1.125 * INCH + 0.075],
        ["planetaryX", { input: "MOTOR", motor: "NEO" }, MOTORS.NEO!.shape.frontLength / 1000 + (MOTORS.NEO!.shape.back?.length ?? 0) / 1000]
    ] as const)("%s %j has its motor on its input, in the same part", (name, choices, top) => {
        const ref = studios.get(name)!;
        const model = build(evaluator, ref, configuration(ref.studio, choices));
        const [part, ...others] = model.parts();
        expect(others).toEqual([]);
        expect(model.solids.pieces(part!.shape!.solid!)).toHaveLength(1);
        expect(model.solids.bounds([part!.shape!.solid!])[1][2]).toBeCloseTo(top, 3);
    }, 60_000);
});
