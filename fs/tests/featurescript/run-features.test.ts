/**
 * The repo's features run offline as `fs run` runs them: with their dialog's defaults and editing logic, on what a scene
 * builds. What they make is checked against sizes worked out from their options.
 */

import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { runFeature, type FeatureRun } from "../../src/cli/run-feature.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { resolve } from "../../src/util/node-io.ts";

const INCH = 0.0254;

let config: Config;
let evaluator: Evaluator;

beforeAll(async () => {
    config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
}, 60_000);

function run(path: string, scene?: string, choices: Record<string, string> = {}): FeatureRun {
    return runFeature(config.project(nodeFiles), evaluator, `${config.codeDir}/${path}`, {
        choices: new Map(Object.entries(choices)),
        ...(scene === undefined ? {} : { scene: evaluator.module(resolve(`fs/tests/featurescript/scenes/${scene}.fs`)) })
    });
}

function sizes({ model }: FeatureRun): number[] {
    const [lo, hi] = model.solids.bounds(model.parts().map((body) => body.shape!.solid!));
    return [0, 1, 2].map((i) => (hi[i]! - lo[i]!) / INCH).sort((a, b) => a - b);
}

it("runs Robot frame along an edge: a 2x1 tube as long as it, with its holes", () => {
    const made = run("released/frame/robotFrame.fs", "edge");
    const [part, ...others] = made.model.parts();
    expect(others).toEqual([]);
    const [height, width, length] = sizes(made);
    expect(height).toBeCloseTo(1, 6);
    expect(width).toBeCloseTo(2, 6);
    expect(length).toBeCloseTo(12, 6);
    // Less than the plain tube of its wall, for its holes, but not by more than half
    const wall = 1 / 16;
    const tube = (2 * 1 - (2 - 2 * wall) * (1 - 2 * wall)) * 12 * INCH ** 3;
    const { volume } = made.model.solids.volume(part!.shape!.solid!);
    expect(volume).toBeLessThan(tube);
    expect(volume).toBeGreaterThan(tube / 2);
}, 60_000);

it("runs Robot belt between two points: a belt around both pulleys", () => {
    const made = run("released/belt/robotBelt.fs", "pulleys");
    expect(made.model.parts()).toHaveLength(1);
    const [, across, along] = sizes(made);
    // As much longer than it's wide as the pulleys are apart, 6 in., when they're the same size
    expect(along! - across!).toBeCloseTo(6, 1);
}, 60_000);

it("runs a feature's editing logic for its choices, and says when a scene selects what isn't a parameter", () => {
    const frame = run("released/frame/robotFrame.fs", "edge");
    expect(frame.logicErrors).toEqual([]);
    expect(() => run("released/frame/robotFrame.fs", "pulleys")).toThrow(/pulleyOneSelection, which isn't a parameter/);
}, 60_000);
