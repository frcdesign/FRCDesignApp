import type { BatchItem } from "drizzle-orm/batch";
import { type Db } from "../../db/client";
import { type ConfigurationParameter } from "../configurations/contract";
import { toInstanceKeys } from "../configurations/instances";
import { earliest, increment, latest } from "../../db/updates";
import {
    type AppFeature,
    EventType,
    USE_EVENT_TYPES,
    UseSource
} from "./usage";
import { featuresOf } from "./feature-reach";
import { ElementType } from "../../lib/onshape/element-type";
import { VersionJobOutcome } from "../version-manager/contract";
import { AssemblyJobOutcome } from "../auto-assembly/contract";
import {
    asAssemblyRun,
    asFeatureAdd,
    asUse,
    asReport,
    asVersionRun,
    type LoggedAssemblyRun,
    type LoggedFeatureAdd,
    type LoggedUse,
    type LoggedReport,
    type LoggedVersionRun
} from "./logged-event";
import type { LibraryId } from "../library/library-id";
import {
    dailyConfigurationMetrics,
    dailyInsertableMetrics,
    dailyInsertableUsers,
    dailyMetrics,
    dailySourceMetrics,
    dailyTargetMetrics,
    dailyAppOpens,
    dailyUserActivity,
    dailyReportMetrics,
    dailyVersionMetrics,
    dailyAssemblyHoleMetrics,
    dailyAssemblyPartMetrics,
    dailyAssemblyRunMetrics,
    dailyAssemblyStackMetrics,
    dailyFeatureScriptMetrics,
    dailyFeatureScriptUsers,
    dailyFeatureUsers,
    insertableStats,
    userStats,
    type LoggedEvent
} from "./schema";

/**
 * Derived from the row, and the part's parameters to key a configuration count
 * by its branch, so a replay rebuilds the rollups exactly.
 */
export function rollupWrites(
    db: Db,
    event: LoggedEvent,
    parameters: ConfigurationParameter[]
): BatchItem<"sqlite">[] {
    return [
        ...kindWrites(db, event, parameters),
        ...featuresOf(event).map((feature) =>
            markFeatureUsed(db, event, feature)
        )
    ];
}

/** Whether the event puts its user in a rollup that names people: activity, an open, a feature's users. */
export function namesPerson(event: LoggedEvent): boolean {
    return (
        featuresOf(event).length > 0 ||
        event.type === EventType.APP_OPEN ||
        (isUseEvent(event.type) && event.libraryId !== null)
    );
}

/** The rollups of the event's own kind. */
function kindWrites(
    db: Db,
    event: LoggedEvent,
    parameters: ConfigurationParameter[]
): BatchItem<"sqlite">[] {
    const run = asVersionRun(event);
    if (run) {
        return [countVersionRunDay(db, run)];
    }
    // Not a use: its inserts are recorded as uses of their own.
    const assemblyRun = asAssemblyRun(event);
    if (assemblyRun) {
        return countAssemblyRun(db, assemblyRun);
    }
    // Not a use: a feature is no library's part.
    const add = asFeatureAdd(event);
    if (add) {
        return [countFeatureAdd(db, add), markFeatureUser(db, add)];
    }
    if (event.type === EventType.APP_OPEN) {
        return [countAppOpenDay(db, event)];
    }
    // Not activity, even with a library: a report is not a use of the library.
    const report = asReport(event);
    if (report) {
        return [countReportDay(db, report)];
    }
    // Not activity either: setting up a favorite places nothing.
    if (event.type === EventType.DEFAULT_SELECTION) {
        return [];
    }
    // Every other rollup is keyed by library.
    if (event.libraryId === null) {
        return [];
    }
    const libraryId = event.libraryId;
    const writes = [
        countDay(db, event, libraryId),
        markUserActive(db, event, libraryId),
        countUser(db, event, libraryId)
    ];
    const use = asUse(event);
    if (!use) return writes;

    return [
        ...writes,
        countSource(db, use),
        countTarget(db, use),
        countPartDay(db, use),
        markPartUser(db, use),
        countPartLifetime(db, use),
        ...countValues(db, use, parameters)
    ];
}

/** One row per user per feature per day; an uncounted row stays uncounted. */
function markFeatureUsed(db: Db, event: LoggedEvent, feature: AppFeature) {
    return db
        .insert(dailyFeatureUsers)
        .values({ day: event.day, feature, userId: event.userId, times: 1 })
        .onConflictDoUpdate({
            target: [
                dailyFeatureUsers.feature,
                dailyFeatureUsers.day,
                dailyFeatureUsers.userId
            ],
            set: { times: increment(dailyFeatureUsers.times) }
        });
}

