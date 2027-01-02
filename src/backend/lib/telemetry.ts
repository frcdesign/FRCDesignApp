/**
 * How long the Worker's Onshape calls and routes take, as data points in
 * Workers Analytics Engine. `scripts/performance/` lists the columns and holds
 * the queries.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import type { MiddlewareHandler } from "hono";
import { METHOD_NAME_ALL } from "hono/router";
import { matchedRoutes } from "hono/route";
import { toEnvironmentKind } from "../features/environments/environment";
import type { AppBindings, AppContextEnv } from "./context";
import type { OnshapeRequest } from "./onshape/client";

/** What a call or a wait is counted against. */
export type Feature =
    | "admin-team"
    | "analytics"
    | "aster"
    | "auth"
    | "auto-assembly"
    | "build-checker"
    | "cad"
    | "configurations"
    | "download"
    | "edit-parts"
    | "entry"
    | "environments"
    | "featurescript-push"
    | "featurescripts"
    | "feedback"
    | "frcshaper"
    | "generated-parts"
    | "hints"
    | "insert"
    | "insert-location"
    | "library"
    | "load"
    | "logs"
    | "mass-analysis"
    | "performance"
    | "push"
    | "recents"
    | "releases"
    | "replacements"
    | "saved-parts"
    | "teams"
    | "testbench"
    | "thumbnails"
    | "version-manager"
    | "webhooks"
    /** Nothing said what a call was for. */
    | "unknown";

export enum PointKind {
    /** An Onshape request, or a batch of the same one. */
    ONSHAPE = "onshape",
    ROUTE = "route",
    /** A wait the frontend timed. */
    CLIENT = "client"
}

export enum Runner {
    ROUTE = "route",
    WORKFLOW = "workflow",
    CLIENT = "client",
    /** GitHub's runs of `fs`, which report how many calls they made and no durations. */
    CI = "ci"
}

/** What was running: a route's pattern, or a workflow's name. */
export interface Origin {
    feature: Feature;
    runner: Runner;
    source: string;
}

export interface PerformancePoint extends Origin {
    kind: PointKind;
    method: string;
    /** An endpoint, a route's pattern or an action; never an id. */
    name: string;
    status: string;
    durationMs: number;
    /** How many requests a batch stands for, `durationMs` being their mean. */
    count?: number;
}

type TelemetryEnv = Pick<AppBindings, "PERFORMANCE" | "ENVIRONMENT">;

/** Returns at once and never throws. A no-op where no dataset is bound, as in local dev and tests. */
export function writePoint(env: TelemetryEnv, point: PerformancePoint): void {
    try {
        env.PERFORMANCE?.writeDataPoint({
            // What Analytics Engine samples by, so a busy feature leaves a quiet one's points whole.
            indexes: [`${point.kind}:${point.feature}`],
            blobs: [
                point.kind,
                toEnvironmentKind(env.ENVIRONMENT),
                point.feature,
                point.runner,
                point.source,
                point.method,
                point.name,
                point.status
            ],
            doubles: [point.durationMs, point.count ?? 1]
        });
    } catch (error) {
        console.warn("Failed to record a timing", error);
    }
}

/** Requests written one by one, before a scope starts batching. */
const SINGLE_POINTS = 140;
const FIRST_BATCH_SIZE = 20;
const BATCHES_PER_SIZE = 10;

interface Batch {
    request: OnshapeRequest;
    totalMs: number;
    count: number;
}

/**
 * One invocation's Onshape requests. Analytics Engine takes 250 points an
 * invocation, and a library's reload makes thousands of requests in one, so
 * past `SINGLE_POINTS` the same request is written in batches that double in size.
 */
class RequestScope {
    private singles = 0;
    private batches = 0;
    private readonly pending = new Map<string, Batch>();

    constructor(
        private readonly env: TelemetryEnv,
        readonly origin: Origin
    ) {}

    record(request: OnshapeRequest): void {
        if (this.singles < SINGLE_POINTS) {
            this.singles++;
            this.write({ request, totalMs: request.durationMs, count: 1 });
            return;
        }
        const key = `${request.method} ${request.endpoint} ${request.status}`;
        const batch = this.pending.get(key) ?? {
            request,
            totalMs: 0,
            count: 0
        };
        batch.totalMs += request.durationMs;
        batch.count++;
        this.pending.set(key, batch);
        const size =
            FIRST_BATCH_SIZE * 2 ** Math.floor(this.batches / BATCHES_PER_SIZE);
        if (batch.count >= size) {
            this.pending.delete(key);
            this.batches++;
            this.write(batch);
        }
    }

    /** Writes the batches still filling. */
    flush(): void {
        for (const batch of this.pending.values()) this.write(batch);
        this.pending.clear();
    }

    private write({ request, totalMs, count }: Batch): void {
        writePoint(this.env, {
            ...this.origin,
            kind: PointKind.ONSHAPE,
            method: request.method,
            name: request.endpoint,
            status: request.status,
            durationMs: totalMs / count,
            count
        });
    }
}

const scopes = new AsyncLocalStorage<RequestScope>();

/** What is running just now; undefined outside a route and a workflow. */
export function currentOrigin(): Origin | undefined {
    return scopes.getStore()?.origin;
}

/** Wraps a callback so its Onshape requests count against the scope it was wrapped in. */
export type BindScope = <Args extends unknown[], T>(
    callback: (...args: Args) => T
) => (...args: Args) => T;

/** Runs `work` with every Onshape request it makes counted against `origin`. */
export async function withOrigin<T>(
    env: TelemetryEnv,
    origin: Origin,
    work: (bind: BindScope) => Promise<T>
): Promise<T> {
    const scope = new RequestScope(env, origin);
    const bind: BindScope =
        (callback) =>
        (...args) =>
            scopes.run(scope, () => callback(...args));
    try {
        return await scopes.run(scope, () => work(bind));
    } finally {
        scope.flush();
    }
}

/** The Onshape client's observer; `env` serves a request made outside any origin. */
export function recordOnshapeRequest(
    env: TelemetryEnv,
    request: OnshapeRequest
): void {
    const scope =
        scopes.getStore() ??
        new RequestScope(env, {
            feature: "unknown",
            runner: Runner.ROUTE,
            source: ""
        });
    scope.record(request);
}

/** Times each route, and counts its Onshape requests against its feature. */
export function telemetryMiddleware(
    featureOf: (route: { method: string; path: string }) => Feature | undefined
): MiddlewareHandler<AppContextEnv> {
    return async (c, next) => {
        // Middleware matches every method; the first route of one answers.
        const route = matchedRoutes(c).find(
            (each) => each.method !== METHOD_NAME_ALL
        );
        if (!route) return next();
        const origin: Origin = {
            feature: featureOf(route) ?? "unknown",
            runner: Runner.ROUTE,
            source: `${route.method} ${route.path}`
        };
        const startedAt = Date.now();
        await withOrigin(c.env, origin, () => next());
        writePoint(c.env, {
            ...origin,
            kind: PointKind.ROUTE,
            method: route.method,
            name: route.path,
            status: String(c.res.status),
            durationMs: Date.now() - startedAt
        });
    };
}
