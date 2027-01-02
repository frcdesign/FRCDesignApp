import { eq, sql } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { insertables, savedParts, users } from "../../db/schema";
import {
    userStats,
    dailyAppOpens,
    dailyAsterUsers,
    dailyConfigurationMetrics,
    dailyFeatureUsers,
    dailyFeatureScriptMetrics,
    dailyFeatureScriptUsers,
    dailyInsertableMetrics,
    dailyInsertableUsers,
    dailyMetrics,
    dailyReportMetrics,
    dailyTargetMetrics,
    dailySourceMetrics,
    dailyUserActivity,
    insertableStats
} from "./schema";
import {
    TEST_LIBRARY_ID,
    TEST_USER_ID,
    TEST_ASSEMBLY_PATH,
    TEST_PART_STUDIO_ID,
    TEST_PART_STUDIO_PATH,
    jsonRequest,
    resetDb,
    seedAssembly,
    seedConfiguration,
    seedSavedPart,
    seedLibrary,
    seedPartStudio,
    seedTestData
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { featureScripts } from "../featurescripts/schema";
import { createApp } from "../../app";
import { AppFeature, EventType, UseSource, UseTarget } from "./usage";
import { LibraryId } from "../library/library-id";
import { SIGNED_OUT_USER_ID } from "./logged-event";
import {
    type AsterUsageOut,
    type DailyUsePoint,
    type FeatureReachOut,
    ReachInterval,
    type FeatureScriptUsageOut,
    type OverviewUsageOut,
    type ReportSummary,
    type UseSourceUsage,
    type LibrarySummaryOut,
    type InsertableReportOut,
    type LibraryHealthCounts,
    type PartUsageOut,
    type AutoAssemblyUsageOut,
    type DistributionsOut
} from "./contract";
import { trackAssemblyCheck, trackAssemblyRun } from "./tracking";
import * as FastenerSets from "../auto-assembly/fastener-set";
import { FASTENER_SET } from "../../../__test_utils__/fastener-set";
import {
    ProblemKind,
    ProblemSeverity,
    RunPartRole
} from "../auto-assembly/contract";
import { type AppContext } from "../../lib/context";
import {
    AssemblySizing,
    type AssemblyRunSummary,
    FlipKind,
    HoleResult,
    PickMethod,
    RunEnd
} from "../auto-assembly/run-summary";
import { MONTH_DAYS } from "./measures";
import { addDays, toDayKey, toReportingDay } from "./day";
import { BuildIssueType } from "../build-checker/issues";
import {
    FeedbackCategory,
    FeedbackSource,
    FeedbackTopic
} from "../feedback/contract";

const db = getDb(env.DB);
const elementId = TEST_PART_STUDIO_PATH.elementId;

/** Services throw, as without a session, which keeps the dashboard public. */
function anonymousGet(path: string) {
    const app = createApp(() => ({
        getOnshapeApi: () => Promise.reject(new Error("no session")),
        getUserId: () => Promise.reject(new Error("no session")),
        getUserName: () => Promise.resolve(undefined),
        getAccount: () => Promise.resolve(undefined),
        getAccessLevel: () => Promise.reject(new Error("no session")),
        // Not a throw: an anonymous caller is simply not authenticated.
        isAuthenticated: () => Promise.resolve(false)
    }));
    return app.request(path, jsonRequest("GET"), env);
}

async function seedMetric(day: string, count: number, type = EventType.INSERT) {
    await db.insert(dailyMetrics).values({
        day,
        libraryId: TEST_LIBRARY_ID,
        type,
        count
    });
}

async function seedOpens(day: string, opens: number, userId = "user-a") {
    await db.insert(dailyAppOpens).values({ day, userId, opens });
}

/** Wide enough to cover every day these tests seed. */
const ALL_TIME = "from=2000-01-01&to=2099-12-31";

interface SeedInsertOptions {
    day?: string;
    element?: string;
    userId?: string;
    /** The values chosen, counted once per insert. */
    configuration?: Record<string, string>;
    /** Where the uses went; left out of the split when absent. */
    target?: UseTarget;
    /** Of the uses, how many were picked from the insert menu's list. */
    listCount?: number;
}

/** The rollups these uses would leave, which is all any endpoint reads. */
async function seedInserts(
    count: number,
    options: SeedInsertOptions = {}
): Promise<void> {
    const {
        day = toDayKey(Date.now()),
        element = elementId,
        userId = "user-a",
        configuration = {},
        target,
        listCount = 0
    } = options;
    await db
        .insert(dailyInsertableMetrics)
        .values({
            day,
            libraryId: TEST_LIBRARY_ID,
            elementId: element,
            targetElementType: target ?? UseTarget.PART_STUDIO,
            count,
            listCount
        })
        .onConflictDoUpdate({
            target: [
                dailyInsertableMetrics.libraryId,
                dailyInsertableMetrics.elementId,
                dailyInsertableMetrics.day,
                dailyInsertableMetrics.targetElementType
            ],
            set: {
                count: sql`${dailyInsertableMetrics.count} + ${count}`,
                listCount: sql`${dailyInsertableMetrics.listCount} + ${listCount}`
            }
        });

    await db
        .insert(dailyInsertableUsers)
        .values({
            day,
            libraryId: TEST_LIBRARY_ID,
            elementId: element,
            userId
        })
        .onConflictDoNothing();

    for (const [parameterId, value] of Object.entries(configuration)) {
        await db
            .insert(dailyConfigurationMetrics)
            .values({
                day,
                libraryId: TEST_LIBRARY_ID,
                elementId: element,
                parameterId,
                value,
                count
            })
            .onConflictDoUpdate({
                target: [
                    dailyConfigurationMetrics.libraryId,
                    dailyConfigurationMetrics.elementId,
                    dailyConfigurationMetrics.parameterId,
                    dailyConfigurationMetrics.value,
                    dailyConfigurationMetrics.instanceKey,
                    dailyConfigurationMetrics.day
                ],
                set: {
                    count: sql`${dailyConfigurationMetrics.count} + ${count}`
                }
            });
    }
}

async function seedInsertableStats(count: number, insertedAt = new Date()) {
    await db.insert(insertableStats).values({
        libraryId: TEST_LIBRARY_ID,
        elementId,
        useCount: count,
        firstUsedAt: insertedAt,
        lastUsedAt: insertedAt
    });
}

/** Every overview route, one per area of the page. */
const OVERVIEW_AREAS = [
    "usage",
    "series",
    "sources",
    "version-manager",
    "featurescripts",
    "feature-reach",
    "health",
    "reports"
];

/** A context stub carrying only what tracking touches. */
function authedContext(userId: string): AppContext {
    return {
        env,
        var: { getUserId: () => Promise.resolve(userId) }
    } as unknown as AppContext;
}

describe("analytics routes", () => {
    beforeEach(async () => {
        await resetDb(db);
    });

    describe("public access", () => {
        it("serves every read endpoint without a session", async () => {
            await seedTestData(db);

            const paths = [
                ...OVERVIEW_AREAS.map(
                    (area) => `/api/analytics/overview/${area}?${ALL_TIME}`
                ),
                `/api/analytics/summary/library/${TEST_LIBRARY_ID}?${ALL_TIME}`,
                `/api/analytics/parts/library/${TEST_LIBRARY_ID}?${ALL_TIME}`,
                `/api/analytics/health/library/${TEST_LIBRARY_ID}?v=0`,
                `/api/analytics/auto-assembly?${ALL_TIME}`,
                `/api/analytics/aster?${ALL_TIME}`,
                `/api/analytics/insertable/library/${TEST_LIBRARY_ID}/element/${elementId}?${ALL_TIME}`
            ];

            for (const path of paths) {
                const res = await anonymousGet(path);
                expect(res.status, path).toBe(200);
            }
        });

        it("rejects an unknown library", async () => {
            const res = await anonymousGet("/api/analytics/parts/library/nope");
            expect(res.status).toBe(400);
        });
    });

    describe("GET /analytics/overview/...", () => {
        it("totals the whole range, and trends only from trendFrom", async () => {
            await seedMetric("2026-01-05", 9);
            await seedMetric("2026-03-01", 4);
            await seedMetric("2026-03-03", 2);

            const res = await anonymousGet(
                "/api/analytics/overview/usage?from=2026-01-01&to=2026-03-03&trendFrom=2026-03-02"
            );
            const body: OverviewUsageOut = await res.json();

            expect(body.totals.uses).toBe(15);
            expect(
                body.metricSeries.map((point) => [point.day, point.uses])
            ).toEqual([
                ["2026-03-02", 0],
                ["2026-03-03", 2]
            ]);
            // Against the two days before the trend, not before the range.
            expect(body.growth.uses).toMatchObject({
                current: 2,
                previous: 4,
                currentFrom: "2026-03-02"
            });
        });

        it("sums the range's totals and counts unique users", async () => {
            await seedMetric("2026-01-01", 5);
            await seedMetric("2026-01-02", 3);
            // The same person opening the app, active in two libraries, and
            // active on two days is still one user.
            await seedOpens("2026-01-02", 7, "user-a");
            await db.insert(dailyUserActivity).values([
                {
                    day: "2026-01-01",
                    libraryId: TEST_LIBRARY_ID,
                    userId: "user-a"
                },
                {
                    day: "2026-01-02",
                    libraryId: TEST_LIBRARY_ID,
                    userId: "user-a"
                },
                {
                    day: "2026-01-01",
                    libraryId: LibraryId.MKCAD,
                    userId: "user-a"
                },
                {
                    day: "2026-01-01",
                    libraryId: TEST_LIBRARY_ID,
                    userId: "user-b"
                }
            ]);

            const res = await anonymousGet(
                `/api/analytics/overview/usage?${ALL_TIME}`
            );
            const body: OverviewUsageOut = await res.json();

            expect(body.totals).toMatchObject({
                uses: 8,
                appOpens: 7,
                uniqueUsers: 2
            });
        });

        it("returns the flag subsets that drive the percentages", async () => {
            await db.insert(dailyMetrics).values({
                day: "2026-03-01",
                libraryId: TEST_LIBRARY_ID,
                type: EventType.INSERT,
                count: 10,
                savedCount: 4,
                fastenCount: 3,
                quickInsertCount: 6,
                fastenableCount: 5,
                preselectedCount: 2,
                autoAssemblyCount: 1
            });
            await db.insert(dailyTargetMetrics).values([
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    targetElementType: UseTarget.ASSEMBLY,
                    count: 5
                },
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    targetElementType: UseTarget.PART_STUDIO,
                    count: 5
                }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/usage?from=2026-03-01&to=2026-03-31"
            );
            const body: OverviewUsageOut = await res.json();

            expect(body.totals).toMatchObject({
                uses: 10,
                savedUses: 4,
                quickInserts: 6,
                fastenableInserts: 5,
                preselectedInserts: 2,
                autoAssemblyInserts: 1,
                targets: {
                    [UseTarget.ASSEMBLY]: 5,
                    [UseTarget.PART_STUDIO]: 5,
                    [UseTarget.DOWNLOAD]: 0,
                    [UseTarget.SOLIDWORKS]: 0,
                    [UseTarget.FUSION]: 0
                }
            });
            expect(body.metricSeries[0]).toEqual({
                day: "2026-03-01",
                uses: 10,
                appOpens: 0,
                activeUsers: 0,
                savedUses: 4,
                targets: {
                    [UseTarget.ASSEMBLY]: 5,
                    [UseTarget.PART_STUDIO]: 5,
                    [UseTarget.DOWNLOAD]: 0,
                    [UseTarget.SOLIDWORKS]: 0,
                    [UseTarget.FUSION]: 0
                }
            });
        });

        it("counts downloads among the uses, and apart in the targets", async () => {
            await db.insert(dailyMetrics).values([
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    type: EventType.INSERT,
                    count: 6,
                    savedCount: 1
                },
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    type: EventType.DOWNLOAD,
                    count: 4,
                    savedCount: 2
                }
            ]);
            await db.insert(dailyTargetMetrics).values([
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    targetElementType: UseTarget.PART_STUDIO,
                    count: 6
                },
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    targetElementType: UseTarget.DOWNLOAD,
                    count: 4
                }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/usage?from=2026-03-01&to=2026-03-31"
            );
            const body: OverviewUsageOut = await res.json();

            expect(body.totals).toMatchObject({
                uses: 10,
                savedUses: 3,
                targets: { [UseTarget.DOWNLOAD]: 4 }
            });
            expect(body.metricSeries[0].uses).toBe(10);
            const series: DailyUsePoint[] = await (
                await anonymousGet(
                    "/api/analytics/overview/series?from=2026-03-01&to=2026-03-31"
                )
            ).json();
            expect(series[0].counts[TEST_LIBRARY_ID]).toBe(10);
        });

        it("counts somebody who only ever opened the app as a user", async () => {
            await seedOpens("2026-06-15", 2, "opener");

            const res = await anonymousGet(
                `/api/analytics/overview/usage?${ALL_TIME}`
            );
            const body: OverviewUsageOut = await res.json();

            expect(body.totals).toMatchObject({
                appOpens: 2,
                uniqueUsers: 1
            });
        });

        it("scopes the totals to the range, not to everything recorded", async () => {
            await seedMetric("2026-01-01", 5);
            await seedMetric("2026-06-15", 3);
            // user_stats is all-time, so a range reads the daily rollup.
            await db.insert(dailyUserActivity).values([
                {
                    day: "2026-01-01",
                    libraryId: TEST_LIBRARY_ID,
                    userId: "user-a"
                },
                {
                    day: "2026-06-15",
                    libraryId: TEST_LIBRARY_ID,
                    userId: "user-b"
                },
                {
                    day: "2026-06-16",
                    libraryId: TEST_LIBRARY_ID,
                    // Same person on two days in range counts once.
                    userId: "user-b"
                }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/usage?from=2026-06-01&to=2026-06-30"
            );
            const body: OverviewUsageOut = await res.json();

            expect(body.totals.uses).toBe(3);
            expect(body.totals.uniqueUsers).toBe(1);
        });

        // The rollup is per library, so counting rows would count this user twice.
        it("counts a user active in two libraries once in the day series", async () => {
            await seedMetric("2026-06-15", 4);
            await db.insert(dailyUserActivity).values([
                {
                    day: "2026-06-15",
                    libraryId: LibraryId.FRC_DESIGN_LIB,
                    userId: "user-a"
                },
                {
                    day: "2026-06-15",
                    libraryId: LibraryId.CONFIG_LIB,
                    userId: "user-a"
                }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/usage?from=2026-06-15&to=2026-06-15"
            );
            const body: OverviewUsageOut = await res.json();

            const day = body.metricSeries.find(
                (point) => point.day === "2026-06-15"
            );
            expect(day?.activeUsers).toBe(1);
        });

        it("fills quiet days in, so an average is per calendar day", async () => {
            // Sparse points would make a mean report the two-day average as the month's.
            await seedMetric("2026-06-15", 2);
            await seedMetric("2026-06-18", 4);

            const res = await anonymousGet(
                "/api/analytics/overview/usage?from=2026-06-01&to=2026-06-20"
            );
            const body: OverviewUsageOut = await res.json();

            // "All time" reaches to 2000, so it clamps to the first recorded day.
            expect(body.metricSeries.map((point) => point.day)).toEqual([
                "2026-06-15",
                "2026-06-16",
                "2026-06-17",
                "2026-06-18",
                "2026-06-19",
                "2026-06-20"
            ]);
            expect(body.metricSeries.map((point) => point.uses)).toEqual([
                2, 0, 0, 4, 0, 0
            ]);
        });

        it("breaks uses down by source, listing unused sources as zero", async () => {
            await db.insert(dailySourceMetrics).values([
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.SEARCH,
                    count: 7,
                    quickInsertCount: 2
                },
                {
                    day: "2026-03-02",
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.SEARCH,
                    count: 3,
                    quickInsertCount: 1
                },
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.SAVED,
                    count: 5,
                    quickInsertCount: 5
                }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/sources?from=2026-03-01&to=2026-03-31"
            );
            const body: UseSourceUsage[] = await res.json();

            const bySource = Object.fromEntries(
                body.map((row) => [row.source, row])
            );
            expect(bySource[UseSource.SEARCH]).toMatchObject({
                count: 10,
                quickInsertCount: 3
            });
            expect(bySource[UseSource.SAVED]).toMatchObject({
                count: 5,
                quickInsertCount: 5
            });
            // So the UI shows every source, including a new one.
            expect(bySource[UseSource.BROWSE]).toMatchObject({ count: 0 });
            expect(bySource[UseSource.GROUP_SEARCH]).toMatchObject({
                count: 0
            });
            expect(bySource[UseSource.RECENTS]).toMatchObject({
                count: 0
            });
            // Only imported history has it, so a range without any leaves it out.
            expect(bySource[UseSource.UNKNOWN]).toBeUndefined();
        });

        it("counts a FeatureScript parts run's uses as Auto Assembly", async () => {
            await db.insert(dailySourceMetrics).values([
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.AUTO_ASSEMBLY,
                    count: 6
                },
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.FEATURESCRIPT_PARTS,
                    count: 4
                }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/sources?from=2026-03-01&to=2026-03-31"
            );
            const body: { source: UseSource; count: number }[] =
                await res.json();

            expect(
                body.filter((row) => row.source === UseSource.AUTO_ASSEMBLY)
            ).toMatchObject([{ count: 10 }]);
            expect(body.map((row) => row.source)).not.toContain(
                UseSource.FEATURESCRIPT_PARTS
            );
        });

        it("lists imported uses with no recorded source when the range has them", async () => {
            await db.insert(dailySourceMetrics).values({
                day: "2026-03-01",
                libraryId: TEST_LIBRARY_ID,
                source: UseSource.UNKNOWN,
                count: 4,
                quickInsertCount: 1
            });

            const res = await anonymousGet(
                "/api/analytics/overview/sources?from=2026-03-01&to=2026-03-31"
            );
            const body: UseSourceUsage[] = await res.json();

            expect(
                body.find((row) => row.source === UseSource.UNKNOWN)
            ).toEqual({
                source: UseSource.UNKNOWN,
                count: 4,
                quickInsertCount: 1
            });
        });

        it("scopes the source breakdown to the range", async () => {
            await db.insert(dailySourceMetrics).values([
                {
                    day: "2026-03-01",
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.SEARCH,
                    count: 7,
                    quickInsertCount: 2
                },
                {
                    day: "2026-09-01",
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.SEARCH,
                    count: 100,
                    quickInsertCount: 50
                }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/sources?from=2026-03-01&to=2026-03-31"
            );
            const body: UseSourceUsage[] = await res.json();

            const search = body.find((row) => row.source === UseSource.SEARCH);
            expect(search).toMatchObject({ count: 7, quickInsertCount: 2 });
        });

        it("limits the series to the requested range", async () => {
            await seedMetric("2026-01-01", 1);
            await seedMetric("2026-06-01", 2);
            await seedMetric("2026-12-01", 4);

            const range = "from=2026-05-01&to=2026-07-01";
            const series: DailyUsePoint[] = await (
                await anonymousGet(`/api/analytics/overview/series?${range}`)
            ).json();
            const body: OverviewUsageOut = await (
                await anonymousGet(`/api/analytics/overview/usage?${range}`)
            ).json();

            expect(series).toHaveLength(62);
            expect(series[0].day).toBe("2026-05-01");
            expect(series.at(-1)?.day).toBe("2026-07-01");
            const withCounts = series.filter(
                (point) => Object.keys(point.counts).length > 0
            );
            expect(withCounts.map((point) => point.day)).toEqual([
                "2026-06-01"
            ]);
            // The totals follow the range, as the series does.
            expect(body.totals.uses).toBe(2);
        });
    });

    describe("GET /analytics/summary/library/:libraryId", () => {
        it("totals over the requested range", async () => {
            await seedMetric("2026-01-01", 1);
            await seedMetric("2026-06-01", 2);

            const res = await anonymousGet(
                `/api/analytics/summary/library/${TEST_LIBRARY_ID}?from=2026-05-01&to=2026-07-01`
            );
            const body: LibrarySummaryOut = await res.json();

            expect(body.totals.uses).toBe(2);
        });
    });

    describe("GET /analytics/overview/feature-reach", () => {
        const seedReach = async () => {
            // 2026-06-01 is a Monday.
            await db.insert(dailyAppOpens).values([
                { day: "2026-06-01", userId: "a", opens: 1 },
                { day: "2026-06-03", userId: "b", opens: 2 },
                { day: "2026-06-09", userId: "c", opens: 1 }
            ]);
            await db.insert(dailyUserActivity).values({
                day: "2026-06-02",
                libraryId: TEST_LIBRARY_ID,
                userId: "a"
            });
            await db.insert(dailyFeatureUsers).values([
                {
                    day: "2026-05-01",
                    feature: AppFeature.SAVED,
                    userId: "a"
                },
                { day: "2026-06-02", feature: AppFeature.SEARCH, userId: "a" },
                { day: "2026-06-04", feature: AppFeature.SEARCH, userId: "a" },
                // Never opened the app that week, and still among its users.
                {
                    day: "2026-06-05",
                    feature: AppFeature.VERSION_MANAGER,
                    userId: "d"
                },
                { day: "2026-06-10", feature: AppFeature.SEARCH, userId: "c" }
            ]);
        };
        const FIRST_USED = {
            [AppFeature.SAVED]: "2026-05-01",
            [AppFeature.SEARCH]: "2026-06-02",
            [AppFeature.VERSION_MANAGER]: "2026-06-05"
        };

        it("counts each week's feature users among everybody active that week, past 90 days", async () => {
            await seedReach();
            // Tracked since well before, so the range isn't clamped under 90 days
            await db
                .insert(dailyAppOpens)
                .values({ day: "2026-01-05", userId: "z", opens: 1 });

            const res = await anonymousGet(
                "/api/analytics/overview/feature-reach?from=2026-03-04&to=2026-06-21"
            );
            const body: FeatureReachOut = await res.json();

            expect(body.interval).toBe(ReachInterval.WEEK);
            // From the Monday of the week the range starts in
            expect(body.buckets[0].start).toBe("2026-03-02");
            // Nobody here has a record, so everybody is existing
            const none = { newActiveUsers: 0, newUsers: {}, newTimes: {} };
            expect(body.buckets.slice(-3)).toEqual([
                {
                    start: "2026-06-01",
                    activeUsers: 3,
                    users: {
                        [AppFeature.SEARCH]: 1,
                        [AppFeature.VERSION_MANAGER]: 1
                    },
                    times: {},
                    ...none
                },
                {
                    start: "2026-06-08",
                    activeUsers: 1,
                    users: { [AppFeature.SEARCH]: 1 },
                    times: {},
                    ...none
                },
                {
                    start: "2026-06-15",
                    activeUsers: 0,
                    users: {},
                    times: {},
                    ...none
                }
            ]);
            expect(body.firstUsed).toEqual(FIRST_USED);
        });

        it("counts each day's within 90 days, only the range's days", async () => {
            await seedReach();

            const res = await anonymousGet(
                "/api/analytics/overview/feature-reach?from=2026-06-03&to=2026-06-21"
            );
            const body: FeatureReachOut = await res.json();

            expect(body.interval).toBe(ReachInterval.DAY);
            expect(body.buckets).toHaveLength(19);
            const on = (day: string) =>
                body.buckets.find((bucket) => bucket.start === day);
            expect(body.buckets[0]).toEqual({
                start: "2026-06-03",
                activeUsers: 1,
                users: {},
                times: {}
            });
            expect(on("2026-06-04")).toEqual({
                start: "2026-06-04",
                activeUsers: 1,
                users: { [AppFeature.SEARCH]: 1 },
                times: {}
            });
            expect(on("2026-06-05")).toEqual({
                start: "2026-06-05",
                activeUsers: 1,
                users: { [AppFeature.VERSION_MANAGER]: 1 },
                times: {}
            });
            expect(on("2026-06-06")).toEqual({
                start: "2026-06-06",
                activeUsers: 0,
                users: {},
                times: {}
            });
            expect(body.firstUsed).toEqual(FIRST_USED);
        });
        it("counts the times a feature was used, a report's from its own rollup", async () => {
            await db
                .insert(dailyAppOpens)
                .values({ day: "2026-05-01", userId: "a", opens: 1 });
            await db.insert(dailyFeatureUsers).values([
                // Uncounted, so search is counted from the day after.
                { day: "2026-06-02", feature: AppFeature.SEARCH, userId: "a" },
                {
                    day: "2026-06-03",
                    feature: AppFeature.SEARCH,
                    userId: "a",
                    times: 3
                },
                {
                    day: "2026-06-04",
                    feature: AppFeature.SEARCH,
                    userId: "b",
                    times: 2
                },
                {
                    day: "2026-06-04",
                    feature: AppFeature.REPORT,
                    userId: "b",
                    times: 1
                }
            ]);
            await db.insert(dailyReportMetrics).values(
                (
                    [
                        ["2026-05-20", FeedbackTopic.APP, 1],
                        ["2026-06-04", FeedbackTopic.APP, 4],
                        ["2026-06-04", FeedbackTopic.MKCAD, 1]
                    ] as const
                ).map(([day, topic, count]) => ({
                    day,
                    topic,
                    category: FeedbackCategory.BUG,
                    source: FeedbackSource.GENERAL,
                    count
                }))
            );

            const res = await anonymousGet(
                "/api/analytics/overview/feature-reach?from=2026-06-01&to=2026-06-07"
            );
            const body: FeatureReachOut = await res.json();

            const on = (day: string) =>
                body.buckets.find((bucket) => bucket.start === day);
            expect(on("2026-06-02")?.times).toEqual({});
            expect(on("2026-06-03")?.times).toEqual({
                [AppFeature.SEARCH]: 3
            });
            expect(on("2026-06-04")?.times).toEqual({
                [AppFeature.SEARCH]: 2,
                [AppFeature.REPORT]: 5
            });
            expect(body.timesSince).toEqual({
                [AppFeature.SEARCH]: "2026-06-03"
            });
            expect(body.firstUsed[AppFeature.REPORT]).toBe("2026-05-20");
        });
    });

    describe("GET /analytics/overview/feature-reach, new users", () => {
        it("splits out those first seen in the four weeks up to each", async () => {
            // The week of 2026-06-01 counts as new anyone first seen from 2026-05-11.
            const opens: [string, string][] = [
                ["2026-01-05", "old"],
                ["2026-06-02", "old"],
                ["2026-05-10", "edge-old"],
                ["2026-06-06", "edge-old"],
                ["2026-05-11", "edge-new"],
                ["2026-06-03", "edge-new"],
                ["2026-06-04", "fresh"]
            ];
            await db
                .insert(dailyAppOpens)
                .values(
                    opens.map(([day, userId]) => ({ day, userId, opens: 1 }))
                );
            await seedLibrary(db);
            await db.insert(users).values(
                [
                    ["old", "2026-01-05"],
                    ["edge-old", "2026-05-10"],
                    ["edge-new", "2026-05-11"],
                    ["fresh", "2026-06-04"]
                ].map(([id, day]) => ({
                    id,
                    createdAt: new Date(`${day}T15:00:00Z`)
                }))
            );
            await db.insert(dailyFeatureUsers).values([
                {
                    day: "2026-06-02",
                    feature: AppFeature.SEARCH,
                    userId: "old",
                    times: 2
                },
                {
                    day: "2026-06-03",
                    feature: AppFeature.SEARCH,
                    userId: "edge-new",
                    times: 3
                }
            ]);

            const weekly = await anonymousGet(
                "/api/analytics/overview/feature-reach?from=2026-03-02&to=2026-06-07"
            );
            const weeks: FeatureReachOut = await weekly.json();

            expect(weeks.interval).toBe(ReachInterval.WEEK);
            expect(weeks.buckets.at(-1)).toEqual({
                start: "2026-06-01",
                activeUsers: 4,
                users: { [AppFeature.SEARCH]: 2 },
                times: { [AppFeature.SEARCH]: 5 },
                newActiveUsers: 2,
                newUsers: { [AppFeature.SEARCH]: 1 },
                newTimes: { [AppFeature.SEARCH]: 3 }
            });

            // A day's window is the four weeks ending with it: 2026-06-03's starts 2026-05-07
            const daily = await anonymousGet(
                "/api/analytics/overview/feature-reach?from=2026-06-01&to=2026-06-07"
            );
            const days: FeatureReachOut = await daily.json();

            expect(days.interval).toBe(ReachInterval.DAY);
            expect(
                days.buckets.find((bucket) => bucket.start === "2026-06-03")
            ).toEqual({
                start: "2026-06-03",
                activeUsers: 1,
                users: { [AppFeature.SEARCH]: 1 },
                times: { [AppFeature.SEARCH]: 3 },
                newActiveUsers: 1,
                newUsers: { [AppFeature.SEARCH]: 1 },
                newTimes: { [AppFeature.SEARCH]: 3 }
            });
        });

        it("doesn't split a day whose window reaches back to when tracking began", async () => {
            await db.insert(dailyAppOpens).values([
                { day: "2026-05-15", userId: "a", opens: 1 },
                { day: "2026-06-02", userId: "a", opens: 1 }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/feature-reach?from=2026-06-01&to=2026-06-07"
            );
            const body: FeatureReachOut = await res.json();

            expect(
                body.buckets.find((bucket) => bucket.start === "2026-06-02")
            ).toEqual({
                start: "2026-06-02",
                activeUsers: 1,
                users: {},
                times: {}
            });
        });
    });

    describe("GET /analytics/overview/featurescripts", () => {
        it("breaks the range's adds down by feature", async () => {
            await db.insert(featureScripts).values(
                ["robotFrame", "robotBelt"].map((featureType) => ({
                    elementId: `e-${featureType}`,
                    sourceDocumentId: "frontend",
                    sourceVersionId: "v-1",
                    sourceElementId: `e-${featureType}`,
                    microversionId: "mv-1",
                    featureType,
                    name: featureType === "robotFrame" ? "Frame" : "Belt",
                    description: ""
                }))
            );
            await db.insert(dailyFeatureScriptMetrics).values([
                { day: "2026-06-01", featureType: "robotFrame", adds: 3 },
                { day: "2026-06-02", featureType: "robotFrame", adds: 2 },
                { day: "2026-06-01", featureType: "robotGone", adds: 1 },
                { day: "2025-01-01", featureType: "robotBelt", adds: 9 }
            ]);
            await db.insert(dailyFeatureScriptUsers).values([
                { day: "2026-06-01", featureType: "robotFrame", userId: "a" },
                { day: "2026-06-02", featureType: "robotFrame", userId: "a" },
                { day: "2026-06-02", featureType: "robotFrame", userId: "b" },
                { day: "2026-06-01", featureType: "robotGone", userId: "a" },
                { day: "2025-01-01", featureType: "robotBelt", userId: "c" }
            ]);

            const res = await anonymousGet(
                "/api/analytics/overview/featurescripts?from=2026-05-01&to=2026-07-01"
            );
            const body: FeatureScriptUsageOut = await res.json();

            expect(body).toEqual({
                adds: 6,
                users: 2,
                features: [
                    {
                        featureType: "robotFrame",
                        name: "Frame",
                        adds: 5,
                        users: 2
                    },
                    { featureType: "robotGone", adds: 1, users: 1 },
                    {
                        featureType: "robotBelt",
                        name: "Belt",
                        adds: 0,
                        users: 0
                    }
                ]
            });
        });
    });

    describe("reports", () => {
        async function seedReports(
            count: number,
            topic: FeedbackTopic,
            options: {
                day?: string;
                category?: FeedbackCategory;
                source?: FeedbackSource;
                element?: string;
            } = {}
        ) {
            await db.insert(dailyReportMetrics).values({
                day: options.day ?? "2026-06-01",
                topic,
                category: options.category ?? FeedbackCategory.BUG,
                source: options.source ?? FeedbackSource.GENERAL,
                elementId: options.element ?? "",
                count
            });
        }

        it("counts every topic's reports in the overview, over the range", async () => {
            await seedReports(2, FeedbackTopic.APP);
            await seedReports(1, FeedbackTopic.MKCAD, {
                category: FeedbackCategory.PART_REQUEST
            });
            await seedReports(5, FeedbackTopic.APP, { day: "2025-01-01" });

            const res = await anonymousGet(
                "/api/analytics/overview/reports?from=2026-05-01&to=2026-07-01"
            );
            const body: ReportSummary = await res.json();

            expect(body.counts).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        topic: FeedbackTopic.APP,
                        category: FeedbackCategory.BUG,
                        count: 2
                    }),
                    expect.objectContaining({
                        topic: FeedbackTopic.MKCAD,
                        count: 1
                    })
                ])
            );
            expect(body.counts).toHaveLength(2);
        });

        it("gives a library its own reports and its most reported parts", async () => {
            await seedPartStudio(db);
            await seedReports(3, FeedbackTopic.FRC_DESIGN_LIB, {
                category: FeedbackCategory.METADATA,
                source: FeedbackSource.PART,
                element: elementId
            });
            await seedReports(1, FeedbackTopic.FRC_DESIGN_LIB, {
                category: FeedbackCategory.METADATA,
                source: FeedbackSource.PART,
                element: "removed-part"
            });
            await seedReports(4, FeedbackTopic.CONFIG_LIB);

            const res = await anonymousGet(
                `/api/analytics/summary/library/${TEST_LIBRARY_ID}?${ALL_TIME}`
            );
            const body: LibrarySummaryOut = await res.json();

            expect(body.reports.counts).toEqual([
                expect.objectContaining({
                    topic: FeedbackTopic.FRC_DESIGN_LIB,
                    count: 4
                })
            ]);
            // A part no longer in the library has nothing to link to.
            expect(body.reportedParts).toEqual([
                {
                    path: TEST_PART_STUDIO_PATH,
                    name: "Test PARTSTUDIO",
                    count: 3
                }
            ]);
        });
    });

    describe("GET /analytics/parts/library/:libraryId", () => {
        function partsUrl(query = `?${ALL_TIME}`) {
            return `/api/analytics/parts/library/${TEST_LIBRARY_ID}${query}`;
        }

        it("counts who has each part saved now, once per user", async () => {
            await seedPartStudio(db);
            await seedSavedPart(db, TEST_PART_STUDIO_ID, "user-a");
            await seedSavedPart(db, TEST_PART_STUDIO_ID, "user-b");
            await seedSavedPart(db, TEST_PART_STUDIO_ID, "user-b", 1);

            const body: PartUsageOut[] = await (
                await anonymousGet(partsUrl())
            ).json();

            expect(body[0].savers).toBe(2);
        });

        it("lists a visible part that has never been inserted", async () => {
            // The picker needs every part, not only the ones with history.
            await seedPartStudio(db);
            await db.update(insertables).set({ isVisible: true });

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body).toHaveLength(1);
            expect(body[0]).toMatchObject({
                name: "Test PARTSTUDIO",
                useCount: 0
            });
            // The whole path, which is what the picker's link opens.
            expect(body[0].path).toMatchObject({
                elementId,
                instanceType: "v"
            });
            expect(body[0].path.documentId).toBeTruthy();
            expect(body[0].path.instanceId).toBeTruthy();
        });

        it("counts only uses inside the window", async () => {
            await seedPartStudio(db);
            await seedInserts(3, { day: "2026-03-01" });
            await seedInserts(7, { day: "2025-03-01" });

            const inWindow = await anonymousGet(
                partsUrl("?from=2026-01-01&to=2026-12-31")
            );
            const allTime = await anonymousGet(partsUrl());

            const windowed: PartUsageOut[] = await inWindow.json();
            const lifetime: PartUsageOut[] = await allTime.json();
            expect(windowed[0].useCount).toBe(3);
            expect(lifetime[0].useCount).toBe(10);
        });

        it("still lists a part that went unused in the window", async () => {
            // Zero means "not used lately", which is worth showing.
            await seedPartStudio(db);
            await seedInserts(4, { day: "2025-03-01" });

            const res = await anonymousGet(
                partsUrl("?from=2026-01-01&to=2026-12-31")
            );
            const body: PartUsageOut[] = await res.json();

            expect(body).toHaveLength(1);
            expect(body[0].useCount).toBe(0);
            expect(body[0].usesPerMonth).toBe(0);
        });

        it("keeps history for a part that is no longer visible", async () => {
            await seedPartStudio(db);
            await seedInserts(9);

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body).toHaveLength(1);
            expect(body[0]).toMatchObject({ useCount: 9 });
            expect(body[0].path.elementId).toBe(elementId);
        });

        it("does not list a part twice", async () => {
            await seedPartStudio(db);
            await db.update(insertables).set({ isVisible: true });
            await seedInserts(3);

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body).toHaveLength(1);
            expect(body[0].useCount).toBe(3);
        });

        it("leaves out a part that is no longer in the library", async () => {
            await seedPartStudio(db);
            await seedInserts(9);
            // The tab was deleted, so nobody could open it.
            await seedInserts(30, { element: "e-gone" });

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body.map((row) => row.path.elementId)).toEqual([elementId]);
            expect(body[0]).toMatchObject({
                name: "Test PARTSTUDIO",
                groupName: "Test Group",
                useCount: 9
            });
        });

        it("ranks by rate, so a long-lived part does not coast on its total", async () => {
            const day = 24 * 3600 * 1000;
            const ago = (days: number) => toDayKey(Date.now() - days * day);
            await seedPartStudio(db);
            await seedAssembly(db);
            await db.update(insertables).set({ isVisible: true });
            // The assembly is the one in active use.
            await db.insert(insertableStats).values([
                {
                    libraryId: TEST_LIBRARY_ID,
                    elementId,
                    useCount: 60,
                    firstUsedAt: new Date(Date.now() - 730 * day),
                    lastUsedAt: new Date()
                },
                {
                    libraryId: TEST_LIBRARY_ID,
                    elementId: TEST_ASSEMBLY_PATH.elementId,
                    useCount: 20,
                    firstUsedAt: new Date(Date.now() - 60 * day),
                    lastUsedAt: new Date()
                }
            ]);
            await seedInserts(60, { day: ago(700) });
            await seedInserts(20, {
                day: ago(30),
                element: TEST_ASSEMBLY_PATH.elementId
            });

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body[0].path.elementId).toBe(TEST_ASSEMBLY_PATH.elementId);
            expect(body[0].usesPerMonth).toBeGreaterThan(body[1].usesPerMonth);
            // The window's total is still reported alongside the rate.
            expect(body.map((row) => row.useCount)).toEqual([20, 60]);
        });

        it("rates a part over its own days, not the whole window", async () => {
            // One part only existed for the last stretch and mustn't be marked down for it.
            const day = 24 * 3600 * 1000;
            const ago = (days: number) => toDayKey(Date.now() - days * day);
            await seedPartStudio(db);
            await seedAssembly(db);
            await db.insert(insertableStats).values([
                {
                    libraryId: TEST_LIBRARY_ID,
                    elementId,
                    useCount: 10,
                    firstUsedAt: new Date(Date.now() - 300 * day),
                    lastUsedAt: new Date()
                },
                {
                    libraryId: TEST_LIBRARY_ID,
                    elementId: TEST_ASSEMBLY_PATH.elementId,
                    useCount: 10,
                    firstUsedAt: new Date(Date.now() - 30 * day),
                    lastUsedAt: new Date()
                }
            ]);
            await seedInserts(10, { day: ago(200) });
            await seedInserts(10, {
                day: ago(20),
                element: TEST_ASSEMBLY_PATH.elementId
            });

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body[0].path.elementId).toBe(TEST_ASSEMBLY_PATH.elementId);
        });

        it("plots recent uses per day, oldest first", async () => {
            await seedPartStudio(db);
            await seedInserts(2, { day: toReportingDay(Date.now()) });

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body[0].recent).toHaveLength(MONTH_DAYS);
            expect(body[0].recent.at(-1)).toBe(2);
            expect(body[0].recent.slice(0, -1)).toEqual(
                Array.from({ length: MONTH_DAYS - 1 }, () => 0)
            );
        });

        it("ends the sparkline yesterday, so today cannot dip it", async () => {
            await seedPartStudio(db);
            await seedInserts(9);

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body[0].recent.at(-1)).toBe(0);
        });

        it("adds up a day's targets in the sparkline and the count", async () => {
            // One row per target, so both must be summed.
            const last = toReportingDay(Date.now());
            await seedPartStudio(db);
            await seedInserts(2, {
                day: last,
                target: UseTarget.PART_STUDIO
            });
            await seedInserts(3, { day: last, target: UseTarget.ASSEMBLY });
            await seedInserts(1, {
                day: addDays(last, -1),
                target: UseTarget.ASSEMBLY
            });

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body[0].useCount).toBe(6);
            expect(body[0].recent.at(-1)).toBe(5);
            expect(body[0].recent.at(-2)).toBe(1);
        });

        it("keeps the sparkline at 30 days whatever the range", async () => {
            await seedPartStudio(db);
            await seedInserts(2);

            const res = await anonymousGet(
                partsUrl("?from=2026-08-01&to=2026-08-07")
            );
            const body: PartUsageOut[] = await res.json();

            expect(body[0].recent).toHaveLength(MONTH_DAYS);
        });

        it("gives a never-used part a flat sparkline", async () => {
            await seedPartStudio(db);

            const res = await anonymousGet(partsUrl());
            const body: PartUsageOut[] = await res.json();

            expect(body[0].recent).toEqual(
                Array.from({ length: MONTH_DAYS }, () => 0)
            );
        });
    });

    describe("saved part totals", () => {
        it("counts saved parts as standing state, not over the range", async () => {
            await seedTestData(db);
            // Deliberately outside any range the dashboard can select.
            await seedMetric("2020-01-01", 1);

            const res = await anonymousGet(
                "/api/analytics/overview/usage?from=2026-01-01&to=2026-01-02"
            );
            const body: OverviewUsageOut = await res.json();

            // seedTestData saves the part studio and the assembly.
            expect(body.totals.savedParts).toBe(2);
        });

        it("leaves out a hidden part's saves", async () => {
            await seedTestData(db);
            await db
                .update(insertables)
                .set({ isVisible: false })
                .where(eq(insertables.id, TEST_PART_STUDIO_ID));

            const res = await anonymousGet(
                "/api/analytics/overview/usage?from=2026-01-01&to=2026-01-02"
            );
            const body: OverviewUsageOut = await res.json();

            expect(body.totals.savedParts).toBe(1);
        });

        it("scopes the count to one library", async () => {
            await seedTestData(db);

            const res = await anonymousGet(
                `/api/analytics/summary/library/${LibraryId.MKCAD}?${ALL_TIME}`
            );
            const body: LibrarySummaryOut = await res.json();

            expect(body.totals.savedParts).toBe(0);
        });
    });

    describe("GET /analytics/auto-assembly", () => {
        const get = async () => {
            const res = await anonymousGet(
                `/api/analytics/auto-assembly?${ALL_TIME}`
            );
            return res.json<AutoAssemblyUsageOut>();
        };
        const run: AssemblyRunSummary = {
            pickMethod: PickMethod.CIRCULAR_EDGES,
            sizing: AssemblySizing.FACE,
            flip: FlipKind.NONE,
            end: RunEnd.FINISHED,
            maxThreadDepth: 0.5,
            holes: { [HoleResult.TAPPED]: 1 },
            warnedHoles: 0,
            stacks: [
                {
                    vendors: {
                        [RunPartRole.SCREW]: "GENERIC",
                        [RunPartRole.NUT]: "GONE"
                    },
                    count: 1
                }
            ],
            inserted: 2,
            fastened: 2,
            replaced: 0
        };

        it("lists every breakdown's keys at zero before any run", async () => {
            const body = await get();

            expect(body.runs).toBe(0);
            expect(Object.values(body.pickMethods)).toHaveLength(
                Object.values(PickMethod).length
            );
            expect(body.holes[HoleResult.TAPPED]).toBe(0);
            expect(body.flips[FlipKind.SCREWS]).toBe(0);
            expect(body.checkProblems[ProblemKind.NO_FIT]).toBe(0);
            expect(body.stacks).toEqual([]);
            expect(body.maxThreadDepths).toEqual([]);
        });

        it("splits the parts put in picked holes from FeatureScript parts", async () => {
            const day = "2026-03-01";
            await db.insert(dailySourceMetrics).values([
                {
                    day,
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.AUTO_ASSEMBLY,
                    count: 6
                },
                {
                    day,
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.FEATURESCRIPT_PARTS,
                    count: 4
                },
                {
                    day,
                    libraryId: TEST_LIBRARY_ID,
                    source: UseSource.SEARCH,
                    count: 9
                }
            ]);

            expect(await get()).toMatchObject({
                pickedInserts: 6,
                declaredInserts: 4
            });
        });

        it("keeps runs with nothing to fasten out of the runs and their breakdowns", async () => {
            vi.spyOn(FastenerSets, "getFastenerSet").mockResolvedValue(
                FASTENER_SET
            );
            await trackAssemblyRun(env, TEST_USER_ID, "assembly-doc", run);
            await trackAssemblyRun(env, TEST_USER_ID, "assembly-doc", {
                ...run,
                pickMethod: PickMethod.EXISTING_SCREWS,
                end: RunEnd.PARTIAL,
                maxThreadDepth: 0.25,
                replaced: 1
            });
            await trackAssemblyRun(env, TEST_USER_ID, "assembly-doc", {
                ...run,
                end: RunEnd.NOTHING_TO_FASTEN,
                holes: { [HoleResult.NO_FIT]: 2 },
                stacks: [],
                inserted: 0,
                fastened: 0
            });

            const body = await get();
            expect(body).toMatchObject({
                runs: 2,
                unreadyRuns: 1,
                partialRuns: 1,
                insertedParts: 4,
                replacedScrews: 1,
                pickMethods: {
                    [PickMethod.CIRCULAR_EDGES]: 1,
                    [PickMethod.EXISTING_SCREWS]: 1
                },
                sizings: { [AssemblySizing.FACE]: 2 },
                flips: { [FlipKind.NONE]: 2 },
                maxThreadDepths: [
                    { value: 0.25, runs: 1 },
                    { value: 0.5, runs: 1 }
                ],
                holes: { [HoleResult.TAPPED]: 2, [HoleResult.NO_FIT]: 2 },
                stacks: [{ vendors: run.stacks[0].vendors, count: 2 }],
                // A vendor the catalog no longer has stands for itself
                vendorNames: { GENERIC: "Generic", GONE: "GONE" }
            });
            expect(body.studios.map((studio) => studio.elementId)).toEqual(
                Object.values(FASTENER_SET.studios).map(
                    (studio) => studio.location.elementId
                )
            );
        });

        it("counts validation errors by kind, and the picks and people with one", async () => {
            const pick = (n: number) => ({
                pick: `assembly|pick-${n}`,
                kind: ProblemKind.NO_FIT,
                severity: ProblemSeverity.ERROR
            });
            await trackAssemblyCheck(
                authedContext(TEST_USER_ID),
                "assembly-doc",
                {
                    problems: [
                        pick(1),
                        pick(2),
                        {
                            pick: "assembly|pick-3",
                            kind: ProblemKind.ALREADY_FASTENED,
                            severity: ProblemSeverity.WARNING
                        }
                    ]
                }
            );
            await trackAssemblyCheck(
                authedContext("someone-else"),
                "assembly-doc",
                {
                    problems: [pick(1)]
                }
            );

            const body = await get();
            expect(body.checkProblems).toMatchObject({
                [ProblemKind.NO_FIT]: 3,
                [ProblemKind.ALREADY_FASTENED]: 1,
                [ProblemKind.STOP_FACE]: 0
            });
            expect(body.errorPicks).toBe(3);
            expect(body.errorUsers).toBe(2);
        });
    });

    describe("GET /analytics/aster", () => {
        it("has every day since Aster was first used, and counts people across them once", async () => {
            const days = ["2026-03-01", "2026-03-02", "2026-03-04"];
            await db.insert(dailyAsterUsers).values([
                ...days.map((day) => ({
                    day,
                    action: EventType.ASTER_OPEN as const,
                    userId: "user-a",
                    times: 2
                })),
                {
                    day: days[0],
                    action: EventType.ASTER_EXAMPLE_OPEN,
                    userId: SIGNED_OUT_USER_ID,
                    times: 5
                }
            ]);
            const res = await anonymousGet(
                "/api/analytics/aster?from=2000-01-01&to=2026-03-04"
            );
            const usage: AsterUsageOut = await res.json();
            expect(usage.people).toBe(1);
            expect(usage.actions[EventType.ASTER_OPEN]).toEqual({
                times: 6,
                people: 1,
                signedOutTimes: 0
            });
            expect(
                usage.series.map(({ people, robotOpens }) => [
                    people,
                    robotOpens
                ])
            ).toEqual([
                [1, 7],
                [1, 2],
                [0, 0],
                [1, 2]
            ]);
        });
    });

    describe("GET /analytics/health/library/:libraryId", () => {
        it("caches publicly and immutably, as the library's other reads do", async () => {
            await seedPartStudio(db);

            const res = await anonymousGet(
                `/api/analytics/health/library/${TEST_LIBRARY_ID}?v=3`
            );

            expect(res.status).toBe(200);
            expect(res.headers.get("Cache-Control")).toBe(
                "public, max-age=31536000, immutable"
            );
        });

        // Or the next version of the counts is unreachable behind the cache.
        it("rejects a request that pins no version", async () => {
            await seedPartStudio(db);

            const res = await anonymousGet(
                `/api/analytics/health/library/${TEST_LIBRARY_ID}`
            );

            expect(res.status).toBe(400);
        });

        it("counts an issue against the item that carries it", async () => {
            await seedPartStudio(db);
            await db.update(insertables).set({
                isVisible: true,
                buildIssues: [{ type: BuildIssueType.THUMBNAIL_FAILED }]
            });

            const res = await anonymousGet(
                `/api/analytics/health/library/${TEST_LIBRARY_ID}?v=0`
            );
            const body: LibraryHealthCounts = await res.json();

            expect(body).toMatchObject({
                groupCount: 1,
                insertableCount: 1,
                errorCount: 1,
                healthyItems: 1
            });
        });

        it("spreads uses and favorites across everybody who used a part", async () => {
            await seedPartStudio(db);
            const seen = new Date();
            const stats = (
                userId: string,
                libraryId: LibraryId,
                useCount: number
            ) =>
                db.insert(userStats).values({
                    userId,
                    libraryId,
                    useCount,
                    firstSeenAt: seen,
                    lastSeenAt: seen
                });
            await stats("user-a", LibraryId.FRC_DESIGN_LIB, 3);
            await stats("user-a", LibraryId.CONFIG_LIB, 4);
            await stats("user-b", LibraryId.FRC_DESIGN_LIB, 1);
            await db
                .insert(users)
                .values({ id: "user-a" })
                .onConflictDoNothing();
            await db.insert(savedParts).values({
                userId: "user-a",
                libraryId: TEST_LIBRARY_ID,
                insertableId: TEST_PART_STUDIO_ID,
                name: "Part"
            });

            const res = await anonymousGet(
                "/api/analytics/overview/distributions"
            );
            const body: DistributionsOut = await res.json();

            expect(body.users).toBe(2);
            // user-a's 7 uses across both libraries, user-b's 1
            expect(body.usesPerUser.bins).toEqual([
                { from: 1, to: 2, count: 1 },
                { from: 2, to: 5, count: 0 },
                { from: 5, to: 10, count: 1 }
            ]);
            expect(body.savedPerUser.bins.map((bin) => bin.count)).toEqual([
                1, 1
            ]);
        });

        it("counts the visible parts by kind on the overview", async () => {
            await seedPartStudio(db);
            await seedAssembly(db);
            await db.update(insertables).set({ isVisible: true });
            await seedPartStudio(db, {
                id: "hidden",
                elementId: "hidden-element",
                isVisible: false
            });

            const res = await anonymousGet("/api/analytics/overview/health");
            const body: LibraryHealthCounts = await res.json();

            expect(body).toMatchObject({
                insertableCount: 2,
                partStudioCount: 1,
                assemblyCount: 1
            });
        });

        it("returns a clean report for a library with no issues", async () => {
            await seedPartStudio(db);
            await db.update(insertables).set({ isVisible: true });

            const res = await anonymousGet(
                `/api/analytics/health/library/${TEST_LIBRARY_ID}?v=0`
            );
            const body: LibraryHealthCounts = await res.json();

            expect(body.errorCount).toBe(0);
            expect(body.warningCount).toBe(0);
            expect(body.healthyItems).toBe(2);
        });
    });

    describe("GET /analytics/insertable/...", () => {
        it("reports usage, unique users and the configuration breakdown", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            await seedInserts(2, { configuration: { boolean: "false" } });
            await seedInserts(1, {
                userId: "user-b",
                configuration: { boolean: "false" }
            });

            const res = await anonymousGet(
                `/api/analytics/insertable/library/${TEST_LIBRARY_ID}/element/${elementId}?${ALL_TIME}`
            );
            const body: InsertableReportOut = await res.json();

            expect(body).toMatchObject({
                name: "Test PARTSTUDIO",
                useCount: 3,
                uniqueUsers: 2
            });

            const parameter = body.parameters[0];
            expect(parameter.parameterId).toBe("boolean");
            expect(parameter.defaultValue).toBe("true");
        });

        it("returns empty counts for a part with no history", async () => {
            await seedPartStudio(db);

            const res = await anonymousGet(
                `/api/analytics/insertable/library/${TEST_LIBRARY_ID}/element/${elementId}?${ALL_TIME}`
            );
            const body: InsertableReportOut = await res.json();

            expect(body.useCount).toBe(0);
            expect(body.parameters).toEqual([]);
        });

        it("counts only the uses the window covers", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            await seedInserts(2, {
                day: "2026-03-01",
                configuration: { boolean: "false" }
            });

            const res = await anonymousGet(
                `/api/analytics/insertable/library/${TEST_LIBRARY_ID}/element/${elementId}?from=2026-04-01&to=2026-04-30`
            );
            const body: InsertableReportOut = await res.json();

            expect(body.useCount).toBe(0);
            // The parameter is still listed; nothing was recorded against it.
            expect(body.parameters[0].total).toBe(0);
        });

        it("counts how many users have the part saved", async () => {
            await seedPartStudio(db);
            await seedSavedPart(db, TEST_PART_STUDIO_ID, "user-a");
            await seedSavedPart(db, TEST_PART_STUDIO_ID, "user-b");

            const res = await anonymousGet(
                `/api/analytics/insertable/library/${TEST_LIBRARY_ID}/element/${elementId}?${ALL_TIME}`
            );
            const body: InsertableReportOut = await res.json();

            expect(body.savers).toBe(2);
        });

        it("splits uses by where they went", async () => {
            await seedPartStudio(db);
            await seedInserts(3, { target: UseTarget.PART_STUDIO });
            await seedInserts(1, { target: UseTarget.ASSEMBLY });

            const res = await anonymousGet(
                `/api/analytics/insertable/library/${TEST_LIBRARY_ID}/element/${elementId}?${ALL_TIME}`
            );
            const body: InsertableReportOut = await res.json();

            expect(body.targets).toEqual({
                [UseTarget.PART_STUDIO]: 3,
                [UseTarget.ASSEMBLY]: 1,
                [UseTarget.DOWNLOAD]: 0,
                [UseTarget.SOLIDWORKS]: 0,
                [UseTarget.FUSION]: 0
            });
        });

        it("counts the uses picked from the insert menu's list, whatever their target", async () => {
            await seedPartStudio(db);
            await seedInserts(3, { target: UseTarget.ASSEMBLY, listCount: 2 });
            await seedInserts(1, { target: UseTarget.DOWNLOAD, listCount: 1 });

            const res = await anonymousGet(
                `/api/analytics/insertable/library/${TEST_LIBRARY_ID}/element/${elementId}?${ALL_TIME}`
            );
            const body: InsertableReportOut = await res.json();

            expect(body.listUses).toBe(3);
            // A part modeled by hand offers no list.
            expect(body.isGenerated).toBe(false);
        });

        it("rates uses over the span the part has been in use", async () => {
            await seedPartStudio(db);
            await seedInsertableStats(
                0,
                new Date(Date.now() - 90 * 24 * 3600 * 1000)
            );
            await seedInserts(12);

            const res = await anonymousGet(
                `/api/analytics/insertable/library/${TEST_LIBRARY_ID}/element/${elementId}?${ALL_TIME}`
            );
            const body: InsertableReportOut = await res.json();

            // Twelve uses over the 90 days since its first, not over a month.
            expect(body.useCount).toBe(12);
            expect(body.usesPerMonth).toBe(4);
        });
    });
});
