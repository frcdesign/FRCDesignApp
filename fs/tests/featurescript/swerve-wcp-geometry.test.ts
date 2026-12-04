/**
 * WCP's swerve modules, built offline as `fs render` builds them (on OpenCascade): each configuration measured is one
 * part, the size of the STEP export it was measured from.
 */

import { beforeAll, expect, it } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { shapeBounds, volumeProperties } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

let evaluator: Evaluator;
let ref: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    ref = (await partSetStudios(config, "swerve")).find((each) => each.studio.name === "swerveModule")!;
}, 60_000);

const KRAKENS = { driveMotor: "KRAKEN_X60", steeringMotor: "KRAKEN_X60" };

it.each([
    // Each export of FRCDesign's WCP Swerve X2 assembly: its bounds in the feature's frame, in inches
    [{ model: "WCP_X2", layout: "CENTER", wheel: "MOLDED", mount: "CORNER" }, [[0, 6.75], [0, 6.75], [-3.75, 5.814]]],
    [{ model: "WCP_X2", layout: "LEFT", wheel: "TREADED", mount: "CORNER_TOP_PLATE" }, [[0, 6.75], [0, 6.75], [-3.75, 5.814]]],
    [{ model: "WCP_X2", layout: "RIGHT", wheel: "MOLDED", mount: "TUBE" }, [[-0.75, 5], [-0.75, 5], [-3.75, 5.814]]],
    [{ model: "WCP_X2I", layout: "CENTER", wheel: "COLSON", mount: "CORNER_BOTTOM_PLATE" }, [[0, 7.187], [0, 7.188], [-3.75, 2.839]]],
    [{ model: "WCP_X2T", layout: "LEFT", wheel: "MOLDED", mount: "TUBE" }, [[-0.75, 5], [-0.75, 9.16], [-3.75, 2.839]]],
    // WCP's X2 assembly's X2c Left
    [{ model: "WCP_X2C", layout: "LEFT", wheel: "MOLDED", mount: "CORNER", steeringMotor: "KRAKEN_X44" }, [[0, 6.75], [0, 7.315], [-3.75, 2.839]]],
    // The X2S assembly's X2S Left, and X2St Left with its lower support and billet wheel
    [{ model: "WCP_X2S", layout: "LEFT", wheel: "MOLDED", mount: "CORNER", steeringMotor: "KRAKEN_X44" }, [[0, 5.75], [0, 5.75], [-3.125, 5.188]]],
    [{ model: "WCP_X2ST", layout: "LEFT", wheel: "BILLET", mount: "CORNER_BOTTOM_PLATE", steeringMotor: "KRAKEN_X44" }, [[0, 7.18], [0, 5.75], [-3.125, 2.875]]],
    // The X's and X Flipped's corner mount and Colson wheel, the X's tube mount and billet wheel, and the XS
    [{ model: "WCP_X", layout: "CENTER", wheel: "BILLET", mount: "TUBE" }, [[-0.75, 4.5], [-0.75, 4.5], [-3.813, 5.315]]],
    [{ model: "WCP_X", layout: "CENTER", wheel: "COLSON", mount: "CORNER" }, [[0, 6.75], [0, 6.75], [-3.813, 5.315]]],
    [{ model: "WCP_X_FLIPPED", layout: "CENTER", wheel: "COLSON", mount: "CORNER" }, [[0, 6.982], [0, 6.982], [-3.813, 2.944]]],
    [{ model: "WCP_XS", layout: "CENTER", wheel: "BILLET", mount: "CORNER", steeringMotor: "RS_775" }, [[0, 6.25], [0, 6.25], [-2.781, 4.826]]]
])("swerve %j is one part, its export's size", (choices, measured) => {
    const model = build(evaluator, ref, configuration(ref.studio, { vendor: "WCP", ...KRAKENS, ...choices }));
    expect(model.parts()).toHaveLength(1);
    const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
    // Within 0.2 in: hardware, shaft collars and the encoder left out, and motors as the motor part set draws them
    for (const axis of [0, 1, 2]) {
        expect(Math.abs(lo[axis]! / 0.0254 - measured[axis]![0]!)).toBeLessThan(0.2);
        expect(Math.abs(hi[axis]! / 0.0254 - measured[axis]![1]!)).toBeLessThan(0.2);
    }
    expect(volumeProperties(model.parts()[0]!.shape!).volume).toBeGreaterThan(0);
}, 600_000);

it.each([
    // The X2t's Right, mirrored from its Left, and modules without motors
    { model: "WCP_X2T", layout: "RIGHT", wheel: "COLSON", mount: "CORNER", ...KRAKENS },
    { model: "WCP_X2", layout: "CENTER", wheel: "MOLDED", mount: "CORNER", driveMotor: "NONE", steeringMotor: "KRAKEN_X44" },
    { model: "WCP_X2I", layout: "CENTER", wheel: "TREADED", mount: "TUBE", driveMotor: "NONE", steeringMotor: "NONE" }
])("swerve %j is one part", (choices) => {
    const model = build(evaluator, ref, configuration(ref.studio, { vendor: "WCP", ...choices }));
    expect(model.parts()).toHaveLength(1);
}, 600_000);
