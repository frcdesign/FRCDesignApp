import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type {
    FeedbackCategory,
    FeedbackSource,
    FeedbackTopic
} from "./contract";
import type { KeptReport } from "./report";

/** Each report, for admins to read. What's counted for the dashboard is in `daily_report_metrics`. */
export const reports = sqliteTable(
    "reports",
    {
        // The order they came in, which pages follow.
        seq: integer("seq").primaryKey({ autoIncrement: true }),
        id: text("id").notNull().unique(),
        topic: text("topic").$type<FeedbackTopic>().notNull(),
        category: text("category").$type<FeedbackCategory>().notNull(),
        source: text("source").$type<FeedbackSource>().notNull(),
        title: text("title").notNull(),
        message: text("message").notNull(),
        details: text("details", { mode: "json" })
            .$type<ReportDetails>()
            .notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
        times: integer("times").notNull().default(1),
        lastSentAt: integer("last_sent_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [index("reports_topic_idx").on(t.topic)]
);

/** What no query asks by. */
export type ReportDetails = Omit<
    KeptReport,
    | "id"
    | "topic"
    | "category"
    | "source"
    | "title"
    | "message"
    | "createdAt"
    | "times"
    | "lastSentAt"
>;
