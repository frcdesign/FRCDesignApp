/**
 * Wheels with a crowned tread over a recessed, pocketed hub, built by `buildStealthWheel` (stealthWheel.fs): AndyMark's
 * Stealth wheels, recessed on one face; The Thrifty Bot's 3 in solid wheel, recessed and pocketed from both, and its
 * 4 in, with windows through it; and REV's ION grip wheels, on hex a rim on a wider hub, and on MAXSpline pocketed from
 * both. Lengths are in millimeters, measured once off each vendor's STEP file.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import { screwField, type Screw } from "./common.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

/** Holes evenly round the axis, the first on X. */
interface HoleCircle {
    count: number;
    distance: number;
    diameter: number;
    screw?: Screw;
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

/** A ring of windows between spokes `spoke` wide, or of slots with parallel sides `slotWidth` apart. */
type Ring = { inner: number; outer: number; innerFillet: number; outerFillet: number } & ({ spoke: number } | { slotWidth: number }) & {
        /** The first's middle, in degrees from X. */
        angle: number;
        /** Its floor's height above the wheel's middle, sunk in both faces. Without it, it's cut through. */
        floor?: number;
    };

/** A face, up or down the axis. */
type Side = 1 | -1;

interface StealthWheel extends ModelSize, Rim {
    pocketed?: Hub;
    /** The faces its recess and pockets are sunk in. */
    recessed: readonly Side[];
    /** The first of `pocketed`'s pockets' middle, in degrees from X. */
    pocketAngle: number;
    /** Pockets in both faces, or through. */
    rings?: Ring[];
    /** Round the bore, in both faces. */
    boreRecess?: { depth: number; diameter: number };
    holes?: HoleCircle[];
    /** Screw holes round an 8 mm nub. */
    nubHoles?: HoleCircle;
    bore: { shape: "hex" | "round"; across: number } | { shape: "maxSpline" };
}

const POCKETS = 6;

const hex = (across: number) => ({ shape: "hex", across }) as const;
const round = (across: number) => ({ shape: "round", across }) as const;

const NUB_HOLES: HoleCircle = { count: 4, distance: 8, diameter: 3.5 };
const ANDYMARK_HOLES: HoleCircle = { count: 6, distance: 23.812, diameter: 4.038, screw: "10_24" };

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
    pockets: { inner: 12.067, outer: 29.207, spoke: 2.734, innerFillet: 0.254, outerFillet: 0, boss: 9.313, floor: -8.846 },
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
        holes: { count: 6, distance: 23.812, diameter: 5.071, screw: "clearance" }
    },
    recessed: [-1, 1],
    pocketAngle: 30,
    bore: hex(12.776),
    volume: 56363.029,
    color: "#9DCFED"
};

const THRIFTY_BOT_4_INCH: StealthWheel = {
    diameter: 101.6,
    width: 38.1,
    rimWidth: 38.1,
    faceDiameter: 101.6,
    edgeDiameter: 101.6,
    edgeWidth: 38.1,
    recessed: [],
    pocketAngle: 0,
    rings: [{ angle: 30, inner: 12.867, outer: 31.75, spoke: 6.85, innerFillet: 3.175, outerFillet: 3.175 }],
    bore: hex(12.878),
    volume: 234156.736,
    color: "#454545"
};

