/** What's said about hosted robots and the examples: words in D1, and pictures in R2 apart from the robot's files, which publishing clears. */
import { asc, count, eq, ne } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import {
    type Author,
    type CommentMessage,
    isTeamsToResolve,
    type PlacedComment,
    TEAMS_TO_RESOLVE
} from "../../../../skill/src/assembly/comment.ts";
import type { Reply } from "../../../../skill/src/assembly/comment-schema.ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import {
    MAX_COMMENT_MESSAGES,
    MAX_STUDIO_COMMENTS,
    type NewStudioComment,
    type StudioManifest
} from "./contract";
import { deleteObjects } from "./files";
import {
    studioCommenters,
    studioCommentMessages,
    studioComments
} from "./schema";
import { newestNumber } from "./versions";

type CommentRow = typeof studioComments.$inferSelect;

/** What comments are on. */
export interface Commented {
    id: string;
    /** Absent for an example. */
    teamId?: string;
    manifest: StudioManifest | null;
}

/** Who writes, and for whom. */
export interface Writer {
    by: Author;
    userId: string;
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function picturePrefix(studioId: string): string {
    return `studio-comments/${studioId}/`;
}

/** Keeps the name someone's comments are shown under, for when they aren't here to ask. */
export async function saveUserName(
    db: Db,
    userId: string,
    name: string
): Promise<void> {
    await db
        .insert(studioCommenters)
        .values({ userId, name })
        .onConflictDoUpdate({
            target: studioCommenters.userId,
            set: { name },
            setWhere: ne(studioCommenters.name, name)
        });
}

/** Every comment on a robot, the oldest first. Whose each is goes only to people, not to their agents. */
export async function listComments(
    db: Db,
    studio: Commented,
    reader: Author
): Promise<PlacedComment[]> {
    const rows = await db
        .select({
            comment: studioComments,
            message: studioCommentMessages,
            name: studioCommenters.name
        })
        .from(studioComments)
        .innerJoin(
            studioCommentMessages,
            eq(studioCommentMessages.commentId, studioComments.id)
        )
        .leftJoin(
            studioCommenters,
            eq(studioCommenters.userId, studioCommentMessages.userId)
        )
        .where(eq(studioComments.studioId, studio.id))
        .orderBy(asc(studioCommentMessages.id));
    const comments = new Map<string, PlacedComment>();
    for (const { comment, message, name } of rows) {
        const { id, file, status, type, about, hasPicture } = comment;
        const found = comments.get(id) ?? {
            ...about,
            id,
            file,
            status,
            type,
            hasPicture,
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
    studio: Commented,
    id: string
): Promise<CommentRow> {
    const comment = await db
        .select()
        .from(studioComments)
        .where(eq(studioComments.id, id))
        .get();
    if (comment?.studioId !== studio.id) {
        throw handledError("No such comment.", HttpStatus.NOT_FOUND);
    }
    return comment;
}

export async function addComment(
    db: Db,
    bucket: R2Bucket,
    studio: Commented,
    { file, text, type, picture, ...about }: NewStudioComment,
    { by, userId }: Writer
): Promise<void> {
    if (!studio.manifest?.documents.some((each) => each.file === file)) {
        throw handledError(
            "That assembly isn't in the robot anymore.",
            HttpStatus.CONFLICT
        );
    }
    const existing = await db
        .select({ value: count() })
        .from(studioComments)
        .where(eq(studioComments.studioId, studio.id))
        .get();
    if ((existing?.value ?? 0) >= MAX_STUDIO_COMMENTS) {
        throw handledError(
            `A robot can have ${MAX_STUDIO_COMMENTS} comments.`,
            HttpStatus.CONFLICT
        );
    }
    const id = crypto.randomUUID();
    // First, since a comment is seen once its row is there
    if (picture !== undefined) {
        await bucket.put(picturePrefix(studio.id) + id, toPng(picture));
    }
    await db.batch([
        db.insert(studioComments).values({
            id,
            studioId: studio.id,
            file,
            status: "open",
            type,
            about,
            hasPicture: picture !== undefined
        }),
        db.insert(studioCommentMessages).values({
            commentId: id,
            by,
            userId,
            at: new Date(),
            text,
            version: newestNumber(studio.id)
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
            .select({ by: studioCommentMessages.by })
            .from(studioCommentMessages)
            .where(eq(studioCommentMessages.commentId, comment.id))
            .orderBy(asc(studioCommentMessages.id))
            .get();
        if (isTeamsToResolve(comment.type, first?.by ?? "team")) {
            throw handledError(TEAMS_TO_RESOLVE, HttpStatus.CONFLICT);
        }
    }
    const update = db
        .update(studioComments)
        .set({ status: status ?? comment.status })
        .where(eq(studioComments.id, comment.id));
    if (text === undefined) {
        await update;
        return;
    }
    const existing = await db
        .select({ value: count() })
        .from(studioCommentMessages)
        .where(eq(studioCommentMessages.commentId, comment.id))
        .get();
    if ((existing?.value ?? 0) >= MAX_COMMENT_MESSAGES) {
        throw handledError(
            `A comment can have ${MAX_COMMENT_MESSAGES} replies. Start a new one.`,
            HttpStatus.CONFLICT
        );
    }
    const message = db.insert(studioCommentMessages).values({
        commentId: comment.id,
        by,
        userId,
        at: new Date(),
        text,
        extras: extras.parts || extras.options ? extras : undefined,
        version: newestNumber(comment.studioId)
    });
    // One written while someone else resolves it leaves it resolved
    await (status === undefined ? message : db.batch([message, update]));
}

export async function openPicture(
    bucket: R2Bucket,
    { studioId, id }: CommentRow
): Promise<ReadableStream | undefined> {
    return (await bucket.get(picturePrefix(studioId) + id))?.body;
}

export async function deletePictures(
    bucket: R2Bucket,
    studioId: string
): Promise<void> {
    const prefix = picturePrefix(studioId);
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
