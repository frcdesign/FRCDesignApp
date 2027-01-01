/**
 * The repo's features run offline as `fs run` runs them: with their dialog's defaults and editing logic, on what a scene
 * builds. What they make is checked against sizes worked out from their options.
 */

import { beforeAll, expect, it } from "vitest";
import { TABLES as TENSIONERS } from "../../../featurescripts/chain/tensionerProducts.ts";
import * as tables from "../../../featurescripts/released/bearing/robotBearingTables.ts";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { drawExample, EXAMPLE_SUFFIX, runExample } from "../../src/cli/examples.ts";
import { clickManipulator, drawManipulator, moveDrag, startDrag, type Drawing, type LinearManipulator, type Manipulator } from "../../src/cli/manipulators.ts";
import { meshPart, meshRun } from "../../src/cli/part-mesh.ts";
import { partPage } from "../../src/cli/part-page.ts";
import { render } from "../../src/cli/raster.ts";
import { FeatureRunner, runFeature, shownManipulators, type FeatureRun } from "../../src/cli/run-feature.ts";
import { servePage } from "../../src/cli/run-live.ts";
import type { Node } from "../../src/cli/tables.ts";
import { featureStatus } from "../../src/eval/build-part.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { geometryModel } from "../../src/eval/geometry.ts";
import type { FSMap } from "../../src/eval/values.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { resolve, rglob } from "../../src/util/node-io.ts";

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
    // No tensioner in FRCDesign's set is for 8mm chain
    const custom = { chainType: "ISO_05B", inlineTensioner: "true" };
    const made = run(CHAIN, "sprockets", { ...custom, showTargetAngle: "true" });
    expect(made.model.parts()).toHaveLength(1);
    expect(connectors(made)).toBe(2);
    expect(new Set(made.model.debugEntities.map(({ color }) => color))).toEqual(new Set(["BLUE", "ORANGE", "GREEN"]));
    const long = run(CHAIN, "sprockets", { ...custom, tensionerLength: "30 in" });
    expect(long.status).toMatch(/longer than the chain between the sprockets\.$/);
    expect(new Set(long.model.debugEntities.map(({ color }) => color))).toEqual(new Set(["RED"]));
}, 60_000);

it("shows no inline tensioner on a complex chain, though it's still ticked", () => {
    const made = run(CHAIN, "complexChain", { inlineTensioner: "true" });
    expect(made.status).not.toMatch(/tensioner can travel/);
    expect(made.model.debugEntities).toEqual([]);
}, 60_000);

/** How far, in the units given, a message says something moves. */
function moved(made: FeatureRun, pattern: RegExp): number {
    expect(made.status).toMatch(pattern);
    return Number(pattern.exec(made.status!)![1]);
}

const BELT = "released/belt/robotBelt.fs";

it.each([
    [BELT, "movedPulley", "pulley", "belt"],
    [CHAIN, "movedSprocket", "sprocket", "chain"]
])("%s moves the one clicked, along a direction or on a swing arm, until it fits", (path, scene, item, loop) => {
    const slide = run(path, scene);
    const distance = moved(slide, new RegExp(`^The ${item} moves ([\\d.]+) in as shown to fit the ${loop}\\.$`));
    expect(distance).toBeGreaterThan(0);
    const swing = run(path, scene, { loopMovement: "SWING_ARM" });
    const angle = moved(swing, new RegExp(`^The ${item} swings ([\\d.]+)° as shown to fit the ${loop}\\.$`));
    // The arm is 3 in. long, across the direction: about as far either way
    expect(3 * Math.sin((angle * Math.PI) / 180)).toBeCloseTo(distance, 1);
    expect(sizes(swing)[2]).toBeCloseTo(sizes(slide)[2]!, 1);
}, 60_000);

