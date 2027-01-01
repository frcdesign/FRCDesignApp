/** Keeps the Worker's warnings and errors in D1, where an admin can read them without Cloudflare's dashboard. */
import { waitUntil } from "cloudflare:workers";
import { getDb } from "../../db/client";
import { currentOrigin } from "../../lib/telemetry";
import { LogLevel } from "./contract";
import { describeLog } from "./describe-log";
import { logLines } from "./schema";

/** A fault that logs without end stops here, in each isolate; Cloudflare still has it all. */
const MAX_LINES_A_MINUTE = 60;
const MINUTE_MS = 60_000;

type Write = (...args: unknown[]) => void;

export function keepLogs(
    d1: D1Database,
    console: Pick<Console, "warn" | "error">
): void {
    const write: Write = console.error.bind(console);
    let minute = 0;
    let count = 0;

    const keep = async (level: LogLevel, args: unknown[]) => {
        const now = Date.now();
        if (now - minute >= MINUTE_MS) {
            minute = now;
            count = 0;
        }
        if (++count > MAX_LINES_A_MINUTE) return;
        try {
            await getDb(d1)
                .insert(logLines)
                .values({
                    at: new Date(now),
                    level,
                    ...describeLog(args),
                    source: currentOrigin()?.source
                });
        } catch (error) {
            // Past the wrapper, or D1 being down would log that it is without end
            write("Failed to keep a log line", error);
        }
    };

    const wrap =
        (level: LogLevel, log: Write): Write =>
        (...args) => {
            log(...args);
            try {
                waitUntil(keep(level, args));
            } catch {
                // Logged outside any request, where nothing can be written
            }
        };
    console.warn = wrap(LogLevel.WARNING, console.warn.bind(console));
    console.error = wrap(LogLevel.ERROR, console.error.bind(console));
}