function countFeatureAdd(db: Db, add: LoggedFeatureAdd) {
    return db
        .insert(dailyFeatureScriptMetrics)
        .values({ day: add.day, featureType: add.featureType, adds: 1 })
        .onConflictDoUpdate({
            target: [
                dailyFeatureScriptMetrics.day,
                dailyFeatureScriptMetrics.featureType
            ],
            set: { adds: increment(dailyFeatureScriptMetrics.adds) }
        });
}

function markFeatureUser(db: Db, add: LoggedFeatureAdd) {
    return db
        .insert(dailyFeatureScriptUsers)
        .values({
            day: add.day,
            featureType: add.featureType,
            userId: add.userId
        })
        .onConflictDoNothing();
}

/** A day's pushes and pulls, and what they moved. */
function countVersionRunDay(db: Db, run: LoggedVersionRun) {
    const values = {
        day: run.day,
        kind: run.versionKind,
        runs: 1,
        updateOnlyRuns: run.versionUpdateOnly ? 1 : 0,
        partialRuns: run.versionOutcome === VersionJobOutcome.PARTIAL ? 1 : 0,
        failedRuns: run.versionOutcome === VersionJobOutcome.FAILED ? 1 : 0,
        createdVersions: run.createdVersions,
        updatedElements: run.updatedElements
    };

    return db
        .insert(dailyVersionMetrics)
        .values(values)
        .onConflictDoUpdate({
            target: [dailyVersionMetrics.day, dailyVersionMetrics.kind],
            set: {
                runs: increment(dailyVersionMetrics.runs),
                updateOnlyRuns: increment(
                    dailyVersionMetrics.updateOnlyRuns,
                    values.updateOnlyRuns
                ),
                partialRuns: increment(
                    dailyVersionMetrics.partialRuns,
                    values.partialRuns
                ),
                failedRuns: increment(
                    dailyVersionMetrics.failedRuns,
                    values.failedRuns
                ),
                createdVersions: increment(
                    dailyVersionMetrics.createdVersions,
                    values.createdVersions
                ),
                updatedElements: increment(
                    dailyVersionMetrics.updatedElements,
                    values.updatedElements
                )
            }
        });
}

/** A day's Auto Assembly runs, then what each hole got and what went in. */
function countAssemblyRun(
    db: Db,
    event: LoggedAssemblyRun
): BatchItem<"sqlite">[] {
    const run = event.assemblyRun;
    const values = {
        day: event.day,
        pickMethod: run.pickMethod,
        sizing: run.sizing,
        runs: 1,
        partialRuns: run.outcome === AssemblyJobOutcome.PARTIAL ? 1 : 0,
        failedRuns: run.outcome === AssemblyJobOutcome.FAILED ? 1 : 0,
        flippedRuns: run.flipped ? 1 : 0,
        insertedParts: run.inserted,
        fastenedParts: run.fastened,
        replacedScrews: run.replaced,
        warnedHoles: run.warnedHoles
    };
    const metrics = dailyAssemblyRunMetrics;
    const runs = db
        .insert(metrics)
        .values(values)
        .onConflictDoUpdate({
            target: [metrics.day, metrics.pickMethod, metrics.sizing],
            set: {
                runs: increment(metrics.runs),
                partialRuns: increment(metrics.partialRuns, values.partialRuns),
                failedRuns: increment(metrics.failedRuns, values.failedRuns),
                flippedRuns: increment(metrics.flippedRuns, values.flippedRuns),
                insertedParts: increment(
                    metrics.insertedParts,
                    values.insertedParts
                ),
                fastenedParts: increment(
                    metrics.fastenedParts,
                    values.fastenedParts
                ),
                replacedScrews: increment(
                    metrics.replacedScrews,
                    values.replacedScrews
                ),
                warnedHoles: increment(metrics.warnedHoles, values.warnedHoles)
            }
        });

    const holes = counted(run.holes).map(([result, count]) =>
        db
            .insert(dailyAssemblyHoleMetrics)
            .values({ day: event.day, result, holes: count })
            .onConflictDoUpdate({
                target: [
                    dailyAssemblyHoleMetrics.day,
                    dailyAssemblyHoleMetrics.result
                ],
                set: {
                    holes: increment(dailyAssemblyHoleMetrics.holes, count)
                }
            })
    );
    const stacks = counted(run.stacks).map(([stack, count]) =>
        db
            .insert(dailyAssemblyStackMetrics)
            .values({ day: event.day, stack, screws: count })
            .onConflictDoUpdate({
                target: [
                    dailyAssemblyStackMetrics.day,
                    dailyAssemblyStackMetrics.stack
                ],
                set: {
                    screws: increment(dailyAssemblyStackMetrics.screws, count)
                }
            })
    );
    const partMetrics = dailyAssemblyPartMetrics;
    const parts = run.parts.map((part) =>
        db
            .insert(partMetrics)
            .values({ day: event.day, ...part })
            .onConflictDoUpdate({
                target: [
                    partMetrics.day,
                    partMetrics.role,
                    partMetrics.vendor,
                    partMetrics.size,
                    partMetrics.variant
                ],
                set: { count: increment(partMetrics.count, part.count) }
            })
    );
    return [runs, ...holes, ...stacks, ...parts];
}

