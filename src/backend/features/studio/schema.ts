import {
    index,
    integer,
    sqliteTable,
    text,
    uniqueIndex
} from "drizzle-orm/sqlite-core";
import { teams } from "../../db/schema";
import type { StudioManifest } from "./contract";

/** A robot hosted for a team, or as an example for everyone. Its files are in R2, under its id; see `files.ts`. */
export const studios = sqliteTable(
    "studios",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        // Null for an example. No cascade: a deleted row would leave its files behind.
        teamId: text("team_id").references(() => teams.id),
        name: text("name").notNull(),
        createdBy: text("created_by").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
        isPublic: integer("is_public", { mode: "boolean" })
            .notNull()
            .default(false),
        // Null while it has no view-only link.
        linkToken: text("link_token"),
        // The SHA-256 of the key the command publishes with.
        uploadKeyHash: text("upload_key_hash").notNull(),
        // Who made that key, whom a publish is counted for.
        uploadKeyBy: text("upload_key_by").notNull(),
        manifest: text("manifest", { mode: "json" }).$type<StudioManifest>(),
        publishedAt: integer("published_at", { mode: "timestamp_ms" })
    },
    (t) => [
        index("studios_team_idx").on(t.teamId),
        index("studios_public_idx").on(t.isPublic, t.publishedAt),
        uniqueIndex("studios_upload_key_idx").on(t.uploadKeyHash)
    ]
);
