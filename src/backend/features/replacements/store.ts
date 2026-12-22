import { and, count, eq, inArray, isNull, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { HttpStatus } from "http-status-ts";
import { chunkForInArray } from "../../db/chunk";
import { type Db } from "../../db/client";
import { insertables, recentInserts, savedParts } from "../../db/schema";
import { handledError } from "../../lib/api-error";
import type { PartialSelection } from "../configurations/contract";
import { toStoredSelection } from "../configurations/selection";
import {
    getInsertableConfigurations,
    type InsertableConfiguration
} from "../configurations/stored-selections";
import type { LibraryId } from "../library/library-id";
import type { ReplacementIn } from "./contract";
import { matchSelection } from "./match";

/** Every save of one part in one configuration, and what it becomes. */
interface SavedMove {
    from: string;
    /** As stored, so a save changed since it was read is left alone. */
    stored: string | null;
    selection: string | null;
}

interface ReplacementPlan {
    /** The parts asked for, and those they replaced before. */
    replacedIds: string[];
    replacementId: string;
    savedCount: number;
    movingCount: number;
    moves: SavedMove[];
}

const NOTHING_TO_CONFIGURE: InsertableConfiguration = {
    parameters: [],
    records: []
};

/** Reads only, so a preview and the replacement agree on what moves. */
export async function planReplacement(
    db: Db,
    libraryId: LibraryId,
    { insertableIds, replacementId }: ReplacementIn
): Promise<ReplacementPlan> {
    if (insertableIds.includes(replacementId)) {
        throw handledError(
            "A part can't replace itself.",
            HttpStatus.BAD_REQUEST
        );
    }
    const replacement = await db
        .select({ id: insertables.id })
        .from(insertables)
        .where(
            and(
                eq(insertables.id, replacementId),
                eq(insertables.libraryId, libraryId),
                eq(insertables.isVisible, true),
                isNull(insertables.replacedById)
            )
        )
        .get();
    if (!replacement) {
        throw handledError(
            "The replacement must be a visible part of this library.",
            HttpStatus.BAD_REQUEST
        );
    }

    // Whatever these replaced before moves on with them.
    const replacedRows = await Promise.all(
        chunkForInArray(insertableIds).flatMap((ids) =>
            [insertables.id, insertables.replacedById].map((column) =>
                db
                    .select({ id: insertables.id })
                    .from(insertables)
                    .where(
                        and(
                            eq(insertables.libraryId, libraryId),
                            inArray(column, ids)
                        )
                    )
            )
        )
    );
    const replacedIds = [...new Set(replacedRows.flat().map(({ id }) => id))];

    const [configurations, saves] = await Promise.all([
        getInsertableConfigurations(db, [...replacedIds, replacementId]),
        Promise.all(
            chunkForInArray(replacedIds).map((ids) =>
                db
                    .select({
                        insertableId: savedParts.insertableId,
                        stored: sql<string | null>`${savedParts.selection}`,
                        count: count()
                    })
                    .from(savedParts)
                    .where(inArray(savedParts.insertableId, ids))
                    .groupBy(savedParts.insertableId, savedParts.selection)
            )
        )
    ]);
    const target = configurations.get(replacementId) ?? NOTHING_TO_CONFIGURE;

    const plan: ReplacementPlan = {
        replacedIds,
        replacementId,
        savedCount: 0,
        movingCount: 0,
        moves: []
    };
    for (const save of saves.flat()) {
        plan.savedCount += save.count;
        const match = matchSelection(
            save.stored === null
                ? undefined
                : (JSON.parse(save.stored) as PartialSelection),
            configurations.get(save.insertableId) ?? NOTHING_TO_CONFIGURE,
            target
        );
        if (match === undefined) {
            continue;
        }
        plan.movingCount += save.count;
        plan.moves.push({
            from: save.insertableId,
            stored: save.stored,
            selection:
                target.parameters.length === 0
                    ? null
                    : JSON.stringify(
                          toStoredSelection(match, target.parameters)
                      )
        });
    }
    return plan;
}

/** Hides the parts, names what replaced them, and moves the saves that match, all or none. */
export async function applyReplacement(
    db: Db,
    plan: ReplacementPlan
): Promise<void> {
    const { replacedIds, replacementId, moves } = plan;
    const writes: BatchItem<"sqlite">[] = chunkForInArray(replacedIds).flatMap(
        (ids) => [
            db
                .update(insertables)
                .set({ isVisible: false, replacedById: replacementId })
                .where(inArray(insertables.id, ids)),
            db
                .delete(recentInserts)
                .where(inArray(recentInserts.insertableId, ids))
        ]
    );
    // One statement however many configurations move, as one parameter.
    writes.push(
        db
            .update(savedParts)
            .set({
                insertableId: replacementId,
                selection: sql`move.value ->> '$.selection'`
            })
            .from(sql`json_each(${JSON.stringify(moves)}) as move`)
            .where(
                and(
                    eq(savedParts.insertableId, sql`move.value ->> '$.from'`),
                    sql`${savedParts.selection} is move.value ->> '$.stored'`
                )
            )
    );
    await db.batch(writes as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
}
