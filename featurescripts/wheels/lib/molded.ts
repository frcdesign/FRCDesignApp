/**
 * AndyMark's molded wheels, built by `buildMoldedWheel` (moldedWheel.fs): the HiGrip, SmoothGrip and Plaction wheels,
 * the Plaction ones bare or with a tread. Lengths are in millimeters, measured once off each model. Both faces of a
 * wheel are alike, and heights are from its middle.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import { screwField, type Screw } from "./common.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

/** What's cut evenly round the axis: `count` copies, the first `angle` degrees from X. */
interface Pattern {
    count: number;
    angle: number;
    /** Pockets in each face, down to this height. Without it, they're cut through. */
    floor?: number;
}

export type Cut = Pattern &
    (
        | { shape: "window"; inner: number; outer: number; spoke: number; innerFillet: number; outerFillet: number; /** What it leaves round a screw on each spoke, `radius` from the axis. */ boss?: { radius: number; diameter: number } }
        | { shape: "slot"; inner: number; outer: number; slotWidth: number; innerFillet: number; outerFillet: number }
        | { shape: "round"; radius: number; diameter: number; screw?: Screw }
        /** Nut pockets, `turn` degrees from a corner pointing out. */
        | { shape: "hex"; radius: number; across: number; turn: number }
    );

/** Grooves straight across a tread, down to `floorDiameter`. */
interface Grooves {
    count: number;
    angle: number;
    width: number;
    floorDiameter: number;
}

interface MoldedWheel extends ModelSize {
    bore: number;
    /** The bearing's seat in each face. */
    bearing: { diameter: number; depth: number };
    hubDiameter: number;
    /** Its width past the hub, out to `faceDiameter`, or the rim. */
    faceWidth: number;
    faceDiameter?: number;
    /** Where its spokes are thinnest, between its face and its rim. */
    waist?: { diameter: number; width: number };
    rim?: { width: number; innerDiameter: number; chamfer: number };
    /** Its rim's diameter at its faces, where it's crowned. */
    edgeDiameter?: number;
    /** The groove its tread sits in. */
    groove?: { width: number; diameter: number };
    /** A tread standing proud of a rim `rimDiameter` across, plain or grooved. */
    tread?: { width: number; rimDiameter: number; grooves?: Grooves };
    cuts: Cut[];
}

const screws = (diameter: number, screw: Screw): Cut => ({ shape: "round", count: 6, angle: 0, radius: 23.812, diameter, screw });
const nuts = (across: number, floor: number): Cut => ({ shape: "hex", count: 6, angle: 0, floor, radius: 23.812, across, turn: 30 });
const HUB_SLOTS: Cut = { shape: "slot", count: 6, angle: 30, inner: 17.39, outer: 28.076, slotWidth: 8.682, innerFillet: 2.167, outerFillet: 2.167 };

type Hub = Omit<MoldedWheel, "volume"> & Required<Pick<MoldedWheel, "groove">>;

/**
 * A Plaction wheel with a tread as wide as its groove. The tread's own pattern is evened out to straight grooves of the
 * same volume. `gaps` is the volume the model leaves empty under its tread, which is built solid.
 */
function treaded(hub: Hub, diameter: number, volume: number, gaps: number, grooves?: Grooves): MoldedWheel {
    const { groove, ...rest } = hub;
    return { ...rest, diameter, tread: { width: groove.width, rimDiameter: hub.diameter, grooves }, volume: volume + gaps };
}

const PLACTION_4: Hub = {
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
        screws(5.312, "clearance")
    ]
};

// The 6 in and 8 in ones' outer ring of holes has the screws that join their halves
const PLACTION_6: Hub = {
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
        screws(5.389, "clearance"),
        { shape: "hex", count: 6, angle: 0, floor: 9.398, radius: 61.118, across: 9.374, turn: 30 },
        { shape: "round", count: 6, angle: 0, radius: 61.118, diameter: 5.288 }
    ]
};

