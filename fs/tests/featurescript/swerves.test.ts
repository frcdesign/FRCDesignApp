/** The MK5n in full detail, built offline against the block MK5n it stands in for. */

import { beforeAll, expect, it } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { meshPart } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import type { GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const CHOICES = { moduleType: "B", lPlate: "BELOW_FRAME" };
let detailed: GeometryModel;
let block: GeometryModel;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const make = async (set: string, name: string) => {
        const ref = (await partSetStudios(config, set)).find(({ studio }) => studio.name === name)!;
        return build(evaluator, ref, configuration(ref.studio, CHOICES));
    };
    detailed = await make("swerves", "mk5n");
    block = await make("blockSwerves", "sdsMk5n");
}, 120_000);

it("is one part where the block MK5n is, with its mate connectors", () => {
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

it("has its own logo, and its two motors' decals, none of them backward", () => {
    const decals = meshPart(detailed).decals!;
    expect(decals).toHaveLength(11);
    for (const { positions, normals, uvs } of decals) {
        const [a, b, c] = [0, 1, 2].map((i) => positions.slice(i * 3, i * 3 + 3));
        const [across, up] = [b!, c!].map((point) => point.map((value, i) => value - a![i]!));
        const facing = [0, 1, 2].reduce((sum, i) => sum + (across![(i + 1) % 3]! * up![(i + 2) % 3]! - across![(i + 2) % 3]! * up![(i + 1) % 3]!) * normals[i]!, 0);
        const inImage = (uvs[2]! - uvs[0]!) * (uvs[5]! - uvs[1]!) - (uvs[4]! - uvs[0]!) * (uvs[3]! - uvs[1]!);
        // An image's v runs up, as a decal's does
        expect(Math.sign(facing * inImage)).toBe(1);
    }
});
