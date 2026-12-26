/** The Thrifty Bot's Thrifty Swerve, against FRCDesignLib's Block Thrifty Swerve, measured in Onshape. */

import { expect, it } from "vitest";
import { blockModuleBuilder, expectPoint } from "./block-modules.ts";

const build = blockModuleBuilder("blockSwerves", "thriftySwerve");

it("reaches as far as the reference's plates, wheel and encoder", () => {
    const module = build({});
    expectPoint(module.lo, [-7.0448, -0.0197, -1.515]);
    expectPoint(module.hi, [0.0197, 7.0448, 4.9375]);
    expect(module.name).toBe("Thrifty Swerve Module");
    expect(module.vendor).toBe("The Thrifty Bot");
}, 60_000);

it("has spacers in place of the corner block only with a bottom plate", () => {
    const volume = (cornerBlock: string, bottomPlate: string) => build({ steerMotor: "NEO_VORTEX", cornerBlock, bottomPlate }).volume;
    const bare = volume("false", "false");
    const spaced = volume("false", "true");
    const block = volume("true", "false") - bare;
    const plate = volume("true", "true") - bare - block;
    expect(spaced - bare - plate).toBeCloseTo(3 * 2 * Math.PI * (0.3125 / 2) ** 2, 2);
}, 60_000);

it("puts the frame connector on the frame's top", () => {
    const frame = build({}).mateConnectors.find(({ origin }) => origin[2] > 0.1)!;
    expectPoint(frame.origin, [0, 0, 2.3125]);
    expectPoint(frame.z, [0, 0, -1]);
}, 60_000);

it("marks its mounting holes, and those in its bottom plate and corner block", () => {
    const holes = (cornerBlock: string, bottomPlate: string) => build({ cornerBlock, bottomPlate }).holes;
    expect(holes("false", "false")).toEqual(new Map([["#10-32", 16]]));
    expect(holes("true", "true")).toEqual(new Map([["#10-32", 16 + 12], ["clearance", 6]]));
}, 60_000);
