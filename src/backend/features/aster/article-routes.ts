/** Articles: Aster's own, which anyone reads and the main library's admins and their agents change, and each team's, which are its members' alone. */
import { bodyLimit } from "hono/body-limit";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { MARKS } from "../../../../skill/src/assembly/article-marks.ts";
import {
    type Articles,
    isArticleId,
    searchArticles,
    summarizeArticle
} from "../../../../skill/src/assembly/read-article.ts";
import type { ArticleId } from "../../../../skill/src/assembly/articles.ts";
import { getDb } from "../../db/client";
import { forbiddenError, handledError } from "../../lib/api-error";
import { runInBackground } from "../../lib/background";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { EventType, TEAM_ARTICLES_TOPIC } from "../analytics/usage";
import { pushDesignChanged } from "../push/notify";
import { getRequiredParam } from "../teams/guards";
import {
    getSinceMarked,
    keepMark,
    listGreenPieces,
    markArticle,
    reviewArticles
} from "./article-marks";
import { getArticlePictures } from "./article-pictures";
import {
    getArticleChange,
    getLiveArticle,
    listArticleChanges,
    listLiveArticles,
    publishArticle
} from "./articles";
import {
    type ArticleChangesOut,
    type ArticleHitsOut,
    type ArticleReviewsOut,
    type ArticlesOut,
    type GreenPiecesOut,
    type MarkArticleIn,
    MAX_ARTICLE_LENGTH,
    type NewArticleIn,
    type NewArticleOut,
    type ReplaceArticleIn,
    type SeenArticleIn,
    type UndoArticleIn
} from "./articles-contract";
import { ARTICLES_ID } from "./contract";
import { deletePictures, type Writer } from "./comments";
import { canCommentOnExamples } from "./examples";
import {
    type ArticleAccess,
    getCountedUserId,
    getReaderId,
    noArticleError,
    requireArticle,
    requireChangeableArticle,
    requireOwnTeam,
    requireViewerMiddleware
} from "./guards";
import { articleCache, readerCache } from "./reader-cache";
import {
    addTeamArticle,
    deleteTeamArticle,
    listTeamArticles
} from "./team-articles";

const undoIn: z.ZodType<UndoArticleIn> = z.object({ number: z.int().min(2) });

const newArticleIn: z.ZodType<NewArticleIn> = z.object({
    teamId: z.string().optional(),
    content: z.string()
});

const replaceArticleIn: z.ZodType<ReplaceArticleIn> = z.object({
    base: z.int().min(1),
    content: z.string()
});

const articleLimit = bodyLimit({
    maxSize: 2 * MAX_ARTICLE_LENGTH,
    onError: () => {
        throw handledError(
            "The article is too large.",
            HttpStatus.PAYLOAD_TOO_LARGE
        );
    }
});

const markArticleIn: z.ZodType<MarkArticleIn> = z.object({
    version: z.int().min(1),
    target: z.string().max(300),
    mark: z.enum(MARKS).nullable()
});

const seenArticleIn: z.ZodType<SeenArticleIn> = z.object({
    version: z.int().min(1),
    piece: z.string().max(300)
});

export const asterArticleRoutes = getApp();

/** Publishes an article for whoever asks, and tells those reading it. */
export async function changeArticle(
    c: AppContext,
    { topic, commentedId, teamId }: ArticleAccess,
    change: Parameters<typeof publishArticle>[2],
    by: Writer["by"]
) {
    const userId = await c.var.getUserId();
    const article = await publishArticle(getDb(c.env.DB), topic, change, {
        by,
        userId
    });
    await runInBackground(c, "tell of a changed article", async () => {
        await pushDesignChanged(c.env, commentedId);
        await trackAster(c, EventType.ASTER_ARTICLE, userId, teamId);
    });
    return article;
}

/** Adds an article to a team, or to whoever asks alone. */
export async function addArticle(
    c: AppContext,
    { teamId: given, content }: NewArticleIn,
    by: Writer["by"]
) {
    const teamId = await requireOwnTeam(
        c,
        given,
        "You must be on the team to add its article."
    );
    const userId = await c.var.getUserId();
    const db = getDb(c.env.DB);
    const added = await addTeamArticle(db, teamId, content, { by, userId });
    await trackAster(c, EventType.ASTER_ARTICLE, userId, teamId);
    return added;
}

