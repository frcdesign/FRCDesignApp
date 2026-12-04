/**
 * Mecanum and vectored intake wheels, built by `buildMecanumWheel` (mecanumWheel.fs) as `lib/rollers.ts` measures them:
 * AndyMark's HD, SR and MK mecanum wheels, and AndyMark's, The Thrifty Bot's and WCP's vectored intake wheels.
 */

import type { WheelKind } from "./kind.ts";
import { rollerWheelFields, type RollerLayout } from "./rollers.ts";

/**
 * Wheels built as the mirror of their other hand: OpenCascade crashed or failed measuring AndyMark's, and The Thrifty
 * Bot's and WCP's hands are one model mirrored.
 */
const MIRRORS: Record<string, string> = {
    "am/am-3918R": "am/am-3918L",
    "am/am-4763L": "am/am-4763R",
    "am/am-3340R": "am/am-3340L",
    "ttb/TTB-0010-RH": "ttb/TTB-0010-LH",
    "wcp/WCP-0354": "wcp/WCP-0353"
};

/**
 * Wheels whose reductions hold rollers and hub together, read off their sections. Each roller is fitted to its model's
 * outline.
 */
const LAYOUTS: Record<string, RollerLayout> = {
    // 6 rollers between a hub and side plates reaching past their pins
    "ttb/TTB-0010-LH": {
        roller: { radius: 6.5, endRadius: 5.75, half: 10, axleRadius: 1.5, axleHalf: 13.5 },
        rows: [{ radius: 19.305, z: 0, count: 6, angle: 30, tilt: -45 }],
        hub: [
            { radius: 22, top: 7.94 },
            { radius: 25.6, top: 8.33 },
            { radius: 14.9, top: 11.225 }
        ]
    },
    // 6 rollers round a core, on pins through two side plates each side
    "wcp/WCP-0353": {
        roller: { radius: 6.5, endRadius: 5.25, half: 11, axleRadius: 1.5, axleHalf: 14.5 },
        rows: [{ radius: 19.87, z: 0, count: 6, angle: 33, tilt: 45 }],
        hub: [
            { radius: 9.5, top: 5.25 },
            { radius: 26.35, top: 5.8 },
            { radius: 13, top: 8.8 },
            { radius: 25.9, top: 9.8 },
            { radius: 14.5, top: 12.7 }
        ]
    }
};

export const MECANUM: WheelKind = {
    id: "mecanum",
    models: [
        "am/am-3918L",
        "am/am-4763R",
        "am/am-3479L",
        "am/am-3479R",
        "am/am-4418L",
        "am/am-4418R",
        "am/am-3340L",
        ...Object.keys(LAYOUTS),
        ...Object.keys(MIRRORS)
    ],
    mirrors: MIRRORS,
    fields: (measured, wheel) =>
        rollerWheelFields(measured, wheel, { mirrored: wheel.model in MIRRORS, layout: LAYOUTS[MIRRORS[wheel.model] ?? wheel.model] }),
    // The SR wheels are 4–5% over: their bands holding axles are as light as windows make them
    tolerance: 0.06
};
