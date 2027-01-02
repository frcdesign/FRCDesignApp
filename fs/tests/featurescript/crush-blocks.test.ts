/** The crush blocks part set, built offline as `fs render` builds it: one solid that fits its tube, with its holes. */

import { beforeAll, describe, expect, it } from "vitest";
import { RECORDS, STUDIOS } from "../../../featurescripts/crushBlocks/crushBlockTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { FeatureError } from "../../src/cli/render-part.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;
/** Each tube's inside with 1/8 in walls or its own, and a point in its hollow corner, where MAXTube has one */
const INSIDES: Record<string, { size: [number, number]; corner?: [number, number] }> = {
    TUBE_2X1: { size: [1.75, 0.75] },
    TUBE_1X1: { size: [0.75, 0.75] },
    TUBE_2X2: { size: [1.75, 1.75] },
    MAXTUBE_2X1: { size: [1.92, 0.75], corner: [0.85, 0.3] },
    MAXTUBE_2X1_LIGHT: { size: [1.92, 0.92], corner: [0.85, 0.35] },
    MAXTUBE_1X1: { size: [0.92, 0.92], corner: [0.35, 0.35] },
    MAXTUBE_2X2: { size: [1.75, 1.75], corner: [0.85, 0.85] }
};

describe("crush blocks", () => {
    let evaluator: Evaluator;
    let studio: StudioRef;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        studio = (await partSetStudios(config, "crushBlocks"))[0]!;
    }, 60_000);

    it("is a configuration Onshape takes", () => {
        expect(STUDIOS.crushBlock!.problems()).toEqual([]);
    });

    it.each(RECORDS.crushBlock!.filter(({ values }) => values.material === "PLA"))("$name fits its tube, with its holes both ways", (record) => {
        const { size, corner } = INSIDES[record.values.tube!]!;
        for (const clearance of [0, 0.02]) {
            const model = build(evaluator, studio, configuration(studio.studio, { ...record.values, length: "2.05 in", clearance: `${clearance} in` }));
            const bodies = model.parts();
            expect(bodies).toHaveLength(1);
            const solid = bodies[0]!.shape!.solid!;
            expect(model.solids.pieces(solid)).toHaveLength(1);
            const [lo, hi] = model.solids.bounds([solid]);
            [size[0] - clearance, size[1] - clearance, 2.05].forEach((each, i) => expect((hi[i]! - lo[i]!) / INCH).toBeCloseTo(each, 3));

            const holds = (x: number, y: number, z: number) => model.solids.holds(solid, [x * INCH, y * INCH, z * INCH], 1e-7);
            if (corner) expect(holds(...corner, 0.2)).toBe(false);
            expect(holds(0.2, 0.2, 0.2)).toBe(true);
            // 1/4 in holes on the half inch grid, whatever the clearance, but for the one at 2 in, which would break through the end
            for (const z of [0.5, 1, 1.5]) {
                expect([0, 0.12, 0.13].map((off) => [holds(0, 0.2, z + off), holds(0.2, 0, z + off)])).toEqual([
                    [false, false],
                    [false, false],
                    [true, true]
                ]);
            }
            expect(holds(0, 0.2, 2)).toBe(true);
            if (size[0] > 1) expect([holds(0.5, 0.2, 1), holds(-0.5, 0.2, 1)]).toEqual([false, false]);
            if (size[1] > 1) expect([holds(0.2, 0.5, 1), holds(0.2, -0.5, 1)]).toEqual([false, false]);

            const { parts } = metadata(model) as { parts: Record<string, any>[] };
            expect(parts[0]).toMatchObject({ name: record.name, vendor: "Custom", material: "PLA" });
            model.solids.dispose();
        }
    }, 60_000);

    it.each(["TUBE_2X1", "TUBE_2X2", "MAXTUBE_2X1"].flatMap((tube) => ["HEIGHT", "WIDTH"].map((slot) => [tube, slot] as const)))(
        "opens the first holes of %s to its end, %s alone",
        (tube, slot) => {
            const model = build(evaluator, studio, configuration(studio.studio, { tube, slot, length: "2.05 in", clearance: "0.02 in" }));
            const solid = model.parts()[0]!.shape!.solid!;
            expect(model.solids.pieces(solid)).toHaveLength(1);
            const holds = (x: number, y: number, z: number) => model.solids.holds(solid, [x * INCH, y * INCH, z * INCH], 1e-7);
            // One beside a hole's axis, so as not to be in the one that crosses it
            const inHeight = (z: number) => holds(0, 0.2, z);
            const inWidth = (z: number) => holds(0.2, 0, z);
            const [open, closed] = slot === "HEIGHT" ? [inHeight, inWidth] : [inWidth, inHeight];
            // It ends on top of a 0.19 in screw at 0.5 in, so that the other screws are in the middle of their holes
            for (const z of [0.01, 0.2, 0.5, 0.59]) expect(open(z)).toBe(false);
            for (const each of [open, closed]) expect([each(0.6), each(1), each(1.5)]).toEqual([true, false, false]);
            expect([closed(0.01), closed(0.2), closed(0.5)]).toEqual([true, true, true]);
            // All the way through
            const along = [-0.3, -0.005, 0, 0.005, 0.3];
            expect(along.map((at) => (slot === "HEIGHT" ? holds(0, at, 0.1) : holds(at, 0, 0.1)))).toEqual(along.map(() => false));
            model.solids.dispose();
        },
        60_000
    );

    it.each<[string, Record<string, string>, string, string[]]>([
        ["a wall that leaves no room", { wall: "CUSTOM", wallThickness: "0.45 in", clearance: "0.1 in" }, "Wall fills the tube, make it thinner.", ["wallThickness"]],
        ["an unknown color", { color: "puce" }, "Unknown color, enter a hex code like 4DD188.", ["color"]]
    ])("says why it can't make %s", (_, choices, message, parameters) => {
        try {
            build(evaluator, studio, configuration(studio.studio, choices));
        } catch (caught) {
            if (!(caught instanceof FeatureError)) throw caught;
            expect(caught.status).toMatchObject({ message, parameters });
            return;
        }
        throw new Error("it was made");
    });
});
