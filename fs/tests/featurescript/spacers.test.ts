/** What the spacers and custom spacers part sets offer, and each part built offline as `fs render` builds it: one solid its store's size, its holes marked. */

import { beforeAll, describe, expect, it } from "vitest";
import * as CUSTOM from "../../../featurescripts/customSpacers/customSpacerTables.ts";
import { type Part, RECORDS, STUDIOS } from "../../../featurescripts/spacers/spacerTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { inputShows, shows } from "../../src/cli/configured-studios.ts";
import { markedHoles, metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { FeatureError } from "../../src/cli/render-part.ts";
import { loadStore } from "../../src/cli/stores.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { toPlain } from "../../src/eval/geometry.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;
const PARTS = Object.entries({ spacer: RECORDS.spacer!, standoff: RECORDS.standoff! }).flatMap(([studio, records]) =>
    records.values().map((record) => [record.part.partNumber, studio, record] as const)
);
/** What REV's pages say theirs weigh, in grams: enough to tell a standoff drilled right through. */
const REV_WEIGHTS: Record<string, number> = { "REV-21-2092": 3.02, "REV-21-2074": 23, "REV-21-2075": 27, "REV-21-2553": 36 };

function shown(studio: string, inputId: string, selection: Record<string, string>): string[] {
    const input = STUDIOS[studio]!.inputs.find((each) => each.id === inputId)!;
    if (input.fixed || !inputShows(input, selection)) return [];
    return input.options.filter((option) => shows(option, selection)).map((option) => option.id);
}

/** WCP's titles give a length, then an outside: `1-1/8" WD x .196" ID x 3/8" OD ...`. */
function titled(title: string): Pick<Part, "length" | "outside"> {
    const value = (text: string): number =>
        text.split("-").reduce((sum, each) => {
            const [top, bottom = "1"] = each.split("/");
            return sum + Number(top) / Number(bottom);
        }, 0);
    const [, length, outside] = /^([\d/-]+)" WD x .* x ([\d/-]+)" OD/.exec(title)!;
    return { length: value(length!), outside: value(outside!) };
}

describe("spacers configuration", () => {
    it("asks vendor first, and offers only what's sold", () => {
        for (const studio of Object.values(STUDIOS)) expect(studio.inputs[0]!.id).toBe("vendor");
        expect(shown("spacer", "screw", { vendor: "ANDYMARK" })).toEqual(["NO_10", "QUARTER", "THREE_EIGHTHS", "HALF"]);
        expect(shown("spacer", "screw", { vendor: "WCP" })).toEqual([]);
        expect(shown("spacer", "outside", { vendor: "WCP" })).toEqual(["IN_0_375", "IN_0_5"]);
        expect(shown("standoff", "shape", { vendor: "ANDYMARK" })).toEqual(["HEX", "ROUND"]);
        expect(shown("standoff", "length", { vendor: "WCP", outside: "IN_0_5" })).toEqual(["IN_2_5", "IN_3_5", "IN_4", "IN_4_5"]);
    });

    it("has the sizes in WCP's titles", () => {
        const titles = new Map(
            loadStore(nodeFiles, "featurescripts", "WCP")!.products.flatMap(({ title, variants }) => variants.map(({ sku }) => [sku, title] as const))
        );
        const wcp = PARTS.filter(([partNumber]) => partNumber.startsWith("WCP"));
        expect(wcp).toHaveLength(31);
        for (const [partNumber, , { part }] of wcp) expect(part, partNumber).toMatchObject(titled(titles.get(partNumber)!));
    });
});

describe("spacers", () => {
    let evaluator: Evaluator;
    let studios: Map<string, StudioRef>;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        studios = new Map((await partSetStudios(config, "spacers")).map((ref) => [ref.studio.name, ref]));
    }, 60_000);

    it.each(PARTS)("%s (%s) is one solid its store's size, its holes marked", (partNumber, name, record) => {
        const studio = studios.get(name)!;
        const model = build(evaluator, studio, configuration(studio.studio, record.values));
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);

        const { length, outside: barrel, bore, flange, isHex, roundedDiameter, threadDepth } = record.part;
        const outside = flange?.diameter ?? barrel;
        const [lo, hi] = model.solids.bounds([solid]);
        const size = [roundedDiameter ?? (isHex ? (outside * 2) / Math.sqrt(3) : outside), outside, length];
        size.forEach((each, i) => expect((hi[i]! - lo[i]!) / INCH).toBeCloseTo(each, 3));
        expect(lo[2]).toBeCloseTo(0, 6);

        if (flange) {
            const past = (z: number) => model.solids.holds(solid, [(barrel / 2 + 0.01) * INCH, 0, z * INCH], 1e-7);
            expect([past(flange.thickness - 0.01), past(flange.thickness + 0.01)]).toEqual([true, false]);
        }

        // Solid in its middle only where its holes don't meet
        const holds = (x: number, z: number) => model.solids.holds(solid, [x * INCH, 0, z * INCH], 1e-7);
        expect(holds(0, length / 2)).toBe(threadDepth !== undefined);
        const hole = (bore ?? 0.159) / 2;
        expect([holds(hole - 0.001, 0.02), holds(hole + 0.001, 0.02)]).toEqual([false, true]);

        const { parts } = metadata(model) as { parts: Record<string, any>[] };
        const { name: title, vendor, material } = record.manifest();
        expect(parts[0]).toMatchObject({ name: title, vendor, material, partNumber });
        if (partNumber in REV_WEIGHTS) expect(Math.abs((parts[0]!.mass * 1000) / REV_WEIGHTS[partNumber]! - 1)).toBeLessThan(0.03);

        const holes = model.attributes
            .map(({ value }) => toPlain(value) as Record<string, unknown> | undefined)
            .filter((attribute) => attribute?.attributeId !== undefined);
        const ids = new Set(holes.map((attribute) => JSON.stringify(attribute!.attributeId)));
        expect(ids.size).toBe(threadDepth === undefined ? 1 : 2);
        expect(holes.every((attribute) => attribute!.isTappedHole === (name === "standoff"))).toBe(true);
    });
});

