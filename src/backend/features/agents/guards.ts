/** An AI agent's key, which stands for whoever connected it on the routes that ask for one, and on no others. */
import { and, eq, gt } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import { type Db, getDb } from "../../db/client";
import { type ApiError, handledError } from "../../lib/api-error";
import type { AppContext, AppContextEnv } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { lookUpAccessLevel } from "../auth/request-auth";
import { AGENT_KEY_DAYS, ASTER_MCP_PATH } from "./contract";
import { agentKeys, AgentTokenKind, agentTokens } from "./schema";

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
    return agent && stillWorking(db, agent);
}

/** The agent that signed in for this access token, and whom it acts for. */
async function findSignedInAgent(db: Db, token: string) {
    const row = await db
        .select({ agent: agentKeys })
        .from(agentTokens)
        .innerJoin(agentKeys, eq(agentKeys.id, agentTokens.agentId))
        .where(
            and(
                eq(agentTokens.tokenHash, await sha256Hex(token)),
                eq(agentTokens.kind, AgentTokenKind.ACCESS),
                gt(agentTokens.expiresAt, new Date())
            )
        )
        .get();
    return row && stillWorking(db, row.agent);
}

/** Notes that an agent was used, unless it's gone unused for too long. */
async function stillWorking(db: Db, agent: typeof agentKeys.$inferSelect) {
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
    actAs(c, agent);
    await next();
};

export const RESOURCE_METADATA_PATH = `/.well-known/oauth-protected-resource/api${ASTER_MCP_PATH}`;

/** Where agents with nothing installed connect, which is all that a sign-in's tokens are for. */
export function mcpUrl(c: AppContext): string {
    return `${c.env.APP_URL}/api${ASTER_MCP_PATH}`;
}

/** As {@link requireAgentMiddleware}, for an agent with a key or one that signed in. Any other is told where to. */
export const requireMcpAgentMiddleware: MiddlewareHandler<
    AppContextEnv
> = async (c, next) => {
    const db = getDb(c.env.DB);
    const token = bearerOf(c);
    const withKey = token && (await findAgent(db, token));
    const agent = withKey || (token && (await findSignedInAgent(db, token)));
    if (!agent) {
        const { body, status } = agentSignInError();
        const metadata = `resource_metadata="${c.env.APP_URL}${RESOURCE_METADATA_PATH}"`;
        // Named only where there was a token, so that an app knows to refresh it
        const error = token ? `error="invalid_token", ` : "";
        return c.json(body, status, {
            "WWW-Authenticate": `Bearer ${error}${metadata}`
        });
    }
    c.set("isAgentSignedIn", !withKey);
    actAs(c, agent);
    await next();
};

function actAs(
    c: AppContext,
    { id, userId }: { id: string; userId: string }
): void {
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
}