const REV_1_INCH: StealthWheel = {
    diameter: 25.42,
    width: 12.7,
    rimWidth: 11.112,
    faceDiameter: 24.242,
    edgeDiameter: 25.242,
    edgeWidth: 10.13,
    hub: { diameter: 17.482, baseDiameter: 19.07 },
    recessed: [],
    pocketAngle: 0,
    bore: hex(12.684),
    volume: 4216.598,
    color: "#202020"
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

/** Its pockets' walls are drafted: each radius is halfway up them. Its lettering, 0.1 mm proud of each face, is left out. */
const maxSpline = (diameter: number, width: number, volume: number, rings: Ring[] = [], holes: number[] = []): StealthWheel => ({
    diameter,
    width,
    rimWidth: width,
    faceDiameter: diameter - 1.62,
    edgeDiameter: diameter - 0.62,
    edgeWidth: width - 0.982,
    recessed: [],
    pocketAngle: 0,
    rings,
    boreRecess: { depth: 1.587, diameter: 34.925 },
    holes: holes.map((distance) => ({ count: 6, distance, diameter: 5, screw: "clearance" })),
    bore: { shape: "maxSpline" },
    volume
});

const WEB = 1.588;
const HUB_POCKETS: Ring = { angle: 30, floor: WEB, inner: 19.516, outer: 24.521, spoke: 13.79, innerFillet: 1.9, outerFillet: 1.9 };
const outerPockets = (outer: number): Ring => ({ angle: 30, floor: WEB, inner: 26.279, outer, spoke: 13.79, innerFillet: 1.9, outerFillet: 1.9 });
/** Their inner ends are points, simplified to an arc as deep on average. */
const slots = (outer: number): Ring => ({ angle: 0, floor: WEB, inner: 21.28, outer, slotWidth: 9.964, innerFillet: 0, outerFillet: 1.744 });
const webWindows = (outer: number): Ring => ({ angle: 30, inner: 32.94, outer, spoke: 27.11, innerFillet: 1.587, outerFillet: 1.587 });

const REV_3_INCH_RINGS: Ring[] = [
    { angle: 30, floor: WEB, inner: 19.688, outer: 24.124, spoke: 13.66, innerFillet: 1.9, outerFillet: 1.9 },
    { angle: 0, floor: WEB, inner: 19.844, outer: 23.968, slotWidth: 9.836, innerFillet: 1.743, outerFillet: 1.743 }
];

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
    "ttb/solid-4in": THRIFTY_BOT_4_INCH,
    "rev/REV-21-2048": { ...REV_1_INCH, color: "#CAD1EE" },
    "rev/REV-21-2047": { ...REV_1_INCH, color: "#545454" },
    "rev/REV-21-2024": REV_1_INCH,
    "rev/REV-21-2044": { ...REV_2_INCH, color: "#CAD1EE" },
    "rev/REV-21-2043": REV_2_INCH,
    "rev/REV-21-2026": REV_2_INCH,
    "rev/Grip-Wheel-2in-MAXSpline": maxSpline(50.8, 23.812, 28379.661),
    "rev/Grip-Wheel-3in-MAXSpline": maxSpline(76.2, 36.512, 120780.343, REV_3_INCH_RINGS),
    "rev/Grip-Wheel-4in-MAXSpline": maxSpline(101.6, 36.512, 185985.172, [HUB_POCKETS, slots(36.669), outerPockets(36.824)], [25.4]),
    "rev/Grip-Wheel-5in-MAXSpline": maxSpline(127, 36.512, 244538.237, [HUB_POCKETS, slots(49.369), outerPockets(49.525), webWindows(42.863)], [25.4, 38.1]),
    "rev/Grip-Wheel-6in-MAXSpline": maxSpline(152.4, 36.512, 302671.211, [HUB_POCKETS, slots(62.068), outerPockets(62.224), webWindows(55.562)], [25.4, 38.1, 50.8])
};

const degrees = (angle: number): string => `${number(angle)} * degree`;
const list = (items: string[]): string => "[" + items.join(", ") + "]";

const holeFields = ({ count, distance, diameter, screw }: HoleCircle): string[] =>
    Array.from({ length: count }, (_, i) => fsFields({ distance: mm(distance), angle: degrees((i * 360) / count), diameter: mm(diameter), ...screwField(screw) }));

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

function ringFields({ width }: StealthWheel, { angle, floor, inner, outer, innerFillet, outerFillet, ...sides }: Ring): string {
    // Past the faces, so the cut shares none with them
    const past = width / 2 + 1;
    const depths =
        floor === undefined
            ? [{ bottom: mm(-past), top: mm(past) }]
            : [
                  { bottom: mm(-past), top: mm(-floor) },
                  { bottom: mm(floor), top: mm(past) }
              ];
    return fsFields({
        count: String(POCKETS),
        angle: degrees(angle),
        inner: mm(inner),
        outer: mm(outer),
        ...("spoke" in sides ? { spoke: mm(sides.spoke) } : { slotWidth: mm(sides.slotWidth) }),
        innerFillet: mm(innerFillet),
        outerFillet: mm(outerFillet),
        depths: list(depths.map(fsFields))
    });
}

const boreRecessFields = ({ depth, diameter }: { depth: number; diameter: number }): string[] =>
    [-1, 1].map((side) => fsFields({ side: String(side), depth: mm(depth), inner: mm(0), outer: mm(diameter / 2) }));

export const STEALTH: WheelKind = {
    id: "stealth",
    models: Object.keys(WHEELS),
    sizes: WHEELS,
    fields({ model }) {
        const wheel = WHEELS[model]!;
        const { hub, pocketed, rings = [], boreRecess, holes = [], nubHoles, bore } = wheel;
        return {
            diameter: mm(wheel.diameter),
            width: mm(wheel.width),
            rimWidth: mm(wheel.rimWidth),
            faceDiameter: mm(wheel.faceDiameter),
            edgeDiameter: mm(wheel.edgeDiameter),
            edgeWidth: mm(wheel.edgeWidth),
            ...(hub ? { hubDiameter: mm(hub.diameter), hubBaseDiameter: mm(hub.baseDiameter) } : {}),
            recesses: list([...(boreRecess ? boreRecessFields(boreRecess) : []), ...(pocketed ? recessFields(wheel, pocketed) : [])]),
            pockets: list([...(pocketed ? [pocketFields(wheel, pocketed)] : []), ...rings.map((ring) => ringFields(wheel, ring))]),
            holes: list([pocketed?.holes, ...holes, nubHoles].flatMap((circle) => (circle ? holeFields(circle) : []))),
            bore: fsFields({ shape: string(bore.shape), ...("across" in bore ? { across: mm(bore.across) } : {}) })
        };
    },
    tolerance: 0.01
};