/** Every article the caller can read: Aster's own, and their teams'. */
export async function listReadableArticles(c: AppContext) {
    const db = getDb(c.env.DB);
    const readerId = await getReaderId(c);
    const own = await listLiveArticles(db);
    const mine =
        readerId === undefined
            ? undefined
            : await listTeamArticles(db, readerId);
    const all: Articles = {
        ...own,
        ...Object.fromEntries(
            (mine ?? []).map((each) => [each.id, each.article])
        )
    };
    return { own, mine, all };
}

const topicOf = (c: AppContext) => getRequiredParam(c, "topic");

asterArticleRoutes.get("/articles", readerCache, async (c) => {
    const { own, mine } = await listReadableArticles(c);
    const pictures = await getArticlePictures(c, own, mine);
    return c.json({
        articles: Object.entries(own).flatMap(([topic, article]) =>
            article
                ? [
                      {
                          topic: topic as ArticleId,
                          ...summarizeArticle(article),
                          picture: pictures.get(topic)
                      }
                  ]
                : []
        ),
        mine: mine?.map(({ id, team, canDelete, article }) => ({
            id,
            team,
            canDelete,
            ...summarizeArticle(article),
            picture: pictures.get(id)
        }))
    } satisfies ArticlesOut);
});

asterArticleRoutes.post(
    "/articles",
    requireViewerMiddleware,
    articleLimit,
    validate("json", newArticleIn),
    async (c) => {
        const { id } = await addArticle(c, c.req.valid("json"), "team");
        return c.json({ id } satisfies NewArticleOut);
    }
);

asterArticleRoutes.get(
    "/articles/search",
    readerCache,
    validate("query", z.object({ q: z.string().max(200) })),
    async (c) => {
        const { all } = await listReadableArticles(c);
        const { q } = c.req.valid("query");
        return c.json({
            hits: searchArticles(all, q)
        } satisfies ArticleHitsOut);
    }
);

asterArticleRoutes.get("/articles/green", async (c) =>
    c.json({
        green: await listGreenPieces(getDb(c.env.DB))
    } satisfies GreenPiecesOut)
);

/** Aster's own alone are marked, by whoever may change them. */
async function requireMarkable(c: AppContext, topic: string) {
    await requireChangeableArticle(c, topic);
    if (!isArticleId(topic)) {
        throw forbiddenError("Only Aster's own articles are marked.");
    }
    return topic;
}

asterArticleRoutes.get(
    "/articles/reviews",
    readerCache,
    requireViewerMiddleware,
    async (c) => {
        if (!(await canCommentOnExamples(c))) {
            throw forbiddenError("Only admins can review articles.");
        }
        return c.json({
            reviews: await reviewArticles(getDb(c.env.DB))
        } satisfies ArticleReviewsOut);
    }
);

asterArticleRoutes.put(
    "/articles/:topic/mark",
    requireViewerMiddleware,
    validate("json", markArticleIn),
    async (c) => {
        const topic = await requireMarkable(c, topicOf(c));
        const pieces = await markArticle(
            getDb(c.env.DB),
            topic,
            c.req.valid("json"),
            await c.var.getUserId()
        );
        await tellOfMark(c);
        return c.json(pieces);
    }
);

asterArticleRoutes.put(
    "/articles/:topic/seen",
    requireViewerMiddleware,
    validate("json", seenArticleIn),
    async (c) => {
        const topic = await requireMarkable(c, topicOf(c));
        const pieces = await keepMark(
            getDb(c.env.DB),
            topic,
            c.req.valid("json")
        );
        await tellOfMark(c);
        return c.json(pieces);
    }
);

async function tellOfMark(c: AppContext) {
    const userId = await c.var.getUserId();
    await runInBackground(c, "tell of a marked article", async () => {
        await pushDesignChanged(c.env, ARTICLES_ID);
        await trackAster(c, EventType.ASTER_MARK, userId, undefined);
    });
}

