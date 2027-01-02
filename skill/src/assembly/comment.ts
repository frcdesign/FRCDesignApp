/** What people and AIs say about an assembly. A leaf: the viewer reads it too. */
import type { WirePath } from "./file.ts";

export type Author = "team" | "ai";

/**
 * What a comment is after: whatever suits it, a small fix, a large update, an answer, ways to go, an experiment modeled in a
 * copy, or nothing. Saved comments and agents name these, so an id stays as it is when its name in the app changes.
 */
export const COMMENT_TYPES = [
    "auto",
    "change",
    "update",
    "question",
    "idea",
    "proposal",
    "note"
] as const;
export type CommentType = (typeof COMMENT_TYPES)[number];

/** How far to model a proposal: plain blocks of about the right size, or real parts. */
export const PROPOSAL_DETAILS = ["blocks", "full"] as const;
export type ProposalDetail = (typeof PROPOSAL_DETAILS)[number];

/** What a reply holds beside its words. */
export interface ReplyExtras {
    /** The ids of the parts it's about, as the comment's own are named. */
    parts?: string[];
    /** Ways to go, for the team to pick from. */
    options?: string[];
}

export interface CommentMessage extends ReplyExtras {
    by: Author;
    /** Who wrote it, or whose AI did, where that's known. */
    name?: string;
    /** When, as an ISO time. */
    at: string;
    text: string;
    /** The hosted robot's version it was written on. */
    version?: number;
}

/** Where the viewer looked from, in meters. */
export interface CommentView {
    /** From what it looks at to the eye. */
    direction: [number, number, number];
    target: [number, number, number];
    /** How much of the model fits down the picture. */
    height: number;
}

/** A path for wires that someone drew on a plate or a tube, as `wirePaths` has one. */
export interface DrawnPath {
    /** Which side of a tube. */
    face?: WirePath["face"];
    /** Whether it's under the plate, rather than on top. */
    under?: boolean;
    units: "in" | "mm";
    /** In the part's own axes, as its holes are. */
    at: [number, number][];
}

/**
 * An edge or a face someone picked out, a zip tie, or a path they drew for wires. In its part's own axes and meters, so that
 * it's found again on a changed part.
 */
export interface TaggedGeometry {
    /** The part's id. */
    part: string;
    kind: "edge" | "circle" | "face" | "tie" | "path";
    /** A circle's or a tie's middle, a path's start, or a point on it. */
    at: [number, number, number];
    /** What a zip tie is called, as a wire's `through` has it, or the path in the file that this one is in place of. */
    name?: string;
    path?: DrawnPath;
    /** Which way a face points where `at` is. */
    normal?: [number, number, number];
    /** A circle's. */
    radius?: number;
}

export interface NewComment {
    text: string;
    /** `auto` without. */
    type?: CommentType;
    /** What a proposal asks for. */
    detail?: ProposalDetail;
    /** The ids of the parts it's about. */
    parts: string[];
    /** The words of an article it's about. */
    quote?: string;
    /** Those behind what's drawn on its picture, which someone may not have meant: for an AI to go by. */
    drawnOn?: string[];
    /** Where on its first part its pin is, in that part's axes and meters. */
    pin?: [number, number, number];
    /** What of its parts it's about. */
    tagged?: TaggedGeometry[];
    pose?: string;
    /** How far each part that moves had been dragged, where that wasn't to a pose. In its file's units, or degrees. */
    moved?: Record<string, number>;
    view?: CommentView;
}

export interface Comment extends Omit<NewComment, "text"> {
    id: string;
    type: CommentType;
    status: "open" | "resolved";
    /** Whether it has a screenshot, drawn on or not. */
    hasPicture: boolean;
    /** Whether an AI has said it's on it, and hasn't answered yet. */
    isWorking?: boolean;
    /** The first is the comment, and the rest replies. */
    messages: CommentMessage[];
}

/** A comment as it's seen from an assembly, which can be on one inside it. */
export interface PlacedComment extends Comment {
    /** The assembly it's on, as `AssemblyDocument` has it. */
    file: string;
}

/** Whether it's the AI's turn: the team wrote last, it's still open, and it isn't a note they left themselves. */
export function needsReply({
    status,
    type,
    messages
}: Pick<Comment, "status" | "type" | "messages">): boolean {
    const isNote = type === "note" && messages[0].by === "team";
    return status === "open" && !isNote && messages.at(-1)?.by === "team";
}

/** So that two agents never answer the same one. */
export const IS_TAKEN =
    "An agent is already on that one, so leave it alone. If that's you, say you're on it again.";

/** How long an AI is taken to be on a comment once it says so, since one that stops says nothing. */
export const WORKING_MINUTES = 30;

export function isStillWorking(since: Date): boolean {
    return since > workingSince();
}

/** When one that said so then is taken to have stopped. */
export function stopsWorking(since: Date): Date {
    return new Date(since.getTime() + WORKING_MINUTES * 60_000);
}

/** One that said so by then has stopped. */
export function workingSince(): Date {
    return new Date(Date.now() - WORKING_MINUTES * 60_000);
}

export const NOT_OPEN = "That comment is resolved.";

/** Whether only the team can resolve it, since whoever asked decides if they understand, what to do, or if a large update is right. */
export function isTeamsToResolve(type: CommentType, askedBy: Author): boolean {
    return type !== "auto" && type !== "change" && askedBy === "team";
}

export const TEAMS_TO_RESOLVE =
    "Only the team resolves its own large updates, questions, ideas, proposals and notes. Reply, and leave it open.";
