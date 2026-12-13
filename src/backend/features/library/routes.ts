import { eq } from "drizzle-orm";
import { CachePolicy, cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import { getLibraryParam, libraryRoute } from "../../lib/route-params";
import { getDb } from "../../db/client";
import { libraries } from "../../db/schema";
import { getLibraryOut, rebuildSearchDb, searchIndexKey } from "./db";
import { getCacheVersion } from "../featurescripts/store";
import { LibraryId } from "./library-id";
import { type VersionsOut } from "./contract";

export const libraryRoutes = getApp();

/** GET /api/versions — every cache version the app keys its `?v=` by. */
libraryRoutes.get("/versions", cacheMiddleware(), async (c) => {
    const db = getDb(c.env.DB);
    const [rows, featureScripts] = await Promise.all([
        db
            .select({ id: libraries.id, cacheVersion: libraries.cacheVersion })
            .from(libraries),
        getCacheVersion(db)
    ]);
    const stored = new Map(rows.map((row) => [row.id, row.cacheVersion]));
    const versions = Object.fromEntries(
        Object.values(LibraryId).map((libraryId) => [
            libraryId,
            stored.get(libraryId) ?? 0
        ])
    ) as Record<LibraryId, number>;
    return c.json({
        libraries: versions,
        featureScripts
    } satisfies VersionsOut);
});

/** GET /api/library-version/library/:libraryId — one library's version, for the `fs` tooling. */
libraryRoutes.get(
    "/library-version" + libraryRoute(),
    cacheMiddleware(),
    async (c) => {
        const db = getDb(c.env.DB);
        const library = await db
            .select({ cacheVersion: libraries.cacheVersion })
            .from(libraries)
            .where(eq(libraries.id, getLibraryParam(c)))
            .get();

        return c.json({ version: library?.cacheVersion ?? 0 });
    }
);

/** GET /api/library-data/library/:libraryId?v=:cacheVersion */
libraryRoutes.get(
    "/library-data" + libraryRoute(),
    cacheMiddleware(CachePolicy.PUBLIC_CACHE),
    async (c) => {
        const libraryId = getLibraryParam(c);
        const db = getDb(c.env.DB);
        return c.json(await getLibraryOut(db, libraryId));
    }
);

/** GET /api/search-db/library/:libraryId?v=:cacheVersion. No `Content-Encoding`: the runtime compresses. */
libraryRoutes.get(
    "/search-db" + libraryRoute(),
    cacheMiddleware(CachePolicy.PUBLIC_CACHE),
    async (c) => {
        const libraryId = getLibraryParam(c);

        const object = await c.env.BLOB.get(searchIndexKey(libraryId));
        if (!object) {
            // Not built in this deploy's shape yet.
            const searchDb = await rebuildSearchDb(
                c.env.BLOB,
                getDb(c.env.DB),
                libraryId
            );
            return new Response(searchDb, {
                headers: { "Content-Type": "application/json" }
            });
        }

        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set("etag", object.httpEtag);
        return new Response(object.body, { headers });
    }
);
