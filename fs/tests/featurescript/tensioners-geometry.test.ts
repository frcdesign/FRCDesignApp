/**
 * The tensioners, built offline as `fs render` builds them (on OpenCascade): each configuration is one part, the length
 * and volume of its vendor's STEP file.
 */

import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { shapeBounds, volumeProperties } from "../../src/eval/geometry.ts";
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
 * Each STEP file, in mm: a turnbuckle's length tip to tip, along X; a Spartan's length along X and its height across
 * both blocks, along Y; and its solids' volumes summed, in mm³. The Thrifty Bot's lists each nut twice: counted once.
 */
const MEASURED: [string, string, number, number | undefined, number][] = [
    ["WCP", "SPARTAN_25", 33.592, 33.225, 4580],
    ["WCP", "SPARTAN_35", 38.354, 51.925, 10215],
    ["WCP", "TURNBUCKLE_25", 50.8, undefined, 3219],
    ["WCP", "MINI_TURNBUCKLE_25", 42.546, undefined, 2090],
    ["WCP", "TURNBUCKLE_35", 59.64, undefined, 6549],
    ["REV", "TURNBUCKLE_25", 56.693, undefined, 3116],
    ["REV", "TURNBUCKLE_35", 58.813, undefined, 4251],
    ["TTB", "TURNBUCKLE_25", 46.038, undefined, 3210]
];

// The STEP files' solids overlap where a rod threads into its body, and their nuts and bores are threaded
const VOLUME_TOLERANCE = 0.1;
const LENGTH_TOLERANCE = 0.3;

it.each(MEASURED)("%s's %s is one part, its STEP file's size and volume", (vendor, tensioner, length, height, volume) => {
    const model = build(evaluator, studio, configuration(studio.studio, { vendor, tensioner }));
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const [lo, hi] = shapeBounds([parts[0]!.shape!]);
    expect(Math.abs((hi[0] - lo[0]) * 1000 - length)).toBeLessThan(LENGTH_TOLERANCE);
    if (height !== undefined) expect(Math.abs((hi[1] - lo[1]) * 1000 - height)).toBeLessThan(LENGTH_TOLERANCE);
    const built = volumeProperties(parts[0]!.shape!).volume * 1e9;
    expect(Math.abs(built / volume - 1)).toBeLessThan(VOLUME_TOLERANCE);
}, 180_000);
