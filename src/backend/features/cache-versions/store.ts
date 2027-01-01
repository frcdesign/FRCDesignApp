import { eq, inArray, ne, sql } from "drizzle-orm";
import { getDb, type Db } from "../../db/client";
import { teamMembers } from "../../db/schema";
import { runInBackground } from "../../lib/background";
import type { AppBindings, AppContextEnv } from "../../lib/context";
import type { MiddlewareHandler } from "hono";
import { getClientRelay, READERS_TAG, userTag } from "../push/client-relay";
import { PushType } from "../push/contract";
import {
    type AsterVersionsOut,
    type CacheScope,
    SHARED_SCOPE,
    WIKI_SCOPE
} from "./contract";
import { cacheVersions } from "./schema";

const TEAM = "team:";
const USER = "user:";

/** Every version someone's reads are kept under, all as they were at once; 0 for what hasn't changed yet. */
export async function getCacheVersions(
    db: Db,
    userId: string | undefined
): Promise<AsterVersionsOut["versions"]> {
    const scopes: CacheScope[] = [WIKI_SCOPE, SHARED_SCOPE];
    if (userId !== undefined) scopes.push(`${USER}${userId}`);
    const teamScope = sql<CacheScope>`${TEAM} || ${teamMembers.teamId}`;
    const [known, teams] = await db.batch([
        db
            .select({
                scope: cacheVersions.scope,
                version: cacheVersions.version
            })
            .from(cacheVersions)
            .where(inArray(cacheVersions.scope, scopes)),
        db
            .select({
                scope: teamScope.as("team_scope"),
                version: cacheVersions.version
            })
            .from(teamMembers)
            .leftJoin(cacheVersions, eq(cacheVersions.scope, teamScope))
            .where(eq(teamMembers.userId, userId ?? ""))
    ]);
    return Object.fromEntries([
        ...scopes.map((scope) => [scope, 0]),
        ...[...known, ...teams].map(({ scope, version }) => [
            scope,
            version ?? 0
        ])
    ]) as AsterVersionsOut["versions"];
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
    if (scope.startsWith(USER)) return [userTag(scope.slice(USER.length))];
    if (!scope.startsWith(TEAM)) return [READERS_TAG];
    const members = await db
        .select({ userId: teamMembers.userId })
        .from(teamMembers)
        .where(eq(teamMembers.teamId, scope.slice(TEAM.length)));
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
