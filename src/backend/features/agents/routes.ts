/** Connecting AI agents to an account, and disconnecting them; see docs/architecture/aster.md. */
import { and, count, desc, eq, gte, lt, ne } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { getApp } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { validate } from "../../lib/validate";
import { requireViewerMiddleware } from "../aster/guards";
import { requireSignIn } from "../auth/guards";
import { getRequiredParam } from "../teams/guards";
import {
    AGENT_KEY_DAYS,
    AGENT_KEY_HASH,
    type AgentsOut,
    type ConnectAgentIn,
    MAX_AGENT_NAME_LENGTH,
    MAX_AGENTS
} from "./contract";
import { bearerOf, requireAgentMiddleware } from "./guards";
import { setOnshapeAccess } from "./onshape-access";
import { agentKeys } from "./schema";

export const agentRoutes = getApp();

/** When a key that still works was last used, at the earliest. */
function oldestWorking(): Date {
    const oldest = new Date();
    oldest.setUTCDate(oldest.getUTCDate() - AGENT_KEY_DAYS);
    return oldest;
}

agentRoutes.get("/agents", requireViewerMiddleware, async (c) => {
    const rows = await getDb(c.env.DB)
        .select()
        .from(agentKeys)
        .where(
            and(
                eq(agentKeys.userId, await c.var.getUserId()),
                gte(agentKeys.lastUsedAt, oldestWorking())
            )
        )
        .orderBy(desc(agentKeys.lastUsedAt));
    return c.json({
        agents: rows.map(({ id, name, lastUsedAt }) => ({
            id,
            name,
            lastUsedAt: lastUsedAt.getTime()
        }))
    } satisfies AgentsOut);
});

const connectType: z.ZodType<ConnectAgentIn> = z.object({
    keyHash: z.string().regex(AGENT_KEY_HASH),
    name: z.string().trim().min(1).max(MAX_AGENT_NAME_LENGTH),
    canDownload: z.boolean().optional()
});

agentRoutes.post(
    "/agents",
    requireViewerMiddleware,
    validate("json", connectType),
    async (c) => {
        const { keyHash, name, canDownload = false } = c.req.valid("json");
        if (canDownload) await requireSignIn(c);
        const db = getDb(c.env.DB);
        const userId = await c.var.getUserId();
        const now = new Date();
        await db
            .delete(agentKeys)
            .where(
                and(
                    eq(agentKeys.userId, userId),
                    lt(agentKeys.lastUsedAt, oldestWorking())
                )
            );
        const connected = await db
            .select({ value: count() })
            .from(agentKeys)
            .where(
                and(
                    eq(agentKeys.userId, userId),
                    ne(agentKeys.keyHash, keyHash)
                )
            )
            .get();
        if ((connected?.value ?? 0) >= MAX_AGENTS) {
            throw handledError(
                `You can connect ${MAX_AGENTS} agents. Disconnect one first.`,
                HttpStatus.CONFLICT
            );
        }
        await db
            .insert(agentKeys)
            .values({ userId, keyHash, name, lastUsedAt: now })
            .onConflictDoNothing();
        const agent = await db
            .select({ userId: agentKeys.userId })
            .from(agentKeys)
            .where(eq(agentKeys.keyHash, keyHash))
            .get();
        if (agent?.userId !== userId) {
            throw handledError(
                "This agent is connected to another account.",
                HttpStatus.CONFLICT
            );
        }
        await setOnshapeAccess(c, keyHash, canDownload);
        return c.body(null, 204);
    }
);

agentRoutes.delete("/agents/:agentId", requireViewerMiddleware, async (c) => {
    await getDb(c.env.DB)
        .delete(agentKeys)
        .where(
            and(
                eq(agentKeys.id, getRequiredParam(c, "agentId")),
                eq(agentKeys.userId, await c.var.getUserId())
            )
        );
    return c.body(null, 204);
});

/** The agent signing itself out. */
agentRoutes.delete("/agent/key", requireAgentMiddleware, async (c) => {
    await getDb(c.env.DB)
        .delete(agentKeys)
        .where(eq(agentKeys.keyHash, await sha256Hex(bearerOf(c)!)));
    return c.body(null, 204);
});
