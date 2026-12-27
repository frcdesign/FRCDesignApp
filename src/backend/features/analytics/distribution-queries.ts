/** How usage spreads across people, all time: aggregates only, as every analytics read. */
import { count, sum } from "drizzle-orm";
import { type Db } from "../../db/client";
import { savedParts } from "../../db/schema";
import { userStats } from "./schema";
import { type DistributionsOut } from "./contract";
import { toHistogram } from "./histogram";

/** Among everybody who used a part: their uses, and how many parts they saved. */
export async function getDistributions(db: Db): Promise<DistributionsOut> {
    const [uses, savedCounts] = await Promise.all([
        db
            .select({
                userId: userStats.userId,
                uses: sum(userStats.useCount).mapWith(Number)
            })
            .from(userStats)
            .groupBy(userStats.userId)
            .all(),
        db
            .select({ userId: savedParts.userId, saved: count() })
            .from(savedParts)
            .groupBy(savedParts.userId)
            .all()
    ]);
    const savedByUser = new Map(
        savedCounts.map((row) => [row.userId, row.saved])
    );
    return {
        users: uses.length,
        usesPerUser: toHistogram(
            uses.map((row) => row.uses),
            true
        ),
        savedPerUser: toHistogram(
            uses.map((row) => savedByUser.get(row.userId) ?? 0),
            true
        )
    };
}
