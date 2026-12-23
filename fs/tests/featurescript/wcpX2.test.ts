/** The X2 family, built offline, measures what FRCDesignLib's block document's does: bounds here are Onshape's. */

import { beforeAll, describe, expect, it } from "vitest";
import { wcpX2 } from "../../../featurescripts/blockSwerves/lib/wcpX2.ts";
import { blockSwerveMeasurer, type Measured } from "./block-swerve-measurer.ts";

let measure: (choices: Record<string, string>) => Measured;

beforeAll(async () => {
    measure = await blockSwerveMeasurer("wcpX2");
}, 60_000);

const TOP = 5.828;
const HANGING_TOP = 2.821;

describe("block Swerve X2", () => {
    it.each([
        [{ configuration: "X2" }, [-6.75, 0, -3.75], [0, 6.75, TOP]],
        [{ configuration: "X2", mount: "TUBE" }, [-5.5, -0.25, -3.75], [0.25, 5.5, TOP]],
        [{ configuration: "X2_LEFT", bottomSupportPlate: "false" }, [-6.75, 0, -3.75], [0, 6.75, TOP]],
        [{ configuration: "X2I" }, [-7.1875, 0, -3.75], [0, 7.1875, HANGING_TOP]],
        [{ configuration: "X2T_RIGHT", encoderOrientation: "STRAIGHT" }, [-6.75, 0, -3.75], [0, 9, HANGING_TOP]],
        [{ configuration: "X2C_LEFT" }, [-7.3125, 0, -3.75], [0, 6.75, HANGING_TOP]]
    ])("%j is one part of the block document's size", (choices, low, high) => {
        const { parts, bounds, mateConnectors } = measure(choices);
        expect(parts).toBe(1);
        expect(mateConnectors).toBe(2);
        low.forEach((value, axis) => expect(bounds[0]![axis]).toBeCloseTo(value, 2));
        high.forEach((value, axis) => expect(bounds[1]![axis]).toBeCloseTo(value, 2));
    }, 60_000);

    it("puts the support plate below the frame by its offset", () => {
        const { bounds } = measure({ plateOffset: "4 in" });
        expect(bounds[0]![2]).toBeCloseTo(-4.3125, 3);
    }, 60_000);

    it("offers an X2c only the narrow steer motors", () => {
        const combinations = wcpX2.combinations();
        const steerMotors = (configuration: string) => new Set(
            combinations.filter((each) => each.configuration === configuration).map((each) => each.steerMotor)
        );
        expect(steerMotors("X2C_LEFT")).toEqual(new Set(["KRAKEN_X44", "THRIFTY_PULSAR", "CTRE_MINION"]));
        expect(steerMotors("X2").size).toBe(10);
    });
});
