import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import {
    type ApiError,
    forbiddenError,
    handledError
} from "../../lib/api-error";
import type { AppContext, AppContextEnv } from "../../lib/context";
import { requireSignIn, requireSignInMiddleware } from "../auth/guards";
import { isSignedIn } from "../auth/request-auth";
import { getRequiredParam } from "../teams/guards";
import type { Commented } from "./comments";
import { canCommentOnExamples, namedExample } from "./examples";
import {
    getStudio,
    getStudioAccess,
    type StudioAccess,
    type StudioRow
} from "./store";

/** Who may look at a robot at all, before whose it is. */
export const requireViewerMiddleware = requireSignInMiddleware;

/** As {@link requireViewerMiddleware}, for what only shows a robot: an example is anyone's to see. */
export const requireViewerOrExampleMiddleware: MiddlewareHandler<
    AppContextEnv
> = async (c, next) => {
    if (!(await isSignedIn(c)) && !(await namedExample(c))) {
        await requireSignIn(c);
    }
    await next();
};

export function studioRoute(): string {
    return "/studios/:studioId";
}

/** The robot a route names, for whoever may see it. One that's private isn't told apart from none. */
export async function requireStudio(
    c: AppContext
): Promise<{ studio: StudioRow; access: StudioAccess }> {
    const db = getDb(c.env.DB);
    const studio = await getStudio(db, getRequiredParam(c, "studioId"));
    const access =
        studio &&
        (await getStudioAccess(
            db,
            studio,
            await c.var.getUserId(),
            c.req.query("link")
        ));
    if (!studio || !access?.canView) {
        throw noStudioError();
    }
    return { studio, access };
}

export function noStudioError(): ApiError {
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

export async function requireManagedStudio(c: AppContext): Promise<StudioRow> {
    const { studio, access } = await requireStudio(c);
    if (!access.canManage) {
        throw notManagedError();
    }
    return studio;
}

/** The robot or example a route names, for whoever may read its comments and write them. */
export async function requireCommentedStudio(
    c: AppContext
): Promise<Commented> {
    const example = await namedExample(c);
    if (example) {
        if (await canCommentOnExamples(c)) return example;
        throw forbiddenError("Only admins can comment on an example.");
    }
    const { studio, access } = await requireStudio(c);
    if (!access.isMember) {
        throw forbiddenError("Only the robot's team can comment on it.");
    }
    return studio;
}

/** The robot a route names, for its team, who alone see its versions and the files it's designed in. */
export async function requireTeamStudio(c: AppContext): Promise<StudioRow> {
    const { studio, access } = await requireStudio(c);
    if (!access.isMember) {
        throw forbiddenError("Only the robot's team can see its versions.");
    }
    return studio;
}
