import {
    index,
    integer,
    sqliteTable,
    text,
    uniqueIndex
} from "drizzle-orm/sqlite-core";

/** Someone who signs in with an email address instead of Onshape. Their id stands wherever an Onshape user id does, and is never mistaken for one. */
export const accounts = sqliteTable(
    "accounts",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        // Lowercase.
        email: text("email").notNull(),
        // Empty until they give one.
        name: text("name").notNull().default(""),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [uniqueIndex("accounts_email_idx").on(t.email)]
);

/** A code emailed to someone signing in. Kept a day after it's sent, to limit how many are. */
export const signInCodes = sqliteTable(
    "sign_in_codes",
    {
        id: text("id").primaryKey(),
        email: text("email").notNull(),
        // Of the row's id and the code.
        codeHash: text("code_hash").notNull(),
        // Of the address that asked.
        ipHash: text("ip_hash").notNull(),
        attempts: integer("attempts").notNull().default(0),
        sentAt: integer("sent_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [
        index("sign_in_codes_email_idx").on(t.email, t.sentAt),
        index("sign_in_codes_ip_idx").on(t.ipHash, t.sentAt)
    ]
);
