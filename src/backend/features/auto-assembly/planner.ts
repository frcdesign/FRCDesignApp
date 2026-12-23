/**
 * Picks the fastener for each hole: pure, from the assembly's holes and the
 * circular edges picked, both in the assembly's coordinates.
 *
 * A rivet goes through the holes on the axis that touch, and grips them all:
 * its grip is their thickness, and a blind hole or one too small stops it.
 *
 * A hole is followed from its circular edge into the parts, through every hole on the
 * same axis, until it ends: in threads (tapped), at the bottom of a hole
 * (blind), or out the far side (through, where a nut goes). It stops past the
 * longest screw made, the maximum length, or the face to stop at, by the stop
 * condition. A screw goes no deeper into threads than the maximum thread depth.
 */
import { Program } from "../library/program";
import {
    type Catalog,
    type CatalogRivetSize,
    type CatalogSize,
    getGrips,
    getRivetHead,
    getHead,
    getRivetSize,
    getLengths,
    getNut,
    getSize,
    getWasher
} from "./catalog";
import {
    FastenerMode,
    type FastenerOptions,
    FastenerType,
    HoleEnd,
    HoleStatus,
    type PlannedHole,
    StopCondition
} from "./contract";
import { type PartChoice, type RivetChoice, type ScrewChoice } from "./studios";
import { type AssemblyPlane } from "./assembly";
import {
    add,
    distanceToLine,
    dot,
    isParallel,
    LINEAR_TOLERANCE,
    scale,
    type Vec3
} from "./geometry";

/** A hole in one part occurrence, from the hole scan, moved into the assembly. */
export interface AssemblyHole {
    occurrencePath: string[];
    origin: Vec3;
    /** Unit. */
    direction: Vec3;
    radius: number;
    /** Along `direction` from `origin`. */
    start: number;
    end: number;
    closedAtStart: boolean;
    closedAtEnd: boolean;
    threaded: boolean;
    majorDiameter?: number;
    /** A Hole feature countersank it. */
    countersunk?: boolean;
    edges: { id: string; at: number }[];
}

/** A circular edge picked to fasten, in the assembly. */
export interface AssemblyCircularEdge {
    key: string;
    occurrencePath: string[];
    edgeId: string;
    center: Vec3;
    /** Unit, out of the part: a fastener goes in against it. */
    normal: Vec3;
    radius: number;
    /** One of a face's circular edges, rather than one picked itself. */
    isFromFace?: boolean;
    /** Fastened from the far end of its holes: the head goes there, the nut here. */
    isFlipped?: boolean;
}

/** A library screw already in the assembly, from Auto Assembly or not: its origin and Z axis. */
export interface PlacedScrew {
    origin: Vec3;
    axis: Vec3;
}

/** An edge a part is fastened to. */
export interface MateEdge {
    occurrencePath: string[];
    edgeId: string;
}

/** A hole's plan, with where its parts go. */
export interface HolePlan {
    planned: PlannedHole;
    circularEdge: AssemblyCircularEdge;
    /** Where the nut seats, out the far side, and the edge it's fastened to. */
    exit?: { point: Vec3; edge: MateEdge; radius: number };
}

/** A hole met along the axis, measured along it from the circular edge. */
interface Segment {
    hole: AssemblyHole;
    near: number;
    far: number;
    closedFar: boolean;
    /** Where each of its edges is along the axis. */
    edges: { id: string; t: number }[];
}

/** The run's options, with the catalog the parts come from, and the plane `StopCondition.FACE` stops at. */
interface PlanOptions extends FastenerOptions {
    catalog: Catalog;
    stopPlane?: AssemblyPlane;
}

/** What a plan takes besides the run's options. */
export interface PlanContext {
    /** The plane `StopCondition.FACE` stops at. */
    stopPlane?: AssemblyPlane;
}

const INCH = 0.0254;

/** A screw goes at least this many diameters into threads, or as far as they go. */
const MIN_ENGAGEMENT_DIAMETERS = 1;

/** How close a hole is to a size's tap drill to be taken for a tapped hole drawn without threads. */
const TAP_DRILL_RATIO = 0.03;

