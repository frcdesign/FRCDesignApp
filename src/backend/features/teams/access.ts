/** Who may see a team library: its team's members, and the owner. */
import { eq } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import { insertables, libraries } from "../../db/schema";
import { forbiddenError, internalError } from "../../lib/api-error";
import type { AppContext, AppContextEnv } from "../../lib/context";
import { AccessLevel } from "../auth/access-level";
import { isSignedIn } from "../auth/request-auth";
import {
    DEFAULT_LIBRARY,
    getTeamLibraryTeamId,
    isTeamLibraryId,
    parseLibraryId,
    type TeamLibraryId
} from "../library/library-id";
import { getRole } from "./store";

async function isTeamMember(
    c: AppContext,
    libraryId: TeamLibraryId
): Promise<boolean> {
    if (!(await isSignedIn(c))) return false;
    const role = await getRole(
        getDb(c.env.DB),
        getTeamLibraryTeamId(libraryId),
        await c.var.getUserId()
    );
    if (role !== undefined) return true;
    return (await c.var.getAccessLevel(DEFAULT_LIBRARY)) === AccessLevel.OWNER;
}

async function teamLibraryExists(
    c: AppContext,
    libraryId: TeamLibraryId
): Promise<boolean> {
    const row = await getDb(c.env.DB)
        .select({ id: libraries.id })
        .from(libraries)
        .where(eq(libraries.id, libraryId))
        .get();
    return row !== undefined;
}

async function requireTeamLibraryAccess(
    c: AppContext,
    libraryId: TeamLibraryId
): Promise<void> {
    if (!(await teamLibraryExists(c, libraryId))) {
        throw internalError("Library not found", HttpStatus.NOT_FOUND);
    }
    if (!(await isTeamMember(c, libraryId))) {
        throw forbiddenError("Only the team's members can use its library.");
    }
}

const LIBRARY_SEGMENT = /\/library\/([^/]+)/;
const INSERTABLE_SEGMENT = /\/insertable\/([^/]+)/;

/**
 * Every route naming a team library, or a part in one, passes here first, so a
 * new route can't forget it. Built-in libraries stay open to everyone.
 */
export const teamLibraryGate: MiddlewareHandler<AppContextEnv> = async (
    c,
    next
) => {
    const libraryId = parseLibraryId(LIBRARY_SEGMENT.exec(c.req.path)?.[1]);
    if (libraryId && isTeamLibraryId(libraryId)) {
        await requireTeamLibraryAccess(c, libraryId);
    }

    const insertableId = INSERTABLE_SEGMENT.exec(c.req.path)?.[1];
    if (insertableId) {
        const row = await getDb(c.env.DB)
            .select({ libraryId: insertables.libraryId })
            .from(insertables)
            .where(eq(insertables.id, insertableId))
            .get();
        if (row && isTeamLibraryId(row.libraryId)) {
            await requireTeamLibraryAccess(c, row.libraryId);
        }
    }

    await next();
};
