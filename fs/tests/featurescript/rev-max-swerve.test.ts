/** REV's MAXSwerve, against FRCDesignLib's Block MAXSwerve, measured in Onshape. */

import { expect, it } from "vitest";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "revMaxSwerve");

it("is as big as the reference", () => {
    const right = build({ driveMotor: "NEO", assemblyDirection: "RIGHT", motorControllerBracket: "true" });
    expectPoint(right.lo, [-5.24, 0, -2.581]);
    expectPoint(right.hi, [0, 7.75, 4.169]);
    expect(right.name).toBe("MAXSwerve Module");
    expect(right.vendor).toBe("REV Robotics");
}, 60_000);

it("mirrors Left for Right", () => {
    const left = build({ driveMotor: "NEO", motorControllerBracket: "true" });
    const right = build({ driveMotor: "NEO", assemblyDirection: "RIGHT", motorControllerBracket: "true" });
    expectPoint(left.lo, [-right.hi[1], -right.hi[0], right.lo[2]]);
    expectPoint(left.hi, [-right.lo[1], -right.lo[0], right.hi[2]]);
    expect(left.volume).toBeCloseTo(right.volume, 3);
}, 60_000);

it("stands only a Kraken on a riser", () => {
    expect(build({ driveMotor: "KRAKEN_X60" }).hi[2]).toBeCloseTo(4.907, 2);
    expect(build({ driveMotor: "FALCON_500_V1_V2" }).hi[2]).toBeCloseTo(5.0644, 2);
}, 60_000);

it("puts its mate connectors on the frame corner, at the plate and on the frame's top", () => {
    const { mateConnectors } = build({});
    const [seat, frame] = [...mateConnectors].sort((a, b) => a.origin[2] - b.origin[2]);
    expectPoint(seat!.origin, [0, 0, 0]);
    expectPoint(seat!.z, [0, 0, 1]);
    expectPoint(frame!.origin, [0, 0, 2.1687]);
    expectPoint(frame!.z, [0, 0, -1]);
}, 60_000);

it("marks its plates' holes over the frame, and the bracket's while it's off", () => {
    expect(build({}).holes).toEqual(new Map([["clearance", 12], ["#10-32", 2]]));
    expect(build({ motorControllerBracket: "true", assemblyDirection: "RIGHT" }).holes).toEqual(new Map([["clearance", 12]]));
}, 60_000);
