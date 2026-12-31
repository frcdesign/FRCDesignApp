/** What's said about hosted robots and the examples: words in D1, and pictures in R2 apart from the robot's files, which publishing clears. */
import {
    and,
    asc,
    count,
    eq,
    isNotNull,
    isNull,
    lte,
    ne,
    or
} from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { HttpStatus } from "http-status-ts";
import {
    type Author,
    type CommentMessage,
    IS_TAKEN,
    isStillWorking,
    isTeamsToResolve,
    NOT_OPEN,
    type PlacedComment,
    TEAMS_TO_RESOLVE,
    workingSince
} from "../../../../skill/src/assembly/comment.ts";
import type { Reply } from "../../../../skill/src/assembly/comment-schema.ts";
import {
    relinkAbout,
    relinkExtras,
    type Rename
} from "../../../../skill/src/assembly/relink.ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import {
    MAX_COMMENT_MESSAGES,
    MAX_DESIGN_COMMENTS,
    type NewDesignComment,
    type DesignManifest
} from "./contract";
import { deleteWithPrefix } from "./files";
import {
    designCommenters,
    designCommentMessages,
    designComments,
    designMethods
} from "./schema";
import { newestNumber } from "./versions";

type CommentRow = typeof designComments.$inferSelect;

/** What comments are on. */
export interface Commented {
    id: string;
    /** Absent for an example. */
    teamId?: string;
    isArticle?: true;
    /** The robot it's a proposal for. */
    proposalFor?: string | null;
    manifest: {
        documents: Pick<DesignManifest["documents"][number], "file">[];
    } | null;
}

