/** Omni wheels, built by `buildRollerWheel` (rollerWheel.fs): REV's ION omni wheels, and AndyMark's. */

import type { WheelKind } from "./kind.ts";
import { rollerWheelFields, type RollerBore, type RollerWheel } from "./rollers.ts";

const MAX_SPLINE: RollerBore = { shape: "maxSpline" };
const BEARING: RollerBore = { shape: "round", across: 28.575 };

/** Two rows of rollers, `z` either side of the middle, the upper turned half a roller on from the lower. */
const rows = (radius: number, z: number, count: number) => [
    { radius, z: -z, count, angle: 0, tilt: 0 },
    { radius, z, count, angle: 180 / count, tilt: 0 }
];

/** AndyMark's 2 in dualie: rollers between posts round a hex tube, a model per bore. */
const dualie = (across: number, volume: number): RollerWheel => ({
    diameter: 49.99,
    width: 27.5,
    volume,
    roller: { radius: 6.75, endRadius: 4.1, half: 11.25, axleRadius: 1.5, axleHalf: 12.5 },
    rows: rows(18.25, 6.25, 4),
    hub: [[0, 13.75], [11, 13.75], [11, 0]],
    arm: { start: 11.75, end: 13.25, inner: 9, outer: 2.2, side: 5.2 },
    post: { inner: 9, outer: 19, side: 1.5 },
    bore: { shape: "hex", across }
});

const OMNIS: Record<string, RollerWheel> = {
    "rev/REV-21-2472": {
        diameter: 50.8,
        width: 25.4,
        volume: 32998.699,
        roller: { radius: 6.35, endRadius: 5.107, half: 7.85, axleRadius: 1, axleHalf: 9.5 },
        rows: rows(19.05, 6.35, 5),
        hub: [[0, 12.7], [12.2, 12.7], [12.2, 0]],
        arm: { start: 8.35, end: 10.35, inner: 15, outer: 2.4, side: 5 },
        bore: { shape: "hex", across: 12.7 }
    },
    "rev/REV-21-2473": {
        diameter: 76.2,
        width: 38.1,
        volume: 97620.12,
        roller: { radius: 9.525, endRadius: 7.66, half: 11.78, axleRadius: 1.5, axleHalf: 13.6 },
        rows: rows(28.575, 9.525, 5),
        hub: [[0, 18.256], [18.6, 18.256], [18.6, 0]],
        arm: { start: 12.3, end: 14.8, inner: 17.5, outer: 3.5, side: 6 },
        bore: MAX_SPLINE
    },
    "rev/REV-21-2474": {
        diameter: 101.6,
        width: 38.1,
        volume: 176956.586,
        roller: { radius: 9.525, endRadius: 7.793, half: 13.15, axleRadius: 1.5, axleHalf: 15.2 },
        rows: rows(41.275, 9.525, 6),
        hub: [[0, 18.256], [22.686, 18.256], [22.686, 12.925], [31, 12.925], [31, 0]],
        arm: { start: 13.65, end: 16.2, inner: 15.5, outer: 4.4, side: 6 },
        bore: MAX_SPLINE
    },
    "rev/REV-21-2475": {
        diameter: 127,
        width: 38.1,
        volume: 259816.216,
        roller: { radius: 9.525, endRadius: 7.932, half: 14.14, axleRadius: 1.5, axleHalf: 16.2 },
        rows: rows(53.975, 9.525, 7),
        hub: [[0, 18.256], [22.686, 18.256], [22.686, 12.925], [43.7, 12.925], [43.7, 0]],
        windows: { inner: 24, outer: 37.5, spoke: 8, count: 7, angle: 25.714 },
        arm: { start: 14.64, end: 17.64, inner: 17, outer: 4.2, side: 6 },
        bore: MAX_SPLINE
    },
    "rev/REV-21-2476": {
        diameter: 152.4,
        width: 38.1,
        volume: 334844.124,
        roller: { radius: 9.525, endRadius: 8.06, half: 14.87, axleRadius: 1.5, axleHalf: 17 },
        rows: rows(66.675, 9.525, 8),
        hub: [[0, 18.256], [22.686, 18.256], [22.686, 12.925], [56.4, 12.925], [56.4, 0]],
        windows: { inner: 24, outer: 48.5, spoke: 8, count: 8, angle: 22.5 },
        arm: { start: 15.37, end: 18.37, inner: 17.7, outer: 4, side: 6 },
        bore: MAX_SPLINE
    },
    "am/am-3951": dualie(12.752, 30753.511),
    "am/am-3952": dualie(9.524, 32315.362),
    "am/am-3902": dualie(14.016, 29779.641),
    "am/am-4044": dualie(5.004, 32671.996),
    "am/am-4967": {
        diameter: 75.616,
        width: 23.876,
        volume: 53254.9,
        roller: { radius: 9.36, endRadius: 8.2, half: 8.9, axleRadius: 1.5875, axleHalf: 10.7 },
        rows: [{ radius: 28.45, z: 0, count: 6, angle: 0, tilt: 0 }],
        hub: [[0, 11.938], [11.813, 11.938], [11.813, 6.35], [18.5, 6.35], [18.5, 0]],
        arm: { start: 9.4, end: 11.9, inner: 16, outer: 4.5, side: 6 },
        bore: { shape: "hex", across: 9.55 }
    },
    "am/am-4967a": {
        diameter: 76.2,
        width: 23.876,
        volume: 51573.8,
        roller: { radius: 9.525, endRadius: 8.2, half: 9, axleRadius: 1.5875, axleHalf: 10.8 },
        rows: [{ radius: 28.575, z: 0, count: 6, angle: 0, tilt: 0 }],
        hub: [[0, 11.938], [11.813, 11.938], [11.813, 6.35], [18.5, 6.35], [18.5, 0]],
        arm: { start: 9.5, end: 12, inner: 16, outer: 4.5, side: 6 },
        bore: { shape: "hex", across: 9.55 }
    },
    // The DuraOmni wheels, each roller profiled to the wheel's circle
    "am/am-3047": {
        diameter: 101.6,
        width: 50.8,
        volume: 207063.7,
        roller: { radius: 11.43, endRadius: 7.63, half: 19.29, axleRadius: 1.5875, axleHalf: 21.5 },
        rows: rows(39.37, 8.89, 4),
        hub: [[0, 25.4], [27.4, 25.4], [27.4, 0]],
        arm: { start: 19.8, end: 23.3, inner: 27.4, outer: 3, side: 6 },
        bore: BEARING
    },
    "am/am-3154": {
        diameter: 152.4,
        width: 50.8,
        volume: 350778.7,
        roller: { radius: 11.43, endRadius: 6.76, half: 26.25, axleRadius: 1.5875, axleHalf: 28.5 },
        rows: rows(64.77, 8.89, 5),
        hub: [[0, 25.4], [52.8, 25.4], [52.8, 0]],
        windows: { inner: 18, outer: 45, spoke: 7, count: 5, angle: 36 },
        arm: { start: 26.75, end: 30.2, inner: 24.8, outer: 3, side: 6 },
        bore: BEARING
    }
};

export const OMNI: WheelKind = {
    id: "omni",
    models: Object.keys(OMNIS),
    sizes: OMNIS,
    fields: (_, wheel) => rollerWheelFields(OMNIS[wheel.model]!),
    tolerance: 0.2
};