export function planHoles(
    circularEdges: AssemblyCircularEdge[],
    holes: AssemblyHole[],
    placed: PlacedScrew[],
    options: FastenerOptions,
    catalog: Catalog,
    context: PlanContext = {}
): HolePlan[] {
    return circularEdges.map((circularEdge) => {
        const planOptions = { ...options, catalog, ...context };
        if (options.fastener === FastenerType.RIVET) {
            return planRivetHole(circularEdge, holes, placed, planOptions);
        }
        if (!circularEdge.isFlipped) {
            return planHole(circularEdge, holes, placed, planOptions);
        }
        const far = farEnd(circularEdge, holes, planOptions);
        return typeof far === "string"
            ? {
                  planned: {
                      key: circularEdge.key,
                      status: HoleStatus.NO_FIT,
                      reason: far
                  },
                  circularEdge
              }
            : planHole(far, holes, placed, planOptions);
    });
}

/**
 * The circular edge at the far end of the holes a screw from this one would go
 * through, facing back: where a flipped screw's head goes. Keyed as this one,
 * so its plan answers the pick. Why not, when the holes end blind or tapped.
 */
function farEnd(
    circularEdge: AssemblyCircularEdge,
    holes: AssemblyHole[],
    options: PlanOptions
): AssemblyCircularEdge | string {
    const into = scale(circularEdge.normal, -1);
    const segments = alongAxis(circularEdge, into, holes);
    const first = segments.find(
        (segment) =>
            segment.near <= LINEAR_TOLERANCE && segment.far > LINEAR_TOLERANCE
    );
    const size = getSize(options.catalog, options.screw.size);
    if (!first || !size) {
        return "No hole goes into the part from this circular edge.";
    }
    const stack = followStack(segments, first, size, options, undefined);
    if (stack.end !== HoleEnd.THROUGH) {
        return "The hole doesn't go through, so it can't be flipped.";
    }
    const edge = stack.last.edges.find(
        (each) => Math.abs(each.t - stack.depth) < LINEAR_TOLERANCE
    );
    if (!edge) {
        return "No edge on the far side to flip to.";
    }
    return {
        key: circularEdge.key,
        occurrencePath: stack.last.hole.occurrencePath,
        edgeId: edge.id,
        center: add(circularEdge.center, scale(into, stack.depth)),
        normal: into,
        radius: stack.last.hole.radius,
        ...(circularEdge.isFromFace ? { isFromFace: true } : {})
    };
}

/** How far past a size's free clearance a hole is still taken for a clearance hole of it. */
const CLEARANCE_SLACK_RATIO = 0.03;

/**
 * The size a hole is made for: the size its threads are, or whose clearance
 * or tap drill it is. Clearance comes first, since a size's tap drill can be
 * a smaller size's clearance.
 */
export function holeSize(
    hole: AssemblyHole,
    catalog: Catalog
): CatalogSize | undefined {
    if (hole.threaded && hole.majorDiameter !== undefined) {
        const major = hole.majorDiameter;
        return catalog.sizes.find(
            (size) => Math.abs(size.majorDiameter - major) < LINEAR_TOLERANCE
        );
    }
    const diameter = 2 * hole.radius;
    const clearance = catalog.sizes.find(
        (size) =>
            diameter >= size.majorDiameter - LINEAR_TOLERANCE &&
            diameter <= size.freeClearanceDiameter * (1 + CLEARANCE_SLACK_RATIO)
    );
    return (
        clearance ??
        catalog.sizes.find(
            (size) =>
                Math.abs(diameter - size.tapDrillDiameter) <=
                size.tapDrillDiameter * TAP_DRILL_RATIO
        )
    );
}

/** The deepest a flat head or countersunk rivet sits in its countersink, in any size. */
function countersinkAllowance(catalog: Catalog): number {
    return Math.max(
        0,
        ...[...catalog.heads, ...catalog.rivetHeads].flatMap((head) =>
            Object.values(head.sizes).map((each) =>
                each.countersunk ? each.height : 0
            )
        )
    );
}