asterArticleRoutes.get(
    "/articles/:topic/since",
    readerCache,
    requireViewerMiddleware,
    validate("query", z.object({ piece: z.string().max(300) })),
    async (c) => {
        const topic = await requireMarkable(c, topicOf(c));
        const { piece } = c.req.valid("query");
        return c.json(await getSinceMarked(getDb(c.env.DB), topic, piece));
    }
);

asterArticleRoutes.get("/articles/:topic", articleCache, async (c) => {
    const { topic } = await requireArticle(c, topicOf(c));
    const article = await getLiveArticle(getDb(c.env.DB), topic);
    if (!article) throw noArticleError();
    return c.json(article);
});

/** Counts an article for whoever asks, a team's own without saying which. */
export async function countArticle(
    c: AppContext,
    type:
        | EventType.ASTER_ARTICLE_OPEN
        | EventType.ASTER_ARTICLE_READ
        | EventType.ASTER_AGENT_ARTICLE,
    topic: string
): Promise<void> {
    const { teamId } = await requireArticle(c, topic);
    await trackAster(c, type, await getCountedUserId(c), teamId, {
        article: teamId === undefined ? topic : TEAM_ARTICLES_TOPIC
    });
}

/** Apart from reading it, which a browser that has kept it does without asking. */
asterArticleRoutes.post("/articles/:topic/opened", async (c) => {
    await countArticle(c, EventType.ASTER_ARTICLE_OPEN, topicOf(c));
    return c.body(null, HttpStatus.NO_CONTENT);
});

/** Once an opening has been on screen for `ARTICLE_READ_SECONDS`. */
asterArticleRoutes.post("/articles/:topic/read", async (c) => {
    await countArticle(c, EventType.ASTER_ARTICLE_READ, topicOf(c));
    return c.body(null, HttpStatus.NO_CONTENT);
});

/** One of a team's own. Aster's own change by a comment or a file in the repository. */
async function requireTeamArticle(c: AppContext): Promise<ArticleAccess> {
    const access = await requireArticle(c, topicOf(c));
    if (access.teamId === undefined) {
        throw forbiddenError("Only a team's own article can be changed here.");
    }
    return access;
}

asterArticleRoutes.put(
    "/articles/:topic",
    requireViewerMiddleware,
    articleLimit,
    validate("json", replaceArticleIn),
    async (c) => {
        const access = await requireTeamArticle(c);
        return c.json(
            await changeArticle(
                c,
                access,
                { ...c.req.valid("json"), note: "Updated from a file" },
                "team"
            )
        );
    }
);

asterArticleRoutes.delete(
    "/articles/:topic",
    requireViewerMiddleware,
    async (c) => {
        const { topic, canDelete } = await requireTeamArticle(c);
        if (!canDelete) {
            throw forbiddenError(
                "Only whoever added it and your team's admins can delete this article."
            );
        }
        await deleteTeamArticle(getDb(c.env.DB), topic);
        await runInBackground(c, "clean up a deleted article", async () => {
            await pushDesignChanged(c.env, topic);
            await deletePictures(c.env.BLOB, topic);
        });
        return c.body(null, HttpStatus.NO_CONTENT);
    }
);

asterArticleRoutes.get(
    "/articles/:topic/changes",
    readerCache,
    requireViewerMiddleware,
    async (c) => {
        const { topic } = await requireChangeableArticle(c, topicOf(c));
        return c.json({
            changes: await listArticleChanges(getDb(c.env.DB), topic)
        } satisfies ArticleChangesOut);
    }
);

asterArticleRoutes.get(
    "/articles/:topic/changes/:number",
    readerCache,
    requireViewerMiddleware,
    async (c) => {
        const { topic } = await requireChangeableArticle(c, topicOf(c));
        const number = Number(getRequiredParam(c, "number"));
        return c.json(await getArticleChange(getDb(c.env.DB), topic, number));
    }
);

asterArticleRoutes.post(
    "/articles/:topic/undo",
    requireViewerMiddleware,
    validate("json", undoIn),
    async (c) => {
        const access = await requireChangeableArticle(c, topicOf(c));
        const { number } = c.req.valid("json");
        const { before } = await getArticleChange(
            getDb(c.env.DB),
            access.topic,
            number
        );
        return c.json(
            await changeArticle(
                c,
                access,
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
