import {
    type ConfigurationKey,
    type SearchRecord
} from "../configurations/contract";
import { asc, eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { configurations, insertables, savedParts } from "../../db/schema";
import { ElementType } from "../../lib/onshape/element-type";
import { MAX_SAVED_PART_NAME_LENGTH, MAX_SAVED_PARTS } from "./contract";
import { EventType } from "../analytics/usage";
import {
    configurationRecord,
    quantityParam,
    derivationParam
} from "../../../__test_utils__/configuration-fixtures";

const partMetadata = (partNumber: string) =>
    configurationRecord({ partNumber });
import { ApiErrorKind } from "../../lib/api-error";
import {
    loggedEvents,
    TEST_ASSEMBLY_ID,
    TEST_GROUP_ID,
    TEST_LIBRARY_ID,
    TEST_PART_STUDIO_PATH,
    TEST_PART_STUDIO_ID,
    createTestApp,
    jsonRequest,
    resetDb,
    seedAssembly,
    seedConfiguration,
    seedSavedPart,
    seedGroup,
    seedPartStudio,
    seedUser,
    seedTestData
} from "../../../__test_utils__";
import { getDb } from "../../db/client";

const db = getDb(env.DB);
const savedPartsUrl = `/api/saved-parts/library/${TEST_LIBRARY_ID}`;

interface SavedPartsBody {
    savedParts: Record<
        string,
        {
            insertableId: string;
            name: string;
            selection?: Record<string, string>;
            configurationKey?: ConfigurationKey;
            record?: SearchRecord;
        }
    >;
    order: string[];
}

function newSavedPart(insertableId: string, id: string, name = "Saved") {
    return { id, insertableId, name };
}

/** Inserted directly, since the route under test is what's being filled. */
async function fillSavedParts(howMany: number) {
    const db = getDb(env.DB);
    await seedGroup(db);
    await seedUser(db, "test-user");

    const rows = Array.from({ length: howMany }, (_, i) => ({
        id: `filler-${i}`,
        insertableId: `filler-insertable-${i}`,
        sortOrder: i
    }));
    // D1 binds at most 100 parameters, and an insertable row takes seventeen.
    for (const chunk of inChunks(rows, 5)) {
        await db.insert(insertables).values(
            chunk.map((row) => ({
                id: row.insertableId,
                elementId: `filler-element-${row.sortOrder}`,
                groupId: TEST_GROUP_ID,
                documentId: "doc-test",
                libraryId: TEST_LIBRARY_ID,
                name: `Filler ${row.sortOrder}`,
                elementType: ElementType.PART_STUDIO,
                microversionId: "m-1",
                versionId: "v-test",
                isVisible: true
            }))
        );
        await db.insert(savedParts).values(
            chunk.map((row) => ({
                ...row,
                name: `Saved ${row.sortOrder}`,
                userId: "test-user",
                libraryId: TEST_LIBRARY_ID
            }))
        );
    }
}

function inChunks<T>(items: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let at = 0; at < items.length; at += size) {
        chunks.push(items.slice(at, at + size));
    }
    return chunks;
}

async function countSavedParts(): Promise<number> {
    const rows = await getDb(env.DB).select().from(savedParts).all();
    return rows.length;
}

/** The one saved part a body holds, for the derived-key tests. */
function soleSavedPart(body: SavedPartsBody) {
    return body.savedParts[body.order[0]];
}

