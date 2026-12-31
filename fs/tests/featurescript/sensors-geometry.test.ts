/** The sensors, built and measured as the electronics are, with their beams where they look from. */

import { expect, it } from "vitest";
import { SENSORS } from "../../../featurescripts/electronics/electronicTables.ts";
import { corners, testDevices, type Measured } from "./electronic-devices.ts";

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
    // Limelight-4.step
    limelight4: { low: [-40.05, -24.15, 0], high: [40.65, 24.05, 32.61], diameter: 5.105, holes: corners(36, 20) },
    // Limelight-3.step and Limelight-3G.step, and their drawings
    limelight3: { low: [-40.3, -24.6, 0], high: [40.9, 24.5, 29.46], diameter: 5.105, holes: corners(36, 20) },
    limelight3G: { low: [-40.05, -24.15, 0], high: [40.65, 24.05, 29.46], diameter: 5.105, holes: corners(36, 20) },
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
    thriftyCam: { low: [-30.48, -21.18, 0], high: [30.48, 21.18, 31.76], diameter: 4.039, holes: [[-25.4, -2.63], [25.4, -2.63]] },
    usbCamera38: { low: [-19, -19, -4.5], high: [19, 19, 19.1], diameter: 2.8, holes: corners(14, 14), height: 0.8 }
};

const built = testDevices("sensors", SENSORS, MEASURED);

const BEAMS = SENSORS.filter(({ role }) => role === "sensor");

it.each(BEAMS.map((device) => [device.name, device] as const))("%s has a mate connector on its beam", (_, device) => {
    const model = built(device.studio);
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
