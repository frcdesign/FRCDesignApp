import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import {
    type ApiError,
    forbiddenError,
    handledError
} from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { requireSignInMiddleware } from "../auth/guards";
import { getRequiredParam } from "../teams/guards";
import {
    getStudio,
    getStudioAccess,
    type StudioAccess,
    type StudioRow
} from "./store";

/** Who may look at a robot at all, before whose it is. The one place that asks for Onshape. */
export const requireViewerMiddleware = requireSignInMiddleware;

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

/** The robot a route names, for whoever may read its comments and write them. */
export async function requireCommentedStudio(
    c: AppContext
): Promise<StudioRow> {
    const { studio, access } = await requireStudio(c);
    if (!access.canComment) {
        throw forbiddenError("Only the robot's team can comment on it.");
    }
    return studio;
}
