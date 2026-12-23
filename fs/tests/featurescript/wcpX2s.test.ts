/** The X2S and X2St, built offline, measure what FRCDesignLib's block document's do: bounds here are Onshape's. */

import { beforeAll, describe, expect, it } from "vitest";
import { blockSwerveMeasurer, type Measured } from "./block-swerve-measurer.ts";

let measure: (choices: Record<string, string>) => Measured;

beforeAll(async () => {
    measure = await blockSwerveMeasurer("wcpX2s");
}, 60_000);

describe("block Swerve X2S", () => {
    it.each([
        [{ style: "X2S_LEFT" }, [-3.75, -2, 0], [2, 3.75, 8.328]],
        [{ style: "X2S_RIGHT", mounting: "LOWER_SUPPORT" }, [-3.75, -2, 0], [2, 3.75, 8.328]],
        [{ style: "X2ST_LEFT" }, [-3.75, -2, 0], [2, 5.0154, 6]],
        [{ style: "X2ST_RIGHT" }, [-5.0154, -2, 0], [2, 3.75, 6]]
    ])("%j is one part of the block document's size", (choices, low, high) => {
        const { parts, bounds, mateConnectors } = measure(choices);
        expect(parts).toBe(1);
        expect(mateConnectors).toBe(2);
        low.forEach((value, axis) => expect(bounds[0]![axis]).toBeCloseTo(value, 2));
        high.forEach((value, axis) => expect(bounds[1]![axis]).toBeCloseTo(value, 2));
    }, 60_000);
});
