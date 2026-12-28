/**
 * The block electronics, built offline, fill the outside box of each device in FRCDesignLib's Block Electrical
 * Component, with its mounting holes: sizes and volumes here are of its mesh, exported from Onshape.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { DEVICES, STUDIOS } from "../../../featurescripts/blockElectronics/blockElectronicTables.ts";
import { VENDORS } from "../../src/cli/vendors.ts";
import { geometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { resolve } from "../../src/util/node-io.ts";
import { blockModuleBuilder } from "./block-modules.ts";

const INCH = 0.0254;
const build = blockModuleBuilder("blockElectronics", "blockElectronic");

/** Each device's size and volume, in inches, and how its holes are marked. */
const MEASURED: [string, [number, number, number], number, [string, number][]][] = [
    ["POWER_DISTRIBUTION_HUB", [8.875, 4.375, 1.5625], 60.4826, [["clearance", 4]]],
    ["POWER_DISTRIBUTION_PANEL_2_0", [9.25, 4.12, 1.44], 54.7081, [["clearance", 4]]],
    ["ANDYMARK_POWER_DISTRIBUTION", [9.271, 4.021, 1.57], 58.3419, [["clearance", 4]]],
    ["MINI_POWER_MODULE", [3.375, 1.875, 1.161], 7.2085, [["clearance", 4]]],
    ["MAIN_BREAKER", [1.9, 2.89, 1.74], 9.3733, [["clearance", 2]]],
    ["ROBORIO", [5.637, 5.754, 1.3665], 44.3194, [["#4-40", 4]]],
    ["SYSTEM_CORE", [2.815, 5.3347, 1.1], 16.4122, [["clearance", 4]]],
    ["RADIO_2_0", [2.126, 1.181, 4.525], 11.3614, []],
    ["RADIO_1_0", [2.05, 1.26, 4.69], 12.1143, []],
    ["PIGEON_2_0", [1.77, 1.77, 0.5], 1.5537, [["clearance", 2]]],
    ["CANANDGYRO", [1.4567, 1.3937, 0.7047], 1.3996, [["clearance", 2]]],
    ["CANIVORE", [2.2548, 1.55, 0.75], 2.5831, [["clearance", 4]]],
    ["SPARK_MAX", [2.7264, 1.3583, 0.9823], 3.6375, []],
    ["TALON_FXS", [4.5, 1.43, 1.025], 6.5263, [["clearance", 2]]],
    ["NOVA", [2.1792, 2.147, 0.7607], 3.5459, [["clearance", 2]]]
];

describe("block electronics", () => {
    it.each(MEASURED)("%s measures the block document's", (device, [x, y, z], volume, holes) => {
        const built = build({ device });
        [-x / 2, -y / 2, -z].forEach((value, axis) => expect(built.lo[axis]).toBeCloseTo(value, 3));
        [x / 2, y / 2, 0].forEach((value, axis) => expect(built.hi[axis]).toBeCloseTo(value, 3));
        expect(built.volume).toBeLessThan(volume);
        expect(built.volume).toBeGreaterThan(volume / 3);
        expect(built.holes).toEqual(new Map(holes));
        expect(built.name).toBe(DEVICES[device]!.name);
        expect(built.vendor).toBe(VENDORS[DEVICES[device]!.vendor].company);
        expect(built.mateConnectors).toEqual([{ origin: [0, 0, 0], z: [0, 0, 1] }]);
    }, 60_000);

    it("offers every device, each measured above", () => {
        expect(STUDIOS.blockElectronic.combinations()).toEqual(MEASURED.map(([device]) => ({ device })));
        expect(STUDIOS.blockElectronic.defaults()).toEqual({ device: "POWER_DISTRIBUTION_HUB" });
    });
});

describe("buildBlockElectronic", () => {
    let evaluator: Evaluator;
    beforeAll(async () => {
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, process.cwd(), { geometry: true });
    }, 60_000);

    it.each(MEASURED)("puts a %s where it's told, as one solid with its holes open", (device, [length, width, height]) => {
        const context = evaluator.eval("newContextWithDefaults()");
        const before = geometryModel(context)!.bodies.size;
        const location = "coordSystem(vector(10, 20, 30) * inch, Y_DIRECTION, X_DIRECTION)";
        evaluator.eval(
            `buildBlockElectronic(context, makeId("device"), BlockElectronicDevice.${device}, ${location})`,
            resolve("featurescripts/blockElectronics/blockElectronic.fs"),
            { context }
        );
        const model = geometryModel(context)!;
        expect(model.bodies.size).toBe(before + 1);
        const solid = model.parts()[0]!.shape!.solid!;
        // Its length is along Y, its width along Z and its top toward +X
        const [lo, hi] = model.solids.bounds([solid]);
        [10 - height, 20 - length / 2, 30 - width / 2].forEach((value, axis) => expect(lo[axis]! / INCH).toBeCloseTo(value, 3));
        [10, 20 + length / 2, 30 + width / 2].forEach((value, axis) => expect(hi[axis]! / INCH).toBeCloseTo(value, 3));

        const { holes } = DEVICES[device]!;
        const filled = (up: number, [x, y]: [number, number]) =>
            evaluator.eval(
                `!isQueryEmpty(context, qContainsPoint(qAllModifiableSolidBodies(), vector(${10 - height + up}, ${20 + x}, ${30 + y}) * inch))`,
                undefined,
                { context }
            );
        for (const at of holes?.at ?? []) {
            const open = holes!.tappedDepth ?? height;
            for (let up = 0.02; up < open; up += 0.04) expect(filled(up, at)).toBe(false);
            const beside: [number, number] = [at[0] - (Math.sign(at[0]) * holes!.diameter) / 2 - Math.sign(at[0]) * 0.01, at[1]];
            if (at[0] !== 0) expect(filled(0.05, beside)).toBe(true);
            if (holes!.tappedDepth) expect(filled(open + 0.02, at)).toBe(true);
        }
        model.solids.dispose();
    }, 60_000);
});
