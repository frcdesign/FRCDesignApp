/** Keeps what someone reads as themselves in their browser until it changes; see docs/architecture/platform.md. */
import { eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { libraries } from "../../db/schema";
import {
    cacheMiddleware,
    CachePolicy,
    keepWhileCurrent
} from "../../lib/cache";
import { type AppContext, getApp } from "../../lib/context";
import { getLibraryParam } from "../../lib/route-params";
import { canCommentOnExamples } from "../aster/examples";
import { getReaderId } from "../aster/guards";
import { requireKnownSignIn } from "../auth/guards";
import { getTeamParam } from "../teams/guards";
import {
    type OwnVersions,
    type PartsKind,
    partsVersion,
    type ReaderVersionsOut,
    ScopeKind,
    teamVersion,
    withLibraryVersion
} from "./contract";
import { getCacheVersions } from "./store";

export async function getReaderVersions(
    c: AppContext
): Promise<ReaderVersionsOut> {
    const id = await getReaderId(c);
    return {
        // First, so that a version is never newer than what's known of its reader
        reader: id ? { id, isAdmin: await canCommentOnExamples(c) } : undefined,
        versions: await getCacheVersions(getDb(c.env.DB), id)
    };
}

async function getOwnVersions(c: AppContext): Promise<OwnVersions> {
    const id = await c.var.getUserId();
    return {
        reader: { id },
        versions: await getCacheVersions(getDb(c.env.DB), id)
    };
}

/** With the library's own version, since what a part is called and how it's configured are read from there. */
async function withLibrary(c: AppContext, version: string): Promise<string> {
    const library = await getDb(c.env.DB)
        .select({ cacheVersion: libraries.cacheVersion })
        .from(libraries)
        .where(eq(libraries.id, getLibraryParam(c)))
        .get();
    return withLibraryVersion(version, library?.cacheVersion ?? 0);
}

/** For the caller's own parts in a library. */
export const partsCache = (kind: PartsKind) =>
    keepWhileCurrent(CachePolicy.PRIVATE_CACHE, async (c) =>
        withLibrary(c, partsVersion(await getOwnVersions(c), kind))
    );

/** For a team's parts in a library. */
export const teamPartsCache = (
    kind: ScopeKind.TEAM_SAVED | ScopeKind.TEAM_RECENTS
) =>
    keepWhileCurrent(CachePolicy.PRIVATE_CACHE, async (c) =>
        withLibrary(
            c,
            teamVersion(await getOwnVersions(c), kind, getTeamParam(c))
        )
    );

/** For who is on a team. */
export const teamCache = keepWhileCurrent(
    CachePolicy.PRIVATE_CACHE,
    async (c) =>
        teamVersion(await getOwnVersions(c), ScopeKind.TEAM, getTeamParam(c))
);

export const readerVersionRoutes = getApp();

readerVersionRoutes.get("/reader-versions", cacheMiddleware(), async (c) => {
    // Or a page would take its reader for a visitor
    await requireKnownSignIn(c);
    return c.json((await getReaderVersions(c)) satisfies ReaderVersionsOut);
});
