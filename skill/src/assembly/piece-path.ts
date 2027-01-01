/** What a game piece meets as a sequence takes it along: what it hits, what presses on it, and where nothing does. */
import { axisOf, boundsOnAxis } from "./acts.ts";
import { depthOf } from "./depth.ts";
import {
    add,
    dot,
    type Frame,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { type Held, pieceAt, type Position } from "./motion.ts";
import { holds, overlaps, type Placed } from "./overlap.ts";
import { isGrip } from "./pieces.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import { amountsAlong, type Sequence } from "./sequences.ts";
import { length } from "./world.ts";

/** How far it goes from one place it's looked at to the next, in millimeters, and the most of those in a step. */
const STEP = 6;
const MOST_STILL = 160;
/** While the robot moves as well, every part has to be placed again at each. */
const MOST_MOVING = 24;
/** How many, while it's only carried. */
const CARRIED = 10;
/** Less than this is no way to go, in millimeters. */
const STAYS = 1;
/** A wheel further from it than this has nothing to do with it, in millimeters. */
const NEAR = 12.7;
/** How close a belt is to touch it, in millimeters. */
const TOUCHING = 1;
/** Less than this only just touches, in millimeters: 1/32 in. */
const LIGHT = 0.79;
/** The most one wheel is likely to be meant to squeeze something hard, and anything else, in millimeters: 1/2 and 1-1/2 in. */
const MOST_HARD = 12.7;
const MOST_SOFT = 38.1;
/** It coasts this far with nothing on it, in millimeters: 1 in. */
const COASTS = 25.4;
/** Steeper than this it slides by itself: the sine of 20 degrees. */
const SLIDES = 0.34;
/** Less than this is from going straight where it would give a little, in millimeters. */
const SHALLOW = 0.5;
/** How many of the places it hits something are measured. */
const MEASURED = 5;

const HARD = /pvc|polycarb|abs|hdpe|nylon|acetal|wood|aluminum|steel/i;

interface Sample {
    /** How far it has gone past what holds it, in all, in millimeters. */
    gone: number;
    height: number;
    isHeld: boolean;
    isTouched: boolean;
}

/** What happens on the way to a step. */
interface Leg {
    from: string;
    to: string;
    samples: Sample[];
    /** What it runs into, and how deep, in millimeters. 0 where that can't be told. */
    hits: Map<Part, { depthMm: number; atMm: Vec3 }>;
    /** How far each wheel near it presses in, or misses it by where it's less than 0, in millimeters. */
    squeezes: Map<Part, number>;
    /** Every wheel and belt that touches it. */
    touching: Set<Part>;
}

export interface PiecePathFound {
    sequence: string;
    piece: Part;
    shownBy: readonly string[];
    legs: Leg[];
    /** Where nothing drives it between the first and the last thing that does. */
    gaps: { from: string; to: string; mm: number }[];
}

const found = new WeakMap<Assembly, PiecePathFound[]>();

/** What each sequence's game piece meets. Worked out once, since a scene and a check both ask. */
export function piecePaths(whole: Assembly): PiecePathFound[] {
    const known = found.get(whole);
    if (known) return known;
    const legs = new Map<string, Leg>();
    const paths = whole.sequences.flatMap((sequence): PiecePathFound[] => {
        const { piece, steps, name } = sequence;
        if (!piece) return [];
        const own = steps.slice(1).map((_, i) => {
            // Several sequences often start the same way
            const key = JSON.stringify([
                piece.part.model.key,
                steps.slice(i, i + 2),
                piece.stops.slice(i, i + 2),
                piece.shownBy
            ]);
            const leg = legs.get(key) ?? legOf(whole, sequence, i + 1);
            legs.set(key, leg);
            return leg;
        });
        const { part, shownBy } = piece;
        return [
            {
                sequence: name,
                piece: part,
                shownBy,
                legs: own,
                gaps: gapsIn(own)
            }
        ];
    });
    found.set(whole, paths);
    return paths;
}

/** Every wheel and belt that touches it on the way, by id. */
export function touchingOn({ legs }: PiecePathFound): string[] {
    const all = new Set(legs.flatMap(({ touching }) => [...touching]));
    return [...all].map(({ id }) => id);
}

interface Near {
    part: Part;
    at: Frame;
    box: [Vec3, Vec3];
}

function legOf(whole: Assembly, sequence: Sequence, to: number): Leg {
    const { parts } = whole;
    const { steps, piece } = sequence;
    const { part, stops, shownBy } = piece!;
    const poses = [steps[to - 1].pose, steps[to].pose];
    const positionAt = (share: number) =>
        whole.moveTo(amountsAlong(whole, sequence, to, share)) ??
        whole.positionIn(poses[1]);
    const positions = new Map<number, Position>();
    const isStill = poses[0] === poses[1] && !steps[to].holds;
    const seenAt = (share: number) => {
        const key = isStill ? 1 : share;
        const position = positions.get(key) ?? positionAt(key);
        positions.set(key, position);
        return { position, at: pieceAt(stops, to + share, position) };
    };
    const carrier = carrierOf(whole, shownBy, stops[to].at);
    /** Where it is for what holds it, which goes along with the robot. */
    const inCarrier = (share: number) => {
        const { position, at } = seenAt(share);
        const on = carrier === undefined ? WORLD : position.joints[carrier];
        return within(inverse(on), at);
    };
    const rough = [0, 0.25, 0.5, 0.75, 1].map(inCarrier);
    const travel = rough
        .slice(1)
        .reduce(
            (sum, { origin }, i) => sum + norm(sub(origin, rough[i].origin)),
            0
        );
    const isCarried =
        travel < STAYS && !rough.some((each) => isTurned(each, rough[0]));
    const count = isCarried
        ? isStill
            ? 1
            : CARRIED
        : Math.min(
              Math.max(Math.ceil(travel / STEP), CARRIED),
              isStill ? MOST_STILL : MOST_MOVING
          );
    const leg: Leg = {
        from: poses[0],
        to: poses[1],
        samples: [],
        hits: new Map(),
        squeezes: new Map(),
        touching: new Set()
    };
    const isIn = (each: Part) =>
        !shownBy.includes(each.id) &&
        poses.every((pose) => !whole.isLeftOut(each, pose));
    const others = parts.flatMap((each, i) => (isIn(each) ? [i] : []));
    const framesIn = new Map<Position, Near[]>();
    const nearOnes = (position: Position): Near[] => {
        const known = framesIn.get(position);
        if (known) return known;
        const frames = whole.framesAt(position);
        const placed = others.map((i) => ({
            part: parts[i],
            at: frames[i],
            box: boxAt(parts[i].model.geometry.bounds, frames[i])
        }));
        if (isStill) framesIn.set(position, placed);
        return placed;
    };
    const { mesh, bounds } = part.model.geometry;
    const hitAt = new Map<Part, { piece: Placed; other: Placed }[]>();
    let gone = 0;
    let before = inCarrier(0);
    for (let k = 0; k <= count; k++) {
        const share = k / count;
        const { position, at } = seenAt(share);
        const box = boxAt(bounds, at);
        const here: Placed = { mesh, at };
        const now = inCarrier(share);
        gone += norm(sub(now.origin, before.origin));
        before = now;
        let isTouched = false;
        for (const near of nearOnes(position)) {
            if (!isBeside(box, near.box, NEAR)) continue;
            const other = { mesh: near.part.model.geometry.mesh, at: near.at };
            if (isGrip(near.part)) {
                const squeeze = isBelt(near.part)
                    ? undefined
                    : squeezeOf(near, here);
                if (squeeze !== undefined && squeeze > -NEAR && !isCarried) {
                    const most = leg.squeezes.get(near.part) ?? -Infinity;
                    leg.squeezes.set(near.part, Math.max(most, squeeze));
                }
                const touches =
                    squeeze === undefined
                        ? isBelt(near.part) && isTouching(here, other)
                        : squeeze > 0;
                if (!touches) continue;
                leg.touching.add(near.part);
                isTouched = true;
            } else if (isBeside(box, near.box, 0) && overlaps(here, other)) {
                const some = hitAt.get(near.part) ?? [];
                hitAt.set(near.part, [...some, { piece: here, other }]);
            }
        }
        leg.samples.push({
            gone,
            height: at.origin[2],
            isHeld: isCarried,
            isTouched
        });
    }
    for (const [each, places] of hitAt) {
        const step = Math.max(1, Math.ceil(places.length / MEASURED));
        const depths = places
            .filter((_, i) => i % step === 0)
            .map((place) => ({
                depthMm: depthOf(place.piece, place.other),
                atMm: place.piece.at.origin
            }));
        const deepest = depths.reduce((a, b) =>
            b.depthMm > a.depthMm ? b : a
        );
        if (deepest.depthMm > 0 && deepest.depthMm < SHALLOW) continue;
        leg.hits.set(each, deepest);
    }
    return leg;
}

/** The joint that what holds it moves by, past one that only slides the piece itself. */
function carrierOf(
    { motion: { movers, joints } }: Assembly,
    shownBy: readonly string[],
    { joint }: Held
): number | undefined {
    if (joint === undefined) return undefined;
    const { mover, parent } = joints[joint];
    return shownBy.includes(movers[mover].id) ? parent : joint;
}

function isTurned(a: Frame, b: Frame): boolean {
    return (["x", "y", "z"] as const).some(
        (axis) => dot(a[axis], b[axis]) < 0.9999
    );
}

function isBelt({ entry: { entry } }: Part): boolean {
    return "around" in entry;
}

/** The box around a part's own box where it's placed, which is quicker than around all of its mesh. */
function boxAt([low, high]: readonly [Vec3, Vec3], at: Frame): [Vec3, Vec3] {
    const middle = pointFrom(at, scale(add(low, high), 0.5));
    const half = scale(sub(high, low), 0.5);
    const reach = [0, 1, 2].map(
        (k) =>
            Math.abs(at.x[k]) * half[0] +
            Math.abs(at.y[k]) * half[1] +
            Math.abs(at.z[k]) * half[2]
    ) as Vec3;
    return [sub(middle, reach), add(middle, reach)];
}

function isBeside(
    [low, high]: [Vec3, Vec3],
    [least, most]: [Vec3, Vec3],
    within: number
): boolean {
    return [0, 1, 2].every(
        (k) => low[k] - within <= most[k] && least[k] - within <= high[k]
    );
}

/** How far a wheel's edge goes into a piece, or how far apart they are where it's less than 0. None where it isn't beside it. */
function squeezeOf({ part, at }: Near, piece: Placed): number | undefined {
    const [[left, front, low], [right, back, high]] = boundsOnAxis(part);
    const radius = Math.min(right - left, back - front) / 2;
    const axis = axisOf({ part, at });
    const least = nearestTo(axis, piece, low, high);
    if (least === undefined) return undefined;
    const middle = (low + high) / 2;
    if (!holds(piece, pointFrom(axis, [0, 0, middle]))) return radius - least;
    // Its axis goes out through the piece's ends, which are no measure of how deep it is
    const some = (high - low) / 20;
    const out = nearestTo(axis, piece, middle - some, middle + some);
    return radius + (out ?? 0);
}

/** How close a piece comes to an axis, between two heights along it. */
function nearestTo(
    axis: Frame,
    piece: Placed,
    low: number,
    high: number
): number | undefined {
    const to = within(inverse(axis), piece.at);
    const { triangles: t } = piece.mesh;
    const { origin, x, y, z } = to;
    const own = new Float64Array(9);
    let least = Infinity;
    for (let i = 0; i < t.length; i += 9) {
        for (let n = 0; n < 9; n++) {
            const [at, k] = [i + n - (n % 3), n % 3];
            own[n] =
                origin[k] + t[at] * x[k] + t[at + 1] * y[k] + t[at + 2] * z[k];
        }
        const isPast =
            Math.min(own[2], own[5], own[8]) > high ||
            Math.max(own[2], own[5], own[8]) < low;
        if (isPast) continue;
        // No closer than this, which leaves out nearly all of a part's many triangles
        const reach = Math.max(
            Math.hypot(own[3] - own[0], own[4] - own[1]),
            Math.hypot(own[6] - own[0], own[7] - own[1])
        );
        if (Math.hypot(own[0], own[1]) - reach >= least) continue;
        const corners = [0, 3, 6].map(
            (n): Vec3 => [own[n], own[n + 1], own[n + 2]]
        );
        const beside = clipped(clipped(corners, low, 1), high, -1);
        if (beside.length) least = Math.min(least, toAxis(beside));
    }
    return least === Infinity ? undefined : least;
}

/** What of a flat shape is above a height along Z, or below it where `side` is -1. */
function clipped(
    corners: readonly Vec3[],
    height: number,
    side: 1 | -1
): Vec3[] {
    return corners.flatMap((from, i) => {
        const to = corners[(i + 1) % corners.length];
        const [a, b] = [from, to].map(([, , z]) => (z - height) * side);
        const crossing = (): Vec3 =>
            add(from, scale(sub(to, from), a / (a - b)));
        if (a >= 0) return b >= 0 ? [from] : [from, crossing()];
        return b >= 0 ? [crossing()] : [];
    });
}

/** How close a flat shape comes to the Z axis. */
function toAxis(corners: readonly Vec3[]): number {
    let least = Infinity;
    let sides = 0;
    for (const [i, [ax, ay]] of corners.entries()) {
        const [bx, by] = corners[(i + 1) % corners.length];
        const [dx, dy] = [bx - ax, by - ay];
        const size = dx * dx + dy * dy;
        const share = size
            ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / size))
            : 0;
        least = Math.min(least, Math.hypot(ax + dx * share, ay + dy * share));
        sides += Math.sign(ax * by - ay * bx);
    }
    // The axis goes through it
    return corners.length > 2 && Math.abs(sides) === corners.length ? 0 : least;
}

