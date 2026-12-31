/**
 * The electronics, built offline as `fs render` builds them (on brepkit): each device is one solid, the size of its
 * vendor's STEP file or drawing, with its mounting holes where they are, and its vendor's part number and weight.
 */

import { beforeAll, expect, it } from "vitest";
import { CONTROL_DEVICES, SENSORS, STUDIOS } from "../../../featurescripts/electronics/electronicTables.ts";
import * as SENSOR_SET from "../../../featurescripts/electronics/sensorTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import { toPlain, type GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const DEVICES = [...CONTROL_DEVICES, ...SENSORS];
const BUILT = new Map<string, GeometryModel>();

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    for (const set of ["electronics", "sensors"]) {
        for (const ref of await partSetStudios(config, set)) {
            BUILT.set(ref.studio.name, build(evaluator, ref, configuration(ref.studio, {})));
        }
    }
}, 180_000);

const corners = (x: number, y: number): [number, number][] => [
    [-x, -y],
    [x, -y],
    [-x, y],
    [x, y]
];

interface Measured {
    low: number[];
    high: number[];
    diameter?: number;
    holes?: [number, number][];
    /** Where along its holes to look, 2 mm up unless they're counterbored there. */
    height?: number;
    /** Whether its holes are slots, which open toward its middle. */
    isSlotted?: boolean;
    /** Where a sensor looks from, and which way. */
    beam?: { from: number[]; along: number[] };
}

const UP = [0, 0, 1];

const breakBeam = (top: number): Measured => ({
    low: [-10, -5, 0],
    high: [10, 5, top],
    diameter: 2.4,
    holes: [[-5, 0]],
    beam: { from: [5, 0, top], along: UP }
});

