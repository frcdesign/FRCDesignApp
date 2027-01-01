/** How much an elevator's or a telescoping arm's stages still overlap once they're all the way out. */
import {
    dot,
    type Frame,
    frame,
    norm,
    scale,
    sub,
    type Vec3
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { type Finding, labelOf } from "./report.ts";
import { length } from "./world.ts";

/** What goes less far isn't a stage, in millimeters: 6 in. */
const LEAST_TRAVEL = 152;
/** The shortest part that a stage slides by, in millimeters: 4 in. */
const LEAST_LENGTH = 100;
/** How far apart a stage and what it slides along can be, sideways, in millimeters: 1 in. */
const BESIDE = 25.4;
/** The least of a stage that stays in what it slides along. Assumed: the library's robots keep 16% and up. */
const LEAST_SHARE = 0.15;
/** And in millimeters, for a short carriage: 3 in. Assumed. */
const LEAST_OVERLAP = 76;
/** How far past a tube's end its bearing block starts, in millimeters: 2 in, as a belt block can be between. */
const PAST_TUBE = 51;

/** A slide that's a stage, by its place in the motion's joints. */
export interface StageSlide {
    joint: number;
    /** Where everything is at each end of its range, with what slides the same way at that end of its own. */
    ends: [Frame[], Frame[]];
    /**
     * How much further it could go at each end, in millimeters: until too little of it is left in what it slides
     * along, or to the end of that where it stays inside.
     */
    unused: [number, number];
}

interface Span {
    from: number;
    to: number;
}

/** A part that's long enough to slide by, where it is at each end of what the slide does. */
interface Long {
    part: Part;
    size: number;
    ends: readonly [Span, Span];
    at: Frame;
}

export function checkSlideOverlap(
    assembly: Assembly,
    findings: Finding[]
): StageSlide[] {
    const { motion, parts, places } = assembly;
    const stages: StageSlide[] = [];
    motion.joints.forEach(({ mover, axis }, joint) => {
        const { type, id } = motion.movers[mover];
        if (type !== "slide") return;
        const back = assembly.movedTo(farthest(assembly, scale(axis, -1)));
        const out = assembly.movedTo(farthest(assembly, axis));
        if (!back || !out) return;
        const blocks = parts.flatMap((part, i) => {
            const place = places[i];
            return isBearingBlock(part) && "at" in place
                ? [{ i, part, at: back[i], on: place.joint }]
                : [];
        });
        const longIn = (isKept: (on: number | undefined) => boolean) =>
            parts.flatMap((part, i): Long[] => {
                const place = places[i];
                if (part.model.fastener || !("at" in place)) return [];
                if (!isKept(place.joint)) return [];
                const ends = [back[i], out[i]] as const;
                const ridden = blocks.filter(({ on }) => on === place.joint);
                return longOf(part, axis, ends, ridden);
            });
        const own = longIn((on) => on === joint);
        if (!own.length) return;
        const [first] = own[0].ends;
        if (own[0].ends[1].from - first.from < LEAST_TRAVEL) return;
        const others = longIn((on) => !isUnder(assembly, on, joint));
        // What it's well into at one end, which it comes out of toward the other
        const rides = own.flatMap((one) =>
            others.flatMap((other) => {
                const overlaps = [0, 1].map((end) =>
                    shared(one.ends[end], other.ends[end])
                );
                const isIn =
                    Math.max(...overlaps) >= Math.min(one.size, other.size) / 2;
                return isIn && isBeside(one, other, axis)
                    ? [{ one, other, overlaps }]
                    : [];
            })
        );
        if (!rides.length) return;
        const held = [0, 1].map((end) =>
            rides.reduce((a, b) => (b.overlaps[end] > a.overlaps[end] ? b : a))
        );
        const least = held
            .map(({ one, other, overlaps }, end) => ({
                parts: [one.part.id, other.part.id],
                overlap: Math.max(0, overlaps[end]),
                wanted: wantedOf(one)
            }))
            .find(({ overlap, wanted }) => overlap < wanted - 0.05);
        const ridden = blocks.filter(({ on }) => on === joint);
        const unusedAt = (end: 0 | 1) => {
            const spans = ridden.map(({ i }) =>
                spanAlong(parts[i], (end ? out : back)[i], axis)
            );
            // Something long that's only bolted on can go past the rail's end, so the one with the least left counts
            const along = rides.filter(
                ({ other }) => other.part === held[end].other.part
            );
            return Math.min(
                ...along.map(({ one, other, overlaps }) => {
                    if (overlaps[end] < overlaps[1 - end] - 1) {
                        return overlaps[end] - wantedOf(one);
                    }
                    const own = [one.ends[end], ...spans];
                    const rail = other.ends[end];
                    return end
                        ? rail.to - Math.max(...own.map(({ to }) => to))
                        : Math.min(...own.map(({ from }) => from)) - rail.from;
                })
            );
        };
        stages.push({
            joint,
            ends: [[...back], [...out]],
            unused: [unusedAt(0), unusedAt(1)]
        });
        if (!least) return;
        const { units } = assembly.file;
        const name = labelOf(id);
        findings.push({
            check: "slide-overlap",
            severity: "consideration",
            parts: least.parts,
            message: least.overlap
                ? `Only ${length(least.overlap, units)} of ${name} is still in what it slides along at the end of its travel.`
                : `${name} comes out of what it slides along.`,
            fix: `Consider ${length(least.wanted, units)} or more: longer tubes, less travel or another stage. That overlap is all that keeps it straight, so with less, it wobbles more and pushes harder on its bearings.`,
            inFile: "At the end of its range, with what slides the same way at the end of its own"
        });
    });
    return stages;
}

/** How much of it has to stay in what it slides along, in millimeters. */
function wantedOf({ size }: Long): number {
    return Math.min(Math.max(LEAST_OVERLAP, LEAST_SHARE * size), size);
}

/** Every driver that slides along an axis at the end of its range furthest that way. */
function farthest({ motion }: Assembly, way: Vec3): Record<string, number> {
    const amounts: Record<string, number> = {};
    for (const { mover, axis } of motion.joints) {
        const { id, type, range, follows } = motion.movers[mover];
        const along = dot(axis, way);
        if (type !== "slide" || !range || follows) continue;
        if (Math.abs(along) < 0.99) continue;
        amounts[id] = along > 0 ? range[1] : range[0];
    }
    return amounts;
}

/** Whether a joint is another, or on it at any depth. */
function isUnder(
    { motion: { joints } }: Assembly,
    joint: number | undefined,
    on: number
): boolean {
    let at = joint;
    while (at !== undefined && at !== on) at = joints[at].parent;
    return at === on;
}

/** Its rollers hold the other stage, and it can reach past the end of its tube. */
function isBearingBlock({ model: { part, choices } }: Part): boolean {
    return (
        part === "elevatorBlocks/elevatorBlock" &&
        !choices?.blockType?.startsWith("BELT")
    );
}

function longOf(
    part: Part,
    axis: Vec3,
    [back, out]: readonly [Frame, Frame],
    blocks: Pick<Long, "part" | "at">[]
): Long[] {
    const [low, high] = part.model.geometry.bounds;
    if (norm(sub(high, low)) < LEAST_LENGTH) return [];
    const tube = spanAlong(part, back, axis);
    if (tube.to - tube.from < LEAST_LENGTH) return [];
    const own = blocks
        .filter((block) => isBeside({ part, at: back }, block, axis))
        .map((block) => spanAlong(block.part, block.at, axis))
        .filter((block) => shared(block, tube) >= -PAST_TUBE);
    const from = Math.min(tube.from, ...own.map((block) => block.from));
    const to = Math.max(tube.to, ...own.map((block) => block.to));
    const gone = dot(sub(out.origin, back.origin), axis);
    return [
        {
            part,
            size: to - from,
            ends: [
                { from, to },
                { from: from + gone, to: to + gone }
            ],
            at: back
        }
    ];
}

function spanAlong(
    { model }: Part,
    { origin, x, y, z }: Frame,
    way: Vec3
): Span {
    const { triangles: t } = model.geometry.mesh;
    const [a, b, c] = [dot(x, way), dot(y, way), dot(z, way)];
    const start = dot(origin, way);
    let [from, to] = [Infinity, -Infinity];
    for (let i = 0; i < t.length; i += 3) {
        const value = start + a * t[i] + b * t[i + 1] + c * t[i + 2];
        if (value < from) from = value;
        if (value > to) to = value;
    }
    return { from, to };
}

function isBeside(
    a: Pick<Long, "part" | "at">,
    b: Pick<Long, "part" | "at">,
    axis: Vec3
): boolean {
    const { x, y } = frame([0, 0, 0], axis);
    return [x, y].every(
        (way) =>
            shared(
                spanAlong(a.part, a.at, way),
                spanAlong(b.part, b.at, way)
            ) >= -BESIDE
    );
}

function shared(a: Span, b: Span): number {
    return Math.min(a.to, b.to) - Math.max(a.from, b.from);
}
