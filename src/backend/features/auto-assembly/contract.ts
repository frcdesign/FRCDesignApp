/** What Auto Assembly's routes take and answer. A leaf module: the client imports it. */
import type { Program } from "../library/program";
import { type ElementPath } from "../../lib/onshape/path";
import { type Selection } from "../configurations/contract";
import {
    type PartChoice,
    type RivetChoice,
    type ScrewChoice,
    type StudioInput
} from "./studios";

/** What goes in each hole: a screw, with its washers and nut, or a rivet. */
export enum FastenerType {
    SCREW = "screw",
    RIVET = "rivet"
}

export enum FastenerMode {
    /** Long enough for each hole, from what it goes through. */
    AUTOMATIC = "automatic",
    /** One length, wherever it's put. */
    PRESET = "preset"
}

/** Where an automatic screw's stack ends. */
export enum StopCondition {
    /** Through every hole on the axis, gaps and all. */
    ALL_HOLES = "all-holes",
    /** Within the maximum length (`maxLength`). */
    MAX_LENGTH = "max-length",
    /** At a planar face picked to stop at (`stopFace`), where each hole's axis meets it. */
    FACE = "face"
}

/** Inches, so the defaults read as the round numbers they are. */
export const DEFAULT_MAX_LENGTH = 3 * 0.0254;
export const DEFAULT_MAX_THREAD_DEPTH = 0.5 * 0.0254;

export interface FastenerOptions {
    program: Program;
    /** A screw when absent. */
    fastener?: FastenerType;
    mode: FastenerMode;
    /** Its length is the preset's, and automatic picks one in its place. */
    screw: ScrewChoice;
    /** Under the head; none when absent. */
    screwWasher?: PartChoice;
    /** Where the screw comes out the far side; none when absent. */
    nut?: PartChoice;
    /** Under the nut; only with one. */
    nutWasher?: PartChoice;
    stop: StopCondition;
    /** Metres; the longest an automatic screw may be; with `StopCondition.MAX_LENGTH` only. */
    maxLength?: number;
    /** Metres; the farthest an automatic screw goes past where threads, or a blind hole, start. */
    maxThreadDepth: number;
    /** With `FastenerType.RIVET` only: its grip is the preset's, and automatic picks one in its place. */
    rivet?: RivetChoice;
}

/** What the picks are: faces to fasten every hole in, the holes' own edges, or library screws or rivets to replace. */
export enum SelectionMode {
    FACES = "faces",
    LOCATIONS = "locations",
    SCREWS = "screws"
}

/** An edge or face picked in the assembly. */
export interface SelectedEntity {
    occurrencePath: string[];
    /** Its deterministic id in the Part Studio it's from. */
    entityId: string;
    entityType: SelectedEntityType;
}

export enum SelectedEntityType {
    EDGE = "EDGE",
    FACE = "FACE",
    /** A whole part, as a screw to replace is picked. */
    BODY = "BODY"
}

export interface AutoAssemblyIn {
    assembly: ElementPath;
    selectionMode: SelectionMode;
    /** Faces to fasten every hole in, or the holes' edges, by `selectionMode`. */
    targets: SelectedEntity[];
    /** The edges of holes in `targets` to leave out; faces only. */
    excluded: SelectedEntity[];
    /** Picks on library screws to take out, with their washers and nuts, or on rivets, by `options.fastener`; each is fastened again. */
    replaced: SelectedEntity[];
    /** The planar face `StopCondition.FACE` stops at; only with it. */
    stopFace?: SelectedEntity;
    /** Circular edges in `targets` fastened from the far end of their holes. */
    flipped?: SelectedEntity[];
    /** Every screw in `replaced` goes in from the other end of its holes. */
    flipScrews?: boolean;
    options: FastenerOptions;
}

/** The picks to check as they're made; with `options`, each hole is planned as a run would. */
export interface PickCheckIn {
    assembly: ElementPath;
    selectionMode: SelectionMode;
    targets: SelectedEntity[];
    excluded: SelectedEntity[];
    replaced: SelectedEntity[];
    stopFace?: SelectedEntity;
    flipped?: SelectedEntity[];
    flipScrews?: boolean;
    options?: FastenerOptions;
    /**
     * The screw's inputs that still follow the picks, none set by hand. Where
     * the picks would change one, no problem is answered: the form follows,
     * and checks again with the screw it will run with.
     */
    followed?: StudioInput[];
}

export enum ProblemSeverity {
    /** It won't be fastened or replaced as asked. */
    ERROR = "error",
    /** It will be, but not as well as it should: a screw that doesn't fit, say. */
    WARNING = "warning"
}

/** What kind of problem a pick has, as analytics counts them. */
export enum ProblemKind {
    /** A target that gave no circular edge. */
    NOT_A_HOLE = "not-a-hole",
    /** A face none of whose holes is made for the screw's size. */
    NO_HOLE_OF_SIZE = "no-hole-of-size",
    /** A hole that won't plan ready. */
    NO_FIT = "no-fit",
    /** A hole that plans ready, with a warning. */
    HOLE_WARNING = "hole-warning",
    /** A hole with a library screw in it already. */
    ALREADY_FASTENED = "already-fastened",
    /** An edge to exclude that isn't a hole in the faces picked. */
    NOT_IN_FACES = "not-in-faces",
    STOP_FACE = "stop-face",
    /** A screw to update that isn't one. */
    NOT_A_SCREW = "not-a-screw",
    /** A screw to update whose hole won't plan ready. */
    SCREW_NO_FIT = "screw-no-fit"
}