/** The first hole into the part from the circular edge: at it, or below a countersink in the same part. */
function firstSegment(
    segments: Segment[],
    circularEdge: AssemblyCircularEdge,
    catalog: Catalog
): Segment | undefined {
    // A Hole feature's countersink is above its hole, as deep as a countersunk head is in any size, whatever head is chosen
    const allowance = countersinkAllowance(catalog);
    return segments.find(
        (segment) =>
            segment.far > LINEAR_TOLERANCE &&
            (segment.near <= LINEAR_TOLERANCE ||
                (segment.hole.countersunk === true &&
                    segment.near <= allowance + LINEAR_TOLERANCE &&
                    isSamePart(segment.hole, circularEdge)))
    );
}

/** The circular edge is its countersink's rim only in the hole's own part. */
function isSamePart(hole: AssemblyHole, circularEdge: AssemblyCircularEdge) {
    return (
        hole.occurrencePath.join("/") === circularEdge.occurrencePath.join("/")
    );
}

/** Whether the hole is a thread, clearance or tap drill for this size: `holeSize` names one, where a hole can be several. */
function isMadeFor(hole: AssemblyHole, size: CatalogSize): boolean {
    if (hole.threaded && hole.majorDiameter !== undefined) {
        return (
            Math.abs(size.majorDiameter - hole.majorDiameter) < LINEAR_TOLERANCE
        );
    }
    const diameter = 2 * hole.radius;
    return (
        (diameter >= size.majorDiameter - LINEAR_TOLERANCE &&
            diameter <=
                size.freeClearanceDiameter * (1 + CLEARANCE_SLACK_RATIO)) ||
        Math.abs(diameter - size.tapDrillDiameter) <=
            size.tapDrillDiameter * TAP_DRILL_RATIO
    );
}

