import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import {
    type ApiError,
    forbiddenError,
    handledError
} from "../../lib/api-error";
import type { AppContext, AppContextEnv } from "../../lib/context";
import { SIGNED_OUT_USER_ID } from "../analytics/logged-event";
import { requireIdentified, requireIdentifiedMiddleware } from "../auth/guards";
import { isIdentified } from "../auth/request-auth";
import { getRequiredParam } from "../teams/guards";
import { isArticleId } from "../../../../skill/src/assembly/read-article.ts";
import { soloTeamOf } from "../teams/invited";
import { getRole } from "../teams/store";
import { commentedArticles, getLiveArticle } from "./articles";
import type { Commented } from "./comments";
import { ARTICLES_ID } from "./contract";
import { canCommentOnExamples, namedExample } from "./examples";
import {
    getDesign,
    getDesignAccess,
    type DesignAccess,
    type DesignRow
} from "./store";
import { commentedTeamArticle, findTeamArticle } from "./team-articles";

/** Who may look at a robot at all, before whose it is. */
export const requireViewerMiddleware = requireIdentifiedMiddleware;

/** As {@link requireViewerMiddleware}, for what only shows a robot: an example is anyone's to see. */
export const requireViewerOrExampleMiddleware: MiddlewareHandler<
    AppContextEnv
> = async (c, next) => {
    if (!(await isIdentified(c)) && !(await namedExample(c))) {
        await requireIdentified(c);
    }
    await next();
};

export function designRoute(): string {
    return "/designs/:designId";
}

/** The robot a route names, for whoever may see it. One that's private isn't told apart from none. */
export async function requireDesign(
    c: AppContext,
    id = getRequiredParam(c, "designId")
): Promise<{ design: DesignRow; access: DesignAccess }> {
    const db = getDb(c.env.DB);
    const design = await getDesign(db, id);
    const access =
        design &&
        (await getDesignAccess(
            db,
            design,
            await c.var.getUserId(),
            c.req.query("link")
        ));
    if (!design || !access?.canView) {
        throw noDesignError();
    }
    return { design, access };
}

export function noDesignError(): ApiError {
    return handledError(
        "This robot is private, or was deleted.",
        HttpStatus.NOT_FOUND
    );
}

export function notManagedError(): ApiError {
    return forbiddenError(
        "Only its creator and your team's admins can change this robot."
    );
}

export function requireRobot(
    { proposalFor }: DesignRow,
    refusal: string
): void {
    if (proposalFor === null) return;
    throw handledError(refusal, HttpStatus.BAD_REQUEST);
}

export async function requireManagedDesign(c: AppContext): Promise<DesignRow> {
    const { design, access } = await requireDesign(c);
    if (!access.canManage) {
        throw notManagedError();
    }
    return design;
}

/** The robot, example or articles a route names, for whoever may read its comments and write them. */
export async function requireCommentedDesign(
    c: AppContext,
    id = getRequiredParam(c, "designId")
): Promise<Commented> {
    if (id === ARTICLES_ID) {
        if (await canCommentOnExamples(c)) {
            return commentedArticles(getDb(c.env.DB));
        }
        throw forbiddenError("Only admins can comment on an article.");
    }
    const example = await namedExample(c, id);
    if (example) {
        if (await canCommentOnExamples(c)) return example;
        throw forbiddenError("Only admins can comment on an example.");
    }
    const article = await getTeamArticle(c, id);
    if (article) return article.commented;
    const { design, access } = await requireDesign(c, id);
    if (!access.isMember) {
        throw forbiddenError("Only the robot's team can comment on it.");
    }
    return design;
}

/** The robot a route names, for its team, who alone see its versions and the files it's designed in. */
export async function requireTeamDesign(
    c: AppContext,
    id = getRequiredParam(c, "designId")
): Promise<DesignRow> {
    const { design, access } = await requireDesign(c, id);
    if (!access.isMember) {
        throw forbiddenError("Only the robot's team can see its versions.");
    }
    return design;
}

/** Whether a person or an agent acting for one asks, and not just a visitor. */
async function hasUser(c: AppContext): Promise<boolean> {
    return c.var.agentId !== undefined || (await isIdentified(c));
}

/** Whose team articles the caller may read; undefined for a visitor. */
export async function getReaderId(c: AppContext): Promise<string | undefined> {
    return (await hasUser(c)) ? c.var.getUserId() : undefined;
}

/** Who a use of Aster is counted for: everybody signed out is counted together. */
export async function getCountedUserId(c: AppContext): Promise<string> {
    return (await getReaderId(c)) ?? SIGNED_OUT_USER_ID;
}

/** A team's article, for its members alone. */
async function getTeamArticle(c: AppContext, id: string) {
    const db = getDb(c.env.DB);
    const userId = await getReaderId(c);
    const found =
        userId === undefined
            ? undefined
            : await findTeamArticle(db, id, userId);
    const article = found && (await getLiveArticle(db, id));
    if (!article) return undefined;
    return { ...found, commented: commentedTeamArticle(found.row, article) };
}

/** What an article is commented on under, whose it is and what the caller may do with it. */
export interface ArticleAccess {
    topic: string;
    /** What its comments and pushes are under. */
    commentedId: string;
    /** Absent for one of Aster's own. */
    teamId?: string;
    canDelete: boolean;
}

/** An article, for whoever may read it. A team's isn't told apart from none by anyone else. */
export async function requireArticle(
    c: AppContext,
    topic: string
): Promise<ArticleAccess> {
    if (isArticleId(topic)) {
        return { topic, commentedId: ARTICLES_ID, canDelete: false };
    }
    if (!(await hasUser(c))) await requireIdentified(c);
    const found = await getTeamArticle(c, topic);
    if (!found) throw noArticleError();
    const { row, canDelete } = found;
    return { topic, commentedId: topic, teamId: row.teamId, canDelete };
}

/** An article, for whoever may change it: an admin for Aster's own, and anyone on its team for a team's. */
export async function requireChangeableArticle(
    c: AppContext,
    topic: string
): Promise<ArticleAccess> {
    const access = await requireArticle(c, topic);
    if (access.teamId !== undefined || (await canCommentOnExamples(c))) {
        return access;
    }
    throw forbiddenError("Only admins can change an article.");
}

export function noArticleError(): ApiError {
    return handledError(
        "This article is another team's, or was deleted.",
        HttpStatus.NOT_FOUND
    );
}

/** A team the caller is on, or the one that holds what's theirs alone. */
export async function requireOwnTeam(
    c: AppContext,
    given: string | undefined,
    refusal: string
): Promise<string> {
    const db = getDb(c.env.DB);
    const userId = await c.var.getUserId();
    if (given === undefined) {
        const name = await c.var.getUserName();
        return soloTeamOf(db, { userId, name }, new Date());
    }
    if ((await getRole(db, given, userId)) === undefined) {
        throw forbiddenError(refusal);
    }
    return given;
}
