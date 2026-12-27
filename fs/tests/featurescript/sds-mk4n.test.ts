/** SDS's MK4n, against FRCDesignLib's Block MK4n, measured in Onshape. */

import { expect, it } from "vitest";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "sdsMk4n");

it("is as big as the reference, and type B is its mirror image", () => {
    const a = build({ moduleType: "A" });
    expectPoint(a.lo, [-6.6725, -0.015, -3.7272]);
    expectPoint(a.hi, [0.015, 8.985, 3.0557]);
    expect(a.name).toBe("MK4n Swerve Module");
    const b = build({ moduleType: "B" });
    expectPoint(b.lo, [-8.985, -0.015, -3.7272]);
    expectPoint(b.hi, [0.015, 6.6725, 3.0557]);
    expect(b.volume).toBeCloseTo(a.volume, 3);
}, 60_000);

it("adds a powerpole board to either Kraken", () => {
    const plain = build({ lPlate: "NONE" }).volume;
    const drive = build({ lPlate: "NONE", drivePowerpoleBoard: "true" }).volume;
    const steer = build({ lPlate: "NONE", steerPowerpoleBoard: "true" }).volume;
    expect(drive).toBeGreaterThan(plain);
    expect(steer).toBeGreaterThan(plain);
}, 60_000);

it("marks its holes over the frame and in its top", () => {
    for (const moduleType of ["A", "B"]) expect(build({ moduleType, lPlate: "NONE" }).holes).toEqual(new Map([["#10-32", 24 + 7]]));
}, 60_000);
