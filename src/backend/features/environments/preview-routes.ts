import { HttpStatus } from "http-status-ts";
import z from "zod";
import { forbiddenError, internalError } from "../../lib/api-error";
import { cacheMiddleware } from "../../lib/cache";
import { getApp, type AppContext } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import { getSessionId } from "../auth/session";
import { isPreview } from "./choice";
import { SEED_PREVIEW } from "./names";
import {
    archiveRenderSources,
    copyObjectsPage,
    deletePage,
    finalizeSeed,
    getSeedStatus,
    markArchived,
    restoreRenderSources,
    SEED_BLOB_PREFIX,
    startSeedBuild
} from "./seed";
import { SEED_MANIFEST } from "./seed-documents";

/**
 * A Preview's own upkeep, and the seed's build in the seed's Preview; mounted
 * at /api. What a Preview holds is disposable test data, so CI's upkeep routes
 * need no secret.
 */
export const previewRoutes = getApp();

function notFound(): Error {
    return internalError("Not found", HttpStatus.NOT_FOUND);
}

function requirePreview(c: AppContext): void {
    if (!isPreview(c)) throw notFound();
}

function requireSeedPreview(c: AppContext): void {
    if (!isPreview(c) || c.env.PREVIEW_NAME !== SEED_PREVIEW) throw notFound();
}

async function requireOwner(c: AppContext): Promise<void> {
    if (
        !c.env.OWNER_USER_ID ||
        (await c.var.getUserId()) !== c.env.OWNER_USER_ID
    ) {
        throw forbiddenError("Only the owner builds the seed.");
    }
}

function seedArchive(c: AppContext): R2Bucket {
    if (!c.env.SEED) throw notFound();
    return c.env.SEED;
}

const CursorQuery = z.object({ cursor: z.string().optional() });

/**
 * POST /api/preview/restore-seed?cursor=: copies a page of the seed's
 * thumbnails in, after its render sources on the first.
 */
previewRoutes.post(
    "/preview/restore-seed",
    validate("query", CursorQuery),
    async (c) => {
        requirePreview(c);
        const { cursor } = c.req.valid("query");
        if (cursor === undefined) {
            await restoreRenderSources(seedArchive(c), c.env.PARTS);
        }
        return c.json(
            await copyObjectsPage(
                seedArchive(c),
                c.env.BLOB,
                SEED_BLOB_PREFIX,
                "",
                cursor
            )
        );
    }
);

/** POST /api/preview/teardown: empties a page of the buckets, which R2 won't delete otherwise. */
previewRoutes.post("/preview/teardown", async (c) => {
    requirePreview(c);
    const emptied =
        (await deletePage(c.env.BLOB)) && (await deletePage(c.env.PARTS));
    return c.json({ emptied });
});

/** GET /api/seed/status: Rebuild seed polls it until `archived`. */
previewRoutes.get("/seed/status", cacheMiddleware(), async (c) => {
    requireSeedPreview(c);
    return c.json(await getSeedStatus(c.env));
});

/** POST /api/seed/build: loads seed.toml's documents as the owner. */
previewRoutes.post("/seed/build", requireSignInMiddleware, async (c) => {
    requireSeedPreview(c);
    await requireOwner(c);
    await startSeedBuild(c.env, SEED_MANIFEST, getSessionId(c));
    return c.json({});
});

/** POST /api/seed/finalize: strips what a person left, and adds made-up usage. */
previewRoutes.post("/seed/finalize", requireSignInMiddleware, async (c) => {
    requireSeedPreview(c);
    await requireOwner(c);
    return c.json(await finalizeSeed(c.env, SEED_MANIFEST.groups));
});

/**
 * POST /api/seed/archive?cursor=: copies a page of thumbnails to the archive,
 * after the render sources on the first.
 */
previewRoutes.post(
    "/seed/archive",
    requireSignInMiddleware,
    validate("query", CursorQuery),
    async (c) => {
        requireSeedPreview(c);
        await requireOwner(c);
        const { cursor } = c.req.valid("query");
        const archive = seedArchive(c);
        if (cursor === undefined) {
            while (!(await deletePage(archive, SEED_BLOB_PREFIX))) {
                // The last build's thumbnails go first.
            }
            await archiveRenderSources(c.env, archive);
        }
        const page = await copyObjectsPage(
            c.env.BLOB,
            archive,
            "",
            SEED_BLOB_PREFIX,
            cursor
        );
        if (page.cursor === undefined) await markArchived(c.env.KV);
        return c.json(page);
    }
);
