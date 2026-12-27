import { and, eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configurations } from "../../db/schema";
import {
    dailyAppOpens,
    dailyAssemblyCheckProblems,
    dailyAssemblyHoleMetrics,
    dailyAssemblyOptionMetrics,
    dailyAssemblyRunMetrics,
    dailyAssemblyStackMetrics,
    dailyConfigurationMetrics,
    dailyVersionMetrics,
    dailyInsertableMetrics,
    dailyInsertableUsers,
    dailyMetrics,
    dailySourceMetrics,
    dailyTargetMetrics,
    dailyUserActivity,
    insertableStats,
    userStats
} from "./schema";
import {
    loggedEvents,
    TEST_LIBRARY_ID,
    TEST_PART_STUDIO_ID,
    TEST_PART_STUDIO_PATH,
    TEST_USER_ID,
    resetDb,
    seedConfiguration,
    seedPartStudio
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { type AppContext } from "../../lib/context";
import {
    trackAppOpen,
    trackDownload,
    trackInsert,
    trackAssemblyCheck,
    trackAssemblyRun,
    trackVersionRun,
    type InsertEvent,
    type UseEvent
} from "./tracking";
import { toDayKey } from "./day";
import {
    ProblemKind,
    ProblemSeverity,
    RunPartRole
} from "../auto-assembly/contract";
import {
    AssemblyOption,
    AssemblySizing,
    type AssemblyRunSummary,
    FlipKind,
    HoleResult,
    PickMethod,
    RunEnd
} from "../auto-assembly/run-summary";
import * as eventLog from "./event-log";
import { toLogRecord } from "./event-log";
import { EVENT_SCHEMA_VERSION, EventType, UseSource, UseTarget } from "./usage";
import {
    boolParam,
    enumParam,
    quantityParam
} from "../../../__test_utils__/configuration-fixtures";
import {
    VisibilityType,
    type ConfigurationParameter
} from "../configurations/contract";
import { toSelection } from "../configurations/selection";
import { ElementType } from "../../lib/onshape/element-type";
import {
    PushScopeKind,
    toWorkspacePath,
    VersionJobKind,
    VersionJobState,
    VersionTaskAction,
    VersionTaskState,
    type VersionJobStatus
} from "../version-manager/contract";

const db = getDb(env.DB);

/** Silences an expected console.error without an empty arrow. */
function noop(): void {
    return;
}
const elementId = TEST_PART_STUDIO_PATH.elementId;

/** A context stub carrying only what the tracking functions touch. */
function fakeContext(userId = TEST_USER_ID): AppContext {
    return {
        env,
        var: { getUserId: () => Promise.resolve(userId) }
    } as unknown as AppContext;
}

/** An insert of an unconfigurable part. */
function insertEvent(overrides: Partial<InsertEvent> = {}): InsertEvent {
    return {
        targetDocumentId: "doc-target",
        libraryId: TEST_LIBRARY_ID,
        path: TEST_PART_STUDIO_PATH,
        insertableId: TEST_PART_STUDIO_ID,
        targetElementType: ElementType.PART_STUDIO,
        selection: undefined,
        parameters: [],
        isSaved: false,
        fromList: false,
        isQuickInsert: false,
        source: UseSource.BROWSE,
        fasten: false,
        fastenable: false,
        preselected: false,
        atInsertLocation: false,
        ...overrides
    };
}

/** An enum, a length and a parameter only shown for the "large" size. */
const SIZE_PARAMETERS: ConfigurationParameter[] = [
    enumParam("size", ["small", "large"]),
    quantityParam("length"),
    {
        ...boolParam("reinforced"),
        condition: {
            type: VisibilityType.EQUAL,
            id: "size",
            value: "large"
        }
    }
];

/** Whole, as the insert routes hand it over. */
function configuredEvent(
    values: Record<string, string>,
    overrides: Partial<InsertEvent> = {}
): InsertEvent {
    return insertEvent({
        selection: toSelection(values, SIZE_PARAMETERS),
        parameters: SIZE_PARAMETERS,
        ...overrides
    });
}

async function seedSizeConfiguration() {
    await seedConfiguration(db);
    await db.update(configurations).set({ parameters: SIZE_PARAMETERS });
}

afterEach(() => vi.restoreAllMocks());

describe("tracking", () => {
    beforeEach(async () => {
        await resetDb(db);
        await seedPartStudio(db);
    });

    describe("trackInsert", () => {
        it("writes a raw event and seeds every rollup", async () => {
            await seedSizeConfiguration();
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "large" })
            );

            const event = loggedEvents()[0];
            expect(event).toMatchObject({
                type: "insert",
                libraryId: TEST_LIBRARY_ID,
                userId: TEST_USER_ID,
                schemaVersion: EVENT_SCHEMA_VERSION,
                ...TEST_PART_STUDIO_PATH,
                selection: { size: "large" }
            });
            expect(event?.day).toBe(toDayKey(Date.now()));

            const stats = await db.select().from(insertableStats).get();
            expect(stats?.useCount).toBe(1);

            const daily = await db.select().from(dailyMetrics).get();
            expect(daily?.count).toBe(1);

            const user = await db.select().from(userStats).get();
            expect(user?.useCount).toBe(1);
        });

        it("increments the rollups rather than duplicating rows", async () => {
            await seedSizeConfiguration();
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "large" })
            );
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "large" })
            );
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "small" })
            );

            const stats = await db.select().from(insertableStats).all();
            expect(stats).toHaveLength(1);
            expect(stats[0].useCount).toBe(3);

            const daily = await db.select().from(dailyMetrics).all();
            expect(daily).toHaveLength(1);
            expect(daily[0].count).toBe(3);

            const users = await db.select().from(userStats).all();
            expect(users).toHaveLength(1);
            expect(users[0].useCount).toBe(3);

            expect(loggedEvents()).toHaveLength(3);
        });

        it("rolls the part's own day up, split by the tab it landed in", async () => {
            await trackInsert(fakeContext(), insertEvent());
            await trackInsert(
                fakeContext(),
                insertEvent({
                    targetElementType: ElementType.ASSEMBLY
                })
            );

            const daily = await db.select().from(dailyInsertableMetrics).all();
            expect(daily).toHaveLength(2);
            expect(
                Object.fromEntries(
                    daily.map((row) => [row.targetElementType, row.count])
                )
            ).toEqual({
                [ElementType.PART_STUDIO]: 1,
                [ElementType.ASSEMBLY]: 1
            });
        });

        it("records a part's user once a day, however often they insert it", async () => {
            await trackInsert(fakeContext(), insertEvent());
            await trackInsert(fakeContext(), insertEvent());
            await trackInsert(fakeContext("someone-else"), insertEvent());

            const rows = await db.select().from(dailyInsertableUsers).all();
            expect(rows).toHaveLength(2);
            expect(rows.map((row) => row.elementId)).toEqual([
                elementId,
                elementId
            ]);
        });

        it("counts each configuration value separately", async () => {
            await seedSizeConfiguration();
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "large" })
            );
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "large" })
            );
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "small" })
            );

            const values = await db
                .select()
                .from(dailyConfigurationMetrics)
                .where(
                    and(
                        eq(
                            dailyConfigurationMetrics.libraryId,
                            TEST_LIBRARY_ID
                        ),
                        eq(dailyConfigurationMetrics.elementId, elementId),
                        eq(dailyConfigurationMetrics.parameterId, "size")
                    )
                )
                .all();

            const counts = Object.fromEntries(
                values.map((row) => [row.value, row.count])
            );
            expect(counts).toEqual({ large: 2, small: 1 });
        });

        it("counts one value however the user spelled it", async () => {
            await seedSizeConfiguration();
            for (const length of ["1in", "1 in", "25.4 mm", "(0.5 + 0.5) in"]) {
                await trackInsert(fakeContext(), configuredEvent({ length }));
            }

            const values = await db
                .select()
                .from(dailyConfigurationMetrics)
                .where(eq(dailyConfigurationMetrics.parameterId, "length"))
                .all();

            expect(values).toHaveLength(1);
            expect(values[0]).toMatchObject({ value: "0.0254 m", count: 4 });
        });

        it("leaves out a parameter the selection hides", async () => {
            await seedSizeConfiguration();
            // "reinforced" is hidden for small, so it isn't applied.
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "small", reinforced: "true" })
            );
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "large", reinforced: "true" })
            );

            const values = await db
                .select()
                .from(dailyConfigurationMetrics)
                .where(eq(dailyConfigurationMetrics.parameterId, "reinforced"))
                .all();

            expect(values).toHaveLength(1);
            expect(values[0]).toMatchObject({ value: "true", count: 1 });
        });

        it("ignores a value for a parameter the part does not declare", async () => {
            await seedSizeConfiguration();
            await trackInsert(
                fakeContext(),
                configuredEvent({ size: "large", removedLongAgo: "1" })
            );

            const values = await db
                .select()
                .from(dailyConfigurationMetrics)
                .all();
            // Every declared parameter the selection applies, and nothing else.
            expect(values.map((row) => row.parameterId).sort()).toEqual([
                "length",
                "reinforced",
                "size"
            ]);
        });

        // A quick insert chooses nothing, but every parameter's default applies.
        it("counts the defaults of a selection nobody touched", async () => {
            await seedSizeConfiguration();

            await trackInsert(fakeContext(), configuredEvent({}));

            const values = await db
                .select()
                .from(dailyConfigurationMetrics)
                .all();
            expect(
                Object.fromEntries(
                    values.map((row) => [row.parameterId, row.value])
                )
            ).toEqual({ size: "small", length: "0.0254 m" });
        });

        it("counts the flag subsets against the day's uses", async () => {
            await trackInsert(
                fakeContext(),
                insertEvent({ isSaved: true, fasten: true })
            );
            await trackInsert(
                fakeContext(),
                insertEvent({
                    isSaved: true,
                    isQuickInsert: true
                })
            );
            await trackInsert(fakeContext(), insertEvent());

            const daily = await db.select().from(dailyMetrics).get();
            expect(daily).toMatchObject({
                count: 3,
                savedCount: 2,
                fastenCount: 1,
                quickInsertCount: 1
            });
        });

        it("counts how a fastenable part was placed, of its inserts into an assembly", async () => {
            const assembly = { targetElementType: ElementType.ASSEMBLY };
            await trackInsert(
                fakeContext(),
                insertEvent({ ...assembly, fastenable: true })
            );
            await trackInsert(
                fakeContext(),
                insertEvent({
                    ...assembly,
                    fastenable: true,
                    fasten: true,
                    preselected: true
                })
            );
            await trackInsert(
                fakeContext(),
                insertEvent({
                    ...assembly,
                    fastenable: true,
                    fasten: true,
                    source: UseSource.AUTO_ASSEMBLY
                })
            );
            // A derive can't fasten, so it isn't a fastenable insert
            await trackInsert(fakeContext(), insertEvent({ fastenable: true }));

            const daily = await db.select().from(dailyMetrics).get();
            expect(daily).toMatchObject({
                count: 4,
                fastenableCount: 3,
                preselectedCount: 1,
                autoAssemblyCount: 1
            });
        });

        it("records an insert per instance placed", async () => {
            await trackInsert(
                fakeContext(),
                insertEvent({
                    targetElementType: ElementType.ASSEMBLY,
                    fastenable: true,
                    fasten: true,
                    preselected: true
                }),
                3
            );

            expect(loggedEvents()).toHaveLength(3);
            expect(await db.select().from(dailyMetrics).get()).toMatchObject({
                count: 3,
                preselectedCount: 3
            });
            expect(await db.select().from(insertableStats).get()).toMatchObject(
                { useCount: 3 }
            );
        });

        it("counts targets by type, giving fasten its denominator", async () => {
            await trackInsert(
                fakeContext(),
                insertEvent({
                    targetElementType: ElementType.ASSEMBLY,
                    fasten: true
                })
            );
            await trackInsert(
                fakeContext(),
                insertEvent({
                    targetElementType: ElementType.ASSEMBLY
                })
            );
            // Part-studio inserts can't fasten, so they mustn't dilute the denominator.
            await trackInsert(
                fakeContext(),
                insertEvent({
                    targetElementType: ElementType.PART_STUDIO
                })
            );

            const daily = await db.select().from(dailyMetrics).get();
            expect(daily).toMatchObject({ count: 3, fastenCount: 1 });

            const targets = await db.select().from(dailyTargetMetrics).all();
            expect(
                Object.fromEntries(
                    targets.map((row) => [row.targetElementType, row.count])
                )
            ).toEqual({
                [ElementType.ASSEMBLY]: 2,
                [ElementType.PART_STUDIO]: 1
            });
        });

        it("splits uses by source, tracking quick insert within each", async () => {
            await trackInsert(
                fakeContext(),
                insertEvent({ source: UseSource.SEARCH })
            );
            await trackInsert(
                fakeContext(),
                insertEvent({
                    source: UseSource.SEARCH,
                    isQuickInsert: true
                })
            );
            await trackInsert(
                fakeContext(),
                insertEvent({ source: UseSource.SAVED })
            );

            const rows = await db.select().from(dailySourceMetrics).all();
            const bySource = Object.fromEntries(
                rows.map((row) => [
                    row.source,
                    { count: row.count, quick: row.quickInsertCount }
                ])
            );
            expect(bySource).toEqual({
                [UseSource.SEARCH]: { count: 2, quick: 1 },
                [UseSource.SAVED]: { count: 1, quick: 0 }
            });
        });

        it("counts a search inside a group apart from one across the library", async () => {
            await trackInsert(
                fakeContext(),
                insertEvent({ source: UseSource.SEARCH })
            );
            await trackInsert(
                fakeContext(),
                insertEvent({ source: UseSource.GROUP_SEARCH })
            );
            await trackInsert(
                fakeContext(),
                insertEvent({ source: UseSource.GROUP_SEARCH })
            );

            const rows = await db.select().from(dailySourceMetrics).all();
            expect(
                Object.fromEntries(rows.map((row) => [row.source, row.count]))
            ).toEqual({
                [UseSource.SEARCH]: 1,
                [UseSource.GROUP_SEARCH]: 2
            });
        });

        it("counts a part's uses picked from the list among its day's uses", async () => {
            await trackInsert(fakeContext(), insertEvent({ fromList: true }));
            await trackInsert(fakeContext(), insertEvent());

            expect(loggedEvents().map((event) => event.fromList)).toEqual([
                true,
                false
            ]);
            expect(
                await db.select().from(dailyInsertableMetrics).get()
            ).toMatchObject({ count: 2, listCount: 1 });
        });

        it("keeps a saved part inserted from search attributed to search", async () => {
            // isSaved is about the part; source is where the insert began.
            await trackInsert(
                fakeContext(),
                insertEvent({
                    isSaved: true,
                    source: UseSource.SEARCH
                })
            );

            const event = loggedEvents()[0];
            expect(event).toMatchObject({
                isSaved: true,
                source: UseSource.SEARCH
            });

            const rows = await db.select().from(dailySourceMetrics).all();
            expect(rows).toHaveLength(1);
            expect(rows[0].source).toBe(UseSource.SEARCH);
        });

        it("records nothing extra for an insertable with no configuration", async () => {
            await trackInsert(fakeContext(), insertEvent());

            expect(
                await db.select().from(dailyConfigurationMetrics).all()
            ).toEqual([]);
            const event = loggedEvents()[0];
            expect(event?.selection).toBeNull();
        });
    });

    describe("trackDownload", () => {
        /** A download from search; it carries none of an insert's own flags. */
        function downloadEvent(overrides: Partial<UseEvent> = {}): UseEvent {
            return {
                targetDocumentId: undefined,
                libraryId: TEST_LIBRARY_ID,
                path: TEST_PART_STUDIO_PATH,
                insertableId: TEST_PART_STUDIO_ID,
                selection: undefined,
                parameters: [],
                isSaved: true,
                fromList: false,
                source: UseSource.SEARCH,
                ...overrides
            };
        }

        it("logs a download with no target tab", async () => {
            await trackDownload(fakeContext(), downloadEvent(), true);

            expect(loggedEvents()[0]).toMatchObject({
                type: EventType.DOWNLOAD,
                targetElementType: null,
                isQuickInsert: null,
                fasten: null,
                isSaved: true,
                source: UseSource.SEARCH
            });
        });

        it("counts as a use beside an insert, and as a download of its own", async () => {
            await trackInsert(fakeContext(), insertEvent());
            await trackDownload(fakeContext(), downloadEvent(), true);

            const stats = await db.select().from(insertableStats).get();
            expect(stats?.useCount).toBe(2);
            const user = await db.select().from(userStats).get();
            expect(user?.useCount).toBe(2);
            expect(
                await db.select().from(dailyUserActivity).all()
            ).toHaveLength(1);

            const byType = await db.select().from(dailyMetrics).all();
            expect(
                Object.fromEntries(byType.map((row) => [row.type, row.count]))
            ).toEqual({ [EventType.INSERT]: 1, [EventType.DOWNLOAD]: 1 });

            const targets = await db.select().from(dailyTargetMetrics).all();
            expect(
                Object.fromEntries(
                    targets.map((row) => [row.targetElementType, row.count])
                )
            ).toEqual({ [UseTarget.PART_STUDIO]: 1, [UseTarget.DOWNLOAD]: 1 });

            const part = await db.select().from(dailyInsertableMetrics).all();
            expect(part.map((row) => row.targetElementType).sort()).toEqual([
                UseTarget.DOWNLOAD,
                UseTarget.PART_STUDIO
            ]);

            const sources = await db.select().from(dailySourceMetrics).all();
            expect(
                Object.fromEntries(
                    sources.map((row) => [row.source, row.count])
                )
            ).toEqual({ [UseSource.BROWSE]: 1, [UseSource.SEARCH]: 1 });
        });

        it("counts the configuration it downloaded", async () => {
            await seedSizeConfiguration();
            await trackDownload(
                fakeContext(),
                downloadEvent({
                    selection: toSelection({ size: "large" }, SIZE_PARAMETERS),
                    parameters: SIZE_PARAMETERS
                }),
                true
            );

            const sizes = await db
                .select()
                .from(dailyConfigurationMetrics)
                .where(eq(dailyConfigurationMetrics.parameterId, "size"))
                .all();
            expect(sizes).toMatchObject([{ value: "large", count: 1 }]);
        });
    });

    describe("daily user activity", () => {
        it("writes one row per user per day however much they do", async () => {
            await trackInsert(fakeContext(), insertEvent());
            await trackInsert(fakeContext(), insertEvent());

            const rows = await db.select().from(dailyUserActivity).all();
            expect(rows).toHaveLength(1);
            expect(rows[0]).toMatchObject({
                libraryId: TEST_LIBRARY_ID,
                userId: TEST_USER_ID,
                day: toDayKey(Date.now())
            });
        });

        it("keeps a row per user", async () => {
            await trackInsert(fakeContext(), insertEvent());
            await trackInsert(fakeContext("someone-else"), insertEvent());

            const rows = await db.select().from(dailyUserActivity).all();
            expect(rows.map((row) => row.userId).sort()).toEqual([
                "someone-else",
                TEST_USER_ID
            ]);
        });
    });

    describe("trackAppOpen", () => {
        it("counts an open under no library", async () => {
            await trackAppOpen(fakeContext(), undefined);

            const event = loggedEvents()[0];
            expect(event).toMatchObject({
                type: EventType.APP_OPEN,
                userId: TEST_USER_ID,
                libraryId: null
            });

            const open = await db.select().from(dailyAppOpens).get();
            expect(open).toMatchObject({
                userId: TEST_USER_ID,
                day: toDayKey(Date.now()),
                opens: 1
            });
        });

        it("writes none of the library rollups", async () => {
            await trackAppOpen(fakeContext(), undefined);

            expect(await db.select().from(dailyMetrics).all()).toEqual([]);
            expect(await db.select().from(userStats).all()).toEqual([]);
            expect(await db.select().from(dailyUserActivity).all()).toEqual([]);
            // An open isn't tied to a part.
            expect(await db.select().from(insertableStats).all()).toEqual([]);
        });

        it("adds to the day it is already counted under", async () => {
            await trackAppOpen(fakeContext(), undefined);
            await trackAppOpen(fakeContext(), undefined);

            const rows = await db.select().from(dailyAppOpens).all();
            expect(rows).toHaveLength(1);
            expect(rows[0]?.opens).toBe(2);
        });
    });

    describe("trackVersionRun", () => {
        const failedTask = {
            action: VersionTaskAction.REFERENCES,
            state: VersionTaskState.FAILED,
            workspace: toWorkspacePath("doc", "doc-w")
        };
        const pushed = (status: VersionJobStatus) =>
            trackVersionRun(env, {
                userId: TEST_USER_ID,
                documentId: "doc-target",
                kind: VersionJobKind.PUSH,
                scope: PushScopeKind.CHILDREN,
                status
            });

        it("counts each outcome, and what the runs changed", async () => {
            await pushed({
                state: VersionJobState.COMPLETE,
                result: { createdVersions: 1, updatedElements: 3 }
            });
            await pushed({
                state: VersionJobState.COMPLETE,
                updateOnly: true,
                tasks: [failedTask],
                result: { createdVersions: 0, updatedElements: 2 }
            });
            await pushed({
                state: VersionJobState.FAILED,
                tasks: [failedTask],
                result: { createdVersions: 0, updatedElements: 0 }
            });

            expect(
                await db.select().from(dailyVersionMetrics).get()
            ).toMatchObject({
                kind: VersionJobKind.PUSH,
                runs: 3,
                updateOnlyRuns: 1,
                partialRuns: 1,
                failedRuns: 1,
                createdVersions: 1,
                updatedElements: 5
            });
        });

        it("records the run under no library, and as no one's activity", async () => {
            await pushed({ state: VersionJobState.COMPLETE });

            expect(loggedEvents()[0]).toMatchObject({
                type: EventType.VERSION_RUN,
                libraryId: null,
                failedSteps: 0
            });
            expect(await db.select().from(dailyUserActivity).all()).toEqual([]);
        });
    });

    describe("trackAssemblyRun", () => {
        const NUT_STACK = {
            vendors: {
                [RunPartRole.SCREW]: "GENERIC",
                [RunPartRole.NUT]: "MCMASTER"
            },
            count: 2
        };
        const summary = (
            overrides: Partial<AssemblyRunSummary> = {}
        ): AssemblyRunSummary => ({
            pickMethod: PickMethod.FACES_EXCLUDING,
            sizing: AssemblySizing.ALL_HOLES,
            flip: FlipKind.NONE,
            end: RunEnd.FINISHED,
            maxThreadDepth: 0.5,
            holes: { [HoleResult.THROUGH]: 2 },
            warnedHoles: 0,
            stacks: [NUT_STACK],
            inserted: 4,
            fastened: 4,
            replaced: 0,
            ...overrides
        });

        it("adds each run to the day's runs, settings, holes and stacks", async () => {
            await trackAssemblyRun(
                env,
                TEST_USER_ID,
                "assembly-doc",
                summary()
            );
            await trackAssemblyRun(
                env,
                TEST_USER_ID,
                "assembly-doc",
                summary({
                    flip: FlipKind.HOLES,
                    end: RunEnd.PARTIAL,
                    maxThreadDepth: 0.25,
                    holes: {
                        [HoleResult.THROUGH]: 1,
                        [HoleResult.NO_FIT]: 1
                    },
                    warnedHoles: 1,
                    stacks: [{ ...NUT_STACK, count: 1 }],
                    inserted: 2,
                    fastened: 1
                })
            );
            await trackAssemblyRun(
                env,
                TEST_USER_ID,
                "assembly-doc",
                summary({
                    sizing: AssemblySizing.MANUAL,
                    end: RunEnd.NOTHING_TO_FASTEN,
                    maxThreadDepth: undefined,
                    holes: { [HoleResult.NO_FIT]: 3 },
                    stacks: [],
                    inserted: 0,
                    fastened: 0
                })
            );

            const runs = await db
                .select()
                .from(dailyAssemblyRunMetrics)
                .orderBy(dailyAssemblyRunMetrics.sizing)
                .all();
            expect(runs).toMatchObject([
                {
                    pickMethod: PickMethod.FACES_EXCLUDING,
                    sizing: AssemblySizing.ALL_HOLES,
                    runs: 2,
                    partialRuns: 1,
                    failedRuns: 0,
                    unreadyRuns: 0,
                    insertedParts: 6,
                    fastenedParts: 5,
                    warnedHoles: 1
                },
                { sizing: AssemblySizing.MANUAL, runs: 1, unreadyRuns: 1 }
            ]);
            // Only runs with something to fasten
            const options = await db
                .select()
                .from(dailyAssemblyOptionMetrics)
                .all();
            expect(
                options.map((row) => [row.option, row.value, row.runs])
            ).toEqual(
                expect.arrayContaining([
                    [AssemblyOption.FLIP, FlipKind.NONE, 1],
                    [AssemblyOption.FLIP, FlipKind.HOLES, 1],
                    [AssemblyOption.MAX_THREAD_DEPTH, "0.5", 1],
                    [AssemblyOption.MAX_THREAD_DEPTH, "0.25", 1]
                ])
            );
            expect(options).toHaveLength(4);
            const holes = await db
                .select()
                .from(dailyAssemblyHoleMetrics)
                .all();
            expect(
                Object.fromEntries(holes.map((row) => [row.result, row.holes]))
            ).toEqual({ [HoleResult.THROUGH]: 3, [HoleResult.NO_FIT]: 4 });
            expect(
                await db.select().from(dailyAssemblyStackMetrics).all()
            ).toMatchObject([
                {
                    screwVendor: "GENERIC",
                    screwWasherVendor: "",
                    nutVendor: "MCMASTER",
                    nutWasherVendor: "",
                    screws: 3
                }
            ]);
        });

        it("records the run under no library, its summary in the log's data", async () => {
            await trackAssemblyRun(
                env,
                TEST_USER_ID,
                "assembly-doc",
                summary()
            );

            const [event] = loggedEvents();
            expect(event).toMatchObject({
                type: EventType.ASSEMBLY_RUN,
                libraryId: null,
                schemaVersion: EVENT_SCHEMA_VERSION
            });
            expect(JSON.parse(toLogRecord(event).data)).toMatchObject({
                assembly_run: summary(),
                assembly_check: null
            });
            expect(await db.select().from(dailyUserActivity).all()).toEqual([]);
        });
    });

    describe("trackAssemblyCheck", () => {
        const problem = {
            pick: "doc|w|el|top|edge",
            kind: ProblemKind.NO_FIT,
            severity: ProblemSeverity.ERROR
        };

        it("counts a pick's problem once per person and day, however many checks found it", async () => {
            await trackAssemblyCheck(fakeContext(), "assembly-doc", {
                problems: [problem]
            });
            await trackAssemblyCheck(fakeContext(), "assembly-doc", {
                problems: [
                    problem,
                    {
                        ...problem,
                        kind: ProblemKind.HOLE_WARNING,
                        severity: ProblemSeverity.WARNING
                    }
                ]
            });
            await trackAssemblyCheck(
                fakeContext("someone-else"),
                "assembly-doc",
                {
                    problems: [problem]
                }
            );

            const rows = await db
                .select()
                .from(dailyAssemblyCheckProblems)
                .all();
            expect(rows.map((row) => [row.userId, row.kind]).sort()).toEqual(
                [
                    [TEST_USER_ID, ProblemKind.HOLE_WARNING],
                    [TEST_USER_ID, ProblemKind.NO_FIT],
                    ["someone-else", ProblemKind.NO_FIT]
                ].sort()
            );
            expect(loggedEvents()).toHaveLength(3);
        });
    });

    describe("the event log", () => {
        it("keeps every event's own columns and the rest as JSON", async () => {
            await trackInsert(
                fakeContext(),
                insertEvent({ isQuickInsert: true, fasten: true })
            );
            const [event] = loggedEvents();

            const record = toLogRecord(event);
            expect(record).toMatchObject({
                id: event.id,
                type: EventType.INSERT,
                created_at: event.createdAt.getTime(),
                day: event.day,
                user_id: TEST_USER_ID,
                library_id: TEST_LIBRARY_ID,
                schema_version: EVENT_SCHEMA_VERSION
            });
            // Under the D1 column names, so a query reads the same either way.
            expect(JSON.parse(record.data)).toMatchObject({
                element_id: TEST_PART_STUDIO_PATH.elementId,
                is_quick_insert: true,
                fasten: true,
                at_insert_location: false,
                source: UseSource.BROWSE
            });
            expect(JSON.parse(record.data)).not.toHaveProperty("user_id");
        });

        it("sends to the stream bound, and nothing without one", async () => {
            vi.restoreAllMocks();
            const send = vi.fn(() => Promise.resolve());
            await trackAppOpen(fakeContext(), undefined);
            const opened = loggedEvents();
            expect(opened).toHaveLength(0);

            await trackAppOpen(
                {
                    env: { ...env, EVENT_LOG: { send } },
                    var: { getUserId: () => Promise.resolve(TEST_USER_ID) }
                } as unknown as AppContext,
                undefined
            );

            expect(send).toHaveBeenCalledWith([
                expect.objectContaining({
                    type: EventType.APP_OPEN,
                    user_id: TEST_USER_ID
                })
            ]);
        });

        it("still counts a use when the log can't be reached", async () => {
            const consoleError = vi
                .spyOn(console, "error")
                .mockImplementation(noop);
            vi.spyOn(eventLog, "logEvents").mockRejectedValue(
                new Error("stream down")
            );

            await trackInsert(fakeContext(), insertEvent());

            expect(await db.select().from(insertableStats).all()).toEqual([
                expect.objectContaining({ useCount: 1 })
            ]);
            expect(consoleError).toHaveBeenCalled();
        });
    });

    describe("a failure", () => {
        it("is logged, so an insert is never lost to tracking", async () => {
            const consoleError = vi
                .spyOn(console, "error")
                .mockImplementation(noop);
            const failing = {
                env,
                var: { getUserId: () => Promise.reject(new Error("no user")) }
            } as unknown as AppContext;

            await expect(
                trackInsert(failing, insertEvent())
            ).resolves.toBeUndefined();

            expect(consoleError).toHaveBeenCalled();
            consoleError.mockRestore();
        });
    });
});
