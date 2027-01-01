import { and, asc, count, eq, gte, max, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { handledError } from "../../lib/api-error";
import { HttpStatus } from "http-status-ts";
import { getApp } from "../../lib/context";
import {
    getLibraryParam,
    getSavedPartParam,
    libraryRoute,
    savedPartRoute
} from "../../lib/route-params";
import { type Db, getDb } from "../../db/client";
import { users, savedParts, insertables } from "../../db/schema";
import { trackSavedSelection } from "../analytics/tracking";
import { toElementPath } from "../../lib/onshape/path";
import {
    getInsertableConfigurations,
    getParametersFor,
    resolveStoredSelection
} from "../configurations/stored-selections";
import { toSelection, toStoredSelection } from "../configurations/selection";
import {
    type ConfigurationParameter,
    type PartialSelection
} from "../configurations/contract";
import {
    cleanSavedPartName,
    MAX_SAVED_PART_NAME_LENGTH,
    MAX_SAVED_PARTS,
    type SavedPart,
    type SavedPartsData
} from "./contract";
import { ScopeKind } from "../cache-versions/contract";
import { partsCache } from "../cache-versions/reader";
import type { LibraryId } from "../library/library-id";
import { z } from "zod";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";

export const savedPartRoutes = getApp();

const savedPartName = z
    .string()
    .transform(cleanSavedPartName)
    .pipe(z.string().min(1).max(MAX_SAVED_PART_NAME_LENGTH));

const selectionBody = z.record(z.string(), z.string());

const createBody = z.object({
    /** Chosen by the client, so the optimistic row and the stored one agree. */
    id: z.string().min(1),
    insertableId: z.string().min(1),
    name: savedPartName,
    /** Absent for the element's own defaults. */
    selection: selectionBody.optional(),
    /** The saved part it goes in front of; absent puts it last. */
    before: z.string().min(1).optional()
});

const updateBody = z.object({
    name: savedPartName.optional(),
    selection: selectionBody.optional(),
    /** The part the selection is of: a replaced part's save moves to its replacement. */
    insertableId: z.string().min(1).optional()
});

const orderBody = z.object({
    order: z.array(z.string()).max(MAX_SAVED_PARTS)
});

function ownedBy(userId: string, libraryId: LibraryId) {
    return and(
        eq(savedParts.userId, userId),
        eq(savedParts.libraryId, libraryId)
    );
}

const replacement = alias(insertables, "replacement");

/** A part's saves are listed while it, or what replaced it, is shown. */
const isListed = or(
    eq(insertables.isVisible, true),
    eq(replacement.isVisible, true)
);

async function getSavedParts(
    db: Db,
    userId: string,
    libraryId: LibraryId
): Promise<SavedPartsData> {
    // A hidden part's saves are kept for when it is shown again, but never sent.
    const rows = await db
        .select({
            id: savedParts.id,
            insertableId: savedParts.insertableId,
            name: savedParts.name,
            selection: savedParts.selection
        })
        .from(savedParts)
        .innerJoin(insertables, eq(insertables.id, savedParts.insertableId))
        .leftJoin(replacement, eq(replacement.id, insertables.replacedById))
        .where(and(ownedBy(userId, libraryId), isListed))
        .orderBy(asc(savedParts.sortOrder))
        .all();

    const configurationsById = await getInsertableConfigurations(
        db,
        rows.map((row) => row.insertableId)
    );

    const out: Record<string, SavedPart> = {};
    const order: string[] = [];
    for (const row of rows) {
        const { selection, configurationKey, record } = resolveStoredSelection(
            row.selection ?? undefined,
            configurationsById.get(row.insertableId)
        );
        out[row.id] = {
            id: row.id,
            insertableId: row.insertableId,
            libraryId,
            name: row.name,
            selection,
            configurationKey,
            record
        };
        order.push(row.id);
    }
    return { savedParts: out, order };
}

/** Whole, so the saved part keeps today's defaults for what it left alone. */
function toSavedSelection(
    selection: PartialSelection,
    parameters: ConfigurationParameter[]
): PartialSelection {
    return toStoredSelection(toSelection(selection, parameters), parameters);
}

/** The sort order a new saved part takes, after making room for it. */
async function makeRoom(
    db: Db,
    userId: string,
    libraryId: LibraryId,
    before: string | undefined
): Promise<number> {
    const next = before
        ? await db
              .select({ sortOrder: savedParts.sortOrder })
              .from(savedParts)
              .where(and(eq(savedParts.id, before), ownedBy(userId, libraryId)))
              .get()
        : undefined;
    if (next) {
        await db
            .update(savedParts)
            .set({ sortOrder: sql`${savedParts.sortOrder} + 1` })
            .where(
                and(
                    ownedBy(userId, libraryId),
                    gte(savedParts.sortOrder, next.sortOrder)
                )
            );
        return next.sortOrder;
    }
    // The highest order, not the count: deletes leave gaps.
    const last = await db
        .select({ highestOrder: max(savedParts.sortOrder) })
        .from(savedParts)
        .where(ownedBy(userId, libraryId))
        .get();
    return (last?.highestOrder ?? -1) + 1;
}

/** GET /api/saved-parts/library/:libraryId?v= */
savedPartRoutes.get(
    "/saved-parts" + libraryRoute(),
    requireSignInMiddleware,
    partsCache(ScopeKind.SAVED),
    async (c) => {
        const userId = await c.var.getUserId();
        const libraryId = getLibraryParam(c);
        const db = getDb(c.env.DB);
        return c.json(await getSavedParts(db, userId, libraryId));
    }
);

/** POST /api/saved-parts/library/:libraryId */
savedPartRoutes.post(
    "/saved-parts" + libraryRoute(),
    requireSignInMiddleware,
    validate("json", createBody),
    async (c) => {
        const libraryId = getLibraryParam(c);
        const userId = await c.var.getUserId();
        const { id, insertableId, name, selection, before } =
            c.req.valid("json");

        const db = getDb(c.env.DB);

        // The saved part references a user row, which a new caller doesn't have yet.
        // The library is named since the dead column's default may not exist.
        await db
            .insert(users)
            .values({ id: userId, libraryId, createdAt: new Date() })
            .onConflictDoNothing();

        // Hidden parts' saves don't count toward the cap, since nobody can remove them.
        const listed = await db
            .select({ value: count() })
            .from(savedParts)
            .innerJoin(insertables, eq(insertables.id, savedParts.insertableId))
            .leftJoin(replacement, eq(replacement.id, insertables.replacedById))
            .where(and(ownedBy(userId, libraryId), isListed))
            .get();
        if ((listed?.value ?? 0) >= MAX_SAVED_PARTS) {
            throw handledError(
                `You can keep up to ${MAX_SAVED_PARTS} saved parts in a library. Delete one to save another.`,
                HttpStatus.CONFLICT
            );
        }

        const stored = selection
            ? toSavedSelection(
                  selection,
                  await getParametersFor(db, insertableId)
              )
            : undefined;
        const sortOrder = await makeRoom(db, userId, libraryId, before);
        await db
            .insert(savedParts)
            .values({
                id,
                userId,
                libraryId,
                insertableId,
                name,
                selection: stored,
                sortOrder,
                createdAt: new Date()
            })
            .onConflictDoNothing();

        return c.json({ success: true });
    }
);

/** POST /api/saved-part/:savedPartId */
savedPartRoutes.post(
    savedPartRoute(),
    requireSignInMiddleware,
    validate("json", updateBody),
    async (c) => {
        const savedPartId = getSavedPartParam(c);
        const { name, selection, insertableId } = c.req.valid("json");
        const userId = await c.var.getUserId();

        const db = getDb(c.env.DB);
        // Scoped to the owner, so another user's saved part matches nothing.
        const owned = and(
            eq(savedParts.id, savedPartId),
            eq(savedParts.userId, userId)
        );
        const row = await db
            .select({
                insertableId: savedParts.insertableId,
                libraryId: insertables.libraryId,
                replacedById: insertables.replacedById
            })
            .from(savedParts)
            .innerJoin(insertables, eq(insertables.id, savedParts.insertableId))
            .where(owned)
            .get();
        if (!row || (name === undefined && selection === undefined)) {
            return c.json({ success: true });
        }

        const savedId = (selection && insertableId) || row.insertableId;
        // Replaced since the client read it, the save is of another part than the selection.
        if (savedId !== row.insertableId && savedId !== row.replacedById) {
            throw handledError(
                "This saved part has moved. Open it again to update it.",
                HttpStatus.CONFLICT
            );
        }
        await db
            .update(savedParts)
            .set({
                name,
                insertableId: savedId,
                selection: selection
                    ? toSavedSelection(
                          selection,
                          await getParametersFor(db, savedId)
                      )
                    : undefined
            })
            .where(owned);
        const saved =
            selection &&
            (await db
                .select({
                    documentId: insertables.documentId,
                    versionId: insertables.versionId,
                    elementId: insertables.elementId
                })
                .from(insertables)
                .where(eq(insertables.id, savedId))
                .get());
        if (saved) {
            await trackSavedSelection(c, {
                libraryId: row.libraryId,
                path: toElementPath(saved),
                insertableId: savedId
            });
        }

        return c.json({ success: true });
    }
);

/** DELETE /api/saved-part/:savedPartId */
savedPartRoutes.delete(savedPartRoute(), requireSignInMiddleware, async (c) => {
    const savedPartId = getSavedPartParam(c);
    const userId = await c.var.getUserId();
    const db = getDb(c.env.DB);

    // Scoped to the owner, so another user's saved part matches nothing.
    await db
        .delete(savedParts)
        .where(
            and(eq(savedParts.id, savedPartId), eq(savedParts.userId, userId))
        );

    return c.json({ success: true });
});

/** POST /api/saved-part-order/library/:libraryId */
savedPartRoutes.post(
    "/saved-part-order" + libraryRoute(),
    requireSignInMiddleware,
    validate("json", orderBody),
    async (c) => {
        const libraryId = getLibraryParam(c);
        const { order: posted } = c.req.valid("json");
        const userId = await c.var.getUserId();

        const db = getDb(c.env.DB);
        // The client never sees a hidden part's saves, so they follow the posted order.
        const stored = await db
            .select({ id: savedParts.id })
            .from(savedParts)
            .where(ownedBy(userId, libraryId))
            .orderBy(asc(savedParts.sortOrder))
            .all();
        const listed = new Set(posted);
        const order = [
            ...posted,
            ...stored.map((row) => row.id).filter((id) => !listed.has(id))
        ];
        // Scoped to the owner, so someone else's saved part matches nothing.
        const writes = order.map((id, i) =>
            db
                .update(savedParts)
                .set({ sortOrder: i })
                .where(
                    and(eq(savedParts.id, id), eq(savedParts.userId, userId))
                )
        );
        // One round trip for the whole reorder; `batch` will not take an empty one.
        if (writes.length > 0) {
            await db.batch([writes[0], ...writes.slice(1)]);
        }

        return c.json({ success: true });
    }
);
