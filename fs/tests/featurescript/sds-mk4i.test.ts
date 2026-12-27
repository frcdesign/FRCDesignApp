/** SDS's MK4i, against FRCDesignLib's Block MK4i, measured in Onshape. */

import { expect, it } from "vitest";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "sdsMk4i");

it("is as big as the reference, with its connectors at its origin and on the frame", () => {
    const module = build({});
    expectPoint(module.lo, [-7.475, 0, -3.9147]);
    expectPoint(module.hi, [0, 7.475, 2.8682]);
    expect([module.name, module.vendor]).toEqual(["MK4i Swerve Module", "Swerve Drive Specialties"]);
    expect(module.mateConnectors).toHaveLength(2);
    expectPoint(module.mateConnectors[0]!.origin, [0, 0, 0]);
    expectPoint(module.mateConnectors[1]!.origin, [0, 0, -0.1875]);
    expectPoint(module.mateConnectors[1]!.z, [0, 0, -1]);
}, 60_000);

it("spaces a custom L plate from its plate", () => {
    const module = build({ lPlate: "CUSTOM", lPlateSpacing: "4 in" });
    expectPoint(module.lo, [-7.475, 0, -0.1875 - 4 - 0.3125]);
}, 60_000);

it("has the same L plate and standoff above the frame", () => {
    const none = build({ lPlate: "NONE" }).volume;
    const above = build({ lPlate: "ABOVE_FRAME" }).volume - none;
    // The standoff below the frame starts from the plate's step, 1/8 in. down
    const below = build({ lPlate: "BELOW_FRAME" }).volume - none;
    expect(above - below).toBeCloseTo(Math.PI * 0.15625 ** 2 * 0.125, 2);
}, 60_000);

it("marks its holes over the frame, its L plate's, and its corner block's", () => {
    expect(build({}).holes).toEqual(new Map([["#10-32", 24], ["clearance", 6]]));
    expect(build({ lPlate: "TTB_CORNER_BLOCK" }).holes.get("#10-32")).toBe(24 + 12);
    expect(build({ lPlate: "ABOVE_FRAME" }).holes.get("clearance")).toBe(6);
}, 60_000);
