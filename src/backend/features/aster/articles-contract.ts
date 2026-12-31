/** What the frontend shares of articles: a leaf, as `contract.ts` is. */
import type { Article } from "../../../../skill/src/assembly/articles.ts";
import type { Author } from "../../../../skill/src/assembly/comment.ts";
import type { TopicId } from "../../../../skill/src/assembly/topics.ts";

/** `GET /api/articles`. */
export interface ArticlesOut {
    articles: (Pick<Article, "title" | "intro"> & {
        topic: TopicId;
        /** The robots in its examples, and the section each is in. */
        shows: { robot: string; section: string; title: string }[];
    })[];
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
