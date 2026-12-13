/**
 * The check every pulley a kind builds gets: one part, its model's size, and within the kind's tolerance of its volume.
 * Each kind's test file calls it: a file runs in its own process, and one holding every kind's builds runs OpenCascade
 * out of memory.
 */

import { beforeAll, expect, it } from "vitest";
import { loadConfig } from "../../../fs/src/cli/config.ts";
import { build, configuration, geometryEvaluator, partSetStudios, type StudioRef } from "../../../fs/src/cli/render.ts";
import { shapeBounds, volumeProperties } from "../../../fs/src/eval/geometry.ts";
import type { Evaluator } from "../../../fs/src/eval/index.ts";
import { nodeFiles } from "../../../fs/src/util/node-files.ts";
import type { PulleyKind } from "./kind.ts";
import { COLUMNS, MEASURED, PULLEYS, type Pulley } from "../pulleyTables.ts";

// Each molded pulley's volume in WCP's STEP file, in cubic millimeters, its screws left out
const MOLDED_VOLUMES: Record<string, number> = {
    "WCP-2036": 11301.7,
    "WCP-2037": 5955.6,
    "WCP-2038": 18235.8,
    "WCP-2039": 9472.4,
    "WCP-2040": 26855.7,
    "WCP-2041": 14179.2,
    "WCP-2042": 36858.8,
    "WCP-2043": 19243.8,
    "WCP-2044": 59224.4,
    "WCP-2045": 32080.8,
    "WCP-2046": 84132.2,
    "WCP-2047": 44684.9
};

/**
 * What a kind's pulley is checked against: what was measured of a vendor's model, or of a molded one's, its widest
 * across its flanges (the drawing's Outer Diameter) or a slice's, without them, its teeth's lands; as wide as its sections
 * reach.
 */
function expected(pulley: Pulley): { size: [number, number, number]; volume: number } {
    if (pulley.spec !== undefined) return MEASURED[pulley.partNumber]!;
    const { flange, layers } = pulley.model;
    const across = flange ? flange.diameter : 2 * pulley.radii.land;
    return { size: [across, across, 2 * Math.max(...layers.flatMap((layer) => [-layer.bottom, layer.top]))], volume: MOLDED_VOLUMES[pulley.partNumber]! };
}

export function itBuildsKinds(...kinds: PulleyKind[]): void {
    const config = loadConfig(nodeFiles, process.cwd());
    let evaluator: Evaluator;
    let studio: StudioRef;

    beforeAll(async () => {
        evaluator = await geometryEvaluator(config);
        [studio] = (await partSetStudios(config, "pulleys")) as [StudioRef];
    }, 60_000);

    it.each(kinds.flatMap((kind) => kind.models.map((model) => [kind.id, model, kind.tolerances?.[model] ?? kind.tolerance] as const)))(
        "%s pulley %s is one part, its model's size",
        (_kind, partNumber, tolerance) => {
            const [key, pulley] = PULLEYS.items().find(([, each]) => each.partNumber === partNumber)!;
            const model = build(evaluator, studio, configuration(studio.studio, Object.fromEntries(COLUMNS.map((column, i) => [column, key[i]!]))));
            const [part] = model.parts();
            expect(model.parts()).toHaveLength(1);
            expect(part!.properties.get("PART_NUMBER")).toBe(partNumber);
            const measured = expected(pulley);
            const [lo, hi] = shapeBounds([part!.shape!]);
            expect(Math.abs((hi[2] - lo[2]) * 1000 - measured.size[2])).toBeLessThan(0.05);
            // A slice's teeth needn't reach their lands' circle on X or Y
            const across = Math.max(hi[0] - lo[0], hi[1] - lo[1]) * 1000;
            if (pulley.molded && !pulley.model.flange) expect(across).toBeLessThan(measured.size[0] + 0.05);
            else expect(Math.abs(across - measured.size[0])).toBeLessThan(0.05);
            const volume = volumeProperties(part!.shape!).volume * 1e9;
            expect(Math.abs(volume / measured.volume - 1)).toBeLessThan(tolerance);
        },
        300_000
    );
}