/** The keys counted above zero, with their counts. */
function counted<Key extends string>(
    counts: Partial<Record<Key, number>>
): [Key, number][] {
    return (Object.entries(counts) as [Key, number][]).filter(
        ([, count]) => count > 0
    );
}

/** A day's reports of one kind, about one part or none. */
function countReportDay(db: Db, report: LoggedReport) {
    return db
        .insert(dailyReportMetrics)
        .values({
            day: report.day,
            topic: report.reportTopic,
            category: report.reportCategory,
            source: report.reportSource,
            elementId: report.elementId ?? "",
            count: 1
        })
        .onConflictDoUpdate({
            target: [
                dailyReportMetrics.day,
                dailyReportMetrics.topic,
                dailyReportMetrics.category,
                dailyReportMetrics.source,
                dailyReportMetrics.elementId
            ],
            set: { count: increment(dailyReportMetrics.count) }
        });
}

/** One person's opens for a day. */
function countAppOpenDay(db: Db, event: LoggedEvent) {
    return db
        .insert(dailyAppOpens)
        .values({ day: event.day, userId: event.userId, opens: 1 })
        .onConflictDoUpdate({
            target: [dailyAppOpens.day, dailyAppOpens.userId],
            set: { opens: increment(dailyAppOpens.opens) }
        });
}

/** The library's day: each flag counter a subset of the day's total. */
function countDay(db: Db, event: LoggedEvent, libraryId: LibraryId) {
    const favorite = event.isFavorite ? 1 : 0;
    const fasten = event.fasten ? 1 : 0;
    const quickInsert = event.isQuickInsert ? 1 : 0;
    // Only an assembly is fastened to, so a derive isn't a fastenable insert
    const fastenable =
        event.fastenable && event.targetElementType === ElementType.ASSEMBLY
            ? 1
            : 0;
    const preselected = event.preselected ? 1 : 0;
    const autoAssembly = event.source === UseSource.AUTO_ASSEMBLY ? 1 : 0;

    return db
        .insert(dailyMetrics)
        .values({
            day: event.day,
            libraryId,
            type: event.type,
            count: 1,
            favoriteCount: favorite,
            fastenCount: fasten,
            quickInsertCount: quickInsert,
            fastenableCount: fastenable,
            preselectedCount: preselected,
            autoAssemblyCount: autoAssembly
        })
        .onConflictDoUpdate({
            target: [
                dailyMetrics.day,
                dailyMetrics.libraryId,
                dailyMetrics.type
            ],
            set: {
                count: increment(dailyMetrics.count),
                favoriteCount: increment(dailyMetrics.favoriteCount, favorite),
                fastenCount: increment(dailyMetrics.fastenCount, fasten),
                quickInsertCount: increment(
                    dailyMetrics.quickInsertCount,
                    quickInsert
                ),
                fastenableCount: increment(
                    dailyMetrics.fastenableCount,
                    fastenable
                ),
                preselectedCount: increment(
                    dailyMetrics.preselectedCount,
                    preselected
                ),
                autoAssemblyCount: increment(
                    dailyMetrics.autoAssemblyCount,
                    autoAssembly
                )
            }
        });
}

/** Idempotent: one row per user per library per day. */
function markUserActive(db: Db, event: LoggedEvent, libraryId: LibraryId) {
    return db
        .insert(dailyUserActivity)
        .values({
            day: event.day,
            libraryId,
            userId: event.userId
        })
        .onConflictDoNothing();
}

