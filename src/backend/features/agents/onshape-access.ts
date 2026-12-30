/** Lets an admin's agent call Onshape as them, once allowed, under the session they allowed it from. */
import type { MiddlewareHandler } from "hono";
import { forbiddenError, signInRequiredError } from "../../lib/api-error";
import type { AppContext, AppContextEnv } from "../../lib/context";
import { kvStore } from "../../lib/kv-store";
import { sha256Hex } from "../../lib/sha256";
import { AccessLevel, isWithinAccessLevel } from "../auth/access-level";
import { requireSignIn } from "../auth/guards";
import { getOnshapeApiFromSessionId } from "../auth/request-auth";
import { getSessionId } from "../auth/session";
import { DEFAULT_LIBRARY } from "../library/library-id";
import { AGENT_KEY_DAYS } from "./contract";
import { bearerOf, requireAgentMiddleware } from "./guards";

/** The session each agent may use, by its key's hash. Signing out of it ends what the agent can do. */
const agentSessions = kvStore<string>("agent-session", {
    ttlSeconds: AGENT_KEY_DAYS * 24 * 60 * 60
});

/** Only the main library's admins may let an agent download. */
async function requireMainAdmin(c: AppContext): Promise<void> {
    const level = await c.var.getAccessLevel(DEFAULT_LIBRARY);
    if (!isWithinAccessLevel(AccessLevel.ADMIN, level)) {
        throw forbiddenError(
            "Only FRCDesignLib's admins can let an agent download from Onshape."
        );
    }
}

/** For whoever is about to allow an agent. */
export async function requireCanAllow(c: AppContext): Promise<void> {
    await requireSignIn(c);
    await requireMainAdmin(c);
}

/** Remembers the caller's session for an agent, or forgets the one it had. */
export async function setOnshapeAccess(
    c: AppContext,
    keyHash: string,
    isAllowed: boolean
): Promise<void> {
    if (isAllowed) {
        await agentSessions.put(c.env.KV, keyHash, getSessionId(c));
    } else {
        await agentSessions.delete(c.env.KV, keyHash);
    }
}

/** As `requireAgentMiddleware`, for the few routes where an agent reaches Onshape. */
export const requireAgentOnshapeMiddleware: MiddlewareHandler<AppContextEnv> = (
    c,
    next
) =>
    requireAgentMiddleware(c, async () => {
        await requireMainAdmin(c);
        await actAsAllowed(c);
        await next();
    });

async function actAsAllowed(c: AppContext): Promise<void> {
    const keyHash = await sha256Hex(bearerOf(c) ?? "");
    const sessionId = await agentSessions.get(c.env.KV, keyHash);
    const api =
        sessionId &&
        (await getOnshapeApiFromSessionId(c.env.KV, sessionId).catch(
            () => undefined
        ));
    if (!api) {
        throw signInRequiredError(
            "This agent isn't allowed to download from Onshape."
        );
    }
    c.set("getOnshapeApi", () => Promise.resolve(api));
}
