/** Aster's own articles and checks, marked green, yellow or red by the wiki's admins. */
import { and, eq, ne, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import {
    changedPieces,
    type Mark,
    markOn,
    MARKS,
    type Pieces,
    type PlacedMark,
    piecesOf,
    piecesUnder,
    type ReviewedPiece,
    reviewPieces,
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
import { CHECK_PIECES, getUnchangedChecks } from "./checks";
import { CHECKS_TOPIC } from "./checks-contract";
import { articleMarks } from "./schema";

/** What's marked: one of Aster's own articles, or all of its checks. */
export type MarkedTopic = ArticleId | typeof CHECKS_TOPIC;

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
    const all: [string, Pieces][] = [
        [CHECKS_TOPIC, CHECK_PIECES],
        ...Object.entries(live).flatMap(
            ([topic, article]): [string, Pieces][] =>
                article ? [[topic, piecesOf(article)]] : []
        )
    ];
    return Object.fromEntries(
        all.map(([topic, pieces]) => [
            topic,
            reviewPieces(
                pieces,
                marks.filter((each) => each.topic === topic)
            )
        ])
    );
}

/** What's marked of it, as long as it's still the version someone read. */
async function getUnchangedPieces(
    db: Db,
    topic: MarkedTopic,
    version: number
): Promise<Pieces> {
    return topic === CHECKS_TOPIC
        ? getUnchangedChecks(version)
        : piecesOf(await getUnchangedArticle(db, topic, version));
}

async function getLivePieces(
    db: Db,
    topic: MarkedTopic
): Promise<Pieces | undefined> {
    if (topic === CHECKS_TOPIC) return CHECK_PIECES;
    const article = (await listLiveArticles(db))[topic];
    return article && piecesOf(article);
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

/** Marks some of an article, or a check, as it was read, or takes its mark away. */
export async function markArticle(
    db: Db,
    topic: MarkedTopic,
    { version, target, mark }: MarkArticleIn,
    userId: string
): Promise<ReviewedPiece[]> {
    const pieces = await getUnchangedPieces(db, topic, version);
    const seen = piecesUnder(target, pieces);
    if (!Object.keys(seen).length) {
        throw handledError("That isn't there to mark.", HttpStatus.BAD_REQUEST);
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
    return reviewPieces(pieces, await getMarks(db, topic));
}

/** Keeps a piece's mark, on what it says now. What else the mark covers is left as it was seen. */
export async function keepMark(
    db: Db,
    topic: MarkedTopic,
    { version, piece }: SeenArticleIn
): Promise<ReviewedPiece[]> {
    const pieces = await getUnchangedPieces(db, topic, version);
    const now = pieces[piece];
    const marked = markOn(piece, await getMarks(db, topic));
    if (!now || !marked) throw notMarkedError();
    await db
        .update(articleMarks)
        .set({ seen: { ...marked.seen, [piece]: now } })
        .where(and(eq(topicColumn, topic), eq(targetColumn, marked.target)));
    return reviewPieces(pieces, await getMarks(db, topic));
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
    topic: MarkedTopic,
    piece: string
): Promise<SinceMarkedOut> {
    const after = (await getLivePieces(db, topic))?.[piece] as
        | object
        | undefined;
    const marked = markOn(piece, await getMarks(db, topic));
    if (!after || !marked) throw notMarkedError();
    return { before: marked.seen[piece] as object | undefined, after };
}

/** What an agent goes by, beside an article or the checks. Undefined while nothing there is marked. */
export async function describeMarks(
    db: Db,
    topic: MarkedTopic,
    all: Pieces
): Promise<({ about: string } & Partial<Record<Mark, string[]>>) | undefined> {
    const pieces = reviewPieces(all, await getMarks(db, topic));
    if (!pieces.some(({ mark }) => mark)) return undefined;
    const marked = MARKS.map((mark): [Mark, string[]] => [
        mark,
        pieces.flatMap((each) => (each.mark === mark ? [each.id] : []))
    ]);
    return {
        about: `An admin marked these, each ${topic === CHECKS_TOPIC ? "a check or a guide" : "a section's words or section/card"}. ${GREEN_RULE} Yellow needs small changes, and red needs reworking.`,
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
