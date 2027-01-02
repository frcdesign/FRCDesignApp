import { PartsError } from "../library.ts";
import type { PartEntry, Units } from "./file.ts";
import { dot, type Frame, norm, scale, sub, within } from "./frames.ts";
import type { Model } from "./load.ts";
import type { Sold } from "./screw-fit.ts";
import { MM_IN } from "./shapes.ts";
import { length } from "./world.ts";

type Long = Extract<PartEntry, { lengthTo?: unknown }>;
type Reaching = Long & { lengthTo: NonNullable<Long["lengthTo"]> };

/** Lengths this close, in millimeters, are the same. */
const SAME = 0.05;
/** How much of its room a bought part can leave, in millimeters, before it's asked about: 1/64 in. */
const LOOSE = 0.4;
/** The connectors at the ends of a part's length. */
const ENDS = [
    ["start", "end"],
    ["bottom", "top"]
];

/** A part whose length goes to another part. */
export function isReaching(entry: PartEntry): entry is Reaching {
    return "lengthTo" in entry && entry.lengthTo !== undefined;
}

/** How long it has to be, in millimeters, to go from where it starts to what it reaches. */
export function roomFor(
    id: string,
    { lengthTo: { to, plus = 0 } }: Reaching,
    units: Units,
    {
        connectors,
        places,
        found
    }: {
        connectors: Model["connectors"];
        /** Each of it, in the world. */
        places: readonly Frame[];
        /** Where what it reaches is. */
        found: readonly Frame[];
    }
): number {
    const ends = ENDS.map((names) =>
        names.flatMap((name) => connectors.get(name)?.[0] ?? [])
    ).find(({ length }) => length === 2);
    if (!ends)
        throw new PartsError(`${id} has no ends to take its length from`);
    const rooms = places.flatMap((place) => {
        const [start, end] = ends.map((at) => within(place, at).origin);
        const run = sub(end, start);
        const way = scale(run, 1 / norm(run));
        return found.map(({ origin }) => dot(sub(origin, start), way));
    });
    const [room] = rooms;
    if (rooms.some((each) => Math.abs(each - room) > SAME)) {
        throw new PartsError(
            `${id} would be a different length in each place. Name one hole of ${to}, or make each its own part`
        );
    }
    const long = room + plus * MM_IN[units];
    if (long > SAME) return long;
    throw new PartsError(
        `${id} can't reach ${to}, which is behind where it starts`
    );
}

/** The longest sold that goes in this much room, and why it won't do where that isn't near enough. */
export function soldFor(
    sold: readonly Sold[],
    room: number,
    units: Units
): { option: string; why?: string } {
    const shorter = sold.findLast(({ long }) => long <= room + SAME);
    const longer = sold.find(({ long }) => long > room + SAME);
    const best = shorter ?? longer!;
    if (shorter && room - shorter.long < LOOSE) return best;
    const near = [shorter, longer]
        .flatMap((each) => (each ? length(each.long, units) : []))
        .join(" and ");
    return {
        option: best.option,
        why: `It has ${length(room, units)} to fill, and the closest sold: ${near}.`
    };
}
