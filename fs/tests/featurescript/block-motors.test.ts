/**
 * The block motors part set: its configuration, and its motors built offline, against FRCDesignLib's Block Motor
 * (document 5e3874e07384706ec3840340, version 02eddefbbbe47c0aa22dae87) as Onshape measures it.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { MOTORS, STUDIOS } from "../../../featurescripts/blockMotors/blockMotorTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { inputShows } from "../../src/cli/configured-studios.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { expectHolesMarked } from "./block-modules.ts";

let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "blockMotors"))[0]!;
}, 60_000);

/** A configuration's one part: its volume in mm³ and its bounds in mm. */
function measure(choices: Record<string, string>) {
    const model = build(evaluator, studio, configuration(studio.studio, choices));
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const solid = parts[0]!.shape!.solid!;
    const [lo, hi] = model.solids.bounds([solid]);
    return { volume: model.solids.volume(solid).volume * 1e9, lo: lo.map((x) => x * 1000), hi: hi.map((x) => x * 1000), holes: expectHolesMarked(model) };
}

const TAP_DRILLS = { "10_32": 0.159 * 25.4, M3: 2.5, M4: 3.3 };

/** What a motor's mounting holes cut out, which Block Motor doesn't have, in mm³. */
const holesVolume = (motor: string): number =>
    MOTORS[motor]!.shape.mountingHoles.reduce((sum, { thread, angles, depth }) => sum + angles.length * Math.PI * (TAP_DRILLS[thread] / 2) ** 2 * depth, 0);

const BARE = { spacer: "false", hasPinion: "false" };

describe("the configuration", () => {
    it("asks motor, then what's on it, with Block Motor's defaults", () => {
        expect(STUDIOS.blockMotor.defaults()).toEqual({
            motor: "KRAKEN_X60",
            powerpoleBoard: "false",
            spacer: "true",
            hasPinion: "true",
            pinionOffset: "0 in",
            pinionTeeth: "12",
            pinionLength: "0.75 in"
        });
    });

    it("offers a powerpole board on the Krakens alone", () => {
        const board = STUDIOS.blockMotor.inputs.find((input) => input.id === "powerpoleBoard")!;
        expect(Object.keys(MOTORS).filter((motor) => inputShows(board, { motor }))).toEqual(["KRAKEN_X60", "KRAKEN_X44"]);
    });
});

describe("each motor", () => {
    it.each([
        ["KRAKEN_X60", 220827.009],
        ["KRAKEN_X44", 122472.13],
        ["NEO_VORTEX", 186070.663],
        ["NEO_2_0", 107224.132],
        ["THRIFTY_PULSAR", 72852.299],
        ["FALCON_500_V1_V2", 211001.97],
        ["FALCON_500_V3", 235856.261],
        ["NEO", 169795.237],
        ["NEO_1_0", 169795.237],
        ["NEO_550", 41536.661]
    ])("%s, with its spacer, has Block Motor's volume, but for its mounting holes", (motor, volume) => {
        const measured = measure({ motor, hasPinion: "false" });
        expect(Math.abs((measured.volume + holesVolume(motor)) / volume - 1)).toBeLessThan(1e-4);
        const { shape } = MOTORS[motor]!;
        expect(measured.hi[2]).toBeCloseTo(shape.shaft.end + 2.54, 3);
        expect(measured.lo[2]).toBeCloseTo(-shape.frontLength - (shape.back?.length ?? 0), 3);
    });

    it.each([
        ["KRAKEN_X60", 230569.086],
        ["KRAKEN_X44", 133098.691]
    ])("%s with its powerpole board, spacer and pinion has Block Motor's volume, but for its mounting holes", (motor, volume) => {
        const measured = measure({ motor, powerpoleBoard: "true" });
        expect(Math.abs((measured.volume + holesVolume(motor)) / volume - 1)).toBeLessThan(1e-4);
        // The powerpole's end is 0.45 in past the bump's
        expect(measured.hi[0]).toBeCloseTo(MOTORS[motor]!.shape.bump! + 11.43, 3);
    });

    it("weighs what's published, whatever its block would, and its powerpole board adds its own", () => {
        const mass = (choices: Record<string, string>) => (metadata(build(evaluator, studio, configuration(studio.studio, choices))).parts as { mass: number }[])[0]!.mass;
        expect(mass({ motor: "NEO_VORTEX" })).toBeCloseTo(0.4445, 6);
        expect(mass({ motor: "KRAKEN_X60" })).toBeCloseTo(0.5443, 6);
        expect(mass({ motor: "KRAKEN_X60", powerpoleBoard: "true" })).toBeCloseTo(0.56426, 6);
    });

    it("ends at its shaft without a spacer", () => {
        expect(measure({ motor: "NEO", ...BARE }).hi[2]).toBeCloseTo(35, 3);
    });
});

describe("the mounting holes", () => {
    it.each([
        ["KRAKEN_X60", { "#10-32": 11 }],
        ["KRAKEN_X44", { "#10-32": 11 }],
        ["NEO_VORTEX", { "#10-32": 6 }],
        ["NEO_2_0", { "#10-32": 6 }],
        ["THRIFTY_PULSAR", { "#10-32": 4, "M4x0.7": 4 }],
        ["FALCON_500_V3", { "#10-32": 6 }],
        ["NEO", { "#10-32": 4 }],
        ["NEO_550", { "M3x0.5": 4 }],
        ["MINION", { "#10-32": 5, "M3x0.5": 2, "M4x0.7": 2 }],
        ["RS_775", { "M4x0.7": 2 }],
        ["CIM", { "#10-32": 2 }]
    ])("of a %s are tapped", (motor, holes) => {
        expect(Object.fromEntries(measure({ motor }).holes)).toEqual(holes);
    });

    it("leave out a Kraken's bump", () => {
        for (const motor of ["KRAKEN_X60", "KRAKEN_X44"]) expect(MOTORS[motor]!.shape.mountingHoles[0]!.angles).not.toContain(0);
    });
});

describe("the pinion", () => {
    it("is as wide as its teeth's addendum, from its offset", () => {
        const { hi } = measure({ motor: "NEO_550", spacer: "false", pinionOffset: "0.25 in", pinionLength: "1 in", pinionTeeth: "60" });
        expect(hi[2]).toBeCloseTo(1.25 * 25.4, 3);
        // 62 / 20 in across, past the motor
        expect(hi[1]).toBeCloseTo((62 / 20 / 2) * 25.4, 1);
    });

    it("with no length is left out", () => {
        const { volume } = measure({ motor: "NEO", spacer: "false", pinionLength: "0 in" });
        expect(volume).toBeCloseTo(measure({ motor: "NEO", ...BARE }).volume, 3);
    });

    it("past the shaft's end says to move it", () => {
        expect(() => measure({ motor: "NEO_550", pinionOffset: "1 in" })).toThrow("Pinion is past the end of the shaft, reduce its offset.");
    });
});
