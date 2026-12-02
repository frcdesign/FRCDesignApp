/** Points keep the raw key beside the label, so a reference line can match "2026-01". */

import {
    type DailyUsePoint,
    type DailyMetricPoint,
    TEAM_LIBRARIES_SERIES,
    type UseSeriesKey
} from "@backend/features/analytics/contract";
import { getLibraryName } from "../../lib/library";
import { m } from "../../paraglide/messages";

/** A line's name in the legend. */
export function getUseSeriesName(key: UseSeriesKey): string {
    return key === TEAM_LIBRARIES_SERIES
        ? m.dashboardTeamLibraries()
        : getLibraryName(key);
}

/** The longest span still worth a point per day: a quarter of daily points. */
const DAILY_DAYS = 120;

/** Past this, even a point per week runs to hundreds of them. */
const WEEKLY_DAYS = 550;

/** The overview's chart goes weekly past a quarter, however long the range. */
const CHART_DAILY_DAYS = 90;

export enum Granularity {
    DAY = "day",
    WEEK = "week",
    MONTH = "month"
}

export interface BucketPoint {
    /** The raw key, "YYYY-MM-DD" or "YYYY-MM". What bands match against. */
    bucket: string;
    /** The tick label, e.g. "Mar 4" or "Mar 2026". */
    label: string;
}

/** From the span, not the count: a sparse series must still bucket. */
export function pickGranularity(days: string[]): Granularity {
    const span = spanOf(days);
    if (span <= DAILY_DAYS) return Granularity.DAY;
    return span <= WEEKLY_DAYS ? Granularity.WEEK : Granularity.MONTH;
}

/** Never monthly: the uses chart is the one place the week-to-week shape matters. */
export function pickChartGranularity(days: string[]): Granularity {
    return spanOf(days) <= CHART_DAILY_DAYS
        ? Granularity.DAY
        : Granularity.WEEK;
}

/** Inclusive days from the earliest key to the latest; 0 for none. */
function spanOf(days: string[]): number {
    if (days.length === 0) return 0;
    let first = days[0];
    let last = days[0];
    for (const day of days) {
        if (day < first) first = day;
        if (day > last) last = day;
    }
    return spanInDays(first, last);
}

/** Inclusive day count between two "YYYY-MM-DD" keys. */
function spanInDays(from: string, to: string): number {
    const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
    return Math.round(ms / (24 * 3600 * 1000)) + 1;
}

/** The Monday on or before `day`, so a week is not split across two buckets. */
function weekStart(day: string): string {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    return date.toISOString().slice(0, 10);
}

export function bucketBy<Point extends { day: string }, Totals>(
    points: Point[],
    granularity: Granularity,
    empty: () => Totals,
    add: (totals: Totals, point: Point) => void
): { bucket: string; totals: Totals }[] {
    const buckets = new Map<string, Totals>();
    for (const point of points) {
        const key = toBucketKey(point.day, granularity);
        let totals = buckets.get(key);
        if (!totals) {
            totals = empty();
            buckets.set(key, totals);
        }
        add(totals, point);
    }
    return [...buckets.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([bucket, totals]) => ({ bucket, totals }));
}

function toBucketKey(day: string, granularity: Granularity): string {
    switch (granularity) {
        case Granularity.MONTH:
            return day.slice(0, 7);
        case Granularity.WEEK:
            return weekStart(day);
        case Granularity.DAY:
            return day;
    }
}

export function formatBucket(bucket: string, granularity: Granularity): string {
    const monthly = granularity === Granularity.MONTH;
    const parsed = new Date(monthly ? `${bucket}-01` : bucket);
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        ...(monthly ? { year: "numeric" } : { day: "numeric" }),
        timeZone: "UTC"
    });
}

type ChartPoint = BucketPoint & Record<string, string | number>;

/** One record per x value, keyed by library name for the legend. */
export function toChartData(
    series: DailyUsePoint[],
    keys: readonly UseSeriesKey[],
    granularity: Granularity = pickGranularity(series.map((p) => p.day))
): ChartPoint[] {
    return bucketBy(
        series,
        granularity,
        () => new Map<UseSeriesKey, number>(),
        (counts, point) => {
            for (const [key, count] of Object.entries(point.counts)) {
                const id = key as UseSeriesKey;
                counts.set(id, (counts.get(id) ?? 0) + (count ?? 0));
            }
        }
    ).map(({ bucket, totals }) => {
        const point: ChartPoint = {
            bucket,
            label: formatBucket(bucket, granularity)
        };
        // Every series needs a value on every point, or lines break up.
        for (const key of keys) {
            point[getUseSeriesName(key)] = totals.get(key) ?? 0;
        }
        return point;
    });
}

/** One array per top card, bucketed to the same resolution as the chart. */
interface SparkSeries {
    uses: number[];
    activeUsers: number[];
    usesPerUser: number[];
    appOpens: number[];
}

interface Bucket {
    uses: number;
    activeUsers: number;
    appOpens: number;
    days: number;
}

/** Users are averaged over a bucket: one person all week is one user. */
export function toSparkSeries(points: DailyMetricPoint[]): SparkSeries {
    const ordered = bucketBy(
        points,
        pickGranularity(points.map((point) => point.day)),
        (): Bucket => ({
            uses: 0,
            activeUsers: 0,
            appOpens: 0,
            days: 0
        }),
        (bucket, point) => {
            bucket.uses += point.uses;
            bucket.activeUsers += point.activeUsers;
            bucket.appOpens += point.appOpens;
            bucket.days += 1;
        }
    ).map(({ totals }) => totals);

    return {
        uses: ordered.map((bucket) => bucket.uses),
        activeUsers: ordered.map((bucket) => bucket.activeUsers / bucket.days),
        usesPerUser: ordered.map((bucket) =>
            bucket.activeUsers === 0 ? 0 : bucket.uses / bucket.activeUsers
        ),
        appOpens: ordered.map((bucket) => bucket.appOpens)
    };
}
