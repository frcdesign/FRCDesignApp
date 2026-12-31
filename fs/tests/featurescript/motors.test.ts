/** The motors part set: its motors built offline once, its connectors, and its decals on the faces they're printed on. */

import { beforeAll, expect, it } from "vitest";
import { MOTORS } from "../../../featurescripts/blockMotors/blockMotorTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { pageMesh } from "../../src/cli/page-mesh.ts";
import { type MeshDecal, meshPart, metadata, type PartMesh } from "../../src/cli/part-mesh.ts";
import { render as draw } from "../../src/cli/raster.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import { sourceEvaluator } from "../../src/cli/render-part.ts";
import { renderSource, unbuiltSource } from "../../src/cli/render-source.ts";
import type { GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { expectHolesMarked } from "./block-modules.ts";

let model: GeometryModel;
let x44: GeometryModel;
let mesh: PartMesh;
let make: (name: string, choices?: Record<string, string>) => GeometryModel;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const refs = await partSetStudios(config, "motors");
    // Only its render source's files, as the browser and the renderer Container have, so its images are among them
    const partSet = config.parts.find(({ name }) => name === "motors")!;
    const source = JSON.parse(JSON.stringify(await unbuiltSource(config, partSet, "motors/v1")));
    expect(source).toEqual(await renderSource(config, partSet, "motors/v1"));
    const evaluator = sourceEvaluator(source);
    make = (name: string, choices?: Record<string, string>) => {
        const ref = refs.find(({ studio }) => studio.name === name)!;
        return build(evaluator, { ...ref, featureModule: `/${source.studios[name].featureModule}` }, configuration(ref.studio, choices));
    };
    model = make("krakenX60");
    x44 = make("krakenX44", { wiring: "RING_TERMINALS" });
    mesh = meshPart(model);
}, 60_000);

it("a Kraken X60 is one part, as big as WCP's model, with its published weight and mounting holes", () => {
    const { parts, bounds } = metadata(model) as { parts: { mass: number; faceAppearances: string[] }[]; bounds: { min: number[]; max: number[] } };
    expect(parts).toHaveLength(1);
    expect(parts[0]!.mass).toBeCloseTo(0.5643, 4);
    // Its shaft's end, and its Powerpoles'
    expect(bounds.max[2]).toBeCloseTo(0.0373625, 6);
    expect(bounds.max[0]).toBeCloseTo(0.0443, 5);
    expect(Object.fromEntries(expectHolesMarked(model))).toEqual({ "#10-32": 11 });
    // One Powerpole's red doesn't spread over the other when they're united
    expect(parts[0]!.faceAppearances).toContain("#c90202");
    const red = mesh.primitives.find(({ color }) => color[0] > 0.7 && color[1] < 0.1)!;
    expect(red.positions.filter((_, i) => i % 3 === 1).every((y) => y < 0.00015)).toBe(true);
});

/** Which way a decal's image runs over its face: how across it and up it change along `axis`. */
function runs({ positions, uvs }: MeshDecal, axis: 0 | 1 | 2): [number, number] {
    const points = Array.from({ length: uvs.length / 2 }, (_, i) => ({ along: positions[i * 3 + axis]!, u: uvs[i * 2]!, v: uvs[i * 2 + 1]! }));
    const middle = points.reduce((sum, { along }) => sum + along, 0) / points.length;
    const change = (key: "u" | "v") => Math.sign(Math.round(points.reduce((sum, each) => sum + (each.along - middle) * (each[key] - 0.5), 0) * 1e4));
    return [change("u"), change("v")];
}

it("its decals are on their faces, each the right way round", () => {
    const at = (axis: number, side: number) => mesh.decals!.find(({ normals }) => normals.every((n, i) => i % 3 !== axis || n * side > 0.3))!;
    expect(mesh.decals).toHaveLength(5);
    // Cut off at the image's edges, which a viewer would smear past them
    expect(mesh.decals!.flatMap(({ uvs }) => uvs).every((value) => value > -1e-9 && value < 1 + 1e-9)).toBe(true);
    // Seen from -Y, the image runs across to +X and up to +Z; on +Y it's turned half way round
    expect([runs(at(1, -1), 0)[0], runs(at(1, -1), 2)[1]]).toEqual([1, 1]);
    expect([runs(at(1, 1), 0)[0], runs(at(1, 1), 2)[1]]).toEqual([1, -1]);
    expect([runs(at(0, 1), 1)[0], runs(at(0, 1), 2)[1]]).toEqual([1, 1]);
    // Seen from behind, across is toward -Y and up toward -X
    expect([runs(at(2, -1), 1)[0], runs(at(2, -1), 0)[1]]).toEqual([-1, -1]);
});

it("its decals are drawn, over the color of the face they're on", () => {
    const blues = ({ pixels, alpha }: { pixels: Float32Array; alpha: Float32Array }) =>
        alpha.filter((covered, i) => covered === 1 && pixels[i * 3 + 2]! > pixels[i * 3]! + 0.2).length;
    expect(blues(draw(mesh, "front", 200))).toBeGreaterThan(300);
    expect(blues(draw({ ...mesh, decals: undefined }, "front", 200))).toBe(0);
    expect(pageMesh(mesh).decals).toHaveLength(5);
});

it.each([
    ["neoVortex", "NEO_VORTEX", [6], 1],
    ["neo20", "NEO_2_0", [6], 2],
    ["neo", "NEO", [7], 2],
    ["neo550", "NEO_550", [4], 1],
    ["falcon500V1V2", "FALCON_500_V1_V2", [6], 2],
    ["falcon500V3", "FALCON_500_V3", [6], 2],
    ["minion", "MINION", [5, 2, 2], 3],
    ["thriftyPulsar", "THRIFTY_PULSAR", [4, 4], 0],
    ["redLine775", "RS_775", [2], 0],
    ["cim", "CIM", [2], 0]
])("%s is one part with its published weight, its maker's mounting holes, its block motor's shaft, and its decals", (studio, id, holes, decals) => {
    const motor = MOTORS[id]!;
    const built = make(studio);
    const { parts, bounds } = metadata(built) as { parts: { mass: number }[]; bounds: { max: number[] } };
    expect(parts).toHaveLength(1);
    expect(parts[0]!.mass).toBeCloseTo(motor.mass, 4);
    expect(bounds.max[2]! * 1000).toBeCloseTo(motor.shape.shaft.end, 0);
    expect([...expectHolesMarked(built).values()]).toEqual(holes);
    expect(meshPart(built).decals ?? []).toHaveLength(decals);
}, 60_000);

it("a Kraken X44 with ring terminals is one part, with its own weight and decals", () => {
    const { parts, bounds } = metadata(x44) as { parts: { mass: number }[]; bounds: { min: number[]; max: number[] } };
    expect(parts).toHaveLength(1);
    expect(parts[0]!.mass).toBeCloseTo(MOTORS.KRAKEN_X44!.mass, 4);
    expect(-bounds.min[0]!).toBeCloseTo(0.022, 4);
    expect(meshPart(x44).decals).toHaveLength(5);
});
