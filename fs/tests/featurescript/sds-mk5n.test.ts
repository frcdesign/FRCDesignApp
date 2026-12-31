/** SDS's block MK5n, built offline against FRCDesignLib's (docs in featurescripts/blockSwerves/blockSwerves.md). */

import { beforeAll, describe, expect, it } from "vitest";
import { sdsMk5n } from "../../../featurescripts/blockSwerves/lib/sdsMk5n.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { tappedHoles } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { expectHolesMarked } from "./block-modules.ts";

let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "blockSwerves")).find((ref) => ref.studio.name === "sdsMk5n")!;
}, 60_000);

/** A configuration's one part, in meters, and its mate connectors' origins. */
function measure(choices: Record<string, string>) {
    const model = build(evaluator, studio, configuration(studio.studio, choices));
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const solid = parts[0]!.shape!.solid!;
    const [lo, hi] = model.solids.bounds([solid]);
    return { volume: model.solids.volume(solid).volume, lo, hi, holes: expectHolesMarked(model), tapped: tappedHoles(model), mates: model.mateConnectors().map((mate) => mate.coordSystem![0]) };
}

const BARE = { driveMotor: "NONE", steerMotor: "NONE", lPlate: "NONE" };

it("asks its side, its motors with their powerpole boards, then its L plate", () => {
    expect(sdsMk5n.defaults()).toEqual({
        moduleType: "A",
        driveMotor: "KRAKEN_X60",
        drivePowerpoleBoard: "true",
        steerMotor: "KRAKEN_X44",
        steerPowerpoleBoard: "true",
        lPlate: "BELOW_FRAME",
        lPlateSpacing: "2 in",
        wheelAngle: "45 deg"
    });
});

describe("the module", () => {
    it.each([
        ["bare", BARE, 0.0013814089],
        ["with an L plate", { ...BARE, lPlate: "BELOW_FRAME" }, 0.0014558134]
    ])("%s has the reference's volume", (_, choices, volume) => {
        expect(Math.abs(measure(choices).volume / volume - 1)).toBeLessThan(0.02);
    });

    it("has the reference's bounds, side B a mirror image of A", () => {
        const [a, b] = [measure(BARE), measure({ ...BARE, moduleType: "B" })];
        [-0.177218, -0.0127, -0.092075].forEach((value, i) => expect(b.lo[i]).toBeCloseTo(value, 3));
        [0.0127025, 0.1460525, 0.061915].forEach((value, i) => expect(b.hi[i]).toBeCloseTo(value, 3));
        expect([a.lo[0], a.hi[1]].map((x) => Math.round(x! * 1e6))).toEqual([-b.hi[1]!, -b.lo[0]!].map((x) => Math.round(x * 1e6)));
        expect(a.volume).toBeCloseTo(b.volume, 8);
    });

    it("has side B's motors, their powerpole boards, and an L plate above where the reference does", () => {
        const { lo, hi } = measure({ moduleType: "B", drivePowerpoleBoard: "true", lPlate: "ABOVE_FRAME" });
        expect(lo[0]).toBeCloseTo(-0.192599, 5);
        expect(hi[2]).toBeCloseTo(0.0666775, 5);
    });

    it("has a mate connector at the origin, and one on the frame's top face at its corner", () => {
        const { mates } = measure(BARE);
        expect(mates[0]).toEqual([0, 0, 0]);
        [0.0127, -0.0127, 0.003175].forEach((value, i) => expect(mates[1]![i]).toBeCloseTo(value, 9));
    });

    it.each(["A", "B"])("%s has SDS's corner block, tapped in both of the frame's outside faces", (moduleType) => {
        const plain = measure({ ...BARE, moduleType, lPlate: "BELOW_FRAME" });
        const { volume, tapped, holes } = measure({ ...BARE, moduleType, lPlate: "CORNER_BLOCK" });
        expect(plain.holes).toEqual(new Map([["#10-32", 14 + 3], ["clearance", 4]]));
        expect(holes.get("#10-32")).toBe(14 + 3 + 12);
        expect(volume).toBeGreaterThan(plain.volume);
        // From the frame's corner and top face, in inches
        const sideways = tapped.filter(({ axis }) => Math.abs(axis[2]) < 0.5);
        const at = sideways.map(({ origin: [x, y, z] }) => [x / 0.0254 - 0.5, y / 0.0254 + 0.5, z / 0.0254 - 0.125].map((value) => Math.round(value * 1000) / 1000 + 0));
        const down = [-0.5, -1, -1.5];
        const expected = [0.5, 1].flatMap((along) => down.flatMap((z) => [[0, along, z], [-along, 0, z]]));
        expect(at.sort()).toEqual(expected.sort());
    });
});
