import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import { forbiddenError, handledError } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { isOwner, requireSignInMiddleware } from "../auth/guards";
import { getRequiredParam } from "../teams/guards";
import { getStudio, getStudioAccess, type StudioRow } from "./store";

/** Who may look at a robot at all, before whose it is. The one place that asks for Onshape. */
export const requireViewerMiddleware = requireSignInMiddleware;

export function studioRoute(): string {
    return "/studios/:studioId";
}

/** The robot a route names, for whoever may see it. One that's private isn't told apart from none. */
export async function requireStudio(
    c: AppContext
): Promise<{ studio: StudioRow; canManage: boolean }> {
    const db = getDb(c.env.DB);
    const studio = await getStudio(db, getRequiredParam(c, "studioId"));
    const access =
        studio &&
        (await getStudioAccess(
            db,
            studio,
            { userId: await c.var.getUserId(), isOwner: await isOwner(c) },
            c.req.query("link")
        ));
    if (!studio || !access?.canView) {
        throw handledError(
            "This robot is private, or was deleted.",
            HttpStatus.NOT_FOUND
        );
    }
    return { studio, canManage: access.canManage };
}

export async function requireManagedStudio(c: AppContext): Promise<StudioRow> {
    const { studio, canManage } = await requireStudio(c);
    if (!canManage) {
        throw forbiddenError(
            "Only its creator and your team's admins can change this robot."
        );
    }
    return studio;
}