/** Who writes, and for whom. */
export interface Writer {
    by: Author;
    userId: string;
    /** Which of their agents, when it's one. */
    agentId?: string;
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function picturePrefix(designId: string): string {
    return `aster-comments/${designId}/`;
}

/** Keeps the name someone's comments are shown under, for when they aren't here to ask. */
export async function saveUserName(
    db: Db,
    userId: string,
    name: string
): Promise<void> {
    await db
        .insert(designCommenters)
        .values({ userId, name })
        .onConflictDoUpdate({
            target: designCommenters.userId,
            set: { name },
            setWhere: ne(designCommenters.name, name)
        });
}

/** Every comment on a robot, the oldest first. Whose each is goes only to people, not to their agents. */
export async function listComments(
    db: Db,
    design: Commented,
    reader: Author
): Promise<PlacedComment[]> {
    const rows = await db
        .select({
            comment: designComments,
            message: designCommentMessages,
            name: designCommenters.name
        })
        .from(designComments)
        .innerJoin(
            designCommentMessages,
            eq(designCommentMessages.commentId, designComments.id)
        )
        .leftJoin(
            designCommenters,
            eq(designCommenters.userId, designCommentMessages.userId)
        )
        .where(eq(designComments.designId, design.id))
        .orderBy(asc(designCommentMessages.id));
    const comments = new Map<string, PlacedComment>();
    for (const { comment, message, name } of rows) {
        const { id, file, status, type, about, hasPicture, workingAt } =
            comment;
        const found = comments.get(id) ?? {
            ...about,
            id,
            file,
            status,
            type,
            hasPicture,
            isWorking:
                (status === "open" &&
                    workingAt !== null &&
                    isStillWorking(workingAt)) ||
                undefined,
            messages: [] as CommentMessage[]
        };
        found.messages.push({
            by: message.by,
            name: reader === "team" ? (name ?? undefined) : undefined,
            at: message.at.toISOString(),
            text: message.text,
            ...message.extras,
            version: message.version ?? undefined
        });
        comments.set(id, found);
    }
    return [...comments.values()];
}

export async function getComment(
    db: Db,
    design: Commented,
    id: string
): Promise<CommentRow> {
    const comment = await db
        .select()
        .from(designComments)
        .where(eq(designComments.id, id))
        .get();
    if (comment?.designId !== design.id) {
        throw handledError("No such comment.", HttpStatus.NOT_FOUND);
    }
    return comment;
}

export async function addComment(
    db: Db,
    bucket: R2Bucket,
    design: Commented,
    { file, text, type, picture, ...about }: NewDesignComment,
    { by, userId }: Writer
): Promise<void> {
    if (!design.manifest?.documents.some((each) => each.file === file)) {
        throw handledError(
            "What that's about isn't there anymore.",
            HttpStatus.CONFLICT
        );
    }
    const existing = await db
        .select({ value: count() })
        .from(designComments)
        .where(eq(designComments.designId, design.id))
        .get();
    if ((existing?.value ?? 0) >= MAX_DESIGN_COMMENTS) {
        throw handledError(
            `A robot can have ${MAX_DESIGN_COMMENTS} comments.`,
            HttpStatus.CONFLICT
        );
    }
    const id = crypto.randomUUID();
    // First, since a comment is seen once its row is there
    if (picture !== undefined) {
        await bucket.put(picturePrefix(design.id) + id, toPng(picture));
    }
    await db.batch([
        db.insert(designComments).values({
            id,
            designId: design.id,
            file,
            status: "open",
            type: type ?? "auto",
            about,
            hasPicture: picture !== undefined
        }),
        db.insert(designCommentMessages).values({
            commentId: id,
            by,
            userId,
            at: new Date(),
            text,
            version: newestNumber(design.id)
        })
    ]);
}

export async function replyTo(
    db: Db,
    comment: CommentRow,
    { text, status, ...extras }: Reply,
    { by, userId, agentId }: Writer
): Promise<void> {
    const { workingAt, workingBy } = comment;
    if (
        by === "ai" &&
        workingAt &&
        isStillWorking(workingAt) &&
        workingBy !== agentId
    ) {
        throw handledError(IS_TAKEN, HttpStatus.CONFLICT);
    }
    if (by === "ai" && status === "resolved") {
        const first = await db
            .select({ by: designCommentMessages.by })
            .from(designCommentMessages)
            .where(eq(designCommentMessages.commentId, comment.id))
            .orderBy(asc(designCommentMessages.id))
            .get();
        if (isTeamsToResolve(comment.type, first?.by ?? "team")) {
            throw handledError(TEAMS_TO_RESOLVE, HttpStatus.CONFLICT);
        }
    }
    // One written while someone else resolves it leaves it resolved
    const update =
        by === "ai" || status
            ? db
                  .update(designComments)
                  .set({ status, workingAt: null, workingBy: null })
                  .where(eq(designComments.id, comment.id))
            : undefined;
    if (text === undefined) {
        await update;
        return;
    }
    const existing = await db
        .select({ value: count() })
        .from(designCommentMessages)
        .where(eq(designCommentMessages.commentId, comment.id))
        .get();
    if ((existing?.value ?? 0) >= MAX_COMMENT_MESSAGES) {
        throw handledError(
            `A comment can have ${MAX_COMMENT_MESSAGES} replies. Start a new one.`,
            HttpStatus.CONFLICT
        );
    }
    const message = db.insert(designCommentMessages).values({
        commentId: comment.id,
        by,
        userId,
        at: new Date(),
        text,
        extras: extras.parts || extras.options ? extras : undefined,
        version: newestNumber(comment.designId)
    });
    await (update ? db.batch([message, update]) : message);
}

/** Gives a comment to one agent, which its robot's team is shown, until it answers. */
export async function workOn(
    db: Db,
    { id, status }: CommentRow,
    agentId: string | undefined,
    isAgain = false
): Promise<void> {
    if (status !== "open") throw handledError(NOT_OPEN, HttpStatus.CONFLICT);
    const working = await db
        .update(designComments)
        .set({ workingAt: new Date(), workingBy: agentId })
        .where(
            and(
                eq(designComments.id, id),
                or(
                    isNull(designComments.workingAt),
                    lte(designComments.workingAt, workingSince()),
                    // Two can share a key, so one says it's the same one
                    isAgain && agentId
                        ? eq(designComments.workingBy, agentId)
                        : undefined
                )
            )
        )
        .returning({ id: designComments.id });
    if (!working.length) throw handledError(IS_TAKEN, HttpStatus.CONFLICT);
}

/** Points a robot's comments, and what links to its assemblies, at what's been renamed. */
export async function relinkComments(
    db: Db,
    designId: string,
    renames: readonly Rename[]
): Promise<void> {
    if (!renames.length) return;
    const isOn = eq(designComments.designId, designId);
    const [comments, replies] = await db.batch([
        db.select().from(designComments).where(isOn),
        db
            .select({
                id: designCommentMessages.id,
                commentId: designCommentMessages.commentId,
                extras: designCommentMessages.extras
            })
            .from(designCommentMessages)
            .innerJoin(
                designComments,
                eq(designComments.id, designCommentMessages.commentId)
            )
            .where(and(isOn, isNotNull(designCommentMessages.extras)))
    ]);
    const writes: BatchItem<"sqlite">[] = [];
    for (const { id, file: was, about: old } of comments) {
        let [file, about] = [was, old];
        const extras = new Map(
            replies
                .filter(({ commentId }) => commentId === id)
                .map((reply) => [reply.id, reply.extras!])
        );
        const changed = new Set<number>();
        for (const rename of renames) {
            if (rename.file !== file) continue;
            about = relinkAbout(about, rename) ?? about;
            for (const [reply, each] of extras) {
                const next = relinkExtras(each, rename);
                if (!next) continue;
                extras.set(reply, next);
                changed.add(reply);
            }
            file = rename.toFile ?? file;
        }
        if (file !== was || about !== old) {
            writes.push(
                db
                    .update(designComments)
                    .set({ file, about })
                    .where(eq(designComments.id, id))
            );
        }
        for (const reply of changed) {
            writes.push(
                db
                    .update(designCommentMessages)
                    .set({ extras: extras.get(reply) })
                    .where(eq(designCommentMessages.id, reply))
            );
        }
    }
    for (const { file, toFile } of renames) {
        if (toFile === undefined) continue;
        writes.push(
            db
                .update(designMethods)
                .set({ file: toFile })
                .where(
                    and(
                        eq(designMethods.designId, designId),
                        eq(designMethods.file, file)
                    )
                )
        );
    }
    const [first, ...rest] = writes;
    if (first) await db.batch([first, ...rest]);
}

export async function openPicture(
    bucket: R2Bucket,
    { designId, id }: CommentRow
): Promise<ReadableStream | undefined> {
    return (await bucket.get(picturePrefix(designId) + id))?.body;
}

export async function deletePictures(
    bucket: R2Bucket,
    designId: string
): Promise<void> {
    await deleteWithPrefix(bucket, picturePrefix(designId));
}

function toPng(base64: string): Uint8Array<ArrayBuffer> {
    const refused = () =>
        handledError("The picture isn't a PNG.", HttpStatus.BAD_REQUEST);
    let bytes: Uint8Array<ArrayBuffer>;
    try {
        bytes = Uint8Array.from(atob(base64), (each) => each.charCodeAt(0));
    } catch {
        throw refused();
    }
    if (PNG.some((byte, i) => bytes[i] !== byte)) throw refused();
    return bytes;
}
