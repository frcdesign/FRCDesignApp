/** The X2 family, built offline, measures what FRCDesignLib's block document's does: bounds here are Onshape's. */

import { describe, expect, it } from "vitest";
import { wcpX2 } from "../../../featurescripts/blockSwerves/lib/wcpX2.ts";
import type { Vec3 } from "../../src/eval/vectors.ts";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "wcpX2");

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
    ] as [Record<string, string>, Vec3, Vec3][])("%j is the block document's size", (choices, low, high) => {
        const { lo, hi, vendor, mateConnectors } = build(choices);
        expectPoint(lo, low);
        expectPoint(hi, high);
        expect(vendor).toBe("West Coast Products");
        expect(mateConnectors).toHaveLength(2);
    }, 60_000);

    it("puts the support plate below the frame by its offset", () => {
        expect(build({ plateOffset: "4 in" }).lo[2]).toBeCloseTo(-4.3125, 3);
    }, 60_000);

    it("names each hand", () => {
        expect(build({ configuration: "X2T_RIGHT" }).name).toBe("Swerve X2t Right Module");
        expect(build({ configuration: "X2T_LEFT" }).name).toBe("Swerve X2t Left Module");
    }, 60_000);

    it("offers an X2c only the narrow steer motors", () => {
        const combinations = wcpX2.combinations();
        const steerMotors = (configuration: string) => new Set(
            combinations.filter((each) => each.configuration === configuration).map((each) => each.steerMotor)
        );
        expect(steerMotors("X2C_LEFT")).toEqual(new Set(["KRAKEN_X44", "THRIFTY_PULSAR", "CTRE_MINION"]));
        expect(steerMotors("X2").size).toBe(10);
    });

    it.each([
        [{ configuration: "X2" }, 16, 6],
        [{ configuration: "X2_LEFT", bottomSupportPlate: "false" }, 17, undefined],
        [{ configuration: "X2I", mount: "TUBE" }, 17, undefined],
        [{ configuration: "X2C_LEFT" }, 19, 6]
    ] as [Record<string, string>, number, number | undefined][])("%j marks its holes over the frame and the open ones on its top", (choices, tapped, clearance) => {
        const { holes } = build(choices);
        expect(holes.get("#10-32")).toBe(tapped);
        expect(holes.get("clearance")).toBe(clearance);
    }, 60_000);
});
