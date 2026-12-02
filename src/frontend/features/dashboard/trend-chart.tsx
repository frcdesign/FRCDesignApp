import { LineChart, type ChartReferenceLineProps } from "@mantine/charts";
import { type ReactNode } from "react";
import {
    type DailyUsePoint,
    TEAM_LIBRARIES_SERIES,
    type UseSeriesKey,
    USE_SERIES_KEYS
} from "@backend/features/analytics/contract";
import { getLibraryColor, toShade } from "../../theme";
import { MUTED_MARK, PrimaryColor } from "../../lib/style-constants";
import {
    getUseSeriesName,
    toChartData,
    type BucketPoint,
    type Granularity
} from "./series";
import { Program, seasonsBetween } from "@backend/features/analytics/seasons";
import {
    isPercentage,
    type MetricDefinition,
    type TrendPoint
} from "./metrics";
import { formatCount, formatPercent } from "./format";

// Imported here so the styles land in the dashboard's chunk.
import "@mantine/charts/styles.layer.css";

// Team libraries share FRCDesignLib's green, so their line needs its own.
const TEAM_LIBRARIES_CHART_COLOR = "teal";

function getUseSeriesColor(key: UseSeriesKey): string {
    return key === TEAM_LIBRARIES_SERIES
        ? TEAM_LIBRARIES_CHART_COLOR
        : getLibraryColor(key);
}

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
    const data = toChartData(series, USE_SERIES_KEYS, granularity);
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
            series={USE_SERIES_KEYS.map((key) => ({
                name: getUseSeriesName(key),
                color: toShade(getUseSeriesColor(key))
            }))}
        />
    );
}

/** By month, since the championship moves within its month each year. */
function seasonLines(
    programs: Program[] | undefined,
    points: BucketPoint[]
): ChartReferenceLineProps[] {
    if (!programs?.length || points.length === 0) return [];
    const buckets = points.map((point) => point.bucket);
    const first = buckets[0];
    const last = buckets[buckets.length - 1];

    const labels = new Map<string, string[]>();
    const mark = (month: string, label: string) => {
        const bucket = buckets.find((candidate) => candidate.startsWith(month));
        if (bucket === undefined) return;
        const existing = labels.get(bucket) ?? [];
        if (!existing.includes(label)) labels.set(bucket, [...existing, label]);
    };

    for (const program of programs) {
        for (const season of seasonsBetween(program, first, last)) {
            mark(season.startMonth, `${program} kickoff`);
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
