/**
 * The block elevator blocks, built offline, measure what FRCDesignLib's block document's do: their bounds and volumes
 * here are its models', read from exported meshes, with the round sides' bounds taken from their radii.
 */

import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as DEFINITION from "../../../featurescripts/blockElevatorBlocks/blockElevatorBlockTables.ts";
import { geometryModel } from "../../src/eval/geometry.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { blockModuleBuilder } from "./block-modules.ts";

const block = blockModuleBuilder("blockElevatorBlocks", "elevatorBlock");

describe("block elevator blocks", () => {
    it.each([
        ["CORNER", 2.2444, [-1.625, -1.0312, 0], [1.625, 0.5, 1]],
        ["CORNER_TUBE_PLUG", 2.6894, [-1.625, -1.0312, -1], [1.625, 0.5, 1]],
        ["CORNER_BELT_IN_TUBE", 4.4696, [-1.625, -1.0312, -2.75], [1.625, 0.5, 1]],
        ["BELT_IN_TUBE", 2.1115, [-1, -0.7152, -2.75], [1, 0.5, 0]],
        ["INLINE", 3.5626, [-1.75, -1.0938, -1], [1.75, 0.5, 1]]
    ] as const)("%s measures the block document's", (blockType, volume, lo, hi) => {
        const built = block({ blockType });
        for (const axis of [0, 1, 2]) {
            expect(Math.abs(built.lo[axis]! - lo[axis]!)).toBeLessThan(0.001);
            expect(Math.abs(built.hi[axis]! - hi[axis]!)).toBeLessThan(0.001);
        }
        expect(Math.abs(built.volume / volume - 1)).toBeLessThan(0.02);
        expect(built.name).toBe(DEFINITION.BLOCKS[blockType]!.name);
        expect(built.mateConnectors).toEqual([{ origin: [0, 0, 0], z: [0, 0, 1] }]);
    });

    it("builds several blocks in one feature, each at its own place", () => {
        const file = resolve("featurescripts/blockElevatorBlocks/blockElevatorBlock.fs");
        const evaluator = new Evaluator(nodeFiles, resolve("."), { geometry: true });
        const context = evaluator.eval("newContextWithDefaults()");
        const build = (id: string, place: string) =>
            evaluator.eval(`buildBlockElevatorBlock(context, makeId("feature") + "${id}", BlockElevatorBlockType.BELT_IN_TUBE, ${place})`, file, { context });
        build("one", "WORLD_COORD_SYSTEM");
        build("two", "coordSystem(vector(10, 20, 30) * inch, Y_DIRECTION, -Z_DIRECTION)");
        const model = geometryModel(context)!;
        // Only the two solids: no sketches or tools are left beside the origin and default planes
        expect(model.bodies.size).toBe(4 + 2);
        const [lo, hi] = model.solids.bounds([model.parts()[1]!.shape!.solid!]);
        // Its front, its -Y, faces -X once its X is along Y and its Z down
        const expected = [
            [9.2848, 19, 30],
            [10.5, 21, 32.75]
        ];
        for (const axis of [0, 1, 2]) {
            expect(lo[axis]! / 0.0254).toBeCloseTo(expected[0]![axis]!, 3);
            expect(hi[axis]! / 0.0254).toBeCloseTo(expected[1]![axis]!, 3);
        }
    }, 60_000);

    it("offers the block document's types by its names", () => {
        const { elevatorBlock } = DEFINITION.STUDIOS;
        expect(elevatorBlock.defaults()).toEqual({ blockType: "CORNER" });
        expect(elevatorBlock.combinations()).toHaveLength(5);
        expect(Object.values(DEFINITION.BLOCKS).map(({ option }) => option)).toEqual([
            "Corner Bearing Block",
            "Corner Bearing Block Tube Plug",
            "Corner Bearing Block + BIT Block",
            "Belt-In-Tube Block",
            "Inline Bearing Block"
        ]);
    });
});