function planHole(
    circularEdge: AssemblyCircularEdge,
    holes: AssemblyHole[],
    placed: PlacedScrew[],
    options: PlanOptions
): HolePlan {
    const plan = (planned: Omit<PlannedHole, "key">): HolePlan => ({
        planned: { key: circularEdge.key, ...planned },
        circularEdge
    });
    const into = scale(circularEdge.normal, -1);

    const maxWasher = Math.max(
        ...options.catalog.washers.map((washer) => washer.thickness)
    );
    if (
        placed.some((screw) => isInHole(screw, circularEdge, into, maxWasher))
    ) {
        return plan({ status: HoleStatus.FASTENED });
    }

    const segments = alongAxis(circularEdge, into, holes);
    const first = firstSegment(segments, circularEdge, options.catalog);
    if (!first) {
        return plan({
            status: HoleStatus.NO_FIT,
            reason: "No hole goes into the part from this circular edge."
        });
    }

    const madeFor = holeSize(first.hole, options.catalog);
    const isCountersunk = first.near > LINEAR_TOLERANCE;
    const sized = (planned: Omit<PlannedHole, "key">): HolePlan =>
        plan({
            ...planned,
            ...(madeFor ? { madeFor: madeFor.id } : {}),
            ...(isCountersunk ? { isCountersunk } : {})
        });
    // A face's holes are fastened only where they're made for the screw
    if (circularEdge.isFromFace && madeFor?.id !== options.screw.size) {
        return sized({ status: HoleStatus.SKIPPED });
    }

    const size = getSize(options.catalog, options.screw.size);
    const head = getHead(options.catalog, options.screw.head)?.sizes[
        options.screw.size
    ];
    if (!size || !head) {
        return sized({
            status: HoleStatus.NO_FIT,
            reason: "The head isn't made in this size."
        });
    }
    if (2 * first.hole.radius < size.majorDiameter - LINEAR_TOLERANCE) {
        return sized({
            status: HoleStatus.NO_FIT,
            reason: `The hole is too small for a ${size.name} screw.`
        });
    }

    // Where the axis meets the face to stop at, along it from the circular edge
    let stopAt: number | undefined;
    if (options.stop === StopCondition.FACE) {
        stopAt =
            options.stopPlane &&
            meetsPlane(circularEdge, into, options.stopPlane);
        if (stopAt === undefined || stopAt <= LINEAR_TOLERANCE) {
            return sized({
                status: HoleStatus.NO_FIT,
                reason: options.stopPlane
                    ? "The face to stop at isn't past this hole along its axis."
                    : "Select a face to stop at."
            });
        }
    }
    const stack = followStack(segments, first, size, options, stopAt);
    const end = stack.end;
    const washers = chooseWashers(options, head.countersunk, end);
    const picked = pickScrew(options, size, stack, washers);
    if ("error" in picked) {
        return sized({ status: HoleStatus.NO_FIT, reason: picked.error, end });
    }
    // Picked for another screw than this one: fastened as asked, but said so
    const warning = [
        picked.warning,
        madeFor && !isMadeFor(first.hole, size)
            ? `Made for a ${madeFor.name} screw.`
            : undefined,
        head.countersunk && !isCountersunk
            ? "The hole isn't countersunk for a flat head."
            : undefined,
        !head.countersunk && isCountersunk
            ? "The hole is countersunk for a flat head."
            : undefined
    ]
        .filter((each) => each !== undefined)
        .join(" ");
    const planned: Omit<PlannedHole, "key"> = {
        status: HoleStatus.READY,
        end,
        depth: stack.depth,
        screw: picked.screw,
        ...(warning ? { warning } : {}),
        ...(washers.start ? { screwWasher: washers.start } : {})
    };

    const nut = nutChoice(options, end);
    if (!nut) {
        return sized(planned);
    }
    const exitEdge = stack.last.edges.find(
        (edge) => Math.abs(edge.t - stack.depth) < LINEAR_TOLERANCE
    );
    if (!exitEdge) {
        const noNut =
            "No edge on the far side to fasten a nut to, so it gets no nut.";
        return sized({
            ...planned,
            warning: planned.warning ? `${planned.warning} ${noNut}` : noNut
        });
    }
    return {
        planned: {
            key: circularEdge.key,
            ...planned,
            ...(madeFor ? { madeFor: madeFor.id } : {}),
            ...(isCountersunk ? { isCountersunk } : {}),
            nut,
            ...(washers.end ? { nutWasher: washers.end } : {})
        },
        circularEdge,
        exit: {
            point: add(circularEdge.center, scale(into, stack.depth)),
            edge: {
                occurrencePath: stack.last.hole.occurrencePath,
                edgeId: exitEdge.id
            },
            radius: stack.last.hole.radius
        }
    };
}

function isInHole(
    screw: PlacedScrew,
    circularEdge: AssemblyCircularEdge,
    into: Vec3,
    maxWasherThickness: number
): boolean {
    return (
        isParallel(screw.axis, into) &&
        distanceToLine(screw.origin, circularEdge.center, into) <
            LINEAR_TOLERANCE &&
        // At the circular edge, or seated on a washer above it
        Math.abs(dot(screw.origin, into) - dot(circularEdge.center, into)) <=
            maxWasherThickness + LINEAR_TOLERANCE
    );
}

/** Every hole on the circular edge's axis, as it lies along it, nearest first. */
function alongAxis(
    circularEdge: AssemblyCircularEdge,
    into: Vec3,
    holes: AssemblyHole[]
): Segment[] {
    const t = (point: Vec3) =>
        dot(point, into) - dot(circularEdge.center, into);
    const segments: Segment[] = [];
    for (const hole of holes) {
        if (
            !isParallel(hole.direction, into) ||
            distanceToLine(circularEdge.center, hole.origin, hole.direction) >=
                LINEAR_TOLERANCE
        ) {
            continue;
        }
        const at = (along: number) =>
            t(add(hole.origin, scale(hole.direction, along)));
        const startT = at(hole.start);
        const endT = at(hole.end);
        const forward = startT <= endT;
        segments.push({
            hole,
            near: Math.min(startT, endT),
            far: Math.max(startT, endT),
            closedFar: forward ? hole.closedAtEnd : hole.closedAtStart,
            edges: hole.edges.map((edge) => ({ id: edge.id, t: at(edge.at) }))
        });
    }
    return segments.sort((a, b) => a.near - b.near);
}

