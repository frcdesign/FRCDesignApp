/** SDS's MK4c, against FRCDesignLib's Block MK4c, measured in Onshape. */

import { expect, it } from "vitest";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "sdsMk4c");

it("is as big as the reference", () => {
    const module = build({});
    expectPoint(module.lo, [-6.6725, -0.015, -3.7272]);
    expectPoint(module.hi, [0.015, 6.6725, 5.7653]);
    expect(module.name).toBe("MK4c Swerve Module");
    expectPoint(module.mateConnectors[1]!.origin, [0.015, -0.015, 0]);
}, 60_000);

it("lowers its L plate by the lowering kit's blocks", () => {
    // Clear of the wheel's bottom only with this much spacing
    expectPoint(build({ lPlate: "CUSTOM", lPlateSpacing: "3.5 in" }).lo, [-6.6725, -0.015, -3.8125]);
    const none = build({ lPlate: "NONE" }).volume;
    const plain = build({ lPlate: "BELOW_FRAME" }).volume - none;
    const kit = build({ lPlate: "LOWERING_KIT" }).volume - none;
    const blocks = 2 * 0.875 * (2.375 - 3 * Math.PI * 0.098 ** 2);
    expect(kit - plain).toBeCloseTo(blocks + Math.PI * 0.15625 ** 2 * 0.875, 2);
}, 60_000);

it("joins The Thrifty Bot's corner block", () => {
    expect(build({ lPlate: "TTB_CORNER_BLOCK" }).volume).toBeGreaterThan(build({ lPlate: "BELOW_FRAME" }).volume);
}, 60_000);
