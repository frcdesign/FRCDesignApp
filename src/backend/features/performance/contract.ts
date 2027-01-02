/** The waits the frontend times, and what the performance dashboard shows. A leaf the frontend imports. */

import { EnvironmentKind } from "../environments/environment";

export enum ClientTiming {
    /** From Onshape opening the app to a library showing its parts. */
    LAUNCH = "launch",
    INSERT = "insert",
    DERIVE = "derive",
    /** A run's timings end when its finish reaches the browser. */
    AUTO_ASSEMBLY = "auto-assembly-run",
    VERSION_PUSH = "version-push",
    VERSION_PULL = "version-pull"
}

export enum TimingOutcome {
    SUCCESS = "success",
    PARTIAL = "partial",
    FAILED = "failed"
}

export interface TimingIn {
    timing: ClientTiming;
    outcome: TimingOutcome;
    durationMs: number;
}

/** Whose timings to read. Production's can be read from staging, which shares its dataset. */
export const TIMED_ENVIRONMENTS = [
    EnvironmentKind.PRODUCTION,
    EnvironmentKind.STAGING,
    EnvironmentKind.PREVIEW
] as const;
export type TimedEnvironment = (typeof TIMED_ENVIRONMENTS)[number];

/** The windows to read, each compared with the same length before it. Timings are kept 90 days. */
export const TIMING_DAYS = [1, 7, 30] as const;
export type TimingDays = (typeof TIMING_DAYS)[number];

/** How often one thing ran, and how long it took. */
export interface Timing {
    /** A route, as `GET /api/library/:libraryId`, or a {@link ClientTiming}. */
    name: string;
    times: number;
    p50Ms: number;
    p95Ms: number;
    /** The window before's; absent when it didn't run in it. */
    previousP95Ms?: number;
}

/** `GET /api/performance/timings` */
export interface TimingsOut {
    /** What people waited for, in the order of {@link ClientTiming}. */
    waits: Timing[];
    /** The routes that kept people waiting most, in all. */
    routes: Timing[];
    requests: Compared;
    /** Requests answered with a 5xx. */
    failures: Compared;
}

/** A count over the window, and over the one before it. */
export interface Compared {
    current: number;
    previous: number;
}

/** `GET /api/performance/onshape-calls` */
export interface OnshapeCallsOut {
    /** Every day of the window, oldest first. */
    days: OnshapeCallsDay[];
    /** Most calls first. */
    features: { feature: string; calls: number }[];
    previous: number;
}

export interface OnshapeCallsDay {
    day: string;
    /** The app's own, as the people using it. */
    app: number;
    /** The release workflow's, which count toward its account's yearly allocation. */
    workflow: number;
}

/** `GET /api/performance/costs`: Cloudflare's bill for the whole account, in US dollars. */
export interface CostsOut {
    /** Whether the environment has the token that reads the bill. */
    isSetUp: boolean;
    /** The Workers plan's, which the other figures leave out. */
    planCost: number;
    /** The billing period's first day; absent until the bill is first read. */
    periodStart?: string;
    monthToDate: number;
    /** The whole period's, at the last week's rate; see `projectCost`. */
    projected: number;
    /** The latest day the bill covers. */
    lastDay?: { day: string; cost: number };
    /** The last month's, oldest first, those that cost nothing included. */
    days: ServiceCost[];
}

export interface ServiceCost {
    day: string;
    service: string;
    cost: number;
}

/** What an alert is about. Its `subject` says which one. */
export enum AlertRule {
    /** The release workflow spent too much of its account's allocation. */
    WORKFLOW_CALLS = "workflow-calls",
    /** The app made far more Onshape calls than it does in a day. */
    ONSHAPE_CALLS = "onshape-calls",
    /** The app was asked far more than it is in a day. */
    REQUESTS = "requests",
    FAILURES = "failures",
    /** `subject` is the route. */
    SLOW_ROUTE = "slow-route",
    /** `subject` is the {@link ClientTiming}. */
    SLOW_WAIT = "slow-wait",
    /** One day's bill. */
    DAY_COST = "day-cost",
    /** What the billing period is heading for. */
    PERIOD_COST = "period-cost",
    DATABASE_SIZE = "database-size"
}

/** `value` and `limit` are in the rule's own unit: a count, a share, milliseconds, dollars or bytes. */
export interface Alert {
    rule: AlertRule;
    subject?: string;
    value: number;
    limit: number;
}

export interface KeptAlert extends Alert {
    id: number;
    /** In Unix ms. */
    startedAt: number;
    /** In Unix ms; absent while it still holds. */
    endedAt?: number;
}

/** `POST /api/onshape-calls`: what one `fs` command spent. */
export interface OnshapeCallsIn {
    command: string;
    /** By kind, as `GET featurestudios`. */
    calls: Record<string, number>;
}

/** `GET /api/performance/alerts`, newest first. */
export interface AlertsOut {
    alerts: KeptAlert[];
    /** Whether new ones are posted to Discord. */
    isPosted: boolean;
}
