/** Builds every bevel gear offline, and compares it with its vendor's STEP file. */

import { beforeAll, expect, it } from "vitest";
import { RECORDS, MEASURED } from "../../../featurescripts/bevelGears/bevelGearTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;

let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "bevelGears"))[0]!;
}, 60_000);

// An aluminum gear is its steel one's shape, and a 45 tooth one takes half a minute
const SHAPES = new Map(RECORDS.bevelGear!.values().map((record) => [JSON.stringify(MEASURED[record.part.partNumber]), record])).values();

it.each([...SHAPES].map((record) => [record.part.partNumber, record] as const))("%s is one solid its vendor's size", (partNumber, record) => {
    const model = build(evaluator, studio, configuration(studio.studio, record.values));
    const bodies = model.parts();
    expect(bodies).toHaveLength(1);
    const solid = bodies[0]!.shape!.solid!;
    expect(model.solids.pieces(solid)).toHaveLength(1);

    const measured = MEASURED[partNumber]!;
    const [lo, hi] = model.solids.bounds([solid]);
    // Its teeth are turned as its vendor's, so its width across X or Y is theirs
    expect(Math.abs(Math.max(hi[0] - lo[0], hi[1] - lo[1]) / INCH - measured.diameter)).toBeLessThan(0.002);
    expect(Math.abs((hi[2] - lo[2]) / INCH - measured.height)).toBeLessThan(0.002);
    expect(Math.abs(model.solids.volume(solid).volume / INCH ** 3 / measured.volume - 1)).toBeLessThan(0.02);

    const { name, vendor, material, partNumber: listed } = record.manifest();
    const part = (metadata(model) as { parts: { mass: number }[] }).parts[0]!;
    expect(part).toMatchObject({ name, vendor, material, partNumber: listed });
    if (record.part.pounds !== undefined) expect(part.mass).toBeCloseTo(record.part.pounds * 0.45359237, 6);
}, 180_000);