/** In mm: each device's lowest and highest corners, and its mounting holes' diameter and centers. */
const MEASURED: Record<string, Measured> = {
    // roboRIO-2.0.step
    roboRio: { low: [-73.08, -71.59, 0], high: [73.08, 71.59, 34.71] },
    // CANivore.STEP, with its terminals' levers
    canivore: { low: [-19.69, -28.16, 0], high: [19.69, 27.56, 19.3], diameter: 3.26, holes: [[-11.43, -20.32], [11.43, 20.32]], height: 10 },
    // Limelight-4.step
    limelight4: { low: [-40.05, -24.15, 0], high: [40.65, 24.05, 32.61], diameter: 5.105, holes: corners(36, 20) },
    // Limelight-3.step and Limelight-3G.step, and their drawings
    limelight3: { low: [-40.3, -24.6, 0], high: [40.9, 24.5, 29.46], diameter: 5.105, holes: corners(36, 20) },
    limelight3G: { low: [-40.05, -24.15, 0], high: [40.65, 24.05, 29.46], diameter: 5.105, holes: corners(36, 20) },
    // CTRE's guide gives its size. Its holes are FRCDesignLib's.
    voltageRegulatorModule: { low: [-28.194, -25.781, 0], high: [28.194, 25.781, 19.91], diameter: 3.81, holes: corners(23.876, 21.463), height: 10 },
    // FRCDesignLib's CAD
    powerDistributionPanel: { low: [-118, -53.34, 0], high: [117.4, 53.34, 36.58], diameter: 5.004, holes: corners(111.125, 45.97) },
    andyMarkPowerDistribution: { low: [-128.7, -51.04, 0], high: [110.7, 51.04, 39.88], diameter: 5.14, holes: corners(101.6, 44.45) },
    candle: { low: [-38.1, -12.7, -10.8], high: [38.1, 12.7, 11.7], diameter: 4.88, holes: [[-31.75, 0], [31.75, 0]], height: -5 },
    vortexSoloAdapter: { low: [-30, -25.4, 0], high: [41.56, 25.4, 28.26] },
    // SYSTEMCORE_SIMPLIFIED_STEP.step
    systemCore: { low: [-67.75, -35.75, 0], high: [67.75, 35.75, 28.62], diameter: 4.5, holes: corners(64, 32) },
    // REV-11-1850.STEP. Its levers' edges are drawn straight, so they stop 0.4 mm short of its bowed ones.
    powerDistributionHub: { low: [-55.96, -114.41, 0], high: [55.96, 112.71, 39.75], diameter: 5, holes: corners(50.8, 107.95) },
    // REV-11-1956.STEP, its levers likewise
    miniPowerModule: { low: [-23.81, -43.26, 0], high: [23.81, 42.86, 29.52], diameter: 5, holes: corners(19.05, 38.1) },
    // REV-11-2158.STEP, without its data port's plug
    sparkMax: { low: [-40.62, -17.25, 0], high: [40.62, 17.25, 25] },
    // ES17-12.pdf
    battery: { low: [-90.5, -38, 0], high: [90.5, 38, 167] },
    // Anderson's SB50 datasheet: 1.89 by 1.38 by 0.63 in, with its ribs and its wires' ends
    batteryConnector: { low: [-18.4, -24, 0], high: [18.4, 28, 15.9], diameter: 3.7, holes: [[0, -1.5], [0, 17.6]] },
    // bussmann-series-180.pdf, its trip button above the 1.44 in it gives for its cover
    mainBreaker: { low: [-24.13, -36.71, 0], high: [24.13, 36.71, 41.5], diameter: 6.86, holes: [[-13.34, 28.32], [13.34, -28.32]] },
    // Citrus Circuits' CAD, with its levers
    // SR-CAN-DIRECT-02.step and SR-CAN-INJECT-02.step, turned end for end
    cannectDirect: { low: [-35.25, -16.25, 0], high: [35.25, 16.25, 18.9], diameter: 5.08, holes: corners(25.4, 12.7) },
    cannectInject: { low: [-18.25, -16.25, 0], high: [18.25, 16.25, 18.9], diameter: 5.08, holes: [[0, -12.7], [0, 12.7]] },
    terminalBlock: { low: [-34, -18.55, -1.9], high: [34, 18.55, 18.87], diameter: 3.5, holes: corners(30.5, 14.5), height: 0.8 },
    // VH-109-DR.pdf, with its power connector
    radio: { low: [-57.57, -27, 0], high: [59.67, 27, 30] },
    // werma-206-x00-00.pdf
    signalLight: { low: [-28.5, -28.5, -34], high: [28.5, 28.5, 53] },
    // CTRE's CANrange guide: 1.36 by 1.45 by 0.71 in, its #4 holes 1 in apart
    canRange: {
        low: [-17.27, -19.56, 0],
        high: [17.27, 17.27, 18.03],
        diameter: 3.302,
        holes: [[-12.7, 0], [12.7, 0]],
        height: 9,
        beam: { from: [0, 0, 16.634], along: UP }
    },
    // LaserCAN-Major-Dimensions.pdf, its height assumed
    laserCan: {
        low: [-12.5, -12.5, 0],
        high: [12.5, 12.5, 3.35],
        diameter: 3.2,
        holes: [[-9, 9], [9, -9]],
        height: 0.8,
        beam: { from: [0, 0, 3.2], along: UP }
    },
    // AndyMark's specifications: 2 by 0.745 by 0.51 in, its #10 holes 1.5 in apart
    andyMarkLidar: {
        low: [-25.4, -9.46, 0],
        high: [25.4, 9.46, 12.98],
        diameter: 5.105,
        holes: [[-19.05, 0], [19.05, 0]],
        height: 1,
        beam: { from: [2.3, 0, 12.954], along: UP }
    },
    // sen36005_drawing.pdf, with the end of its cable's sleeve
    timeOfFlight: {
        low: [-27.77, -8.945, 0],
        high: [27.77, 7.945, 9.93],
        diameter: 3.3,
        holes: [[-24.595, 0], [24.595, 0]],
        beam: { from: [0, 0, 9.91], along: UP }
    },
    // REV-31-1505's product page
    revDistanceSensor: {
        low: [-19.7, -7.5, 0],
        high: [19.7, 7.5, 16.53],
        diameter: 3.6,
        holes: [[-16, 0], [16, 0]],
        beam: { from: [2, 0, 16.5], along: UP }
    },
    // REV's Color Sensor V3 drawing
    colorSensor: {
        low: [-20.75, -7.5, 0],
        high: [20.75, 7.5, 16.83],
        diameter: 3.6,
        holes: [[-16, 0], [16, 0]],
        beam: { from: [-2.45, -1.1, 16.8], along: UP }
    },
    // Banner's 213155: 12.4 by 22 by 8 mm, with its light and its cable's sleeve
    retroreflectiveSensor: {
        low: [-6.2, -14.5, 0],
        high: [6.23, 12.1, 8],
        diameter: 3,
        holes: [[2.8, -7.6], [2.8, 7.4]],
        beam: { from: [6.2, -2.5, 4], along: [1, 0, 0] }
    },
    // Banner's 127816: 20 by 32 by 12 mm, with its controls
    diffuseSensor: {
        low: [-10, -16, 0],
        high: [10.03, 17.8, 12],
        diameter: 2.5,
        holes: [[6.7, -12.7], [6.7, 12.7]],
        beam: { from: [10, 0.55, 6], along: [1, 0, 0] }
    },
    // Adafruit's 2167diagram.jpg, how far their lights stand out assumed
    breakBeamEmitter5: breakBeam(12.5),
    breakBeamReceiver5: breakBeam(12.5),
    breakBeamEmitter3: breakBeam(11.5),
    breakBeamReceiver3: breakBeam(11.5),
    // REV-11-1271-DR.pdf, its ears' slots 2 in apart
    throughBoreEncoder: {
        low: [-24.88, -36.15, 0],
        high: [24.88, 21.15, 15.3],
        diameter: 5,
        holes: [[19.73, 16], [-19.73, -16]],
        isSlotted: true
    },
    // Web-WCP-1655.pdf
    wcpThroughBoreEncoder: {
        low: [-12.7, -12.7, 0],
        high: [46.03, 12.7, 15.875],
        diameter: 4.978,
        holes: [[25.4, 0]],
        height: 7
    },
    // CTRE's Pigeon 2.0 guide, with its wires' sleeves
    pigeon: {
        low: [-22.48, -22.48, 0],
        high: [22.48, 24.6, 12.95],
        diameter: 3.264,
        holes: [[-14.478, 14.478], [14.478, -14.478]]
    },
    // WCP-1692.step, with its mounting plate
    talonFxs: {
        low: [-57.15, -18.16, 0],
        high: [57.15, 18.16, 27.15],
        diameter: 5.334,
        holes: [[-50.8, 0], [50.8, 0]]
    },
    // WCP-1484.step
    canCoder: {
        low: [-10.87, -18.6, 0],
        high: [10.87, 10.27, 13.54],
        diameter: 2.642,
        holes: [[-6.452, -3.713], [6.452, 3.713]]
    },
    // REV-31-1462.pdf
    magneticLimitSwitch: { low: [-20.75, -7.5, 0], high: [20.75, 7.5, 17.02], diameter: 3.4, holes: [[-16, 0], [16, 0]] },
    limitSwitchMagnet: { low: [-11.3, -4.55, 0], high: [11.3, 4.55, 6.15], diameter: 3.4, holes: [[-8, 0], [8, 0]], height: 1 },
    // Their sizes in WCP's store
    encoderMagnetLong: { low: [-3.175, -3.175, 0], high: [3.175, 3.175, 12.7] },
    encoderMagnetFlat: { low: [-3, -3, 0], high: [3, 3, 2.5] },
    encoderMagnetRing: { low: [-6.35, -6.35, 0], high: [6.35, 6.35, 5] },
    // FRCDesignLib's CAD
    pneumaticHub: { low: [-55.56, -23.81, 0], high: [55.56, 23.81, 18.6] },
    orangePi5: { low: [-50, -33.9, -3.2], high: [52.05, 30.9, 17], diameter: 3, holes: corners(47, 27.9), height: 0.6 },
    // Its HDMI port stands out
    orangePi5Case: { low: [-69.65, -35.5, 0], high: [69.65, 34.75, 31.1], diameter: 5.33, holes: corners(63.5, 25.4) },
    zincV: { low: [-36.5, -9, -1.85], high: [33.35, 9, 10.15], diameter: 3.2, holes: [[-19.05, 0], [19.05, 0]], height: 0.8 },
    mitoCandria: {
        low: [-67.6, -29.9, 0],
        high: [65.73, 29.9, 31],
        diameter: 4.039,
        holes: [[-33.98, -8.22], [42.22, -8.22], [-33.98, 17.18], [42.22, 17.18]]
    },
    brainboxesSwitch: { low: [-58.8, -50.5, 0], high: [48.35, 50.5, 26.9], diameter: 4, holes: corners(14.7, 44.5), height: 1 },
    tpLinkSwitch: { low: [-51.75, -34.75, 0], high: [51.75, 34.75, 22] },
    thriftyCam: { low: [-30.48, -21.18, 0], high: [30.48, 21.18, 31.76], diameter: 4.039, holes: [[-25.4, -2.63], [25.4, -2.63]] },
    usbCamera38: { low: [-19, -19, -4.5], high: [19, 19, 19.1], diameter: 2.8, holes: corners(14, 14), height: 0.8 }
};

