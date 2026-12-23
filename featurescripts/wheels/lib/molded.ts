/**
 * AndyMark's molded wheels, built by `buildMoldedWheel` (moldedWheel.fs): the Plaction wheels and the 6 in SmoothGrip.
 * Lengths are in millimeters, measured once off each model. Both faces of a wheel are alike, and heights are from its
 * middle.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

/** What's cut evenly round the axis: `count` copies, the first `angle` degrees from X. */
interface Pattern {
    count: number;
    angle: number;
    /** Pockets in each face, down to this height. Without it, they're cut through. */
    floor?: number;
}

type Cut = Pattern &
    (
        | { shape: "window"; inner: number; outer: number; spoke: number; innerFillet: number; outerFillet: number; /** What it leaves round a screw on each spoke, `radius` from the axis. */ boss?: { radius: number; diameter: number } }
        | { shape: "slot"; inner: number; outer: number; slotWidth: number; innerFillet: number; outerFillet: number }
        | { shape: "round"; radius: number; diameter: number }
        /** Nut pockets, `turn` degrees from a corner pointing out. */
        | { shape: "hex"; radius: number; across: number; turn: number }
    );

interface MoldedWheel extends ModelSize {
    bore: number;
    /** The bearing's seat in each face. */
    bearing: { diameter: number; depth: number };
    hubDiameter: number;
    /** Its width past the hub, out to `faceDiameter`, or the rim. */
    faceWidth: number;
    faceDiameter?: number;
    rim?: { width: number; innerDiameter: number; chamfer: number };
    /** The groove its tread sits in. */
    groove?: { width: number; diameter: number };
    cuts: Cut[];
}

const screws = (diameter: number): Cut => ({ shape: "round", count: 6, angle: 0, radius: 23.812, diameter });
const nuts = (across: number, floor: number): Cut => ({ shape: "hex", count: 6, angle: 0, floor, radius: 23.812, across, turn: 30 });
const HUB_SLOTS: Cut = { shape: "slot", count: 6, angle: 30, inner: 17.39, outer: 28.076, slotWidth: 8.682, innerFillet: 2.167, outerFillet: 2.167 };

const WHEELS: Record<string, MoldedWheel> = {
    "doc/am-0144a": {
        diameter: 153.162,
        width: 34.925,
        bore: 24.384,
        bearing: { diameter: 28.574, depth: 6.349 },
        // Its windows cut it back to 48.7 between its bosses
        hubDiameter: 54.6,
        faceWidth: 26.798,
        faceDiameter: 115.822,
        rim: { width: 25.4, innerDiameter: 127.278, chamfer: 1.5 },
        cuts: [
            // The largest first: the wheel builds in a quarter of the time
            { shape: "window", count: 6, angle: 30, floor: 1.27, inner: 24.346, outer: 63.5, spoke: 3.41, innerFillet: 0, outerFillet: 0, boss: { radius: 23.812, diameter: 7.46 } },
            { shape: "window", count: 6, angle: 30, inner: 34.37, outer: 53.737, spoke: 22.602, innerFillet: 6.35, outerFillet: 6.35 },
            screws(3.988),
            { shape: "window", count: 12, angle: 15, floor: 1.27, inner: 16.676, outer: 22.218, spoke: 1.504, innerFillet: 0, outerFillet: 3.838 }
        ],
        volume: 216499.324
    },
    "doc/am-0198": {
        diameter: 98.044,
        width: 41.656,
        bore: 24.486,
        bearing: { diameter: 28.574, depth: 9.652 },
        hubDiameter: 63.602,
        faceWidth: 29.972,
        groove: { width: 22.86, diameter: 90.952 },
        cuts: [
            nuts(9.685, 14.478),
            HUB_SLOTS,
            { shape: "window", count: 6, angle: 30, inner: 32.375, outer: 41.539, spoke: 6.072, innerFillet: 3.439, outerFillet: 3.439 },
            screws(5.312)
        ],
        volume: 130734.248
    },
    "doc/am-0199": {
        diameter: 148.844,
        width: 39.116,
        bore: 24.464,
        bearing: { diameter: 28.552, depth: 6.35 },
        hubDiameter: 63.699,
        faceWidth: 28.966,
        groove: { width: 22.86, diameter: 141.775 },
        cuts: [
            nuts(9.729, 14.483),
            { shape: "round", count: 6, angle: 30, floor: 4.953, radius: 23.812, diameter: 7.433 },
            { shape: "window", count: 6, angle: 30, inner: 33.609, outer: 65.452, spoke: 7.712, innerFillet: 13.264, outerFillet: 13.38 },
            screws(5.389),
            { shape: "hex", count: 6, angle: 0, floor: 9.398, radius: 61.118, across: 9.374, turn: 30 },
            { shape: "round", count: 6, angle: 0, radius: 61.118, diameter: 5.288 }
        ],
        volume: 238063.832
    },
    "doc/am-0512": {
        diameter: 205.232,
        width: 41.656,
        bore: 25.4,
        bearing: { diameter: 28.574, depth: 9.652 },
        hubDiameter: 63.602,
        faceWidth: 29.972,
        groove: { width: 22.86, diameter: 198.141 },
        cuts: [
            nuts(9.685, 14.478),
            HUB_SLOTS,
            screws(5.314),
            // Before the windows, which brepkit can't cut these beside
            { shape: "hex", count: 6, angle: 0, floor: 8.636, radius: 92.456, across: 9.685, turn: 0 },
            { shape: "round", count: 6, angle: 0, radius: 92.456, diameter: 5.476 },
            { shape: "window", count: 6, angle: 30, floor: 2.032, inner: 32.377, outer: 95.639, spoke: 4.2, innerFillet: 9.153, outerFillet: 0, boss: { radius: 92.456, diameter: 14.72 } },
            { shape: "window", count: 6, angle: 30, inner: 36.853, outer: 90.909, spoke: 13.868, innerFillet: 4.678, outerFillet: 6.061 }
        ],
        volume: 240507.161
    }
};

