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
const splitWidth = (outside: number, gap = 0.063): number => Math.sqrt(outside ** 2 - gap ** 2);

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
    "WCP-1122": [[2.5, 2.5, 0.5], 0.159, 0, 8],
    "WCP-1124": [[2.5, 2.5, 0.625], 0.502, 8, 0],
    "WCP-1388": [[2.5, 2.5, 0.5], 0.502, 0, 8],
    ...Object.fromEntries(
        Object.entries({ "am-4124": 0.501, "am-4123": 0.376, "am-4119": 0.315, "am-4118": 0 }).map(([number, bore]) => [number, [[2.0538, 2.305, 1], bore, 0, 6]])
    ),
    "am-4117": [[2.0538, 2.305, 1], 0.86, 0, 6],
    "TTB-0005": [[2.25, 2.25, 0.75], 0.502, 0, 6],
    "TTB-0273": [[2.375, 2.375, 0.75], 0.502, 0, 12],
    "TTB-0272": [[2.375, 2.375, 0.375], 0.502, 0, 12],
    "TTB-0271": [[2.375, 2.375, 0.375], 0.377, 0, 12],
    "REV-21-2036": [[1.375, 1.375, 0.34375], 0.5, 1, 5],
    "REV-21-2037": [[1.375, 1.375, 0.34375], 0.5, 1, 5],
    "REV-21-2376": [[1.375, 1.375, 0.1875], 0, 1, 6],
    "REV-21-2384": [[1.375, 1.375, 0.5625], 1, 0, 0],
    "REV-21-2589": [[1.375, 1.375, 0.59375], 0.5, 0, 0],
    "REV-21-2393": [[1.375, 1.375, 0.59375], 0.5, 0, 0],
    "WCP-0585": [[2.4902, 1.0827, 0.3937], 0.51, 0, 4],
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
    "WCP-2392": [[2, 1, 3.25], HXL, 22, 0],
    "TTB-0097": [[1.25, 1.25, 0.7388], 0.504, 2, 0],
    "TTB-0098": [[1.6163, 1.6163, 1.7683], 0.76, 2, 0],
    "REV-21-2551": [[1.75, 1.75, 1.6005], 0, 2, 2],
    "REV-21-2550": [[2.75, 1.75, 1.6005], 0, 0, 4],
    // Across their gaps
    "WCP-0801": [[splitWidth(1, 0.0394), 0.8788, 1.5], 0.505, 0, 4],
    "WCP-0043": [[1, 1, 1], 0.25, 0, 0],
    "am-1560": [[splitWidth(1.25, 0.08), 1.25, 1.5], 0.515, 0, 0],
    "am-1716": [[splitWidth(1, 0.08), 1, 1], 0.385, 0, 0]
};

/** How far along Z each studio's parts are bored through and nothing else, in inches: a stub hub's bore is its bearings'. */
const BORED_AT: Record<string, number> = { hub: -0.2, rollerHub: -0.2, stubHub: -0.75, stubShaft: 0.5, adapter: 0, printInsert: 0.1, collar: 0, coupler: 0, spacer: 0, block: 0.2 };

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
    ...{ "am-5687_short": 0.5, "am-5687_long": 1, "am-0588_short": 0.5, "am-0588_long": 1, "am-4187_short": 0.5, "am-4187": 1 },
    "SR-AXLE-HEXtoSPLINE-0.5in-1in-AL6061": 1
});
/** WCP's, whose corners are only filleted: from their STEP files. */
const WCP_ADAPTER = [0.5723, 0.501] as const;
SPLINE_ADAPTERS["WCP-0794"] = [[...WCP_ADAPTER, 1], 0, 0, 0];
/**
 * 3D print inserts, by how far their outlines go along X and Y, and their hex bores' widths, 0 for a bore that isn't a
 * width. WCP-1021's and TTB-0356's tabs, 0.625 in across, are 15 degrees off X, and SR-HEXto3DPRINT-01's 1.2 in circle is notched.
 */