/** Whether a hole is tapped for a size: a Hole feature's threads, or a hole drawn at its tap drill. */
function isTappedFor(segment: Segment, size: CatalogSize): boolean {
    if (segment.hole.threaded && segment.hole.majorDiameter !== undefined) {
        return (
            Math.abs(segment.hole.majorDiameter - size.majorDiameter) <
            LINEAR_TOLERANCE
        );
    }
    return (
        Math.abs(2 * segment.hole.radius - size.tapDrillDiameter) <=
        size.tapDrillDiameter * TAP_DRILL_RATIO
    );
}

/** The longest screw the vendor makes in the size and head: the farthest any stack is followed. */
function longestLength(options: PlanOptions): number {
    const { vendor, size, head } = options.screw;
    const lengths = getLengths(
        options.catalog,
        vendor,
        size,
        head,
        options.screw.finish
    );
    return lengths.length > 0 ? lengths[lengths.length - 1].length : 0;
}

/** How far along the axis from the circular edge it meets the plane; none when it runs along it. */
function meetsPlane(
    circularEdge: AssemblyCircularEdge,
    into: Vec3,
    plane: AssemblyPlane
): number | undefined {
    const along = dot(into, plane.normal);
    if (Math.abs(along) < 1e-9) {
        return undefined;
    }
    return (
        (dot(plane.point, plane.normal) -
            dot(circularEdge.center, plane.normal)) /
        along
    );
}

/** The longest an automatic screw may be, when its stop condition limits it. */
function lengthLimit(options: PlanOptions): number | undefined {
    return options.stop === StopCondition.MAX_LENGTH
        ? options.maxLength
        : undefined;
}

/** The deepest a stack is followed: to the face to stop at, if any, and no farther than the longest screw allowed. */
function stopReach(options: PlanOptions, stopAt: number | undefined): number {
    const longest = lengthLimit(options) ?? longestLength(options);
    return stopAt === undefined ? longest : Math.min(stopAt, longest);
}

interface Stack {
    end: HoleEnd;
    /** From the circular edge to where it ends: the far side, or the bottom of the hole. */
    depth: number;
    /** Where threads (or the blind hole the screw ends in) start. */
    engagementStart: number;
    last: Segment;
}

/** Follows the holes from the first until the stack ends. */
function followStack(
    segments: Segment[],
    first: Segment,
    size: CatalogSize,
    options: PlanOptions,
    stopAt: number | undefined
): Stack {
    const limit = stopReach(options, stopAt);
    let reach = first.far;
    let last = first;
    if (first.closedFar) {
        return {
            end: HoleEnd.BLIND,
            depth: first.far,
            engagementStart: 0,
            last
        };
    }
    for (const segment of segments) {
        if (segment === first || segment.far <= reach + LINEAR_TOLERANCE) {
            continue;
        }
        if (segment.near > limit - LINEAR_TOLERANCE) {
            break;
        }
        const isThreaded =
            2 * segment.hole.radius < size.majorDiameter &&
            isTappedFor(segment, size);
        if (isThreaded) {
            return {
                end: HoleEnd.TAPPED,
                depth: segment.far,
                engagementStart: segment.near,
                last: segment
            };
        }
        if (segment.closedFar) {
            return {
                end: HoleEnd.BLIND,
                depth: segment.far,
                engagementStart: segment.near,
                last: segment
            };
        }
        reach = segment.far;
        last = segment;
        if (reach > limit) {
            break;
        }
    }
    return { end: HoleEnd.THROUGH, depth: reach, engagementStart: reach, last };
}

interface Washers {
    start?: PartChoice;
    end?: PartChoice;
    startThickness: number;
    endThickness: number;
}

function thickness(catalog: Catalog, washer: PartChoice | undefined): number {
    return washer
        ? (getWasher(catalog, washer.vendor, washer.size, washer.type)
              ?.thickness ?? 0)
        : 0;
}

