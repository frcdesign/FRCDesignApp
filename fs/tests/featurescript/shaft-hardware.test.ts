/**
 * What the shaft hardware's three part sets offer, and each part built offline as `fs render` builds it: one solid, the size WCP's
 * drawing or STEP file gives, bored for its shaft, with every hole marked.
 */

import { beforeAll, describe, expect, it } from "vitest";
import * as ROLLER from "../../../featurescripts/shaftHardware/rollerHardwareTables.ts";
import * as SHAFT from "../../../featurescripts/shaftHardware/shaftHardwareTables.ts";
import * as SPACER from "../../../featurescripts/shaftHardware/shaftSpacerTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { inputShows, shows } from "../../src/cli/configured-studios.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { toPlain } from "../../src/eval/geometry.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const STUDIOS = { ...SHAFT.STUDIOS, ...ROLLER.STUDIOS, ...SPACER.STUDIOS };
const RECORDS = { ...SHAFT.RECORDS, ...ROLLER.RECORDS, ...SPACER.RECORDS };

const INCH = 0.0254;
const HXL = 1.1245;
/** How far a split collar goes along X: its gap, 0.063 in, takes the widest of its circle. */
const splitWidth = (outside: number): number => Math.sqrt(outside ** 2 - 0.063 ** 2);

/**
 * Each part's size along X, Y and Z, and its bore's width across flats or diameter, in inches, and how many holes it
 * has tapped and for clearance: from WCP's drawings and STEP files.
 */
const DRAWN: Record<string, [size: [number, number, number], bore: number, tapped: number, clearance: number]> = {
    "WCP-2011": [[2.5, 2.5, 0.625], 0.159, 0, 8],
    "WCP-2012": [[2.5, 2.5, 0.625], 0.5, 0, 8],
    "WCP-2013": [[2.5, 2.5, 0.75], 0.5, 8, 0],
    "WCP-2014": [[2.5, 2.5, 0.75], 0.5, 8, 0],
    "WCP-2015": [[2.5, 2.5, 0.75], HXL, 8, 0],
    "WCP-2095": [[1.377, 1.377, 0.563], 0.502, 2, 4],
    "WCP-2097": [[1.249, 1.249, 0.563], 0.502, 0, 0],
    "WCP-2030": [[1.375, 1.375, 1.375], 0.5, 2, 0],
    "WCP-2031": [[1.3976, 1.3976, 1.875], 0.5, 2, 0],
    "WCP-2033": [[1.375, 1.375, 2.375], 0.5, 2, 0],
    "WCP-2034": [[1.375, 1.375, 2.375], 0.5, 4, 0],
    "WCP-2599": [[1.249, 1.249, 0.375], 1, 0, 0],
    "WCP-2773": [[1.249, 1.249, 0.375], 0.875, 0, 0],
    ...Object.fromEntries([1.75, 2.25, 2.75].flatMap((length, i) => [1741, 2502].map((first) => [`WCP-${first + i}`, [[0.6299, 0.6299, length], 0.196, 0, 1]]))),
    "WCP-2099": [[1.377, 1.377, 0.688], 0.635, 2, 0],
    "WCP-2100": [[1.377, 1.377, 0.813], 0.635, 2, 0],
    "WCP-2207": [[splitWidth(2), 2, 0.5], HXL, 2, 0],
    "WCP-2208": [[splitWidth(2.5), 2.5, 0.5], HXL, 6, 0],
    ...Object.fromEntries([1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2].map((width, i) => [`WCP-${2186 + i}`, [[35 / 25.4, 35 / 25.4, width], HXL, 0, 0]])),
    ...Object.fromEntries([1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2].map((width, i) => [`WCP-${2191 + i}`, [[2.5, 2.5, width], HXL, 0, 8]])),
    "WCP-2023": [[2, 2.75, 0.375], HXL, 6, 4],
    "WCP-2392": [[2, 1, 3.25], HXL, 22, 0]
};

/** How far along Z each studio's parts are bored through and nothing else, in inches: a stub hub's bore is its bearings'. */
const BORED_AT: Record<string, number> = { hub: -0.2, rollerHub: -0.2, stubHub: -0.75, stubShaft: 0.5, adapter: 0, collar: 0, spacer: 0, block: 0.2 };

/** Plain spacers' sizes, from their stores' pages. */
const plain = (numbers: readonly string[], bore: number, outside: number, widths: readonly number[]) =>
    Object.fromEntries(numbers.map((number, i) => [number, [[outside, outside, widths[i]!], bore, 0, 0]])) as typeof DRAWN;
const counted = (prefix: string, first: number, count: number) =>
    Array.from({ length: count }, (_, i) => `${prefix}${String(first + i).padStart(4, "0")}`);
