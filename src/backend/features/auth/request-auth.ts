/** `createApp` binds `productionAuth` onto every request; routes ask through `c.var`. */
import { HttpStatus } from "http-status-ts";
import { OAuth2RequestError, UnexpectedErrorResponseBodyError } from "arctic";
import { ApiError } from "../../lib/api-error";
import { OAuthApi } from "../../lib/onshape/client";
import { tokenFromStaging } from "../preview-auth/staging-token";
import { getSessionInfo, getUserId } from "../../lib/onshape/endpoints/users";
import { type AppContext, type AuthResolver } from "../../lib/context";
import { describeError } from "../../lib/error-text";
import type { LibraryId } from "../library/library-id";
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
    getAccountSession,
    getSession,
    getSessionId,
    type Session,
    saveSession
} from "./session";
import { cookieNames } from "./cookie-options";
import { isDevelopment } from "./development";
import { getDb } from "../../db/client";
import type { Account } from "../accounts/contract";
import { getAccountById } from "../accounts/store";
import { getDocumentCompanyId, getSessionCompanyId } from "./company";
import { PERSONAL_COMPANY_ID } from "./personal-company";
import { EMULATION_HEADER } from "../../lib/onshape/emulated/ids";
import {
    emulatesOnshape,
    toEnvironmentKind
} from "../environments/environment";

/** The stable fake user a sessionless caller is. */
const SESSIONLESS_USER_ID = "force-signed-in-user";

/** A sessionless caller's: it sends nothing, so only a call Emulate Onshape answers succeeds. */
class SessionlessApi extends OAuthApi {
    constructor() {
        super("", () => Promise.reject(new Error("No Onshape session")));
    }

    protected override _request(): Promise<Response> {
        return Promise.resolve(
            new Response("No Onshape session", {
                status: HttpStatus.UNAUTHORIZED
            })
        );
    }
}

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
    try {
        await saveSession(kv, sessionId, { ...session, ...newTokens });
    } catch (error) {
        // KV takes one write a second to a key, and requests side by side each refresh
        console.warn("Failed to save refreshed tokens", describeError(error));
    }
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

/** Resolved once and kept on the session. A name is never worth failing a request over. */
async function getCachedUserName(c: AppContext): Promise<string | undefined> {
    try {
        const sessionId = getSessionId(c);
        const { userName } = await getSession(c.env.KV, sessionId);
        if (userName !== undefined) return userName || undefined;
        const { id, name = "" } = await getSessionInfo(
            await c.var.getOnshapeApi()
        );
        // Read again, since the call can have refreshed its tokens
        const session = await getSession(c.env.KV, sessionId);
        await saveSession(c.env.KV, sessionId, {
            ...session,
            userId: id,
            userName: name
        });
        return name || undefined;
    } catch (error) {
        console.warn(`Failed to read a user's name: ${describeError(error)}`);
        return undefined;
    }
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

function isForceSignedIn(c: AppContext): boolean {
    return !!c.env.FORCE_SIGNED_IN && isDevelopment();
}

/** The app emulating a launch, where the Worker answers for the emulated document. */
function isEmulatedRequest(c: AppContext): boolean {
    return (
        c.req.header(EMULATION_HEADER) !== undefined &&
        emulatesOnshape(toEnvironmentKind(c.env.ENVIRONMENT))
    );
}

async function hasOwnSession(c: AppContext): Promise<boolean> {
    try {
        await getOnshapeApi(c);
        return true;
    } catch {
        return false;
    }
}

/** Signed in with no Onshape session: FORCE_SIGNED_IN, or an emulated launch signed out of Onshape. */
export async function isSessionless(c: AppContext): Promise<boolean> {
    return (
        isForceSignedIn(c) ||
        (isEmulatedRequest(c) && !(await hasOwnSession(c)))
    );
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
    } catch (error) {
        const isRefused =
            error instanceof OAuth2RequestError ||
            error instanceof UnexpectedErrorResponseBodyError ||
            (error instanceof ApiError &&
                error.status === HttpStatus.UNAUTHORIZED);
        if (!isRefused) c.set("isSignInUnknown", true);
        return false;
    }
}

/** Whether the caller has an Onshape session, which an account signed in by email hasn't. Memoized on the request. */
export async function isSignedIn(c: AppContext): Promise<boolean> {
    const cached = c.get("signedIn");
    if (cached !== undefined) return cached;

    const signedIn = isForceSignedIn(c) || (await hasOnshapeSession(c));
    c.set("signedIn", signedIn);
    return signedIn;
}

/** Signed in to Onshape, or with an email address. */
export async function isIdentified(c: AppContext): Promise<boolean> {
    return (await isSignedIn(c)) || (await c.var.getAccount()) !== undefined;
}

/** Looked up each time, so that a deleted account is signed out everywhere. */
async function getSessionAccount(c: AppContext): Promise<Account | undefined> {
    if (await isSignedIn(c)) return undefined;
    const accountId = await getAccountSession(c);
    return accountId === undefined
        ? undefined
        : getAccountById(getDb(c.env.DB), accountId);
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

/** What someone was granted, whether or not they have a session. */
export async function lookUpAccessLevel(
    c: AppContext,
    libraryId: LibraryId,
    userId: string
): Promise<AccessLevel> {
    if (c.env.OWNER_USER_ID && userId === c.env.OWNER_USER_ID) {
        return AccessLevel.OWNER;
    }
    const adminTeam = await getAdminTeam(c.env, libraryId);
    const member = adminTeam.find((entry) => entry.userId === userId);
    if (!member) {
        return AccessLevel.USER;
    }
    return member.isTeamAdmin ? AccessLevel.ADMIN : AccessLevel.EDITOR;
}

/** So a load nobody is signed in behind, like a webhook's, can borrow the session in dev. */
async function rememberOverriddenUser(
    c: AppContext,
    override: AccessLevel
): Promise<void> {
    if (
        hasEditorAccess(override) &&
        !(await isSessionless(c)) &&
        (await isSignedIn(c))
    ) {
        await rememberOverriddenSession(c.env.KV, getSessionId(c));
    }
}

/** getAccessLevel falls back to USER without a real session. */
export const productionAuth: AuthResolver = (c) => {
    let sessionless: Promise<boolean> | undefined;
    const isSessionlessOnce = () => (sessionless ??= isSessionless(c));
    let account: Promise<Account | undefined> | undefined;
    const getAccount = () => (account ??= getSessionAccount(c));
    return {
        getOnshapeApi: async () =>
            (await isSessionlessOnce())
                ? new SessionlessApi()
                : getOnshapeApi(c),
        getUserId: async () =>
            (await isSessionlessOnce())
                ? SESSIONLESS_USER_ID
                : ((await getAccount())?.id ?? getCachedUserId(c)),
        getUserName: async () => {
            if (await isSessionlessOnce()) return undefined;
            const signedIn = await getAccount();
            return signedIn ? signedIn.name || undefined : getCachedUserName(c);
        },
        getAccount,
        getAccessLevel: async (libraryId) => {
            const override = getAccessLevelOverride(c);
            if (override) {
                await rememberOverriddenUser(c, override);
                return override;
            }
            // A sessionless caller has no real session to identify them by.
            if (!(await isSessionlessOnce()) && (await isSignedIn(c))) {
                return getLibraryAccessLevel(c, libraryId);
            }
            return AccessLevel.USER;
        },
        isAuthenticated: () => isAuthenticated(c)
    };
};
