/** The reports admins read in the app, and who may read which. */
import { and, desc, eq, inArray, lt, ne, or, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import { forbiddenError, handledError } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { contains } from "../../lib/sql-text";
import { AccessLevel, isWithinAccessLevel } from "../auth/access-level";
import { DEFAULT_LIBRARY } from "../library/library-id";
import {
    FEEDBACK_TOPICS,
    FeedbackSource,
    type FeedbackTopic,
    topicLibrary
} from "./contract";
import {
    type KeptReport,
    type Report,
    REPORT_KEPT_DAYS,
    type ReportsOut
} from "./report";
import { reports } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A repeat of a report already kept counts toward that one, as it's in that one's Discord thread. */
export async function keepReport(
    db: Db,
    report: Report,
    duplicateOf: string | undefined
): Promise<void> {
    if (duplicateOf !== undefined) {
        const counted = await db
            .update(reports)
            .set({
                times: sql`${reports.times} + 1`,
                lastSentAt: report.createdAt
            })
            .where(eq(reports.id, duplicateOf))
            .returning({ id: reports.id });
        if (counted.length > 0) return;
    }
    const { id, topic, category, source, title, message, createdAt, ...rest } =
        report;
    // The forum's tags say nothing outside Discord.
    const details = { ...rest, tagIds: undefined };
    await db.insert(reports).values({
        id,
        topic,
        category,
        source,
        title,
        message,
        details,
        createdAt,
        lastSentAt: createdAt
    });
}

/** A library's reports are its own admins'; the rest are the main library's admins', who keep the app. */
export async function readableTopics(c: AppContext): Promise<FeedbackTopic[]> {
    const readable = await Promise.all(
        FEEDBACK_TOPICS.map(async (topic) =>
            isWithinAccessLevel(
                AccessLevel.ADMIN,
                await c.var.getAccessLevel(
                    topicLibrary(topic) ?? DEFAULT_LIBRARY
                )
            )
        )
    );
    return FEEDBACK_TOPICS.filter((_, index) => readable[index]);
}

async function requireReadableTopics(c: AppContext): Promise<FeedbackTopic[]> {
    const topics = await readableTopics(c);
    if (topics.length === 0) {
        throw forbiddenError("Only an admin can read reports.");
    }
    return topics;
}

export interface ReportQuery {
    topic?: FeedbackTopic;
    /** Only those sent from an error, or only the rest. */
    isError?: boolean;
    /** Words anywhere in it. */
    search?: string;
    /** From an earlier page's `next`. */
    before?: number;
    limit: number;
}

export async function listReports(
    c: AppContext,
    db: Db,
    query: ReportQuery
): Promise<ReportsOut> {
    const { topic, isError, search, before, limit } = query;
    const topics = await requireReadableTopics(c);
    const rows = await db
        .select()
        .from(reports)
        .where(
            and(
                inArray(reports.topic, topics),
                topic && eq(reports.topic, topic),
                isError === undefined
                    ? undefined
                    : (isError ? eq : ne)(reports.source, FeedbackSource.ERROR),
                search
                    ? or(
                          contains(reports.title, search),
                          contains(reports.message, search),
                          contains(reports.details, search)
                      )
                    : undefined,
                before === undefined ? undefined : lt(reports.seq, before)
            )
        )
        .orderBy(desc(reports.seq))
        .limit(limit)
        .all();
    return {
        reports: rows.map(toKeptReport),
        next: rows.length === limit ? rows.at(-1)?.seq : undefined
    };
}

export async function getReport(
    c: AppContext,
    db: Db,
    id: string
): Promise<KeptReport> {
    const topics = await requireReadableTopics(c);
    const row = await db
        .select()
        .from(reports)
        .where(and(eq(reports.id, id), inArray(reports.topic, topics)))
        .get();
    if (!row)
        throw handledError("There's no such report.", HttpStatus.NOT_FOUND);
    return toKeptReport(row);
}

function toKeptReport(row: typeof reports.$inferSelect): KeptReport {
    return {
        ...row.details,
        id: row.id,
        topic: row.topic,
        category: row.category,
        source: row.source,
        title: row.title,
        message: row.message,
        times: row.times,
        createdAt: row.createdAt.getTime(),
        lastSentAt: row.lastSentAt.getTime()
    };
}

export async function deleteOldReports(
    db: Db,
    now = Date.now()
): Promise<void> {
    await db
        .delete(reports)
        .where(
            lt(reports.lastSentAt, new Date(now - REPORT_KEPT_DAYS * DAY_MS))
        );
}
