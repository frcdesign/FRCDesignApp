/**
 * Pulleys, built offline as `fs render` builds them (on brepkit), against their vendors' STEP files, which aren't kept:
 * the same size, and near their volume. `fs render pulleys --check-all` builds the rest.
 */

import { listedPartNumber } from "../core/lib/pages.ts";
import { beforeAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../fs/src/cli/config.ts";
import { build, configuration, geometryEvaluator, partSetStudios, type StudioRef } from "../../fs/src/cli/render.ts";
import type { Evaluator } from "../../fs/src/eval/index.ts";
import { nodeFiles } from "../../fs/src/util/node-files.ts";
import { expectHolesMarked } from "../../fs/tests/featurescript/block-modules.ts";
import { COLUMNS, manifest, PLAIN_PULLEYS, PULLEYS, RECORDS, STUDIOS } from "./pulleyTables.ts";

/** Each one's size across and along its axis, in mm, its volume, in mm³, and how far off that it may be. */
const MODELS: [what: string, partNumber: string, across: number, width: number, volume: number, tolerance: number][] = [
    ["a hex boss, the most used", "WCP-0564", 42, 14.2875, 11696.6, 0.03],
    ["no boss, SplineXS", "WCP-2576", 23, 14.2875, 2396.5, 0.05],
    ["no boss, hex", "WCP-1420", 28, 14.2875, 3018.6, 0.03],
    ["pockets", "WCP-2262", 60, 22.225, 24715.1, 0.03],
    ["GT2, pocketed", "WCP-0664", 51, 15.875, 14144.4, 0.03],
    ["GT2, its tips cut back", "WCP-0614", 15, 17.5, 1209.6, 0.03],
    ["a Falcon spline", "WCP-0318", 17.5, 30.15, 3046.9, 0.03],
    ["a keyway", "WCP-0076", 23, 14.5, 2359.3, 0.03],
    ["flat flanges", "am-4625", 41.275, 12.7, 10194.2, 0.03],
    ["molded, flared", "am-4960", 23.876, 12.7, 2670.4, 0.05],
    ["a hub shorter than its teeth", "am-2361a", 66.9925, 37.338, 50213.3, 0.08],
    ["flanges alone", "TTB-0061", 18.364, 21.675, 2710.2, 0.1],
    ["bolt circles", "TTB-0128", 79.25, 22.69, 77706.3, 0.03],
    ["thicker flanges, its screws left out", "240328", 41.702, 15.875, 13030.8, 0.08],
    ["RT25, its teeth nearly down to its bore", "REV-21-2201", 26.186, 18.694, 4018.7, 0.08],
    ["RT25", "REV-21-2205", 34.271, 18.694, 9642.5, 0.04],
    ["RT25, wide", "REV-21-2206", 34.271, 31.394, 16398.1, 0.04]
];

describe("pulleys, built", () => {
    let evaluator: Evaluator;
    let studio: StudioRef;
    let plain: StudioRef;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        evaluator = await geometryEvaluator(config);
        [studio, plain] = (await partSetStudios(config, "pulleys")) as [StudioRef, StudioRef];
    }, 60_000);

    /** The one part a pulley's configuration makes. */
    function part(partNumber: string, width?: string) {
        const [key, { spec }] = PULLEYS.items().find(([, pulley]) => pulley.spec.partNumber === partNumber && (width ?? pulley.spec.width) === pulley.spec.width)!;
        const model = build(evaluator, studio, configuration(studio.studio, Object.fromEntries(COLUMNS.map((column, i) => [column, key[i]!]))));
        expect(model.parts()).toHaveLength(1);
        const [made] = model.parts();
        expect(made!.properties.get("PART_NUMBER")).toBe(listedPartNumber(spec.vendor, partNumber));
        const solid = made!.shape!.solid!;
        const [lo, hi] = model.solids.bounds([solid]);
        return { holes: expectHolesMarked(model), size: [0, 1, 2].map((axis) => (hi[axis]! - lo[axis]!) * 1000), volume: model.solids.volume(solid).volume * 1e9 };
    }

    it.each(MODELS)("%s: %s measures its vendor's model", (_what, partNumber, across, width, volume, tolerance) => {
        const made = part(partNumber);
        expect(made.size[0]).toBeCloseTo(across, 1);
        expect(made.size[2]).toBeCloseTo(width, 1);
        expect(Math.abs(made.volume / volume - 1)).toBeLessThan(tolerance);
    }, 60_000);

    it.each([
        ["WCP-2044", 98.425, 14.1125],
        ["WCP-2042", 79.375, 14.2875],
        ["am-3402", 42, 14],
        ["am-3403", 42, 14],
        ["am-2234b", 74.168, 21.59]
    ])("%s, molded, is its drawing's or page's size", (partNumber, across, width) => {
        const { size } = part(partNumber);
        expect(size[0]).toBeCloseTo(across, 2);
        expect(size[2]).toBeCloseTo(width, 2);
    }, 60_000);

    it.each([
        ["TTB-0128", 12],
        ["am-2361a", 6],
        ["am-2813", 6],
        ["WCP-2044", 16],
        ["WCP-2041", 12],
        ["WCP-0564", 0],
        ["REV-25-2224", 0],
        ["REV-25-2284", 22]
    ])("%s has its #10 screws' holes marked", (partNumber, count) => {
        expect(part(partNumber).holes.get("clearance") ?? 0).toBe(count);
    }, 60_000);

    it.each([
        ["REV-25-2224", "IN_1_2", 50.439, 17.4625],
        ["REV-25-2248", "IN_1", 82.779, 30.1625]
    ])("%s's kit makes the %s one its drawing's size", (partNumber, madeWidth, across, width) => {
        const { size } = part(partNumber, madeWidth);
        expect(size[0]).toBeCloseTo(across, 2);
        expect(size[2]).toBeCloseTo(width, 2);
    }, 60_000);

    it.each([
        ["WCP-1472", 26.9875, 22.225, 3859.3],
        ["am-4647_1500", 41.275, 30.1625, 10406.2],
        ["am-4647_2000", 41.275, 42.8625, 12216.4]
    ])("%s, toothless, measures its vendor's model", (partNumber, across, width, volume) => {
        const [key] = PLAIN_PULLEYS.items().find(([, pulley]) => pulley.partNumber === partNumber)!;
        const model = build(evaluator, plain, configuration(plain.studio, RECORDS.plainPulley!.get(key)!.values));
        expect(model.parts()).toHaveLength(1);
        const made = model.parts()[0]!;
        expect(made.properties.get("PART_NUMBER")).toBe(partNumber);
        const solid = made.shape!.solid!;
        const [lo, hi] = model.solids.bounds([solid]);
        expect((hi[0]! - lo[0]!) * 1000).toBeCloseTo(across, 2);
        expect((hi[2]! - lo[2]!) * 1000).toBeCloseTo(width, 2);
        expect(Math.abs((model.solids.volume(solid).volume * 1e9) / volume - 1)).toBeLessThan(0.03);
    }, 60_000);

    it("a slice is its teeth's width, with windows cut in it", () => {
        const { size, volume } = part("WCP-2041");
        expect(size[2]).toBeCloseTo(7.9375, 3);
        expect(volume).toBeLessThan(0.7 * Math.PI * (size[0]! / 2) ** 2 * size[2]!);
    }, 60_000);
});

describe("pulleys manifest", () => {
    it("asks vendor, belt, bore, teeth and width, and starts at the most used", () => {
        expect(STUDIOS.pulley.inputs.map((input) => input.id)).toEqual(COLUMNS);
        expect(STUDIOS.pulley.defaults()).toEqual({ vendor: "WCP", belt: "HTD_5MM", bore: "HEX_1_2", teeth: "T24_ALUMINUM", width: "MM_9" });
    });

    it("lists every pulley once, by part number, but for REV's kits, which make two widths", () => {
        const { pulleys } = manifest() as { pulleys: { partNumber: string }[] };
        expect(pulleys).toHaveLength(94);
        expect(new Set(pulleys.map((pulley) => pulley.partNumber)).size).toBe(88);
    });
});
