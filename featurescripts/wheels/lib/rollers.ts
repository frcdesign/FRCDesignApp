/** A wheel of rollers, omni or mecanum: its dimensions, in millimeters, as `buildRollerWheel` (rollerWheel.fs) takes them. */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import type { ModelSize } from "./kind.ts";

type Point = readonly [number, number];

/** A roller about its own axis, on an axle through it. */
export interface RollerShape {
    /** Its radius at its middle, and at its faces, `half` either side. */
    radius: number;
    endRadius: number;
    half: number;
    /** A straight roller's chamfer, down to `endRadius`. Without one, its side is an arc: a barrel. */
    chamfer?: number;
    axleRadius: number;
    axleHalf: number;
}

/**
 * A ring of `count` rollers, `radius` from the axis and `z` along it, the first at `angle` degrees from X, each tilted
 * `tilt` degrees from its tangent towards Z.
 */
export interface Row {
    radius: number;
    z: number;
    count: number;
    angle: number;
    tilt: number;
}

/** A ring of windows through the hub, the first centered at `angle` degrees from X. */
export interface HubWindows {
    inner: number;
    outer: number;
    spoke: number;
    count: number;
    angle: number;
}

export type RollerBore = { shape: "hex" | "round"; across: number } | { shape: "maxSpline" };

/** A side plate, a ring; the other is its mirror image. */
export interface SidePlate {
    inner: number;
    outer: number;
    bottom: number;
    top: number;
}

/**
 * What holds each end of a roller's axle: square to the axle, from `start` to `end` along it, and from `inner` inside it
 * to `outer` past it. An arm off the hub reaches `side` either side of the axle. A side plate's tab has no `side`: it
 * reaches up to the plate, and is round about the axle.
 */
export interface Arm {
    start: number;
    end: number;
    inner: number;
    outer: number;
    side?: number;
}

/** Posts out from the hub between rollers, `inner` to `outer` from the axis, for arms the hub is too narrow to reach. */
export interface Post {
    inner: number;
    outer: number;
    /** Half its width. */
    side: number;
}

export interface RollerWheel extends ModelSize {
    roller: RollerShape;
    rows: readonly Row[];
    /** The hub's profile above its middle, as (radius, height), from the axis at its top round to its middle. */
    hub: readonly Point[];
    windows?: HubWindows;
    bore: RollerBore;
    arm: Arm;
    post?: Post;
    plate?: SidePlate;
}

const FILLET = 1;

/** The hub's profile and its mirror image below its middle, as a section `skSection` takes. */
function mirrored(upper: readonly Point[]): string {
    // A wall square to the middle runs straight through it
    const above = upper.at(-1)![1] === 0 && upper.at(-1)![0] === upper.at(-2)![0] ? upper.slice(0, -1) : upper;
    const below = above.filter(([, z]) => z !== 0).map(([x, z]): Point => [x, -z]);
    const points = [...above, ...below.reverse()];
    return "[" + points.map((point, i) => "[0, " + [...point, ...points[(i + 1) % points.length]!].map((value) => number(value)).join(", ") + "]").join(", ") + "]";
}

const lengths = (values: object): Record<string, string> => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, mm(value as number)]));
const degrees = (value: number): string => `${number(value)} * degree`;

export function rollerWheelFields(wheel: RollerWheel): Record<string, string> {
    const { arm, bore, plate, post, rows, windows } = wheel;
    const top = Math.max(...wheel.hub.map(([, z]) => z));
    return {
        rollers: fsFields({
            ...lengths(wheel.roller),
            rows: "[" + rows.map(({ radius, z, count, angle, tilt }) => fsFields({ ...lengths({ radius, z }), count: String(count), angle: degrees(angle), tilt: degrees(tilt) })).join(", ") + "]"
        }),
        profile: mirrored(wheel.hub),
        ...(windows && {
            windows: fsFields({
                ...lengths({ inner: windows.inner, outer: windows.outer, spoke: windows.spoke, innerFillet: FILLET, outerFillet: FILLET, bottom: -top, top }),
                count: String(windows.count),
                angle: degrees(windows.angle)
            })
        }),
        arm: fsFields(lengths(arm)),
        ...(post && { post: fsFields(lengths(post)) }),
        ...(plate && { plate: fsFields(lengths(plate)) }),
        bore: fsFields({ shape: string(bore.shape), ...("across" in bore ? { across: mm(bore.across) } : {}) })
    };
}