/** The screw washer, unless under a flat head, and the nut washer, when there's a nut. */
function chooseWashers(
    options: PlanOptions,
    countersunk: boolean,
    end: HoleEnd
): Washers {
    // A washer can't go under a flat head, which sits in its countersink
    const start = countersunk ? undefined : options.screwWasher;
    const nutEnd = nutChoice(options, end) ? options.nutWasher : undefined;
    return {
        start,
        end: nutEnd,
        startThickness: thickness(options.catalog, start),
        endThickness: thickness(options.catalog, nutEnd)
    };
}

/** The nut, where the screw comes out the far side and one is wanted. */
function nutChoice(options: PlanOptions, end: HoleEnd): PartChoice | undefined {
    return end === HoleEnd.THROUGH ? options.nut : undefined;
}

/** A stack's screw, with what's off about it; or why it gets none. */
type ScrewPick = { screw: ScrewChoice; warning?: string } | { error: string };

/** A distance as a message gives it: inches for FRC, millimetres for FTC. */
function formatDistance(meters: number, program: Program): string {
    return program === Program.FTC
        ? `${Number((meters * 1000).toFixed(1))} mm`
        : `${Number((meters / INCH).toFixed(3))} in`;
}

/** The screw for a stack, or why there's none. */
function pickScrew(
    options: PlanOptions,
    size: CatalogSize,
    stack: Stack,
    washers: Washers
): ScrewPick {
    const made = getLengths(
        options.catalog,
        options.screw.vendor,
        size.id,
        options.screw.head,
        options.screw.finish
    );
    if (made.length === 0) {
        return { error: "The vendor doesn't make this head in this size." };
    }
    const isPreset = options.mode === FastenerMode.PRESET;
    const limit = lengthLimit(options);
    const lengths = isPreset
        ? made.filter((each) => each.id === options.screw.length)
        : made.filter(
              (each) =>
                  limit === undefined || each.length <= limit + LINEAR_TOLERANCE
          );
    if (lengths.length === 0) {
        return {
            error: isPreset
                ? "The vendor doesn't make this length in this size and head."
                : "No screw is made within the maximum length."
        };
    }
    const choose = (lengthId: string): ScrewChoice => ({
        vendor: options.screw.vendor,
        size: size.id,
        head: options.screw.head,
        finish: options.screw.finish,
        length: lengthId,
        // A preset's is chosen with its length; an automatic screw is partly threaded, the standard
        fullyThreaded: isPreset ? options.screw.fullyThreaded : "false"
    });
    const distance = (meters: number) =>
        formatDistance(meters, options.program);
    // Where its tip is, for each length: a flat head's top is flush with the circular edge
    const tip = (length: number) => length - washers.startThickness;

    if (stack.end === HoleEnd.THROUGH) {
        const nut = nutChoice(options, stack.end);
        const nutHeight = nut
            ? (getNut(options.catalog, nut.vendor, nut.size, nut.type)
                  ?.height ?? 0)
            : 0;
        // Flush with the nut's far face engages every thread, a nylock's insert included
        const needed =
            stack.depth + (nut ? washers.endThickness + nutHeight : 0);
        const reaching = lengths.find(
            (each) => tip(each.length) >= needed - LINEAR_TOLERANCE
        );
        if (reaching) {
            return { screw: choose(reaching.id) };
        }
        const longest = lengths[lengths.length - 1];
        const named = isPreset
            ? `The ${longest.name} screw`
            : limit !== undefined
              ? `The longest screw within the maximum length, ${longest.name},`
              : `The longest screw, ${longest.name},`;
        return {
            error: `${named} is ${distance(needed - tip(longest.length))} too short to reach through ${nut ? "the nut" : "the parts"}.`
        };
    }

    // Into threads, or a blind hole: as far in as fits, short of a bottom if it has one
    const bottom =
        stack.end === HoleEnd.BLIND || stack.last.closedFar
            ? stack.depth - size.pitch
            : Infinity;
    // A preset is its own length, so only automatic stops at the maximum thread depth
    const maxDepth = isPreset
        ? Infinity
        : stack.engagementStart + options.maxThreadDepth;
    const deepest = Math.min(bottom, maxDepth);
    const shallowest =
        stack.engagementStart +
        Math.min(
            stack.depth - stack.engagementStart,
            MIN_ENGAGEMENT_DIAMETERS * size.majorDiameter,
            isPreset ? Infinity : options.maxThreadDepth
        );
    const over = (length: number) => Math.max(0, tip(length) - deepest);
    const under = (length: number) => Math.max(0, shallowest - tip(length));
    const fitsWithin = (limit: number) =>
        lengths.filter(
            (each) =>
                tip(each.length) <= limit + LINEAR_TOLERANCE &&
                under(each.length) <= LINEAR_TOLERANCE
        );
    // As deep as fits without coming out the far side; then, through threads, the shortest that comes out of it
    const inside = fitsWithin(Math.min(stack.depth, deepest));
    if (inside.length > 0) {
        return { screw: choose(inside[inside.length - 1].id) };
    }
    const [outside] = fitsWithin(deepest);
    if (outside) {
        return { screw: choose(outside.id) };
    }

    // None fits, so the one that misses by least, with a warning that says by how much
    const closest = lengths.reduce((best, each) =>
        over(each.length) + under(each.length) <
        over(best.length) + under(best.length)
            ? each
            : best
    );
    const named = isPreset
        ? `The ${closest.name} screw`
        : `The closest screw, ${closest.name},`;
    const tipAt = tip(closest.length);
    let warning: string;
    if (tipAt > bottom + LINEAR_TOLERANCE) {
        warning = `${named} is ${distance(tipAt - bottom)} too long, so it bottoms out in the hole.`;
    } else if (over(closest.length) > LINEAR_TOLERANCE) {
        warning = `${named} goes ${distance(tipAt - maxDepth)} past the maximum thread depth.`;
    } else {
        const into = distance(Math.max(0, tipAt - stack.engagementStart));
        warning =
            stack.end === HoleEnd.TAPPED
                ? `${named} is ${distance(under(closest.length))} too short: it goes only ${into} into the threads.`
                : `${named} is ${distance(under(closest.length))} too short: it goes only ${into} into the hole.`;
    }
    return { screw: choose(closest.id), warning };
}

