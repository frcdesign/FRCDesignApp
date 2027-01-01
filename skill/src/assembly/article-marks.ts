/** What the wiki's admins marked green, yellow or red, piece by piece. A leaf with no imports to run, as `scripts/wiki-green.ts` has no packages. */
import type { Article, ArticleExample, ArticleSection } from "./articles.ts";

export const MARKS = ["green", "yellow", "red"] as const;

export type Mark = (typeof MARKS)[number];

/** A mark on all of an article. A piece without a mark of its own has its section's, or else this. */
export const WHOLE_ARTICLE = "*";

/** The title, introduction, links and thumbnail. */
export const INTRO_PIECE = "intro";

/** What each piece said, by its id. */
export type Pieces = Record<string, unknown>;

export interface PlacedMark {
    /** A piece, a section with its cards, or `WHOLE_ARTICLE`. */
    target: string;
    mark: Mark;
    /** All it covered when it was marked. */
    seen: Pieces;
}

export interface ReviewedPiece {
    id: string;
    mark?: Mark;
    /** Whether the mark is on this one, and not on what it's in. */
    isOwn?: boolean;
    /** Since it was marked. */
    since?: "changed" | "new";
}

/** A section's words, or one of its cards. */
export function pieceId(section: string, card?: string): string {
    return card === undefined ? section : `${section}/${card}`;
}

const cardsOf = ({ ways = [], examples = [] }: ArticleSection) => [
    ...ways.flatMap((way) => way.examples ?? []),
    ...examples
];

/** An article as what's marked on its own: each section's words name its cards, so one that goes changes them. */
export function piecesOf(article: Article): Pieces {
    const { title, intro, picture, links, sections } = article;
    const pieces: Pieces = {
        [INTRO_PIECE]: { title, intro, picture, links }
    };
    const titles = (examples?: ArticleExample[]) =>
        examples?.map(({ title }) => title);
    for (const section of sections) {
        pieces[pieceId(section.id)] = {
            ...section,
            ways: section.ways?.map((way) => ({
                ...way,
                examples: titles(way.examples)
            })),
            examples: titles(section.examples)
        };
        for (const card of cardsOf(section)) {
            pieces[pieceId(section.id, card.title)] = card;
        }
    }
    return pieces;
}

/** From the nearest to the widest. */
function targetsOver(piece: string): string[] {
    const [section] = piece.split("/", 1);
    return [...new Set([piece, section, WHOLE_ARTICLE])];
}

export function piecesUnder(target: string, pieces: Pieces): Pieces {
    return Object.fromEntries(
        Object.entries(pieces).filter(([id]) =>
            targetsOver(id).includes(target)
        )
    );
}

export function markOn<T extends Pick<PlacedMark, "target">>(
    piece: string,
    marks: T[]
): T | undefined {
    for (const target of targetsOver(piece)) {
        const found = marks.find((mark) => mark.target === target);
        if (found) return found;
    }
    return undefined;
}

export function reviewArticle(
    article: Article,
    marks: PlacedMark[]
): ReviewedPiece[] {
    return Object.entries(piecesOf(article)).map(([id, now]) => {
        const found = markOn(id, marks);
        if (!found) return { id };
        const { mark, target, seen } = found;
        const since = !(id in seen)
            ? "new"
            : isSame(seen[id], now)
              ? undefined
              : "changed";
        return { id, mark, isOwn: target === id, since };
    });
}

/** Whether somebody still has to look at it: it was never marked, or isn't what was. */
export function isToReview({ mark, since }: ReviewedPiece): boolean {
    return !mark || since !== undefined;
}

/** Which pieces a change touches or takes away. */
export function changedPieces(before: Article, after: Article): string[] {
    const now = piecesOf(after);
    return Object.entries(piecesOf(before)).flatMap(([id, was]) =>
        id in now && isSame(was, now[id]) ? [] : [id]
    );
}

/** But for the order of its keys and the spaces in its words. */
function isSame(one: unknown, other: unknown): boolean {
    return plain(one) === plain(other);
}

function plain(value: unknown): string {
    return JSON.stringify(value, (_, each: unknown) => {
        if (typeof each === "string") return each.replace(/\s+/g, " ").trim();
        if (!each || typeof each !== "object" || Array.isArray(each)) {
            return each;
        }
        return Object.fromEntries(
            Object.entries(each).sort(([a], [b]) => (a < b ? -1 : 1))
        );
    });
}