/** Why a pick won't be fastened or replaced as asked, or what's off about how it will be, keyed as the client keys its rows. */
export interface PickProblem {
    /** The pick's part path, joined with "/", then "|" and its id. */
    key: string;
    message: string;
    severity: ProblemSeverity;
}

/** Auto Assembly's, with what kind it is. */
export interface AssemblyPickProblem extends PickProblem {
    kind: ProblemKind;
}

export interface PickCheckOut {
    /** None while `isFollowing`. */
    problems: AssemblyPickProblem[];
    /** The form is about to follow the picks to another screw, and check again. */
    isFollowing?: boolean;
    /** The size the first picked hole is made for: what Size follows until it's chosen by hand. */
    holeSize?: string;
    /** Whether that hole is countersunk: what Head follows until it's chosen by hand. */
    isHoleCountersunk?: boolean;
    /** The first screw to update and what's on it: what the form follows until it's chosen by hand. */
    existingScrew?: ExistingScrew;
    /** The first rivet to update, as its studio's inputs: what the form follows until it's chosen by hand. */
    existingRivet?: Selection;
}

/** A library screw in the assembly and the washers and nut on its axis, each as its studio's inputs; absent where there's none. */
export interface ExistingScrew {
    screw: Selection;
    screwWasher?: Selection;
    nut?: Selection;
    nutWasher?: Selection;
}

/** Which of the form's lists a pick was made in. */
export enum PickList {
    TARGETS = "targets",
    EXCLUDED = "excluded",
    REPLACED = "replaced",
    STOP_FACE = "stop-face"
}

/** A pick a run was given, with its problem, as the check would have marked it. */
export interface RunPick {
    list: PickList;
    entity: SelectedEntity;
    problem?: Omit<AssemblyPickProblem, "key">;
}

export enum HoleStatus {
    READY = "ready",
    /** A library screw is already in it. */
    FASTENED = "fastened",
    /** Nothing in the catalog fits, or reaches far enough within the maximum length. */
    NO_FIT = "no-fit",
    /** A hole in a face picked, made for another size than the run's screw: left alone. */
    SKIPPED = "skipped"
}

/** How a fastener ends. */
export enum HoleEnd {
    /** Out the far side, where a nut goes. */
    THROUGH = "through",
    /** In threads. */
    TAPPED = "tapped",
    /** At the bottom of a hole without threads. */
    BLIND = "blind"
}

export interface PlannedHole {
    /** The circular edge's occurrence path and edge id, joined. */
    key: string;
    status: HoleStatus;
    /** Why it can't be fastened, in words, when it can't. */
    reason?: string;
    /** The screw size the hole is made for, where it's one the catalog has. */
    madeFor?: string;
    /** Its circular edge is a countersink's rim: the hole is made for a flat head. */
    isCountersunk?: boolean;
    /** What's off about how it's fastened, in words: a screw that doesn't fit as it should, or no nut. */
    warning?: string;
    end?: HoleEnd;
    /** Metres, from the circular edge to where the stack ends. */
    depth?: number;
    screw?: ScrewChoice;
    screwWasher?: PartChoice;
    nut?: PartChoice;
    nutWasher?: PartChoice;
    /** In place of a screw and its parts, on a rivet run. */
    rivet?: RivetChoice;
}

/** Places the parts FeatureScripts in the assembly declared. */
export interface DeclaredPartsIn {
    assembly: ElementPath;
    /** The parts to place, by key; every one when absent. */
    parts?: string[];
    /** Parts seated on the far side of their hole, facing the other way. */
    flipped?: string[];
}

/** Which parts the assembly's FeatureScripts declared, as a run would find them. */
export interface DeclaredCheckIn {
    assembly: ElementPath;
}

export interface DeclaredCheckOut {
    parts: DeclaredPart[];
}

/** What a run does: fasten picked holes, or place declared parts. Absent on a status means fasteners. */
export enum AssemblyRunKind {
    FASTENERS = "fasteners",
    DECLARED_PARTS = "declared-parts"
}

export enum DeclaredPartStatus {
    READY = "ready",
    /** The part is already on its connector. */
    PLACED = "placed",
    /** The library has no such part, or it can't be fastened; `reason` says which. */
    UNPLACEABLE = "unplaceable"
}

/** A part a FeatureScript declared, and what a run did with it. */
export interface DeclaredPart {
    /** Its host's occurrence path and its connector's id, joined. */
    key: string;
    /** As its declaration names it. */
    name: string;
    status: DeclaredPartStatus;
    /** Why it can't be placed, in words. */
    reason?: string;
    /** What's off about how it's placed, in words: a screw that doesn't fit its holes as it should. */
    warning?: string;
    /** A screw's nut, where it comes out the far side of its holes. */
    nut?: { name: string; path?: string[]; isFastened?: boolean };
    /** The part it attaches to. */
    hostPath: string[];
    /** Whether it can be flipped: its hole has a far side. */
    canFlip: boolean;
    /** Seated on the far side of its hole. */
    isFlipped?: boolean;
    /** Its occurrence path in the assembly, once inserted. */
    path?: string[];
    /** Whether it's mated on its connector. */
    isFastened?: boolean;
}

