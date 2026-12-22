import { z } from "zod";
import { getDb } from "../../db/client";
import { cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import { getLibraryParam, libraryRoute } from "../../lib/route-params";
import { validate } from "../../lib/validate";
import { requireEditorMiddleware } from "../auth/guards";
import { recheckVisibility } from "../build-checker/visibility";
import { bumpLibraryVersion, rebuildSearchDb } from "../library/db";
import { MAX_REPLACED_PARTS, type ReplacementPreviewOut } from "./contract";
import { applyReplacement, planReplacement } from "./store";

export const replacementRoutes = getApp();

const replacedIds = z.array(z.string().min(1)).min(1).max(MAX_REPLACED_PARTS);

const replacementBody = z.object({
    insertableIds: replacedIds,
    replacementId: z.string().min(1)
});

const previewQuery = z.object({
    /** Comma-separated. */
    insertableIds: z
        .string()
        .transform((ids) => ids.split(","))
        .pipe(replacedIds),
    replacementId: z.string().min(1)
});

/** GET /api/replacement-preview/library/:libraryId?insertableIds=&replacementId= */
replacementRoutes.get(
    "/replacement-preview" + libraryRoute(),
    requireEditorMiddleware,
    cacheMiddleware(),
    validate("query", previewQuery),
    async (c) => {
        const { savedCount, movingCount } = await planReplacement(
            getDb(c.env.DB),
            getLibraryParam(c),
            c.req.valid("query")
        );
        return c.json({
            savedCount,
            movingCount
        } satisfies ReplacementPreviewOut);
    }
);

/** POST /api/replace-insertables/library/:libraryId */
replacementRoutes.post(
    "/replace-insertables" + libraryRoute(),
    requireEditorMiddleware,
    validate("json", replacementBody),
    async (c) => {
        const libraryId = getLibraryParam(c);
        const db = getDb(c.env.DB);

        const plan = await planReplacement(db, libraryId, c.req.valid("json"));
        await applyReplacement(db, plan);
        await recheckVisibility(db, libraryId);

        // Before the bump, which makes /search-db immutable for a year.
        await rebuildSearchDb(c.env.BLOB, db, libraryId);
        await bumpLibraryVersion(db, libraryId);
        return c.json({
            savedCount: plan.savedCount,
            movingCount: plan.movingCount
        } satisfies ReplacementPreviewOut);
    }
);
