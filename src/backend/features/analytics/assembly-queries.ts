import {
    and,
    count,
    countDistinct,
    desc,
    eq,
    gte,
    inArray,
    lte,
    sql,
    sum
} from "drizzle-orm";
import { type SQLiteColumn } from "drizzle-orm/sqlite-core";
import { type Db } from "../../db/client";
import {
    FastenerType,
    ProblemKind,
    ProblemSeverity,
    RunPartRole
} from "../auto-assembly/contract";
import { getFastenerSet } from "../auto-assembly/fastener-set";
import {
    AssemblyOption,
    AssemblySizing,
    FlipKind,
    HoleResult,
    PickMethod,
    type StackVendors
} from "../auto-assembly/run-summary";
import { FASTENER_LIBRARY, FastenerKind } from "../auto-assembly/studios";
import type {
    AssemblySettingUsage,
    AssemblyStackUsage,
    AutoAssemblyUsageOut
} from "./contract";
import { type DayRange } from "./day";
import {
    dailyAssemblyCheckProblems,
    dailyAssemblyHoleMetrics,
    dailyAssemblyOptionMetrics,
    dailyAssemblyRunMetrics,
    dailyAssemblyStackMetrics,
    dailyFeatureUsers,
    dailySourceMetrics
} from "./schema";
import { AppFeature, UseSource } from "./usage";