/** Each motor spacer's volume in its STEP file, fillets and all, in cubic inches, how near it is, and its hole count. */
it.each([
    ["TTB-0286", { vendor: "THRIFTYBOT", boltCircle: "CIRCLE_2" }, 0.2401, 0.025, 9],
    ["TTB-0293", { vendor: "THRIFTYBOT", boltCircle: "KRAKEN_X44" }, 0.1915, 0.025, 7],
    ["WCP-1465", { vendor: "WCP", boltCircle: "CIRCLE_2", length: "IN_0_25" }, 0.521, 0.01, 12],
    ["WCP-1462", { vendor: "WCP", boltCircle: "CIRCLE_2", length: "IN_0_5" }, 0.9082, 0.01, 12],
    ["WCP-1733", { vendor: "WCP", boltCircle: "BOTH" }, 1.266, 0.01, 18],
    ["WCP-2082", { vendor: "WCP", boltCircle: "KRAKEN_X44", length: "IN_0_25" }, 0.3256, 0.01, 12],
    ["WCP-2083", { vendor: "WCP", boltCircle: "KRAKEN_X44", length: "IN_0_5" }, 0.6455, 0.01, 12]
] as const)("motor spacer %s is its vendor's", async (partNumber, choices, volume, near, holes) => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const studio = (await partSetStudios(config, "spacers")).find((ref) => ref.studio.name === "motorSpacer")!;
    const model = build(evaluator, studio, configuration(studio.studio, choices));
    expect(model.solids.pieces(model.parts()[0]!.shape!.solid!)).toHaveLength(1);
    const { parts } = metadata(model) as { parts: Record<string, any>[] };
    expect(parts).toHaveLength(1);
    expect(parts[0]).toMatchObject({ partNumber });
    expect(Math.abs(parts[0]!.volume / INCH ** 3 / volume - 1)).toBeLessThan(near);
    expect(markedHoles(model)).toHaveLength(holes);
    model.solids.dispose();
}, 60_000);

