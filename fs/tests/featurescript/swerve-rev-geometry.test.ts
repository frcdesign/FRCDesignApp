/**
 * REV's MAXSwerve, built offline as `fs render` builds it (on OpenCascade): each configuration is one part, the size of
 * the module FRCDesign's Swerve document models.
 */

import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { shapeBounds, volumeProperties, type Vec3 } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

let config: Config;
let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "swerve")).find((ref) => ref.studio.name === "swerveModule")!;
}, 60_000);

// The Swerve document's REV MAXSwerve (Full Detail) assembly, as exported to STEP, in the feature's frame (mm): layout
// A, a NEO Vortex, the spiky wheel and the motor controller bracket. Its solids' volumes sum to 635,289 mm³.
const MEASURED: [Vec3, Vec3] = [
    [0, 0, -65.305],
    [133.096, 196.85, 127.336]
];
const FOOTPRINT = 133.096;
const TOLERANCE = 3;
const KRAKEN_X60 = 0.5443;
const NEO_550 = 0.142;

/** One configuration's part: its bounds in mm, its volume in mm³, and its part number and mass in kg. */
function module(choices: Record<string, string>): { bounds: [Vec3, Vec3]; volume: number; partNumber?: string; mass?: number } {
    const model = build(evaluator, studio, configuration(studio.studio, { vendor: "REV", ...choices }));
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const [lo, hi] = shapeBounds([parts[0]!.shape!]);
    const mm = (point: Vec3): Vec3 => point.map((value) => value * 1000) as Vec3;
    const { partNumber, mass } = (metadata(model).parts as { partNumber?: string; mass?: number }[])[0]!;
    return { bounds: [mm(lo), mm(hi)], volume: volumeProperties(parts[0]!.shape!).volume * 1e9, partNumber, mass };
}

const expectNear = (actual: Vec3, expected: Vec3): void => {
    actual.forEach((value, i) => expect(Math.abs(value - expected[i]!)).toBeLessThan(TOLERANCE));
};

it.each([
    ["A", MEASURED],
    ["B", MEASURED.map(([x, y, z]) => [y, x, z]) as [Vec3, Vec3]]
])("the MAXSwerve, layout %s, with a NEO Vortex and its bracket, measures the vendor's model", (layout, [lo, hi]) => {
    const { bounds, volume } = module({ layout, driveMotor: "NEO_VORTEX", wheel: "SPIKY", controllerBracket: "true" });
    expectNear(bounds[0], lo);
    expectNear(bounds[1], hi);
    // Gears, pulleys and the wheel are cylinders, fuller than the vendor's
    expect(volume / 635_289).toBeGreaterThan(0.9);
    expect(volume / 635_289).toBeLessThan(1.4);
}, 600_000);

it.each<Record<string, string>>([{}, { driveMotor: "FALCON_500", wheel: "MOLDED" }, { layout: "B", driveMotor: "NEO", wheel: "TREADED" }])(
    "the MAXSwerve %j is one part in the frame's corner, on the floor",
    (choices) => {
        const { bounds, partNumber, mass } = module(choices);
        expectNear(bounds[0], [0, 0, MEASURED[0][2]]);
        expect(Math.abs(bounds[1][0] - FOOTPRINT)).toBeLessThan(TOLERANCE);
        expect(Math.abs(bounds[1][1] - FOOTPRINT)).toBeLessThan(TOLERANCE);
        expect(partNumber).toBe("REV-21-3005");
        if (Object.keys(choices).length === 0) {
            // REV's published weight without motors, then the default's Kraken X60 and NEO 550 as published
            expect(mass).toBeCloseTo(2.853884 * 0.45359237 + KRAKEN_X60 + NEO_550, 6);
        }
    },
    600_000
);
