import { PartsError } from "../library.ts";
import { categoryOf } from "./category.ts";
import type { PartEntry } from "./file.ts";
import type { Point } from "./footprint.ts";
import { dot, type Frame, inverse, type Vec3, within } from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import type { Assembly, Part } from "./load.ts";
import { edgeOf, holesOf, isInside, type PlateHole } from "./outline.ts";
import { type Finding, labelOf } from "./report.ts";
import { MM_IN } from "./shapes.ts";
import type { World } from "./world.ts";

type Plate = Extract<PartEntry, { shape: "plate" }>;
export type PlateTube = NonNullable<Plate["tubes"]>[string];
/** One whose place on the plate is known. */
export type PlacedTube = Extract<PlateTube, { from: Point }>;

const PARALLEL = 0.9999;
/** What's still on a tube's end, or the plate's face, in millimeters. */
const TOUCHING = 0.1;

/** How far in from a tube's side a plate's edge still follows it, in millimeters: 1/8 in. */
const ABOUT_FLUSH = 3.2;

/** A tube as it's seen from a plate that it's flat on, in millimeters. */
export interface Across {
    start: Point;
    /** The way it runs. */
    way: Point;
    length: number;
    /** How wide the side on the plate is. */
    width: number;
    /** From where to where it is through the plate, up from its bottom. */
    up: [number, number];
}

/** How a tube crosses a plate, if it's flat against it or would be. */
export function acrossPlate(
    plate: Frame,
    tube: Frame,
    { bounds: [low, high] }: Geometry
): Across | undefined {
    const { origin, x, y, z } = within(inverse(plate), tube);
    const up: Vec3 = [0, 0, 1];
    const side = ([y, z] as const).findIndex(
        (each) => Math.abs(dot(each, up)) > PARALLEL
    );
    if (side < 0 || Math.abs(dot(x, up)) > 1 - PARALLEL) return undefined;
    // It's centered on its axis, which starts at 0
    const [sizeY, sizeZ] = [high[1] - low[1], high[2] - low[2]];
    const tall = side ? sizeZ : sizeY;
    return {
        start: [origin[0], origin[1]],
        way: [x[0], x[1]],
        length: high[0],
        width: side ? sizeY : sizeZ,
        up: [origin[2] - tall / 2, origin[2] + tall / 2]
    };
}

/** Whether a tube is on a plate's top or bottom. */
export function isAgainst({ up }: Across, thickness: number): boolean {
    return Math.abs(up[1]) < TOUCHING || Math.abs(up[0] - thickness) < TOUCHING;
}

/** How far along a tube each hole over it is, and the hole's radius. */
export function holesAlong(
    { start, way, length, width }: Across,
    holes: readonly PlateHole[],
    mm: number
): { at: number; radius: number }[] {
    return holes.flatMap(({ at: [x, y], radius }) => {
        const [dx, dy] = [x * mm - start[0], y * mm - start[1]];
        const at = dx * way[0] + dy * way[1];
        const aside = Math.abs(dy * way[0] - dx * way[1]);
        const isOver =
            aside < width / 2 && at > -TOUCHING && at < length + TOUCHING;
        return isOver ? [{ at, radius: radius * mm }] : [];
    });
}

/**
 * From where to where along a tube a plate goes: past the holes over it, and to the tube's end where that's close. With
 * `long`, that far from the end it's near, or around its holes where it's near neither.
 */
export function spanAlong(
    tube: Across,
    holes: readonly PlateHole[],
    { wall, mm, long }: { wall: number; mm: number; long?: number }
): [number, number] | undefined {
    const { length, width } = tube;
    const over = holesAlong(tube, holes, mm);
    if (!over.length) {
        if (long === undefined || !holes.length) return undefined;
        // From the end nearer to the rest of it
        const along = holes.map(
            ({ at: [x, y] }) =>
                (x * mm - tube.start[0]) * tube.way[0] +
                (y * mm - tube.start[1]) * tube.way[1]
        );
        const middle = along.reduce((sum, at) => sum + at, 0) / along.length;
        return middle < length / 2
            ? [0, Math.min(length, long)]
            : [Math.max(0, length - long), length];
    }
    const reach = wall * mm;
    const first = Math.min(...over.map(({ at, radius }) => at - radius));
    const last = Math.max(...over.map(({ at, radius }) => at + radius));
    const isAtStart = first < width;
    const isAtEnd = length - last < width;
    if (long === undefined) {
        return [isAtStart ? 0 : first - reach, isAtEnd ? length : last + reach];
    }
    const isFromEnd = isAtEnd && (!isAtStart || length - last < first);
    if (isFromEnd) return [Math.max(0, length - long), length];
    const from = isAtStart ? 0 : Math.max(0, (first + last - long) / 2);
    return [from, Math.min(length, from + long)];
}

