/**
 * The access token CI acts on Onshape with: the owner's, from their session on
 * staging, through prod's OAuth app. So CI's calls are the App Store app's,
 * which don't count toward the annual API limits, and need no API keys.
 */
import type { AppBindings } from "../../lib/context";
import { findBackgroundSessionId } from "../auth/background-sessions";
import { refreshSessionTokens } from "../auth/request-auth";
import { getSession } from "../auth/session";

/** Long enough for a PR workflow's pushes, which take minutes. */
const MIN_LIFETIME_MS = 20 * 60 * 1000;

export interface OwnerToken {
    accessToken: string;
    /** Epoch ms. */
    expiresAt: number;
}

/**
 * Refreshed first when it would expire within {@link MIN_LIFETIME_MS}.
 * Undefined when the owner has no session on staging, or it can't refresh.
 */
export async function getOwnerToken(
    env: AppBindings
): Promise<OwnerToken | undefined> {
    if (!env.OWNER_USER_ID) return undefined;
    const sessionId = await findBackgroundSessionId(env.KV, env.OWNER_USER_ID);
    if (!sessionId) return undefined;
    try {
        const session = await getSession(env.KV, sessionId);
        if (session.expiresAt - Date.now() > MIN_LIFETIME_MS) {
            return {
                accessToken: session.accessToken,
                expiresAt: session.expiresAt
            };
        }
        const refreshed = await refreshSessionTokens(
            env.KV,
            sessionId,
            session
        );
        return {
            accessToken: refreshed.accessToken,
            expiresAt: refreshed.expiresAt
        };
    } catch (error) {
        console.warn("Failed to refresh the owner's session for CI", {
            error: String(error)
        });
        return undefined;
    }
}