it("measures every device", () => {
    expect([...BUILT.keys()].sort()).toEqual(Object.keys(MEASURED).sort());
    expect(Object.keys({ ...STUDIOS, ...SENSOR_SET.STUDIOS }).sort()).toEqual(Object.keys(MEASURED).sort());
});

it.each(DEVICES.map((device) => [device.name, device] as const))("%s is one solid with its size, holes and properties", (_, device) => {
    const model = BUILT.get(device.studio)!;
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const solid = parts[0]!.shape!.solid!;
    expect(model.solids.pieces(solid)).toHaveLength(1);

    const { low, high, diameter, holes = [], height = 2, isSlotted } = MEASURED[device.studio]!;
    const [lo, hi] = model.solids.bounds([solid]);
    [0, 1, 2].forEach((axis) => {
        expect(lo[axis]! * 1000).toBeCloseTo(low[axis]!, 1);
        expect(hi[axis]! * 1000).toBeCloseTo(high[axis]!, 1);
    });
    for (const [x, y] of holes) {
        // Open at its middle, and solid just past its edge
        const at = (offset: number): [number, number, number] => [(x + offset) / 1000, y / 1000, height / 1000];
        expect(model.solids.holds(solid, at(diameter! / 2 - 0.05), 1e-7), `${x}, ${y}`).toBe(false);
        expect(model.solids.holds(solid, at(0), 1e-7), `${x}, ${y}`).toBe(false);
        expect(model.solids.holds(solid, at(-diameter! / 2 + 0.05), 1e-7), `${x}, ${y}`).toBe(false);
        const past = diameter! / 2 + 0.05;
        for (const offset of isSlotted ? [Math.sign(x) * past] : [past, -past]) {
            expect(model.solids.holds(solid, at(offset), 1e-7), `${x}, ${y}`).toBe(true);
        }
    }

    const property = (key: string) => {
        const value = parts[0]!.properties.get(key);
        return value === undefined ? undefined : toPlain(value);
    };
    expect(property("NAME")).toBe(device.name);
    expect(property("PART_NUMBER")).toBe(device.partNumber);
    expect(property("MASS_OVERRIDE")).toBeCloseTo(device.mass, 6);
});

