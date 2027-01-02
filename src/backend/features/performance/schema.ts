import {
    index,
    integer,
    primaryKey,
    real,
    sqliteTable,
    text
} from "drizzle-orm/sqlite-core";
import type { AlertRule } from "./contract";

/** What each Cloudflare service cost on each day, as its bill says. Written only where the token that reads the bill is. */
export const serviceCosts = sqliteTable(
    "service_costs",
    {
        day: text("day").notNull(),
        service: text("service").notNull(),
        /** In US dollars, past what the plan includes. */
        cost: real("cost").notNull(),
        quantity: real("quantity").notNull(),
        unit: text("unit").notNull(),
        /** The first day of the billing period it falls in. */
        periodStart: text("period_start").notNull()
    },
    (t) => [primaryKey({ columns: [t.day, t.service] })]
);

/** Each time a limit was passed, until it no longer was. */
export const alerts = sqliteTable(
    "alerts",
    {
        id: integer("id").primaryKey({ autoIncrement: true }),
        rule: text("rule").$type<AlertRule>().notNull(),
        /** Empty for a rule about one thing. */
        subject: text("subject").notNull(),
        /** The latest, while it holds. */
        value: real("value").notNull(),
        limit: real("limit").notNull(),
        /** The value last posted to Discord; null until it has been. */
        postedValue: real("posted_value"),
        startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
        endedAt: integer("ended_at", { mode: "timestamp_ms" })
    },
    (t) => [index("alerts_started_at_idx").on(t.startedAt)]
);
