/**
 * Flywheels, built by `buildFlywheel` (flywheel.fs): a flat disc, chamfered on its rims, with its bore, bolt patterns,
 * recesses round its hub, windows between spokes and nut pockets. Lengths are in millimeters, measured once off each
 * vendor's STEP file.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import { pyRound } from "../../../fs/src/util/pyformat.ts";
import { sectionEntity, type SectionEntity } from "../../core/lib/sections.ts";
import { screwField, type Screw } from "./common.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

/** `count` holes evenly round a circle of `radius`, the first `angle` degrees from X. */
interface Holes {
    count: number;
    radius: number;
    diameter: number;
    angle: number;
    screw?: Screw;
}

/** An annulus cut from the face at height `face` to its floor: its walls' radii at the face, drafted and filleted at the floor. */
interface Recess {
    face: number;
    floor: number;
    outer: number;
    inner: number;
    /** How far a wall leans in for each mm down to the floor. */
    outerDraft?: number;
    innerDraft?: number;
    fillet?: number;
}

/** Windows between spokes, through the disc, the first centered `angle` degrees from X. */
interface Windows {
    count: number;
    angle: number;
    inner: number;
    outer: number;
    spoke: number;
    fillet: number;
}

/** Hex nut pockets, a flat facing the axis, from the bottom face up to height `top`. */
interface NutPockets {
    count: number;
    angle: number;
    radius: number;
    across: number;
    top: number;
}

interface Flywheel extends ModelSize {
    bore: { shape: "hex" | "round" | "triangle"; across: number };
    /** The chamfers of its bottom rim and its top. */
    chamfer?: number;
    topChamfer?: number;
    holes?: Holes[];
    recesses?: Recess[];
    windows?: Windows;
    pockets?: NutPockets;
}

const STEALTH = { width: 9.525, bore: { shape: "round", across: 25.4 }, holes: [{ count: 6, radius: 23.812, diameter: 5.106, angle: 0, screw: "clearance" }], color: "#C6C6C6" } as const;
const SWYFT_METRIC = { width: 6.2, bore: { shape: "round", across: 14 }, holes: [{ count: 4, radius: 11.314, diameter: 4, angle: 45 }], color: "#B3B3B3" } as const;
const WCP_RECESS = { outer: 38.681, outerDraft: 0.0928, inner: 10.09, innerDraft: 0.1144, fillet: 3 };

const FLYWHEELS: Record<string, Flywheel> = {
    "doc/sds-brass-flywheel": {
        diameter: 100.33,
        width: 19.05,
        chamfer: 1.27,
        bore: { shape: "triangle", across: 12.674 },
        recesses: [{ face: -9.525, floor: 0, outer: 37.465, inner: 12.7 }],
        // 0.2 mm inside the recess's walls: brepkit can't cut both on one cylinder
        windows: { count: 6, angle: 30, inner: 12.9, outer: 37.265, spoke: 6.35, fillet: 5.08 },
        volume: 82434.517,
        color: "#F6D681"
    },
    "doc/stealth-flywheel-3in": { ...STEALTH, holes: [...STEALTH.holes], diameter: 58.42, volume: 19535.262 },
    "doc/stealth-flywheel-4in": { ...STEALTH, holes: [...STEALTH.holes], diameter: 83.82, volume: 46563.039 },
    "doc/ttb-solid-rubber-flywheel-3in": {
        diameter: 60.262,
        width: 6.35,
        bore: { shape: "round", across: 33.02 },
        holes: [{ count: 6, radius: 23.813, diameter: 4.978, angle: 0, screw: "clearance" }],
        pockets: { count: 3, angle: 0, radius: 23.813, across: 10.542, top: 1.575 },
        volume: 10881.662,
        color: "#373737"
    },
    "doc/swyft-steel-flywheel-72mm": { ...SWYFT_METRIC, holes: [...SWYFT_METRIC.holes], diameter: 72, volume: 23977.263 },
    "doc/swyft-steel-flywheel-96mm": { ...SWYFT_METRIC, holes: [...SWYFT_METRIC.holes], diameter: 96, volume: 43610.961 },
    "doc/swyft-steel-flywheel-4in": {
        diameter: 101.6,
        width: 6.35,
        bore: { shape: "hex", across: 12.827 },
        // Eight holes, on the corners of 12.7 x 25.4 mm rectangles
        holes: [
            { count: 4, radius: 14.199, diameter: 5.206, angle: 26.57, screw: "clearance" },
            { count: 4, radius: 14.199, diameter: 5.206, angle: 63.43, screw: "clearance" }
        ],
        windows: { count: 6, angle: 30, inner: 19.05, outer: 38.1, spoke: 6.35, fillet: 5.08 },
        volume: 33254.507,
        color: "#B3B3B3"
    },
    "wcp/WCP-2818": {
        diameter: 101.346,
        width: 12.7,
        chamfer: 0.762,
        topChamfer: 0.762,
        bore: { shape: "triangle", across: 12.75 },
        recesses: [
            { face: -6.35, floor: -1.27, ...WCP_RECESS },
            { face: 6.35, floor: 1.27, ...WCP_RECESS }
        ],
        volume: 57187.553,
        color: "#C6C1BC"
    }
};

