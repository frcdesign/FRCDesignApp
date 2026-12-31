/** Puts a device back together that another CAD program drew as loose pieces, such as a Pigeon's board and housing. */
import { type Frame, inverse, norm, sub, type Vec3, within } from "./frames.ts";
import { type Geometry, together } from "./geometry.ts";
import type { Loader } from "./load.ts";
import type { Recognized, Recognizer } from "./recognize.ts";

/** A shape in an assembly, where it is. */
export interface Piece {
    name: string;
    geometry: Geometry;
    at: Frame;
}

export interface Whole<T extends Piece> {
    /** The piece named after it. */
    named: T;
    others: T[];
    own: Recognized;
}

/** How far apart two of its pieces can be, and how much bigger than it they can be together, in millimeters. */
const TOUCHING = 1;
const LARGER = 2;

/** Each device that several of these pieces make, by the name of one. */
export function wholesIn<T extends Piece>(
    loader: Loader,
    recognizer: Recognizer,
    all: readonly T[]
): Whole<T>[] {
    // A team's own block is seldom a piece of what it's bolted to
    const pieces = all.filter(({ name }) => !recognizer.isOwn(name));
    const used = new Set<T>();
    const found: Whole<T>[] = [];
    for (const named of pieces) {
        if (used.has(named)) continue;
        for (const device of recognizer.matcher.wholes(named.name)) {
            const { part, record } = device;
            const model = loader.modelOf({ part, choices: record.values });
            if (!model) continue;
            const others = around(
                named,
                pieces.filter((each) => !used.has(each)),
                sizeOf(model.geometry.bounds)
            );
            if (!others.length) continue;
            const own = recognizer.fitted([device], named.name, () =>
                asOne(named, others)
            );
            if (!own) continue;
            [named, ...others].forEach((each) => used.add(each));
            found.push({ named, others, own });
            break;
        }
    }
    return found;
}

/** Every piece as one shape, in the first's axes. */
export function asOne(first: Piece, others: readonly Piece[]): Geometry {
    const back = inverse(first.at);
    return together(
        [first, ...others].map(({ geometry, at }) => ({
            geometry,
            at: within(back, at)
        }))
    );
}

/** The pieces touching one, and those touching them, that something this big has room for. */
function around<T extends Piece>(
    first: T,
    pieces: readonly T[],
    size: number[]
): T[] {
    const back = inverse(first.at);
    let bounds = first.geometry.bounds;
    const middle = middleOf(bounds);
    let left = pieces
        .filter((each) => each !== first)
        .map((piece) => {
            const { geometry, at } = piece;
            const moved = together([{ geometry, at: within(back, at) }]).bounds;
            return {
                piece,
                bounds: moved,
                far: norm(sub(middleOf(moved), middle))
            };
        })
        .filter(({ far }) => far < size[2])
        .sort((a, b) => a.far - b.far);
    const found: T[] = [];
    for (;;) {
        const next = left.find((each) => {
            const both = sizeOf(joined(bounds, each.bounds));
            return (
                isTouching(bounds, each.bounds) &&
                both.every((length, i) => length <= size[i] + LARGER)
            );
        });
        if (!next) return found;
        bounds = joined(bounds, next.bounds);
        found.push(next.piece);
        left = left.filter((each) => each !== next);
    }
}

type Bounds = Geometry["bounds"];

export function isTouching(
    [lowA, highA]: Bounds,
    [lowB, highB]: Bounds
): boolean {
    return lowA.every(
        (low, i) => low <= highB[i] + TOUCHING && lowB[i] <= highA[i] + TOUCHING
    );
}

function joined([lowA, highA]: Bounds, [lowB, highB]: Bounds): Bounds {
    return [
        lowA.map((each, i) => Math.min(each, lowB[i])) as Vec3,
        highA.map((each, i) => Math.max(each, highB[i])) as Vec3
    ];
}

function middleOf([low, high]: Bounds): Vec3 {
    return low.map((each, i) => (each + high[i]) / 2) as Vec3;
}

/** Shortest first, since it can lie any way. */
function sizeOf([low, high]: Bounds): number[] {
    return high.map((each, i) => each - low[i]).sort((a, b) => a - b);
}
