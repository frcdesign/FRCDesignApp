/**
 * The repo's features run offline as `fs run` runs them: with their dialog's defaults and editing logic, on what a scene
 * builds. What they make is checked against sizes worked out from their options.
 */

import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { runFeature, type FeatureRun } from "../../src/cli/run-feature.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { geometryModel } from "../../src/eval/geometry.ts";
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

const SPLINES = "released/splineProfile/robotSplineProfile.fs";

/** A solid's volume over its height, in square inches: a prism's profile's area. */
function area(made: FeatureRun["model"]): number {
    const [body] = made.parts();
    const [lo, hi] = made.solids.bounds([body!.shape!.solid!]);
    return made.solids.volume(body!.shape!.solid!).volume / (hi[2] - lo[2]) / INCH ** 2;
}

/** A profile splineProfiles.ts or boreProfiles.ts draws with its offset worked out, extruded. */
function drawn(profile: string): number {
    const context = evaluator.eval("newContextWithDefaults()");
    evaluator.eval(`extrudeProfile(context, makeId("drawn"), ${profile})`, resolve("fs/tests/featurescript/scenes/point.fs"), { context });
    return area(geometryModel(context)!);
}

it.each([
    ["MAX_SPLINE", "INSIDE", "NONE", "MAX_SPLINE[ProfileSide.INSIDE]"],
    ["SPLINE_XL", "INSIDE", "NONE", "SPLINE_XL[ProfileSide.INSIDE]"],
    ["SPLINE_XS", "OUTSIDE", "CLOSE", "SPLINE_XS_BORES[Fit.CLOSE]"],
    ["SPLINE_XS", "OUTSIDE", "FREE", "SPLINE_XS_BORES[Fit.FREE]"]
])("runs Robot spline profile, offsetting %s's %s with fit %s to its drawn profile", (splineType, profileSide, fit, profile) => {
    const { model } = run(SPLINES, "point", { splineType, profileSide, fit });
    expect(model.parts()).toHaveLength(1);
    expect(area(model)).toBeCloseTo(drawn(profile), 6);
}, 60_000);

it("a belt too short for its pulleys says so, where its pulleys are shown", () => {
    expect(() => run("released/belt/robotBelt.fs", "pulleys", { pulleyOneTeeth: "120", pulleyTwoTeeth: "120" })).toThrow(
        "The selected belt is too small for its pulleys."
    );
}, 60_000);

const CHAIN = "chain/robotChain.fs";

it("a chain whose sprockets are inside each other says so", () => {
    expect(() => run(CHAIN, "nestedSprockets")).toThrow("The path can't go around a pulley, sprocket, or circle inside another.");
}, 60_000);

function connectors({ model }: FeatureRun): number {
    return [...model.bodies.values()].filter((body) => body.bodyType === "MATE_CONNECTOR").length;
}

it("runs Robot chain between two points: a chain with a connector at each sprocket, as far apart as its links make them", () => {
    const made = run(CHAIN, "sprockets");
    expect(made.status).toMatch(/^To use this chain, update the part studio so the distance between the sprockets is /);
    expect(connectors(made)).toBe(2);
    const distance = Number(/is ([\d.]+) in/.exec(made.status!)![1]);
    const [, across, along] = sizes(made);
    expect(along! - across!).toBeCloseTo(distance, 2);
}, 60_000);

it("runs Robot chain's inline tensioner, which it only shows: at each end of its travel, and at the target angle", () => {
    const made = run(CHAIN, "sprockets", { inlineTensioner: "true", showTargetAngle: "true" });
    expect(made.model.parts()).toHaveLength(1);
    expect(new Set(made.model.debugEntities.map(({ color }) => color))).toEqual(new Set(["BLUE", "ORANGE", "GREEN"]));
    const long = run(CHAIN, "sprockets", { inlineTensioner: "true", tensionerLength: "30 in" });
    expect(long.status).toMatch(/longer than its span: choose a longer span, or a shorter tensioner\.$/);
    expect(new Set(long.model.debugEntities.map(({ color }) => color))).toEqual(new Set(["RED"]));
}, 60_000);

it.each([
    ["released/belt/robotPulley.fs", { libraryPulley: "true" }],
    ["chain/robotSprocket.fs", { librarySprocket: "true" }]
])("runs %s's library part: an Auto Assembly body with a connector on each face", (path, choices) => {
    const made = run(path, "point", choices);
    expect(made.model.parts()).toHaveLength(1);
    expect(connectors(made)).toBe(2);
    // A disc, with a hole its shaft fits in: less than the whole disc
    const [width, across, along] = sizes(made);
    expect(across).toBeCloseTo(along!, 2);
    expect(area(made.model)).toBeLessThan((Math.PI * along! ** 2) / 4);
    expect(width).toBeGreaterThan(0);
}, 60_000);

it("cuts a spline bore with its fit out of a part", () => {
    const { model } = run(SPLINES, "block", { operationType: "REMOVE", splineType: "SPLINE_XS", endBound: "THROUGH_ALL" });
    expect(model.parts()).toHaveLength(1);
    expect(area(model)).toBeCloseTo(1 - drawn("SPLINE_XS_BORES[Fit.FREE]"), 6);
}, 60_000);

it("runs a feature's editing logic for its choices, and says when a scene selects what isn't a parameter", () => {
    const frame = run("released/frame/robotFrame.fs", "edge");
    expect(frame.logicErrors).toEqual([]);
    expect(() => run("released/frame/robotFrame.fs", "pulleys")).toThrow(/pulleyOneSelection, which isn't a parameter/);
}, 60_000);
