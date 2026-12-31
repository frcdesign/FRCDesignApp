import type { Units } from "./file.ts";
import {
    type Frame,
    inverse,
    pointFrom,
    scale,
    type Vec3,
    within
} from "./frames.ts";
import { type Finding, labelOf } from "./report.ts";
import { isShaft, shaftSize } from "./shaft-slide.ts";
import { length, moved, near, type World } from "./world.ts";

/** Off by less than this, in millimeters, is the same place: some CAD puts each side's parts a little differently. */
const SAME = 1;
/** Reaching this much further at one end, in millimeters, looks like a mistake: more than 1/16 in, and up to 1 in. */
const [LEAST, MOST] = [2, 26];
/** How many pairs of parts on a shaft have to agree on where its middle is. */
const LEAST_PAIRS = 2;

/** What's on a shaft's axis, and from where to where along it, in millimeters. */
interface OnAxis {
    from: number;
    to: number;
    /** How far out from the axis. */
    radius: number;
}

/** Shafts with the same parts on both sides that go further into those at one end. */
export function checkShaftEnds(
    worlds: readonly World[],
    units: Units,
    findings: Finding[]
): void {
    for (const shaft of worlds.filter(isShaft)) {
        const { at, long } = shaftSize(shaft);
        const spread = [-MOST, 0, MOST].map((by) =>
            moved(shaft, scale(at.z, by))
        );
        const parts = worlds.flatMap((world): OnAxis[] => {
            if (isShaft(world) || world.part.model.fastener) return [];
            if (!spread.some((each) => near(each, world))) return [];
            const found = onAxis(world, at);
            return found ? [found] : [];
        });
        const middle = middleOf(parts, long / 2);
        if (middle === undefined) continue;
        const [start, end] = [middle, long - middle];
        const by = Math.abs(end - start);
        if (by < LEAST || by > MOST) continue;
        const [from, to] =
            end > start ? [2 * middle, long] : [0, 2 * middle - long];
        const beside = parts.filter(
            (part) => part.to > from + SAME && part.from < to - SAME
        );
        // Bare, it may be to turn by hand. What's only on that side, such as a gear or an encoder, needs it
        const isMistake =
            beside.length > 0 &&
            beside.every((part) =>
                parts.some((other) => mirrors(part, other, middle))
            );
        if (!isMistake) continue;
        const { id } = shaft.part;
        findings.push({
            check: "uneven-shaft",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} reaches ${length(by, units)} further on one side than the other, but both sides have the same parts.`,
            fix: `Consider moving it ${length(by / 2, units)} toward its shorter side, or cutting ${length(by, units)} off its longer end, so that both sides hold as much of it.`,
            atMm: shaft.at.origin
        });
    }
}

/** Where most pairs of the same part, one toward each end, have the middle. */
function middleOf(
    parts: readonly OnAxis[],
    center: number
): number | undefined {
    const [low, high] = [
        parts.filter(({ from, to }) => (from + to) / 2 < center),
        parts.filter(({ from, to }) => (from + to) / 2 > center)
    ];
    const pairs = low.flatMap((one) =>
        high
            .filter((other) => isSame(one, other))
            .map((other) => ({
                middle: (one.from + one.to + other.from + other.to) / 4,
                apart: other.from - one.from
            }))
            .filter(({ middle }) => Math.abs(middle - center) < MOST)
    );
    const agreeing = (at: number) =>
        pairs.filter(({ middle }) => Math.abs(middle - at) < SAME);
    const best = pairs
        .map(({ middle }) => agreeing(middle))
        .reduce((a, b) => (b.length > a.length ? b : a), []);
    // Those furthest apart are what its ends go into
    const [outer] = best.toSorted((a, b) => b.apart - a.apart);
    return best.length >= LEAST_PAIRS ? outer.middle : undefined;
}

function isSame(one: OnAxis, other: OnAxis): boolean {
    return (
        Math.abs(one.radius - other.radius) < SAME &&
        Math.abs(one.to - one.from - (other.to - other.from)) < SAME
    );
}

function mirrors(one: OnAxis, other: OnAxis, middle: number): boolean {
    return (
        isSame(one, other) &&
        Math.abs(one.from + other.to - 2 * middle) < 2 * SAME
    );
}

/** A part whose middle is on a shaft's axis. */
function onAxis({ part, at }: World, axis: Frame): OnAxis | undefined {
    const { triangles } = part.model.geometry.mesh;
    const own = within(inverse(axis), at);
    const least = [Infinity, Infinity, Infinity];
    const most = [-Infinity, -Infinity, -Infinity];
    let radius = 0;
    for (let i = 0; i < triangles.length; i += 3) {
        const spot: Vec3 = [triangles[i], triangles[i + 1], triangles[i + 2]];
        const point = pointFrom(own, spot);
        for (let n = 0; n < 3; n++) {
            least[n] = Math.min(least[n], point[n]);
            most[n] = Math.max(most[n], point[n]);
        }
        radius = Math.max(radius, Math.hypot(point[0], point[1]));
    }
    const off = [0, 1].map((n) => (least[n] + most[n]) / 2);
    return Math.hypot(...off) < SAME
        ? { from: least[2], to: most[2], radius }
        : undefined;
}