const PLACTION_8: Hub = {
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
        screws(5.314, "clearance"),
        // Before the windows, which brepkit can't cut these beside
        { shape: "hex", count: 6, angle: 0, floor: 8.636, radius: 92.456, across: 9.685, turn: 0 },
        { shape: "round", count: 6, angle: 0, radius: 92.456, diameter: 5.476 },
        { shape: "window", count: 6, angle: 30, floor: 2.032, inner: 32.377, outer: 95.639, spoke: 4.2, innerFillet: 9.153, outerFillet: 0, boss: { radius: 92.456, diameter: 14.72 } },
        { shape: "window", count: 6, angle: 30, inner: 36.853, outer: 90.909, spoke: 13.868, innerFillet: 4.678, outerFillet: 6.061 }
    ]
};

const WHEELS: Record<string, MoldedWheel> = {
    "doc/am-2256": {
        diameter: 101.6,
        width: 34.925,
        bore: 24.384,
        bearing: { diameter: 28.574, depth: 6.985 },
        hubDiameter: 56.54,
        faceWidth: 25.4,
        tread: { width: 25.4, rimDiameter: 90, grooves: { count: 22, angle: 13.636, width: 6.11, floorDiameter: 92.6 } },
        cuts: [
            { shape: "window", count: 6, angle: 30, floor: 1.588, inner: 25.2, outer: 38.1, spoke: 3.46, innerFillet: 0, outerFillet: 0, boss: { radius: 23.812, diameter: 9.44 } },
            screws(3.988, "10_24"),
            { shape: "window", count: 6, angle: 30, floor: 1.588, inner: 17.3, outer: 22.4, spoke: 3, innerFillet: 0, outerFillet: 0, boss: { radius: 23.812, diameter: 9.24 } }
        ],
        volume: 124254.083
    },
    "doc/am-0940b": {
        diameter: 152.4,
        width: 34.925,
        bore: 24.384,
        bearing: { diameter: 28.574, depth: 6.35 },
        hubDiameter: 55,
        faceWidth: 26.798,
        faceDiameter: 115.822,
        rim: { width: 25.4, innerDiameter: 127.278, chamfer: 0 },
        tread: { width: 25.4, rimDiameter: 144, grooves: { count: 36, angle: 0, width: 5.33, floorDiameter: 146.1 } },
        cuts: [
            { shape: "window", count: 6, angle: 30, floor: 1.27, inner: 24.5, outer: 63.5, spoke: 3.2, innerFillet: 0, outerFillet: 0, boss: { radius: 23.812, diameter: 7.9 } },
            { shape: "window", count: 6, angle: 30, inner: 34.37, outer: 53.737, spoke: 22.602, innerFillet: 6.35, outerFillet: 6.35 },
            screws(3.988, "10_24"),
            { shape: "window", count: 12, angle: 15, floor: 1.27, inner: 16.6, outer: 22.3, spoke: 1.504, innerFillet: 0, outerFillet: 3.838 }
        ],
        volume: 194884.335
    },
    "doc/am-0420": {
        diameter: 204.346,
        width: 38.1,
        bore: 24.384,
        bearing: { diameter: 28.574, depth: 7.937 },
        hubDiameter: 56.9,
        faceWidth: 25.4,
        faceDiameter: 89.2,
        waist: { diameter: 163, width: 11 },
        rim: { width: 25.4, innerDiameter: 178, chamfer: 1.05 },
        edgeDiameter: 201.886,
        cuts: [
            { shape: "window", count: 6, angle: 30, floor: 1.57, inner: 25.75, outer: 88.9, spoke: 3.1, innerFillet: 0, outerFillet: 6.7, boss: { radius: 23.812, diameter: 10.62 } },
            { shape: "window", count: 6, angle: 30, inner: 28.57, outer: 81.28, spoke: 12.7, innerFillet: 6.35, outerFillet: 7.6 },
            screws(3.8, "10_24"),
            { shape: "window", count: 6, angle: 30, floor: 1.57, inner: 17.8, outer: 21.9, spoke: 4.33, innerFillet: 0, outerFillet: 0, boss: { radius: 23.812, diameter: 10.42 } }
        ],
        volume: 286655.335
    },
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
            screws(3.988, "10_24"),
            { shape: "window", count: 12, angle: 15, floor: 1.27, inner: 16.676, outer: 22.218, spoke: 1.504, innerFillet: 0, outerFillet: 3.838 }
        ],
        volume: 216499.324
    },
    "doc/am-0198": { ...PLACTION_4, volume: 130734.248 },
    "doc/am-0199": { ...PLACTION_6, volume: 238063.832 },
    "doc/am-0512": { ...PLACTION_8, volume: 240507.161 },
    // Wedgetop treads
    "doc/am-0436": treaded(PLACTION_4, 109.22, 176940.16, 3187, { count: 33, angle: 8.182, width: 6.37, floorDiameter: 101.6 }),
    "doc/am-0438": treaded(PLACTION_6, 162.56, 311364.843, 3911, { count: 40, angle: 0, width: 8.18, floorDiameter: 152.42 }),
    "doc/am-0514": treaded(PLACTION_8, 217.572, 330147.995, 3288, { count: 45, angle: 5.84, width: 10.14, floorDiameter: 207 }),
    // Blue nitrile treads
    "doc/am-3315": treaded(PLACTION_4, 101.6, 165947.58, 3187),
    "doc/am-3316": treaded(PLACTION_6, 152.4, 291810.492, 3911),
    "doc/am-3317": treaded(PLACTION_8, 205.74, 295617.363, 3288)
};

