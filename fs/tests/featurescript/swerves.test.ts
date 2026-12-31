/** The detailed modules, built offline against the block ones they stand in for. */

import { beforeAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { meshPart } from "../../src/cli/part-mesh.ts";
import { stepFile } from "../../src/cli/part-step.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import type { GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

// Each with how many decals it has of its own, past its two motors'
const MODULES: { studio: string; blockStudio: string; choices: Record<string, string>; ownDecals: number }[] = [
    { studio: "mk5n", blockStudio: "sdsMk5n", choices: { moduleType: "B", lPlate: "BELOW_FRAME" }, ownDecals: 1 },
    { studio: "mk4i", blockStudio: "sdsMk4i", choices: { lPlate: "CUSTOM", lPlateSpacing: "3 in" }, ownDecals: 0 }
];
const MOTOR_DECALS = 10;

describe.each(MODULES)("$studio", ({ studio, blockStudio, choices, ownDecals }) => {
let detailed: GeometryModel;
let block: GeometryModel;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const make = async (set: string, name: string) => {
        const ref = (await partSetStudios(config, set)).find(({ studio }) => studio.name === name)!;
        return build(evaluator, ref, configuration(ref.studio, choices));
    };
    detailed = await make("swerves", studio);
    block = await make("blockSwerves", blockStudio);
}, 240_000);

it("is one part where the block one is, with its mate connectors", () => {
    const [part, ...others] = detailed.parts();
    expect(others).toEqual([]);
    const solid = part!.shape!.solid!;
    expect(detailed.solids.pieces(solid)).toHaveLength(1);

    // The block one's wires join it elsewhere, or not at all
    const isWire = ({ createdBy }: { createdBy: readonly string[] }) => /(Power|Can)(Positive|Negative|High|Low)?$|Wire$/.test(createdBy.at(-1)!);
    const origins = (model: GeometryModel) => model.mateConnectors().filter((mate) => !isWire(mate)).map(({ coordSystem }) => coordSystem![0].map((value) => Math.round(value * 1e6)));
    expect(origins(block)).toHaveLength(2);
    expect(origins(detailed)).toEqual(origins(block));
    // Within 3 mm, the block's being rounded off
    const bounds = (model: GeometryModel) => model.solids.bounds([model.parts()[0]!.shape!.solid!]).flat();
    bounds(detailed).forEach((value, i) => expect(Math.abs(value - bounds(block)[i]!)).toBeLessThan(0.003));
});

it("rolls square to the line from its frame corner, as the block one does", () => {
    for (const model of [detailed, block]) {
        const points = [...model.solids.mesh(model.parts()[0]!.shape!.solid!, 0.0002, 0.3).values()].flatMap(({ positions }) =>
            Array.from({ length: positions.length / 3 }, (_, i) => [...positions.slice(i * 3, i * 3 + 3)] as [number, number, number])
        );
        const span = (values: number[]) => values.reduce((a, b) => Math.max(a, b)) - values.reduce((a, b) => Math.min(a, b));
        const ground = points.reduce((low, [, , z]) => Math.min(low, z), Infinity);
        // 2 mm up, a wheel is shorter than it's wide
        const tread = points.filter(([, , z]) => z < ground + 0.002);
        expect(span(tread.map(([x, y]) => (x + y) * Math.SQRT1_2))).toBeLessThan(0.032);
        expect(span(tread.map(([x, y]) => (x - y) * Math.SQRT1_2))).toBeGreaterThan(0.035);
    }
});

it("exports a STEP file", () => {
    expect(stepFile(detailed).length).toBeGreaterThan(1e6);
});

it("has its own decals and its two motors', none of them backward", () => {
    const decals = meshPart(detailed).decals!;
    expect(decals).toHaveLength(MOTOR_DECALS + ownDecals);
    for (const { positions, normals, uvs } of decals) {
        const [a, b, c] = [0, 1, 2].map((i) => positions.slice(i * 3, i * 3 + 3));
        const [across, up] = [b!, c!].map((point) => point.map((value, i) => value - a![i]!));
        const facing = [0, 1, 2].reduce((sum, i) => sum + (across![(i + 1) % 3]! * up![(i + 2) % 3]! - across![(i + 2) % 3]! * up![(i + 1) % 3]!) * normals[i]!, 0);
        const inImage = (uvs[2]! - uvs[0]!) * (uvs[5]! - uvs[1]!) - (uvs[4]! - uvs[0]!) * (uvs[3]! - uvs[1]!);
        // An image's v runs up, as a decal's does
        expect(Math.sign(facing * inImage)).toBe(1);
    }
});
});