const degrees = (value: number): string => `${number(value)} * degree`;

function shapeFields(cut: Cut): Record<string, string> {
    switch (cut.shape) {
        case "window":
            return { inner: mm(cut.inner), outer: mm(cut.outer), spoke: mm(cut.spoke), innerFillet: mm(cut.innerFillet), outerFillet: mm(cut.outerFillet), ...(cut.boss && { boss: fsFields({ radius: mm(cut.boss.radius), diameter: mm(cut.boss.diameter) }) }) };
        case "slot":
            return { inner: mm(cut.inner), outer: mm(cut.outer), slotWidth: mm(cut.slotWidth), innerFillet: mm(cut.innerFillet), outerFillet: mm(cut.outerFillet) };
        case "round":
            return { radius: mm(cut.radius), diameter: mm(cut.diameter) };
        case "hex":
            return { radius: mm(cut.radius), across: mm(cut.across), turn: degrees(cut.turn) };
    }
}

function cutFields(cut: Cut): string {
    return fsFields({
        shape: string(cut.shape),
        count: number(cut.count),
        angle: degrees(cut.angle),
        ...(cut.floor === undefined ? {} : { floor: mm(cut.floor) }),
        ...shapeFields(cut)
    });
}

export const MOLDED: WheelKind = {
    id: "molded",
    models: Object.keys(WHEELS),
    sizes: WHEELS,
    fields(_measured, { model }) {
        const wheel = WHEELS[model]!;
        const rim = wheel.rim ?? { width: wheel.faceWidth, innerDiameter: wheel.diameter, chamfer: 0 };
        return {
            diameter: mm(wheel.diameter),
            bearingDiameter: mm(wheel.bearing.diameter),
            bearingDepth: mm(wheel.bearing.depth),
            hubDiameter: mm(wheel.hubDiameter),
            faceWidth: mm(wheel.faceWidth),
            faceDiameter: mm(wheel.faceDiameter ?? wheel.diameter),
            rimWidth: mm(rim.width),
            rimInnerDiameter: mm(rim.innerDiameter),
            chamfer: mm(rim.chamfer),
            ...(wheel.groove && { groove: fsFields({ width: mm(wheel.groove.width), diameter: mm(wheel.groove.diameter) }) }),
            bore: fsFields({ shape: string("round"), across: mm(wheel.bore) }),
            cuts: "[" + wheel.cuts.map(cutFields).join(", ") + "]"
        };
    },
    tolerance: 0.015
};
