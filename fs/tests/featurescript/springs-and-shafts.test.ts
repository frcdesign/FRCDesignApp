/** The springs, and the output shafts and bumper foam, built offline as `fs render` builds them: each one solid of its vendor's volume. */

import { beforeAll, expect, it } from "vitest";
import { RECORDS as SHAFTS } from "../../../featurescripts/shaftsAndFoam/shaftsAndFoamTables.ts";
import { RECORDS as SPRINGS } from "../../../featurescripts/springs/springTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { markedHoles, metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { FeatureError } from "../../src/cli/render-part.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

let evaluator: Evaluator;
const studios = new Map<string, StudioRef>();

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    for (const ref of [...(await partSetStudios(config, "springs")), ...(await partSetStudios(config, "shaftsAndFoam"))]) studios.set(ref.studio.name, ref);
}, 60_000);

/** Builds it, checks it's one solid, and gives its volume and size in inches. */
function made(name: string, values: Record<string, string>) {
    const ref = studios.get(name)!;
    const model = build(evaluator, ref, configuration(ref.studio, values));
    try {
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);
        const [low, high] = model.solids.bounds([solid]);
        const { parts } = metadata(model) as { parts: Record<string, any>[] };
        return { part: parts[0]!, volume: parts[0]!.volume / 0.0254 ** 3, size: high.map((each, i) => (each - low[i]!) / 0.0254), holes: markedHoles(model) };
    } finally {
        model.solids.dispose();
    }
}

/** Cubic inches: WCP-0438's in its STEP file, and what width, thickness and length make the others. */
const SPRING_VOLUMES: Record<string, number> = { "WCP-0438": 0.225, "WCP-0439": 0.342, "WCP-0440": 0.456, "WCP-0441": 0.57, "am-4666": 0.12, "am-4657": 0.15 };

it.each(SPRINGS.constantForceSpring!.values().map((record) => [record.part.partNumber, record] as const))("%s keeps its volume as it pulls out", (partNumber, { values, part }) => {
    for (const extension of [0.75, 12]) {
        const { part: built, volume, size, holes } = made("constantForceSpring", { ...values, extension: `${extension} in` });
        expect(built).toMatchObject({ partNumber, name: part.name, material: "Stainless Steel" });
        expect(Math.abs(volume / SPRING_VOLUMES[partNumber]! - 1)).toBeLessThan(0.04);
        expect(size[1]).toBeCloseTo(extension + part.coilOutside / 2, 2);
        expect(size[2]).toBeCloseTo(part.width, 4);
        expect(holes).toHaveLength(1);
    }
});

it("says how far a spring extends", () => {
    const ref = studios.get("constantForceSpring")!;
    let error: unknown;
    try {
        build(evaluator, ref, configuration(ref.studio, { vendor: "ANDYMARK", width: "IN_1_2", extension: "31 in" }));
    } catch (caught) {
        error = caught;
    }
    expect(error).toBeInstanceOf(FeatureError);
    expect((error as FeatureError).status).toMatchObject({ message: "This spring only extends 30 in.", parameters: ["extension"] });
});

/** Each 4 in one's in its STEP file, in cubic inches. The longer ones add 2 in lengths of its hex. */
const SHAFT_VOLUMES: Record<string, number> = { HEX: 0.7497, ROUND: 0.7443 };

it.each(SHAFTS.outputShaft!.values().map((record) => [record.part.partNumber, record] as const))("%s is its vendor's shaft", (partNumber, { values, part }) => {
    const { length } = part.dimensions as { length: number };
    const { part: built, volume, size, holes } = made("outputShaft", values);
    expect(built).toMatchObject({ partNumber, name: part.name, material: "Aluminum - 7075" });
    const perInch = 0.193;
    expect(Math.abs(volume / (SHAFT_VOLUMES[values.end!]! + (length - 4) * perInch) - 1)).toBeLessThan(0.005);
    expect(size[2]).toBeCloseTo(length, 5);
    expect(holes).toHaveLength(1);
});

it.each([
    ["WCP-1397", "IN_1_25", 0.2993, 1.87],
    ["WCP-1396", "IN_3", 0.6548, 3.495]
])("%s is WCP's live axle insert, of its STEP file's volume", (partNumber, length, sold, long) => {
    const { part, volume, size, holes } = made("liveAxleInsert", { length });
    expect(part).toMatchObject({ partNumber, vendor: "West Coast Products", material: "Aluminum - 7075" });
    expect(Math.abs(volume / sold - 1)).toBeLessThan(0.005);
    expect(size[2]).toBeCloseTo(long, 4);
    expect(holes).toHaveLength(1);
});

it("cuts bumper foam to length, at its weight", () => {
    const { part, size } = made("bumperFoam", { vendor: "THRIFTYBOT", length: "36 in" });
    size.forEach((each, i) => expect(each).toBeCloseTo([3, 4.5, 36][i]!, 5));
    expect(part.mass / 0.45359237).toBeCloseTo(0.8, 5);
});
