/**
 * Mecanum and vectored intake wheels, built by `buildRollerWheel` (rollerWheel.fs): AndyMark's HD, SR and MK mecanum
 * wheels, and AndyMark's, The Thrifty Bot's and WCP's vectored intake wheels.
 */

import type { WheelKind } from "./kind.ts";
import { rollerWheelFields, type RollerWheel } from "./rollers.ts";

/** How a hand's rollers lean. AndyMark's and WCP's left hands lean one way, and The Thrifty Bot's the other. */
const LEFT = 45;
const RIGHT = -45;

type Hand = (tilt: number) => RollerWheel;

const row = (radius: number, count: number, tilt: number) => [{ radius, z: 0, count, angle: 0, tilt }];

/** AndyMark's 4 in HD mecanum wheel: a molded hub between steel plates. Its bores' models differ in width too. */
const hd4 =
    (across: number, width: number, volume: number): Hand =>
    (tilt) => ({
        diameter: 101.6,
        width,
        volume,
        roller: { radius: 9.525, endRadius: 6.85, half: 22.225, axleRadius: 2.381, axleHalf: 26.5 },
        rows: row(41.275, 9, tilt),
        hub: [[0, width / 2], [27.78, width / 2], [27.78, 0]],
        windows: { inner: 13, outer: 24.5, spoke: 4, count: 6, angle: 30 },
        bore: { shape: "hex", across },
        plate: { inner: 25.52, outer: 46.5, bottom: 21.285, top: 23.571 },
        arm: { start: 22.6, end: 24.886, inner: 8, outer: 3.9 }
    });

/** AndyMark's 6 in SR mecanum wheel: two dished steel plates back to back, round a bearing. */
const sr6: Hand = (tilt) => ({
    diameter: 151.777,
    width: 52.388,
    volume: 312861.387,
    roller: { radius: 9.74, endRadius: 8.03, half: 21.59, axleRadius: 2.363, axleHalf: 29 },
    rows: row(66.144, 15, tilt),
    hub: [[0, 3.175], [28.2, 3.175], [44, 24.6], [53, 24.6], [53, 20.6], [46.5, 20.6], [31.5, 0]],
    bore: { shape: "round", across: 28.575 },
    // As far out as its rivets' heads, which are left out
    plate: { inner: 42.88, outer: 70.39, bottom: 23.019, top: 26.194 },
    arm: { start: 22.1, end: 25.275, inner: 11.3, outer: 3.7 }
});

/** AndyMark's 8 in MK mecanum wheel: a molded hub between steel plates, round a bearing. */
const mk8: Hand = (tilt) => ({
    diameter: 203.2,
    width: 88.9,
    volume: 1096126.483,
    roller: { radius: 15.875, endRadius: 12.28, half: 36.83, axleRadius: 3.226, axleHalf: 44 },
    rows: row(85.725, 12, tilt),
    hub: [[0, 44.45], [25.1, 44.45], [25.1, 37.2], [52, 37.2], [52, 0]],
    windows: { inner: 27, outer: 45.3, spoke: 8, count: 6, angle: 30 },
    bore: { shape: "round", across: 28.575 },
    plate: { inner: 50.8, outer: 87.51, bottom: 35.53, top: 38.855 },
    arm: { start: 38.1, end: 41.275, inner: 19.05, outer: 7.5 }
});

/** AndyMark's 2.25 in HD vectored intake wheel: a molded hub between steel plates. */
const hd225: Hand = (tilt) => ({
    diameter: 57.15,
    width: 44.45,
    volume: 54694.917,
    roller: { radius: 7.938, endRadius: 4.45, half: 18.542, axleRadius: 1.13, axleHalf: 22 },
    rows: row(20.6375, 6, tilt),
    hub: [[0, 22.225], [9.4, 22.225], [9.4, 18.5], [11.05, 18.5], [11.05, 0]],
    bore: { shape: "hex", across: 12.827 },
    plate: { inner: 10.2, outer: 22.46, bottom: 17.383, top: 19.669 },
    arm: { start: 19.05, end: 21.336, inner: 6, outer: 2.9 }
});

/** The Thrifty Bot's 2 in vectored intake wheel: a molded hub. */
const ttb2: Hand = (tilt) => ({
    diameter: 51.611,
    width: 22.451,
    volume: 32356.33,
    roller: { radius: 6.35, endRadius: 4.763, half: 11.113, chamfer: 1.588, axleRadius: 1.524, axleHalf: 12.6 },
    rows: row(19.05, 6, tilt),
    hub: [[0, 11.113], [12, 11.113], [12, 0]],
    arm: { start: 11.5, end: 13.2, inner: 15.5, outer: 2.4, side: 2.3 },
    bore: { shape: "hex", across: 12.776 }
});

/** WCP's 2 in vectored intake wheel: a molded hub. */
const wcp2: Hand = (tilt) => ({
    diameter: 52.733,
    width: 25.4,
    volume: 29593.032,
    roller: { radius: 6.35, endRadius: 4.763, half: 12.7, chamfer: 1.588, axleRadius: 2.381, axleHalf: 13.8 },
    rows: row(19.05, 6, tilt),
    hub: [[0, 12.7], [12.2, 12.7], [12.2, 0]],
    arm: { start: 13, end: 14.6, inner: 16, outer: 2.7, side: 2.9 },
    bore: { shape: "hex", across: 12.776 }
});

const HALF_INCH_4 = hd4(12.7, 48.73, 186240.335);
const THREE_EIGHTHS_4 = hd4(9.525, 49.174, 196702.792);

const MECANUMS: Record<string, RollerWheel> = {
    "am/am-3918L": HALF_INCH_4(LEFT),
    "am/am-3918R": HALF_INCH_4(RIGHT),
    "am/am-4763L": THREE_EIGHTHS_4(LEFT),
    "am/am-4763R": THREE_EIGHTHS_4(RIGHT),
    "am/am-3479L": sr6(LEFT),
    "am/am-3479R": sr6(RIGHT),
    "am/am-3340L": mk8(LEFT),
    "am/am-3340R": mk8(RIGHT),
    "am/am-4418L": hd225(LEFT),
    "am/am-4418R": hd225(RIGHT),
    "ttb/TTB-0010-LH": ttb2(RIGHT),
    "ttb/TTB-0010-RH": ttb2(LEFT),
    "wcp/WCP-0353": wcp2(LEFT),
    "wcp/WCP-0354": wcp2(RIGHT)
};

export const MECANUM: WheelKind = {
    id: "mecanum",
    models: Object.keys(MECANUMS),
    sizes: MECANUMS,
    fields: (_, wheel) => rollerWheelFields(MECANUMS[wheel.model]!),
    tolerance: 0.4
};
