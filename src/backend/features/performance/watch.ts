/**
 * The hourly check for runaway use, slowdowns and costs. Each environment
 * watches itself, and the one with the billing token watches the whole
 * account's bill.
 */
import { type Db, getDb } from "../../db/client";
import type { AppBindings } from "../../lib/context";
import { describeError } from "../../lib/error-text";
import { PointKind } from "../../lib/telemetry";
import {
    EnvironmentKind,
    toEnvironmentKind
} from "../environments/environment";
import { postToDiscord } from "../feedback/discord";
import { buildAlertMessage, describeAlert } from "./alert-message";
import {
    BASELINE_DAYS,
    checkCalls,
    checkCosts,
    checkDatabase,
    checkFailures,
    checkRequests,
    checkSpeed
} from "./alert-rules";
import { keepAlerts, listUnposted, markPosted } from "./alert-store";
import { type Alert, AlertRule, type TimedEnvironment } from "./contract";
import { listCosts, readBill, summarizeCosts } from "./costs";
import { type AnalyticsSql, countByDay, measure, windowsOf } from "./timings";

const HOUR_MS = 60 * 60 * 1000;

interface Check {
    rules: AlertRule[];
    run: () => Promise<Alert[]>;
}

export async function watch(env: AppBindings, now = Date.now()): Promise<void> {
    const environment = toEnvironmentKind(env.ENVIRONMENT);
    if (
        !env.ANALYTICS_SQL ||
        (environment !== EnvironmentKind.STAGING &&
            environment !== EnvironmentKind.PRODUCTION)
    ) {
        return;
    }
    const db = getDb(env.DB);
    const checks = [
        ...timingChecks(env.ANALYTICS_SQL, environment, now),
        ...costChecks(env, db, now)
    ];
    const checked: AlertRule[] = [];
    const found: Alert[] = [];
    await Promise.all(
        checks.map(async ({ rules, run }) => {
            try {
                found.push(...(await run()));
                checked.push(...rules);
            } catch (error) {
                console.error(
                    `Couldn't check for ${rules.join(", ")}: ${describeError(error)}`
                );
            }
        })
    );
    for (const alert of await keepAlerts(db, checked, found, new Date(now))) {
        console.warn(`Alert: ${describeAlert(alert)}`);
    }
    await postAlerts(env, db, environment);
}

/** One that fails to post is tried again in an hour. */
async function postAlerts(
    env: AppBindings,
    db: Db,
    environment: TimedEnvironment
): Promise<void> {
    if (!env.DISCORD_ALERTS_WEBHOOK_URL) return;
    const unposted = await listUnposted(db);
    if (unposted.length === 0) return;
    await postToDiscord(
        env.DISCORD_ALERTS_WEBHOOK_URL,
        buildAlertMessage(unposted, environment, env.APP_URL)
    );
    await markPosted(db, unposted);
}

function timingChecks(
    sql: AnalyticsSql,
    environment: TimedEnvironment,
    now: number
): Check[] {
    const windows = windowsOf(now, 1, BASELINE_DAYS);
    const countDays = async (kind: PointKind) => {
        const [day, baseline] = await Promise.all([
            countByDay(sql, kind, environment, windows.current),
            countByDay(sql, kind, environment, windows.previous)
        ]);
        return { day, baseline };
    };
    return [
        {
            rules: [AlertRule.WORKFLOW_CALLS, AlertRule.ONSHAPE_CALLS],
            run: async () => checkCalls(await countDays(PointKind.ONSHAPE))
        },
        {
            rules: [AlertRule.REQUESTS],
            run: async () => checkRequests(await countDays(PointKind.ROUTE))
        },
        {
            rules: [AlertRule.FAILURES],
            run: async () =>
                checkFailures(
                    await measure(sql, environment, {
                        from: now - HOUR_MS,
                        to: now
                    })
                )
        },
        {
            rules: [AlertRule.SLOW_ROUTE, AlertRule.SLOW_WAIT],
            run: async () => {
                const [day, baseline] = await Promise.all([
                    measure(sql, environment, windows.current),
                    measure(sql, environment, windows.previous)
                ]);
                return checkSpeed({ day, baseline });
            }
        }
    ];
}

function costChecks(env: AppBindings, db: Db, now: number): Check[] {
    const database: Check = {
        rules: [AlertRule.DATABASE_SIZE],
        run: async () => {
            const { meta } = await env.DB.prepare("SELECT 1").run();
            return checkDatabase(meta.size_after);
        }
    };
    const token = env.CLOUDFLARE_BILLING_TOKEN;
    if (!token) return [database];
    return [
        database,
        {
            rules: [AlertRule.DAY_COST, AlertRule.PERIOD_COST],
            run: async () => {
                await readBill(db, token, now);
                return checkCosts(summarizeCosts(await listCosts(db, now)));
            }
        }
    ];
}
