import { PartsError } from "../library.ts";
import { acrossThread, clearanceFor } from "./clearance.ts";
import type { PartEntry, Units } from "./file.ts";
import {
    dot,
    type Frame,
    inverse,
    norm,
    scale,
    sub,
    within
} from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import { holesOf } from "./outline.ts";
import { acrossPlate, placedTube, type PlateTube } from "./plate-tubes.ts";
import { MM_IN } from "./shapes.ts";
import { PARALLEL } from "./world.ts";

type Holed = Extract<PartEntry, { shape: "plate" | "tube" }>;
type Hole = NonNullable<Holed["holes"]>[string];
type Point = [number, number];

/** How near a hole's axis a connector is to be in it, in millimeters. */
const ON_AXIS = 0.05;

/** Another part's hole, and where it is. */
export interface Matched {
    /** As the file says it. */
    reference: string;
    /** In the world. */
    at: Frame;
    /** What a screw through it needs, in millimeters, or nothing where it isn't a hole. */
    across?: number;
}

const tubesIn = (entry: Holed) =>
    (entry.shape === "plate" && entry.tubes) || {};

/** A tube, and where it is in the world. */
interface Sized {
    at: Frame;
    geometry: Geometry;
}

const holesIn = ({ holes = {} }: Holed): Record<string, Hole> => holes;

/** A plate or tube that has holes to match, or a tube to go around, and can't be made until what they match is placed. */
export function isMatching(entry: PartEntry): entry is Holed {
    return (
        "shape" in entry &&
        (entry.shape === "plate" || entry.shape === "tube") &&
        (Object.values(holesIn(entry)).some(({ match }) => match) ||
            Object.values(tubesIn(entry)).some((tube) => "match" in tube))
    );
}

/** What it has before its matched holes, just to mount it and others by. */
export function withoutMatched(entry: Holed): Holed {
    const holes = Object.fromEntries(
        Object.entries(holesIn(entry)).filter(([, { match }]) => !match)
    );
    if (entry.shape === "tube") return { ...entry, holes } as Holed;
    const posts = Object.values(entry.bosses ?? {});
    const discs = [
        ...Object.values(holes).map(({ at, diameter }) => ({
            at,
            across: diameter
        })),
        ...posts
    ].flatMap(({ at, across }) =>
        ((typeof at[0] === "number" ? [at] : at) as Point[]).map((point) => ({
            point,
            across
        }))
    );
    const edge = (axis: 0 | 1, side: 1 | -1) =>
        side *
        Math.max(
            1,
            ...discs.map(({ point, across }) => side * point[axis] + across)
        );
    const [left, right] = [edge(0, -1), edge(0, 1)];
    const [low, high] = [edge(1, -1), edge(1, 1)];
    return {
        ...entry,
        holes,
        outline: [
            [left, low],
            [right, low],
            [right, high],
            [left, high]
        ],
        corner: undefined,
        tubes: undefined,
        cutouts: undefined,
        drilled: undefined,
        lighten: undefined
    };
}

/** How wide the hole at a connector is for a screw: clearance for one that's tapped. */
export function acrossAt(
    {
        geometry,
        taps
    }: { geometry: Geometry; taps: { at: Frame; thread: string }[] },
    { origin, z }: Frame
): number | undefined {
    const isOn = (point: Frame["origin"], axis: Frame["origin"]) => {
        const away = sub(origin, point);
        const along = dot(away, axis);
        return (
            Math.abs(dot(axis, z)) > PARALLEL &&
            norm(sub(away, scale(axis, along))) < ON_AXIS
        );
    };
    const tapped = taps.find(({ at }) => isOn(at.origin, at.z));
    if (tapped) return clearanceFor(acrossThread(tapped.thread));
    const radii = geometry.holes
        .filter(({ start, end }) => {
            const run = sub(end, start);
            return isOn(start, scale(run, 1 / norm(run)));
        })
        .map(({ radius }) => radius);
    // Its narrowest, past any counterbore
    return radii.length ? 2 * Math.min(...radii) : undefined;
}

/** A plate that goes around tubes by their names, from where it and each of them is. */
export function aroundTubes(
    id: string,
    plate: Holed,
    units: Units,
    place: Frame,
    found: (name: string, reference: string) => Sized
): Holed {
    if (plate.shape !== "plate" || !plate.tubes) return plate;
    const { outline } = plate;
    const wall = Array.isArray(outline) ? 0 : outline.wall;
    const tubes = Object.entries(plate.tubes).map(
        ([name, tube]): [string, PlateTube] => {
            if (!("match" in tube)) return [name, tube];
            const { at, geometry } = found(name, tube.match);
            const across = acrossPlate(place, at, geometry);
            try {
                const sizes = { wall, mm: MM_IN[units] };
                return [name, placedTube(tube, across, holesOf(plate), sizes)];
            } catch (error) {
                if (!(error instanceof PartsError)) throw error;
                throw new PartsError(
                    `${id} can't go around ${tube.match}, which ${error.message}`
                );
            }
        }
    );
    return { ...plate, tubes: Object.fromEntries(tubes) };
}

/** It with each matched set's holes where `found` has them, from where it is itself. */
export function matchedTo(
    id: string,
    entry: Holed,
    units: Units,
    place: Frame,
    found: (name: string, reference: string) => Matched[]
): Holed {
    const mm = MM_IN[units];
    const own = inverse(place);
    const rounded = (value: number) => Number((value / mm).toFixed(6)) + 0;
    const holes = Object.entries(holesIn(entry)).map(
        ([name, hole]): [string, Hole] => {
            if (!hole.match) return [name, hole];
            const sources = [hole.match]
                .flat()
                .flatMap((reference) => found(name, reference));
            // `across` is along Z on a tube's sides
            const isSide = "face" in hole && hole.face.endsWith("y");
            const at = sources.map(({ reference, at }): Point => {
                const { origin, z } = within(own, at);
                const [x, y, up] = origin;
                if (Math.abs(z[isSide ? 1 : 2]) < PARALLEL) {
                    throw new PartsError(
                        `${id}'s ${name} can't match ${reference}, which points another way`
                    );
                }
                return [rounded(x), rounded(isSide ? up : y)];
            });
            const across = Math.max(...sources.map((each) => each.across ?? 0));
            const sized = hole.tap ? undefined : rounded(across);
            const diameter = hole.diameter || sized;
            if (!diameter) {
                const why = hole.tap
                    ? "is tapped"
                    : `matches ${[hole.match].flat().join(" and ")}, which has no hole there`;
                throw new PartsError(
                    `${id}'s ${name} ${why}, so give its diameter`
                );
            }
            return [name, { ...hole, at, diameter }];
        }
    );
    return { ...entry, holes: Object.fromEntries(holes) } as Holed;
}