const BEAMS = SENSORS.filter(({ role }) => role === "sensor");

it.each(BEAMS.map((device) => [device.name, device] as const))("%s has a mate connector on its beam", (_, device) => {
    const model = BUILT.get(device.studio)!;
    const { from, along } = MEASURED[device.studio]!.beam!;
    const connectors = model.mateConnectors().filter(({ createdBy }) => createdBy.at(-1) === "beam");
    expect(connectors).toHaveLength(1);
    const [origin, , z] = connectors[0]!.coordSystem!;
    [0, 1, 2].forEach((axis) => {
        expect(origin[axis]! * 1000).toBeCloseTo(from[axis]!, 3);
        expect(z[axis]!).toBeCloseTo(along[axis]!, 6);
    });

    // Its window is on its surface, with nothing of its own in front of it
    const solid = model.parts()[0]!.shape!.solid!;
    const ahead = (distance: number) => from.map((value, axis) => (value + along[axis]! * distance) / 1000) as [number, number, number];
    expect(model.solids.holds(solid, ahead(-0.2), 1e-7)).toBe(true);
    for (const distance of [0.1, 1, 5, 50]) expect(model.solids.holds(solid, ahead(distance), 1e-7)).toBe(false);

    expect(device.beam).toMatchObject({ from, along });
});

it("pairs each break beam's halves", () => {
    for (const partNumber of ["2167", "2168"]) {
        const halves = SENSORS.filter((device) => device.partNumber === partNumber);
        expect(halves.map(({ beam }) => beam!.facing)).toEqual(["receiver", "emitter"]);
        expect(halves[0]!.beam!.rangeMm).toBe(halves[1]!.beam!.rangeMm);
    }
});

it.each(DEVICES.filter(({ holes }) => holes).map((device) => [device.name, device] as const))("%s has its mounting holes marked", (_, device) => {
    const { diameter, holes } = MEASURED[device.studio]!;
    const marked = BUILT.get(device.studio)!
        .attributes.map(({ value }) => toPlain(value) as Record<string, unknown> | undefined)
        .filter((attribute) => typeof attribute === "object" && "holeDiameter" in attribute);
    expect(marked).toHaveLength(holes!.length);
    for (const hole of marked) expect((hole!.holeDiameter as number) * 1000).toBeCloseTo(diameter!, 2);
});
