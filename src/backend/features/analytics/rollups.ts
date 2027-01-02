import type { BatchItem } from "drizzle-orm/batch";
import { type Db } from "../../db/client";
import { type ConfigurationParameter } from "../configurations/contract";
import { toInstanceKeys } from "../configurations/instances";
import { earliest, increment, latest } from "../../db/updates";
import {
    type AppFeature,
    type AsterAction,
    EventType,
    USE_EVENT_TYPES,
    UseSource
} from "./usage";
import { featuresOf } from "./feature-reach";
import { ALL_USES, type TeamCategory } from "../teams/contract";
import { ElementType } from "../../lib/onshape/element-type";
import { VersionJobOutcome } from "../version-manager/contract";
import { RunPartRole } from "../auto-assembly/contract";
import { AssemblyOption, RunEnd } from "../auto-assembly/run-summary";
import {
    asAsterEvent,
    asAssemblyCheck,
    asAssemblyRun,
    asFeatureAdd,
    asUse,
    asReport,
    asVersionRun,
    type LoggedAsterEvent,
    type LoggedAssemblyCheck,
    type LoggedAssemblyRun,
    type LoggedFeatureAdd,
    type LoggedUse,
    type LoggedReport,
    type LoggedVersionRun,
    SIGNED_OUT_USER_ID
} from "./logged-event";
import type { LibraryId } from "../library/library-id";
import {
    dailyArticleUsers,
    dailyAsterUsers,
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
    dailyAssemblyCheckProblems,
    dailyAssemblyHoleMetrics,
    dailyAssemblyOptionMetrics,
    dailyAssemblyRunMetrics,
    dailyAssemblyStackMetrics,
    dailyFeatureScriptMetrics,
    dailyFeatureScriptUsers,
    dailyFeatureUsers,
    dailyTeamMetrics,
    dailyTeamUsers,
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
    const features = featuresOf(event);
    return [
        ...kindWrites(db, event, parameters),
        ...features.map((feature) => markFeatureUsed(db, event, feature)),
        ...teamWrites(db, event, features)
    ];
}

/** Beside every other rollup, never in place of one: a team's use is still everybody's. */
function teamWrites(
    db: Db,
    event: LoggedEvent,
    features: AppFeature[]
): BatchItem<"sqlite">[] {
    const teamId = event.teamId;
    if (teamId === null) return [];
    const categories: TeamCategory[] = asUse(event)
        ? [ALL_USES, ...features]
        : features;
    return [
        db
            .insert(dailyTeamUsers)
            .values({ teamId, day: event.day, userId: event.userId })
            .onConflictDoNothing(),
        ...categories.map((category) =>
            db
                .insert(dailyTeamMetrics)
                .values({ teamId, day: event.day, category, count: 1 })
                .onConflictDoUpdate({
                    target: [
                        dailyTeamMetrics.category,
                        dailyTeamMetrics.day,
                        dailyTeamMetrics.teamId
                    ],
                    set: { count: increment(dailyTeamMetrics.count) }
                })
        )
    ];
}

