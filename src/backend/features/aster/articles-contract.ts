/** What the frontend shares of articles: a leaf, as `contract.ts` is. */
import type {
    Article,
    ArticleId
} from "../../../../skill/src/assembly/articles.ts";
import type { ArticleHit } from "../../../../skill/src/assembly/read-article.ts";
import type { Author } from "../../../../skill/src/assembly/comment.ts";
import type { FirstTeam } from "../teams/contract";

export const MAX_TEAM_ARTICLES = 200;
/** Letters of its JSON. */
export const MAX_ARTICLE_LENGTH = 300_000;

/** An article in a list. */
export interface ArticleSummary extends Pick<Article, "title" | "intro"> {
    /** The robots in its examples, and the section each is in. */
    shows: { robot: string; section: string; title: string }[];
    /** Its thumbnail's url. Absent for one that shows no robot. */
    picture?: string;
}

/** One that only a team's members read. */
export interface TeamArticleSummary extends ArticleSummary {
    id: string;
    /** Absent for the articles of someone on their own. */
    team?: FirstTeam;
    /** Whether the caller added it, or is one of the team's admins. */
    canDelete: boolean;
}

/** `GET /api/articles`. */
export interface ArticlesOut {
    articles: (ArticleSummary & { topic: ArticleId })[];
    /** Those of the caller's teams, the newest first. Absent while signed out. */
    mine?: TeamArticleSummary[];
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

/** `POST /api/articles`: a team's own. */
export interface NewArticleIn {
    /** Absent for someone on their own. */
    teamId?: string;
    /** Its JSON. */
    content: string;
}

export interface NewArticleOut {
    id: string;
}

/** `PUT /api/articles/:topic`: a team's own, from its file. */
export interface ReplaceArticleIn {
    /** The version it takes the place of. */
    base: number;
    content: string;
}
