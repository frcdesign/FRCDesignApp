import { and, desc, eq, lt, or } from "drizzle-orm";
import type { Db } from "../../db/client";
import { contains } from "../../lib/sql-text";
import { LOG_KEPT_DAYS, type LogLevel, type LogsOut } from "./contract";
import { logLines } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface LogQuery {
    level?: LogLevel;
    /** Text anywhere in a line, such as the error id a report quotes. */
    search?: string;
    /** From an earlier page's `next`. */
    before?: number;
    limit: number;
}

export async function listLogs(db: Db, query: LogQuery): Promise<LogsOut> {
    const { level, search, before, limit } = query;
    const rows = await db
        .select()
        .from(logLines)
        .where(
            and(
                level && eq(logLines.level, level),
                search
                    ? or(
                          contains(logLines.message, search),
                          contains(logLines.detail, search),
                          contains(logLines.source, search)
                      )
                    : undefined,
                before === undefined ? undefined : lt(logLines.id, before)
            )
        )
        .orderBy(desc(logLines.id))
        .limit(limit)
        .all();
    return {
        lines: rows.map(({ at, detail, source, ...line }) => ({
            ...line,
            at: at.getTime(),
            detail: detail ?? undefined,
            source: source ?? undefined
        })),
        next: rows.length === limit ? rows.at(-1)?.id : undefined
    };
}

export async function deleteOldLogs(db: Db, now = Date.now()): Promise<void> {
    await db
        .delete(logLines)
        .where(lt(logLines.at, new Date(now - LOG_KEPT_DAYS * DAY_MS)));
}