/** How far past a rivet's diameter a hole is still taken for its: a #7 drill for a 3/16 in rivet. */
const RIVET_HOLE_SLACK_RATIO = 0.1;

/** The rivet size a hole is drilled for: from its diameter up to a little over it. */
export function rivetHoleSize(
    hole: AssemblyHole,
    catalog: Catalog
): CatalogRivetSize | undefined {
    const diameter = 2 * hole.radius;
    return catalog.rivetSizes.find(
        (size) =>
            diameter >= size.diameter - LINEAR_TOLERANCE &&
            diameter <= size.diameter * (1 + RIVET_HOLE_SLACK_RATIO)
    );
}

/** The holes a rivet goes through from the first: those that touch, out the far side; or why it can't. */
function followRivetStack(
    segments: Segment[],
    first: Segment,
    size: CatalogRivetSize,
    reachLimit: number
): { depth: number } | { error: string } {
    const blind = "The hole is blind, and a rivet goes through.";
    const tooSmall = `A hole along the axis is too small for a ${size.name} rivet.`;
    if (first.closedFar) {
        return { error: blind };
    }
    let reach = first.far;
    for (const segment of segments) {
        if (segment === first || segment.far <= reach + LINEAR_TOLERANCE) {
            continue;
        }
        // A gap: what's past it isn't held
        if (segment.near > reach + LINEAR_TOLERANCE || reach > reachLimit) {
            break;
        }
        if (2 * segment.hole.radius < size.diameter - LINEAR_TOLERANCE) {
            return { error: tooSmall };
        }
        if (segment.closedFar) {
            return { error: blind };
        }
        reach = segment.far;
    }
    return { depth: reach };
}

