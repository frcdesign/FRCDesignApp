/** Comments on hosted robots, which the team's members read and write, or the app's admins on an example, and their agents. */
import { bodyLimit } from "hono/body-limit";
import { validator } from "hono/validator";
import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import type { Author } from "../../../../skill/src/assembly/comment.ts";
import {
    newComment,
    type Reply,
    reply
} from "../../../../skill/src/assembly/comment-schema.ts";
import { getDb } from "../../db/client";
import { handledError, internalError } from "../../lib/api-error";
import { CachePolicy, immutableCacheControl } from "../../lib/cache";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getClientRelay } from "../push/client-relay";
import { type AgentPresence, MAX_NEXT_CHECK_MINUTES } from "../push/contract";
import { noteCommentsChecked, pushDesignChanged } from "../push/notify";
import { getRequiredParam } from "../teams/guards";
import {
    addComment,
    type Commented,
    getComment,
    listComments,
    openPicture,
    relinkComments,
    replyTo,
    saveUserName,
    workOn
} from "./comments";
import {
    type AskedOut,
    type CommentLinksIn,
    MAX_COMMENT_BYTES,
    MAX_WAIT_SECONDS,
    type NewDesignComment,
    type DesignCommentsOut,
    type WorkOnIn
} from "./contract";
import {
    requireCommentedDesign,
    requireViewerMiddleware,
    designRoute
} from "./guards";
import { waitForAsked } from "./listening";
import { isProtected } from "./proposals";
import { readerCache } from "./reader-cache";
import { noteRenames } from "./versions";

/** All but its words and picture. */
const MAX_ABOUT_LENGTH = 100_000;
const MAX_RENAMED = 2000;

const newDesignComment: z.ZodType<NewDesignComment> = newComment
    .extend({ file: z.string() })
    .refine(
        (comment) =>
            JSON.stringify({ ...comment, text: "", picture: "" }).length <=
            MAX_ABOUT_LENGTH,
        "It's about too much"
    );

const workOnType: z.ZodType<WorkOnIn> = z.object({
    isAgain: z.boolean().optional()
});

const askedQuery = z.object({
    after: z.iso.datetime(),
    seconds: z.coerce.number().min(0).max(MAX_WAIT_SECONDS)
});

const checkQuery = z.object({
    /** The minutes until the agent looks again. */
    next: z.coerce.number().min(0).max(MAX_NEXT_CHECK_MINUTES).optional()
});

const partName = z.string().min(1).max(300);
const fileName = z.string().min(1).max(300);

export const renameType = z.object({
    file: fileName,
    toFile: fileName.optional(),
    parts: z
        .record(partName, partName)
        .refine((parts) => Object.keys(parts).length <= MAX_RENAMED)
}) satisfies z.ZodType<CommentLinksIn>;

/** So that what they've already written is under their name too. */
async function rememberName(c: AppContext): Promise<void> {
    const name = await c.var.getUserName();
    if (name === undefined) return;
    await saveUserName(getDb(c.env.DB), await c.var.getUserId(), name);
}

const writerOf = async (c: AppContext, by: Author) => ({
    by,
    userId: await c.var.getUserId(),
    agentId: c.var.agentId
});

/** What follows anything said on a robot, whoever said it. */
async function told(c: AppContext, design: Commented): Promise<void> {
    await rememberName(c);
    await pushDesignChanged(c.env, design.id);
    await trackAster(
        c,
        EventType.ASTER_COMMENT,
        await c.var.getUserId(),
        design.teamId
    );
}

export async function comment(
    c: AppContext,
    design: Commented,
    said: NewDesignComment,
    by: Author
): Promise<void> {
    const db = getDb(c.env.DB);
    await addComment(db, c.env.BLOB, design, said, await writerOf(c, by));
    await told(c, design);
}

export async function answer(
    c: AppContext,
    design: Commented,
    commentId: string,
    said: Reply,
    by: Author
): Promise<void> {
    const db = getDb(c.env.DB);
    const row = await getComment(db, design, commentId);
    await replyTo(db, row, said, await writerOf(c, by));
    await told(c, design);
}

export async function startOn(
    c: AppContext,
    design: Commented,
    commentId: string,
    isAgain?: boolean
): Promise<void> {
    const db = getDb(c.env.DB);
    const row = await getComment(db, design, commentId);
    await workOn(db, row, c.var.agentId, isAgain);
    await pushDesignChanged(c.env, design.id);
}

