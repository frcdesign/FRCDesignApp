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
): void {
    const { motion, parts, places } = assembly;
    motion.joints.forEach(({ mover, axis }, joint) => {
        const { type, id } = motion.movers[mover];
        if (type !== "slide") return;
        const back = assembly.movedTo(farthest(assembly, scale(axis, -1)));
        const out = assembly.movedTo(farthest(assembly, axis));
        if (!back || !out) return;
        const longIn = (isKept: (on: number | undefined) => boolean) =>
            parts.flatMap((part, i): Long[] => {
                const place = places[i];
                if (part.model.fastener || !("at" in place)) return [];
                if (!isKept(place.joint)) return [];
                return longOf(part, axis, [back[i], out[i]]);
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
        const least = [0, 1]
            .map((end) =>
                rides.reduce((a, b) =>
                    b.overlaps[end] > a.overlaps[end] ? b : a
                )
            )
            .map(({ one, other, overlaps }, end) => ({
                parts: [one.part.id, other.part.id],
                overlap: Math.max(0, overlaps[end]),
                wanted: Math.min(
                    Math.max(LEAST_OVERLAP, LEAST_SHARE * one.size),
                    one.size
                )
            }))
            .find(({ overlap, wanted }) => overlap < wanted - 0.05);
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

function longOf(part: Part, axis: Vec3, [back, out]: [Frame, Frame]): Long[] {
    const [low, high] = part.model.geometry.bounds;
    if (norm(sub(high, low)) < LEAST_LENGTH) return [];
    const { from, to } = spanAlong(part, back, axis);
    if (to - from < LEAST_LENGTH) return [];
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

function isBeside(a: Long, b: Long, axis: Vec3): boolean {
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
