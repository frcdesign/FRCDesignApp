/** When a reading is worth an alert. Pure: `watch.ts` reads, and `alert-store.ts` keeps. */
import { PointKind } from "../../lib/telemetry";
import { type Alert, AlertRule } from "./contract";
import { PLAN_COST, type CostSummary } from "./costs";
import {
    countFailures,
    countRequests,
    type DayCount,
    type Measured,
    sumCounts
} from "./timings";

/** The days before the last one, which "usual" is taken from. */
export const BASELINE_DAYS = 14;
/** Fewer days of readings than this, as just after a release, say nothing of what's usual. */
const MIN_BASELINE_DAYS = 3;
/** How many times the usual is too much. */
const SURGE = 3;

const WORKFLOW_CALLS_A_DAY = 500;
const MIN_ONSHAPE_CALLS = 2_000;
/** A month of it is about what the Workers plan includes. */
const MIN_REQUESTS = 300_000;

const FAILED_SHARE = 0.05;
const MIN_FAILURES = 20;

const SLOWER = 2;
const SLOW_MS = 1_000;
const MIN_TIMES = 100;

const DAY_COST = 5;
const PERIOD_COST = 25;

/** D1 stops taking writes at 10 GB. */
const DATABASE_BYTES = 5e9;

/** The last day, and the {@link BASELINE_DAYS} before it. */
export interface Readings<T> {
    day: T[];
    baseline: T[];
}

export function checkCalls({ day, baseline }: Readings<DayCount>): Alert[] {
    const workflow = sumCounts(day.filter((each) => each.isWorkflow));
    const isApp = (each: DayCount) => !each.isWorkflow;
    return [
        ...over(AlertRule.WORKFLOW_CALLS, workflow, WORKFLOW_CALLS_A_DAY),
        ...checkSurge(
            AlertRule.ONSHAPE_CALLS,
            { day: day.filter(isApp), baseline: baseline.filter(isApp) },
            MIN_ONSHAPE_CALLS
        )
    ];
}

export function checkRequests(readings: Readings<DayCount>): Alert[] {
    return checkSurge(AlertRule.REQUESTS, readings, MIN_REQUESTS);
}

function checkSurge(
    rule: AlertRule,
    { day, baseline }: Readings<DayCount>,
    min: number
): Alert[] {
    const days = new Set(baseline.map((each) => each.day)).size;
    if (days < MIN_BASELINE_DAYS) return [];
    const usual = sumCounts(baseline) / days;
    return over(rule, sumCounts(day), Math.max(usual * SURGE, min));
}

/** `measured` is the last hour's, so that an outage shows within one. */
export function checkFailures(measured: Measured[]): Alert[] {
    const failures = countFailures(measured);
    if (failures < MIN_FAILURES) return [];
    return over(
        AlertRule.FAILURES,
        failures / countRequests(measured),
        FAILED_SHARE
    );
}

export function checkSpeed({ day, baseline }: Readings<Measured>): Alert[] {
    const key = ({ kind, name }: Measured) => `${kind} ${name}`;
    const usual = new Map(baseline.map((each) => [key(each), each]));
    return day.flatMap((each) => {
        const before = usual.get(key(each));
        if (!before || Math.min(each.times, before.times) < MIN_TIMES) {
            return [];
        }
        const rule =
            each.kind === PointKind.ROUTE
                ? AlertRule.SLOW_ROUTE
                : AlertRule.SLOW_WAIT;
        const limit = Math.max(before.p95Ms * SLOWER, SLOW_MS);
        return over(rule, each.p95Ms, limit, each.name);
    });
}

export function checkCosts({ projected, lastDay }: CostSummary): Alert[] {
    return [
        ...over(AlertRule.DAY_COST, lastDay?.cost ?? 0, DAY_COST),
        ...over(AlertRule.PERIOD_COST, projected + PLAN_COST, PERIOD_COST)
    ];
}

export function checkDatabase(bytes: number): Alert[] {
    return over(AlertRule.DATABASE_SIZE, bytes, DATABASE_BYTES);
}

function over(
    rule: AlertRule,
    value: number,
    limit: number,
    subject?: string
): Alert[] {
    return value > limit ? [{ rule, subject, value, limit }] : [];
}
