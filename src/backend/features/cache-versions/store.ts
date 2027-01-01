import { eq, inArray, ne, sql } from "drizzle-orm";
import { getDb, type Db } from "../../db/client";
import { teamMembers } from "../../db/schema";
import { runInBackground } from "../../lib/background";
import type { AppBindings, AppContextEnv } from "../../lib/context";
import type { MiddlewareHandler } from "hono";
import { getClientRelay, READERS_TAG, userTag } from "../push/client-relay";
import { PushType } from "../push/contract";
import {
    type ReaderVersionsOut,
    type CacheScope,
    scopeOf,
    SHARED_SCOPE,
    TEAM_SCOPES,
    USER_SCOPES,
    WIKI_SCOPE
} from "./contract";
import { cacheVersions } from "./schema";

/** Every version someone's reads are kept under, all as they were at once; 0 for what hasn't changed yet. */
export async function getCacheVersions(
    db: Db,
    userId: string | undefined
): Promise<ReaderVersionsOut["versions"]> {
    const own: CacheScope[] = [WIKI_SCOPE, SHARED_SCOPE];
    if (userId !== undefined) {
        own.push(...USER_SCOPES.map((kind) => scopeOf(kind, userId)));
    }
    const teamScopes = TEAM_SCOPES.map(
        (kind) => sql`${kind + ":"} || ${teamMembers.teamId}`
    );
    const [known, teams] = await db.batch([
        db
            .select({
                scope: cacheVersions.scope,
                version: cacheVersions.version
            })
            .from(cacheVersions)
            .where(inArray(cacheVersions.scope, own)),
        db
            .select({
                teamId: teamMembers.teamId,
                scope: cacheVersions.scope,
                version: cacheVersions.version
            })
            .from(teamMembers)
            .leftJoin(
                cacheVersions,
                sql`${cacheVersions.scope} in (${sql.join(teamScopes, sql`, `)})`
            )
            .where(eq(teamMembers.userId, userId ?? ""))
    ]);
    const unchanged = [
        ...own,
        ...teams.flatMap(({ teamId }) =>
            TEAM_SCOPES.map((kind) => scopeOf(kind, teamId))
        )
    ];
    return Object.fromEntries([
        ...unchanged.map((scope) => [scope, 0]),
        ...[...known, ...teams].flatMap(({ scope, version }) =>
            scope === null ? [] : [[scope, version]]
        )
    ]) as ReaderVersionsOut["versions"];
}

/** Tells open pages of every version raised since the last time, whoever raised it: a team's to its members alone. */
export async function pushRaisedVersions(env: AppBindings): Promise<void> {
    const db = getDb(env.DB);
    const raised = await db
        .update(cacheVersions)
        .set({ pushed: sql`${cacheVersions.version}` })
        .where(ne(cacheVersions.pushed, cacheVersions.version))
        .returning();
    for (const { scope, version } of raised) {
        await getClientRelay(env).tell(await tagsOf(db, scope), {
            type: PushType.CACHE_VERSION,
            scope: scope as CacheScope,
            version
        });
    }
}

/** As the team is now, so someone who has left hears nothing more of it. */
async function tagsOf(db: Db, scope: string): Promise<string[]> {
    const [kind, id] = scope.split(":");
    if (id === undefined) return [READERS_TAG];
    if (!(TEAM_SCOPES as readonly string[]).includes(kind)) {
        return [userTag(id)];
    }
    const members = await db
        .select({ userId: teamMembers.userId })
        .from(teamMembers)
        .where(eq(teamMembers.teamId, id));
    return members.map(({ userId }) => userTag(userId));
}

/** So that no route has to remember to, as none has to raise one. */
export const pushVersionsAfterWrites: MiddlewareHandler<AppContextEnv> = async (
    c,
    next
) => {
    await next();
    if (c.req.method === "GET" || c.req.method === "HEAD") return;
    await runInBackground(c, "push the cache versions", () =>
        pushRaisedVersions(c.env)
    );
};
