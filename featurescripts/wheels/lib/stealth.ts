/**
 * Wheels with a crowned tread over a recessed, pocketed hub, built by `buildStealthWheel` (stealthWheel.fs): AndyMark's
 * Stealth wheels, recessed on one face; The Thrifty Bot's 3 in solid wheel, recessed and pocketed from both; and REV's
 * 2 in ION grip wheels, a rim on a wider hub. Lengths are in millimeters, measured once off each vendor's STEP file.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

/** Holes evenly round the axis, the first on X. */
interface HoleCircle {
    count: number;
    distance: number;
    diameter: number;
}

interface Rim {
    diameter: number;
    width: number;
    rimWidth: number;
    faceDiameter: number;
    edgeDiameter: number;
    edgeWidth: number;
    /** For a rim narrower than the wheel: the hub's diameter at its faces, and where its chamfer meets the rim. */
    hub?: { diameter: number; baseDiameter: number };
}

interface Hub {
    /** The recess's walls, by radius, and its depth. */
    recess: { depth: number; inner: number; outer: number };
    pockets: {
        inner: number;
        outer: number;
        spoke: number;
        innerFillet: number;
        outerFillet: number;
        /** The diameter left round each hole they reach. */
        boss?: number;
        /** Their floor's height above the wheel's middle, towards the face they're sunk in. */
        floor: number;
    };
    holes?: HoleCircle;
}

/** A face, up or down the axis. */
type Side = 1 | -1;

interface StealthWheel extends ModelSize, Rim {
    pocketed?: Hub;
    /** The faces its recess and pockets are sunk in. */
    recessed: readonly Side[];
    /** The first pocket's middle, in degrees from X. */
    pocketAngle: number;
    /** Screw holes round an 8 mm nub. */
    nubHoles?: HoleCircle;
    bore: { shape: "hex" | "round"; across: number };
}

const POCKETS = 6;

const hex = (across: number) => ({ shape: "hex", across }) as const;
const round = (across: number) => ({ shape: "round", across }) as const;

const NUB_HOLES: HoleCircle = { count: 4, distance: 8, diameter: 3.5 };
const ANDYMARK_HOLES: HoleCircle = { count: 6, distance: 23.812, diameter: 4.038 };

const andymark = (diameter: number, pocketed: Hub) => ({
    diameter,
    width: 25.4,
    rimWidth: 25.4,
    faceDiameter: diameter - 0.886,
    edgeDiameter: diameter - 0.886,
    edgeWidth: 25.4,
    pocketed,
    recessed: [1] as readonly Side[],
    pocketAngle: 30
});

const ANDYMARK_2_INCH = andymark(50.8, {
    recess: { depth: 6.35, inner: 11.552, outer: 17.034 },
    pockets: { inner: 11.851, outer: 16.724, spoke: 2.74, innerFillet: 0.253, outerFillet: 0.253, floor: -8.405 }
});

const ANDYMARK_3_INCH = andymark(76.2, {
    recess: { depth: 12.7, inner: 11.703, outer: 29.624 },
    pockets: { inner: 12.067, outer: 29.207, spoke: 2.734, innerFillet: 0.254, outerFillet: 0.473, boss: 9.313, floor: -8.846 },
    holes: ANDYMARK_HOLES
});

const ANDYMARK_4_INCH = andymark(101.6, {
    recess: { depth: 12.7, inner: 11.765, outer: 42.324 },
    pockets: { inner: 12.536, outer: 41.439, spoke: 2.812, innerFillet: 0.205, outerFillet: 0.282, boss: 9.39, floor: -10.178 },
    holes: ANDYMARK_HOLES
});

const THRIFTY_BOT_3_INCH: StealthWheel = {
    diameter: 76.2,
    width: 25.4,
    rimWidth: 25.4,
    faceDiameter: 74.758,
    edgeDiameter: 75.776,
    edgeWidth: 24.338,
    pocketed: {
        recess: { depth: 7.112, inner: 10.1, outer: 30.5 },
        pockets: { inner: 10.3, outer: 30.25, spoke: 2.628, innerFillet: 1, outerFillet: 0, boss: 9.893, floor: 1.317 },
        holes: { count: 6, distance: 23.812, diameter: 5.071 }
    },
    recessed: [-1, 1],
    pocketAngle: 30,
    bore: hex(12.776),
    volume: 56363.029,
    color: "#9DCFED"
};

const REV_2_INCH: StealthWheel = {
    diameter: 50.8,
    width: 12.7,
    rimWidth: 11.112,
    faceDiameter: 49.628,
    edgeDiameter: 50.628,
    edgeWidth: 10.13,
    hub: { diameter: 17.466, baseDiameter: 19.054 },
    recessed: [],
    pocketAngle: 0,
    bore: hex(12.696),
    volume: 21057.739,
    color: "#202020"
};

