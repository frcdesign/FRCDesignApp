/** Aster's own articles, each from its file until a newer version is published in the app, and what every article's versions share. */
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import { articleSchema } from "../../../../skill/src/assembly/article-schema.ts";
import {
    type Article,
    ARTICLES,
    commentableIn,
    FRONT_PAGE
} from "../../../../skill/src/assembly/articles.ts";
import {
    type Articles,
    isArticleId
} from "../../../../skill/src/assembly/read-article.ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { commentableChecks } from "./checks";
import type { ArticleChange, ArticleChangeOut } from "./articles-contract";
import type { Commented, Writer } from "./comments";
import { ARTICLES_ID } from "./contract";
import { articleVersions } from "./schema";

/** Aster's own, as each is read now. Never a team's, which only its members may see. */
export async function listLiveArticles(db: Db): Promise<Articles> {
    const newest = await db
        .select({
            topic: articleVersions.topic,
            article: articleVersions.article,
            number: sql<number>`max(${articleVersions.number})`
        })
        .from(articleVersions)
        .groupBy(articleVersions.topic);
    const live: Articles = { ...ARTICLES };
    for (const { topic, article, number } of newest) {
        if (isArticleId(topic) && number > (live[topic]?.version ?? 0)) {
            live[topic] = article;
        }
    }
    return live;
}

/** Any article by its topic or id, for whoever {@link requireArticle} lets read it. */
export async function getLiveArticle(
    db: Db,
    topic: string
): Promise<Article | undefined> {
    if (isArticleId(topic)) return (await listLiveArticles(db))[topic];
    const newest = await db
        .select({ article: articleVersions.article })
        .from(articleVersions)
        .where(eq(articleVersions.topic, topic))
        .orderBy(desc(articleVersions.number))
        .limit(1)
        .get();
    return newest?.article;
}

/** The articles as what comments are on: all as one robot is, with each section in place of an assembly. */
export async function commentedArticles(db: Db): Promise<Commented> {
    return {
        id: ARTICLES_ID,
        isArticle: true,
        manifest: {
            documents: [
                ...commentableIn(FRONT_PAGE, { sections: [] }),
                ...commentableChecks(),
                ...Object.entries(await listLiveArticles(db)).flatMap(
                    ([topic, article]) =>
                        article ? commentableIn(topic, article) : []
                )
            ]
        }
    };
}

/** An article as it's read now, as long as it's still the version someone read. */
export async function getUnchangedArticle(
    db: Db,
    topic: string,
    version: number
): Promise<Article> {
    const live = await getLiveArticle(db, topic);
    if (!live) {
        throw handledError("There's no such article.", HttpStatus.NOT_FOUND);
    }
    if (live.version !== version) throw changedSince(live.version);
    return live;
}

interface NewArticle {
    /** The version it was changed from. */
    base: number;
    /** As its file would hold it. Its `version` is ignored. */
    content: string;
    note: string;
    commentId?: string;
}

/** Makes a changed article the one that's read, unless someone else changed it since. */
export async function publishArticle(
    db: Db,
    topic: string,
    { base, content, note, commentId }: NewArticle,
    { by, userId }: Omit<Writer, "agentId">
): Promise<Article> {
    const live = await getUnchangedArticle(db, topic, base);
    const article = readContent(content, live.version + 1);
    // Checks and links name only Aster's own
    const kept = isArticleId(topic) ? live.sections : [];
    const lost = kept.filter(
        ({ id }) => !article.sections.some((section) => section.id === id)
    );
    if (lost.length) {
        throw handledError(
            `Checks and links name its sections, so none can go: ${lost.map(({ id }) => id).join(", ")}.`,
            HttpStatus.BAD_REQUEST
        );
    }
    const createdAt = new Date();
    try {
        await db.batch([
            // The file changes with the app, and this has to be there to go back to
            db
                .insert(articleVersions)
                .values({
                    topic,
                    number: live.version,
                    article: live,
                    createdAt
                })
                .onConflictDoNothing(),
            db.insert(articleVersions).values({
                topic,
                number: article.version,
                article,
                note,
                commentId,
                by,
                createdBy: userId,
                createdAt
            })
        ]);
    } catch (error) {
        const now = await getLiveArticle(db, topic);
        if (now && now.version !== base) throw changedSince(now.version);
        throw error;
    }
    return article;
}

function changedSince(version: number) {
    return handledError(
        `The article was changed since, and is now version ${version}. Read it again.`,
        HttpStatus.CONFLICT
    );
}

/** An article from the JSON it's kept as, or an error that says what's wrong with it. */
export function readContent(content: string, version: number): Article {
    let value: unknown;
    try {
        value = JSON.parse(content);
    } catch (error) {
        throw handledError(
            `That isn't JSON: ${(error as Error).message}`,
            HttpStatus.BAD_REQUEST
        );
    }
    const found = articleSchema.safeParse({ ...(value as object), version });
    if (found.success) return found.data;
    const [{ path, message }] = found.error.issues;
    throw handledError(
        `${path.join(".") || "The article"}: ${message}`,
        HttpStatus.BAD_REQUEST
    );
}

/** What was changed in the app, the oldest first. */
export async function listArticleChanges(
    db: Db,
    topic: string
): Promise<ArticleChange[]> {
    const { number, by, note, commentId, createdAt } = articleVersions;
    const rows = await db
        .select({ number, by, note, commentId, createdAt })
        .from(articleVersions)
        .where(eq(articleVersions.topic, topic))
        .orderBy(asc(number));
    return rows.flatMap(({ number, by, note, commentId, createdAt }) =>
        by && note
            ? [
                  {
                      number,
                      by,
                      note,
                      commentId: commentId ?? undefined,
                      at: createdAt.toISOString()
                  }
              ]
            : []
    );
}

export async function getArticleChange(
    db: Db,
    topic: string,
    number: number
): Promise<ArticleChangeOut> {
    const rows = await db
        .select()
        .from(articleVersions)
        .where(
            and(
                eq(articleVersions.topic, topic),
                inArray(articleVersions.number, [number - 1, number])
            )
        );
    const [before, after] = [number - 1, number].map(
        (each) => rows.find((row) => row.number === each)?.article
    );
    if (!before || !after) {
        throw handledError("There's no such change.", HttpStatus.NOT_FOUND);
    }
    return { before, after };
}
