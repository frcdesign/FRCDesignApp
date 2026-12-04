/**
 * SDS's MK5n, MK5i, MK4 and MK4i swerve modules, built offline as `fs render` builds them (on OpenCascade): each default and a
 * few variants are one part, and a default without motors fills the box SDS's own model does.
 */

import { beforeAll, expect, it } from "vitest";
import { MOTORS, partFor } from "../../../featurescripts/motorParts/motorPartTables.ts";
import { MODELS } from "../../../featurescripts/swerve/swerveTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { shapeBounds, volumeProperties, type Body } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

let evaluator: Evaluator;
let ref: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    [ref] = (await partSetStudios(config, "swerve")) as [StudioRef];
}, 60_000);

const parts = (choices: Record<string, string>): Body[] => build(evaluator, ref, configuration(ref.studio, choices)).parts();

it.each([
    // Measured from SDS's STEP files without motors, in mm: min and max corners, volume, and how much more is built
    { model: "SDS_MK5N", min: [0, 0, -95.3], max: [189.9, 158.8, 58.7], volume: 1_280_138, more: 1 },
    { model: "SDS_MK5I", min: [0, 0, -95.3], max: [189.3, 189.3, 61.4], volume: 1_435_715, more: 1 },
    // Its billet wheel's spokes are filled
    { model: "SDS_MK4", min: [6.3, 6.3, -91.5], max: [152.1, 152.1, 69.5], volume: 536_011, more: 1.2 },
    { model: "SDS_MK4I", min: [-2.9, -2.9, -91.5], max: [190.2, 190.2, 80.8], volume: 731_278, more: 1.08 },
])("builds $model without motors as one part in the box SDS's model fills", ({ model, min, max, volume, more }) => {
    const bodies = parts({ model, driveMotor: "NONE", steeringMotor: "NONE" });
    expect(bodies).toHaveLength(1);
    const [lo, hi] = shapeBounds([bodies[0]!.shape!]);
    for (const i of [0, 1, 2]) {
        expect(Math.abs(lo[i]! * 1000 - min[i]!), `${model} min ${i}`).toBeLessThan(5);
        expect(Math.abs(hi[i]! * 1000 - max[i]!), `${model} max ${i}`).toBeLessThan(5);
    }
    // Spokes are filled and screws left out, so within a tenth of what's expected
    const built = volumeProperties(bodies[0]!.shape!).volume * 1e9;
    expect(built / volume / more).toBeGreaterThan(0.9);
    expect(built / volume / more).toBeLessThan(1.1);
}, 180_000);

it.each<Record<string, string>>([
    { model: "SDS_MK5N" },
    { model: "SDS_MK5I", steeringMotor: "KRAKEN_X60", liftKit: "true", lPlate: "LOWERING_BLOCKS", cornerBlocks: "BOTH" },
    { model: "SDS_MK5N", layout: "B", lPlate: "ABOVE_FRAME", wheel: "BILLET_NEOPRENE", driveMotor: "NEO_VORTEX" },
    { model: "SDS_MK4", driveMotor: "FALCON_500", steeringMotor: "NEO", wheel: "COLSON" },
    { model: "SDS_MK4I", lPlate: "LOWERING_BLOCKS", cornerBlocks: "BELOW_FRAME" },
])("builds %j as one part", (choices) => {
    expect(parts(choices)).toHaveLength(1);
}, 180_000);

it.each(["SDS_MK5N", "SDS_MK4"])("weighs %s's default as SDS's published weight plus its motors", (model) => {
    const choices = configuration(ref.studio, { model });
    const info = metadata(build(evaluator, ref, choices)) as { parts: { mass: number; massOverridden?: boolean }[] };
    const pounds = MODELS.find((each) => each.model === model)!.weights![0]!.pounds;
    const motors = [choices.driveMotor, choices.steeringMotor].map((id) => partFor(MOTORS.find((motor) => motor.id === id)!, {}).mass);
    expect(info.parts[0]!.massOverridden).toBe(true);
    expect(info.parts[0]!.mass).toBeCloseTo(pounds * 0.45359237 + motors[0]! + motors[1]!, 6);
}, 180_000);
