/**
 * The tensioners, built offline as `fs render` builds them (on brepkit): each configuration is one solid, the size of
 * its vendor's STEP file, of its real material and weighing what its vendor publishes.
 */

import { beforeAll, expect, it } from "vitest";
import { TENSIONERS } from "../../../featurescripts/tensioners/tensionerTables.ts";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { toPlain } from "../../src/eval/geometry.ts";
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
    studio = (await partSetStudios(config, "tensioners")).find((ref) => ref.studio.name === "tensioner")!;
}, 60_000);

/**
 * Each STEP file, in mm: a turnbuckle's length tip to tip, along X; a Spartan's height across both
 * blocks along X, and its length along Y; and its solids' volumes summed, in mm³. The Thrifty Bot's lists each nut twice: counted once.
 */
const MEASURED: [string, string, number, number | undefined, number][] = [
    ["WCP", "SPARTAN_25", 33.225, 33.592, 4580],
    ["WCP", "SPARTAN_35", 51.925, 38.354, 10215],
    ["WCP", "TURNBUCKLE_25", 50.8, undefined, 3219],
    ["WCP", "MINI_TURNBUCKLE_25", 42.546, undefined, 2090],
    ["WCP", "TURNBUCKLE_35", 59.64, undefined, 6549],
    ["WCP", "CAM", 22.7, undefined, 2255],
    ["REV", "TURNBUCKLE_25", 56.693, undefined, 3116],
    ["REV", "TURNBUCKLE_35", 58.813, undefined, 4251],
    ["THRIFTYBOT", "TURNBUCKLE_25", 46.038, undefined, 3210]
];

// The STEP files' solids overlap where a rod threads into its body, and small steps and necks aren't modeled
const VOLUME_TOLERANCE = 0.12;
const LENGTH_TOLERANCE = 0.3;
// kg/m³: Aluminum - 6061 and Steel, as core/robotProperties.fs has them
const DENSITY: Record<string, number> = { "Aluminum - 6061": 2712.63, Steel: 7861.09 };

it.each(MEASURED)("%s's %s is one solid, its STEP file's size and volume, at its weight", (vendor, tensioner, along, across, volume) => {
    const model = build(evaluator, studio, configuration(studio.studio, { vendor, tensioner }));
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const solid = parts[0]!.shape!.solid!;
    expect(model.solids.pieces(solid)).toHaveLength(1);
    const [lo, hi] = model.solids.bounds([solid]);
    expect(Math.abs((hi[0] - lo[0]) * 1000 - along)).toBeLessThan(LENGTH_TOLERANCE);
    if (across !== undefined) expect(Math.abs((hi[1] - lo[1]) * 1000 - across)).toBeLessThan(LENGTH_TOLERANCE);

    const [info] = (metadata(model) as { parts: { partNumber: string; material: string; density: number; volume: number }[] }).parts;
    expect(Math.abs((info!.volume * 1e9) / volume - 1)).toBeLessThan(VOLUME_TOLERANCE);
    const { partNumber, grams } = TENSIONERS.get([vendor, tensioner])!;
    expect(info!.partNumber).toBe(partNumber);
    expect(info!.density).toBeCloseTo(DENSITY[info!.material]!, 1);
    expect(toPlain(parts[0]!.properties.get("MASS_OVERRIDE")!)).toBeCloseTo(grams / 1000, 9);
}, 180_000);
