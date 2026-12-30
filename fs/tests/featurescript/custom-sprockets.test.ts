/** The custom sprockets part set, built offline as `fs render` builds it: one solid of the size its chain and teeth give. */

import { beforeAll, describe, expect, it } from "vitest";
import { CustomSprocketBore, RECORDS, STUDIOS } from "../../../featurescripts/customSprockets/customSprocketTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { FeatureError } from "../../src/cli/render-part.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;

describe("custom sprockets", () => {
    let evaluator: Evaluator;
    let studio: StudioRef;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        studio = (await partSetStudios(config, "customSprockets"))[0]!;
    }, 60_000);

    it("is a configuration Onshape takes", () => {
        expect(STUDIOS.customSprocket!.problems()).toEqual([]);
    });

    // ANSI B29.1's outside diameter: the pitch by 0.6 + cot(180 degrees / teeth). An even count has teeth across from each other
    it.each([
        ["ANSI_25", 10, 0.25, 0.11],
        ["ANSI_25", 64, 0.25, 0.11],
        ["ANSI_35", 24, 0.375, 0.169]
    ])("%s with %i teeth is as big as the standard says", (chain, teeth, pitch, thickness) => {
        const model = build(evaluator, studio, configuration(studio.studio, { chain, teeth: `${teeth}`, boreType: "NONE" }));
        const [lo, hi] = model.solids.bounds([model.parts()[0]!.shape!.solid!]);
        const outside = pitch * (0.6 + 1 / Math.tan(Math.PI / teeth));
        const across = Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!) / INCH;
        expect(across).toBeGreaterThan(outside * 0.94);
        expect(across).toBeLessThan(outside + 0.001);
        expect((hi[2]! - lo[2]!) / INCH).toBeCloseTo(thickness, 5);
        model.solids.dispose();
    }, 60_000);

    it.each(CustomSprocketBore.values)("cuts a %s bore, through its hub and past its holes", (boreType) => {
        const choices = { chain: "ANSI_35", teeth: "30", boreType, hub: "true", hubDiameter: "1.75 in", hubLength: "0.75 in", holes: "true", holeCircle: "2.5 in", holeCount: "4" };
        const model = build(evaluator, studio, configuration(studio.studio, choices));
        expect(model.parts()).toHaveLength(1);
        const solid = model.parts()[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);
        const holds = (x: number, y: number, z: number) => model.solids.holds(solid, [x * INCH, y * INCH, z * INCH], 1e-7);
        expect(holds(0.01, 0.01, 0.3)).toBe(boreType === "NONE");
        expect([holds(0, 0.8, 0.37), holds(0, 0.8, -0.37), holds(0, 0.8, 0.38), holds(0, 0.95, 0.2)]).toEqual([true, true, false, false]);
        expect([holds(0, 1.25, 0), holds(1.25, 0, 0), holds(0.88, 0.88, 0)]).toEqual([false, false, true]);

        const { parts } = metadata(model) as { parts: Record<string, any>[] };
        const record = RECORDS.customSprocket!.find(({ values }) => values.chain === "ANSI_35" && values.boreType === boreType && values.material === "PLA")!;
        expect(parts[0]).toMatchObject({ name: `30T ${record.name}`, vendor: "Custom", material: "PLA" });
        model.solids.dispose();
    }, 60_000);

    it.each<[string, Record<string, string>, string, string[]]>([
        ["a hub over the teeth", { hub: "true", hubDiameter: "3 in" }, "Hub reaches the teeth, shrink it or add teeth.", ["teeth", "hubDiameter"]],
        ["a bore over the teeth", { teeth: "9", boreType: "HEX_CUSTOM", hexWidth: "0.7 in" }, "Bore reaches the teeth, shrink it or add teeth.", ["teeth", "hexWidth"]],
        ["a bore wider than the hub", { hub: "true", hubDiameter: "0.5 in" }, "Bore is bigger than the hub, shrink it or widen the hub.", ["boreType", "hubDiameter"]],
        ["a clearance its spline can't take", { boreType: "SPLINE_XS", teeth: "60", fit: "CUSTOM", fitClearance: "0.1 in" }, "Clearance is too large for this spline.", ["fitClearance"]],
        ["holes over the teeth", { holes: "true", holeCircle: "1.8 in" }, "Holes reach the teeth, shrink their circle or add teeth.", ["teeth", "holeCircle", "holeDiameter"]],
        ["holes over the bore", { holes: "true", holeCircle: "0.7 in" }, "Holes reach the bore, widen their circle.", ["holeCircle", "holeDiameter"]],
        ["holes over each other", { holes: "true", holeCount: "24" }, "Holes overlap, use fewer or widen their circle.", ["holeCircle", "holeDiameter", "holeCount"]],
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
    }, 60_000);
});