const degrees = (value: number): string => `${number(value)} * degree`;
const list = (items: string[]): string => "[" + items.join(", ") + "]";

/** A hex `across` its flats, a corner on X, every other side bowed out to an arc: the bore FRCDesign calls a triangle. */
function triangleBore(across: number): string {
    const corner = across / Math.sqrt(3);
    const at = (radius: number, angle: number): [number, number] => [pyRound(radius * Math.cos((angle * Math.PI) / 180), 3), pyRound(radius * Math.sin((angle * Math.PI) / 180), 3)];
    const outline = [0, 1, 2, 3, 4, 5].map((side): SectionEntity => {
        const [from, to] = [at(corner, side * 60), at(corner, side * 60 + 60)];
        // The arc's radius is the corner's over the square root of three, which puts its middle twice that from the axis
        return side % 2 === 0 ? { line: [...from, ...to] } : { arc: [...from, ...at((2 * corner) / Math.sqrt(3), side * 60 + 30), ...to] };
    });
    return fsFields({ shape: string("outline"), outline: list(outline.map(sectionEntity)) });
}

export const FLYWHEEL: WheelKind = {
    id: "flywheel",
    models: Object.keys(FLYWHEELS),
    sizes: FLYWHEELS,
    fields({ model }) {
        const { bore, windows, pockets, ...wheel } = FLYWHEELS[model]!;
        return {
            diameter: mm(wheel.diameter),
            width: mm(wheel.width),
            chamfer: mm(wheel.chamfer ?? 0),
            topChamfer: mm(wheel.topChamfer ?? 0),
            bore: bore.shape === "triangle" ? triangleBore(bore.across) : fsFields({ shape: string(bore.shape), across: mm(bore.across) }),
            holes: list(
                (wheel.holes ?? []).map(({ count, radius, diameter, angle, screw }) =>
                    fsFields({ count: number(count), radius: mm(radius), diameter: mm(diameter), angle: degrees(angle), ...screwField(screw) })
                )
            ),
            recesses: list(
                (wheel.recesses ?? []).map(({ face, floor, outer, inner, outerDraft, innerDraft, fillet }) =>
                    fsFields({
                        face: mm(face),
                        floor: mm(floor),
                        outer: mm(outer),
                        outerDraft: number(outerDraft ?? 0),
                        inner: mm(inner),
                        innerDraft: number(innerDraft ?? 0),
                        fillet: mm(fillet ?? 0)
                    })
                )
            ),
            ...(windows && {
                windows: fsFields({
                    count: number(windows.count),
                    angle: degrees(windows.angle),
                    inner: mm(windows.inner),
                    outer: mm(windows.outer),
                    spoke: mm(windows.spoke),
                    innerFillet: mm(windows.fillet),
                    outerFillet: mm(windows.fillet),
                    bottom: mm(-wheel.width / 2),
                    top: mm(wheel.width / 2)
                })
            }),
            ...(pockets && {
                pockets: fsFields({ count: number(pockets.count), angle: degrees(pockets.angle), radius: mm(pockets.radius), across: mm(pockets.across), top: mm(pockets.top) })
            })
        };
    },
    tolerance: 0.015
};
