import { and, countDistinct, desc, eq, gte, lte, sum } from "drizzle-orm";
import { type Db } from "../../db/client";
import { RunPartRole } from "../auto-assembly/contract";
import { type Catalog } from "../auto-assembly/catalog";
import { getFastenerSet } from "../auto-assembly/fastener-set";
import {
    AssemblySizing,
    FastenerStack,
    HoleResult,
    PickMethod
} from "../auto-assembly/run-summary";
import type { AssemblyPartUsage, AutoAssemblyUsageOut } from "./contract";
import { type DayRange } from "./day";
import {
    dailyAssemblyHoleMetrics,
    dailyAssemblyPartMetrics,
    dailyAssemblyRunMetrics,
    dailyAssemblyStackMetrics,
    dailyFeatureUsers
} from "./schema";
import { AppFeature } from "./usage";

export async function getAutoAssemblyUsage(
    db: Db,
    range: DayRange
): Promise<AutoAssemblyUsageOut> {
    const runs = dailyAssemblyRunMetrics;
    const holes = dailyAssemblyHoleMetrics;
    const stacks = dailyAssemblyStackMetrics;
    const parts = dailyAssemblyPartMetrics;
    const [runRows, holeRows, stackRows, partRows, users, set] =
        await Promise.all([
            db
                .select({
                    pickMethod: runs.pickMethod,
                    sizing: runs.sizing,
                    runs: runs.runs,
                    partialRuns: runs.partialRuns,
                    failedRuns: runs.failedRuns,
                    flippedRuns: runs.flippedRuns,
                    insertedParts: runs.insertedParts,
                    fastenedParts: runs.fastenedParts,
                    replacedScrews: runs.replacedScrews,
                    warnedHoles: runs.warnedHoles
                })
                .from(runs)
                .where(and(gte(runs.day, range.from), lte(runs.day, range.to)))
                .all(),
            db
                .select({
                    key: holes.result,
                    count: sum(holes.holes).mapWith(Number)
                })
                .from(holes)
                .where(
                    and(gte(holes.day, range.from), lte(holes.day, range.to))
                )
                .groupBy(holes.result)
                .all(),
            db
                .select({
                    key: stacks.stack,
                    count: sum(stacks.screws).mapWith(Number)
                })
                .from(stacks)
                .where(
                    and(gte(stacks.day, range.from), lte(stacks.day, range.to))
                )
                .groupBy(stacks.stack)
                .all(),
            db
                .select({
                    role: parts.role,
                    vendor: parts.vendor,
                    size: parts.size,
                    variant: parts.variant,
                    count: sum(parts.count).mapWith(Number)
                })
                .from(parts)
                .where(
                    and(gte(parts.day, range.from), lte(parts.day, range.to))
                )
                .groupBy(parts.role, parts.vendor, parts.size, parts.variant)
                .orderBy(desc(sum(parts.count)))
                .all(),
            db
                .select({ users: countDistinct(dailyFeatureUsers.userId) })
                .from(dailyFeatureUsers)
                .where(
                    and(
                        eq(dailyFeatureUsers.feature, AppFeature.AUTO_ASSEMBLY),
                        gte(dailyFeatureUsers.day, range.from),
                        lte(dailyFeatureUsers.day, range.to)
                    )
                )
                .get(),
            getFastenerSet(db)
        ]);

    const pickMethods = zeroed(PickMethod);
    const sizings = zeroed(AssemblySizing);
    const totals = {
        runs: 0,
        partialRuns: 0,
        failedRuns: 0,
        flippedRuns: 0,
        insertedParts: 0,
        fastenedParts: 0,
        replacedScrews: 0,
        warnedHoles: 0
    };
    for (const { pickMethod, sizing, ...row } of runRows) {
        pickMethods[pickMethod] += row.runs;
        sizings[sizing] += row.runs;
        for (const key of Object.keys(totals) as (keyof typeof totals)[]) {
            totals[key] += row[key];
        }
    }

    return {
        ...totals,
        users: users?.users ?? 0,
        pickMethods,
        sizings,
        holes: { ...zeroed(HoleResult), ...countsOf(holeRows) },
        stacks: { ...zeroed(FastenerStack), ...countsOf(stackRows) },
        parts: partRows.map((row) => named(row, set?.catalog))
    };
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

/** The catalog's names for a part's ids; an id the catalog no longer has stands for itself. */
function named(
    row: Omit<AssemblyPartUsage, "vendorName" | "sizeName" | "variantName">,
    catalog: Catalog | undefined
): AssemblyPartUsage {
    return {
        ...row,
        vendorName: nameIn(catalog?.vendors, row.vendor),
        sizeName: nameIn(catalog?.sizes, row.size),
        variantName: nameIn(variantsOf(row.role, catalog), row.variant)
    };
}

function nameIn(
    list: { id: string; name: string }[] | undefined,
    id: string
): string {
    return list?.find((each) => each.id === id)?.name ?? id;
}

function variantsOf(
    role: RunPartRole,
    catalog: Catalog | undefined
): { id: string; name: string }[] | undefined {
    switch (role) {
        case RunPartRole.SCREW:
            return catalog?.heads;
        case RunPartRole.NUT:
            return catalog?.nutTypes;
        case RunPartRole.SCREW_WASHER:
        case RunPartRole.NUT_WASHER:
            // A washer's name is its type's, the same in every size
            return catalog?.washers.map((washer) => ({
                id: washer.type,
                name: washer.name
            }));
    }
}
