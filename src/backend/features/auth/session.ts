/**
 * A signed-in session. Its cookie holds only an opaque id; the tokens and user
 * it keys stay in KV. The sign-in in flight is `login.ts`'s, and holds nothing
 * here.
 */
import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import { getCookie } from "hono/cookie";
import { type AppContext } from "../../lib/context";
import { kvStore } from "../../lib/kv-store";
import { clearAuthCookie, setAuthCookie } from "./cookie-options";

const SESSION_COOKIE = "__Host-frc-design-app-session";
const SESSION_TTL = 30 * 24 * 3600; // 30 days

export function getSessionId(c: AppContext): string {
    const sessionId = getCookie(c, SESSION_COOKIE);
    if (!sessionId) {
        throw internalError(
            "Failed to find a valid session",
            HttpStatus.UNAUTHORIZED
        );
    }
    return sessionId;
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
}

/** A signed-in session: what it takes to call Onshape, and who is calling. */
export interface Session extends AuthTokens {
    /** Resolved on first use, since signing in never needs to ask. */
    userId?: string;
    /** Their full name in Onshape, resolved on first use; empty when Onshape has none. */
    userName?: string;
    /** A Preview's: what staging gives it fresh access tokens for. Its `refreshToken` is empty. */
    stagingHandle?: string;
    /** A Preview's: the user's FeatureScript document, from staging. */
    featureScriptDocumentId?: string;
}

const sessions = kvStore<Session>("session", {
    ttlSeconds: SESSION_TTL,
    throwsOnFailedRead: true
});

export async function endSession(c: AppContext): Promise<void> {
    const sessionId = getCookie(c, SESSION_COOKIE);
    if (sessionId) {
        await deleteSession(c.env.KV, sessionId);
    }
    clearAuthCookie(c, SESSION_COOKIE);
}

async function deleteSession(kv: KVNamespace, sessionId: string) {
    await Promise.all([
        sessions.delete(kv, sessionId),
        accountSessions.delete(kv, sessionId)
    ]);
}

/** Someone signed in by email, under the same cookie. Kept apart, so that nothing takes it for an Onshape session. */
const accountSessions = kvStore<{ accountId: string }>("account-session", {
    ttlSeconds: SESSION_TTL,
    throwsOnFailedRead: true
});

/** Minted here, so a session is only replaced by a sign-in that finished. */
export async function beginSession(
    c: AppContext,
    tokens: Session
): Promise<void> {
    const previousSessionId = getCookie(c, SESSION_COOKIE);
    const sessionId = crypto.randomUUID();
    setAuthCookie(c, SESSION_COOKIE, sessionId, SESSION_TTL);
    await saveSession(c.env.KV, sessionId, tokens);
    if (previousSessionId) {
        await deleteSession(c.env.KV, previousSessionId);
    }
}

/** As {@link beginSession}, for an account signed in by email. */
export async function beginAccountSession(
    c: AppContext,
    accountId: string
): Promise<void> {
    const previousSessionId = getCookie(c, SESSION_COOKIE);
    const sessionId = crypto.randomUUID();
    setAuthCookie(c, SESSION_COOKIE, sessionId, SESSION_TTL);
    await accountSessions.put(c.env.KV, sessionId, { accountId });
    if (previousSessionId) {
        await deleteSession(c.env.KV, previousSessionId);
    }
}

export async function getAccountSession(
    c: AppContext
): Promise<string | undefined> {
    const sessionId = getCookie(c, SESSION_COOKIE);
    if (!sessionId) return undefined;
    return (await accountSessions.get(c.env.KV, sessionId))?.accountId;
}

export async function saveSession(
    kv: KVNamespace,
    sessionId: string,
    session: Session
) {
    await sessions.put(kv, sessionId, session);
}

export async function getSession(
    kv: KVNamespace,
    sessionId: string
): Promise<Session> {
    const session = await sessions.get(kv, sessionId);
    if (!session) {
        throw internalError(
            "Failed to find valid auth tokens to use",
            HttpStatus.UNAUTHORIZED
        );
    }
    return session;
}