/** Whether the event puts its user in a rollup that names people: activity, an open, a feature's users. */
export function namesPerson(event: LoggedEvent): boolean {
    if (event.userId === SIGNED_OUT_USER_ID) return false;
    return (
        featuresOf(event).length > 0 ||
        asAsterEvent(event) !== undefined ||
        event.type === EventType.APP_OPEN ||
        event.type === EventType.ASSEMBLY_CHECK ||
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
    const assemblyCheck = asAssemblyCheck(event);
    if (assemblyCheck) {
        return markCheckProblems(db, assemblyCheck);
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
    // Not activity either: setting up a saved part places nothing.
    if (event.type === EventType.SAVED_SELECTION) {
        return [];
    }
    const asterEvent = asAsterEvent(event);
    if (asterEvent) {
        return [
            countAsterAction(db, asterEvent),
            ...countArticle(db, asterEvent)
        ];
    }
    // Every other rollup is keyed by library.
    if (event.libraryId === null) {
        return [];
    }
    const libraryId = event.libraryId;
    // Somebody signed out is counted, but is nobody among the users.
    const isPerson = event.userId !== SIGNED_OUT_USER_ID;
    const writes = [
        countDay(db, event, libraryId),
        ...(isPerson
            ? [
                  markUserActive(db, event, libraryId),
                  countUser(db, event, libraryId)
              ]
            : [])
    ];
    const use = asUse(event);
    if (!use) return writes;

    return [
        ...writes,
        countSource(db, use),
        countTarget(db, use),
        countPartDay(db, use),
        ...(isPerson ? [markPartUser(db, use)] : []),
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

/** Each of the viewer's tools is counted as itself. */
function countAsterAction(db: Db, event: LoggedAsterEvent) {
    const metrics = dailyAsterUsers;
    return db
        .insert(metrics)
        .values({
            day: event.day,
            action: event.asterTool ?? (event.type as AsterAction),
            userId: event.userId,
            times: 1
        })
        .onConflictDoUpdate({
            target: [metrics.day, metrics.action, metrics.userId],
            set: { times: increment(metrics.times) }
        });
}

/** Nothing for an event about no article. */
function countArticle(db: Db, event: LoggedAsterEvent): BatchItem<"sqlite">[] {
    if (event.articleTopic === null) return [];
    const metrics = dailyArticleUsers;
    const counts = {
        opens: event.type === EventType.ASTER_ARTICLE_OPEN ? 1 : 0,
        reads: event.type === EventType.ASTER_ARTICLE_READ ? 1 : 0,
        agentReads: event.type === EventType.ASTER_AGENT_ARTICLE ? 1 : 0
    };
    return [
        db
            .insert(metrics)
            .values({
                day: event.day,
                topic: event.articleTopic,
                userId: event.userId,
                ...counts
            })
            .onConflictDoUpdate({
                target: [metrics.day, metrics.topic, metrics.userId],
                set: {
                    opens: increment(metrics.opens, counts.opens),
                    reads: increment(metrics.reads, counts.reads),
                    agentReads: increment(metrics.agentReads, counts.agentReads)
                }
            })
    ];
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

/** A day's Auto Assembly runs, then their settings, what each hole got, and what went in. */
function countAssemblyRun(
    db: Db,
    event: LoggedAssemblyRun
): BatchItem<"sqlite">[] {
    const run = event.assemblyRun;
    const isUnready = run.end === RunEnd.NOTHING_TO_FASTEN;
    const values = {
        day: event.day,
        pickMethod: run.pickMethod,
        sizing: run.sizing,
        runs: 1,
        partialRuns: run.end === RunEnd.PARTIAL ? 1 : 0,
        failedRuns: run.end === RunEnd.FAILED ? 1 : 0,
        unreadyRuns: isUnready ? 1 : 0,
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
                unreadyRuns: increment(metrics.unreadyRuns, values.unreadyRuns),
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

    // A run with nothing to fasten is its picks' errors, not a way of running
    const settings: [AssemblyOption, string | number | undefined][] = isUnready
        ? []
        : [
              [AssemblyOption.FASTENER, run.fastener],
              [AssemblyOption.FLIP, run.flip],
              [AssemblyOption.MAX_THREAD_DEPTH, run.maxThreadDepth],
              [AssemblyOption.MAX_LENGTH, run.maxLength]
          ];
    const options = settings.flatMap(([option, value]) =>
        value === undefined
            ? []
            : [
                  db
                      .insert(dailyAssemblyOptionMetrics)
                      .values({
                          day: event.day,
                          option,
                          value: String(value),
                          runs: 1
                      })
                      .onConflictDoUpdate({
                          target: [
                              dailyAssemblyOptionMetrics.day,
                              dailyAssemblyOptionMetrics.option,
                              dailyAssemblyOptionMetrics.value
                          ],
                          set: {
                              runs: increment(dailyAssemblyOptionMetrics.runs)
                          }
                      })
              ]
    );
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
    const stackMetrics = dailyAssemblyStackMetrics;
    const stacks = run.stacks.map(({ vendors, count }) =>
        db
            .insert(stackMetrics)
            .values({
                day: event.day,
                screwVendor: vendors[RunPartRole.SCREW],
                screwWasherVendor: vendors[RunPartRole.SCREW_WASHER] ?? "",
                nutVendor: vendors[RunPartRole.NUT] ?? "",
                nutWasherVendor: vendors[RunPartRole.NUT_WASHER] ?? "",
                screws: count
            })
            .onConflictDoUpdate({
                target: [
                    stackMetrics.day,
                    stackMetrics.screwVendor,
                    stackMetrics.screwWasherVendor,
                    stackMetrics.nutVendor,
                    stackMetrics.nutWasherVendor
                ],
                set: { screws: increment(stackMetrics.screws, count) }
            })
    );
    return [runs, ...options, ...holes, ...stacks];
}

/** Each problem once per person, pick and day, however many checks found it. */
function markCheckProblems(
    db: Db,
    event: LoggedAssemblyCheck
): BatchItem<"sqlite">[] {
    return event.assemblyCheck.problems.map((problem) =>
        db
            .insert(dailyAssemblyCheckProblems)
            .values({ day: event.day, userId: event.userId, ...problem })
            .onConflictDoNothing()
    );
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
    const saved = event.isSaved ? 1 : 0;
    const fasten = event.fasten ? 1 : 0;
    const quickInsert = event.isQuickInsert ? 1 : 0;
    // Only an assembly is fastened to, so a derive isn't a fastenable insert
    const fastenable =
        event.fastenable && event.targetElementType === ElementType.ASSEMBLY
            ? 1
            : 0;
    const preselected = event.preselected ? 1 : 0;
    const autoAssembly =
        event.source === UseSource.AUTO_ASSEMBLY ||
        event.source === UseSource.FEATURESCRIPT_PARTS
            ? 1
            : 0;

    return db
        .insert(dailyMetrics)
        .values({
            day: event.day,
            libraryId,
            type: event.type,
            count: 1,
            savedCount: saved,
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
                savedCount: increment(dailyMetrics.savedCount, saved),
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
    const fromList = event.fromList ? 1 : 0;
    return db
        .insert(dailyInsertableMetrics)
        .values({
            day: event.day,
            libraryId: event.libraryId,
            elementId: event.elementId,
            targetElementType: event.target,
            count: 1,
            listCount: fromList
        })
        .onConflictDoUpdate({
            target: [
                dailyInsertableMetrics.libraryId,
                dailyInsertableMetrics.elementId,
                dailyInsertableMetrics.day,
                dailyInsertableMetrics.targetElementType
            ],
            set: {
                count: increment(dailyInsertableMetrics.count),
                listCount: increment(dailyInsertableMetrics.listCount, fromList)
            }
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