const inserts = (sizes: Record<string, [outside: number, bore: number]>) =>
    Object.fromEntries(
        Object.entries(sizes).map(([number, [outside, bore]]) => [number, [[outside, outside, 0.25], bore, 0, 0]])
    ) as typeof DRAWN;
const SPLINE_INSERTS = inserts({ "WCP-1021": [0.6106, 0], "TTB-0356": [0.6106, 0], "am-5656": [0.75, 0], "am-5657": [0.75, 0] });
Object.assign(DRAWN, SPLINE_INSERTS, {
    ...inserts({ "WCP-1121": [1, 0.5035], "am-5654": [1, 0.5035], "am-5655": [0.75, 0.3785], "TTB-0034": [1, 0.5035] }),
    ...inserts({ "TTB-0438": [0.75, 0.3785], "TTB-0437": [0.625, 0.28] }),
    "SR-HEXto3DPRINT-01": [[1.1846, 1.1981, 0.25], 0.5035, 0, 0],
    ...inserts({ "260161": [1, 0.5035], "260160": [0.875, 0.3785] })
});
Object.assign(DRAWN, SPLINE_SPACERS, SPLINE_ADAPTERS, {
    "WCP-0063": [[...WCP_ADAPTER, 0.5], 0.376, 0, 0],
    ...adapters({ "am-3832_short": 0.5, "am-3832_long": 1 }, 0.376),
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
/** The other collars, from their vendors' STEP files: what they measure, and their volumes with their screws, in cubic inches. */
const COLLARS: Record<string, [outside: number, width: number, gap: number, isSplit: boolean, bore: number, volume: number]> = {
    "WCP-0799": [1, 0.25, 0.0394, false, 0.51, 0.1305],
    "WCP-0071": [1, 0.25, 0.0394, true, 0.51, 0.1351],
    "WCP-0800": [1.125, 0.375, 0.0394, true, 0.51, 0.253],
    "WCP-0324": [1.125, 0.375, 0.0394, true, 0.51, 0.2532],
    "WCP-0797": [0.875, 0.25, 0.0394, false, 0.385, 0.1103],
    "WCP-0798": [1, 0.25, 0.0394, false, 0.51, 0.1359],
    "WCP-0796": [0.875, 0.25, 0.0394, false, 0.385, 0.113],
    "WCP-0795": [0.7087, 0.25, 0.0394, false, 0.3248, 0.0712],
    "WCP-1125": [0.7087, 0.25, 0.06, true, 0, 0.0652],
    "am-1526": [1.25, 0.5, 0.067, false, 0.51, 0.426],
    "am-1634": [1.25, 0.5, 0.08, true, 0.51, 0.4084],
    "am-1635": [1, 0.25, 0.08, false, 0.51, 0.1193],
    "am-1636": [1, 0.25, 0.08, true, 0.51, 0.1128],
    "am-1637": [1, 0.5, 0.08, false, 0.385, 0.2789],
    "am-1638": [1, 0.5, 0.08, true, 0.385, 0.2742],
    "am-1639": [22 / 25.4, 0.25, 0.08, false, 0.385, 0.0961],
    "am-1640": [22 / 25.4, 0.25, 0.08, true, 0.385, 0.0904],
    "am-1641": [1.25, 0.5, 0.08, false, 0.51, 0.4326],
    "am-1642": [1.25, 0.5, 0.08, true, 0.51, 0.4182],
    "am-1643": [1, 0.25, 0.08, false, 0.51, 0.126],
    "am-1644": [1, 0.25, 0.08, true, 0.51, 0.1198],
    "REV-21-1911": [1.375, 0.5, 0.08, false, 0.5, 0.2601],
    "REV-21-1912": [1.375, 0.5, 0.08, true, 0.5, 0.2976],
    "REV-21-2900": [1.1, 0.25, 0.0625, false, 0.5, 0.1428],
    "REV-21-2581": [2.625, 0.5, 0.125, true, 0, 1.764],
    "REV-21-3476": [1.875, 0.25, 0.0625, true, 0, 0.3],
    // Its bore's corners are on Y
    "TTB-0002": [1.125, 0.406, 0.0625, true, 0, 0.2802],
    "TTB-0013": [1.125, 0.406, 0.0625, true, 0, 0.2802],
    "SR-HUB-01": [1.378, 0.4, 0.04, true, 0, 0.4054],
    "SHC-0003": [1.125, 0.4, 0.09, false, 0.5, 0.2943],
    "SHC-0004": [0.87, 0.34, 0.09, false, 0.375, 0.1508],
    "SHC-0005": [0.87, 0.34, 0.09, false, 0, 0.1465]
};
/** SWYFT's that aren't round: what they measure, and their volumes with their screws. */
const SWYFT_COLLARS: Record<string, [size: [number, number, number], volume: number]> = {
    "SR-HUB-03": [[0.9113, 0.8412, 0.2362], 0.0889],
    "SR-COLLAR-HEXSPLINE-CLAMP-01": [[0.6514, 0.5217, 0.2559], 0.0463],
    "SR-COLLAR-8mm-SETSCREW": [[0.5901, 0.5901, 0.315], 0.0467]
};
Object.assign(
    DRAWN,
    Object.fromEntries(
        Object.entries(COLLARS).map(([number, [outside, width, gap, isSplit, bore]]) => {
            const right = splitWidth(outside, gap) / 2;
            return [number, [[isSplit ? 2 * right : outside / 2 + right, outside, width], bore, number === "SR-HUB-01" ? 6 : 0, number === "REV-21-2581" ? 6 : 0]];
        })
    ),
    Object.fromEntries(Object.entries(SWYFT_COLLARS).map(([number, [size]]) => [number, [size, 0, 0, 0]]))
);
/** Hubs' volumes in their vendors' STEP files, in cubic inches. TTB-0271's and TTB-0272's files have each other's names. */
const HUB_VOLUMES: Record<string, number> = {
    ...{ "am-4117": 0.8959, "am-4118": 1.1242, "am-4119": 1.0142, "am-4123": 0.9783, "am-4124": 0.9074 },
    ...{ "TTB-0005": 1.2931, "TTB-0271": 0.7081, "TTB-0272": 0.6724, "TTB-0273": 1.3448 },
    ...{ "REV-21-2037": 0.2386, "REV-21-2376": 0.2085, "REV-21-2384": 0.266 },
    ...{ "TTB-0097": 0.5567, "TTB-0098": 1.0635 },
    ...{ "REV-21-2589": 0.4483, "REV-21-2393": 0.4462 }
};
/** Parts whose bores aren't a width across Y. */
const UNMEASURED = {
    "am-4118": true,
    // Its sides at its middle are cut by its beam
    "WCP-0043": true,
    "REV-21-2550": true,
    "REV-21-2551": true,
    "am-1560": true,
    "REV-21-2376": true, ...SPLINE_SPACERS, ...SPLINE_ADAPTERS, ...SPLINE_INSERTS, ...Object.fromEntries(Object.entries(COLLARS).filter(([, each]) => each[4] === 0)), ...SWYFT_COLLARS };
/** What their stores' pages say some weigh, in grams. */
const WEIGHTS: Record<string, number> = {
    ...{ "WCP-1122": 44.9, "WCP-1124": 64.4, "WCP-1388": 36.3 },
    ...{ "REV-21-2006": 1.9, "REV-21-2543": 5.3 },
    ...{ "am-3832_short": 5.67, "am-3832_long": 11.34, "TTB-0044": 15.9, "TTB-0130": 18.1, "TTB-0043": 18.6, "TTB-0439": 6.39, "TTB-0438": 2.54, "TTB-0437": 1.73 },
    ...{ "REV-21-2581": 81, "REV-21-3476": 15, "TTB-0013": 14.1 }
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
        expect(shown("rollerHub", "bore", { vendor: "WCP", hubType: "ROLLER_SLEEVE", material: "ALUMINUM" })).toEqual(["ROUND_7_8", "ROUND_1_1_8"]);
        expect(shown("rollerHub", "bore", { vendor: "WCP", hubType: "ROLLER_SLEEVE", material: "SLS" })).toEqual(["ROUND_7_8", "ROUND_1"]);
        expect(shown("hub", "material", { vendor: "WCP" })).toEqual([]);
        expect(shown("hub", "hubType", { vendor: "WCP" })).toEqual(["MOTIONX", "RATCHET_PLATE"]);
        expect(shown("hub", "hubType", { vendor: "REV" })).toEqual(["MAX_HUB", "STRUCTURAL_MAX_HUB", "DOUBLE_MAX_HUB", "END_CAP"]);
        expect(shown("rollerHub", "end", { vendor: "WCP", hubType: "STUB_ROLLER", outside: "HEX_1" })).toEqual(["FLANGE", "HXL", "PULLEY_20T"]);
        expect(shown("rollerHub", "end", { vendor: "WCP", hubType: "ROLLER", outside: "HEX_1" })).toEqual([]);
        expect(shown("rollerHub", "outside", { vendor: "WCP", hubType: "ROLLER", bore: "HEX_1_2" })).toEqual(["HXL", "HEX_1"]);
        // Only the 1/2 in hex to HXL hub comes both ways
        expect(shown("hub", "holes", { vendor: "WCP", hubType: "MOTIONX", bore: "HEX_1_2", outside: "HXL" })).toEqual(["TAPPED", "CLEARANCE"]);
        expect(shown("hub", "holes", { vendor: "WCP", hubType: "MOTIONX", bore: "HEX_1_2", outside: "HEX_1" })).toEqual([]);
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

        if (partNumber in COLLARS) {
            const volume = model.solids.volume(solid).volume / INCH ** 3;
expect(Math.abs(volume / COLLARS[partNumber]![5] - 1)).toBeLessThan(0.08);
        }

        if (partNumber in SWYFT_COLLARS) {
            const volume = model.solids.volume(solid).volume / INCH ** 3;
            expect(Math.abs(volume / SWYFT_COLLARS[partNumber]![1] - 1)).toBeLessThan(0.08);
        }

        if (partNumber in HUB_VOLUMES) {
            const volume = model.solids.volume(solid).volume / INCH ** 3;
            expect(Math.abs(volume / HUB_VOLUMES[partNumber]! - 1)).toBeLessThan(0.02);
        }

        const { parts } = metadata(model) as { parts: Record<string, any>[] };
        if (partNumber in WEIGHTS) expect(Math.abs((parts[0]!.mass * 1000) / WEIGHTS[partNumber]! - 1)).toBeLessThan(0.15);

        // Empty just inside its bore's side, and solid just outside: across an HXL's flats is along Y, but the tube mount's
        const boredAt = partNumber === "WCP-0585" ? 0.2 : BORED_AT[record.values.hubType === "STUB_ROLLER" ? "stubHub" : name]!;
        const beside = (distance: number): boolean => {
            const across = bore / 2 + distance;
            const at = partNumber === "WCP-2392" ? [0, 0, 1 + across] : bore === HXL || ["spacer", "adapter", "printInsert", "collar", "coupler"].includes(name) ? [0, across, boredAt] : [across, 0, boredAt];
            return model.solids.holds(solid, at.map((each) => each * INCH) as [number, number, number], 1e-7);
        };
        if (!(partNumber in UNMEASURED)) expect([beside(-0.001), beside(0.001)]).toEqual([false, true]);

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