export async function getAutoAssemblyUsage(
    db: Db,
    range: DayRange
): Promise<AutoAssemblyUsageOut> {
    const runs = dailyAssemblyRunMetrics;
    const options = dailyAssemblyOptionMetrics;
    const holes = dailyAssemblyHoleMetrics;
    const stacks = dailyAssemblyStackMetrics;
    const problems = dailyAssemblyCheckProblems;
    const inRange = (day: SQLiteColumn) =>
        and(gte(day, range.from), lte(day, range.to));
    const isError = and(
        inRange(problems.day),
        eq(problems.severity, ProblemSeverity.ERROR)
    );

    const [
        runRows,
        optionRows,
        holeRows,
        stackRows,
        problemRows,
        errors,
        users,
        sourceRows,
        set
    ] = await Promise.all([
        db.select().from(runs).where(inRange(runs.day)).all(),
        db
            .select({
                option: options.option,
                value: options.value,
                runs: sum(options.runs).mapWith(Number)
            })
            .from(options)
            .where(inRange(options.day))
            .groupBy(options.option, options.value)
            .all(),
        db
            .select({
                key: holes.result,
                count: sum(holes.holes).mapWith(Number)
            })
            .from(holes)
            .where(inRange(holes.day))
            .groupBy(holes.result)
            .all(),
        db
            .select({
                screwVendor: stacks.screwVendor,
                screwWasherVendor: stacks.screwWasherVendor,
                nutVendor: stacks.nutVendor,
                nutWasherVendor: stacks.nutWasherVendor,
                count: sum(stacks.screws).mapWith(Number)
            })
            .from(stacks)
            .where(inRange(stacks.day))
            .groupBy(
                stacks.screwVendor,
                stacks.screwWasherVendor,
                stacks.nutVendor,
                stacks.nutWasherVendor
            )
            .orderBy(desc(sum(stacks.screws)))
            .all(),
        db
            .select({
                key: problems.kind,
                // A row is already one person's pick on one day
                count: count()
            })
            .from(problems)
            .where(inRange(problems.day))
            .groupBy(problems.kind)
            .all(),
        db
            .select({
                // A pick is a person's on a day, as the rows are
                picks: countDistinct(
                    sql`${problems.day} || '|' || ${problems.userId} || '|' || ${problems.pick}`
                ).mapWith(Number),
                users: countDistinct(problems.userId).mapWith(Number)
            })
            .from(problems)
            .where(isError)
            .get(),
        db
            .select({ users: countDistinct(dailyFeatureUsers.userId) })
            .from(dailyFeatureUsers)
            .where(
                and(
                    eq(dailyFeatureUsers.feature, AppFeature.AUTO_ASSEMBLY),
                    inRange(dailyFeatureUsers.day)
                )
            )
            .get(),
        db
            .select({
                key: dailySourceMetrics.source,
                count: sum(dailySourceMetrics.count).mapWith(Number)
            })
            .from(dailySourceMetrics)
            .where(
                and(
                    inRange(dailySourceMetrics.day),
                    inArray(dailySourceMetrics.source, [
                        UseSource.AUTO_ASSEMBLY,
                        UseSource.FEATURESCRIPT_PARTS
                    ])
                )
            )
            .groupBy(dailySourceMetrics.source)
            .all(),
        getFastenerSet(db)
    ]);
    const inserts = countsOf(sourceRows);

    const pickMethods = zeroed(PickMethod);
    const sizings = zeroed(AssemblySizing);
    const totals = {
        runs: 0,
        unreadyRuns: 0,
        partialRuns: 0,
        failedRuns: 0,
        insertedParts: 0,
        fastenedParts: 0,
        replacedScrews: 0,
        warnedHoles: 0
    };
    for (const row of runRows) {
        // Breakdowns are of runs with something to fasten
        const fastening = row.runs - row.unreadyRuns;
        pickMethods[row.pickMethod] += fastening;
        sizings[row.sizing] += fastening;
        totals.runs += fastening;
        totals.unreadyRuns += row.unreadyRuns;
        totals.partialRuns += row.partialRuns;
        totals.failedRuns += row.failedRuns;
        totals.insertedParts += row.insertedParts;
        totals.fastenedParts += row.fastenedParts;
        totals.replacedScrews += row.replacedScrews;
        totals.warnedHoles += row.warnedHoles;
    }
    const flips = zeroed(FlipKind);
    const fasteners = zeroed(FastenerType);
    const settings = (option: AssemblyOption): AssemblySettingUsage[] =>
        optionRows
            .filter((row) => row.option === option)
            .map((row) => ({ value: Number(row.value), runs: row.runs }))
            .sort((a, b) => a.value - b.value);
    for (const row of optionRows) {
        if (row.option === AssemblyOption.FLIP) {
            flips[row.value as FlipKind] += row.runs;
        }
        if (row.option === AssemblyOption.FASTENER) {
            fasteners[row.value as FastenerType] += row.runs;
        }
    }

    const stackUsage = stackRows.map(toStackUsage);
    const vendorIds = new Set(
        stackUsage.flatMap((stack) => Object.values(stack.vendors))
    );
    const vendorNames = Object.fromEntries(
        [...vendorIds].map((id) => [
            id,
            set?.catalog.vendors.find((vendor) => vendor.id === id)?.name ?? id
        ])
    );

    return {
        ...totals,
        users: users?.users ?? 0,
        pickMethods,
        sizings,
        flips,
        fasteners,
        maxThreadDepths: settings(AssemblyOption.MAX_THREAD_DEPTH),
        maxLengths: settings(AssemblyOption.MAX_LENGTH),
        holes: { ...zeroed(HoleResult), ...countsOf(holeRows) },
        pickedInserts: inserts[UseSource.AUTO_ASSEMBLY] ?? 0,
        declaredInserts: inserts[UseSource.FEATURESCRIPT_PARTS] ?? 0,
        stacks: stackUsage,
        vendorNames,
        checkProblems: { ...zeroed(ProblemKind), ...countsOf(problemRows) },
        errorPicks: errors?.picks ?? 0,
        errorUsers: errors?.users ?? 0,
        studios: set
            ? Object.values(FastenerKind).flatMap((kind) => {
                  const studio = set.studios[kind];
                  return studio
                      ? [
                            {
                                kind,
                                libraryId: FASTENER_LIBRARY,
                                elementId: studio.location.elementId
                            }
                        ]
                      : [];
              })
            : []
    };
}

function toStackUsage(row: {
    screwVendor: string;
    screwWasherVendor: string;
    nutVendor: string;
    nutWasherVendor: string;
    count: number;
}): AssemblyStackUsage {
    const vendors: StackVendors = { [RunPartRole.SCREW]: row.screwVendor };
    const others: [RunPartRole, string][] = [
        [RunPartRole.SCREW_WASHER, row.screwWasherVendor],
        [RunPartRole.NUT, row.nutVendor],
        [RunPartRole.NUT_WASHER, row.nutWasherVendor]
    ];
    for (const [role, vendor] of others) {
        // Empty for a part the screw hasn't
        if (vendor !== "") vendors[role] = vendor;
    }
    return { vendors, count: row.count };
}

function zeroed<Key extends string>(
    keys: Record<string, Key>
): Record<Key, number> {
    return Object.fromEntries(
        Object.values(keys).map((key) => [key, 0])
    ) as Record<Key, number>;
}

function countsOf<Key extends string>(
    rows: { key: Key; count: number }[]
): Partial<Record<Key, number>> {
    return Object.fromEntries(
        rows.map((row) => [row.key, row.count])
    ) as Partial<Record<Key, number>>;
}
