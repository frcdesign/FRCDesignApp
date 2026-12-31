import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import {
    type ApiError,
    forbiddenError,
    handledError
} from "../../lib/api-error";
import type { AppContext, AppContextEnv } from "../../lib/context";
import { requireIdentified, requireIdentifiedMiddleware } from "../auth/guards";
import { isIdentified } from "../auth/request-auth";
import { getRequiredParam } from "../teams/guards";
import { commentedArticles } from "./articles";
import type { Commented } from "./comments";
import { ARTICLES_ID } from "./contract";
import { canCommentOnExamples, namedExample } from "./examples";
import {
    getDesign,
    getDesignAccess,
    type DesignAccess,
    type DesignRow
} from "./store";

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
