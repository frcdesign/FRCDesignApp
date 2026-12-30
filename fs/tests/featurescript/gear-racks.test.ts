/** Builds WCP's gear racks offline, and compares them with their STEP files. */

import { beforeAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;
/** Their STEP files' volumes, in cubic inches, and widths across their teeth. */
const RACKS: Record<string, { partNumber: string; volume: number; width: number }> = {
    DP_20: { partNumber: "WCP-0291", volume: 3.0702, width: 0.925 },
    DP_10: { partNumber: "WCP-0543", volume: 3.0656, width: 0.975 }
};

describe("gear racks", () => {
    let evaluator: Evaluator;
    let studio: StudioRef;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        studio = (await partSetStudios(config, "gearRacks"))[0]!;
    }, 60_000);

    const racked = (pitch: string, length: number) => {
        const model = build(evaluator, studio, configuration(studio.studio, { pitch, length: `${length} in` }));
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);
        const [lo, hi] = model.solids.bounds([solid]);
        const size = hi.map((each, i) => (each - lo[i]!) / INCH);
        return { model, size, volume: model.solids.volume(solid).volume / INCH ** 3 };
    };

    it.each(Object.entries(RACKS))("%s whole is its vendor's", (pitch, { partNumber, volume, width }) => {
        const rack = racked(pitch, 35.5);
        expect(rack.size[0]).toBeCloseTo(35.5, 4);
        expect(rack.size[1]).toBeCloseTo(width, 3);
        expect(rack.size[2]).toBeCloseTo(0.125, 4);
        expect(Math.abs(rack.volume / volume - 1)).toBeLessThan(0.002);
        expect((metadata(rack.model) as { parts: unknown[] }).parts[0]).toMatchObject({ partNumber, vendor: "West Coast Products" });
    });

    // Through a hole, a lobe's fillet, and between lobes
    it.each([0.5, 1.45, 2.8, 10, 35.4])("cut to %s in is one piece that long", (length) => {
        expect(racked("DP_20", length).size[0]).toBeCloseTo(length, 4);
    });
});
