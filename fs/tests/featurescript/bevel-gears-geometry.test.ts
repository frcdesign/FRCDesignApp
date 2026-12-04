/**
 * Every bevel gear a kind lists, built offline as `fs render` builds it (on OpenCascade): one part, its vendor's model's
 * size. Its own file, so its own OpenCascade: these builds are the heaviest, and a fault in one fails no other part set.
 */

import fs from "node:fs";
import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { BEVEL_GEARS } from "../../../featurescripts/bevelGears/bevelGearTables.ts";
import { KINDS as BEVEL_GEAR_KINDS } from "../../../featurescripts/bevelGears/lib/kinds.ts";
import { publishedMass } from "../../../featurescripts/bevelGears/lib/weights.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { shapeBounds, volumeProperties } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { join } from "../../src/util/path.ts";

let config: Config;
let evaluator: Evaluator;
let studios: Map<string, StudioRef>;

beforeAll(async () => {
    config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studios = new Map((await partSetStudios(config, "bevelGears")).map((ref) => [`${ref.partSet.name}/${ref.studio.name}`, ref]));
}, 60_000);

it.each(BEVEL_GEAR_KINDS.flatMap((kind) => kind.models.map((model) => [kind.id, model, kind.tolerance] as const)))(
    "%s bevel gear %s is one part, its model's size, its part number and published weight",
    (_kind, partNumber, tolerance) => {
        const ref = studios.get("bevelGears/bevelGear")!;
        const [key] = BEVEL_GEARS.items().find(([, gear]) => gear.listing.partNumber === partNumber)!;
        const model = build(evaluator, ref, configuration(ref.studio, { vendor: key[0]!, bore: key[1]!, teeth: key[2]! }));
        expect(model.parts()).toHaveLength(1);
        // What bevelGearTables.ts's `measure` read of its STEP file, in inches
        const measured = (
            JSON.parse(fs.readFileSync(join(config.codeDir, "bevelGears", "vendor", "bevel-gears.json"), "utf8")) as Record<
                string,
                { diameter: number; height: number; volume: number }
            >
        )[partNumber]!;
        const [lo, hi] = shapeBounds([model.parts()[0]!.shape!]);
        // Its teeth are clocked as its vendor's, so its width across X or Y is theirs
        expect(Math.abs(Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 0.0254 - measured.diameter)).toBeLessThan(0.002);
        expect(Math.abs((hi[2] - lo[2]) / 0.0254 - measured.height)).toBeLessThan(0.002);
        const volume = volumeProperties(model.parts()[0]!.shape!).volume / 0.0254 ** 3;
        expect(Math.abs(volume / measured.volume - 1)).toBeLessThan(tolerance);
        // Its mass is what its vendor publishes, where it does, and its material's otherwise
        const [part] = (metadata(model) as { parts: { partNumber?: string; mass?: number; massOverridden?: boolean }[] }).parts;
        expect(part!.partNumber).toBe(partNumber);
        const published = publishedMass(partNumber);
        expect(part!.massOverridden).toBe(published === undefined ? undefined : true);
        if (published !== undefined) expect(part!.mass).toBeCloseTo(published, 6);
    },
    300_000
);
