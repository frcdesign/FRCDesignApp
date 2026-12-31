/** Aster's own articles, which anyone reads, and the main library's admins and their agents change. */
import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import {
    isArticleId,
    searchArticles,
    summarizeArticle
} from "../../../../skill/src/assembly/read-article.ts";
import type { ArticleId } from "../../../../skill/src/assembly/articles.ts";
import { getDb } from "../../db/client";
import { forbiddenError, handledError } from "../../lib/api-error";
import { runInBackground } from "../../lib/background";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { pushDesignChanged } from "../push/notify";
import { getRequiredParam } from "../teams/guards";
import {
    getArticleChange,
    getLiveArticle,
    listArticleChanges,
    listLiveArticles,
    publishArticle
} from "./articles";
import type {
    ArticleChangesOut,
    ArticleHitsOut,
    ArticlesOut,
    UndoArticleIn
} from "./articles-contract";
import type { Writer } from "./comments";
import { ARTICLES_ID } from "./contract";
import { canCommentOnExamples } from "./examples";
import { requireViewerMiddleware } from "./guards";

const undoIn: z.ZodType<UndoArticleIn> = z.object({ number: z.int().min(2) });

export const asterArticleRoutes = getApp();

export async function requireArticleAdmin(c: AppContext): Promise<void> {
    if (await canCommentOnExamples(c)) return;
    throw forbiddenError("Only admins can change an article.");
}

const requireAdminMiddleware: MiddlewareHandler<AppContextEnv> = async (
    c,
    next
) => {
    await requireArticleAdmin(c);
    await next();
};

/** Publishes an article for whoever asks, and tells those reading it. */
export async function changeArticle(
    c: AppContext,
    topic: ArticleId,
    change: Parameters<typeof publishArticle>[2],
    by: Writer["by"]
) {
    const userId = await c.var.getUserId();
    const article = await publishArticle(getDb(c.env.DB), topic, change, {
        by,
        userId
    });
    await runInBackground(c, "tell of a changed article", async () => {
        await pushDesignChanged(c.env, ARTICLES_ID);
        await trackAster(c, EventType.ASTER_ARTICLE, userId, undefined);
    });
    return article;
}

function topicOf(c: AppContext): ArticleId {
    const topic = getRequiredParam(c, "topic");
    if (isArticleId(topic)) return topic;
    throw noArticleError();
}

function noArticleError() {
    return handledError("There's no such article.", HttpStatus.NOT_FOUND);
}

asterArticleRoutes.get("/articles", async (c) => {
    const articles = await listLiveArticles(getDb(c.env.DB));
    return c.json({
        articles: Object.entries(articles).map(([topic, article]) => ({
            topic: topic as ArticleId,
            ...summarizeArticle(article)
        }))
    } satisfies ArticlesOut);
});

asterArticleRoutes.get(
    "/articles/search",
    validate("query", z.object({ q: z.string().max(200) })),
    async (c) => {
        const articles = await listLiveArticles(getDb(c.env.DB));
        const { q } = c.req.valid("query");
        return c.json({
            hits: searchArticles(articles, q)
        } satisfies ArticleHitsOut);
    }
);

asterArticleRoutes.get("/articles/:topic", async (c) => {
    const article = await getLiveArticle(getDb(c.env.DB), topicOf(c));
    if (!article) throw noArticleError();
    return c.json(article);
});

asterArticleRoutes.get(
    "/articles/:topic/changes",
    requireViewerMiddleware,
    requireAdminMiddleware,
    async (c) =>
        c.json({
            changes: await listArticleChanges(getDb(c.env.DB), topicOf(c))
        } satisfies ArticleChangesOut)
);

asterArticleRoutes.get(
    "/articles/:topic/changes/:number",
    requireViewerMiddleware,
    requireAdminMiddleware,
    async (c) => {
        const number = Number(getRequiredParam(c, "number"));
        return c.json(
            await getArticleChange(getDb(c.env.DB), topicOf(c), number)
        );
    }
);

asterArticleRoutes.post(
    "/articles/:topic/undo",
    requireViewerMiddleware,
    requireAdminMiddleware,
    validate("json", undoIn),
    async (c) => {
        const topic = topicOf(c);
        const { number } = c.req.valid("json");
        const { before } = await getArticleChange(
            getDb(c.env.DB),
            topic,
            number
        );
        return c.json(
            await changeArticle(
                c,
                topic,
                {
                    // Only the newest can be undone, or it'd undo those after it too
                    base: number,
                    content: JSON.stringify(before),
                    note: `Undid version ${number}`
                },
                "team"
            )
        );
    }
);
