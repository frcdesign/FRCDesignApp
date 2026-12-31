/** SDS's block MK5i, built offline against FRCDesignLib's (docs in featurescripts/blockSwerves/blockSwerves.md). */

import { beforeAll, describe, expect, it } from "vitest";
import { sdsMk5i } from "../../../featurescripts/blockSwerves/lib/sdsMk5i.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "blockSwerves")).find((ref) => ref.studio.name === "sdsMk5i")!;
}, 60_000);

/** A configuration's one part, in meters, and its mate connectors' origins. */
function measure(choices: Record<string, string>) {
    const model = build(evaluator, studio, configuration(studio.studio, choices));
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const solid = parts[0]!.shape!.solid!;
    const [lo, hi] = model.solids.bounds([solid]);
    return { volume: model.solids.volume(solid).volume, lo, hi, mates: model.mateConnectors().map((mate) => mate.coordSystem![0]) };
}

const BARE = { driveMotor: "NONE", steerMotor: "NONE", lPlate: "NONE" };

it("asks its motors, then its L plate", () => {
    expect(sdsMk5i.defaults()).toEqual({ driveMotor: "KRAKEN_X60", steerMotor: "KRAKEN_X60", lPlate: "BELOW_FRAME", lPlateSpacing: "2 in", wheelAngle: "45 deg" });
});

describe("the module", () => {
    it.each([
        ["bare", BARE, 0.0015709343],
        ["by default", {}, 0.0020427548]
    ])("%s has the reference's volume and bounds", (_, choices, volume) => {
        const measured = measure(choices);
        expect(Math.abs(measured.volume / volume - 1)).toBeLessThan(0.01);
        // Its wheel is on the ground, at z 0, and its plate's corner is the origin
        [-0.189283, 0, 0].forEach((value, i) => expect(measured.lo[i]).toBeCloseTo(value, 3));
        [0, 0.189283, 0.156609].forEach((value, i) => expect(measured.hi[i]).toBeCloseTo(value, 3));
    });

    it("has a mate connector at the origin, and one on the frame's top face at its corner", () => {
        const { mates } = measure(BARE);
        expect(mates[0]).toEqual([0, 0, 0]);
        [0, 0, 0.09525].forEach((value, i) => expect(mates[1]![i]).toBeCloseTo(value, 9));
    });

    it.each(["KRAKEN_X60", "KRAKEN_X44", "NEO_VORTEX", "NEO"])("takes a %s to steer", (steerMotor) => {
        expect(measure({ ...BARE, steerMotor }).volume).toBeGreaterThan(measure(BARE).volume);
    });
});

describe("the L plate", () => {
    it("sits on the housing above the frame", () => {
        expect(measure({ ...BARE, lPlate: "ABOVE_FRAME" }).hi[2]).toBeCloseTo(0.15875, 6);
    });

    it("is where custom spacing puts it: below frame's, at 2 in", () => {
        const below = measure({ ...BARE, lPlate: "BELOW_FRAME" }).volume;
        expect(measure({ ...BARE, lPlate: "CUSTOM", lPlateSpacing: "2 in" }).volume).toBeCloseTo(below, 9);
        // 4 in puts its bottom 4.3125 in under the frame's top face, past the wheel
        expect(measure({ ...BARE, lPlate: "CUSTOM", lPlateSpacing: "4 in" }).lo[2]).toBeCloseTo((3.75 - 4.3125) * 0.0254, 6);
    });
});
