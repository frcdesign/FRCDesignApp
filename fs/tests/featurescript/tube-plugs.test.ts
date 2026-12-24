// What tubePlugTables.ts offers, and each plug built offline as `fs render` builds it.

import { beforeAll, describe, expect, it } from "vitest";
import * as DEFINITION from "../../../featurescripts/tubePlugs/tubePlugTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { inputShows, shows } from "../../src/cli/configured-studios.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { toPlain } from "../../src/eval/geometry.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const STUDIO = DEFINITION.STUDIOS.tubePlug;
const RECORDS = DEFINITION.RECORDS.tubePlug!.values();
const INCH = 0.0254;

function shown(inputId: string, selection: Record<string, string>): string[] {
    const input = STUDIO.inputs.find((each) => each.id === inputId)!;
    if (input.fixed || !inputShows(input, selection)) return [];
    return input.options.filter((option) => shows(option, selection)).map((option) => option.id);
}

describe("tube plugs configuration", () => {
    it("asks vendor, then dimensions and wall", () => {
        expect(STUDIO.inputs.map((input) => input.id)).toEqual(["vendor", "dimensions", "wall"]);
        expect(STUDIO.defaults()).toEqual({ vendor: "WCP", dimensions: "TUBE_2X1", wall: "WALL_1_16" });
    });

    it("offers only what each vendor makes", () => {
        expect(shown("dimensions", { vendor: "THRIFTYBOT" })).toEqual(["TUBE_1X1", "TUBE_2X1", "TUBE_2X2"]);
        expect(shown("wall", { vendor: "WCP", dimensions: "TUBE_1_5X1_5" })).toEqual(["WALL_1_16", "WALL_1_8"]);
        // SDS makes plugs for one wall
        expect(shown("wall", { vendor: "SDS", dimensions: "TUBE_2X1" })).toEqual([]);
    });
});

describe("tube plugs", () => {
    let evaluator: Evaluator;
    let studio: StudioRef;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        [studio] = (await partSetStudios(config, "tubePlugs")) as [StudioRef];
    }, 60_000);

    it.each(RECORDS.map((record) => [record.key.join(" "), record] as const))("%s is one solid filling its tube, with its vendor's properties", (_, record) => {
        const model = build(evaluator, studio, configuration(studio.studio, record.values));
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);

        const [width, height] = record.plug.section;
        const [lo, hi] = model.solids.bounds([solid]);
        [-width / 2, -height / 2, -0.75].forEach((low, i) => expect(lo[i]! / INCH).toBeCloseTo(low, 4));
        [width / 2, height / 2, 0].forEach((high, i) => expect(hi[i]! / INCH).toBeCloseTo(high, 4));

        const { parts } = metadata(model) as { parts: Record<string, unknown>[] };
        const { name, vendor, partNumber, material, mass } = record.manifest();
        expect(parts[0]).toMatchObject({ name, vendor, material, ...(partNumber ? { partNumber } : {}) });
        expect(toPlain(bodies[0]!.properties.get("MASS_OVERRIDE"))).toBe(mass);

        // Every hole is marked: a hole along X is two, one from each side
        const { endHoles, sideHoles } = record.plug;
        const holes = new Map(
            model.attributes
                .map(({ value }) => toPlain(value) as Record<string, unknown> | undefined)
                .filter((attribute) => attribute?.attributeId !== undefined)
                .map((attribute) => [JSON.stringify(attribute!.attributeId), attribute!.isTappedHole])
        );
        const tapped = [...holes.values()].filter(Boolean).length;
        const alongX = sideHoles.filter(([axis]) => axis === "X").length;
        expect(tapped).toBe(endHoles.filter(([, , each]) => each).length + sideHoles.length + alongX);
        expect(holes.size - tapped).toBe(endHoles.filter(([, , each]) => !each).length);
    });

    it("taps #10-32 through the end and along Y, and in from each side along X", () => {
        const model = build(evaluator, studio, configuration(studio.studio, { vendor: "WCP", dimensions: "TUBE_2X1", wall: "WALL_1_16" }));
        const { parts } = metadata(model) as { parts: { threads: { size: string; through: boolean; depth?: number }[] }[] };
        const threads = [...parts[0]!.threads].sort((a, b) => Number(b.through) - Number(a.through));
        expect(threads).toHaveLength(2);
        expect(threads[0]).toEqual({ size: "#10-32", external: false, through: true });
        expect(threads[1]).toMatchObject({ size: "#10-32", through: false });
        // The tube's inside, less WCP's 0.005 in, to 0.1 in short of the outermost holes along Y
        expect(threads[1]!.depth! / INCH).toBeCloseTo(1.87 / 2 - 0.5 - 0.1, 6);
    });
});