/** A rivet's hole: its grip, the stack's thickness, picked or checked against its grip range. */
function planRivetHole(
    circularEdge: AssemblyCircularEdge,
    holes: AssemblyHole[],
    placed: PlacedScrew[],
    options: PlanOptions
): HolePlan {
    const plan = (planned: Omit<PlannedHole, "key">): HolePlan => ({
        planned: { key: circularEdge.key, ...planned },
        circularEdge
    });
    const into = scale(circularEdge.normal, -1);
    const maxWasher = Math.max(
        0,
        ...options.catalog.washers.map((washer) => washer.thickness)
    );
    if (placed.some((each) => isInHole(each, circularEdge, into, maxWasher))) {
        return plan({ status: HoleStatus.FASTENED });
    }
    const segments = alongAxis(circularEdge, into, holes);
    const first = firstSegment(segments, circularEdge, options.catalog);
    if (!first) {
        return plan({
            status: HoleStatus.NO_FIT,
            reason: "No hole goes into the part from this circular edge."
        });
    }
    const choice = options.rivet;
    const size = choice && getRivetSize(options.catalog, choice.size);
    const madeFor = rivetHoleSize(first.hole, options.catalog);
    const isCountersunk = first.near > LINEAR_TOLERANCE;
    const sized = (planned: Omit<PlannedHole, "key">): HolePlan =>
        plan({
            ...planned,
            ...(madeFor ? { madeFor: madeFor.id } : {}),
            ...(isCountersunk ? { isCountersunk } : {})
        });
    if (circularEdge.isFromFace && madeFor?.id !== choice?.size) {
        return sized({ status: HoleStatus.SKIPPED });
    }
    const grips = choice ? getGrips(options.catalog, choice) : [];
    const head =
        choice && getRivetHead(options.catalog, choice.head, choice.size);
    if (!choice || !size || !head || grips.length === 0) {
        return sized({
            status: HoleStatus.NO_FIT,
            reason: "The vendor doesn't make this rivet."
        });
    }
    if (2 * first.hole.radius < size.diameter - LINEAR_TOLERANCE) {
        return sized({
            status: HoleStatus.NO_FIT,
            reason: `The hole is too small for a ${size.name} rivet.`
        });
    }
    const longest = grips[grips.length - 1];
    const stack = followRivetStack(segments, first, size, longest.maxGrip);
    if ("error" in stack) {
        return sized({ status: HoleStatus.NO_FIT, reason: stack.error });
    }
    const { depth } = stack;
    const distance = (meters: number) =>
        formatDistance(meters, options.program);
    const isPreset = options.mode === FastenerMode.PRESET;
    const grip = isPreset
        ? grips.find((each) => each.id === choice.grip)
        : grips.find((each) => each.maxGrip >= depth - LINEAR_TOLERANCE);
    if (!grip) {
        return sized({
            status: HoleStatus.NO_FIT,
            end: HoleEnd.THROUGH,
            depth,
            reason: isPreset
                ? "The vendor doesn't make this grip in this size."
                : `The longest rivet, ${longest.name} grip, is ${distance(depth - longest.maxGrip)} too short for the parts.`
        });
    }
    if (depth > grip.maxGrip + LINEAR_TOLERANCE) {
        return sized({
            status: HoleStatus.NO_FIT,
            end: HoleEnd.THROUGH,
            depth,
            reason: `The ${grip.name} grip rivet is ${distance(depth - grip.maxGrip)} too short for the parts.`
        });
    }
    const warning = [
        depth < grip.minGrip - LINEAR_TOLERANCE
            ? `The ${grip.name} grip rivet is ${distance(grip.minGrip - depth)} too long to set tight.`
            : undefined,
        madeFor && madeFor.id !== size.id
            ? `Made for a ${madeFor.name} rivet.`
            : undefined,
        !madeFor ? `The hole is loose for a ${size.name} rivet.` : undefined,
        head.countersunk && !isCountersunk
            ? "The hole isn't countersunk for a countersunk rivet."
            : undefined,
        !head.countersunk && isCountersunk
            ? "The hole is countersunk for a countersunk rivet."
            : undefined
    ]
        .filter((each) => each !== undefined)
        .join(" ");
    const rivet: RivetChoice = { ...choice, grip: grip.id };
    return sized({
        status: HoleStatus.READY,
        end: HoleEnd.THROUGH,
        depth,
        rivet,
        ...(warning ? { warning } : {})
    });
}
