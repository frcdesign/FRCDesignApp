import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import {
    TEST_LIBRARY_ID,
    TEST_USER_ID,
    createTestApp,
    jsonRequest,
    readInsertable,
    resetDb,
    seedGroup,
    seedInsertable,
    seedSavedPart
} from "../../../__test_utils__";
import {
    configurationRecord,
    enumParam
} from "../../../__test_utils__/configuration-fixtures";
import { getDb } from "../../db/client";
import { configurations, recentInserts, savedParts } from "../../db/schema";
import { AccessLevel } from "../auth/access-level";
import type { PartialSelection } from "../configurations/contract";

const db = getDb(env.DB);

/** A part whose one parameter picks its part number. */
async function seedPart(
    id: string,
    partNumbers: Record<string, string>
): Promise<void> {
    await seedInsertable(db, { id, elementId: `tab-${id}` });
    const parameter = `${id}-size`;
    await db.insert(configurations).values({
        insertableId: id,
        parameters: [enumParam(parameter, Object.keys(partNumbers))],
        records: Object.entries(partNumbers).map(([option, partNumber]) =>
            configurationRecord({ values: { [parameter]: option }, partNumber })
        )
    });
}

async function seedSave(
    insertableId: string,
    selection: PartialSelection | null,
    userId = TEST_USER_ID
): Promise<string> {
    const id = await seedSavedPart(db, insertableId, userId);
    await db.update(savedParts).set({ selection }).where(eq(savedParts.id, id));
    return id;
}

function readSave(id: string) {
    return db.select().from(savedParts).where(eq(savedParts.id, id)).get();
}

function preview(insertableIds: string[], replacementId: string) {
    const query = new URLSearchParams({
        insertableIds: insertableIds.join(","),
        replacementId
    });
    return createTestApp().request(
        `/api/replacement-preview/library/${TEST_LIBRARY_ID}?${query}`,
        jsonRequest("GET"),
        env
    );
}

function replace(
    insertableIds: string[],
    replacementId: string,
    app = createTestApp()
) {
    return app.request(
        `/api/replace-insertables/library/${TEST_LIBRARY_ID}`,
        jsonRequest("POST", { insertableIds, replacementId }),
        env
    );
}

