/** Comments on hosted robots, which the team's members read and write, or the app's admins on an example, and their agents. */
import { bodyLimit } from "hono/body-limit";
import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import type { Author } from "../../../../skill/src/assembly/comment.ts";
import {
    newComment,
    reply
} from "../../../../skill/src/assembly/comment-schema.ts";
import { getDb } from "../../db/client";
import { handledError, internalError } from "../../lib/api-error";
import { CachePolicy, immutableCacheControl } from "../../lib/cache";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { pushDesignChanged } from "../push/notify";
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
    type CommentLinksIn,
    MAX_COMMENT_BYTES,
    type NewDesignComment,
    type DesignCommentsOut
} from "./contract";
import {
    requireCommentedDesign,
    requireViewerMiddleware,
    designRoute
} from "./guards";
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

const partName = z.string().min(1).max(300);
const fileName = z.string().min(1).max(300);

export const renameType = z.object({
    file: fileName,
    toFile: fileName.optional(),
    parts: z
        .record(partName, partName)
        .refine((parts) => Object.keys(parts).length <= MAX_RENAMED)
}) satisfies z.ZodType<CommentLinksIn>;

/** The same routes for people and their agents, who are told apart in what they write. */
export function commentRoutes(
    base: string,
    guard: MiddlewareHandler<AppContextEnv>,
    by: Author
) {
    const routes = getApp();
    const list = async (c: AppContext, design: Commented) =>
        c.json({
            comments: await listComments(getDb(c.env.DB), design, by)
        } satisfies DesignCommentsOut);
    /** So that what they've already written is under their name too. */
    const rememberName = async (c: AppContext) => {
        const name = await c.var.getUserName();
        if (name === undefined) return;
        await saveUserName(getDb(c.env.DB), await c.var.getUserId(), name);
    };
    const track = async (c: AppContext, design: Commented) =>
        trackAster(
            c,
            EventType.ASTER_COMMENT,
            await c.var.getUserId(),
            design.teamId
        );

    routes.get(`${base}/comments`, guard, async (c) => {
        const design = await requireCommentedDesign(c);
        await rememberName(c);
        return list(c, design);
    });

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
            const userId = await c.var.getUserId();
            await addComment(
                getDb(c.env.DB),
                c.env.BLOB,
                design,
                c.req.valid("json"),
                { by, userId }
            );
            await rememberName(c);
            await pushDesignChanged(c.env, design.id);
            await track(c, design);
            return list(c, design);
        }
    );

    routes.post(
        `${base}/comments/:commentId`,
        guard,
        validate("json", reply),
        async (c) => {
            const design = await requireCommentedDesign(c);
            const db = getDb(c.env.DB);
            const userId = await c.var.getUserId();
            await replyTo(
                db,
                await getComment(db, design, getRequiredParam(c, "commentId")),
                c.req.valid("json"),
                { by, userId }
            );
            await rememberName(c);
            await pushDesignChanged(c.env, design.id);
            await track(c, design);
            return list(c, design);
        }
    );

    if (by === "ai") {
        routes.post(`${base}/comments/:commentId/working`, guard, async (c) => {
            const design = await requireCommentedDesign(c);
            const db = getDb(c.env.DB);
            const commentId = getRequiredParam(c, "commentId");
            await workOn(db, await getComment(db, design, commentId));
            await pushDesignChanged(c.env, design.id);
            return list(c, design);
        });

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
                await pushDesignChanged(c.env, design.id);
                await track(c, design);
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
