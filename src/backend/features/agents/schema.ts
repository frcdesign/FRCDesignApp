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
        // The key itself has never been here. One that signed in has no key, and `NO_KEY` with its id here.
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

/** A person's yes to an app that signs in, which the app trades for tokens; see `oauth.ts`. */
export const agentCodes = sqliteTable("agent_codes", {
    codeHash: text("code_hash").primaryKey(),
    userId: text("user_id").notNull(),
    clientId: text("client_id").notNull(),
    redirectUri: text("redirect_uri").notNull(),
    challenge: text("challenge").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull()
});

export enum AgentTokenKind {
    ACCESS = "access",
    REFRESH = "refresh"
}

/** What an agent that signed in shows for itself. */
export const agentTokens = sqliteTable(
    "agent_tokens",
    {
        tokenHash: text("token_hash").primaryKey(),
        agentId: text("agent_id")
            .notNull()
            .references(() => agentKeys.id, { onDelete: "cascade" }),
        kind: text("kind").$type<AgentTokenKind>().notNull(),
        clientId: text("client_id").notNull(),
        expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
        // When a refresh token was traded for the next.
        usedAt: integer("used_at", { mode: "timestamp_ms" })
    },
    (t) => [index("agent_tokens_agent_idx").on(t.agentId)]
);
