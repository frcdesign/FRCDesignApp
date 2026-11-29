/** What analytics records of a run. A leaf module: the dashboard imports it. */
import {
    AssemblyJobOutcome,
    type AssemblyJobStatus,
    type AutoAssemblyIn,
    assemblyJobOutcome,
    FastenerMode,
    HoleEnd,
    HoleStatus,
    type PlannedHole,
    RunPartRole,
    SelectionMode,
    StopCondition
} from "./contract";
import { type PartChoice, type ScrewChoice } from "./studios";

/** How the holes were picked. Faces split by whether any of their edges were excluded. */
export enum PickMethod {
    FACES = "faces",
    FACES_EXCLUDING = "faces-excluding",
    CIRCULAR_EDGES = "circular-edges",
    EXISTING_SCREWS = "existing-screws"
}

/** How screws were sized: automatic, by its stop condition, or one length by hand. */
export enum AssemblySizing {
    ALL_HOLES = "all-holes",
    MAX_LENGTH = "max-length",
    FACE = "face",
    MANUAL = "manual"
}

/** What became of a hole a run planned. */
export enum HoleResult {
    /** A screw went in, out the far side. */
    THROUGH = "through",
    /** A screw went in, into threads. */
    TAPPED = "tapped",
    /** A screw went in, to the bottom of a hole without threads. */
    BLIND = "blind",
    /** It had a plan, but the run stopped before its screw went in. */
    NOT_INSERTED = "not-inserted",
    NO_FIT = "no-fit",
    /** A library screw was already in it. */
    ALREADY_FASTENED = "already-fastened",
    /** Made for another size than the run's screw. */
    SKIPPED = "skipped"
}

/** The parts on one screw a run inserted, the screw included. */
export enum FastenerStack {
    SCREW = "screw",
    SCREW_WASHER = "screw-washer",
    NUT = "nut",
    SCREW_WASHER_NUT = "screw-washer-nut",
    NUT_WASHER = "nut-washer",
    BOTH_WASHERS = "both-washers"
}

/** One kind of part a run inserted, and how many. `variant` is a screw's head, or a washer's or nut's type. */
export interface AssemblyPartCount {
    role: RunPartRole;
    vendor: string;
    size: string;
    variant: string;
    count: number;
}

/** A finished run, as the event log keeps it. */
export interface AssemblyRunSummary {
    pickMethod: PickMethod;
    sizing: AssemblySizing;
    /** Whether any hole or screw was turned to go in from the far end. */
    flipped: boolean;
    outcome: AssemblyJobOutcome;
    /** Every planned hole, by what became of it. */
    holes: Partial<Record<HoleResult, number>>;
    /** Holes fastened with a warning: a screw that misses its hole, or no nut. */
    warnedHoles: number;
    /** Every screw inserted, by the parts that went in with it. */
    stacks: Partial<Record<FastenerStack, number>>;
    parts: AssemblyPartCount[];
    inserted: number;
    fastened: number;
    replaced: number;
}

export function summarizeRun(
    request: AutoAssemblyIn,
    status: AssemblyJobStatus
): AssemblyRunSummary {
    const holes = status.holes ?? [];
    const byKey = new Map(holes.map((hole) => [hole.key, hole]));
    const holeCounts: Partial<Record<HoleResult, number>> = {};
    const stacks: Partial<Record<FastenerStack, number>> = {};
    const parts = new Map<string, AssemblyPartCount>();
    const insertedHoles = new Set<string>();

    for (const screw of status.screws ?? []) {
        const hole = byKey.get(screw.hole);
        const inserted = screw.parts
            .filter((part) => part.path !== undefined)
            .map((part) => part.role);
        if (!hole || !inserted.includes(RunPartRole.SCREW)) continue;
        insertedHoles.add(hole.key);
        bump(stacks, stackOf(inserted));
        for (const role of inserted) {
            const count = partCount(role, hole);
            if (!count) continue;
            const key = [role, count.vendor, count.size, count.variant].join(
                "|"
            );
            const existing = parts.get(key);
            if (existing) existing.count += 1;
            else parts.set(key, count);
        }
    }
    for (const hole of holes) {
        bump(holeCounts, holeResult(hole, insertedHoles.has(hole.key)));
    }

    return {
        pickMethod: pickMethodOf(request),
        sizing: sizingOf(request),
        flipped:
            (request.flipped?.length ?? 0) > 0 || (request.flipScrews ?? false),
        // Only a run still going has none, and a summary is made once it ends
        outcome: assemblyJobOutcome(status) ?? AssemblyJobOutcome.FAILED,
        holes: holeCounts,
        warnedHoles: holes.filter(
            (hole) => hole.status === HoleStatus.READY && hole.warning
        ).length,
        stacks,
        parts: [...parts.values()],
        inserted: status.result?.inserted ?? 0,
        fastened: status.result?.fastened ?? 0,
        replaced: status.result?.replaced ?? 0
    };
}

