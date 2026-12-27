/** The Thrifty Bot's Thrifty Swerve Narrow, against FRCDesignLib's Block Thrifty Swerve Narrow, measured in Onshape. */

import { expect, it } from "vitest";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "thriftySwerveNarrow");

it("is as big as the reference, and side B is its mirror image", () => {
    const b = build({ moduleSide: "B" });
    expectPoint(b.lo, [-8.953, -5.9896, -4.1167]);
    expectPoint(b.hi, [-1.4016, 0.7606, 2.6334]);
    expect(b.name).toBe("Thrifty Swerve Narrow Module");
    expect(b.vendor).toBe("The Thrifty Bot");
    expect(build({ moduleSide: "A" }).volume).toBeCloseTo(b.volume, 3);
}, 60_000);

it("is as big as the reference without its bottom plate and cover", () => {
    const module = build({ steerMotor: "THRIFTY_PULSAR", bottomPlate: "false", encoderCover: "false" });
    expectPoint([module.lo[0], module.lo[1], 0], [-8.1518, -5.9895, 0]);
    expectPoint(module.hi, [-1.4017, 1.5619, 2.2668]);
}, 60_000);

it("puts its frame connector on the frame's top, at its corner on either side", () => {
    for (const moduleSide of ["A", "B"]) {
        const frame = build({ moduleSide }).mateConnectors.find(({ origin }) => origin[2] < -0.1)!;
        expectPoint(frame.origin, [-1.4017, -5.9895, -0.4292]);
        expectPoint(frame.z, [0, 0, -1]);
    }
}, 60_000);

it("marks its mounting holes on either side, in its plates' faces and edges", () => {
    for (const moduleSide of ["A", "B"]) expect(build({ moduleSide, bottomPlate: "true" }).holes).toEqual(new Map([["clearance", 12], ["#10-32", 16 + 14 + 12 + 8]]));
    expect(build({ bottomPlate: "false" }).holes).toEqual(new Map([["#10-32", 16 + 14 + 8]]));
}, 60_000);
