import { type BarRow } from "./cut-list";

/** Lengths of stock cut the same way; all in meters. */
export interface PlannedStick {
    /** How many are cut this way. */
    count: number;
    /** Longest first. */
    cuts: { length: number; count: number }[];
    /** What's left over at its end. */
    left: number;
}

export interface CutPlan {
    sticks: PlannedStick[];
    /** Pieces longer than the stock. */
    tooLong: number;
}

/** Rounding, well under what a saw can hold. */
const TOLERANCE = 1e-6;

function toCuts(pieces: number[]): PlannedStick["cuts"] {
    const cuts: PlannedStick["cuts"] = [];
    for (const length of pieces) {
        const last = cuts.at(-1);
        if (last && Math.abs(last.length - length) < TOLERANCE) {
            last.count += 1;
        } else {
            cuts.push({ length, count: 1 });
        }
    }
    return cuts;
}

/**
 * Fits the cuts onto as few lengths of stock as putting each, longest first,
 * on the first with room gives: rarely more than one over the fewest possible.
 * `kerf` is what the saw takes between two pieces.
 */
export function planCuts(
    rows: BarRow[],
    stockLength: number,
    kerf: number
): CutPlan {
    const pieces = rows
        .flatMap((row) => Array.from({ length: row.count }, () => row.length))
        .sort((a, b) => b - a);
    const sticks: { pieces: number[]; used: number }[] = [];
    let tooLong = 0;
    for (const piece of pieces) {
        if (piece > stockLength + TOLERANCE) {
            tooLong += 1;
            continue;
        }
        const stick = sticks.find(
            (each) => each.used + kerf + piece <= stockLength + TOLERANCE
        );
        if (stick) {
            stick.pieces.push(piece);
            stick.used += kerf + piece;
        } else {
            sticks.push({ pieces: [piece], used: piece });
        }
    }

    const planned = new Map<string, PlannedStick>();
    for (const { pieces: cut, used } of sticks) {
        const key = cut
            .map((length) => Math.round(length / TOLERANCE))
            .join("|");
        const same = planned.get(key);
        if (same) {
            same.count += 1;
        } else {
            planned.set(key, {
                count: 1,
                cuts: toCuts(cut),
                left: Math.max(0, stockLength - used)
            });
        }
    }
    return { sticks: [...planned.values()], tooLong };
}
