/** Where something is on the canvas, in pixels. */
export type Seen = readonly [number, number];

interface Pull {
    /** How far it has been moved. */
    amount: number;
    range?: readonly [number, number];
    /** Where what's held would be, or undefined where it can't go. */
    seenAt: (amount: number) => Seen | undefined;
    /** The pointer. */
    to: Seen;
    /** An amount too small to see. */
    nudge: number;
    /** The furthest one try goes, since a turn soon stops looking straight. */
    most: number;
    /** The fewest pixels for each of its amount that it can be dragged by. */
    least: number;
}

const TRIES = 12;
/** Closer than this is there, in pixels. */
const CLOSE = 0.25;

/** How far to move something for what's held to be seen as near the pointer as it goes. */
export function pulled(pull: Pull): number {
    const { range, seenAt, to, nudge, most, least } = pull;
    const kept = (amount: number) =>
        range ? Math.min(Math.max(amount, range[0]), range[1]) : amount;
    const offAt = (amount: number) => {
        const seen = seenAt(amount);
        return seen ? distance(seen, to) : Infinity;
    };
    let { amount } = pull;
    for (let tries = 0; tries < TRIES; tries++) {
        const here = seenAt(amount);
        if (!here) return amount;
        const off = distance(here, to);
        if (off < CLOSE) return amount;
        // Past its end it may stand still, which would say it can't be dragged
        const isRoom = kept(amount + nudge) === amount + nudge;
        const by = isRoom && seenAt(amount + nudge) ? nudge : -nudge;
        const next = seenAt(amount + by);
        if (!next) return amount;
        const slope = [(next[0] - here[0]) / by, (next[1] - here[1]) / by];
        const steepness = Math.hypot(...slope);
        if (steepness < least) return amount;
        const toward =
            slope[0] * (to[0] - here[0]) + slope[1] * (to[1] - here[1]);
        const step = Math.min(
            Math.max(toward / Math.max(steepness ** 2, 1e-9), -most),
            most
        );
        // Seen from its side, a turn stands still where it comes back, so either way is tried
        const better = [step, step / 2, step / 4, most, -most]
            .map((each) => kept(amount + each))
            .find((each) => offAt(each) < off - CLOSE / 10);
        if (better === undefined) return amount;
        amount = better;
    }
    return amount;
}

function distance(a: Seen, b: Seen): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
