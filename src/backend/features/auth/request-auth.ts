/** `createApp` binds `productionAuth` onto every request; routes ask through `c.var`. */
import { env as processEnv } from "process";
import { OAuthApi } from "../../lib/onshape/client";
import { tokenFromStaging } from "../preview-auth/staging-token";
import { getSessionInfo, getUserId } from "../../lib/onshape/endpoints/users";
import { type AppContext, type AuthResolver } from "../../lib/context";
import { eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import { teams } from "../../db/schema";
import {
    getTeamLibraryTeamId,
    isTeamLibraryId,
    type LibraryId,
    type TeamLibraryId
} from "../library/library-id";
import { TeamRole } from "../teams/contract";
import { getRole } from "../teams/store";
import { getAdminTeam } from "../admin-team/store";
import { AccessLevel, hasEditorAccess } from "./access-level";
import {
    rememberBackgroundSession,
    rememberOverriddenSession
} from "./background-sessions";
import {
    getOauthClient,
    makeAuthTokens,
    TOKEN_ENDPOINT
} from "./onshape-oauth";
import {
    type AuthTokens,
    getSession,
    getSessionId,
    type Session,
    saveSession
} from "./session";
import { cookieNames } from "./cookie-options";
import { getDocumentCompanyId, getSessionCompanyId } from "./company";
import { PERSONAL_COMPANY_ID } from "./personal-company";

/** Stable fake user id used for FORCE_SIGNED_IN testing sessions. */
const FORCE_SIGNED_IN_USER_ID = "force-signed-in-user";

/** New tokens for a session, saved to it: from Onshape, or for a Preview's, from staging. */
async function refreshSession(
    kv: KVNamespace,
    sessionId: string,
    session: Session
): Promise<AuthTokens> {
    const newTokens = session.stagingHandle
        ? {
              ...(await tokenFromStaging(session.stagingHandle)),
              refreshToken: ""
          }
        : makeAuthTokens(
              await getOauthClient().refreshAccessToken(
                  TOKEN_ENDPOINT,
                  session.refreshToken,
                  []
              )
          );
    // Awaited: a cancelled write leaves the old token, so every request refreshes.
    await saveSession(kv, sessionId, { ...session, ...newTokens });
    return newTokens;
}

export async function getOnshapeApiFromSessionId(
    kv: KVNamespace,
    sessionId: string
): Promise<OAuthApi> {
    const session = await getSession(kv, sessionId);
    const refreshCallback = async () =>
        (await refreshSession(kv, sessionId, session)).accessToken;

    let accessToken = session.accessToken;
    // If the token expired in the past, refresh immediately
    if (session.expiresAt <= Date.now()) {
        accessToken = await refreshCallback();
    }

    return new OAuthApi(accessToken, refreshCallback);
}

/** A session's access token, refreshed first when it would expire within `minLifetimeMs`. */
export async function freshAccessToken(
    kv: KVNamespace,
    sessionId: string,
    minLifetimeMs: number
): Promise<{ accessToken: string; expiresAt: number }> {
    const session = await getSession(kv, sessionId);
    if (session.expiresAt - Date.now() > minLifetimeMs) {
        return {
            accessToken: session.accessToken,
            expiresAt: session.expiresAt
        };
    }
    const { accessToken, expiresAt } = await refreshSession(
        kv,
        sessionId,
        session
    );
    return { accessToken, expiresAt };
}

/** Cached on the context; call it through `c.var`. */
export async function getOnshapeApi(c: AppContext): Promise<OAuthApi> {
    const cached = c.get("onshapeApi");
    if (cached) return cached;
    const api = await getOnshapeApiFromSessionId(c.env.KV, getSessionId(c));
    c.set("onshapeApi", api);
    return api;
}

/** Takes a session id, since work a request starts can outlive it. */
async function getUserIdFromSessionId(
    kv: KVNamespace,
    sessionId: string
): Promise<string> {
    const session = await getSession(kv, sessionId);
    if (session.userId) return session.userId;

    const userId = await getUserId(
        await getOnshapeApiFromSessionId(kv, sessionId)
    );
    await saveSession(kv, sessionId, { ...session, userId });
    return userId;
}

/** Returns the caller's Onshape user id, resolved once and kept on the session. */
function getCachedUserId(c: AppContext): Promise<string> {
    return getUserIdFromSessionId(c.env.KV, getSessionId(c));
}

/**
 * The session is the launching user's, for the company their Onshape session is
 * in or the document's. Every personal account shares one company, so only the user id tells two
 * apart.
 */
export async function isAuthenticated(c: AppContext): Promise<boolean> {
    const problem = await findAuthProblem(c);
    if (problem) {
        console.warn("Launch needs sign-in", {
            problem,
            cookies: cookieNames(c)
        });
    }
    return problem === undefined;
}

/** Why the session can't open this launch, for the log; undefined when it can. */
async function findAuthProblem(c: AppContext): Promise<string | undefined> {
    try {
        const onshapeApi = await c.var.getOnshapeApi();
        const sessionInfo = await getSessionInfo(onshapeApi);
        // Onshape reports no company outside an enterprise.
        const tokenCompanyId = sessionInfo.company?.id ?? PERSONAL_COMPANY_ID;
        // The document's own company's grant can edit it: a personal grant
        // for a personal document opened from an enterprise's session.
        if (
            tokenCompanyId !== getSessionCompanyId(c) &&
            tokenCompanyId !== getDocumentCompanyId(c)
        ) {
            return "session is another company's";
        }
        const launchUserId = c.req.query("userId");
        if (launchUserId !== undefined && launchUserId !== sessionInfo.id) {
            return "session is another user's";
        }
        return undefined;
    } catch (error) {
        return error instanceof Error ? error.message : String(error);
    }
}

/** The dev-only escape hatches are ignored in production. */
function isDevelopment(): boolean {
    return processEnv.NODE_ENV !== "production";
}

function isForceSignedIn(c: AppContext): boolean {
    return !!c.env.FORCE_SIGNED_IN && isDevelopment();
}

/** The access level granted without asking Onshape, in dev only. */
function getAccessLevelOverride(c: AppContext): AccessLevel | undefined {
    if (!isDevelopment()) {
        return undefined;
    }
    return c.env.VITE_ACCESS_LEVEL_OVERRIDE as AccessLevel | undefined;
}

/** Whether the session resolves to tokens Onshape will take. */
async function hasOnshapeSession(c: AppContext): Promise<boolean> {
    try {
        await c.var.getOnshapeApi();
        return true;
    } catch {
        return false;
    }
}

/** Memoized on the request. */
export async function isSignedIn(c: AppContext): Promise<boolean> {
    const cached = c.get("signedIn");
    if (cached !== undefined) return cached;

    const signedIn = isForceSignedIn(c) || (await hasOnshapeSession(c));
    c.set("signedIn", signedIn);
    return signedIn;
}

/** The owner's anywhere; otherwise the library's admin team as last synced. */
async function getLibraryAccessLevel(
    c: AppContext,
    libraryId: LibraryId
): Promise<AccessLevel> {
    const userId = await getCachedUserId(c);
    const level = await lookUpAccessLevel(c, libraryId, userId);
    if (hasEditorAccess(level)) {
        await rememberBackgroundSession(c.env.KV, userId, getSessionId(c));
    }
    return level;
}

async function lookUpAccessLevel(
    c: AppContext,
    libraryId: LibraryId,
    userId: string
): Promise<AccessLevel> {
    if (c.env.OWNER_USER_ID && userId === c.env.OWNER_USER_ID) {
        return AccessLevel.OWNER;
    }
    if (isTeamLibraryId(libraryId)) {
        return lookUpTeamLibraryAccessLevel(c, libraryId, userId);
    }
    const adminTeam = await getAdminTeam(c.env, libraryId);
    const member = adminTeam.find((entry) => entry.userId === userId);
    if (!member) {
        return AccessLevel.USER;
    }
    return member.isTeamAdmin ? AccessLevel.ADMIN : AccessLevel.EDITOR;
}

/** The team's admins administer it; its members edit it while the team lets them. */
async function lookUpTeamLibraryAccessLevel(
    c: AppContext,
    libraryId: TeamLibraryId,
    userId: string
): Promise<AccessLevel> {
    const db = getDb(c.env.DB);
    const teamId = getTeamLibraryTeamId(libraryId);
    const role = await getRole(db, teamId, userId);
    if (role === TeamRole.ADMIN) {
        return AccessLevel.ADMIN;
    }
    if (role !== TeamRole.MEMBER) {
        return AccessLevel.USER;
    }
    const team = await db
        .select({ membersEditLibrary: teams.membersEditLibrary })
        .from(teams)
        .where(eq(teams.id, teamId))
        .get();
    return team?.membersEditLibrary ? AccessLevel.EDITOR : AccessLevel.USER;
}

/** So a load nobody is signed in behind, like a webhook's, can borrow the session in dev. */
async function rememberOverriddenUser(
    c: AppContext,
    override: AccessLevel
): Promise<void> {
    if (
        hasEditorAccess(override) &&
        !isForceSignedIn(c) &&
        (await isSignedIn(c))
    ) {
        await rememberOverriddenSession(c.env.KV, getSessionId(c));
    }
}

/** getAccessLevel falls back to USER without a real session. */
export const productionAuth: AuthResolver = (c) => ({
    getOnshapeApi: () => getOnshapeApi(c),
    getUserId: () => {
        // FORCE_SIGNED_IN has no real Onshape session; use a stable fake id.
        if (isForceSignedIn(c)) {
            return Promise.resolve(FORCE_SIGNED_IN_USER_ID);
        }
        return getCachedUserId(c);
    },
    getAccessLevel: async (libraryId) => {
        const override = getAccessLevelOverride(c);
        if (override) {
            await rememberOverriddenUser(c, override);
            return override;
        }
        // FORCE_SIGNED_IN has no real session to identify the caller.
        if (!isForceSignedIn(c) && (await isSignedIn(c))) {
            return getLibraryAccessLevel(c, libraryId);
        }
        return AccessLevel.USER;
    },
    isAuthenticated: () => isAuthenticated(c)
});