const WCP_WIDTHS = [1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2];
const ANDYMARK_WIDTHS = { "063": 1 / 16, "100": 0.1, "125": 1 / 8, "188": 3 / 16, "250": 1 / 4, "375": 3 / 8, "500": 1 / 2, "1000": 1 };
const andyMark = (part: string, bore: number, outside: number) =>
    plain(Object.keys(ANDYMARK_WIDTHS).map((end) => `${part}-${end}`), bore, outside, Object.values(ANDYMARK_WIDTHS));
/** Splines, whose bores aren't a width: only their sizes are compared. */
const SPLINE_SPACERS = {
    ...plain(counted("WCP-", 1403, 3), 0, 0.625, WCP_WIDTHS.slice(1)),
    ...plain(counted("REV-21-", 2540, 4), 0, 1.5, WCP_WIDTHS.slice(1))
};
/** Adapters to 1/2 in hex, 13.75 mm across their rounded corners, by their lengths and their hex bores' widths. */
const adapters = (lengths: Record<string, number>, bore = 0) =>
    Object.fromEntries(
        Object.entries(lengths).map(([number, length]) => [number, [[13.75 / 25.4, 0.499, length], bore, 0, 0]])
    ) as typeof DRAWN;
/** Splined and keyed, so only their sizes are compared. */
const SPLINE_ADAPTERS = adapters({
    ...{ "WCP-1118": 1, "WCP-0794": 1, "REV-21-4484": 20 / 25.4, "REV-21-1879": 20 / 25.4, "TTB-0130": 1, "TTB-0044": 1, "TTB-0043": 1 },
    ...{ "am-5687_short": 0.5, "am-5687_long": 1, "am-0588_short": 0.5, "am-0588_long": 1, "am-4187_short": 0.5, "am-4187": 1 }
});
Object.assign(DRAWN, SPLINE_SPACERS, SPLINE_ADAPTERS, {
    ...adapters({ "WCP-0063": 0.5, "am-3832_short": 0.5, "am-3832_long": 1 }, 0.376),
    ...adapters({ "TTB-0439": 1 }, 0.28),
    ...plain(counted("WCP-", 786, 7), 0.51, 0.75, WCP_WIDTHS),
    ...plain(counted("WCP-", 955, 7), 0.385, 0.625, WCP_WIDTHS),
    ...plain(counted("REV-21-", 2003, 4), 0.51, 0.72, WCP_WIDTHS.slice(1)),
    ...plain(["1/16", "1/8", "1/4", "1/2"].map((end) => `TTB-0017-${end}`), 0.51, 0.76, WCP_WIDTHS.slice(1)),
    ...andyMark("am-3948", 0.51, 0.787),
    ...andyMark("am-3947a", 0.385, 0.625),
    ...andyMark("am-3947", 0.385, 0.787),
    ...plain(["REV-21-4483"], 8.4 / 25.4, 15 / 25.4, [1.5 / 25.4]),
    ...plain(["REV-21-2078"], 8.4 / 25.4, 0.56, [1 / 8])
});
/** What their stores' pages say some weigh, in grams. */
const WEIGHTS: Record<string, number> = {
    ...{ "REV-21-2006": 1.9, "REV-21-2543": 5.3 },
    ...{ "am-3832_short": 5.67, "am-3832_long": 11.34, "TTB-0044": 15.9, "TTB-0130": 18.1, "TTB-0043": 18.6, "TTB-0439": 6.39 }
};

const PARTS = Object.entries(RECORDS).flatMap(([studio, records]) =>
    records.values().map((record) => [record.part.partNumber, studio, record] as const)
);

function shown(studio: string, inputId: string, selection: Record<string, string>): string[] {
    const input = STUDIOS[studio]!.inputs.find((each) => each.id === inputId)!;
    if (input.fixed || !inputShows(input, selection)) return [];
    return input.options.filter((option) => shows(option, selection)).map((option) => option.id);
}

