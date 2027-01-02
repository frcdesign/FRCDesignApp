import { getDistributions } from "./distribution-queries";
import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import { CachePolicy, cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import { getLibraryParam, libraryRoute } from "../../lib/route-params";
import { validate } from "../../lib/validate";
import { getDb } from "../../db/client";
import type {
    AsterUsageOut,
    AutoAssemblyUsageOut,
    DailyUsePoint,
    FeatureReachOut,
    FeatureScriptUsageOut,
    InsertableReportOut,
    LibraryHealthCounts,
    DistributionsOut,
    OverviewUsageOut,
    LibrarySummaryOut,
    PartUsageOut,
    ReportSummary,
    UseSourceUsage,
    VersionManagerTotals
} from "./contract";
import { usesPerMonth } from "./measures";
import { getGrowthFor } from "./growth";
import { toElementPath } from "../../lib/onshape/path";
import { getHealthCounts } from "./health";
import { buildParameterUsage } from "./parameter-usage";
import {
    countPartSavers,
    countPartUsers,
    getConfigurationCounts,
    getPartInsertable,
    getPartParameters,
    getPartRows,
    getPartSparklines,
    getPartStats,
    getWindowedUseCounts,
    sumPartTargets,
    toWindowedPart
} from "./part-queries";
import {
    getMetricSeries,
    getSeries,
    getSources,
    getTotals,
    getVersionManagerTotals,
    toTargets
} from "./metric-queries";
import { getReportedParts, getReportSummary } from "./report-queries";
import { getFeatureScriptUsage } from "./featurescript-queries";
import { getAutoAssemblyUsage } from "./assembly-queries";
import { getAsterUsage } from "./aster-queries";
import { getFeatureReach } from "./feature-reach";
import { libraryTopic } from "../feedback/contract";
import {
    clampRange,
    getTrackingSince,
    rangeQuery,
    trendRangeQuery
} from "./range";

export const analyticsRoutes = getApp();

/** Public: never call `getUserId()` or `getOnshapeApi()`, and return only aggregates. */

// The overview is one route per area, so each section loads on its own.

/** GET /api/analytics/overview/usage */
analyticsRoutes.get(
    "/analytics/overview/usage",
    validate("query", trendRangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const { trendFrom, ...requested } = c.req.valid("query");
        const trackingSince = await getTrackingSince(db);
        // Series are densified, so they need the clamped range.
        const range = clampRange(requested, trackingSince);
        const trend = { from: trendFrom ?? requested.from, to: requested.to };

        const [totals, metricSeries, growth] = await Promise.all([
            getTotals(db, undefined, range),
            getMetricSeries(db, clampRange(trend, trackingSince)),
            getGrowthFor(db, trend, trackingSince)
        ]);
        return c.json({
            totals,
            metricSeries,
            growth,
            ...requested
        } satisfies OverviewUsageOut);
    }
);

/** GET /api/analytics/overview/series */
analyticsRoutes.get(
    "/analytics/overview/series",
    validate("query", rangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const range = clampRange(
            c.req.valid("query"),
            await getTrackingSince(db)
        );
        return c.json((await getSeries(db, range)) satisfies DailyUsePoint[]);
    }
);

/** GET /api/analytics/overview/sources */
analyticsRoutes.get(
    "/analytics/overview/sources",
    validate("query", rangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const sources = await getSources(db, c.req.valid("query"));
        return c.json(sources satisfies UseSourceUsage[]);
    }
);

/** GET /api/analytics/overview/version-manager */
analyticsRoutes.get(
    "/analytics/overview/version-manager",
    validate("query", rangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const totals = await getVersionManagerTotals(db, c.req.valid("query"));
        return c.json(totals satisfies VersionManagerTotals);
    }
);

/** GET /api/analytics/overview/featurescripts */
analyticsRoutes.get(
    "/analytics/overview/featurescripts",
    validate("query", rangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const usage = await getFeatureScriptUsage(db, c.req.valid("query"));
        return c.json(usage satisfies FeatureScriptUsageOut);
    }
);

/** GET /api/analytics/auto-assembly */
analyticsRoutes.get(
    "/analytics/auto-assembly",
    validate("query", rangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const usage = await getAutoAssemblyUsage(db, c.req.valid("query"));
        return c.json(usage satisfies AutoAssemblyUsageOut);
    }
);

/** GET /api/analytics/aster */
analyticsRoutes.get(
    "/analytics/aster",
    validate("query", rangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const usage = await getAsterUsage(db, c.req.valid("query"));
        return c.json(usage satisfies AsterUsageOut);
    }
);

/** GET /api/analytics/overview/feature-reach */
analyticsRoutes.get(
    "/analytics/overview/feature-reach",
    validate("query", rangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const trackingSince = await getTrackingSince(db);
        // Weeks are densified, so they need the clamped range.
        const range = clampRange(c.req.valid("query"), trackingSince);
        const reach = await getFeatureReach(db, range, trackingSince);
        return c.json(reach satisfies FeatureReachOut);
    }
);

/** GET /api/analytics/overview/distributions — all time. */
analyticsRoutes.get("/analytics/overview/distributions", async (c) => {
    const db = getDb(c.env.DB);
    return c.json((await getDistributions(db)) satisfies DistributionsOut);
});

/** GET /api/analytics/overview/health — every library's together, standing now. */
analyticsRoutes.get("/analytics/overview/health", async (c) => {
    const db = getDb(c.env.DB);
    return c.json((await getHealthCounts(db)) satisfies LibraryHealthCounts);
});

/** GET /api/analytics/overview/reports */
analyticsRoutes.get(
    "/analytics/overview/reports",
    validate("query", rangeQuery),
    async (c) => {
        const db = getDb(c.env.DB);
        const reports = await getReportSummary(db, c.req.valid("query"));
        return c.json(reports satisfies ReportSummary);
    }
);

/** GET /api/analytics/summary/library/:libraryId */
analyticsRoutes.get(
    "/analytics/summary" + libraryRoute(),
    validate("query", rangeQuery),
    async (c) => {
        const libraryId = getLibraryParam(c);
        const db = getDb(c.env.DB);
        const requested = c.req.valid("query");
        const trackingSince = await getTrackingSince(db);
        const range = clampRange(requested, trackingSince);

        const [totals, metricSeries, growth, reports, reportedParts] =
            await Promise.all([
                getTotals(db, libraryId, range),
                getMetricSeries(db, range, libraryId),
                getGrowthFor(db, requested, trackingSince, libraryId),
                getReportSummary(db, requested, libraryTopic(libraryId)),
                getReportedParts(db, libraryId, requested)
            ]);

        const out: LibrarySummaryOut = {
            totals,
            metricSeries,
            growth,
            reports,
            reportedParts,
            ...requested
        };
        return c.json(out);
    }
);

/** GET /api/analytics/health/library/:libraryId?v=:cacheVersion */
analyticsRoutes.get(
    "/analytics/health" + libraryRoute(),
    // Public cache: the answer is the same for everyone.
    cacheMiddleware(CachePolicy.PUBLIC_CACHE),
    async (c) => {
        const libraryId = getLibraryParam(c);
        const db = getDb(c.env.DB);
        return c.json(await getHealthCounts(db, libraryId));
    }
);

/** GET /api/analytics/parts/library/:libraryId */
analyticsRoutes.get(
    "/analytics/parts" + libraryRoute(),
    validate("query", rangeQuery),
    async (c) => {
        const libraryId = getLibraryParam(c);
        const db = getDb(c.env.DB);
        const range = c.req.valid("query");

        const [rows, series, windowed] = await Promise.all([
            getPartRows(db, libraryId),
            getPartSparklines(db, libraryId),
            getWindowedUseCounts(db, libraryId, range)
        ]);

        const out: PartUsageOut[] = rows
            .map((row) => toWindowedPart(row, windowed, series, range))
            // Most used first; unused parts fall to the bottom in name order.
            .sort(
                (a, b) =>
                    b.usesPerMonth - a.usesPerMonth ||
                    a.name.localeCompare(b.name)
            );
        return c.json(out);
    }
);

/** GET /api/analytics/insertable/library/:libraryId/element/:elementId */
analyticsRoutes.get(
    "/analytics/insertable" + libraryRoute() + "/element/:elementId",
    validate("query", rangeQuery),
    async (c) => {
        const libraryId = getLibraryParam(c);
        const elementId = c.req.param("elementId")!;
        const db = getDb(c.env.DB);
        const range = c.req.valid("query");

        const [
            stats,
            insertable,
            valueRows,
            uniqueUsers,
            targetRows,
            saverCount
        ] = await Promise.all([
            getPartStats(db, libraryId, elementId),
            getPartInsertable(db, libraryId, elementId),
            getConfigurationCounts(db, libraryId, range, elementId),
            countPartUsers(db, libraryId, elementId, range),
            sumPartTargets(db, libraryId, elementId, range),
            countPartSavers(db, libraryId, elementId)
        ]);

        const targets = toTargets(targetRows);
        const useCount = Object.values(targets).reduce(
            (total, count) => total + count,
            0
        );
        // Over the days the part existed in the window, as the parts table rates it.
        const windowStart = Date.parse(`${range.from}T00:00:00Z`);
        const windowEnd = Math.min(
            Date.now(),
            Date.parse(`${range.to}T23:59:59Z`)
        );
        const firstUsed = Math.max(
            stats?.firstUsedAt?.getTime() ?? windowStart,
            windowStart
        );

        // Its name, path and parameters all come from the row.
        if (!insertable) {
            throw internalError("Insertable not found", HttpStatus.NOT_FOUND);
        }

        const parameters = await getPartParameters(db, insertable.id);

        const out: InsertableReportOut = {
            name: insertable.name,
            path: toElementPath({ ...insertable, elementId }),
            useCount,
            usesPerMonth: usesPerMonth(
                useCount,
                useCount === 0 ? undefined : firstUsed,
                windowEnd
            ),
            uniqueUsers: uniqueUsers?.value ?? 0,
            savers: saverCount?.value ?? 0,
            targets,
            isGenerated: insertable.partSet !== null,
            listUses: targetRows.reduce(
                (total, row) => total + Number(row.listTotal ?? 0),
                0
            ),
            parameters: buildParameterUsage(parameters, valueRows)
        };
        return c.json(out);
    }
);
