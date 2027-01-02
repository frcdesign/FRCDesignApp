/**
 * Cloudflare's bill, from its Billable Usage API: every environment's, as they
 * share one account. It's a day behind, and read into D1 by the hourly check.
 */
import { gte, lt, sql } from "drizzle-orm";
import z from "zod";
import type { Db } from "../../db/client";
import type { AppBindings } from "../../lib/context";
import type { CostsOut, ServiceCost } from "./contract";
import { serviceCosts } from "./schema";

const API = "https://api.cloudflare.com/client/v4";
const TIMEOUT_MS = 30_000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The Workers Paid plan's, a month. */
export const PLAN_COST = 5;

const KEPT_DAYS = 400;
const SHOWN_DAYS = 30;
/** D1 takes 100 values in a statement. */
const ROWS_PER_INSERT = 16;

const AccountsType = z.object({
    result: z.array(z.object({ id: z.string() })).min(1)
});

const UsageType = z.object({
    result: z.array(
        z.object({
            BilledCost: z.number(),
            BillingCurrency: z.string(),
            BillingPeriodStart: z.string(),
            ChargePeriodStart: z.string(),
            ConsumedQuantity: z.number(),
            PricingUnit: z.string(),
            ServiceName: z.string()
        })
    )
});

type CostRow = typeof serviceCosts.$inferInsert;

/** Reads the current billing period's bill into D1. */
export async function readBill(
    db: Db,
    token: string,
    now = Date.now()
): Promise<void> {
    const get = async (path: string): Promise<unknown> => {
        const response = await fetch(API + path, {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(TIMEOUT_MS)
        });
        if (!response.ok) {
            throw new Error(
                `Cloudflare answered ${response.status}: ${await response.text()}`
            );
        }
        return response.json();
    };
    const accounts = AccountsType.parse(await get("/accounts"));
    const usage = UsageType.parse(
        await get(`/accounts/${accounts.result[0].id}/billable-usage`)
    );
    const rows = toCostRows(usage.result);
    for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
        await db
            .insert(serviceCosts)
            .values(rows.slice(start, start + ROWS_PER_INSERT))
            .onConflictDoUpdate({
                target: [serviceCosts.day, serviceCosts.service],
                set: {
                    cost: sql`excluded.cost`,
                    quantity: sql`excluded.quantity`,
                    unit: sql`excluded.unit`,
                    periodStart: sql`excluded.period_start`
                }
            });
    }
    await db
        .delete(serviceCosts)
        .where(lt(serviceCosts.day, toDay(now - KEPT_DAYS * DAY_MS)));
}

/** One row per day and service: a service can be charged for several times in a day, such as per zone. */
function toCostRows(usage: z.infer<typeof UsageType>["result"]): CostRow[] {
    const rows = new Map<string, CostRow>();
    for (const each of usage) {
        if (each.BillingCurrency !== "USD") {
            throw new Error(`The bill is in ${each.BillingCurrency}`);
        }
        const day = each.ChargePeriodStart.slice(0, 10);
        const key = `${day} ${each.ServiceName}`;
        const row = rows.get(key) ?? {
            day,
            service: each.ServiceName,
            cost: 0,
            quantity: 0,
            unit: each.PricingUnit,
            periodStart: each.BillingPeriodStart.slice(0, 10)
        };
        row.cost += each.BilledCost;
        row.quantity += each.ConsumedQuantity;
        rows.set(key, row);
    }
    return [...rows.values()];
}

/** What the days' charges come to, and where the period is heading. */
export interface CostSummary {
    periodStart?: string;
    monthToDate: number;
    projected: number;
    /** The latest day the bill covers, and its charges. */
    lastDay?: { day: string; cost: number };
}

const RATE_DAYS = 7;

/** The rest of the period at the last week's daily rate, so that a cost that has just begun isn't averaged away. */
export function summarizeCosts(
    rows: (ServiceCost & { periodStart: string })[]
): CostSummary {
    const byDay = new Map<string, number>();
    for (const { day, cost } of rows) {
        byDay.set(day, (byDay.get(day) ?? 0) + cost);
    }
    const last = [...byDay.keys()].sort().at(-1);
    if (last === undefined) return { monthToDate: 0, projected: 0 };
    const periodStart = rows
        .map((row) => row.periodStart)
        .sort()
        .at(-1)!;
    const monthToDate = sumFrom(byDay, periodStart);

    const rateFrom = toDay(Date.parse(last) - (RATE_DAYS - 1) * DAY_MS);
    const first = [...byDay.keys()].sort()[0];
    const from = rateFrom > first ? rateFrom : first;
    const rate = sumFrom(byDay, from) / (daysBetween(from, last) + 1);
    const daysLeft = daysBetween(last, toNextPeriod(periodStart)) - 1;
    return {
        periodStart,
        monthToDate,
        projected: monthToDate + rate * Math.max(daysLeft, 0),
        lastDay: { day: last, cost: byDay.get(last)! }
    };
}

function sumFrom(byDay: Map<string, number>, from: string): number {
    return [...byDay]
        .filter(([day]) => day >= from)
        .reduce((total, [, cost]) => total + cost, 0);
}

function toNextPeriod(periodStart: string): string {
    const next = new Date(periodStart);
    next.setUTCMonth(next.getUTCMonth() + 1);
    return toDay(next.getTime());
}

function daysBetween(from: string, to: string): number {
    return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

function toDay(at: number): string {
    return new Date(at).toISOString().slice(0, 10);
}

/** A little more than is shown, to hold a whole billing period. */
export async function listCosts(db: Db, now = Date.now()) {
    return db
        .select()
        .from(serviceCosts)
        .where(gte(serviceCosts.day, toDay(now - (SHOWN_DAYS + 2) * DAY_MS)))
        .orderBy(serviceCosts.day, serviceCosts.service)
        .all();
}

export async function readCosts(env: AppBindings, db: Db): Promise<CostsOut> {
    const rows = await listCosts(db);
    const { periodStart, monthToDate, projected, lastDay } =
        summarizeCosts(rows);
    return {
        isSetUp: !!env.CLOUDFLARE_BILLING_TOKEN,
        planCost: PLAN_COST,
        periodStart,
        monthToDate,
        projected,
        lastDay,
        days: rows.map(({ day, service, cost }) => ({ day, service, cost }))
    };
}