describe("shaft hardware configuration", () => {
    it("asks vendor first", () => {
        for (const studio of Object.values(STUDIOS)) expect(studio.inputs[0]!.id).toBe("vendor");
    });

    it("offers only what's sold", () => {
        expect(shown("rollerHub", "bore", { hubType: "ROLLER_SLEEVE", material: "ALUMINUM" })).toEqual(["ROUND_7_8", "ROUND_1_1_8"]);
        expect(shown("rollerHub", "bore", { hubType: "ROLLER_SLEEVE", material: "SLS" })).toEqual(["ROUND_7_8", "ROUND_1"]);
        for (const hidden of ["hubType", "material", "end"]) expect(shown("hub", hidden, {})).toEqual([]);
        expect(shown("rollerHub", "end", { hubType: "STUB_ROLLER", outside: "HEX_1" })).toEqual(["FLANGE", "HXL", "PULLEY_20T"]);
        expect(shown("rollerHub", "end", { hubType: "ROLLER", outside: "HEX_1" })).toEqual([]);
        expect(shown("rollerHub", "outside", { hubType: "ROLLER", bore: "HEX_1_2" })).toEqual(["HXL", "HEX_1"]);
        // Only the 1/2 in hex to HXL hub comes both ways
        expect(shown("hub", "holes", { bore: "HEX_1_2", outside: "HXL" })).toEqual(["TAPPED", "CLEARANCE"]);
        expect(shown("hub", "holes", { bore: "HEX_1_2", outside: "HEX_1" })).toEqual([]);
        expect(shown("spacer", "width", { vendor: "WCP", bore: "HXL", outside: "OD_35MM" })).toHaveLength(5);
        expect(shown("spacer", "bore", { vendor: "THRIFTYBOT" })).toEqual([]);
        expect(shown("spacer", "bore", { vendor: "REV" })).toEqual(["HEX_1_2", "ROUND_8MM", "MAX_SPLINE"]);
    });

    it("has every part drawn", () => {
        expect(PARTS.map(([partNumber]) => partNumber).sort()).toEqual(Object.keys(DRAWN).sort());
    });

    it.each([
        ["WCP-1741", ["WCP-2030"]],
        ["WCP-1742", ["WCP-2031"]],
        ["WCP-1743", ["WCP-2033", "WCP-2034"]]
    ])("%s holds %s's bearings between its shoulder and snap ring", (shaft, hubs) => {
        const dimensions = (partNumber: string) => PARTS.find(([each]) => each === partNumber)![2].part.dimensions;
        for (const partNumber of hubs) {
            const hub = dimensions(partNumber);
            const bearings = hub.length! - hub.lowerPocketDepth! + hub.top! - hub.upperPocketDepth! + 2 * hub.bearingWidth!;
            const play = dimensions(shaft).span! - bearings;
            expect(play).toBeGreaterThan(0);
            expect(play).toBeLessThan(0.02);
        }
    });
});

describe("shaft hardware", () => {
    let evaluator: Evaluator;
    let studios: Map<string, StudioRef>;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        const sets = await Promise.all(["shaftHardware", "rollerHardware", "shaftSpacers"].map((set) => partSetStudios(config, set)));
        studios = new Map(sets.flat().map((ref) => [ref.studio.name, ref]));
    }, 60_000);

    it.each(PARTS)("%s (%s) is one solid its vendor's size, its holes marked", (partNumber, name, record) => {
        const studio = studios.get(name)!;
        const model = build(evaluator, studio, configuration(studio.studio, record.values));
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);

        const [size, bore, tapped, clearance] = DRAWN[partNumber]!;
        const [lo, hi] = model.solids.bounds([solid]);
        size.forEach((length, i) => expect((hi[i]! - lo[i]!) / INCH).toBeCloseTo(length, 3));

        const { parts } = metadata(model) as { parts: Record<string, any>[] };
        if (partNumber in WEIGHTS) expect(Math.abs((parts[0]!.mass * 1000) / WEIGHTS[partNumber]! - 1)).toBeLessThan(0.15);

        // Empty just inside its bore's side, and solid just outside: across an HXL's flats is along Y, but the tube mount's
        const boredAt = BORED_AT[record.values.hubType === "STUB_ROLLER" ? "stubHub" : name]!;
        const beside = (distance: number): boolean => {
            const across = bore / 2 + distance;
            const at = partNumber === "WCP-2392" ? [0, 0, 1 + across] : bore === HXL || ["spacer", "adapter"].includes(name) ? [0, across, boredAt] : [across, 0, boredAt];
            return model.solids.holds(solid, at.map((each) => each * INCH) as [number, number, number], 1e-7);
        };
        if (!(partNumber in SPLINE_SPACERS || partNumber in SPLINE_ADAPTERS)) expect([beside(-0.001), beside(0.001)]).toEqual([false, true]);

        const { name: title, vendor, material } = record.manifest();
        expect(parts[0]).toMatchObject({ name: title, vendor, material, partNumber });

        const holes = new Map(
            model.attributes
                .map(({ value }) => toPlain(value) as Record<string, unknown> | undefined)
                .filter((attribute) => attribute?.attributeId !== undefined)
                .map((attribute) => [JSON.stringify(attribute!.attributeId), attribute!.isTappedHole])
        );
        expect([...holes.values()].filter(Boolean)).toHaveLength(tapped);
        expect([...holes.values()].filter((each) => !each)).toHaveLength(clearance);
    });
});
