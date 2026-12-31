/** Past robots: which season each played in, and how it did. */
import { eq, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import type { DesignRecord } from "./records-contract";
import { designRecords } from "./schema";

type RecordRow = typeof designRecords.$inferSelect;

function toRecord({
    season,
    builtBy,
    results,
    cadUrl
}: RecordRow): DesignRecord {
    return {
        season,
        builtBy: builtBy ?? undefined,
        results: results ?? undefined,
        cadUrl: cadUrl ?? undefined
    };
}

/** Those of each robot that played. */
export async function getRecords(
    db: Db,
    designIds: string[]
): Promise<Map<string, DesignRecord>> {
    const rows = await db
        .select()
        .from(designRecords)
        .where(
            // One parameter, since a statement takes at most 100
            sql`${designRecords.designId} in (select value from json_each(${JSON.stringify(designIds)}))`
        );
    return new Map(rows.map((row) => [row.designId, toRecord(row)]));
}

export async function saveRecord(
    db: Db,
    designId: string,
    { season, builtBy, results, cadUrl }: DesignRecord
): Promise<void> {
    const row = {
        season,
        builtBy: builtBy ?? null,
        results: results ?? null,
        cadUrl: cadUrl ?? null
    };
    await db
        .insert(designRecords)
        .values({ designId, ...row })
        .onConflictDoUpdate({ target: designRecords.designId, set: row });
}

export async function deleteRecord(db: Db, designId: string): Promise<void> {
    await db.delete(designRecords).where(eq(designRecords.designId, designId));
}
