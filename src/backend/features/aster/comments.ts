/** What's said about hosted robots and the examples: words in D1, and pictures in R2 apart from the robot's files, which publishing clears. */
import { and, asc, count, eq, ne } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import {
    type Author,
    type CommentMessage,
    isStillWorking,
    isTeamsToResolve,
    NOT_OPEN,
    type PlacedComment,
    TEAMS_TO_RESOLVE
} from "../../../../skill/src/assembly/comment.ts";
import type { Reply } from "../../../../skill/src/assembly/comment-schema.ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import {
    MAX_COMMENT_MESSAGES,
    MAX_DESIGN_COMMENTS,
    type NewDesignComment,
    type DesignManifest
} from "./contract";
import { deleteObjects } from "./files";
import {
    designCommenters,
    designCommentMessages,
    designComments
} from "./schema";
import { newestNumber } from "./versions";

type CommentRow = typeof designComments.$inferSelect;

/** What comments are on. */
export interface Commented {
    id: string;
    /** Absent for an example. */
    teamId?: string;
    manifest: DesignManifest | null;
}

/** Who writes, and for whom. */
export interface Writer {
    by: Author;
    userId: string;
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
            "That assembly isn't in the robot anymore.",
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
            type,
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
    { by, userId }: Writer
): Promise<void> {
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
                  .set({ status, workingAt: null })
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

/** Shows a robot's team that an AI is on a comment, until it answers. */
export async function workOn(db: Db, { id }: CommentRow): Promise<void> {
    const working = await db
        .update(designComments)
        .set({ workingAt: new Date() })
        .where(
            and(eq(designComments.id, id), eq(designComments.status, "open"))
        )
        .returning({ id: designComments.id });
    if (!working.length) throw handledError(NOT_OPEN, HttpStatus.CONFLICT);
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
    const prefix = picturePrefix(designId);
    let cursor: string | undefined;
    const keys: string[] = [];
    do {
        const listed = await bucket.list({ prefix, cursor });
        keys.push(...listed.objects.map(({ key }) => key));
        cursor = listed.truncated ? listed.cursor : undefined;
    } while (cursor);
    await deleteObjects(bucket, keys);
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