function pickMethodOf(request: AutoAssemblyIn): PickMethod {
    switch (request.selectionMode) {
        case SelectionMode.FACES:
            return request.excluded.length > 0
                ? PickMethod.FACES_EXCLUDING
                : PickMethod.FACES;
        case SelectionMode.LOCATIONS:
            return PickMethod.CIRCULAR_EDGES;
        case SelectionMode.SCREWS:
            return PickMethod.EXISTING_SCREWS;
    }
}

function sizingOf(request: AutoAssemblyIn): AssemblySizing {
    if (request.options.mode === FastenerMode.PRESET) {
        return AssemblySizing.MANUAL;
    }
    switch (request.options.stop) {
        case StopCondition.ALL_HOLES:
            return AssemblySizing.ALL_HOLES;
        case StopCondition.MAX_LENGTH:
            return AssemblySizing.MAX_LENGTH;
        case StopCondition.FACE:
            return AssemblySizing.FACE;
    }
}

function holeResult(hole: PlannedHole, inserted: boolean): HoleResult {
    switch (hole.status) {
        case HoleStatus.READY:
            return inserted ? endResult(hole.end) : HoleResult.NOT_INSERTED;
        case HoleStatus.NO_FIT:
            return HoleResult.NO_FIT;
        case HoleStatus.FASTENED:
            return HoleResult.ALREADY_FASTENED;
        case HoleStatus.SKIPPED:
            return HoleResult.SKIPPED;
    }
}

function endResult(end: HoleEnd | undefined): HoleResult {
    switch (end) {
        case HoleEnd.THROUGH:
            return HoleResult.THROUGH;
        case HoleEnd.TAPPED:
            return HoleResult.TAPPED;
        // A ready hole always has an end; blind is what's left
        case HoleEnd.BLIND:
        case undefined:
            return HoleResult.BLIND;
    }
}

/** The stack the inserted parts make; called only with a screw among them. */
export function stackOf(roles: RunPartRole[]): FastenerStack {
    const has = (role: RunPartRole) => roles.includes(role);
    const screwWasher = has(RunPartRole.SCREW_WASHER);
    if (!has(RunPartRole.NUT)) {
        return screwWasher ? FastenerStack.SCREW_WASHER : FastenerStack.SCREW;
    }
    if (has(RunPartRole.NUT_WASHER)) {
        return screwWasher
            ? FastenerStack.BOTH_WASHERS
            : FastenerStack.NUT_WASHER;
    }
    return screwWasher ? FastenerStack.SCREW_WASHER_NUT : FastenerStack.NUT;
}

function partCount(
    role: RunPartRole,
    hole: PlannedHole
): AssemblyPartCount | undefined {
    const choice = choiceOf(role, hole);
    if (!choice) return undefined;
    return {
        role,
        vendor: choice.vendor,
        size: choice.size,
        variant: "head" in choice ? choice.head : choice.type,
        count: 1
    };
}

function choiceOf(
    role: RunPartRole,
    hole: PlannedHole
): ScrewChoice | PartChoice | undefined {
    switch (role) {
        case RunPartRole.SCREW:
            return hole.screw;
        case RunPartRole.SCREW_WASHER:
            return hole.screwWasher;
        case RunPartRole.NUT:
            return hole.nut;
        case RunPartRole.NUT_WASHER:
            return hole.nutWasher;
    }
}

function bump<Key extends string>(
    counts: Partial<Record<Key, number>>,
    key: Key
): void {
    counts[key] = (counts[key] ?? 0) + 1;
}
