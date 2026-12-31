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

const STUDIO = DEFINITION.STUDIOS.tubePlug!;
const RECORDS = DEFINITION.PLUG_RECORDS.values();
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
    let sleeves: StudioRef;
    let supports: StudioRef;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        [studio, sleeves, supports] = (await partSetStudios(config, "tubePlugs")) as [StudioRef, StudioRef, StudioRef];
    }, 60_000);

    /** REV's STEP files' volumes, in cubic inches. */
    const MACHINED_VOLUMES: Record<string, number> = {
        ...{ "REV-21-2710": 0.6567, "REV-21-2711": 0.7023, "REV-21-2712": 0.3295, "REV-21-3610": 0.421 },
        ...{ "REV-21-3611": 0.2776, "REV-21-3612": 0.8013, "REV-21-3613": 0.6706, "REV-21-3616": 0.5332 }
    };

    it.each(RECORDS.map((record) => [record.key.join(" "), record] as const))("%s is one solid filling its tube, with its vendor's properties", (_, record) => {
        const model = build(evaluator, studio, configuration(studio.studio, record.values));
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);

        const [width, height] = record.plug.section;
        const [lo, hi] = model.solids.bounds([solid]);
        [-width / 2, -height / 2, record.plug.machined ? -0.74 : -0.75].forEach((low, i) => expect(lo[i]! / INCH).toBeCloseTo(low, 4));
        [width / 2, height / 2, 0].forEach((high, i) => expect(hi[i]! / INCH).toBeCloseTo(high, 4));

        const machined = MACHINED_VOLUMES[record.plug.partNumber!];
        expect(machined !== undefined).toBe(record.plug.machined !== undefined);
        if (machined) expect(Math.abs(model.solids.volume(solid).volume / INCH ** 3 / machined - 1)).toBeLessThan(0.025);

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

    /** Their STEP files' volumes, in mm³. */
    const SLEEVE_VOLUMES: Record<string, number> = {
        ...{ "WCP-0377": 5370, "WCP-0378": 1625.1, "WCP-0379": 3901.9, "WCP-0380": 4700.1 },
        ...{ "WCP-0381": 4192.4, "WCP-0382": 901.5, "WCP-0383": 2421.3, "WCP-0384": 3405.1 }
    };

    it.each(DEFINITION.SLEEVE_RECORDS.values().map((record) => [record.sleeve.partNumber, record] as const))("%s, a sleeve, is one solid of WCP's volume, with room for its plug", (partNumber, record) => {
        const model = build(evaluator, sleeves, configuration(sleeves.studio, record.values));
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);
        const [lo, hi] = model.solids.bounds([solid]);
        [-0.8125, 0].forEach((z, i) => expect([lo, hi][i]![2]! / INCH).toBeCloseTo(z, 4));
        expect(Math.abs((model.solids.volume(solid).volume * 1e9) / SLEEVE_VOLUMES[partNumber]! - 1)).toBeLessThan(0.05);
        // It takes the 1/8 in wall plug of its tube
        const plug = DEFINITION.PLUGS.get(["WCP", record.key[1], "WALL_1_8"])!;
        plug.section.forEach((width, i) => expect(2 * record.sleeve.cavity[i]!).toBeGreaterThanOrEqual(width));
        expect(metadata(model)).toMatchObject({ parts: [{ partNumber, vendor: "West Coast Products", material: "ABS" }] });
    });

    /** Their STEP files' volumes, in cubic inches. */
    const SUPPORT_VOLUMES: Record<string, number> = {
        ...{ "REV-21-2717": 0.1842, "REV-21-3717": 0.2401, "REV-21-3618": 0.1647, "REV-21-2716": 0.4334 },
        ...{ "REV-21-2715": 0.3761, "REV-21-3619": 0.4515, "REV-21-3620": 0.36, "REV-21-3623": 0.2826 }
    };

    it.each(DEFINITION.SUPPORT_RECORDS.values().map((record) => [record.support.partNumber, record] as const))("%s, a support, is one solid of REV's volume that fits in its tube", (partNumber, record) => {
        const model = build(evaluator, supports, configuration(supports.studio, record.values));
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);
        const [, hi] = model.solids.bounds([solid]);
        DEFINITION.inside(record.key[1], record.key[2]).forEach((width, i) => expect(hi[i]! / INCH).toBeLessThan(width / 2));
        expect(Math.abs(model.solids.volume(solid).volume / INCH ** 3 / SUPPORT_VOLUMES[partNumber]! - 1)).toBeLessThan(0.05);
        expect(metadata(model)).toMatchObject({ parts: [{ partNumber, vendor: "REV Robotics", material: "Glass-Filled Nylon", mass: record.support.grams / 1000 }] });
    });

    it("taps #10-32 through the end and along Y, and in from each side along X", () => {
        const model = build(evaluator, studio, configuration(studio.studio, { vendor: "WCP", dimensions: "TUBE_2X1", wall: "WALL_1_16" }));
        const { parts } = metadata(model) as { parts: { threads: { size: string; through: boolean; depth?: number }[] }[] };
        const threads = [...parts[0]!.threads].sort((a, b) => Number(b.through) - Number(a.through));
        expect(threads).toHaveLength(2);
        expect(threads[0]).toEqual({ size: "#10-32", external: false, through: true });
        expect(threads[1]).toMatchObject({ size: "#10-32", through: false });
        // The tube's inside, less WCP's 0.01 in, to 0.1 in short of the outermost holes along Y
        expect(threads[1]!.depth! / INCH).toBeCloseTo(1.865 / 2 - 0.5 - 0.1, 6);
    });
});
