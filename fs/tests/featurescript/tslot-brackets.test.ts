/** The T-slot brackets part set, each part built offline as `fs render` builds it: one solid, near its vendor's weight, its holes marked. */

import { beforeAll, expect, it } from "vitest";
import { RECORDS } from "../../../featurescripts/tslotBrackets/tslotBracketTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { markedHoles, metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;
/** Aluminum - 6063's, in pounds per cubic inch */
const DENSITY = 0.097;

let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "tslotBrackets"))[0]!;
}, 60_000);

it.each(RECORDS.tslotBracket!.values().map((record) => [record.part.partNumber, record] as const))("%s is one solid 80/20's size and weight, its holes marked", (partNumber, record) => {
    const model = build(evaluator, studio, configuration(studio.studio, record.values));
    try {
        const { size, weight } = record.part;
        const [width, leg, otherLeg] = size;
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);
        const [lo, hi] = model.solids.bounds([solid]);
        [leg, width - 0.125, otherLeg].forEach((each, i) => expect((hi[i]! - lo[i]!) / INCH).toBeCloseTo(each, 3));
        expect(markedHoles(model)).toHaveLength(width * (leg + otherLeg));

        // Its page rounds to a thousandth of a pound
        const pounds = (model.solids.volume(solid).volume / INCH ** 3) * DENSITY;
        if (weight !== undefined) expect(Math.abs(pounds - weight), `${pounds} lb`).toBeLessThan(0.001 + weight * 0.05);

        const { parts } = metadata(model) as { parts: Record<string, any>[] };
        expect(parts[0]).toMatchObject({ name: record.name, vendor: "80/20", material: "Aluminum - 6063", partNumber });
        expect(parts[0]!.mass / 0.45359237).toBeCloseTo(weight ?? pounds, 6);
    } finally {
        model.solids.dispose();
    }
});