/** The same routes for people and their agents, who are told apart in what they write. */
export function commentRoutes(
    base: string,
    guard: MiddlewareHandler<AppContextEnv>,
    by: Author
) {
    const routes = getApp();
    const list = async (c: AppContext, design: Commented) =>
        c.json({
            comments: await listComments(getDb(c.env.DB), design, by),
            isProtected:
                (by === "ai" && (await isProtected(getDb(c.env.DB), design))) ||
                undefined
        } satisfies DesignCommentsOut);

    routes.get(
        `${base}/comments`,
        readerCache,
        guard,
        validate("query", checkQuery),
        async (c) => {
            const design = await requireCommentedDesign(c);
            const { next } = c.req.valid("query");
            await rememberName(c);
            if (by === "ai") await noteCommentsChecked(c.env, design.id, next);
            return list(c, design);
        }
    );

    routes.post(
        `${base}/comments`,
        guard,
        bodyLimit({
            maxSize: MAX_COMMENT_BYTES,
            onError: () => {
                throw handledError(
                    "The picture is too large.",
                    HttpStatus.PAYLOAD_TOO_LARGE
                );
            }
        }),
        validate("json", newDesignComment),
        async (c) => {
            const design = await requireCommentedDesign(c);
            await comment(c, design, c.req.valid("json"), by);
            return list(c, design);
        }
    );

    routes.post(
        `${base}/comments/:commentId`,
        guard,
        validate("json", reply),
        async (c) => {
            const design = await requireCommentedDesign(c);
            const commentId = getRequiredParam(c, "commentId");
            await answer(c, design, commentId, c.req.valid("json"), by);
            return list(c, design);
        }
    );

    if (by === "team") {
        // Apart from the comments, which are kept: it changes with the time alone
        routes.get(`${base}/comments/agents`, guard, async (c) => {
            const { id, proposalFor } = await requireCommentedDesign(c);
            return c.json(
                (await getClientRelay(c.env).presenceOf(
                    id,
                    proposalFor ?? undefined
                )) satisfies AgentPresence
            );
        });
    }

    if (by === "ai") {
        routes.post(
            `${base}/comments/:commentId/working`,
            guard,
            // A plugin from before this sends nothing
            validator("json", (body) => workOnType.catch({}).parse(body)),
            async (c) => {
                const design = await requireCommentedDesign(c);
                const commentId = getRequiredParam(c, "commentId");
                const { isAgain } = c.req.valid("json");
                await startOn(c, design, commentId, isAgain);
                return list(c, design);
            }
        );

        routes.get(
            `${base}/asked`,
            guard,
            validate("query", askedQuery),
            async (c) => {
                const design = await requireCommentedDesign(c);
                const { after, seconds } = c.req.valid("query");
                const asked = await waitForAsked(c.env, design.id, {
                    after: new Date(after),
                    ms: seconds * 1000,
                    signal: c.req.raw.signal,
                    allow: () => requireCommentedDesign(c)
                });
                return c.json({
                    isAsked: asked.length > 0
                } satisfies AskedOut);
            }
        );

        routes.post(
            `${base}/comment-links`,
            guard,
            validate("json", renameType),
            async (c) => {
                const design = await requireCommentedDesign(c);
                const db = getDb(c.env.DB);
                const rename = c.req.valid("json");
                await relinkComments(db, design.id, [rename]);
                await noteRenames(db, design.id, [rename]);
                await told(c, design);
                return list(c, design);
            }
        );
    }

    routes.get(`${base}/comments/:commentId/picture`, guard, async (c) => {
        const design = await requireCommentedDesign(c);
        const comment = await getComment(
            getDb(c.env.DB),
            design,
            getRequiredParam(c, "commentId")
        );
        const picture = await openPicture(c.env.BLOB, comment);
        if (!picture) throw internalError("No picture", HttpStatus.NOT_FOUND);
        return new Response(picture, {
            headers: {
                "Content-Type": "image/png",
                "Cache-Control": immutableCacheControl(
                    CachePolicy.PRIVATE_CACHE
                ),
                "X-Content-Type-Options": "nosniff"
            }
        });
    });

    return routes;
}

export const asterCommentRoutes = commentRoutes(
    designRoute(),
    requireViewerMiddleware,
    "team"
);
