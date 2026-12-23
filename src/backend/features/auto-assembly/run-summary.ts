/** What analytics records of a run, and of a check that found problems. A leaf module: the dashboard imports it. */
import {
    AssemblyJobOutcome,
    AssemblyJobState,
    type AssemblyJobStatus,
    AssemblyTaskState,
    type AutoAssemblyIn,
    assemblyJobOutcome,
    FastenerMode,
    FastenerType,
    HoleEnd,
    HoleStatus,
    type PlannedHole,
    type ProblemKind,
    type ProblemSeverity,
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

/** What was turned to go in from the far end. */
export enum FlipKind {
    NONE = "none",
    /** Circular edges picked. */
    HOLES = "holes",
    /** Every screw to update. */
    SCREWS = "screws"
}

/** A run's setting that has a value of its own, counted per value. */
export enum AssemblyOption {
    /** Screw or rivet (`FastenerType`). */
    FASTENER = "fastener",
    FLIP = "flip",
    /** In inches. */
    MAX_THREAD_DEPTH = "max-thread-depth",
    /** In inches. */
    MAX_LENGTH = "max-length"
}

/** How a run ended. One with nothing to fasten never reached Onshape's writes. */
export enum RunEnd {
    FINISHED = "finished",
    PARTIAL = "partial",
    /** A step failed before anything went in. */
    FAILED = "failed",
    /** Every pick had an error, so no hole planned ready. */
    NOTHING_TO_FASTEN = "nothing-to-fasten"
}

/** What became of a hole a run planned. */
export enum HoleResult {
    /** A screw went in, out the far side. */
    THROUGH = "through",
    /** A screw went in, into threads. */
    TAPPED = "tapped",
    /** A screw went in, to the bottom of a hole without threads. */
    BLIND = "blind",
    /** A rivet went in. */
    RIVETED = "riveted",
    /** It had a plan, but the run stopped before its screw went in. */
    NOT_INSERTED = "not-inserted",
    NO_FIT = "no-fit",
    /** A library screw was already in it. */
    ALREADY_FASTENED = "already-fastened",
    /** Made for another size than the run's screw. */
    SKIPPED = "skipped"
}

/** The holes a screw went into, as against those a run left out. */
export const INSERTED_HOLE_RESULTS = [
    HoleResult.THROUGH,
    HoleResult.TAPPED,
    HoleResult.BLIND,
    HoleResult.RIVETED,
    HoleResult.NOT_INSERTED
] as const;

/** The parts on one screw a run inserted, the screw included. */
export enum FastenerStack {
    SCREW = "screw",
    SCREW_WASHER = "screw-washer",
    NUT = "nut",
    SCREW_WASHER_NUT = "screw-washer-nut",
    NUT_WASHER = "nut-washer",
    BOTH_WASHERS = "both-washers"
}

/** Each part on a screw by its catalog vendor, the screw's always; absent for a part it hasn't. */
export type StackVendors = Partial<Record<RunPartRole, string>> & {
    [RunPartRole.SCREW]: string;
};

/** Screws inserted with the same parts from the same vendors. */
export interface AssemblyStackCount {
    vendors: StackVendors;
    count: number;
}

/** A finished run, as the event log keeps it. */
export interface AssemblyRunSummary {
    pickMethod: PickMethod;
    /** Absent from runs recorded before rivets, which were all screws. */
    fastener?: FastenerType;
    sizing: AssemblySizing;
    flip: FlipKind;
    end: RunEnd;
    /** Inches; an automatic screw's, so absent under manual sizing. */
    maxThreadDepth?: number;
    /** Inches; only under the Max length stop condition. */
    maxLength?: number;
    /** Every planned hole, by what became of it. */
    holes: Partial<Record<HoleResult, number>>;
    /** Holes fastened with a warning: a screw that misses its hole, or no nut. */
    warnedHoles: number;
    /** Every screw inserted, by the parts that went in with it and their vendors. */
    stacks: AssemblyStackCount[];
    inserted: number;
    fastened: number;
    replaced: number;
}

/** A problem a check answered, on a pick keyed by its assembly too. */
export interface CheckedProblem {
    pick: string;
    kind: ProblemKind;
    severity: ProblemSeverity;
}

/** A check that answered problems, as the event log keeps it. */
export interface AssemblyCheckSummary {
    problems: CheckedProblem[];
}

const INCH = 0.0254;

export function summarizeRun(
    request: AutoAssemblyIn,
    status: AssemblyJobStatus
): AssemblyRunSummary {
    const holes = status.holes ?? [];
    const byKey = new Map(holes.map((hole) => [hole.key, hole]));
    const holeCounts: Partial<Record<HoleResult, number>> = {};
    const stacks = new Map<string, AssemblyStackCount>();
    const insertedHoles = new Set<string>();

    for (const screw of status.screws ?? []) {
        const hole = byKey.get(screw.hole);
        const inserted = screw.parts
            .filter((part) => part.path !== undefined)
            .map((part) => part.role);
        // A rivet goes in alone, and makes no stack
        if (hole && inserted.includes(RunPartRole.RIVET)) {
            insertedHoles.add(hole.key);
            continue;
        }
        const vendors = hole && stackVendors(inserted, hole);
        if (!hole || !vendors) continue;
        insertedHoles.add(hole.key);
        const key = JSON.stringify(
            Object.values(RunPartRole).map((role) => vendors[role] ?? "")
        );
        const existing = stacks.get(key);
        if (existing) existing.count += 1;
        else stacks.set(key, { vendors, count: 1 });
    }
    for (const hole of holes) {
        bump(holeCounts, holeResult(hole, insertedHoles.has(hole.key)));
    }

    const { options } = request;
    const isAutomatic = options.mode === FastenerMode.AUTOMATIC;
    const sizing = sizingOf(request);
    return {
        pickMethod: pickMethodOf(request),
        fastener: options.fastener ?? FastenerType.SCREW,
        sizing,
        flip: flipOf(request),
        end: runEnd(status),
        ...(isAutomatic
            ? { maxThreadDepth: inches(options.maxThreadDepth) }
            : {}),
        ...(sizing === AssemblySizing.MAX_LENGTH && options.maxLength
            ? { maxLength: inches(options.maxLength) }
            : {}),
        holes: holeCounts,
        warnedHoles: holes.filter(
            (hole) => hole.status === HoleStatus.READY && hole.warning
        ).length,
        stacks: [...stacks.values()],
        inserted: status.result?.inserted ?? 0,
        fastened: status.result?.fastened ?? 0,
        replaced: status.result?.replaced ?? 0
    };
}

/** To a thousandth, so one value typed two ways counts once. */
function inches(metres: number): number {
    return Math.round((metres / INCH) * 1000) / 1000;
}

function runEnd(status: AssemblyJobStatus): RunEnd {
    // Only a run still going has none, and a summary is made once it ends
    switch (assemblyJobOutcome(status) ?? AssemblyJobOutcome.FAILED) {
        case AssemblyJobOutcome.SUCCESS:
            return RunEnd.FINISHED;
        case AssemblyJobOutcome.PARTIAL:
            return RunEnd.PARTIAL;
        case AssemblyJobOutcome.FAILED: {
            const anyFailed = (status.tasks ?? []).some(
                (task) => task.state === AssemblyTaskState.FAILED
            );
            return status.state === AssemblyJobState.COMPLETE && !anyFailed
                ? RunEnd.NOTHING_TO_FASTEN
                : RunEnd.FAILED;
        }
    }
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

function flipOf(request: AutoAssemblyIn): FlipKind {
    if ((request.flipped?.length ?? 0) > 0) return FlipKind.HOLES;
    return request.flipScrews ? FlipKind.SCREWS : FlipKind.NONE;
}

function holeResult(hole: PlannedHole, inserted: boolean): HoleResult {
    switch (hole.status) {
        case HoleStatus.READY:
            if (!inserted) return HoleResult.NOT_INSERTED;
            return hole.rivet ? HoleResult.RIVETED : endResult(hole.end);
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

/** The stack the parts make; called only with a screw among them. */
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

/** Each inserted part's vendor; undefined when the screw didn't go in. */
function stackVendors(
    inserted: RunPartRole[],
    hole: PlannedHole
): StackVendors | undefined {
    const screw = inserted.includes(RunPartRole.SCREW)
        ? hole.screw?.vendor
        : undefined;
    if (screw === undefined) return undefined;
    const vendors: StackVendors = { [RunPartRole.SCREW]: screw };
    for (const role of inserted) {
        const vendor = choiceOf(role, hole)?.vendor;
        if (vendor !== undefined) vendors[role] = vendor;
    }
    return vendors;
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
        case RunPartRole.RIVET:
            return undefined;
    }
}

function bump<Key extends string>(
    counts: Partial<Record<Key, number>>,
    key: Key
): void {
    counts[key] = (counts[key] ?? 0) + 1;
}
