/**
 * What's cut from a sprocket: the shapes `skCutouts` (sprocketCutouts.fs) sketches, and each vendor's patterns of them.
 * In inches and degrees, from the vendors' STEP files.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { inch, number, string } from "../../../fs/src/cli/tables.ts";

type Point = [number, number];

/** A shape repeated `count` times evenly about the axis, the first turned `angle` from X. */
interface Repeated {
    count: number;
    angle: number;
}
interface Hole extends Repeated {
    shape: "hole";
    diameter: number;
    radius: number;
}
interface Slot extends Repeated {
    /** A slot's ends are round, a channel's square. */
    shape: "slot" | "channel";
    width: number;
    /** The middles of its ends, before it's turned: the centers of round ones. */
    from: Point;
    to: Point;
    /** Whether it's two screws' holes run together, one at each end. */
    holes?: true;
}
/** A hexagon, a corner `turn` from pointing out. */
interface Hex extends Repeated {
    shape: "hex";
    across: number;
    radius: number;
    turn: number;
}
/** The space between two of six spokes `spoke` wide, from `inner` to `outer` in radius, its corners filleted. */
interface Window extends Repeated {
    shape: "window";
    inner: number;
    outer: number;
    spoke: number;
    innerFillet: number;
    outerFillet: number;
}
export type Shape = Hole | Slot | Hex | Window;

/** Shapes cut from both faces, down to `floor` from the sprocket's middle: `shapes`, but from the bottom `bottomShapes`, where it has them. */
export interface Pocket {
    floor: number;
    shapes: Shape[];
    bottomShapes?: Shape[];
}

export interface Cuts {
    /** Cut all the way through. */
    cutouts: Shape[];
    pockets?: Pocket[];
}

const polar = (radius: number, degrees: number): Point => {
    const radians = (degrees * Math.PI) / 180;
    return [radius * Math.cos(radians), radius * Math.sin(radians)];
};
const degreesOf = ([x, y]: Point): number => (Math.atan2(y, x) * 180) / Math.PI;

/** Holes on the spokes, six a ring, at each of `radii`. */
const rings = (diameter: number, radii: readonly number[], angle = 0): Hole[] => radii.map((radius) => ({ shape: "hole", diameter, radius, count: 6, angle }));
/** Holes at (±x, ±y). */
const fourHoles = (diameter: number, at: Point): Hole[] =>
    [degreesOf(at), -degreesOf(at)].map((angle) => ({ shape: "hole", diameter, radius: Math.hypot(...at), count: 2, angle }));
/** `from` to `to` by halves. */
const byHalf = (from: number, to: number): number[] => Array.from({ length: (to - from) * 2 + 1 }, (_, i) => from + i / 2);

// AndyMark's plates

/** AndyMark's holes: two rings round the bearing, and rows of three at 2 and 3 in either side, out to `last`. */
export function andymarkPlate(last: number): Cuts {
    const rows = [2, 3].filter((x) => x <= last);
    return {
        cutouts: [
            ...rings(0.201, [1]),
            ...rings(0.201, [0.9375], 30),
            ...rows.flatMap((x): Shape[] => [{ shape: "hole", diameter: 0.201, radius: x, count: 2, angle: 0 }, ...fourHoles(0.201, [x, 0.5])])
        ]
    };
}

// The Thrifty Bot's

const TTB_HOLE = 0.201;
const ttbWindows = (inner: number, outer: number, spoke: number, innerFillet: number, outerFillet: number): Window => ({
    shape: "window", inner, outer, spoke, innerFillet, outerFillet, count: 6, angle: 30
});

/** The Thrifty Bot's plates' holes: a ring every half inch out to `last`, and one between; and windows out to `window`. */
export function ttbPlate(last: number, window?: { outer: number; fillet: number }): Cuts {
    return {
        cutouts: [
            ...rings(TTB_HOLE, byHalf(1, last)),
            ...rings(TTB_HOLE, [0.9375], 30),
            ...(window ? [ttbWindows(1.248, window.outer, 1, 0.1575, window.fillet)] : [])
        ]
    };
}

/**
 * The Thrifty Bot's billets: two rings of holes round the bearing, one with nut pockets on the bottom and one on top, a
 * ring every half inch out to `last`, windows, and a channel down each spoke.
 */
export function ttbBillet(last: number, window?: { outer: number; spoke: number; innerFillet: number; outerFillet: number }, channel?: Point): Cuts {
    const nuts = (radius: number, angle: number): Hex => ({ shape: "hex", across: 0.377, radius, turn: 30, count: 6, angle });
    const channels: Shape[] = channel ? [{ shape: "slot", width: 0.38, from: [channel[0], 0], to: [channel[1], 0], count: 6, angle: 0 }] : [];
    return {
        cutouts: [
            ...rings(TTB_HOLE, byHalf(1, last)),
            ...rings(TTB_HOLE, [0.9375], 30),
            ...(window ? [ttbWindows(1.25, window.outer, window.spoke, window.innerFillet, window.outerFillet)] : [])
        ],
        pockets: [{ floor: 0.035, shapes: [nuts(0.9375, 30), ...channels], bottomShapes: [nuts(1, 0), ...channels] }]
    };
}

// WCP's and REV's, whose bolts are at (±1, ±0.5) in

const BOLTS: Point = [1, 0.5];
const BOLT_RADIUS = Math.hypot(...BOLTS);
/** The six windows between spokes: two past the ring of holes, at ±90 degrees, and four past the bolts. */
const windows = (past: { ring: number; bolts: number }, rest: Pick<Window, "outer" | "spoke" | "innerFillet" | "outerFillet">): [Window, Window, Window] => [
    { shape: "window", inner: past.ring, ...rest, count: 2, angle: 90 },
    { shape: "window", inner: past.bolts, ...rest, count: 2, angle: 30 },
    { shape: "window", inner: past.bolts, ...rest, count: 2, angle: -30 }
];
const turned = <T extends Shape>(shapes: T[], angle: number): T[] => shapes.map((shape) => ({ ...shape, angle: shape.angle + angle }));

