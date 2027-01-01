import { env } from "cloudflare:workers";
import { asc, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "../../db/client";
import {
    configurations,
    groups,
    insertables,
    libraries,
    releases,
    releaseStudios
} from "../../db/schema";
import {
    createTestApp,
    FAKE_STEP,
    resetDb,
    seedGroup,
    seedInsertable,
    TEST_GROUP_ID,
    TEST_LIBRARY_ID,
    TEST_PART_STUDIO_ID
} from "../../../__test_utils__";
import {
    FEATURE_EXAMPLE,
    FEATURE_ICON,
    featureScriptRecord,
    partSetRecord,
    RELEASE_FRONTEND,
    RELEASE_PART_FILES,
    RELEASED_AT,
    releasedStudio
} from "../../../__test_utils__/release-fixtures";
import { NUT_TAB } from "../../../__test_utils__/generated-fixtures";
import { insertableStats } from "../analytics/schema";
import { currentTabs, releasedTabsOf } from "./store";
import { createLimiter } from "../../lib/limiter";
import { LibraryId } from "../library/library-id";
import { MateLocation } from "../library/insertables/fasten";
import { Vendor } from "../library/vendors";
import {
    RENDERER_VERSION,
    renderSourceKey
} from "../generated-parts/render-contract";
import type { LoadContext } from "../load/context";
import * as Jobs from "../load/jobs";
import type { ReloadParams } from "../load/jobs";
import { placeReleasedSets } from "./place";
import {
    FeatureScriptCategory,
    FeatureScriptProblem,
    type FeatureScriptsOut
} from "../featurescripts/contract";
import { iconHash } from "../featurescripts/release";
import {
    featureScripts,
    featureScriptsDocument
} from "../featurescripts/schema";
import * as Notify from "../push/notify";
import { ThumbnailSize } from "../thumbnails/contract";
import { parseThumbnailUrl, thumbnailKey } from "../thumbnails/keys";
import { thumbnailUrls } from "../thumbnails/store";

const db = getDb(env.DB);
const TOKEN = "test-release-token";

const CTX: LoadContext = {
    env,
    libraryId: TEST_LIBRARY_ID,
    step: FAKE_STEP,
    limit: createLimiter(30),
    thumbnailLimit: createLimiter(30)
};

/** `token` empty sends none. */
function post(body: unknown, token = TOKEN) {
    return createTestApp().request(
        "/api/releases",
        {
            method: "POST",
            body: typeof body === "string" ? body : JSON.stringify(body),
            headers: {
                "Content-Type": "application/json",
                ...(token !== "" && { Authorization: `Bearer ${token}` })
            }
        },
        env
    );
}

/** Posts the record, then runs each placement load the post asked for. */
async function postAndPlace(
    body: unknown = partSetRecord()
): Promise<ReloadParams[]> {
    const reloads: ReloadParams[] = [];
    vi.spyOn(Jobs, "requestReload").mockImplementation((_env, params) => {
        reloads.push(params);
        return Promise.resolve();
    });
    const res = await post(body);
    expect(res.status).toBe(200);
    for (const { libraryId, groupIds } of reloads) {
        for (const groupId of groupIds) {
            await placeReleasedSets(
                { ...CTX, libraryId },
                {
                    libraryId,
                    groupId,
                    documentId: RELEASE_FRONTEND,
                    isContributor: false
                },
                { force: true }
            );
        }
    }
    return reloads;
}

function readGroup() {
    return db.select().from(groups).where(eq(groups.id, TEST_GROUP_ID)).get();
}

function placedRows(groupId = TEST_GROUP_ID) {
    return db
        .select()
        .from(insertables)
        .where(eq(insertables.groupId, groupId))
        .orderBy(asc(insertables.studioKey))
        .all();
}

async function storedNothing() {
    expect(await db.select().from(releases).all()).toEqual([]);
    expect(await db.select().from(releaseStudios).all()).toEqual([]);
    expect(await env.PARTS.head(renderSourceKey(RELEASE_PART_FILES))).toBe(
        null
    );
}

beforeEach(async () => {
    await resetDb(db);
    await env.PARTS.delete(renderSourceKey(RELEASE_PART_FILES));
    await seedGroup(db);
});

afterEach(() => vi.restoreAllMocks());

describe("POST /api/releases", () => {
    it("refuses a post without the release token", async () => {
        expect((await post(partSetRecord(), "")).status).toBe(403);
        expect((await post(partSetRecord(), "wrong")).status).toBe(403);
        await storedNothing();
    });

    it("refuses an invalid record, storing nothing", async () => {
        const res = await post({ ...partSetRecord(), studios: undefined });

        expect(res.status).toBe(400);
        const body: { message: string } = await res.json();
        expect(body.message).toContain("studios");
        await storedNothing();
    });

    it("refuses a record of a schema version it doesn't read", async () => {
        const res = await post({ ...partSetRecord(), schemaVersion: 2 });

        expect(res.status).toBe(400);
        await storedNothing();
    });

    it("refuses a studio's records it can't read", async () => {
        const record = partSetRecord();
        record.studios.nut.records = [{ values: {} }];

        expect((await post(record)).status).toBe(400);
        await storedNothing();
    });

    it("stores the record, its studios and its render source", async () => {
        await postAndPlace();

        const [row] = await db.select().from(releases).all();
        expect(row).toMatchObject({
            kind: "parts",
            name: "fasteners",
            track: "released",
            frontend: RELEASE_FRONTEND
        });
        expect(row.record).not.toHaveProperty("studios");
        expect(row.record).not.toHaveProperty("renderSource");
        expect(row.record).toMatchObject({
            catalog: { sizes: [{ id: "NO_10_32" }] }
        });
        const studios = await db.select().from(releaseStudios).all();
        expect(studios.map((studio) => studio.studioKey).sort()).toEqual([
            "locknut",
            "nut"
        ]);
        const source = await env.PARTS.get(
            renderSourceKey(RELEASE_PART_FILES)
        );
        expect(await source?.json()).toEqual(partSetRecord().renderSource);
    });

    it("places the set in every group of its frontend document, and no other", async () => {
        await seedGroup(db, "config-lib-group", LibraryId.CONFIG_LIB, {
            documentId: RELEASE_FRONTEND
        });
        await seedGroup(db, "unrelated");

        const reloads = await postAndPlace();

        expect(reloads).toEqual(
            expect.arrayContaining([
                {
                    libraryId: TEST_LIBRARY_ID,
                    groupIds: [TEST_GROUP_ID],
                    forceReload: false,
                    placeOnly: true
                },
                {
                    libraryId: LibraryId.CONFIG_LIB,
                    groupIds: ["config-lib-group"],
                    forceReload: false,
                    placeOnly: true
                }
            ])
        );
        expect(reloads).toHaveLength(2);
        expect(await placedRows()).toHaveLength(2);
        expect(await placedRows("config-lib-group")).toHaveLength(2);
        expect(await placedRows("unrelated")).toEqual([]);
    });

    it("places each studio from its record, inserting from its source", async () => {
        await postAndPlace();

        const nut = (await placedRows()).find((row) => row.studioKey === "nut");
        expect(nut).toMatchObject({
            partSet: "fasteners",
            name: "Nylock Nut",
            documentId: "backend",
            versionId: "bv-1",
            elementId: "backend-nut",
            microversionId: "mv-nut",
            // As a fasten mate names what the studio's feature made
            fastenInfo: {
                mateConnectorId: "nut-feature.mateConnector",
                mateLocation: MateLocation.Feature,
                path: []
            },
            fastenDisabled: false,
            isVisible: true,
            // When its version was made, as the record says
            versionCreatedAt: new Date(RELEASED_AT)
        });
        expect(nut?.partMetadata?.name).toBe("#10-32 Nylock Nut");
        expect(nut?.vendors).toContain(Vendor.MCM);
        const configuration = await db
            .select()
            .from(configurations)
            .where(eq(configurations.insertableId, nut!.id))
            .get();
        expect(configuration?.parameters.map((p) => p.id)).toEqual([
            "vendor",
            "size",
            "type"
        ]);
        expect(configuration?.records.length).toBe(
            releasedStudio().records.length - 1
        );
    });

    it("keeps each studio's row across posts, and drops a studio no release names", async () => {
        await postAndPlace();
        const before = await placedRows();

        await postAndPlace(
            partSetRecord({
                version: "1.1.0",
                source: { documentId: "backend", versionId: "bv-2" },
                studios: {
                    nut: releasedStudio({ microversionId: "mv-nut-2" })
                }
            })
        );

        const after = await placedRows();
        expect(after.map((row) => row.id)).toEqual([
            before.find((row) => row.studioKey === "nut")!.id
        ]);
        expect(after[0]).toMatchObject({
            versionId: "bv-2",
            microversionId: "mv-nut-2"
        });
    });

    it("moves a studio's row and usage to the tab it's cut to, and knows its old one", async () => {
        await postAndPlace();
        const nutRow = async () =>
            (await placedRows()).find((row) => row.studioKey === "nut")!;
        const before = await nutRow();
        const used = new Date(RELEASED_AT);
        await db.insert(insertableStats).values({
            libraryId: before.libraryId,
            elementId: before.elementId,
            useCount: 7,
            firstUsedAt: used,
            lastUsedAt: used
        });

        await postAndPlace(
            partSetRecord({
                version: "2.0.0",
                studios: {
                    nut: releasedStudio({
                        frontendElementId: "NEW_TAB",
                        formerElementIds: [NUT_TAB],
                        elementId: "backend-nut-2"
                    })
                }
            })
        );

        const after = await nutRow();
        expect(after).toMatchObject({
            id: before.id,
            elementId: "backend-nut-2"
        });
        expect(await db.select().from(insertableStats)).toMatchObject([
            { elementId: "backend-nut-2", useCount: 7 }
        ]);
        expect(await currentTabs(db, [RELEASE_FRONTEND])).toEqual(
            new Map([[NUT_TAB, "NEW_TAB"]])
        );
        // So a load doesn't take the old tab for a part made by hand
        expect((await releasedTabsOf(db, RELEASE_FRONTEND)).tabs).toContain(
            NUT_TAB
        );
    });

    it("keeps the id of a row of the same set and studio", async () => {
        await seedInsertable(db, {
            id: "loaded-nut",
            elementId: NUT_TAB,
            documentId: RELEASE_FRONTEND,
            partSet: "fasteners",
            studioKey: "nut"
        });

        await postAndPlace();

        const rows = await placedRows();
        expect(rows).toHaveLength(2);
        expect(rows.find((row) => row.studioKey === "nut")).toMatchObject({
            id: "loaded-nut",
            elementId: "backend-nut",
            documentId: "backend"
        });
    });

    it("deletes a row on a released frontend tab that names no set", async () => {
        await seedInsertable(db, {
            id: "loaded-nut",
            elementId: NUT_TAB,
            documentId: RELEASE_FRONTEND
        });

        await postAndPlace();

        const rows = await placedRows();
        expect(rows.map((row) => row.id)).not.toContain("loaded-nut");
        expect(rows.map((row) => row.studioKey).sort()).toEqual([
            "locknut",
            "nut"
        ]);
    });

    it("leaves a replaced studio's row as it is", async () => {
        await postAndPlace();
        const [placed, other] = await placedRows();
        await db
            .update(insertables)
            .set({
                isVisible: false,
                replacedById: other.id,
                microversionId: "replaced-at"
            })
            .where(eq(insertables.id, placed.id));

        await postAndPlace();

        const rows = await placedRows();
        expect(rows).toHaveLength(2);
        expect(rows.find((row) => row.id === placed.id)).toMatchObject({
            microversionId: "replaced-at",
            isVisible: false
        });
    });

    it("keeps a replaced row on a released frontend tab", async () => {
        await postAndPlace();
        const [placed] = await placedRows();
        await seedInsertable(db, {
            id: "replaced-nut",
            elementId: NUT_TAB,
            documentId: RELEASE_FRONTEND,
            isVisible: false,
            replacedById: placed.id
        });

        await postAndPlace();

        expect((await placedRows()).map((row) => row.id)).toContain(
            "replaced-nut"
        );
    });

    it.each([
        ["a part set", partSetRecord],
        ["a FeatureScript", featureScriptRecord]
    ])(
        "refuses a record of %s older than the one stored, and takes the same again",
        async (_, record) => {
            vi.spyOn(Jobs, "requestReload").mockResolvedValue();
            vi.spyOn(Notify, "pushFeatureScriptsChanged").mockResolvedValue();
            expect((await post(record())).status).toBe(200);

            const older = await post(
                record({ releasedAt: "2026-11-01T12:00:00.000+00:00" })
            );

            expect(older.status).toBe(409);
            const [row] = await db.select().from(releases).all();
            expect(row.record).toMatchObject({ releasedAt: RELEASED_AT });
            expect((await post(record())).status).toBe(200);
        }
    );

    it("leaves hand-made insertables alone", async () => {
        await seedInsertable(db);

        await postAndPlace();

        expect(
            (await placedRows()).find((row) => row.id === TEST_PART_STUDIO_ID)
        ).toMatchObject({ partSet: null, studioKey: null });
    });
});

describe("POST /api/releases for a FeatureScript", () => {
    const listed = async (): Promise<FeatureScriptsOut> => {
        const res = await createTestApp().request(
            "/api/featurescripts?v=0",
            {},
            env
        );
        return res.json();
    };

    beforeEach(() => {
        vi.spyOn(Notify, "pushFeatureScriptsChanged").mockResolvedValue();
    });

    it("lists the feature with its icon and example, adding from its source", async () => {
        const res = await post(featureScriptRecord({ autoAssembly: true }));
        expect(res.status).toBe(200);

        const { features } = await listed();
        expect(features).toEqual([
            expect.objectContaining({
                elementId: "extrude",
                addedFrom: {
                    documentId: "backend",
                    versionId: "bv-1",
                    elementId: "backend-extrude"
                },
                name: "Multi extrude",
                description: "Extrudes many.",
                autoAssembly: true,
                category: FeatureScriptCategory.UTILITIES,
                releaseVersion: "2.0.0",
                isVisible: true,
                exampleElementId: FEATURE_EXAMPLE.elementId,
                problems: []
            })
        ]);
        const small = await env.BLOB.get(
            thumbnailKey(
                FEATURE_EXAMPLE.elementId,
                FEATURE_EXAMPLE.microversionId,
                ThumbnailSize.SMALL
            )
        );
        expect(await small?.text()).toBe("small");
        expect(features[0].thumbnailUrls?.large).toContain(
            FEATURE_EXAMPLE.microversionId
        );
        const hash = await iconHash(FEATURE_ICON);
        expect(features[0].iconUrl).toBe(`/api/featurescripts/icons/${hash}`);
        const icon = await createTestApp().request(
            features[0].iconUrl ?? "",
            {},
            env
        );
        expect(await icon.text()).toBe(FEATURE_ICON);

        const [row] = await db.select().from(releases).all();
        expect(row).toMatchObject({
            kind: "featurescript",
            name: "extrude",
            track: "released"
        });
        expect(row.record).toMatchObject({ iconHash: hash });
        expect(row.record).not.toHaveProperty("icon");
        expect(row.record).toMatchObject({
            example: { elementId: FEATURE_EXAMPLE.elementId }
        });
        expect(row.record).not.toHaveProperty("example.thumbnails");
        expect(await db.select().from(featureScriptsDocument).get()).toEqual({
            documentId: env.FEATURESCRIPTS_DOCUMENT_ID,
            workspaceId: FEATURE_EXAMPLE.workspaceId,
            cacheVersion: 1
        });
        expect(Notify.pushFeatureScriptsChanged).toHaveBeenCalledOnce();
    });

    it("lists a feature whose example has no thumbnails yet, and keeps those it had", async () => {
        const unrendered = { ...FEATURE_EXAMPLE, thumbnails: undefined };
        expect(
            (await post(featureScriptRecord({ example: unrendered }))).status
        ).toBe(200);
        const [first] = (await listed()).features;
        expect(first).toMatchObject({
            exampleElementId: FEATURE_EXAMPLE.elementId,
            problems: []
        });
        expect(first.thumbnailUrls).toBeUndefined();

        await post(featureScriptRecord());
        const { thumbnailUrls } = (await listed()).features[0];
        expect(thumbnailUrls).toBeDefined();

        await post(
            featureScriptRecord({
                example: { ...unrendered, microversionId: "fmv-example-2" }
            })
        );
        expect((await listed()).features[0].thumbnailUrls).toEqual(
            thumbnailUrls
        );

        await post(
            featureScriptRecord({
                example: { ...unrendered, elementId: "another-example" }
            })
        );
        expect(
            (await listed()).features[0].thumbnailUrls
        ).toBeUndefined();
    });

    it("shows an example in code by its pictures, with no Part Studio, until they change", async () => {
        await post(featureScriptRecord());
        const drawn = (large: string) =>
            featureScriptRecord({
                example: undefined,
                drawnExample: { small: btoa("small"), large: btoa(large) }
            });
        await post(drawn("drawn"));
        const [first] = (await listed()).features;
        expect(first.exampleElementId).toBeUndefined();
        expect(first.problems).toEqual([]);
        const picture = await createTestApp().request(
            first.thumbnailUrls!.large,
            {},
            env
        );
        expect(picture.headers.get("Content-Type")).toBe("image/png");
        expect(new TextDecoder().decode(await picture.arrayBuffer())).toBe(
            "drawn"
        );

        await post(drawn("drawn"));
        expect((await listed()).features[0].thumbnailUrls).toEqual(
            first.thumbnailUrls
        );
        // Its url is cached for a year, so a new picture needs a new one
        await post(drawn("redrawn"));
        expect((await listed()).features[0].thumbnailUrls).not.toEqual(
            first.thumbnailUrls
        );
    });

    it("keeps the owner's choice across releases, taking each record's example", async () => {
        await post(featureScriptRecord());
        const [before] = await db.select().from(featureScripts).all();
        await db.update(featureScripts).set({ isVisible: false });

        await post(
            featureScriptRecord({
                version: "2.1.0",
                microversionId: "bmv-extrude-2",
                icon: undefined,
                example: { ...FEATURE_EXAMPLE, microversionId: "fmv-example-2" }
            })
        );

        const [after] = await db.select().from(featureScripts).all();
        expect(after).toMatchObject({
            id: before.id,
            microversionId: "bmv-extrude-2",
            releaseVersion: "2.1.0",
            exampleMicroversionId: "fmv-example-2",
            isVisible: false,
            iconHash: null
        });
        expect((await listed()).features[0].problems).toEqual([
            FeatureScriptProblem.NO_ICON
        ]);
        expect(
            (await db.select().from(featureScriptsDocument).get())?.cacheVersion
        ).toBe(2);
    });

    it("orders features as categories.ts does, whatever order they're released in", async () => {
        await post(
            featureScriptRecord({
                frontendElementId: "revolve",
                featureType: "multiRevolve",
                name: "Multi revolve"
            })
        );
        await post(
            featureScriptRecord({
                frontendElementId: "lighten",
                featureType: "robotLighten",
                name: "Robot lighten"
            })
        );
        await post(featureScriptRecord());

        expect((await listed()).features.map((f) => f.elementId)).toEqual([
            "lighten",
            "extrude",
            "revolve"
        ]);
    });

    it("takes a deprecated feature out of the list", async () => {
        await post(featureScriptRecord());

        const res = await post(featureScriptRecord({ deprecated: true }));

        expect(res.status).toBe(200);
        expect((await listed()).features).toEqual([]);
        const [row] = await db.select().from(releases).all();
        expect(row.record).toMatchObject({ deprecated: true });
    });

    it("clears the parts suggesting a deprecated feature, and bumps their library", async () => {
        await post(featureScriptRecord());
        const feature = await db.select().from(featureScripts).get();
        await seedGroup(db);
        await seedInsertable(db, { suggestedFeatureScriptId: feature?.id });
        const cacheVersion = async () =>
            (await db.select().from(libraries).get())?.cacheVersion ?? 0;
        const before = await cacheVersion();

        await post(featureScriptRecord({ deprecated: true }));

        const part = await db
            .select()
            .from(insertables)
            .where(eq(insertables.id, TEST_PART_STUDIO_ID))
            .get();
        expect(part?.suggestedFeatureScriptId).toBeNull();
        expect(await cacheVersion()).toBeGreaterThan(before);
    });

    it("refuses a branch's record", async () => {
        const res = await post(
            featureScriptRecord({
                track: "branch",
                version: { branch: "b", commit: "c" }
            } as never)
        );

        expect(res.status).toBe(400);
        expect(await db.select().from(featureScripts).all()).toEqual([]);
    });
});

describe("placeReleasedSets", () => {
    const group = {
        libraryId: TEST_LIBRARY_ID,
        groupId: TEST_GROUP_ID,
        documentId: RELEASE_FRONTEND,
        isContributor: false
    };

    it("writes nothing when every row already matches its release", async () => {
        await postAndPlace();

        expect(await placeReleasedSets(CTX, group, { force: false })).toBe(
            false
        );
        expect(await placeReleasedSets(CTX, group, { force: true })).toBe(
            true
        );
    });

    it("shows a hidden studio, though its row matches its release", async () => {
        await postAndPlace();
        await db.update(insertables).set({ isVisible: false });

        expect(await placeReleasedSets(CTX, group, { force: false })).toBe(
            true
        );
        expect((await placedRows()).map((row) => row.isVisible)).toEqual([
            true,
            true
        ]);
    });

    it("places studios as their frontend tabs sit, when the load read them", async () => {
        await postAndPlace();

        await placeReleasedSets(CTX, group, {
            force: false,
            tabPlaces: {
                LOCKNUT_TAB: { sortOrder: 0, folder: null },
                [NUT_TAB]: { sortOrder: 5, folder: "Nuts" }
            }
        });

        expect(
            (await placedRows()).map((row) => [
                row.studioKey,
                row.sortOrder,
                row.folder
            ])
        ).toEqual([
            ["locknut", 0, null],
            ["nut", 5, "Nuts"]
        ]);
    });
    it("points a group with no thumbnail at its first studio's render", async () => {
        await postAndPlace();

        const [first] = (await placedRows()).sort(
            (a, b) => a.sortOrder - b.sortOrder
        );
        const stored = await readGroup();
        expect(stored?.largeThumbnailUrl).toBe(first.largeThumbnailUrl);
        expect(parseThumbnailUrl(stored?.largeThumbnailUrl ?? "")).toEqual({
            elementId: first.elementId,
            microversionId: first.microversionId,
            renderer: RENDERER_VERSION
        });
    });

    it("keeps a group thumbnail a load took from Onshape", async () => {
        const onshape = thumbnailUrls("cover", "mv-cover");
        await db
            .update(groups)
            .set({
                smallThumbnailUrl: onshape.small,
                largeThumbnailUrl: onshape.large
            })
            .where(eq(groups.id, TEST_GROUP_ID));

        await postAndPlace();

        expect((await readGroup())?.largeThumbnailUrl).toBe(onshape.large);
    });

    it("places a row again whose thumbnail isn't this renderer's", async () => {
        await postAndPlace();
        const [row] = await placedRows();
        const onshape = thumbnailUrls(row.elementId, row.microversionId);
        await db
            .update(insertables)
            .set({
                smallThumbnailUrl: onshape.small,
                largeThumbnailUrl: onshape.large
            })
            .where(eq(insertables.id, row.id));

        expect(await placeReleasedSets(CTX, group, { force: false })).toBe(
            true
        );
        const [placed] = await placedRows();
        expect(
            parseThumbnailUrl(placed.largeThumbnailUrl ?? "")?.renderer
        ).toBe(RENDERER_VERSION);
    });
});