const WHEELS: Record<string, StealthWheel> = {
    "am/am-3155": { ...ANDYMARK_2_INCH, pocketAngle: 0, bore: hex(12.75), volume: 38693.293 },
    "am/am-3436": { ...ANDYMARK_2_INCH, recessed: [-1], bore: hex(9.55), volume: 40263.283 },
    "am/am-3156": { ...ANDYMARK_2_INCH, nubHoles: NUB_HOLES, bore: round(8), volume: 39943.328 },
    "am/am-3664": { ...ANDYMARK_2_INCH, recessed: [-1], nubHoles: NUB_HOLES, bore: hex(5), volume: 40743.243 },
    "am/am-4716": { ...ANDYMARK_3_INCH, bore: hex(12.7), volume: 65605.643, color: "#4B4B4B" },
    "am/am-4717": { ...ANDYMARK_3_INCH, nubHoles: NUB_HOLES, bore: round(7.998), volume: 66667.725 },
    "am/am-4718": { ...ANDYMARK_3_INCH, bore: hex(9.576), volume: 67136.504, color: "#7E7E7E" },
    "am/am-4719": { ...ANDYMARK_3_INCH, nubHoles: NUB_HOLES, bore: hex(5), volume: 67624.118, color: "#7E7E7E" },
    "am/am-2647": { ...ANDYMARK_4_INCH, bore: hex(12.75), volume: 91334.402, color: "#191919" },
    "am/am-3435": { ...ANDYMARK_4_INCH, bore: hex(9.55), volume: 92906.739, color: "#191919" },
    "am/am-2648": { ...ANDYMARK_4_INCH, nubHoles: NUB_HOLES, bore: round(8), volume: 92658.843, color: "#4B4B4B" },
    "am/am-3665": { ...ANDYMARK_4_INCH, nubHoles: NUB_HOLES, bore: hex(5), volume: 93386.719, color: "#7E7E7E" },
    "ttb/solid-3in": THRIFTY_BOT_3_INCH,
    "rev/REV-21-2044": { ...REV_2_INCH, color: "#CAD1EE" },
    "rev/REV-21-2043": REV_2_INCH,
    "rev/REV-21-2026": REV_2_INCH
};

const degrees = (angle: number): string => `${number(angle)} * degree`;
const list = (items: string[]): string => "[" + items.join(", ") + "]";

const holeFields = ({ count, distance, diameter }: HoleCircle): string[] =>
    Array.from({ length: count }, (_, i) => fsFields({ distance: mm(distance), angle: degrees((i * 360) / count), diameter: mm(diameter) }));

const recessFields = ({ recessed }: StealthWheel, { recess }: Hub): string[] =>
    recessed.map((side) => fsFields({ side: String(side), depth: mm(recess.depth), inner: mm(recess.inner), outer: mm(recess.outer) }));

function pocketFields({ width, recessed, pocketAngle }: StealthWheel, { pockets }: Hub): string {
    const half = width / 2;
    // Open to the face, past the recess, so the cut shares no face with it
    const depths = recessed.map((side) => (side > 0 ? { bottom: mm(pockets.floor), top: mm(half) } : { bottom: mm(-half), top: mm(-pockets.floor) }));
    return fsFields({
        count: String(POCKETS),
        angle: degrees(pocketAngle),
        inner: mm(pockets.inner),
        outer: mm(pockets.outer),
        spoke: mm(pockets.spoke),
        innerFillet: mm(pockets.innerFillet),
        outerFillet: mm(pockets.outerFillet),
        ...(pockets.boss === undefined ? {} : { boss: mm(pockets.boss) }),
        depths: list(depths.map(fsFields))
    });
}

export const STEALTH: WheelKind = {
    id: "stealth",
    models: Object.keys(WHEELS),
    sizes: WHEELS,
    fields(_measured, { model }) {
        const wheel = WHEELS[model]!;
        const { hub, pocketed, nubHoles, bore } = wheel;
        return {
            diameter: mm(wheel.diameter),
            width: mm(wheel.width),
            rimWidth: mm(wheel.rimWidth),
            faceDiameter: mm(wheel.faceDiameter),
            edgeDiameter: mm(wheel.edgeDiameter),
            edgeWidth: mm(wheel.edgeWidth),
            ...(hub ? { hubDiameter: mm(hub.diameter), hubBaseDiameter: mm(hub.baseDiameter) } : {}),
            recesses: list(pocketed ? recessFields(wheel, pocketed) : []),
            ...(pocketed ? { pockets: pocketFields(wheel, pocketed) } : {}),
            holes: list([pocketed?.holes, nubHoles].flatMap((circle) => (circle ? holeFields(circle) : []))),
            bore: fsFields({ shape: string(bore.shape), across: mm(bore.across) })
        };
    },
    tolerance: 0.01
};
