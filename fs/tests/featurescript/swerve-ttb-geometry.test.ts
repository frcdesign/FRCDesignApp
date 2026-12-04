/**
 * The Thrifty Bot's Thrifty Swerve, built offline as `fs render` builds it (on OpenCascade): the default and a few
 * option variants, each one part, the size of the module measured from FRCDesignLib's STEP export.
 */

import { beforeAll, expect, it } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { shapeBounds, type Vec3 } from "../../src/eval/geometry.ts";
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

// The Part Studio's plates, turret and wheel placed as the model places them, in mm: the frame's corner at the origin,
// the top plate's far corner, the floor under the wheel and the top plate's top
const MEASURED: [Vec3, Vec3] = [
    [0, 0, -96.837],
    [179.436, 179.436, 57.151]
];
const TOLERANCE = 3;

/** Its one part's bounds, in mm. */
function built(choices: Record<string, string>): [Vec3, Vec3] {
    const parts = build(evaluator, ref, configuration(ref.studio, { vendor: "TTB", ...choices })).parts();
    expect(parts).toHaveLength(1);
    return shapeBounds([parts[0]!.shape!]).map((corner) => corner.map((each) => each * 1000)) as [Vec3, Vec3];
}

it("TTB's Thrifty Swerve without motors is one part the size of the measured module", () => {
    const [lo, hi] = built({ driveMotor: "NONE", steeringMotor: "NONE", wheel: "COLSON", cornerBlocks: "BELOW_FRAME" });
    for (const i of [0, 1, 2]) {
        expect(Math.abs(lo[i]! - MEASURED[0][i]!)).toBeLessThan(TOLERANCE);
        expect(Math.abs(hi[i]! - MEASURED[1][i]!)).toBeLessThan(TOLERANCE);
    }
}, 300_000);

it.each([[{}], [{ driveMotor: "NEO_VORTEX", steeringMotor: "KRAKEN_X44", wheel: "GRIPLOCK", lPlate: "NONE" }]])(
    "TTB's Thrifty Swerve %j is one part the size of the measured module, its motors standing on its top plate",
    (choices) => {
        const [lo, hi] = built(choices);
        for (const i of [0, 1, 2]) expect(Math.abs(lo[i]! - MEASURED[0][i]!)).toBeLessThan(TOLERANCE);
        for (const i of [0, 1]) expect(Math.abs(hi[i]! - MEASURED[1][i]!)).toBeLessThan(TOLERANCE);
        // A motor is far taller than the plate is thick
        expect(hi[2]! - MEASURED[1][2]!).toBeGreaterThan(50);
    },
    300_000
);
