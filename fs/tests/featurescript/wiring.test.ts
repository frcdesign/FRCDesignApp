// The wiring features run offline on a belly pan, up to what the evaluator can't model: a wire's sweep
import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { runFeature, type FeatureRun } from "../../src/cli/run-feature.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { resolve } from "../../src/util/node-io.ts";

const INCH = 0.0254;
const PAN_VOLUME = 20 * 20 * 0.125;

let config: Config;
let evaluator: Evaluator;

beforeAll(async () => {
    config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
}, 60_000);

function run(feature: string, sceneName: string, choices: Record<string, string> = {}): FeatureRun {
    return runFeature(config.project(nodeFiles), evaluator, `${config.codeDir}/wiring/${feature}.fs`, {
        choices: new Map(Object.entries(choices)),
        scene: evaluator.module(resolve("fs/tests/featurescript/scenes/wiring.fs")),
        sceneName
    });
}

/** How much was cut from the pan, as holes of `diameter` inches through it. */
function holesCut({ model }: FeatureRun, diameter: number): number {
    const volumes = model.parts().map((body) => model.solids.volume(body.shape!.solid!).volume / INCH ** 3);
    // The pan is the biggest part but for a device's model, and nearest its own uncut volume
    const pan = volumes.reduce((best, each) => (Math.abs(each - PAN_VOLUME) < Math.abs(best - PAN_VOLUME) ? each : best));
    return (PAN_VOLUME - pan) / (Math.PI * (diameter / 2) ** 2 * 0.125);
}

it("cuts a device's mounting holes in the pan and puts its model on it", () => {
    const made = run("robotElectronics", "pan", { device: "POWER_DISTRIBUTION_HUB" });
    // Std's free fit for a #10
    expect(holesCut(made, 0.201)).toBeCloseTo(4, 1);
    expect(made.model.parts()).toHaveLength(2);
}, 60_000);

it("says when a device's mounting holes aren't known", () => {
    const made = run("robotElectronics", "pan", { device: "RADIO" });
    expect(holesCut(made, 0.201)).toBeCloseTo(0, 6);
    expect(made.status).toContain("No mounting holes");
}, 60_000);

it("cuts two zip tie holes at each mount", () => {
    const made = run("robotWireMountHoles", "tied");
    expect(holesCut(made, 0.25)).toBeCloseTo(4, 3);
}, 60_000);

it("routes a wire through its ties, up to the spline the evaluator can't fit", () => {
    expect(() => run("robotWire", "wired", { wireType: "CAN" })).toThrow("@opFitSpline isn't available");
    // A Pigeon has no Ethernet
    expect(() => run("robotWire", "wired", { wireType: "ETHERNET" })).toThrow("no free port for this wire type");
}, 60_000);