/** Whether a piece touches a belt, which a flat or a round can do without going into it. */
function isTouching(piece: Placed, belt: Placed): boolean {
    const { x, y } = belt.at;
    const ways = [x, y].flatMap((way) => [
        scale(way, TOUCHING),
        scale(way, -TOUCHING)
    ]);
    return (
        overlaps(piece, belt) ||
        ways.some((way) =>
            overlaps(
                {
                    ...piece,
                    at: { ...piece.at, origin: add(piece.at.origin, way) }
                },
                belt
            )
        )
    );
}

/** Where nothing touches it, holds it or lets it slide, between the first thing that drives it and the last. */
function gapsIn(legs: readonly Leg[]): PiecePathFound["gaps"] {
    let gone = 0;
    const all = legs.flatMap((leg) => {
        const start = gone;
        gone += leg.samples.at(-1)!.gone;
        return leg.samples.map((each) => ({
            ...each,
            gone: start + each.gone,
            leg
        }));
    });
    const first = all.findIndex(({ isTouched }) => isTouched);
    const last = all.findLastIndex(({ isTouched }) => isTouched);
    const gaps: PiecePathFound["gaps"] = [];
    let from: (typeof all)[number] | undefined;
    for (const each of all.slice(Math.max(first, 0), last + 1)) {
        if (!each.isTouched && !each.isHeld) {
            from ??= each;
            continue;
        }
        if (from) {
            const mm = each.gone - from.gone;
            const isSliding = from.height - each.height > mm * SLIDES;
            if (mm > COASTS && !isSliding) {
                gaps.push({ from: from.leg.from, to: each.leg.to, mm });
            }
        }
        from = undefined;
    }
    return gaps;
}

