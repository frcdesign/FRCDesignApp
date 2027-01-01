import { sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import type { LibraryId } from "../library/library-id";
import {
    dailyConfigurationMetrics,
    dailyInsertableMetrics,
    dailyInsertableUsers,
    insertableStats
} from "./schema";

/**
 * Counts a part's use on one tab as the use of the tab it's in now, so it keeps
 * its history. A row the new tab already has stays as it is.
 */
export async function moveUsage(
    db: Db,
    libraryId: LibraryId,
    from: string,
    to: string
): Promise<void> {
    const tables = [
        insertableStats,
        dailyInsertableMetrics,
        dailyInsertableUsers,
        dailyConfigurationMetrics
    ];
    for (const table of tables) {
        await db.run(
            sql`update or ignore ${table} set element_id = ${to} where library_id = ${libraryId} and element_id = ${from}`
        );
    }
}
