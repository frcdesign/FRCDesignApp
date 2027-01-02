/**
 * Reads back the timings `lib/telemetry.ts` writes, through Cloudflare's
 * Analytics SQL binding. `scripts/performance/README.md` lists the columns.
 * The API weighs SUM by its sampling itself, and a quantile only when told to.
 */
import { HttpStatus } from "http-status-ts";
import { handledError } from "../../lib/api-error";
import type { AppBindings } from "../../lib/context";
import { PointKind, Runner } from "../../lib/telemetry";
import {
    ClientTiming,
    type OnshapeCallsOut,
    type TimedEnvironment,
    type TimingDays,
    type TimingsOut,
    TimingOutcome
} from "./contract";

const DATASET = "events.analyticsEngine.frc_design_app_performance";
const DAY_MS = 24 * 60 * 60 * 1000;

export type AnalyticsSql = NonNullable<AppBindings["ANALYTICS_SQL"]>;

/** Unbound in development, tests and Previews, which keep no timings of their own to read. */
export function requireAnalytics(env: AppBindings): AnalyticsSql {
    if (!env.ANALYTICS_SQL) {
        throw handledError(
            "Timings can only be read on staging and production",
            HttpStatus.SERVICE_UNAVAILABLE
        );
    }
    return env.ANALYTICS_SQL;
}

/** From `from` up to `to`, in Unix ms. */
export interface Window {
    from: number;
    to: number;
}

/** The last `days`, and the `baseline` days before them. */
export function windowsOf(
    now: number,
    days: number,
    baseline: number = days
): { current: Window; previous: Window } {
    const from = now - days * DAY_MS;
    return {
        current: { from, to: now },
        previous: { from: from - baseline * DAY_MS, to: from }
    };
}

/** One route or wait over a window. */
export interface Measured {
    kind: PointKind.ROUTE | PointKind.CLIENT;
    name: string;
    times: number;
    failures: number;
    p50Ms: number;
    p95Ms: number;
}

interface MeasuredRow extends Record<string, unknown> {
    kind: Measured["kind"];
    method: string;
    name: string;
    times: number;
    failures: number;
    p50: number;
    p95: number;
}

/** Every route and wait. A wait that failed is left out, since failing is quick. */
export async function measure(
    sql: AnalyticsSql,
    environment: TimedEnvironment,
    window: Window
): Promise<Measured[]> {
    const { data } = await sql.query<MeasuredRow>({
        query: `SELECT
            blob1 AS kind,
            blob6 AS method,
            blob7 AS name,
            SUM(double2) AS times,
            sumIf(double2, blob8 LIKE '5%') AS failures,
            quantileExactWeighted(0.5)(double1, sampleInterval * double2) AS p50,
            quantileExactWeighted(0.95)(double1, sampleInterval * double2) AS p95
        FROM ${DATASET}
        WHERE timestamp >= $from AND timestamp < $to
            AND blob2 = $environment
            AND blob1 IN ('${PointKind.ROUTE}', '${PointKind.CLIENT}')
            AND blob8 != '${TimingOutcome.FAILED}'
        GROUP BY kind, method, name
        ORDER BY times DESC
        LIMIT 1000`,
        params: { ...toParams(window), environment }
    });
    return data.map((row) => ({
        kind: row.kind,
        name: row.method ? `${row.method} ${row.name}` : row.name,
        // ClickHouse sends its 64-bit numbers as strings
        times: Number(row.times),
        failures: Number(row.failures),
        p50Ms: Number(row.p50),
        p95Ms: Number(row.p95)
    }));
}

const TOP_ROUTES = 15;

export async function readTimings(
    sql: AnalyticsSql,
    environment: TimedEnvironment,
    days: TimingDays,
    now = Date.now()
): Promise<TimingsOut> {
    const windows = windowsOf(now, days);
    const [current, previous] = await Promise.all([
        measure(sql, environment, windows.current),
        measure(sql, environment, windows.previous)
    ]);
    const before = new Map(previous.map((each) => [each.name, each.p95Ms]));
    const timings = (kind: PointKind) =>
        current
            .filter((each) => each.kind === kind)
            .map(({ name, times, p50Ms, p95Ms }) => ({
                name,
                times,
                p50Ms,
                p95Ms,
                previousP95Ms: before.get(name)
            }));
    const order = Object.values<string>(ClientTiming);
    return {
        waits: timings(PointKind.CLIENT).sort(
            (a, b) => order.indexOf(a.name) - order.indexOf(b.name)
        ),
        routes: timings(PointKind.ROUTE)
            .sort((a, b) => b.times * b.p50Ms - a.times * a.p50Ms)
            .slice(0, TOP_ROUTES),
        requests: {
            current: countRequests(current),
            previous: countRequests(previous)
        },
        failures: {
            current: countFailures(current),
            previous: countFailures(previous)
        }
    };
}