describe("replacing parts", () => {
    beforeEach(async () => {
        await resetDb(db);
        await seedGroup(db);
        await seedPart("bolt", { short: "B-1", long: "B-2", odd: "B-3" });
        await seedPart("nut", { plain: "N-1" });
        await seedPart("screw", { a: "B-1", b: "B-2", c: "N-1" });
    });

    it("moves every user's matching saves of several parts, as previewed", async () => {
        const long = await seedSave("bolt", { "bolt-size": "long" });
        const others = await seedSave("bolt", { "bolt-size": "long" }, "other");
        // Stored with no selection, a save is at the part's defaults.
        const plain = await seedSave("nut", null);
        const odd = await seedSave("bolt", { "bolt-size": "odd" });

        const counts = { savedCount: 4, movingCount: 3 };
        const previewed = await preview(["bolt", "nut"], "screw");
        expect(await previewed.json()).toEqual(counts);
        expect((await readInsertable(db, "bolt"))?.isVisible).toBe(true);

        const res = await replace(["bolt", "nut"], "screw");
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual(counts);

        for (const id of [long, others]) {
            expect(await readSave(id)).toMatchObject({
                insertableId: "screw",
                selection: { "screw-size": "b" }
            });
        }
        expect(await readSave(plain)).toMatchObject({
            insertableId: "screw",
            selection: { "screw-size": "c" }
        });
        expect(await readSave(odd)).toMatchObject({
            insertableId: "bolt",
            selection: { "bolt-size": "odd" }
        });
        for (const id of ["bolt", "nut"]) {
            expect(await readInsertable(db, id)).toMatchObject({
                isVisible: false,
                replacedById: "screw"
            });
        }
    });

    it("clears the replaced parts' recents, and no others", async () => {
        const id = await seedSave("bolt", null);
        await db.insert(recentInserts).values(
            ["bolt", "screw"].map((insertableId) => ({
                id: `recent-${insertableId}`,
                userId: TEST_USER_ID,
                libraryId: TEST_LIBRARY_ID,
                insertableId,
                selection: {},
                insertedAt: new Date()
            }))
        );

        await replace(["bolt"], "screw");

        const recents = await db.select().from(recentInserts).all();
        expect(recents.map((recent) => recent.insertableId)).toEqual(["screw"]);
        expect((await readSave(id))?.insertableId).toBe("screw");
    });

    it("moves on what the part had replaced before", async () => {
        const odd = await seedSave("bolt", { "bolt-size": "odd" });
        await replace(["bolt"], "screw");
        await seedPart("fastener", { x: "B-3" });

        await replace(["screw"], "fastener");

        expect((await readInsertable(db, "bolt"))?.replacedById).toBe(
            "fastener"
        );
        expect(await readSave(odd)).toMatchObject({
            insertableId: "fastener",
            selection: { "fastener-size": "x" }
        });
    });

    it("drops the selection when the replacement has nothing to configure", async () => {
        await seedInsertable(db, { id: "old", elementId: "tab-old" });
        await seedInsertable(db, { id: "new", elementId: "tab-new" });
        const id = await seedSave("old", null);

        await replace(["old"], "new");

        expect(await readSave(id)).toMatchObject({
            insertableId: "new",
            selection: null
        });
    });

    it("refuses a replacement that is itself replaced, hidden, missing, or being replaced", async () => {
        await seedInsertable(db, {
            id: "hidden",
            elementId: "tab-hidden",
            isVisible: false
        });
        await replace(["nut"], "screw");

        for (const id of ["nut", "hidden", "missing", "bolt"]) {
            expect((await replace(["bolt"], id)).status).toBe(400);
        }
        expect((await readInsertable(db, "bolt"))?.isVisible).toBe(true);
    });

    it("refuses someone who can't edit the library", async () => {
        const app = createTestApp({ accessLevel: AccessLevel.USER });
        expect((await replace(["bolt"], "screw", app)).status).toBe(403);
    });

    it("lets the part go when its replacement is deleted, or it is shown again", async () => {
        await replace(["bolt", "nut"], "screw");

        await createTestApp().request(
            `/api/set-insertable-visibility/library/${TEST_LIBRARY_ID}`,
            jsonRequest("POST", { insertableIds: ["nut"], isVisible: true }),
            env
        );
        expect(await readInsertable(db, "nut")).toMatchObject({
            isVisible: true,
            replacedById: null
        });

        await db.run("delete from insertables where id = 'screw'");
        expect((await readInsertable(db, "bolt"))?.replacedById).toBeNull();
    });

    it("lists a save that didn't move, until it is configured as the replacement", async () => {
        const odd = await seedSave("bolt", { "bolt-size": "odd" });
        await replace(["bolt"], "screw");
        const app = createTestApp();
        const list = async () => {
            const res = await app.request(
                `/api/saved-parts/library/${TEST_LIBRARY_ID}`,
                jsonRequest("GET"),
                env
            );
            const body: { order: string[] } = await res.json();
            return body;
        };
        expect((await list()).order).toEqual([odd]);

        const update = (insertableId: string) =>
            app.request(
                `/api/saved-part/${odd}`,
                jsonRequest("POST", {
                    insertableId,
                    selection: { "screw-size": "b" }
                }),
                env
            );
        expect((await update("nut")).status).toBe(409);
        expect(await readSave(odd)).toMatchObject({
            insertableId: "bolt",
            selection: { "bolt-size": "odd" }
        });

        expect((await update("screw")).status).toBe(200);
        expect(await readSave(odd)).toMatchObject({
            insertableId: "screw",
            selection: { "screw-size": "b" }
        });
        // A menu still open on the replaced part holds the wrong part's options.
        expect((await update("bolt")).status).toBe(409);
    });
});
