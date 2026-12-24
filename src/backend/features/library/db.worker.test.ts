import { env } from "cloudflare:workers";
import { asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "../../db/client";
import {
    groups,
    insertables,
    libraries,
    PLACEHOLDER_VERSION_ID
} from "../../db/schema";
import { RENDERER_VERSION } from "../generated-parts/render-contract";
import {
    resetDb,
    seedGroup,
    seedInsertable,
    seedLibrary,
    TEST_GROUP_ID,
    TEST_LIBRARY_ID
} from "../../../__test_utils__";
import {
    bumpLibraryVersion,
    getLibraryOut,
    orderGroup,
    placeNewGroup,
    rebuildSearchDb
} from "./db";

const db = getDb(env.DB);

/** Mirrors what the load writes once `placeNewGroup` has made room. */
async function insertGroupAt(id: string, sortOrder: number): Promise<void> {
    await db.insert(groups).values({
        id,
        libraryId: TEST_LIBRARY_ID,
        documentId: `doc-${id}`,
        name: id,
        versionId: "v1",
        sortOrder
    });
}

describe("bumpLibraryVersion", () => {
    beforeEach(() => resetDb(db));

    const readVersion = async () =>
        (
            await db
                .select({ cacheVersion: libraries.cacheVersion })
                .from(libraries)
                .where(eq(libraries.id, TEST_LIBRARY_ID))
                .get()
        )?.cacheVersion;

    // A reset database counts from the start, where a browser may hold another's responses
    it("moves to the time, never to a version an earlier database had", async () => {
        await seedLibrary(db);
        await db
            .update(libraries)
            .set({ cacheVersion: 2 })
            .where(eq(libraries.id, TEST_LIBRARY_ID));
        const before = Date.now();

        await bumpLibraryVersion(db, TEST_LIBRARY_ID);

        expect(await readVersion()).toBeGreaterThanOrEqual(before);
    });

    it("still moves past a version later than the time", async () => {
        await seedLibrary(db);
        const ahead = Date.now() + 60_000;
        await db
            .update(libraries)
            .set({ cacheVersion: ahead })
            .where(eq(libraries.id, TEST_LIBRARY_ID));

        const version = await bumpLibraryVersion(db, TEST_LIBRARY_ID);

        expect(await readVersion()).toBe(ahead + 1);
        expect(version).toBe(ahead + 1);
    });
});

describe("placeNewGroup", () => {
    beforeEach(() => resetDb(db));

    it("returns the end position and leaves existing groups untouched by default", async () => {
        await seedGroup(db, TEST_GROUP_ID); // sortOrder 0

        const sortOrder = await placeNewGroup(db, TEST_LIBRARY_ID, undefined);
        expect(sortOrder).toBe(1);

        const rows = await db
            .select()
            .from(groups)
            .orderBy(asc(groups.sortOrder))
            .all();
        expect(rows.map((r) => r.id)).toEqual([TEST_GROUP_ID]);
        expect(rows[0].sortOrder).toBe(0);
    });

    it("returns a position directly after selectedGroupId, renumbering later groups", async () => {
        await seedLibrary(db, TEST_LIBRARY_ID);
        await insertGroupAt("g1", 0);
        await insertGroupAt("g2", 1);
        await insertGroupAt("g3", 2);

        // Open a slot right after g1.
        const sortOrder = await placeNewGroup(db, TEST_LIBRARY_ID, "g1");
        expect(sortOrder).toBe(1);

        const rows = await db
            .select()
            .from(groups)
            .orderBy(asc(groups.sortOrder))
            .all();
        expect(rows.map((r) => r.id)).toEqual(["g1", "g2", "g3"]);
        expect(rows.map((r) => r.sortOrder)).toEqual([0, 2, 3]);
    });
});

describe("rebuildSearchDb", () => {
    beforeEach(async () => {
        await resetDb(db);
    });

    it("indexes an unconfigurable insertable's part number", async () => {
        await seedGroup(db);
        await seedInsertable(db, {
            partMetadata: {
                partNumber: "WCP-0405",
                name: "2x1 Tube",
                description: undefined,
                material: undefined,
                vendor: undefined,
                hasMultipleParts: false,
                isOpenComposite: false
            }
        });

        const searchDb = await rebuildSearchDb(env.BLOB, db, TEST_LIBRARY_ID);

        expect(searchDb).toContain("WCP-0405");
    });
});

describe("getLibraryOut", () => {
    beforeEach(() => resetDb(db));

    it("includes a shell group whose load never finished", async () => {
        await seedGroup(db, TEST_GROUP_ID, TEST_LIBRARY_ID, {
            versionId: PLACEHOLDER_VERSION_ID,
            lastLoadedAt: null
        });

        const library = await getLibraryOut(db, TEST_LIBRARY_ID);

        expect(library.groupOrder).toEqual([TEST_GROUP_ID]);
        const shell = library.groups[TEST_GROUP_ID];
        expect(shell.isLoaded).toBe(false);
        // No version to link to, so the path stops at the document.
        expect(shell.path).toEqual({ documentId: `doc-${TEST_GROUP_ID}` });
    });

    it("names an insertable's folder only when its group is shown by folder", async () => {
        await seedGroup(db, TEST_GROUP_ID, TEST_LIBRARY_ID, {
            showFolders: true
        });
        await seedGroup(db, "flat-group");
        await seedInsertable(db, { id: "in-folder", folder: "Gears" });
        await seedInsertable(db, {
            id: "flat",
            groupId: "flat-group",
            elementId: "flat-element",
            folder: "Gears"
        });

        const library = await getLibraryOut(db, TEST_LIBRARY_ID);

        expect(library.insertables["in-folder"].folder).toBe("Gears");
        expect(library.insertables.flat.folder).toBeUndefined();
    });

    it("names a generated part's thumbnails at the current renderer, whichever placed it", async () => {
        await seedGroup(db);
        const url = "/api/thumbnail/70x40/el?v=mv";
        const generated = await seedInsertable(db, {
            partSet: "bearings",
            studioKey: "bearing",
            smallThumbnailUrl: `${url}&r=1`
        });
        const read = async () =>
            (await getLibraryOut(db, TEST_LIBRARY_ID)).insertables[generated]
                .smallThumbnailUrl;
        expect(await read()).toBe(`${url}&r=${RENDERER_VERSION}`);

        await db.update(insertables).set({ smallThumbnailUrl: url });
        expect(await read()).toBe(url);
    });

    it("pins a loaded group's path to its version", async () => {
        await seedGroup(db);

        const library = await getLibraryOut(db, TEST_LIBRARY_ID);

        const loaded = library.groups[TEST_GROUP_ID];
        expect(loaded.isLoaded).toBe(true);
        expect(loaded.path).toEqual({
            documentId: `doc-${TEST_GROUP_ID}`,
            instanceId: "inst-1",
            instanceType: "v"
        });
    });
});

describe("orderGroup", () => {
    const rows = [
        { name: "Spur 20T", folder: "Gears" },
        { name: "Hub", folder: null },
        { name: "Bolt", folder: "Hardware" },
        { name: "Spur 12T", folder: "Gears" },
        { name: "Axle", folder: null }
    ];
    const names = (ordered: typeof rows) => ordered.map((row) => row.name);

    it("keeps tab order when folders are not shown", () => {
        expect(
            names(
                orderGroup(rows, {
                    sortAlphabetically: false,
                    showFolders: false
                })
            )
        ).toEqual(["Spur 20T", "Hub", "Bolt", "Spur 12T", "Axle"]);
    });

    it("puts the top level first, then each folder where its first tab is", () => {
        expect(
            names(
                orderGroup(rows, {
                    sortAlphabetically: false,
                    showFolders: true
                })
            )
        ).toEqual(["Hub", "Axle", "Spur 20T", "Spur 12T", "Bolt"]);
    });

    it("sorts by name within each folder", () => {
        expect(
            names(
                orderGroup(rows, {
                    sortAlphabetically: true,
                    showFolders: true
                })
            )
        ).toEqual(["Axle", "Hub", "Spur 12T", "Spur 20T", "Bolt"]);
    });
});
