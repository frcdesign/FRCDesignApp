/** SDS's MK4, against FRCDesignLib's Block MK4, measured in Onshape. */

import { expect, it } from "vitest";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "sdsMk4");

it("is as big as the reference", () => {
    const module = build({});
    expectPoint(module.lo, [-5.2595, -0.2553, -3.7272]);
    expectPoint(module.hi, [0.2405, 5.2447, 5.7503]);
    expect([module.name, module.vendor]).toEqual(["MK4 Swerve Module", "Swerve Drive Specialties"]);
    expectPoint(module.mateConnectors[1]!.origin, [0.2405, -0.2553, 0]);
}, 60_000);

it("takes a shorter motor in either place", () => {
    expectPoint(build({ driveMotor: "NEO_2_0", steerMotor: "NEO_2_0" }).hi, [0.2405, 5.2447, 2.7975 + 48 / 25.4]);
}, 60_000);