/** What's wrong on the way, but for what a pose by itself already shows. */
export function checkPiecePaths(whole: Assembly, findings: Finding[]): void {
    const { units } = whole.file;
    const inPoses = findings.filter(({ check }) => check === "game-piece");
    const told = new Set<string>();
    const report = (finding: Finding) => {
        // Sequences that start the same way have the same problems
        const key = JSON.stringify([finding.message, finding.parts]);
        if (!told.has(key)) findings.push(finding);
        told.add(key);
    };
    for (const { piece, shownBy, legs, gaps } of piecePaths(whole)) {
        const name = labelOf(piece.id);
        for (const { from, to, hits } of legs) {
            const others = [...hits].filter(
                ([{ id }]) =>
                    !inPoses.some(
                        ({ parts }) =>
                            parts.includes(id) &&
                            parts.some((each) => shownBy.includes(each))
                    )
            );
            if (!others.length) continue;
            const [, { atMm }] = others.reduce((a, b) =>
                b[1].depthMm > a[1].depthMm ? b : a
            );
            const ids = others.map(([{ id }]) => id);
            report({
                check: "piece-path",
                severity: "warning",
                parts: [piece.id, ...ids],
                message: `${name} hits ${listed(ids)} ${way(from, to)}.`,
                fix: "Move what it hits, or change its path if it really goes another way.",
                inFile: "A step for each place it turns makes the path in sequences closer to the real one",
                atMm,
                ...(to === "start" ? {} : { pose: to })
            });
        }
        for (const { from, to, mm } of gaps) {
            report({
                check: "piece-gap",
                severity: "consideration",
                parts: [piece.id],
                message: `Nothing drives ${name} for ${length(mm, units)} ${way(from, to)}.`,
                fix: "Consider rollers closer together than it's long, or a slope steep enough for it to slide."
            });
        }
        checkSqueezes(piece, legs, units, report);
    }
}