export function countRequests(measured: Measured[]): number {
    return sum(measured.filter(isRoute).map((each) => each.times));
}

export function countFailures(measured: Measured[]): number {
    return sum(measured.filter(isRoute).map((each) => each.failures));
}

function isRoute({ kind }: Measured): boolean {
    return kind === PointKind.ROUTE;
}

/** Onshape or route requests by day, feature and who ran them. */
export interface DayCount {
    day: string;
    feature: string;
    isWorkflow: boolean;
    count: number;
}

interface DayCountRow extends Record<string, unknown> {
    day: string;
    feature: string;
    runner: string;
    total: number;
}

export async function countByDay(
    sql: AnalyticsSql,
    kind: PointKind,
    environment: TimedEnvironment,
    window: Window,
    /** The release workflow's too, which are written on staging whichever app it released to. */
    withWorkflow = false
): Promise<DayCount[]> {
    const { data } = await sql.query<DayCountRow>({
        query: `SELECT
            toStartOfDay(timestamp) AS day,
            blob3 AS feature,
            blob4 AS runner,
            SUM(double2) AS total
        FROM ${DATASET}
        WHERE timestamp >= $from AND timestamp < $to
            AND (blob2 = $environment${withWorkflow ? ` OR blob4 = '${Runner.CI}'` : ""})
            AND blob1 = $kind
        GROUP BY day, feature, runner
        ORDER BY day
        LIMIT 5000`,
        params: { ...toParams(window), environment, kind }
    });
    return data.map((row) => ({
        day: row.day.slice(0, 10),
        feature: row.feature,
        isWorkflow: row.runner === (Runner.CI as string),
        count: Number(row.total)
    }));
}

export function sumCounts(counts: DayCount[]): number {
    return sum(counts.map((each) => each.count));
}

const TOP_FEATURES = 10;

export async function readOnshapeCalls(
    sql: AnalyticsSql,
    environment: TimedEnvironment,
    days: TimingDays,
    now = Date.now()
): Promise<OnshapeCallsOut> {
    const windows = windowsOf(now, days);
    const [current, previous] = await Promise.all([
        countByDay(sql, PointKind.ONSHAPE, environment, windows.current, true),
        countByDay(sql, PointKind.ONSHAPE, environment, windows.previous, true)
    ]);
    const features = new Map<string, number>();
    for (const { feature, count } of current) {
        features.set(feature, (features.get(feature) ?? 0) + count);
    }
    return {
        days: daysOf(windows.current).map((day) => {
            const counts = current.filter((each) => each.day === day);
            return {
                day,
                app: sumCounts(counts.filter((each) => !each.isWorkflow)),
                workflow: sumCounts(counts.filter((each) => each.isWorkflow))
            };
        }),
        features: [...features]
            .map(([feature, calls]) => ({ feature, calls }))
            .sort((a, b) => b.calls - a.calls)
            .slice(0, TOP_FEATURES),
        previous: sumCounts(previous)
    };
}

/** Each UTC day a window touches, which is how the API cuts days. */
function daysOf({ from, to }: Window): string[] {
    const days: string[] = [];
    const last = toUtcDay(to);
    for (let at = from; toUtcDay(at) <= last; at += DAY_MS) {
        days.push(toUtcDay(at));
    }
    return days;
}

function toUtcDay(at: number): string {
    return new Date(at).toISOString().slice(0, 10);
}

function toParams({ from, to }: Window) {
    return {
        from: new Date(from).toISOString(),
        to: new Date(to).toISOString()
    };
}

function sum(values: number[]): number {
    return values.reduce((total, value) => total + value, 0);
}
