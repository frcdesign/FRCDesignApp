/** An AI agent's key, which stands for whoever connected it on the routes that ask for one, and on no others. */
import { eq } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import { type Db, getDb } from "../../db/client";
import { type ApiError, handledError } from "../../lib/api-error";
import type { AppContext, AppContextEnv } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { lookUpAccessLevel } from "../auth/request-auth";
import { AGENT_KEY_DAYS } from "./contract";
import { agentKeys } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;

export function bearerOf(c: AppContext): string | undefined {
    return /^Bearer (\S+)$/.exec(c.req.header("Authorization") ?? "")?.[1];
}

/** The agent whose key this is, and whom it acts for. */
export async function findAgent(
    db: Db,
    key: string
): Promise<{ id: string; userId: string } | undefined> {
    const agent = await db
        .select()
        .from(agentKeys)
        .where(eq(agentKeys.keyHash, await sha256Hex(key)))
        .get();
    if (!agent) return undefined;
    const unusedMs = Date.now() - agent.lastUsedAt.getTime();
    if (unusedMs > AGENT_KEY_DAYS * DAY_MS) return undefined;
    if (unusedMs > DAY_MS) {
        await db
            .update(agentKeys)
            .set({ lastUsedAt: new Date() })
            .where(eq(agentKeys.id, agent.id));
    }
    return agent;
}

export function agentSignInError(): ApiError {
    return handledError(
        "This agent isn't signed in. Run login.",
        HttpStatus.UNAUTHORIZED
    );
}

/** Makes the caller whoever connected the agent, without an Onshape session. */
export const requireAgentMiddleware: MiddlewareHandler<AppContextEnv> = async (
    c,
    next
) => {
    const key = bearerOf(c);
    const agent = key ? await findAgent(getDb(c.env.DB), key) : undefined;
    if (!agent) throw agentSignInError();
    const { id, userId } = agent;
    c.set("agentId", id);
    c.set("getUserId", () => Promise.resolve(userId));
    c.set("getUserName", () => Promise.resolve(undefined));
    c.set("getAccount", () => Promise.resolve(undefined));
    c.set("getOnshapeApi", () =>
        Promise.reject(new Error("An agent has no Onshape session"))
    );
    c.set("getAccessLevel", (libraryId) =>
        lookUpAccessLevel(c, libraryId, userId)
    );
    c.set("isAuthenticated", () => Promise.resolve(false));
    await next();
};
