import { Program } from "@backend/features/library/program";
import { LineChart, type ChartReferenceLineProps } from "@mantine/charts";
import { type ReactNode } from "react";
import type { DailyUsePoint } from "@backend/features/analytics/contract";
import { LibraryId } from "@backend/features/library/library-id";
import { getLibraryName } from "../../lib/library";
import { getLibraryShade } from "../../theme";
import { MUTED_MARK, PrimaryColor } from "../../lib/style-constants";
import { toChartData, type BucketPoint, type Granularity } from "./series";
import { seasonsBetween } from "@backend/features/analytics/seasons";
import {
    isPercentage,
    type MetricDefinition,
    type TrendPoint
} from "./metrics";
import { formatCount, formatPercent } from "./format";

// Imported here so the styles land in the dashboard's chunk.
import "@mantine/charts/styles.layer.css";

// Keeps the hover panel short enough to fit beside a tile on a laptop.
const DETAIL_HEIGHT = 160;

interface MetricDetailChartProps {
    metric: MetricDefinition;
    trend: TrendPoint[];
    /** Taller when the chart is the page's own, not a hover panel's. */
    h?: number;
    /** Marks kickoffs and championships; omitted in the tile hover panels. */
    programs?: Program[];
}

/** The same numbers as the sparkline, with axes and a tooltip. */
export function MetricDetailChart({
    metric,
    trend,
    h = DETAIL_HEIGHT,
    programs
}: MetricDetailChartProps): ReactNode {
    const percentage = isPercentage(metric);
    return (
        <LineChart
            h={h}
            data={trend}
            dataKey="bucket"
            xAxisProps={{ tickFormatter: toLabel(trend) }}
            curveType="monotone"
            withDots={trend.length <= 45}
            yAxisLabel={metric.detailLabel}
            // A percentage is only comparable against a fixed axis.
            yAxisProps={percentage ? { domain: [0, 100] } : undefined}
            valueFormatter={(value) =>
                percentage ? formatPercent(value) : formatCount(value)
            }
            referenceLines={seasonLines(programs, trend)}
            series={[
                {
                    name: "value",
                    label: metric.detailLabel,
                    color: PrimaryColor.FILLED
                }
            ]}
        />
    );
}

interface LibraryUsesChartProps {
    series: DailyUsePoint[];
    /** Taller when the chart is the page's own, not a hover panel's. */
    h?: number;
    /** Marks kickoffs and championships; omitted in the tile hover panels. */
    programs?: Program[];
    /** Overrides the granularity picked from the span. */
    granularity?: Granularity;
}

/** Inserts split by library — the one trend that is genuinely multi-series. */
export function LibraryUsesChart({
    series,
    h = DETAIL_HEIGHT,
    programs,
    granularity
}: LibraryUsesChartProps): ReactNode {
    const libraryIds = Object.values(LibraryId);
    const data = toChartData(series, libraryIds, granularity);
    return (
        <LineChart
            h={h}
            data={data}
            dataKey="bucket"
            xAxisProps={{ tickFormatter: toLabel(data) }}
            withLegend
            withDots={data.length <= 45}
            curveType="monotone"
            yAxisLabel="Total uses"
            referenceLines={seasonLines(programs, data)}
            series={libraryIds.map((libraryId) => ({
                name: getLibraryName(libraryId),
                color: getLibraryShade(libraryId)
            }))}
        />
    );
}

/** Kickoff on its day; the championship by month, since it moves within it each year. */
function seasonLines(
    programs: Program[] | undefined,
    points: BucketPoint[]
): ChartReferenceLineProps[] {
    if (!programs?.length || points.length === 0) return [];
    const buckets = points.map((point) => point.bucket);
    const first = buckets[0];
    const last = buckets[buckets.length - 1];

    const labels = new Map<string, string[]>();
    // The bucket holding `day`; else, as for a month, the first bucket in its month.
    const mark = (day: string, label: string) => {
        const month = day.slice(0, 7);
        const bucket =
            buckets.findLast(
                (candidate) => candidate <= day && candidate.startsWith(month)
            ) ?? buckets.find((candidate) => candidate.startsWith(month));
        if (bucket === undefined) return;
        const existing = labels.get(bucket) ?? [];
        if (!existing.includes(label)) labels.set(bucket, [...existing, label]);
    };

    for (const program of programs) {
        for (const season of seasonsBetween(program, first, last)) {
            mark(season.from, `${program} kickoff`);
            // Both programs close at the same event, so this deduplicates.
            mark(season.endMonth, "Championship");
        }
    }

    return [...labels.entries()].map(
        ([bucket, names]): ChartReferenceLineProps => ({
            x: bucket,
            color: MUTED_MARK,
            strokeDasharray: "4 4",
            label: names.join(" · "),
            labelPosition: "top"
        })
    );
}

/** Ticks show the label; bands match the raw key the axis is actually keyed on. */
function toLabel(points: BucketPoint[]): (bucket: string) => string {
    const labels = new Map(points.map((point) => [point.bucket, point.label]));
    return (bucket) => labels.get(bucket) ?? bucket;
}
