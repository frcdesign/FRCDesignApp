import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { LogLevel } from "./contract";

/** The Worker's warnings and errors, which `keepLogs` writes. Cloudflare has the rest of its log, for a week. */
export const logLines = sqliteTable(
    "log_lines",
    {
        id: integer("id").primaryKey({ autoIncrement: true }),
        at: integer("at", { mode: "timestamp_ms" }).notNull(),
        level: text("level").$type<LogLevel>().notNull(),
        message: text("message").notNull(),
        detail: text("detail"),
        source: text("source")
    },
    (t) => [index("log_lines_at_idx").on(t.at)]
);