function checkSqueezes(
    piece: Part,
    legs: readonly Leg[],
    units: "in" | "mm",
    report: (finding: Finding) => void
): void {
    const name = labelOf(piece.id);
    const most = new Map<Part, number>();
    for (const [wheel, mm] of legs.flatMap(({ squeezes }) => [...squeezes])) {
        most.set(wheel, Math.max(most.get(wheel) ?? -Infinity, mm));
    }
    const isHard = HARD.test(piece.model.material ?? "");
    const limit = isHard ? MOST_HARD : MOST_SOFT;
    // A row is wider than what goes along it, so only its best wheel has to touch
    for (const row of Map.groupBy(most, ([{ entry }]) => entry).values()) {
        const [wheel, mm] = row.reduce((a, b) => (b[1] > a[1] ? b : a));
        if (mm >= LIGHT && mm <= limit) continue;
        const by = length(Math.abs(mm), units);
        report({
            check: "piece-squeeze",
            severity: "consideration",
            parts: [piece.id, wheel.id],
            message:
                mm < 0
                    ? `${labelOf(wheel.id)} misses ${name} by ${by}.`
                    : mm < LIGHT
                      ? `${labelOf(wheel.id)} only squeezes ${name} by ${by}.`
                      : `${labelOf(wheel.id)} squeezes ${name} by ${by}, which is a lot${isHard ? " for something hard" : ""}.`
        });
    }
}

function way(from: string, to: string): string {
    return from === to ? `in ${to}` : `from ${from} to ${to}`;
}

/** What each sequence's game piece goes through, in the file's units, for someone choosing where its rollers go. */
export function pathReport(whole: Assembly) {
    const { units } = whole.file;
    return piecePaths(whole).map(({ sequence, piece, legs, gaps }) => ({
        sequence,
        piece: piece.id,
        steps: legs.map(({ from, to, samples, hits, squeezes, touching }) => ({
            way: `${from} to ${to}`,
            goes: length(samples.at(-1)!.gone, units),
            squeezes: Object.fromEntries(
                [...squeezes].map(([{ id }, mm]) => [id, length(mm, units)])
            ),
            belts: [...touching].filter(isBelt).map(({ id }) => id),
            hits: [...hits].map(([{ id }]) => id)
        })),
        gaps: gaps.map(({ from, to, mm }) => ({
            way: `${from} to ${to}`,
            goes: length(mm, units)
        }))
    }));
}