describe("saved part routes", () => {
    beforeEach(async () => {
        await resetDb(db);
    });

    describe("GET /saved-parts/library/:libraryId", () => {
        it("returns the user's saved parts ordered by sortOrder", async () => {
            await seedTestData(db);
            const app = createTestApp();

            const res = await app.request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            expect(res.status).toBe(200);

            const body: SavedPartsBody = await res.json();
            const orderedInsertables = body.order.map(
                (id) => body.savedParts[id].insertableId
            );
            expect(orderedInsertables).toEqual([
                TEST_PART_STUDIO_ID,
                TEST_ASSEMBLY_ID
            ]);
            // Per-user, and Workers Cache keys ignore cookies.
            expect(res.headers.get("Cache-Control")).toBe("private, no-store");
        });

        // Derived per response, so a reload that changes defaults can't stale it.
        it("derives each saved part's key from the selection it stores", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            const savedPartId = await seedSavedPart(db, TEST_PART_STUDIO_ID);
            await db
                .update(savedParts)
                .set({ selection: { boolean: "false" } })
                .where(eq(savedParts.id, savedPartId));

            const res = await createTestApp().request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            expect(soleSavedPart(await res.json()).configurationKey).toBe(
                "boolean=false"
            );
        });

        it("answers with a whole selection, not only its overrides", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            const savedPartId = await seedSavedPart(db, TEST_PART_STUDIO_ID);
            const configuration = { boolean: "true" };
            await db
                .update(savedParts)
                .set({ selection: configuration })
                .where(eq(savedParts.id, savedPartId));

            const res = await createTestApp().request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            const savedPart = soleSavedPart(await res.json());
            expect(savedPart.selection).toEqual(configuration);
            // "true" is the parameter default, so it names no override at all.
            expect(savedPart.configurationKey).toBe("");
        });

        // The thumbnail is this configuration's, so the part number must be too.
        it("resolves the record its own selection produces", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            await db
                .update(configurations)
                .set({
                    // Listed second, so taking the first would give the default.
                    records: [
                        {
                            values: { boolean: "true" },
                            partNumber: "WCP-2222",
                            name: "Default",
                            hasMultipleParts: false,
                            isOpenComposite: false
                        },
                        {
                            values: { boolean: "false" },
                            partNumber: "WCP-1111",
                            name: "Plain",
                            hasMultipleParts: false,
                            isOpenComposite: false
                        }
                    ]
                })
                .where(eq(configurations.insertableId, TEST_PART_STUDIO_ID));
            const savedPartId = await seedSavedPart(db, TEST_PART_STUDIO_ID);
            await db
                .update(savedParts)
                .set({ selection: { boolean: "false" } })
                .where(eq(savedParts.id, savedPartId));

            const res = await createTestApp().request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            const savedPart = soleSavedPart(await res.json());
            expect(savedPart.configurationKey).toBe("boolean=false");
            expect(savedPart.record?.partNumber).toBe("WCP-1111");
            expect(savedPart.record?.name).toBe("Plain");
        });

        // The defaults' part data is on the insertable, not in the records.
        it("resolves the element's own record for a saved part with no selection", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            await db
                .update(insertables)
                .set({ partMetadata: partMetadata("WCP-2222") })
                .where(eq(insertables.id, TEST_PART_STUDIO_ID));
            await db
                .update(configurations)
                .set({
                    records: [
                        {
                            values: { boolean: "false" },
                            partNumber: "WCP-1111",
                            hasMultipleParts: false,
                            isOpenComposite: false
                        }
                    ]
                })
                .where(eq(configurations.insertableId, TEST_PART_STUDIO_ID));
            await seedSavedPart(db, TEST_PART_STUDIO_ID);

            const res = await createTestApp().request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            const savedPart = soleSavedPart(await res.json());
            expect(savedPart.configurationKey).toBeUndefined();
            expect(savedPart.record?.partNumber).toBe("WCP-2222");
        });

        it("resolves the record of an insertable with no configuration", async () => {
            await seedPartStudio(db);
            await db
                .update(insertables)
                .set({ partMetadata: partMetadata("WCP-3333") })
                .where(eq(insertables.id, TEST_PART_STUDIO_ID));
            await seedSavedPart(db, TEST_PART_STUDIO_ID);

            const res = await createTestApp().request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            expect(res.status).toBe(200);
            expect(soleSavedPart(await res.json()).record?.partNumber).toBe(
                "WCP-3333"
            );
        });

        it("leaves out a hidden part's saved part, and returns it once shown", async () => {
            await seedTestData(db);
            const app = createTestApp();
            const read = async () => {
                const res = await app.request(
                    savedPartsUrl,
                    jsonRequest("GET"),
                    env
                );
                const body: SavedPartsBody = await res.json();
                return body.order.map((id) => body.savedParts[id].insertableId);
            };
            const setVisible = (isVisible: boolean) =>
                app.request(
                    `/api/set-insertable-visibility/library/${TEST_LIBRARY_ID}`,
                    jsonRequest("POST", {
                        insertableIds: [TEST_PART_STUDIO_ID],
                        isVisible
                    }),
                    env
                );

            expect((await setVisible(false)).status).toBe(200);
            expect(await read()).toEqual([TEST_ASSEMBLY_ID]);

            expect((await setVisible(true)).status).toBe(200);
            expect(await read()).toEqual([
                TEST_PART_STUDIO_ID,
                TEST_ASSEMBLY_ID
            ]);
        });

        it("only returns the current user's saved parts", async () => {
            await seedTestData(db);
            await seedSavedPart(db, TEST_PART_STUDIO_ID, "other-user");
            const app = createTestApp();

            const res = await app.request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            const body: SavedPartsBody = await res.json();
            expect(body.order).toHaveLength(2);
        });
    });

    describe("POST /saved-parts/library/:libraryId", () => {
        it("creates a saved part after the highest order taken", async () => {
            await seedPartStudio(db);
            await seedAssembly(db);
            await seedSavedPart(db, TEST_PART_STUDIO_ID); // one existing saved part

            const app = createTestApp();
            const res = await app.request(
                savedPartsUrl,
                jsonRequest("POST", newSavedPart(TEST_ASSEMBLY_ID, "fav-new")),
                env
            );
            expect(res.status).toBe(200);

            const row = await db
                .select()
                .from(savedParts)
                .where(eq(savedParts.id, "fav-new"))
                .get();
            expect(row?.userId).toBe("test-user");
            expect(row?.insertableId).toBe(TEST_ASSEMBLY_ID);
            expect(row?.sortOrder).toBe(1);
        });

        it("does not reuse an order after one is deleted from the middle", async () => {
            await fillSavedParts(3);
            await seedPartStudio(db);
            await db.delete(savedParts).where(eq(savedParts.id, "filler-1"));

            const app = createTestApp();
            const res = await app.request(
                savedPartsUrl,
                jsonRequest(
                    "POST",
                    newSavedPart(TEST_PART_STUDIO_ID, "fav-new")
                ),
                env
            );
            expect(res.status).toBe(200);

            const orders = (await db.select().from(savedParts).all()).map(
                (row) => row.sortOrder
            );
            expect(new Set(orders).size).toBe(orders.length);
            expect(Math.max(...orders)).toBe(3);
        });

        it("refuses one past the cap, and says so in words", async () => {
            await seedPartStudio(db);
            await seedAssembly(db);
            await fillSavedParts(MAX_SAVED_PARTS);

            const app = createTestApp();
            const res = await app.request(
                savedPartsUrl,
                jsonRequest(
                    "POST",
                    newSavedPart(TEST_ASSEMBLY_ID, "fav-past-cap")
                ),
                env
            );

            expect(res.status).toBe(409);
            expect(await res.json<unknown>()).toMatchObject({
                kind: ApiErrorKind.HANDLED,
                message: expect.stringContaining(String(MAX_SAVED_PARTS))
            });
            expect(await countSavedParts()).toBe(MAX_SAVED_PARTS);
        });

        it("leaves hidden saved parts out of the cap, and orders past them", async () => {
            await seedPartStudio(db);
            await seedAssembly(db);
            await fillSavedParts(MAX_SAVED_PARTS);
            await db
                .update(insertables)
                .set({ isVisible: false })
                .where(eq(insertables.id, "filler-insertable-0"));

            const app = createTestApp();
            const res = await app.request(
                savedPartsUrl,
                jsonRequest(
                    "POST",
                    newSavedPart(TEST_ASSEMBLY_ID, "fav-past-hidden")
                ),
                env
            );

            expect(res.status).toBe(200);
            const row = await db
                .select()
                .from(savedParts)
                .where(eq(savedParts.id, "fav-past-hidden"))
                .get();
            expect(row?.sortOrder).toBe(MAX_SAVED_PARTS);
        });

        it("still takes the one that lands exactly on the cap", async () => {
            await seedPartStudio(db);
            await seedAssembly(db);
            await fillSavedParts(MAX_SAVED_PARTS - 1);

            const app = createTestApp();
            const res = await app.request(
                savedPartsUrl,
                jsonRequest(
                    "POST",
                    newSavedPart(TEST_ASSEMBLY_ID, "fav-at-cap")
                ),
                env
            );

            expect(res.status).toBe(200);
            expect(await countSavedParts()).toBe(MAX_SAVED_PARTS);
        });

        it("stamps createdAt, leaving rows that predate the column null", async () => {
            await seedPartStudio(db);
            await seedAssembly(db);
            // As rows predating the column look.
            const old = await seedSavedPart(db, TEST_PART_STUDIO_ID);

            const app = createTestApp();
            const before = Date.now();
            await app.request(
                savedPartsUrl,
                jsonRequest(
                    "POST",
                    newSavedPart(TEST_ASSEMBLY_ID, "fav-stamped")
                ),
                env
            );

            const rows = await db.select().from(savedParts).all();
            const stamped = rows.find((row) => row.id === "fav-stamped");
            expect(stamped?.createdAt?.getTime()).toBeGreaterThanOrEqual(
                before
            );
            expect(rows.find((row) => row.id === old)?.createdAt).toBeNull();
        });

        it("400s when insertableId, id or a name is missing", async () => {
            const app = createTestApp();
            const post = (body: object) =>
                app.request(savedPartsUrl, jsonRequest("POST", body), env);
            const whole = newSavedPart(TEST_PART_STUDIO_ID, "saved-1");

            expect(
                (await post({ ...whole, insertableId: undefined })).status
            ).toBe(400);
            expect((await post({ ...whole, id: undefined })).status).toBe(400);
            expect((await post({ ...whole, name: "   " })).status).toBe(400);
        });

        it("is idempotent on a conflicting id", async () => {
            await seedPartStudio(db);
            const app = createTestApp();
            const body = newSavedPart(TEST_PART_STUDIO_ID, "dup");

            await app.request(savedPartsUrl, jsonRequest("POST", body), env);
            await app.request(savedPartsUrl, jsonRequest("POST", body), env);

            const rows = await db
                .select()
                .from(savedParts)
                .where(eq(savedParts.id, "dup"))
                .all();
            expect(rows).toHaveLength(1);
        });
    });

    describe("saving a part more than once", () => {
        const create = (body: object) =>
            createTestApp().request(
                savedPartsUrl,
                jsonRequest("POST", body),
                env
            );
        const read = async () => {
            const res = await createTestApp().request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            const body: SavedPartsBody = await res.json();
            return body.order.map((id) => body.savedParts[id]);
        };

        it("keeps each save of one part, under its own name", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);

            await create({
                ...newSavedPart(TEST_PART_STUDIO_ID, "first", "  Plain  "),
                selection: { boolean: "false" }
            });
            await create(
                newSavedPart(TEST_PART_STUDIO_ID, "second", "Default")
            );

            const saved = await read();
            expect(saved.map((part) => [part.name, part.selection])).toEqual([
                ["Plain", { boolean: "false" }],
                ["Default", undefined]
            ]);
        });

        it("cuts a long name to the longest a name may be", async () => {
            await seedPartStudio(db);

            await create(
                newSavedPart(
                    TEST_PART_STUDIO_ID,
                    "long",
                    "x".repeat(MAX_SAVED_PART_NAME_LENGTH + 20)
                )
            );

            expect((await read())[0].name).toHaveLength(
                MAX_SAVED_PART_NAME_LENGTH
            );
        });

        // How a copy lands under its original, and an undone delete back where it was.
        it("places a new one in front of the saved part it names", async () => {
            await fillSavedParts(3);
            await seedPartStudio(db);

            const res = await create({
                ...newSavedPart(TEST_PART_STUDIO_ID, "copy"),
                before: "filler-1"
            });
            expect(res.status).toBe(200);

            const rows = await db
                .select()
                .from(savedParts)
                .orderBy(asc(savedParts.sortOrder))
                .all();
            expect(rows.map((row) => row.id)).toEqual([
                "filler-0",
                "copy",
                "filler-1",
                "filler-2"
            ]);
            expect(new Set(rows.map((row) => row.sortOrder)).size).toBe(4);
        });

        it("puts it last when the one it names is someone else's", async () => {
            await seedPartStudio(db);
            const theirs = await seedSavedPart(
                db,
                TEST_PART_STUDIO_ID,
                "other-user",
                0
            );
            await seedSavedPart(db, TEST_PART_STUDIO_ID, "test-user", 0);

            await create({
                ...newSavedPart(TEST_PART_STUDIO_ID, "mine"),
                before: theirs
            });

            const row = await db
                .select()
                .from(savedParts)
                .where(eq(savedParts.id, "mine"))
                .get();
            expect(row?.sortOrder).toBe(1);
            const other = await db
                .select()
                .from(savedParts)
                .where(eq(savedParts.id, theirs))
                .get();
            expect(other?.sortOrder).toBe(0);
        });
    });

    describe("POST /saved-part/:savedPartId with a name", () => {
        const rename = (savedPartId: string, name: string) =>
            createTestApp().request(
                `/api/saved-part/${savedPartId}`,
                jsonRequest("POST", { name }),
                env
            );
        const nameOf = async (savedPartId: string) =>
            (
                await db
                    .select()
                    .from(savedParts)
                    .where(eq(savedParts.id, savedPartId))
                    .get()
            )?.name;

        it("renames it, trimmed, and leaves its selection and the log alone", async () => {
            await seedPartStudio(db);
            const savedPartId = await seedSavedPart(db, TEST_PART_STUDIO_ID);
            await db
                .update(savedParts)
                .set({ selection: { boolean: "false" } })
                .where(eq(savedParts.id, savedPartId));

            expect((await rename(savedPartId, " Plain ")).status).toBe(200);

            const row = await db
                .select()
                .from(savedParts)
                .where(eq(savedParts.id, savedPartId))
                .get();
            expect(row?.name).toBe("Plain");
            expect(row?.selection).toEqual({ boolean: "false" });
            expect(loggedEvents()).toEqual([]);
        });

        it("refuses a blank name", async () => {
            await seedPartStudio(db);
            const savedPartId = await seedSavedPart(db, TEST_PART_STUDIO_ID);

            expect((await rename(savedPartId, "  ")).status).toBe(400);
            expect(await nameOf(savedPartId)).toBe("Saved part");
        });

        it("does not rename someone else's", async () => {
            await seedPartStudio(db);
            const savedPartId = await seedSavedPart(
                db,
                TEST_PART_STUDIO_ID,
                "other-user"
            );

            expect((await rename(savedPartId, "Mine now")).status).toBe(200);
            expect(await nameOf(savedPartId)).toBe("Saved part");
        });
    });

    describe("DELETE /saved-part/:savedPartId", () => {
        it("deletes a saved part owned by the current user", async () => {
            await seedPartStudio(db);
            const savedPartId = await seedSavedPart(db, TEST_PART_STUDIO_ID);
            const app = createTestApp();

            const res = await app.request(
                `/api/saved-part/${savedPartId}`,
                jsonRequest("DELETE"),
                env
            );
            expect(res.status).toBe(200);

            const rows = await db.select().from(savedParts).all();
            expect(rows).toHaveLength(0);
        });

        it("does not delete a saved part owned by another user", async () => {
            await seedPartStudio(db);
            const savedPartId = await seedSavedPart(
                db,
                TEST_PART_STUDIO_ID,
                "other-user"
            );
            const app = createTestApp();

            const res = await app.request(
                `/api/saved-part/${savedPartId}`,
                jsonRequest("DELETE"),
                env
            );
            expect(res.status).toBe(200);

            const rows = await db.select().from(savedParts).all();
            expect(rows).toHaveLength(1);
        });
    });

    describe("POST /saved-part-order/library/:libraryId", () => {
        it("reorders saved parts to match the posted order", async () => {
            await seedPartStudio(db);
            await seedAssembly(db);
            const favA = await seedSavedPart(
                db,
                TEST_PART_STUDIO_ID,
                "test-user",
                0
            );
            const favB = await seedSavedPart(
                db,
                TEST_ASSEMBLY_ID,
                "test-user",
                1
            );
            const app = createTestApp();

            const res = await app.request(
                `/api/saved-part-order/library/${TEST_LIBRARY_ID}`,
                jsonRequest("POST", { order: [favB, favA] }),
                env
            );
            expect(res.status).toBe(200);

            const rows = await db
                .select()
                .from(savedParts)
                .orderBy(asc(savedParts.sortOrder))
                .all();
            expect(rows.map((r) => r.id)).toEqual([favB, favA]);
        });

        it("puts the hidden saved parts the client never sees after the posted order", async () => {
            await fillSavedParts(4);
            await db
                .update(insertables)
                .set({ isVisible: false })
                .where(eq(insertables.id, "filler-insertable-1"));
            const app = createTestApp();

            const res = await app.request(
                `/api/saved-part-order/library/${TEST_LIBRARY_ID}`,
                jsonRequest("POST", {
                    order: ["filler-3", "filler-0", "filler-2"]
                }),
                env
            );
            expect(res.status).toBe(200);

            const rows = await db
                .select()
                .from(savedParts)
                .orderBy(asc(savedParts.sortOrder))
                .all();
            expect(rows.map((r) => [r.id, r.sortOrder])).toEqual([
                ["filler-3", 0],
                ["filler-0", 1],
                ["filler-2", 2],
                ["filler-1", 3]
            ]);
        });

        // One id per saved part they could hold, so the cap bounds the batch too.
        it("rejects an order longer than the cap", async () => {
            const app = createTestApp();

            const res = await app.request(
                `/api/saved-part-order/library/${TEST_LIBRARY_ID}`,
                jsonRequest("POST", {
                    order: Array.from(
                        { length: MAX_SAVED_PARTS + 1 },
                        (_, i) => `fav-${i}`
                    )
                }),
                env
            );

            expect(res.status).toBe(400);
        });

        it("takes an empty order without reaching for a batch", async () => {
            const app = createTestApp();

            const res = await app.request(
                `/api/saved-part-order/library/${TEST_LIBRARY_ID}`,
                jsonRequest("POST", { order: [] }),
                env
            );

            expect(res.status).toBe(200);
        });
    });

    describe("POST /saved-part/:savedPartId with a selection", () => {
        async function post(selection: Record<string, string>) {
            const savedPartId = await seedSavedPart(db, TEST_PART_STUDIO_ID);
            const res = await createTestApp().request(
                `/api/saved-part/${savedPartId}`,
                jsonRequest("POST", { selection }),
                env
            );
            expect(res.status).toBe(200);
            const row = await db
                .select()
                .from(savedParts)
                .where(eq(savedParts.id, savedPartId))
                .get();
            return row?.selection;
        }

        it("records that a saved configuration was updated, for the dashboard", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            await post({ boolean: "false" });

            expect(loggedEvents()).toEqual([
                expect.objectContaining({
                    type: EventType.SAVED_SELECTION,
                    libraryId: TEST_LIBRARY_ID,
                    elementId: TEST_PART_STUDIO_PATH.elementId,
                    insertableId: TEST_PART_STUDIO_ID
                })
            ]);
        });

        it("persists the selection the saved part opens with", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);

            expect(await post({ boolean: "false" })).toEqual({
                boolean: "false"
            });
        });

        it("drops a value for a parameter the insertable does not have", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);

            expect(await post({ "param-id": "value" })).toEqual({
                boolean: "true"
            });
        });

        // Each insert fills its own, so a kept one would only be stale.
        it("leaves a derivation variable out", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            await db
                .update(configurations)
                .set({
                    parameters: [quantityParam("length"), derivationParam("dv")]
                })
                .where(eq(configurations.insertableId, TEST_PART_STUDIO_ID));

            expect(await post({ length: "2 in", dv: "abc" })).toEqual({
                length: "2 in"
            });
        });

        // What the saved part opens with is what was typed, not what it evaluates to.
        it("stores a quantity collapsed to its value", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            await db
                .update(configurations)
                .set({ parameters: [quantityParam("length")] })
                .where(eq(configurations.insertableId, TEST_PART_STUDIO_ID));

            expect(await post({ length: "(2 + 3) in" })).toEqual({
                length: "5 in"
            });
        });

        // Rows saved before quantities collapsed still hold the expression.
        it("reads back a stored expression collapsed", async () => {
            await seedPartStudio(db);
            await seedConfiguration(db);
            await db
                .update(configurations)
                .set({ parameters: [quantityParam("length")] })
                .where(eq(configurations.insertableId, TEST_PART_STUDIO_ID));
            const savedPartId = await seedSavedPart(db, TEST_PART_STUDIO_ID);
            await db
                .update(savedParts)
                .set({ selection: { length: "(2 + 3) in" } })
                .where(eq(savedParts.id, savedPartId));

            const res = await createTestApp().request(
                savedPartsUrl,
                jsonRequest("GET"),
                env
            );
            const body: SavedPartsBody = await res.json();
            expect(body.savedParts[savedPartId].selection).toEqual({
                length: "5 in"
            });
        });
    });
});
