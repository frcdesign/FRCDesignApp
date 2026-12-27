// What gearTables.ts offers, laid out by vendor, pitch, bore and teeth; and a gear of each construction, built offline
// as `fs render` builds it.

import { listedPartNumber } from "../../../featurescripts/core/lib/pages.ts";
import { beforeAll, describe, expect, it } from "vitest";
import { COLUMNS, GEAR_LIST, HOLES, manifest, STUDIOS } from "../../../featurescripts/gears/gearTables.ts";
import { publishedMass } from "../../../featurescripts/gears/lib/weights.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { inputShows, shows } from "../../src/cli/configured-studios.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { toPlain } from "../../src/eval/geometry.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { expectHolesMarked } from "./block-modules.ts";

const INCH = 0.0254;
const STUDIO = STUDIOS.gear;

function shown(inputId: string, selection: Record<string, string>): string[] {
    const input = STUDIO.inputs.find((each) => each.id === inputId)!;
    if (input.fixed || !inputShows(input, selection)) return [];
    return input.options.filter((option) => shows(option, selection)).map((option) => option.id);
}

describe("gears manifest", () => {
    it("the configuration asks vendor, then pitch, bore and teeth", () => {
        expect(STUDIO.inputs.map((input) => input.id)).toEqual(["vendor", "pitch", "bore", "teeth"]);
        expect(STUDIO.defaults()).toEqual({ vendor: "WCP", pitch: "DP_20", bore: "HEX_1_2", teeth: "T20_STEEL" });
    });

    it("offers every gear each vendor lists, once", () => {
        const { gears } = manifest() as { gears: { vendor: string; partNumber: string }[] };
        const count = (vendor: string) => new Set(gears.filter((gear) => gear.vendor === vendor).map((gear) => gear.partNumber)).size;
        expect([count("WCP"), count("AM"), count("REV")]).toEqual([301, 98, 41]);
        expect(gears).toHaveLength(440);
    });

    it("shows each input only where there's a choice", () => {
        expect(shown("pitch", { vendor: "WCP" })).toEqual(["DP_10", "DP_20", "DP_32"]);
        expect(shown("bore", { vendor: "WCP", pitch: "DP_10" })).toEqual(["SPLINE_XS", "HEX_1_2"]);
        // REV's one 32 DP gear
        expect(shown("bore", { vendor: "REV", pitch: "DP_32" })).toEqual([]);
        expect(shown("teeth", { vendor: "REV", pitch: "DP_32", bore: "RS550" })).toEqual([]);
    });

    it("every hole pattern is a gear's", () => {
        expect(new Set(GEAR_LIST.flatMap((gear) => gear.dimensions.holes ?? []))).toEqual(new Set(Object.keys(HOLES)));
    });
});

describe("gears' geometry", () => {
    let evaluator: Evaluator;
    let ref: StudioRef;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        ref = (await partSetStudios(config, "gears"))[0]!;
    }, 60_000);

    // Its volume in cubic inches, as its vendor's model has it, where it was measured
    it.each([
        ["WCP-0734", "a hub each side", undefined],
        ["WCP-1006", "a SplineXS bore, and no hub", undefined],
        ["WCP-1430", "a pocket one side, and MotionX holes", undefined],
        ["WCP-1200", "no pocket, with holes beside its rim", undefined],
        ["am-4391", "pocketed both sides", 0.3045],
        ["am-4146", "a Falcon bore", 0.1026],
        ["REV-21-1947", "a chamfered hub, a pocket and holes", 1.5595],
        ["WCP-1150", "a counterbored round bore", 0.0554],
        ["WCP-0899", "a keyed bore", 0.1304]
    ])("%s builds as one part: %s", (partNumber, _, volume) => {
        const gear = GEAR_LIST.find((each) => each.listing.partNumber === partNumber)!;
        const model = build(evaluator, ref, configuration(ref.studio, Object.fromEntries(COLUMNS.map((column, i) => [column, gear.key[i]!]))));
        // A slot is two screws' holes run together
        const holes = gear.dimensions.holes === undefined ? 0 : HOLES[gear.dimensions.holes]!.flat().length;
        expect(expectHolesMarked(model).get("clearance") ?? 0).toBe(holes);
        const parts = model.parts();
        expect(parts).toHaveLength(1);
        const solid = parts[0]!.shape!.solid!;
        const [lo, hi] = model.solids.bounds([solid]);
        expect(hi[2] / INCH).toBeCloseTo(gear.end("top"), 6);
        expect(lo[2] / INCH).toBeCloseTo(-gear.end("bottom"), 6);
        expect(hi[0] / INCH).toBeLessThan(gear.dimensions.tipRadius + 1e-6);
        expect(hi[0] / INCH).toBeGreaterThan(gear.dimensions.rootRadius);
        if (volume !== undefined) expect(Math.abs(model.solids.volume(solid).volume / INCH ** 3 / volume - 1)).toBeLessThan(0.02);
        expect(toPlain(parts[0]!.properties.get("PART_NUMBER")!)).toBe(listedPartNumber(gear.listing.vendor, partNumber));
        expect(parts[0]!.properties.get("MASS_OVERRIDE") !== undefined).toBe(publishedMass(partNumber) !== undefined);
    }, 30_000);
});