/** The assembly a run fastens in, as its status is keyed. */
export function assemblyKey(assembly: ElementPath): string {
    return `${assembly.documentId}|${assembly.instanceId}|${assembly.elementId}`;
}

/** The steps of a run, in the order it takes them. */
export enum AssemblyTaskAction {
    INDEX = "index",
    /** Skipped when no screw to replace has a new plan. */
    REMOVE = "remove",
    INSERT = "insert",
    FASTEN = "fasten"
}

export enum AssemblyTaskState {
    PENDING = "pending",
    RUNNING = "running",
    DONE = "done",
    FAILED = "failed",
    /** Not tried, since an earlier step failed or left it nothing to do. */
    SKIPPED = "skipped"
}

export interface AssemblyTask {
    action: AssemblyTaskAction;
    state: AssemblyTaskState;
    /** Why it failed, written for the user. */
    reason?: string;
    /** What it left undone, though it finished, written for the user. */
    warning?: string;
}

/** A run's steps, none started. */
export function pendingTasks(): AssemblyTask[] {
    return Object.values(AssemblyTaskAction).map((action) => ({
        action,
        state: AssemblyTaskState.PENDING
    }));
}

export enum AssemblyJobState {
    /** No run has been started in this assembly, or the last one aged out. */
    NONE = "none",
    RUNNING = "running",
    COMPLETE = "complete",
    FAILED = "failed"
}

/** What a run did: all of it, or as far as it got before it stopped. */
export interface AssemblyJobResult {
    /** Parts inserted. */
    inserted: number;
    /** Parts fastened to where they sit. */
    fastened: number;
    /** Screws updated: taken out, with their washers and nuts, for new ones. */
    replaced: number;
}

/** What a part a run inserts is, in the stack on its hole. */
export enum RunPartRole {
    SCREW_WASHER = "screw-washer",
    SCREW = "screw",
    NUT_WASHER = "nut-washer",
    NUT = "nut",
    /** Alone in its hole. */
    RIVET = "rivet"
}

/** A part a run inserts, as it goes. */
export interface RunPart {
    role: RunPartRole;
    /** Its occurrence path in the assembly, once inserted. */
    path?: string[];
    /** Whether it's mated where it sits. */
    isFastened?: boolean;
}

/** A screw a run puts in a hole, with the parts that go with it. */
export interface RunScrew {
    /** The planned hole's key. */
    hole: string;
    /** Whether it updates a screw already there, which is deleted first. */
    isUpdate: boolean;
    parts: RunPart[];
}

export interface AssemblyJobStatus {
    state: AssemblyJobState;
    /** Absent on a fastener run. */
    kind?: AssemblyRunKind;
    jobId?: string;
    tasks?: AssemblyTask[];
    /** Each screw the run puts in, once its parts are known. */
    screws?: RunScrew[];
    /** Each hole picked, and what it got or why it got nothing, once indexed. */
    holes?: PlannedHole[];
    /** Each pick, with its problem, once indexed. */
    picks?: RunPick[];
    /** Each declared part a declared-parts run found, once indexed. */
    declared?: DeclaredPart[];
    result?: AssemblyJobResult;
    /** Why the whole run stopped, when it did. Written for the user. */
    error?: string;
    /** When it ended, in epoch milliseconds. */
    finishedAt?: number;
}

export enum AssemblyJobOutcome {
    SUCCESS = "success",
    /** Some holes or parts weren't done, after something was. */
    PARTIAL = "partial",
    FAILED = "failed"
}

/** How a finished run went; undefined while there is nothing finished. */
export function assemblyJobOutcome(
    status: AssemblyJobStatus | undefined
): AssemblyJobOutcome | undefined {
    if (
        status?.state !== AssemblyJobState.COMPLETE &&
        status?.state !== AssemblyJobState.FAILED
    ) {
        return undefined;
    }
    const inserted = status.result?.inserted ?? 0;
    const anyFailed = (status.tasks ?? []).some(
        (task) => task.state === AssemblyTaskState.FAILED
    );
    const allReady =
        (status.holes ?? []).every(
            (hole) => hole.status !== HoleStatus.NO_FIT && !hole.warning
        ) &&
        (status.declared ?? []).every(
            (part) => part.status !== DeclaredPartStatus.UNPLACEABLE
        );
    const allFastened = (status.result?.fastened ?? 0) === inserted;
    if (
        status.state === AssemblyJobState.COMPLETE &&
        !anyFailed &&
        allReady &&
        allFastened
    ) {
        return AssemblyJobOutcome.SUCCESS;
    }
    return inserted > 0
        ? AssemblyJobOutcome.PARTIAL
        : AssemblyJobOutcome.FAILED;
}
