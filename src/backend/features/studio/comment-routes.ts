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
import { trackStudio } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRequiredParam } from "../teams/guards";
import {
    addComment,
    type Commented,
    getComment,
    listComments,
    openPicture,
    replyTo,
    saveUserName
} from "./comments";
import {
    MAX_COMMENT_BYTES,
    type NewStudioComment,
    type StudioCommentsOut
} from "./contract";
import {
    requireCommentedStudio,
    requireViewerMiddleware,
    studioRoute
} from "./guards";

/** All but its words and picture. */
const MAX_ABOUT_LENGTH = 100_000;

const newStudioComment: z.ZodType<NewStudioComment> = newComment
    .extend({ file: z.string() })
    .refine(
        (comment) =>
            JSON.stringify({ ...comment, text: "", picture: "" }).length <=
            MAX_ABOUT_LENGTH,
        "It's about too much"
    );

/** The same routes for people and their agents, who are told apart in what they write. */
export function commentRoutes(
    base: string,
    guard: MiddlewareHandler<AppContextEnv>,
    by: Author
) {
    const routes = getApp();
    const list = async (c: AppContext, studio: Commented) =>
        c.json({
            comments: await listComments(getDb(c.env.DB), studio, by)
        } satisfies StudioCommentsOut);
    /** So that what they've already written is under their name too. */
    const rememberName = async (c: AppContext) => {
        const name = await c.var.getUserName();
        if (name === undefined) return;
        await saveUserName(getDb(c.env.DB), await c.var.getUserId(), name);
    };
    const track = async (c: AppContext, studio: Commented) =>
        trackStudio(
            c,
            EventType.STUDIO_COMMENT,
            await c.var.getUserId(),
            studio.teamId
        );

    routes.get(`${base}/comments`, guard, async (c) => {
        const studio = await requireCommentedStudio(c);
        await rememberName(c);
        return list(c, studio);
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
        validate("json", newStudioComment),
        async (c) => {
            const studio = await requireCommentedStudio(c);
            const userId = await c.var.getUserId();
            await addComment(
                getDb(c.env.DB),
                c.env.BLOB,
                studio,
                c.req.valid("json"),
                { by, userId }
            );
            await rememberName(c);
            await track(c, studio);
            return list(c, studio);
        }
    );

    routes.post(
        `${base}/comments/:commentId`,
        guard,
        validate("json", reply),
        async (c) => {
            const studio = await requireCommentedStudio(c);
            const db = getDb(c.env.DB);
            const userId = await c.var.getUserId();
            await replyTo(
                db,
                await getComment(db, studio, getRequiredParam(c, "commentId")),
                c.req.valid("json"),
                { by, userId }
            );
            await rememberName(c);
            await track(c, studio);
            return list(c, studio);
        }
    );

    routes.get(`${base}/comments/:commentId/picture`, guard, async (c) => {
        const studio = await requireCommentedStudio(c);
        const comment = await getComment(
            getDb(c.env.DB),
            studio,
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

export const studioCommentRoutes = commentRoutes(
    studioRoute(),
    requireViewerMiddleware,
    "team"
);
