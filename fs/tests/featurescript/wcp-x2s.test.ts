/** The X2S and X2St, built offline, measure what FRCDesignLib's block document's do: bounds here are Onshape's. */

import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../src/eval/vectors.ts";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "wcpX2s");

describe("block Swerve X2S", () => {
    it.each([
        [{ style: "X2S_LEFT" }, [-3.75, -2, 0], [2, 3.75, 8.328]],
        [{ style: "X2S_RIGHT", mounting: "LOWER_SUPPORT" }, [-3.75, -2, 0], [2, 3.75, 8.328]],
        [{ style: "X2ST_LEFT" }, [-3.75, -2, 0], [2, 5.0154, 6]],
        [{ style: "X2ST_RIGHT" }, [-5.0154, -2, 0], [2, 3.75, 6]]
    ] as [Record<string, string>, Vec3, Vec3][])("%j is the block document's size", (choices, low, high) => {
        const { lo, hi, vendor, mateConnectors } = build(choices);
        expectPoint(lo, low);
        expectPoint(hi, high);
        expect(vendor).toBe("West Coast Products");
        expect(mateConnectors).toHaveLength(2);
    }, 60_000);

    it.each([
        [{ style: "X2S_LEFT" }, 12],
        [{ style: "X2S_RIGHT", mounting: "LOWER_SUPPORT" }, 18],
        [{ style: "X2ST_RIGHT" }, 12]
    ] as [Record<string, string>, number][])("%j marks its holes round the frame and its top's 1 in pitch", (choices, clearance) => {
        expect(build(choices).holes).toEqual(new Map([["clearance", clearance], ["#10-32", 7]]));
    }, 60_000);
});