/**
 * WCP's plates' holes: twelve round the bore, the bolts' beside four of them, four at (±0.6875, ±1.1875) in where
 * `far`, and a ring every inch from 2 in out to `last`; and windows out to `window`. All turned `turn`.
 */
export function wcpPlate({ far = true, last = 1, window, turn = 0 }: { far?: boolean; last?: number; window?: number; turn?: number } = {}): Cuts {
    const diameter = 0.196;
    // Each bolt's hole runs into the ring's beside it
    const bolts = [1, -1].map((side): Slot => {
        const bolt = degreesOf(BOLTS);
        return { shape: "slot", width: diameter, from: polar(1, side * (30 - bolt)), to: [BOLT_RADIUS, 0], count: 2, angle: side * bolt, holes: true };
    });
    return {
        cutouts: turned<Shape>(
            [
                ...rings(diameter, [1]),
                { shape: "hole", diameter, radius: 1, count: 2, angle: 90 },
                ...bolts,
                ...(far ? fourHoles(diameter, [0.6875, 1.1875]) : []),
                ...rings(diameter, [2, 3, 4].filter((radius) => radius <= last)),
                ...(window ? windows({ ring: 1.25, bolts: BOLT_RADIUS + 0.25 }, { outer: window, spoke: 0.8, innerFillet: 0.1875, outerFillet: 0.1875 }) : [])
            ],
            turn
        )
    };
}

const REV_HOLE = 0.1969;
const revHoles = (last: number): Shape[] => [...rings(REV_HOLE, byHalf(1, last)), ...fourHoles(REV_HOLE, BOLTS)];

/** REV's plates' holes: a ring every half inch out to `last`, and the bolts; and windows out to `window`. */
export function revPlate(last: number, window?: number): Cuts {
    return {
        cutouts: [...revHoles(last), ...(window ? windows({ ring: 1.078, bolts: 1.259 }, { outer: window, spoke: 0.625, innerFillet: 0.12, outerFillet: 0.12 }) : [])]
    };
}

/**
 * REV's billets, out to `rim`: 1/16 in walls either side of a channel down each spoke, windows between the spokes to a
 * web, nut pockets on the bolts, a ring of holes every half inch out to `last`, and the web cut away inside the
 * windows of the larger ones: all (`"six"`), or the two away from the bolts.
 */
export function revBillet(rim: number, last: number, web: { ring: number; bolts: number }, lightened?: "six" | "two"): Cuts {
    const wall = 0.0625;
    const outer = rim - wall;
    const [across, ...pastBolts] = windows({ ring: 0.75, bolts: 1.41 }, { outer, spoke: 0.505, innerFillet: 0.061, outerFillet: 0.1 });
    // The smallest have no room past the bolts
    const past = outer - 1.41 > 0.13 ? pastBolts : [];
    const channel: Slot = { shape: "channel", width: 0.38, from: [0.75, 0], to: [outer, 0], count: 6, angle: 0 };
    const nuts = [1, -1].map((side): Hex => ({ shape: "hex", across: 0.38, radius: BOLT_RADIUS, turn: -side * degreesOf(BOLTS), count: 2, angle: side * degreesOf(BOLTS) }));
    const [lightAcross, ...lightPast] = windows({ ring: 1, bolts: 1.5575 }, { outer: outer - 0.25, spoke: 0.755, innerFillet: 0.12, outerFillet: 0.12 });
    return {
        cutouts: [...revHoles(last), ...(lightened ? [lightAcross] : []), ...(lightened === "six" ? lightPast : [])],
        pockets: [
            { floor: 0.0625, shapes: [channel, ...nuts, ...(web.ring === 0.0625 ? [across] : [])] },
            ...(web.ring === 0.0625 ? [] : [{ floor: web.ring, shapes: [across] }]),
            ...(past.length ? [{ floor: web.bolts, shapes: past }] : [])
        ]
    };
}

// FeatureScript

const round = (value: number): number => Math.round(value * 1e5) / 1e5;
const vector = ([x, y]: Point): string => `vector(${number(round(x))}, ${number(round(y))}) * inch`;
const list = (items: readonly string[]): string => `[${items.join(", ")}]`;

function shapeFields(shape: Shape): string {
    const values = Object.entries(shape).map(([key, value]): [string, string] => {
        if (key === "shape") return [key, string(value as string)];
        if (key === "count" || key === "holes") return [key, String(value)];
        if (key === "angle" || key === "turn") return [key, `${number(round(value as number))} * degree`];
        return [key, Array.isArray(value) ? vector(value as Point) : inch(round(value as number))];
    });
    return fsFields(Object.fromEntries(values));
}

const shapesFields = (shapes: readonly Shape[]): string => list(shapes.map(shapeFields));

/** A sprocket's cuts, as `librarySprocket` takes them. */
export function cutsFields(cuts: Cuts): Record<string, string> {
    const pockets = (cuts.pockets ?? []).map((pocket) =>
        fsFields({
            floor: inch(pocket.floor),
            shapes: shapesFields(pocket.shapes),
            ...(pocket.bottomShapes ? { bottomShapes: shapesFields(pocket.bottomShapes) } : {})
        })
    );
    return { cutouts: shapesFields(cuts.cutouts), ...(pockets.length ? { pockets: list(pockets) } : {}) };
}