interface TubeUnder {
    part: Part;
    across: Across;
    /** How far along it each of the plate's holes is. */
    places: number[];
}

/** The tubes a plate is flat on with its holes over them, and that its edge has no rectangle for. */
export function tubesUnder(
    plate: { part: Part; at: Frame },
    { parts, placed }: Pick<Assembly, "parts" | "placed">
): TubeUnder[] {
    const { entry, units, folder } = plate.part.entry;
    if (!("shape" in entry) || entry.shape !== "plate") return [];
    const mm = MM_IN[units];
    const frames = placed("start");
    const holes = holesOf(entry);
    const known = Object.values(entry.tubes ?? {});
    return parts.flatMap((part, i) => {
        const { entry: tube } = part.entry;
        if (!("shape" in tube) || tube.shape !== "tube") return [];
        const across = acrossPlate(plate.at, frames[i], part.model.geometry);
        if (!across || !isAgainst(across, entry.thickness * mm)) return [];
        const places = holesAlong(across, holes, mm).map(({ at }) => at);
        const isKnown = known.some(
            (each) => "from" in each && isOn(across, each.from, mm)
        );
        return places.length && !isKnown && part.id.startsWith(folder)
            ? [{ part, across, places }]
            : [];
    });
}

/** Plates screwed along a tube whose edge comes in from the tube's sides. */
export function checkPlateTubes(
    assembly: Assembly,
    worlds: readonly World[],
    findings: Finding[]
): void {
    const seen = new Set<string>();
    for (const { part, at } of worlds) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        if (seen.has(id) || categoryOf(part) !== "plate") continue;
        seen.add(id);
        const mm = MM_IN[units];
        const { outline } = edgeOf(entry);
        const isBare = ({ across, places }: TubeUnder) => {
            const { start, way, width } = across;
            const [from, to] = [Math.min(...places), Math.max(...places)];
            if (to - from < width / 2) return false;
            return [1, -1].some((side) => {
                const aside = side * (width / 2 - ABOUT_FLUSH);
                return [0, 0.25, 0.5, 0.75, 1].some((share) => {
                    const along = from + (to - from) * share;
                    return !isInside(outline, [
                        (start[0] + way[0] * along - way[1] * aside) / mm,
                        (start[1] + way[1] * along + way[0] * aside) / mm
                    ]);
                });
            });
        };
        const bare = tubesUnder({ part, at }, assembly).filter(isBare);
        for (const tube of bare) {
            findings.push({
                check: "plate-tube",
                severity: "consideration",
                parts: [id, tube.part.id],
                message: `${labelOf(id)} is narrower than ${labelOf(tube.part.id)}, which it's screwed to.`,
                fix: "Consider a rectangle as wide as the tube, with the plate's edge drawn to it. Its edge then lines up with the tube's.",
                inFile: `assembly plate draws it, with --tube "${tube.part.id.slice(part.entry.folder.length)}"`
            });
        }
    }
}

/** Whether a point is on a tube's middle. */
function isOn({ start, way }: Across, [x, y]: Point, mm: number): boolean {
    const [dx, dy] = [x * mm - start[0], y * mm - start[1]];
    return Math.abs(dy * way[0] - dx * way[1]) < TOUCHING;
}

/** A tube that a plate goes around by its name, with where it is on the plate worked out. */
export function placedTube(
    { length: long, inset, corner }: Extract<PlateTube, { match: string }>,
    tube: Across | undefined,
    holes: readonly PlateHole[],
    { wall, mm }: { wall: number; mm: number }
): PlacedTube {
    if (!tube) {
        throw new PartsError("isn't flat against it");
    }
    const span = spanAlong(tube, holes, {
        wall,
        mm,
        long: long && long * mm
    });
    if (!span) {
        throw new PartsError(
            "has none of its holes. Give a length, for how far along it to go"
        );
    }
    const at = (along: number) =>
        tube.start.map((value, i) =>
            tidied((value + tube.way[i] * along) / mm)
        ) as Point;
    return {
        from: at(span[0]),
        to: at(span[1]),
        across: tidied(tube.width / mm),
        inset,
        corner
    };
}

const tidied = (value: number) => Number(value.toFixed(6)) + 0;
