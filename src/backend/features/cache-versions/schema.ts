import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** How many times what's read in a {@link CacheScope} has changed. Triggers alone raise it, in the write that changes it: see `0048_cache_versions.sql`. */
export const cacheVersions = sqliteTable(
    "cache_versions",
    {
        scope: text("scope").primaryKey(),
        version: integer("version").notNull().default(1),
        // The last one open pages were told of.
        pushed: integer("pushed").notNull().default(0)
    },
    (t) => [
        index("cache_versions_unpushed_idx")
            .on(t.scope)
            .where(sql`${t.pushed} <> ${t.version}`)
    ]
);
