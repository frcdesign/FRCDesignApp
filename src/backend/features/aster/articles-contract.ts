/** What the frontend shares of articles: a leaf, as `contract.ts` is. */
import type {
    Article,
    ArticleId
} from "../../../../skill/src/assembly/articles.ts";
import type { ArticleHit } from "../../../../skill/src/assembly/read-article.ts";
import type { Author } from "../../../../skill/src/assembly/comment.ts";

/** `GET /api/articles`. */
export interface ArticlesOut {
    articles: (Pick<Article, "title" | "intro"> & {
        topic: ArticleId;
        /** The robots in its examples, and the section each is in. */
        shows: { robot: string; section: string; title: string }[];
    })[];
}

/** `GET /api/articles/search?q=`. */
export interface ArticleHitsOut {
    hits: ArticleHit[];
}

/** One change to an article, in `GET /api/articles/:topic/changes`, for admins. */
export interface ArticleChange {
    /** The version it made. */
    number: number;
    by: Author;
    note: string;
    /** The comment it answers. */
    commentId?: string;
    /** In ISO 8601. */
    at: string;
}

export interface ArticleChangesOut {
    /** The oldest first. */
    changes: ArticleChange[];
}

/** `GET /api/articles/:topic/changes/:number`, for admins. */
export interface ArticleChangeOut {
    before: Article;
    after: Article;
}

/** `POST /api/articles/:topic/undo`: puts back what a change replaced, as a new version. */
export interface UndoArticleIn {
    number: number;
}
