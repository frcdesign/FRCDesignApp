import { and, desc, eq, inArray, isNull, or, gte } from "drizzle-orm";
import type { Db } from "../../db/client";
import type { Alert, AlertRule, KeptAlert } from "./contract";
import { alerts } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;
/** One that ended within this of starting again is the same one, so a value that hovers at its limit posts once. */
const SAME_ALERT_MS = DAY_MS;
/** One already posted is posted again once it has grown this many times. */
const WORSE = 2;
const SHOWN = 50;

type AlertRow = typeof alerts.$inferSelect;

/**
 * Starts, updates and ends alerts to match what `checked` rules found, and
 * returns those that started. A rule that couldn't be read isn't in `checked`,
 * so its alerts stay as they were.
 */
export async function keepAlerts(
    db: Db,
    checked: AlertRule[],
    found: Alert[],
    now: Date
): Promise<Alert[]> {
    const recent = await db
        .select()
        .from(alerts)
        .where(
            and(
                inArray(alerts.rule, checked),
                or(
                    isNull(alerts.endedAt),
                    gte(alerts.endedAt, new Date(now.getTime() - SAME_ALERT_MS))
                )
            )
        )
        .orderBy(desc(alerts.id))
        .all();
    const started: Alert[] = [];
    const held = new Set<number>();
    for (const alert of found) {
        const { rule, subject = "", value, limit } = alert;
        const kept = recent.find(
            (each) => each.rule === rule && each.subject === subject
        );
        if (kept) {
            held.add(kept.id);
            await db
                .update(alerts)
                .set({ value, limit, endedAt: null })
                .where(eq(alerts.id, kept.id));
        } else {
            started.push(alert);
            await db
                .insert(alerts)
                .values({ rule, subject, value, limit, startedAt: now });
        }
    }
    for (const { id, endedAt } of recent) {
        if (endedAt || held.has(id)) continue;
        await db.update(alerts).set({ endedAt: now }).where(eq(alerts.id, id));
    }
    return started;
}

/** Those that hold and haven't been posted, or have got much worse since. */
export async function listUnposted(db: Db): Promise<KeptAlert[]> {
    const open = await db
        .select()
        .from(alerts)
        .where(isNull(alerts.endedAt))
        .orderBy(alerts.id)
        .all();
    return open
        .filter(
            ({ value, postedValue }) =>
                postedValue === null || value >= postedValue * WORSE
        )
        .map(toKeptAlert);
}

export async function markPosted(db: Db, posted: KeptAlert[]): Promise<void> {
    for (const { id, value } of posted) {
        await db
            .update(alerts)
            .set({ postedValue: value })
            .where(eq(alerts.id, id));
    }
}

/** Newest first, those that still hold before the rest. */
export async function listAlerts(db: Db): Promise<KeptAlert[]> {
    const rows = await db
        .select()
        .from(alerts)
        .orderBy(desc(isNull(alerts.endedAt)), desc(alerts.startedAt))
        .limit(SHOWN)
        .all();
    return rows.map(toKeptAlert);
}

function toKeptAlert(row: AlertRow): KeptAlert {
    return {
        id: row.id,
        rule: row.rule,
        subject: row.subject || undefined,
        value: row.value,
        limit: row.limit,
        startedAt: row.startedAt.getTime(),
        endedAt: row.endedAt?.getTime()
    };
}