const degrees = (value: number): string => `${number(value)} * degree`;

function shapeFields(cut: Cut): Record<string, string> {
    switch (cut.shape) {
        case "window":
            return { inner: mm(cut.inner), outer: mm(cut.outer), spoke: mm(cut.spoke), innerFillet: mm(cut.innerFillet), outerFillet: mm(cut.outerFillet), ...(cut.boss && { boss: fsFields({ radius: mm(cut.boss.radius), diameter: mm(cut.boss.diameter) }) }) };
        case "slot":
            return { inner: mm(cut.inner), outer: mm(cut.outer), slotWidth: mm(cut.slotWidth), innerFillet: mm(cut.innerFillet), outerFillet: mm(cut.outerFillet) };
        case "round":
            return { radius: mm(cut.radius), diameter: mm(cut.diameter), ...screwField(cut.screw) };
        case "hex":
            return { radius: mm(cut.radius), across: mm(cut.across), turn: degrees(cut.turn) };
    }
}

/** A cut as `cutPattern` (moldedWheel.fs) takes it. */
export function cutFields(cut: Cut): string {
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
    fields({ model, hubColor }) {
        const wheel = WHEELS[model]!;
        const rimDiameter = wheel.tread?.rimDiameter ?? wheel.diameter;
        const rim = wheel.rim ?? { width: wheel.faceWidth, innerDiameter: rimDiameter, chamfer: 0 };
        const { grooves } = wheel.tread ?? {};
        const band = wheel.groove ?? (wheel.tread && { width: wheel.tread.width, diameter: wheel.diameter });
        return {
            diameter: mm(wheel.diameter),
            bearingDiameter: mm(wheel.bearing.diameter),
            bearingDepth: mm(wheel.bearing.depth),
            hubDiameter: mm(wheel.hubDiameter),
            faceWidth: mm(wheel.faceWidth),
            faceDiameter: mm(wheel.faceDiameter ?? rimDiameter),
            ...(wheel.waist && { waist: fsFields({ diameter: mm(wheel.waist.diameter), width: mm(wheel.waist.width) }) }),
            rimDiameter: mm(rimDiameter),
            edgeDiameter: mm(wheel.edgeDiameter ?? rimDiameter),
            rimWidth: mm(rim.width),
            rimInnerDiameter: mm(rim.innerDiameter),
            chamfer: mm(rim.chamfer),
            ...(band && { band: fsFields({ width: mm(band.width), diameter: mm(band.diameter) }) }),
            ...(grooves && {
                grooves: fsFields({ count: number(grooves.count), angle: degrees(grooves.angle), width: mm(grooves.width), floorDiameter: mm(grooves.floorDiameter) })
            }),
            // Only a tread of its own color is painted
            ...(wheel.tread && hubColor && { treadDiameter: mm(rimDiameter), treadHalfWidth: mm(wheel.tread.width / 2) }),
            bore: fsFields({ shape: string("round"), across: mm(wheel.bore) }),
            cuts: "[" + wheel.cuts.map(cutFields).join(", ") + "]"
        };
    },
    tolerance: 0.015
};