/** The user's lifetime row in one library. */
function countUser(db: Db, event: LoggedEvent, libraryId: LibraryId) {
    const use = isUseEvent(event.type) ? 1 : 0;

    return db
        .insert(userStats)
        .values({
            userId: event.userId,
            libraryId,
            useCount: use,
            firstSeenAt: event.createdAt,
            lastSeenAt: event.createdAt
        })
        .onConflictDoUpdate({
            target: [userStats.userId, userStats.libraryId],
            set: {
                useCount: increment(userStats.useCount, use),
                firstSeenAt: earliest(userStats.firstSeenAt, event.createdAt),
                lastSeenAt: latest(userStats.lastSeenAt, event.createdAt)
            }
        });
}

/** Where the use started, and how many of those used quick insert. */
function countSource(db: Db, event: LoggedUse) {
    const quickInsert = event.isQuickInsert ? 1 : 0;

    return db
        .insert(dailySourceMetrics)
        .values({
            day: event.day,
            libraryId: event.libraryId,
            source: event.source,
            count: 1,
            quickInsertCount: quickInsert
        })
        .onConflictDoUpdate({
            target: [
                dailySourceMetrics.day,
                dailySourceMetrics.libraryId,
                dailySourceMetrics.source
            ],
            set: {
                count: increment(dailySourceMetrics.count),
                quickInsertCount: increment(
                    dailySourceMetrics.quickInsertCount,
                    quickInsert
                )
            }
        });
}

/** The library's day for where this use went. */
function countTarget(db: Db, event: LoggedUse) {
    return db
        .insert(dailyTargetMetrics)
        .values({
            day: event.day,
            libraryId: event.libraryId,
            targetElementType: event.target,
            count: 1
        })
        .onConflictDoUpdate({
            target: [
                dailyTargetMetrics.day,
                dailyTargetMetrics.libraryId,
                dailyTargetMetrics.targetElementType
            ],
            set: { count: increment(dailyTargetMetrics.count) }
        });
}

/** {@link countTarget} for one part. */
function countPartDay(db: Db, event: LoggedUse) {
    return db
        .insert(dailyInsertableMetrics)
        .values({
            day: event.day,
            libraryId: event.libraryId,
            elementId: event.elementId,
            targetElementType: event.target,
            count: 1
        })
        .onConflictDoUpdate({
            target: [
                dailyInsertableMetrics.libraryId,
                dailyInsertableMetrics.elementId,
                dailyInsertableMetrics.day,
                dailyInsertableMetrics.targetElementType
            ],
            set: { count: increment(dailyInsertableMetrics.count) }
        });
}

/** {@link markUserActive} for one part. */
function markPartUser(db: Db, event: LoggedUse) {
    return db
        .insert(dailyInsertableUsers)
        .values({
            day: event.day,
            libraryId: event.libraryId,
            elementId: event.elementId,
            userId: event.userId
        })
        .onConflictDoNothing();
}

function countPartLifetime(db: Db, event: LoggedUse) {
    return db
        .insert(insertableStats)
        .values({
            libraryId: event.libraryId,
            elementId: event.elementId,
            useCount: 1,
            firstUsedAt: event.createdAt,
            lastUsedAt: event.createdAt
        })
        .onConflictDoUpdate({
            target: [insertableStats.libraryId, insertableStats.elementId],
            set: {
                useCount: increment(insertableStats.useCount),
                firstUsedAt: earliest(
                    insertableStats.firstUsedAt,
                    event.createdAt
                ),
                lastUsedAt: latest(insertableStats.lastUsedAt, event.createdAt)
            }
        });
}

/**
 * One counter per parameter value the use applied, keyed by the branch it
 * was chosen in so a value two branches offer can be counted for each.
 */
function countValues(
    db: Db,
    event: LoggedUse,
    parameters: ConfigurationParameter[]
): BatchItem<"sqlite">[] {
    if (!event.selection) return [];
    const keys = toInstanceKeys(event.selection, parameters);

    return Object.entries(event.selection).map(([parameterId, value]) =>
        db
            .insert(dailyConfigurationMetrics)
            .values({
                day: event.day,
                libraryId: event.libraryId,
                elementId: event.elementId,
                parameterId,
                value,
                // A parameter the part no longer declares has no branch to be
                // in, which is what an empty key already means.
                instanceKey: keys[parameterId] ?? "",
                count: 1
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
                    count: increment(dailyConfigurationMetrics.count)
                }
            })
    );
}

function isUseEvent(type: EventType): boolean {
    return (USE_EVENT_TYPES as readonly EventType[]).includes(type);
}
