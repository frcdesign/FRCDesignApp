/** Aster's own articles, marked green, yellow or red by the wiki's admins. */
import { and, eq, ne, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import {
    changedPieces,
    type Mark,
    markOn,
    MARKS,
    type PlacedMark,
    piecesOf,
    piecesUnder,
    type ReviewedPiece,
    reviewArticle,
    WHOLE_ARTICLE
} from "../../../../skill/src/assembly/article-marks.ts";
import type {
    Article,
    ArticleId
} from "../../../../skill/src/assembly/articles.ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { getUnchangedArticle, listLiveArticles } from "./articles";
import type {
    ArticleReviewsOut,
    GreenPiecesOut,
    MarkArticleIn,
    SeenArticleIn,
    SinceMarkedOut
} from "./articles-contract";
import { articleMarks } from "./schema";

const {
    topic: topicColumn,
    target: targetColumn,
    mark: markColumn
} = articleMarks;

function getMarks(db: Db, topic: string): Promise<PlacedMark[]> {
    return db.select().from(articleMarks).where(eq(topicColumn, topic));
}

export async function reviewArticles(
    db: Db
): Promise<ArticleReviewsOut["reviews"]> {
    const [live, marks] = await Promise.all([
        listLiveArticles(db),
        db.select().from(articleMarks)
    ]);
    return Object.fromEntries(
        Object.entries(live).flatMap(([topic, article]) =>
            article
                ? [
                      [
                          topic,
                          reviewArticle(
                              article,
                              marks.filter((each) => each.topic === topic)
                          )
                      ]
                  ]
                : []
        )
    );
}

export async function listGreenPieces(
    db: Db
): Promise<GreenPiecesOut["green"]> {
    const marks = await db
        .select({ topic: topicColumn, target: targetColumn, mark: markColumn })
        .from(articleMarks);
    if (!marks.length) return {};
    return Object.fromEntries(
        Object.entries(await listLiveArticles(db)).flatMap(
            ([topic, article]) => {
                const own = marks.filter((each) => each.topic === topic);
                if (!article || !own.length) return [];
                const green = Object.keys(piecesOf(article)).filter(
                    (id) => markOn(id, own)?.mark === "green"
                );
                return green.length ? [[topic, green]] : [];
            }
        )
    );
}

/** Marks some of an article as it was read, or takes its mark away. */
export async function markArticle(
    db: Db,
    topic: ArticleId,
    { version, target, mark }: MarkArticleIn,
    userId: string
): Promise<ReviewedPiece[]> {
    const article = await getUnchangedArticle(db, topic, version);
    const seen = piecesUnder(target, piecesOf(article));
    if (!Object.keys(seen).length) {
        throw handledError(
            "That isn't in the article.",
            HttpStatus.BAD_REQUEST
        );
    }
    const isIt = and(eq(topicColumn, topic), eq(targetColumn, target));
    if (mark === null) {
        await db.delete(articleMarks).where(isIt);
    } else {
        const values = {
            mark,
            seen,
            markedBy: userId,
            markedAt: new Date()
        };
        await db.batch([
            // Seen again with the rest. One that's marked otherwise still stands.
            db
                .delete(articleMarks)
                .where(
                    and(
                        eq(topicColumn, topic),
                        eq(markColumn, mark),
                        ne(targetColumn, target),
                        target === WHOLE_ARTICLE
                            ? undefined
                            : isInSection(target)
                    )
                ),
            db
                .insert(articleMarks)
                .values({ topic, target, ...values })
                .onConflictDoUpdate({
                    target: [topicColumn, targetColumn],
                    set: values
                })
        ]);
    }
    return reviewArticle(article, await getMarks(db, topic));
}

/** Keeps a piece's mark, on what it says now. What else the mark covers is left as it was seen. */
export async function keepMark(
    db: Db,
    topic: ArticleId,
    { version, piece }: SeenArticleIn
): Promise<ReviewedPiece[]> {
    const article = await getUnchangedArticle(db, topic, version);
    const now = piecesOf(article)[piece];
    const marked = markOn(piece, await getMarks(db, topic));
    if (!now || !marked) throw notMarkedError();
    await db
        .update(articleMarks)
        .set({ seen: { ...marked.seen, [piece]: now } })
        .where(and(eq(topicColumn, topic), eq(targetColumn, marked.target)));
    return reviewArticle(article, await getMarks(db, topic));
}

function notMarkedError() {
    return handledError("It isn't marked.", HttpStatus.NOT_FOUND);
}

/** Not `like`, since a card's title can hold its wildcards. */
function isInSection(section: string) {
    const start = `${section}/`;
    return sql`substr(${targetColumn}, 1, ${start.length}) = ${start}`;
}

export async function getSinceMarked(
    db: Db,
    topic: ArticleId,
    piece: string
): Promise<SinceMarkedOut> {
    const article = (await listLiveArticles(db))[topic];
    const after = article && piecesOf(article)[piece];
    const marked = markOn(piece, await getMarks(db, topic));
    if (!after || !marked) throw notMarkedError();
    return { before: marked.seen[piece] as object | undefined, after };
}

/** What an agent goes by, beside an article. Undefined while nothing in it is marked. */
export async function describeMarks(
    db: Db,
    topic: ArticleId,
    article: Article
): Promise<({ about: string } & Partial<Record<Mark, string[]>>) | undefined> {
    const pieces = reviewArticle(article, await getMarks(db, topic));
    if (!pieces.some(({ mark }) => mark)) return undefined;
    const marked = MARKS.map((mark): [Mark, string[]] => [
        mark,
        pieces.flatMap((each) => (each.mark === mark ? [each.id] : []))
    ]);
    return {
        about: `An admin marked these, each a section's words or section/card. ${GREEN_RULE} Yellow needs small changes, and red needs reworking.`,
        ...Object.fromEntries(marked)
    };
}

const GREEN_RULE =
    "Green is good as it is: change it only where a person asked for that very change, or for a technical fix or formatting that leaves what it says and shows alone.";

/** Refuses a change to what's green, unless its agent says why it may. */
export async function requireGreenUntouched(
    db: Db,
    topic: ArticleId,
    before: Article,
    after: Article
): Promise<void> {
    const marks = await getMarks(db, topic);
    const green = changedPieces(before, after).filter(
        (id) => markOn(id, marks)?.mark === "green"
    );
    if (!green.length) return;
    throw handledError(
        `This changes what an admin marked green: ${green.join("; ")}. ${GREEN_RULE} Leave these out, or say which it is in \`green\`.`,
        HttpStatus.CONFLICT
    );
}
