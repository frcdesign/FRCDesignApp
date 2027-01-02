/** What the frontend shares of articles: a leaf, as `contract.ts` is. */
import type {
    Article,
    ArticleId
} from "../../../../skill/src/assembly/articles.ts";
import type {
    Mark,
    ReviewedPiece
} from "../../../../skill/src/assembly/article-marks.ts";
import type { ArticleHit } from "../../../../skill/src/assembly/read-article.ts";
import type { Author } from "../../../../skill/src/assembly/comment.ts";
import type { CHECKS_TOPIC } from "./checks-contract";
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

/** `GET /api/articles/reviews`, for admins: Aster's own articles by topic, and its checks, in pieces. */
export interface ArticleReviewsOut {
    reviews: Partial<Record<ArticleId | typeof CHECKS_TOPIC, ReviewedPiece[]>>;
}

/** `PUT /api/articles/:topic/mark`, for admins. Answered with the article's pieces. */
export interface MarkArticleIn {
    /** The version that was looked at. */
    version: number;
    /** A piece, a section with its cards, or `WHOLE_ARTICLE`. */
    target: string;
    /** Null to take the mark away. */
    mark: Mark | null;
}

/** `PUT /api/articles/:topic/seen`, for admins: a piece that changed since it was marked keeps its mark as it is now. Answered as a mark is. */
export interface SeenArticleIn {
    version: number;
    piece: string;
}

/** `GET /api/articles/:topic/since?piece=`, for admins: a piece as it was marked, and as it is. */
export interface SinceMarkedOut {
    /** Absent for one that's new. */
    before?: object;
    after: object;
}

/** `GET /api/articles/green`, for anyone: the pieces no change may touch unasked, which pull requests are checked against. */
export interface GreenPiecesOut {
    green: Partial<Record<ArticleId, string[]>>;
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
