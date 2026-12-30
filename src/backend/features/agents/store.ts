import { and, count, eq, lt } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { AGENT_KEY_DAYS, MAX_AGENTS } from "./contract";
import { agentKeys } from "./schema";

/** When a key that still works was last used, at the earliest. */
export function oldestWorking(): Date {
    const oldest = new Date();
    oldest.setUTCDate(oldest.getUTCDate() - AGENT_KEY_DAYS);
    return oldest;
}

/** Forgets whoever's agents went unused, and refuses another where they have too many left. */
export async function requireRoomForAgent(
    db: Db,
    userId: string
): Promise<void> {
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
        .where(eq(agentKeys.userId, userId))
        .get();
    if ((connected?.value ?? 0) >= MAX_AGENTS) {
        throw handledError(
            `You can connect ${MAX_AGENTS} agents. Disconnect one first.`,
            HttpStatus.CONFLICT
        );
    }
}