it.each([
    [BELT, "movedPulley", "pulley"],
    [CHAIN, "movedSprocket", "sprocket"]
])("%s asks for the one to move, around where they're selected", (path, scene, item) => {
    const made = run(path, scene, { selectingMoved: "true" });
    expect(made.status).toBe(`Click the ${item} to move.`);
    expect(made.model.debugEntities).toEqual([]);
}, 60_000);

it("moves a sprocket to fit a chain of an odd number of links, which it still notes", () => {
    expect(run(CHAIN, "movedSprocket", { links: "117" }).status).toMatch(/to fit the chain\. An odd number of links needs an offset link\.$/);
}, 60_000);

it("previews an inline tensioner from FRCDesign's set, and leaves nothing of it behind", () => {
    const choices = { inlineTensioner: "true" };
    const solids = ({ model }: FeatureRun): FeatureRun["model"]["debugEntities"] =>
        model.debugEntities.filter(({ entity }) => "shape" in entity && entity.shape!.solid);
    expect(solids(run(CHAIN, "sprockets", choices))).toEqual([]);
    const made = run(CHAIN, "sprockets", { ...choices, showPreview: "true" });
    expect(solids(made).length).toBeGreaterThan(0);
    expect(made.model.parts()).toHaveLength(1);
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

/** What a run draws while its dialog is open, each part's size and lowest and highest point, in inches, along z. */
function drawnParts(model: FeatureRun["model"]): { across: number; bottom: number; top: number }[] {
    return model.debugEntities.map(({ entity }) => {
        if (!("shape" in entity)) throw new Error("It draws a face, edge or vertex.");
        const [lo, hi] = model.solids.bounds([entity.shape!.solid!]).map((point) => point.map((each) => each / INCH));
        return { across: hi![1]! - lo![1]!, bottom: lo![2]!, top: hi![2]! };
    });
}

it.each([
    ["Robot bearing", "released/bearing/robotBearing.fs"],
    ["Robot bushing", "released/bushing/robotBushing.fs"]
])("previews %s, and leaves nothing of it behind", (_, path) => {
    const plain = run(path, "plate");
    expect(plain.model.debugEntities).toEqual([]);
    const { model } = run(path, "plate", { showPreview: "true" });
    expect(model.parts()).toHaveLength(plain.model.parts().length);
    expect(sizes({ model } as FeatureRun)).toEqual(sizes(plain));
    expect(drawnParts(model).length).toBeGreaterThan(0);
}, 60_000);

it("previews a gearbox, which has no block model, as its mounting face", () => {
    const { model } = run("motor/robotMotor.fs", "mount", { componentType: "GEARBOX", showPreview: "true" });
    expect(model.parts()).toHaveLength(1);
    expect(model.debugEntities).toHaveLength(1);
}, 60_000);

/** Robot bearing retention's own functions, on `bore.fs`'s 1/4 in. plate: std's hole feature, which it cuts with, doesn't run offline. */
function retention(expression: string): FeatureRun["model"] {
    const context = evaluator.eval("newContextWithDefaults()");
    evaluator.eval('scene(context, makeId("scene"))', resolve("fs/tests/featurescript/scenes/bore.fs"), { context });
    evaluator.eval(expression, resolve("featurescripts/released/bearing/robotBearingRetention.fs"), { context });
    return geometryModel(context)!;
}

/** Every option a lookup table offers, as its path. */
function paths(node: Node, above: Record<string, string> = {}): Record<string, string>[] {
    return node.entries.flatMap(({ name, next }) => {
        const path = { ...above, [node.name]: name };
        return next ? paths(next, path) : [path];
    });
}

const lookup = (table: string, path: Record<string, string>): string =>
    `getLookupTable(${table}, lookupTablePath({ ${Object.entries(path).map(([key, value]) => `"${key}" : "${value}"`).join(", ")} }))`;

const TOP = "plane(vector(0, 0, 0.25) * inch, Z_DIRECTION)";

/** Previews a screw with its head on the plate's top, 1 in. from the bore's center unless it's elsewhere. */
function screwPreview(length: string, head = "Button head", nut = "undefined", at = "vector(1, 1) * inch"): FeatureRun["model"] {
    const path = paths(tables.screwNode()).find((each) => each.vendor === "McMaster-Carr" && each.head === head && each.length === length)!;
    return retention(
        `previewScrews(context, makeId("preview"), ${TOP}, [${at}], qAllModifiableSolidBodies(), ${lookup("screwTable", path)}, ${nut})`
    );
}

it("previews a screw at its length, and an Automatic one through the part and its nut", () => {
    const [screw, ...others] = drawnParts(screwPreview("1/2 in"));
    expect(others).toEqual([]);
    expect(screw).toEqual({ across: expect.closeTo(0.375, 3), bottom: expect.closeTo(-0.25, 5), top: expect.closeTo(0.352, 5) });
    // A flat head's is in its countersink
    expect(drawnParts(screwPreview("1/2 in", "Flat head"))[0]).toMatchObject({ bottom: expect.closeTo(-0.25, 5), top: expect.closeTo(0.25, 5) });

    const nut = lookup("nutTable", { vendor: "McMaster-Carr", type: "Nylock" });
    const automatic = screwPreview("Automatic", "Button head", nut);
    const [through, under] = drawnParts(automatic);
    expect(through).toMatchObject({ bottom: expect.closeTo(-0.234375, 5), top: expect.closeTo(0.352, 5) });
    expect(under).toMatchObject({ bottom: expect.closeTo(-0.234375, 5), top: expect.closeTo(0, 5) });
    expect(automatic.parts()).toHaveLength(1);

    // Picked off the part
    expect(screwPreview("Automatic", "Button head", nut, "vector(5, 5) * inch").debugEntities).toEqual([]);
}, 60_000);

it("previews every hat its table offers, as thick as it is", () => {
    const offered = paths(tables.hatNode());
    expect(offered.length).toBeGreaterThan(5);
    for (const path of offered) {
        const hat = lookup("hatTable", path);
        const model = retention(`previewHat(context, makeId("preview"), ${TOP}, madeHat(${hat}.product))`);
        const [plate, ...others] = drawnParts(model);
        expect(others).toEqual([]);
        const thickness = Number(evaluator.eval(`${hat}.thickness / inch`, resolve("featurescripts/released/bearing/robotBearingRetention.fs")));
        expect(plate!.top - plate!.bottom, JSON.stringify(path)).toBeCloseTo(thickness, 3);
        expect(model.parts()).toHaveLength(1);
    }
}, 120_000);

/** Each feature with an example in code, from the code folder. */
const EXAMPLES = rglob(resolve("featurescripts"), (name) => name.endsWith(EXAMPLE_SUFFIX))
    .map((path) => path.slice(resolve("featurescripts").length + 1, -EXAMPLE_SUFFIX.length))
    .sort();

it.each(EXAMPLES)("draws the example of %s, with nothing wrong", (feature) => {
    const example = resolve(`featurescripts/${feature}${EXAMPLE_SUFFIX}`);
    const made = runExample(config, evaluator, `${feature}.fs`, example);
    expect(made.logicErrors).toEqual([]);
    // Info is as intended, like a gear's pitch diameter
    expect(featureStatus(evaluator, made.model, made.feature)?.type).not.toBe("WARNING");
    const { small, large } = drawExample(made);
    // A PNG's width and height, from its header
    const size = (png: string): number[] => [16, 20].map((at) => Buffer.from(png, "base64").readUInt32BE(at));
    expect(size(small)).toEqual([70, 40]);
    expect(size(large)).toEqual([300, 300]);
}, 60_000);

it("draws each part of a run in its own color, but for a feature's own", () => {
    const colors = (feature: string) => {
        const drawn = meshRun(runExample(config, evaluator, `${feature}.fs`, resolve(`featurescripts/${feature}${EXAMPLE_SUFFIX}`)));
        return new Set(drawn.primitives.map(({ color }) => color.join()));
    };
    expect(colors("released/multiExtrude/multiExtrude").size).toBe(3);
    const [spacer] = colors("released/spacer/robotSpacer");
    expect(spacer).toBe([0x4d, 0xd1, 0x88, 0xff].map((channel) => channel / 255).join());
}, 60_000);

/** `libraryTensioner`'s part's lowest and highest points along its connector's x, y and z, in inches. */
function libraryTensioner(configuration: FSMap): number[][] {
    const { model } = run("tensioners/tensioners.fs", undefined, Object.fromEntries(configuration.sortedItems() as [string, string][]));
    return model.solids.bounds(model.parts().map((body) => body.shape!.solid!)).map((point) => point.map((each) => each / INCH));
}

it("declares each inline tensioner where it draws it: its part, on the connector, is what's previewed", () => {
    const chain = resolve(`featurescripts/${CHAIN}`);
    for (const table of TENSIONERS) {
        const offered = paths(table.node).filter(({ vendor }) => vendor !== "Custom");
        expect(offered.length).toBeGreaterThan(0);
        for (const path of offered) {
            const context = evaluator.eval("newContextWithDefaults()");
            evaluator.eval('scene(context, makeId("scene"))', resolve("fs/tests/featurescript/scenes/bore.fs"), { context });
            const tensioner = evaluator.eval(`${lookup(table.name, path)}->mergeMaps({ "coordSystem" : WORLD_COORD_SYSTEM, "from" : 0, "to" : 0 })`, chain);
            const configuration = evaluator.eval("tensioner.product.configuration", chain, { tensioner }) as FSMap;
            evaluator.eval('previewTensioner(context, makeId("preview"), tensioner)', chain, { context, tensioner });
            evaluator.eval(
                'declareTensioner(context, makeId("tensioner"), { "chainType" : ChainType.ANSI_25 }, tensioner, qAllModifiableSolidBodies())',
                chain,
                { context, tensioner }
            );
            const model = geometryModel(context)!;
            const connector = [...model.bodies.values()].find((body) => body.bodyType === "MATE_CONNECTOR")!.coordSystem!;
            const [, x, z] = connector;
            const y = [0, 1, 2].map((i) => z[(i + 1) % 3]! * x[(i + 2) % 3]! - z[(i + 2) % 3]! * x[(i + 1) % 3]!);
            const [low, high] = libraryTensioner(configuration);
            const placed = [0, 1, 2].map((i) =>
                [low!, high!].map((point) => point[0]! * x[i]! + point[1]! * y[i]! + point[2]! * z[i]!).sort((a, b) => a - b)
            );
            const drawn = model.debugEntities.map(({ entity }) => model.solids.bounds([("shape" in entity ? entity.shape!.solid : undefined)!]));
            for (const i of [0, 1, 2]) {
                const ends = [Math.min(...drawn.map(([lo]) => lo![i]!)), Math.max(...drawn.map(([, hi]) => hi![i]!))].map((each) => each / INCH);
                // Along the chain it's exact; across it, a hex is wider over its corners than its flats
                for (const end of [0, 1]) {
                    const off = Math.abs(ends[end]! - placed[i]![end]!);
                    expect(off, `${JSON.stringify(path)} ${"xyz"[i]}`).toBeLessThan(i === 0 ? 0.001 : 0.05);
                }
            }
        }
    }
}, 60_000);

// A feature with a manipulator of each type and style, and what's done to them
const EVERY = "fs/tests/featurescript/scenes/manipulators.fs";

function every(choices: Record<string, string> = {}) {
    const runner = new FeatureRunner(config.project(nodeFiles), evaluator, resolve(EVERY), { choices: new Map(Object.entries(choices)) });
    const made = runner.run();
    return { runner, made, ...shown(runner, made) };
}

function shown(runner: FeatureRunner, made: FeatureRun) {
    const { manipulators, undrawn } = shownManipulators(made.model, runner.name);
    return { undrawn, of: Object.fromEntries(manipulators.map((each) => [each.key, each])) as Record<string, Manipulator> };
}

/** Looking along +Y, a pixel a millimeter. */
const FRONT = { forward: [0, 1, 0] as [number, number, number], pixel: 0.001 };
const mouse = (x: number, z: number) => ({ origin: [x, -1, z] as [number, number, number], direction: [0, 1, 0] as [number, number, number] });

/** How far a drawing reaches across the screen and up it, in pixels. */
function reach({ strokes }: Drawing): [number, number] {
    const points = strokes.flatMap(({ lines }) => lines.flat());
    const spread = (axis: 0 | 2) => (Math.max(...points.map((p) => p[axis])) - Math.min(...points.map((p) => p[axis]))) / FRONT.pixel;
    return [spread(0), spread(2)];
}

it("records a feature's manipulators, but for triads", () => {
    const { of, undrawn } = every({ height: "2 in" });
    expect(Object.keys(of).sort()).toEqual(["corner", "down", "height", "secondary", "skipped", "tangential", "turn"]);
    expect(undrawn).toEqual([]);
    expect(of.height).toMatchObject({ type: "LINEAR_1D", style: "DEFAULT", direction: [0, 0, 1], maxValue: 500 });
    expect((of.height as LinearManipulator).offset / INCH).toBeCloseTo(2, 9);
    expect(of.tangential).toMatchObject({ style: "TANGENTIAL" });
    expect(of.skipped).toMatchObject({ selectedIndices: [1], suppressedIndices: [2] });
});

it("draws manipulators at Onshape's sizes, at any zoom", () => {
    const { of } = every();
    const sized = (key: string) => reach(drawManipulator(of[key]!, FRONT)).map((size) => Math.round(size));
    expect(sized("height")).toEqual([20, 60]);
    expect(sized("secondary")).toEqual([45, 20]);
    expect(reach(drawManipulator(of.height!, { ...FRONT, pixel: 0.002 })).map((size) => Math.round(size / 2))).toEqual([20, 60]);
    // A point covers an arrow that starts at it, but not one that's highlighted
    const [point] = drawManipulator(of.corner!, FRONT).dots.slice(1);
    const line = (state: "idle" | "hovered") => Math.max(...drawManipulator(of.down!, FRONT, state).strokes.map(({ order }) => order));
    expect(point!.order).toBeGreaterThan(line("idle"));
    expect(point!.order).toBeLessThan(line("hovered"));
    // Seen end on, there's nothing to draw
    expect(drawManipulator(of.tangential!, FRONT).strokes).toEqual([]);
    // Two of the points are together from here, but as far apart as ever in the part
    const { dots } = drawManipulator(of.corner!, FRONT);
    expect(dots.map(({ diameter }) => Math.round(diameter * 10) / 10)).toEqual([12.1, 12.1, 12.1, 12.1]);
    expect(drawManipulator(of.skipped!, FRONT).dots.map(({ index }) => index)).toEqual([0, 1, undefined, 3]);
});

it("drags a manipulator as Onshape does: from where it's grabbed, snapped but for Shift, and within its limits", () => {
    const { of } = every({ height: "2 in" });
    const drag = startDrag(of.height!, mouse(2 * INCH, 2 * INCH + 0.01))!;
    const to = (z: number, snap = true) => (moveDrag(drag, mouse(0, z), FRONT, { snap }).manipulator as LinearManipulator).offset;
    // 100 pixels are 3.9 in., so it snaps to 0.1 in.
    expect(to(3.26 * INCH + 0.01) / INCH).toBeCloseTo(3.3, 5);
    expect(to(3.26 * INCH + 0.01, false) / INCH).toBeCloseTo(3.26, 5);
    expect(to(-1) / INCH).toBeCloseTo(0.5, 5);

    const turning = startDrag(of.turn!, mouse(3 * INCH, 0))!;
    const degrees = (angle: number, snap = true) => {
        const radians = (angle * Math.PI) / 180;
        const moved = moveDrag(turning, mouse(2 * INCH + 0.1 * Math.cos(radians), 0.1 * Math.sin(radians)), FRONT, { snap });
        return ((moved.manipulator as { angle: number }).angle * 180) / Math.PI;
    };
    expect(degrees(31)).toBeCloseTo(30, 5);
    expect(degrees(31, false)).toBeCloseTo(31, 5);
    expect(startDrag(of.down!, mouse(0, 0))).toBeUndefined();
});

it("clicks a manipulator as Onshape does", () => {
    const { of } = every();
    // Its least is 0.5 in., so it can't turn around
    expect(clickManipulator(of.height!)).toBeUndefined();
    expect(clickManipulator({ ...(of.height as LinearManipulator), minValue: -1 })).toMatchObject({ offset: expect.closeTo(-INCH, 9) as number });
    expect(clickManipulator(of.down!)).toMatchObject({ flipped: true });
    expect(clickManipulator(of.corner!, 3)).toMatchObject({ index: 3 });
    expect(clickManipulator(of.corner!, 0)).toBeUndefined();
    expect(clickManipulator(of.skipped!, 3)).toMatchObject({ selectedIndices: [1, 3] });
    expect(clickManipulator(of.skipped!, 1)).toMatchObject({ selectedIndices: [] });
    expect(clickManipulator(of.skipped!, 2)).toBeUndefined();
});

it("runs a feature again with what its manipulator change function and editing logic make of a change", () => {
    const { runner, made, of } = every();
    const taller = runner.change(made, { ...(of.height as LinearManipulator), offset: 3 * INCH });
    expect(sizes(taller)).toEqual([3, 4, 4].map((size) => expect.closeTo(size, 6) as number));
    expect(shown(runner, taller).of.height).toMatchObject({ offset: expect.closeTo(3 * INCH, 9) as number });
    const double = taller.definition.getStr("double");
    expect(evaluator.eval("double / inch", undefined, { double })).toBeCloseTo(6, 9);
    // Each builds on the last
    const flipped = runner.change(taller, clickManipulator(shown(runner, taller).of.down!)!);
    expect(flipped.model.solids.bounds(flipped.model.parts().map((body) => body.shape!.solid!))[0][2] / INCH).toBeCloseTo(-3, 6);
    const toggled = runner.change(flipped, clickManipulator(of.skipped!, 3)!);
    expect(toggled.definition.getStr("skipped")).toBe("1,3");
    expect(() => runner.change(made, { ...of.height!, key: "missing" })).toThrow("no manipulator missing");
});

it("draws manipulators over a picture that otherwise stays as it was", () => {
    const { made, of } = every();
    const mesh = meshPart(made.model);
    const plain = render(mesh, "front", 200, 200, 3, 1);
    expect(render(mesh, "front", 200, 200, 3, 1, undefined, []).pixels).toEqual(plain.pixels);
    const drawn = render(mesh, "front", 200, 200, 3, 1, undefined, [of.down!]);
    expect(drawn.pixels).not.toEqual(plain.pixels);
    // The arrow reaches past the part, which shrinks to fit it
    const covered = ({ alpha }: typeof drawn) => alpha.reduce((sum, each) => sum + each, 0);
    expect(covered(drawn)).toBeLessThan(covered(plain));
});

it("serves a live page only to this computer's own pages", async () => {
    const { of } = every();
    const change = (changed: Manipulator) => ({ key: changed.key }) as never;
    const { server, url } = await servePage({ page: () => partPage("Every", [], { live: true }).page, change });
    try {
        const page = await (await fetch(url)).text();
        expect(page).toContain('"live":true');
        const post = (type: string) => fetch(`${url}change`, { method: "POST", headers: { "Content-Type": type }, body: JSON.stringify(of.down) });
        expect(await (await post("application/json")).json()).toEqual({ entry: { key: "down" } });
        expect((await post("text/plain")).status).toBe(415);
        expect((await fetch(url.replace("127.0.0.1", "localhost")).catch(() => ({ status: 403 }))).status).toBe(403);
    } finally {
        server.closeAllConnections();
        server.close();
    }
});

it("embeds the manipulators' code in the page as it runs here", async () => {
    const { MANIPULATORS_SCRIPT } = await import("../../src/cli/assets.ts");
    const page = new Function(`return ${MANIPULATORS_SCRIPT}`)() as { drawManipulator: typeof drawManipulator };
    const { of } = every();
    for (const manipulator of Object.values(of)) expect(page.drawManipulator(manipulator, FRONT)).toEqual(drawManipulator(manipulator, FRONT));
});

const TUBE_PLUG = "released/tubePlug/robotTubePlug.fs";

function namesOf({ model }: FeatureRun): string[] {
    return model.parts().map((body) => String(body.properties.get("NAME") ?? "Part"));
}

/** Each part's volume, in cubic inches: the plug, the tube and the plate it ends at. */
function volumes({ model }: FeatureRun): number[] {
    return model.parts().map((body) => model.solids.volume(body.shape!.solid!).volume / INCH ** 3);
}

it("runs Robot tube plug on a tube's end: the plug that fits, flush inside it, and holes for its screws", () => {
    const made = run(TUBE_PLUG, "tubeEnd");
    expect(namesOf(made)).toEqual(["Tube Plug (2 x 1 in, 1/16 in Wall)", "Part", "Part"]);
    const [lo, hi] = made.model.solids.bounds([made.model.parts()[0]!.shape!.solid!]);
    [0.9325, 0, 0.4325].forEach((at, i) => expect(hi[i]! / INCH).toBeCloseTo(at, 4));
    [-0.9325, -0.75, -0.4325].forEach((at, i) => expect(lo[i]! / INCH).toBeCloseTo(at, 4));
    const hole = Math.PI * 0.1005 ** 2;
    const [, tube, plate] = volumes(made);
    // Three through each wide side and one through each narrow one
    expect(tube).toBeCloseTo((2 - 1.875 * 0.875) * 6 - 8 * hole * 0.0625, 3);
    expect(plate).toBeCloseTo(4 * 2 * 0.25 - 3 * hole * 0.25, 3);

    const narrow = volumes(run(TUBE_PLUG, "tubeEnd", { sides: "NARROW", endHoles: "ALL" }));
    expect(narrow[1]! - tube!).toBeCloseTo(6 * hole * 0.0625, 4);
    expect(plate! - narrow[2]!).toBeCloseTo(4 * hole * 0.25, 4);
}, 60_000);

function plugged(sceneName: string, choices: Record<string, string> = {}): FeatureRun {
    const scene = evaluator.module(resolve("fs/tests/featurescript/scenes/tubeEnd.fs"));
    return runFeature(config.project(nodeFiles), evaluator, `${config.codeDir}/${TUBE_PLUG}`, { scene, sceneName, choices: new Map(Object.entries(choices)) });
}

it("finds the plug for MAXTube's hollow sections, in both ends of each tube picked", () => {
    const plugs = namesOf(plugged("sold")).filter((name) => name.startsWith("Tube Plug"));
    const sizes = ["1 x 1 in, MAXTube Classic", "2 x 1 in, MAXTube Classic Light", "2 x 1 in, MAXTube Classic", "2 x 1 in, VersaTube 0.08 in"];
    expect(plugs).toEqual(sizes.flatMap((size) => [0, 1].map(() => `Tube Plug with Sleeve (${size})`)));
    expect(() => plugged("sold", { vendor: "WCP" })).toThrow("These do: REV Robotics, SWYFT Robotics, The Thrifty Bot.");
}, 60_000);

it("finds a tube's plug from one piece of an end that's cut through its holes", () => {
    const made = plugged("cutThroughHoles");
    expect(namesOf(made)).toContain("Tube Plug (2 x 1 in, 1/8 in Wall)");
    expect(made.model.parts()).toHaveLength(2);
}, 60_000);
