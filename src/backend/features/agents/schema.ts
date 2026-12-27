import {
    index,
    integer,
    sqliteTable,
    text,
    uniqueIndex
} from "drizzle-orm/sqlite-core";

/** An AI agent someone connected, which acts for them at `/api/agent`; see `guards.ts`. */
export const agentKeys = sqliteTable(
    "agent_keys",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id").notNull(),
        // The key itself has never been here.
        keyHash: text("key_hash").notNull(),
        name: text("name").notNull(),
        // To the day.
        lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [
        uniqueIndex("agent_keys_hash_idx").on(t.keyHash),
        index("agent_keys_user_idx").on(t.userId)
    ]
);
