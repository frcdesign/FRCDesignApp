/** What the Worker logged, as admins read it. A leaf, so the frontend can import it. */

export enum LogLevel {
    WARNING = "warning",
    ERROR = "error"
}

export interface LogLine {
    id: number;
    /** In Unix ms. */
    at: number;
    level: LogLevel;
    message: string;
    /** What was logged with it: an error's stack, or values. */
    detail?: string;
    /** The route's pattern or the workflow's name; absent outside both. */
    source?: string;
}

/** `GET /api/logs`, newest first. */
export interface LogsOut {
    lines: LogLine[];
    /** What `before` takes for the next page; absent on the last. */
    next?: number;
}

export const LOGS_PAGE = 100;
export const LOG_KEPT_DAYS = 30;
