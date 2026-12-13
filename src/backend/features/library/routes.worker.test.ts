import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import {
    TEST_GROUP_ID,
    TEST_PART_STUDIO_ID,
    TEST_LIBRARY_ID,
    createTestApp,
    jsonRequest,
    resetDb,
    seedTestData,
    seedConfiguration,
    TEST_PARAMETERS,
    seedLibrary
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { bumpLibraryVersion, rebuildSearchDb, searchIndexKey } from "./db";
import { LibraryOut, type VersionsOut } from "./contract";
import { LibraryId } from "./library-id";

const db = getDb(env.DB);

describe("library routes", () => {
    beforeEach(async () => {
        await resetDb(db);
        // The R2 bucket persists across tests in this file; clear the index.
        await env.BLOB.delete(searchIndexKey(TEST_LIBRARY_ID));
    });

    it("GET /library-data returns groups and insertables", async () => {
        await seedTestData(db);
        await seedConfiguration(db, TEST_PART_STUDIO_ID);
        const app = createTestApp();

        const res = await app.request(
            `/api/library-data/library/${TEST_LIBRARY_ID}?v=1`,
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(200);

        const body: LibraryOut = await res.json();

        expect(body.groupOrder).toContain(TEST_GROUP_ID);
        expect(Object.keys(body.insertables)).toContain(TEST_PART_STUDIO_ID);
        expect(body.insertables[TEST_PART_STUDIO_ID].isConfigurable).toBe(true);
    });

    it("marks an insertable with no parameters as not configurable", async () => {
        await seedTestData(db);
        const app = createTestApp();

        const res = await app.request(
            `/api/library-data/library/${TEST_LIBRARY_ID}?v=1`,
            jsonRequest("GET"),
            env
        );
        const body: LibraryOut = await res.json();

        expect(body.insertables[TEST_PART_STUDIO_ID].isConfigurable).toBe(
            false
        );
    });

    it("carries no configuration payload; it is fetched per insertable", async () => {
        await seedTestData(db);
        await seedConfiguration(db, TEST_PART_STUDIO_ID);
        const app = createTestApp();

        const res = await app.request(
            `/api/library-data/library/${TEST_LIBRARY_ID}?v=1`,
            jsonRequest("GET"),
            env
        );
        const body = await res.text();

        // Parameters are fetched per insertable, not sent with the library.
        expect(body).not.toContain(TEST_PARAMETERS[0].name);
        expect(body).not.toContain("parameters");
        expect(body).not.toContain("records");
    });

    it("GET /search-db serves the library's index from R2 as plain JSON", async () => {
        await seedTestData(db);
        await seedConfiguration(db, TEST_PART_STUDIO_ID);
        await rebuildSearchDb(env.BLOB, db, TEST_LIBRARY_ID);
        const app = createTestApp();

        const res = await app.request(
            `/api/search-db/library/${TEST_LIBRARY_ID}?v=1`,
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(200);
        // The runtime would compress it again.
        expect(res.headers.get("Content-Encoding")).toBeNull();
        expect(res.headers.get("Content-Type")).toBe("application/json");

        // The body is the serialized MiniSearch index (a JSON object).
        const parsed: { documentCount: number } = await res.json();
        expect(parsed.documentCount).toBeGreaterThan(0);
    });

    // Every library misses the first time a deploy with a new index shape reads it.
    it("GET /search-db builds the index when there is none", async () => {
        await seedTestData(db);
        const app = createTestApp();

        const res = await app.request(
            `/api/search-db/library/${TEST_LIBRARY_ID}?v=1`,
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(200);
        expect(
            await env.BLOB.head(searchIndexKey(TEST_LIBRARY_ID))
        ).not.toBeNull();
    });

    it("GET /versions answers every library's version, 0 for one with no row yet", async () => {
        await seedLibrary(db);
        const version = await bumpLibraryVersion(db, TEST_LIBRARY_ID);
        const app = createTestApp();

        const res = await app.request("/api/versions", jsonRequest("GET"), env);
        expect(res.status).toBe(200);
        const body: VersionsOut = await res.json();
        expect(body.libraries[TEST_LIBRARY_ID]).toBe(version);
        expect(body.libraries[LibraryId.MKCAD]).toBe(0);
        expect(body.featureScripts).toBe(0);
        // Must stay fresh: it is what moves every other versioned url.
        expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    });

    it("GET /library-version returns the library's version", async () => {
        await seedLibrary(db);
        const app = createTestApp();

        const res = await app.request(
            `/api/library-version/library/${TEST_LIBRARY_ID}`,
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ version: 0 });
        // Must stay fresh: it is what busts every other library response.
        expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    });

    it("GET /library-version reports 0 for a library with no row yet", async () => {
        const app = createTestApp();

        const res = await app.request(
            `/api/library-version/library/${LibraryId.MKCAD}`,
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ version: 0 });
    });

    it("caches version-keyed responses immutably", async () => {
        await seedTestData(db);
        await rebuildSearchDb(env.BLOB, db, TEST_LIBRARY_ID);
        const app = createTestApp();

        for (const path of ["library-data", "search-db"]) {
            const res = await app.request(
                `/api/${path}/library/${TEST_LIBRARY_ID}?v=3`,
                jsonRequest("GET"),
                env
            );
            expect(res.status).toBe(200);
            expect(res.headers.get("Cache-Control")).toBe(
                "public, max-age=31536000, immutable"
            );
        }
    });

    it.each(["library-data", "search-db"])(
        "rejects a %s request with no cache version",
        async (path) => {
            await seedTestData(db);
            const app = createTestApp();

            const res = await app.request(
                `/api/${path}/library/${TEST_LIBRARY_ID}`,
                jsonRequest("GET"),
                env
            );
            expect(res.status).toBe(400);
        }
    );

    it("rejects an unknown library", async () => {
        const app = createTestApp();

        const res = await app.request(
            "/api/library-data/library/not-a-library?v=1",
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(400);
    });
});
