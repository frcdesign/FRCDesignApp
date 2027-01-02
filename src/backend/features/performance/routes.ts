import z from "zod";
import { getDb } from "../../db/client";
import { getApp } from "../../lib/context";
import {
    type Feature,
    PointKind,
    Runner,
    writePoint
} from "../../lib/telemetry";
import { validate } from "../../lib/validate";
import { requireAppAdmin, requireSignInMiddleware } from "../auth/guards";
import { EnvironmentKind } from "../environments/environment";
import { checkReleaseToken } from "../releases/release-token";
import { listAlerts } from "./alert-store";
import {
    type AlertsOut,
    ClientTiming,
    type OnshapeCallsIn,
    TIMED_ENVIRONMENTS,
    type TimedEnvironment,
    TIMING_DAYS,
    type TimingDays,
    type TimingIn,
    TimingOutcome
} from "./contract";
import { readCosts } from "./costs";
import { readOnshapeCalls, readTimings, requireAnalytics } from "./timings";

/** Longer than any run; past it, the browser's clock or the caller is wrong. */
const MAX_DURATION_MS = 60 * 60 * 1000;

const TimingInType: z.ZodType<TimingIn> = z.object({
    timing: z.enum(ClientTiming),
    outcome: z.enum(TimingOutcome),
    durationMs: z.number().min(0).max(MAX_DURATION_MS)
});

/** Analytics Engine takes 250 points a request. */
const MAX_KINDS = 100;

const OnshapeCallsInType: z.ZodType<OnshapeCallsIn> = z.object({
    command: z.string().regex(/^[a-z-]{1,40}$/),
    calls: z
        .record(
            z.string().regex(/^[A-Z]+ \S{1,100}$/),
            z.int().min(1).max(1_000_000)
        )
        .refine((calls) => Object.keys(calls).length <= MAX_KINDS)
});

const windowQuery = z.object({
    environment: z
        .enum(TIMED_ENVIRONMENTS)
        .default(
            EnvironmentKind.PRODUCTION
        ) satisfies z.ZodType<TimedEnvironment>,
    days: z.coerce
        .number()
        .pipe(z.literal(TIMING_DAYS))
        .default(7) satisfies z.ZodType<TimingDays>
});

function featureOf(timing: ClientTiming): Feature {
    switch (timing) {
        case ClientTiming.LAUNCH:
            return "library";
        case ClientTiming.INSERT:
        case ClientTiming.DERIVE:
            return "insert";
        case ClientTiming.AUTO_ASSEMBLY:
            return "auto-assembly";
        case ClientTiming.VERSION_PUSH:
        case ClientTiming.VERSION_PULL:
            return "version-manager";
    }
}

export const performanceRoutes = getApp();

/** POST /api/timing: how long the caller waited for one thing. */
performanceRoutes.post(
    "/timing",
    requireSignInMiddleware,
    validate("json", TimingInType),
    (c) => {
        const { timing, outcome, durationMs } = c.req.valid("json");
        writePoint(c.env, {
            kind: PointKind.CLIENT,
            feature: featureOf(timing),
            runner: Runner.CLIENT,
            source: "",
            method: "",
            name: timing,
            status: outcome,
            durationMs
        });
        return c.json({});
    }
);

/** POST /api/onshape-calls: what a run of `fs` spent, which only it can count. */
performanceRoutes.post(
    "/onshape-calls",
    async (c, next) => {
        await checkReleaseToken(c);
        await next();
    },
    validate("json", OnshapeCallsInType),
    (c) => {
        const { command, calls } = c.req.valid("json");
        for (const [kind, count] of Object.entries(calls)) {
            const [method, name] = kind.split(" ");
            writePoint(c.env, {
                kind: PointKind.ONSHAPE,
                feature: "featurescripts",
                runner: Runner.CI,
                source: `fs ${command}`,
                method,
                name,
                status: "",
                durationMs: 0,
                count
            });
        }
        return c.json({});
    }
);

/** GET /api/performance/timings: how long routes and waits take, and how many fail. */
performanceRoutes.get(
    "/performance/timings",
    requireSignInMiddleware,
    validate("query", windowQuery),
    async (c) => {
        await requireAppAdmin(c);
        const { environment, days } = c.req.valid("query");
        return c.json(
            await readTimings(requireAnalytics(c.env), environment, days)
        );
    }
);

/** GET /api/performance/onshape-calls: the app's and the release workflow's. */
performanceRoutes.get(
    "/performance/onshape-calls",
    requireSignInMiddleware,
    validate("query", windowQuery),
    async (c) => {
        await requireAppAdmin(c);
        const { environment, days } = c.req.valid("query");
        return c.json(
            await readOnshapeCalls(requireAnalytics(c.env), environment, days)
        );
    }
);

/** GET /api/performance/costs: Cloudflare's bill, as last read. */
performanceRoutes.get(
    "/performance/costs",
    requireSignInMiddleware,
    async (c) => {
        await requireAppAdmin(c);
        return c.json(await readCosts(c.env, getDb(c.env.DB)));
    }
);

/** GET /api/performance/alerts: this environment's own. */
performanceRoutes.get(
    "/performance/alerts",
    requireSignInMiddleware,
    async (c) => {
        await requireAppAdmin(c);
        return c.json({
            alerts: await listAlerts(getDb(c.env.DB)),
            isPosted: !!c.env.DISCORD_ALERTS_WEBHOOK_URL
        } satisfies AlertsOut);
    }
);
