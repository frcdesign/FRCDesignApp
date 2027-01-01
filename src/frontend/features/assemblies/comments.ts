import type {
    NewComment,
    PlacedComment
} from "../../../../skill/src/assembly/comment.ts";
import type { ScenePart } from "../../../../skill/src/assembly/scene.ts";
import type { Plate } from "./plates";

/** An assembly's comments, wherever they're kept. */
export interface CommentStore {
    /** The oldest first. */
    comments: PlacedComment[];
    /** Why there are none to show yet; absent once they've been read. */
    unread?: Unread;
    /** `picture` is a PNG, in base 64. */
    add: (comment: NewComment & { picture?: string }) => Promise<void>;
    reply: (comment: PlacedComment, reply: CommentReply) => Promise<void>;
    pictureUrl: (comment: PlacedComment) => string;
    /** Whether a comment can ask for a proposal. */
    canPropose: boolean;
    /** Why no AI is about to answer; absent where one is, or that isn't known. */
    notHeard?: NotHeard;
    /** What was modeled for a comment; absent where proposals aren't kept. */
    proposalsFor?: (comment: PlacedComment) => CommentProposal[];
    /** The versions made for a comment, the oldest first; absent where there are none to look at. */
    changesFor?: (comment: PlacedComment) => CommentChange[];
}

export interface Unread {
    isFailed: boolean;
    retry: () => void;
}

export interface NotHeard {
    /** The AI status, as the page's navbar has it. */
    label: string;
    /** Shows how to have one listen. */
    onOpen: () => void;
}

export interface CommentChange {
    number: number;
    /** When, as an ISO time. */
    at: string;
    note?: string;
    /** Shows what's different in it. */
    onOpen: () => void;
}

export interface CommentProposal {
    id: string;
    name: string;
    onOpen: () => void;
}

export interface CommentReply {
    text?: string;
    status?: PlacedComment["status"];
}

/** The parts some names are of: a part's own, an entry's for all its copies, or an assembly's. */
export function partsOf(
    parts: readonly ScenePart[],
    names: readonly string[]
): ScenePart[] {
    const named = new Set(names);
    const isInside = (entry: string) => {
        for (let i = entry.indexOf("/"); i > 0; i = entry.indexOf("/", i + 1)) {
            if (named.has(entry.slice(0, i))) return true;
        }
        return false;
    };
    return parts.filter(
        ({ id, entry }) => named.has(id) || named.has(entry) || isInside(entry)
    );
}

/** Whether a comment names something that isn't there, such as a part since renamed or taken out. */
export function isGone(parts: readonly ScenePart[], name: string): boolean {
    return partsOf(parts, [name]).length === 0;
}

/** The fewest names for some parts: an entry's where every copy of it is there. */
export function namesOf(
    parts: readonly ScenePart[],
    picked: ReadonlySet<string>
): string[] {
    const isWhole = (entry: string) =>
        parts.every((part) => part.entry !== entry || picked.has(part.id));
    return [
        ...new Set(
            parts
                .filter(({ id }) => picked.has(id))
                .map(({ id, entry }) => (isWhole(entry) ? entry : id))
        )
    ];
}

/** The open comments that name a plate, rather than an assembly it's in. */
export function openOnPlate(
    store: CommentStore | undefined,
    { parts }: Pick<Plate, "parts">,
    { entry }: ScenePart
): PlacedComment[] {
    const names = new Set([...parts, entry]);
    return (store?.comments ?? []).filter(
        (comment) =>
            comment.status === "open" &&
            comment.parts.some((name) => names.has(name))
    );
}