describe("custom spacers", () => {
    let evaluator: Evaluator;
    let studio: StudioRef;

    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        studio = (await partSetStudios(config, "customSpacers"))[0]!;
    }, 60_000);

    it("is a configuration Onshape takes", () => {
        expect(CUSTOM.STUDIOS.customSpacer!.problems()).toEqual([]);
    });

    it.each(CUSTOM.RECORDS.customSpacer!.filter(({ values }) => values.material === "PLA"))("$name is one solid the size typed in", (record) => {
        for (const fit of ["FREE", "CLOSE", "NONE"]) {
            const model = build(evaluator, studio, configuration(studio.studio, { ...record.values, outside: "2 in", length: "0.7 in", fit }));
            const bodies = model.parts();
            expect(bodies).toHaveLength(1);
            const solid = bodies[0]!.shape!.solid!;
            const [lo, hi] = model.solids.bounds([solid]);
            [2, 2, 0.7].forEach((size, i) => expect((hi[i]! - lo[i]!) / 0.0254).toBeCloseTo(size, 3));
            expect(model.solids.holds(solid, [0, 0, 0.005], 1e-7)).toBe(false);
            const { parts } = metadata(model) as { parts: Record<string, any>[] };
            expect(parts[0]).toMatchObject({ name: record.name, vendor: "Custom", material: "PLA" });
            model.solids.dispose();
        }
    }, 60_000);

    it.each<[string, Record<string, string>, string, string[]]>([
        ["a bore past its outside", { boreType: "ROUND", boreDiameter: "1 in" }, "Bore is bigger than the spacer, shrink it or widen the outside.", ["boreDiameter", "outside"]],
        ["a spline past its outside", { boreType: "MAX_SPLINE" }, "Bore is bigger than the spacer, shrink it or widen the outside.", ["boreType", "outside"]],
        ["a hex whose corners reach its outside", { outside: "0.58 in" }, "Bore is bigger than the spacer, shrink it or widen the outside.", ["boreType", "outside"]],
        ["a spline with too much clearance", { boreType: "SPLINE_XS", fit: "CUSTOM", fitClearance: "0.05 in" }, "Clearance is too large for this spline.", ["fitClearance"]],
        ["a gap as wide as it is", { gap: "0.75 in" }, "Gap is wider than the spacer, shrink it.", ["gap"]],
        ["an unknown color", { color: "puce" }, "Unknown color, enter a hex code like 4DD188.", ["color"]]
    ])("says why it can't make %s", (_, choices, message, parameters) => {
        try {
            build(evaluator, studio, configuration(studio.studio, choices));
        } catch (caught) {
            if (!(caught instanceof FeatureError)) throw caught;
            expect(caught.status).toMatchObject({ message, parameters });
            expect(caught.mesh!.highlights!.primitives.length).toBeGreaterThan(0);
            return;
        }
        throw new Error("it was made");
    });

    it("opens to one side to snap on", () => {
        const model = build(evaluator, studio, configuration(studio.studio, { gap: "0.45 in" }));
        const solid = model.parts()[0]!.shape!.solid!;
        expect(model.parts()).toHaveLength(1);
        expect(model.solids.pieces(solid)).toHaveLength(1);
        expect(model.solids.holds(solid, [0, 0.33 * INCH, 0.005], 1e-7)).toBe(false);
        expect(model.solids.holds(solid, [0, -0.33 * INCH, 0.005], 1e-7)).toBe(true);
    });
});

it("cuts AndyMark's spacer stock to length, at its weight a foot", async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const studio = (await partSetStudios(config, "spacerStock"))[0]!;
    const model = build(evaluator, studio, configuration(studio.studio, { color: "RED", length: "6 in" }));
    const [lo, hi] = model.solids.bounds([model.parts()[0]!.shape!.solid!]);
    [0.7, 0.7, 6].forEach((size, i) => expect((hi[i]! - lo[i]!) / INCH).toBeCloseTo(size, 3));
    const part = (metadata(model) as { parts: { partNumber: string; mass: number }[] }).parts[0]!;
    expect(part.partNumber).toBe("am-3896-3_red");
    expect(part.mass).toBeCloseTo(0.113 * 0.45359237, 6);
}, 60_000);
