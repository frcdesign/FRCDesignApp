/** The detailed modules, built offline against the block ones they stand in for. */

import { beforeAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { meshPart } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import type { GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

// Each with how many decals it has of its own, past its two motors'
const MODULES: { studio: string; blockStudio: string; choices: Record<string, string>; ownDecals: number }[] = [
    { studio: "mk5n", blockStudio: "sdsMk5n", choices: { moduleType: "B", lPlate: "BELOW_FRAME" }, ownDecals: 1 },
    { studio: "mk4i", blockStudio: "sdsMk4i", choices: { lPlate: "BELOW_FRAME" }, ownDecals: 0 }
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

    const origins = (model: GeometryModel) => model.mateConnectors().map(({ coordSystem }) => coordSystem![0].map((value) => Math.round(value * 1e6)));
    expect(origins(detailed)).toEqual(origins(block));
    // Within 3 mm, the block's being rounded off
    const bounds = (model: GeometryModel) => model.solids.bounds([model.parts()[0]!.shape!.solid!]).flat();
    bounds(detailed).forEach((value, i) => expect(Math.abs(value - bounds(block)[i]!)).toBeLessThan(0.003));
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
