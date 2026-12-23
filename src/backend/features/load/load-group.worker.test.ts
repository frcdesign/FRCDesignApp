import { env } from "cloudflare:workers";
import { asc, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    type OnshapeConfigurationResponse,
    type OnshapeDocumentContents,
    type OnshapeElement,
    OnshapeElementType,
    OnshapeFolderEntryType
} from "../../lib/onshape/types";
import * as DocumentEndpoints from "../../lib/onshape/endpoints/documents";
import * as ConfigurationEndpoints from "../../lib/onshape/endpoints/configurations";
import * as PartsEndpoints from "../../lib/onshape/endpoints/parts";
import * as PartStudioEndpoints from "../../lib/onshape/endpoints/part-studios";
import { featureList } from "../../../__test_utils__/feature-fixtures";
import * as BlobEndpoints from "../../lib/onshape/endpoints/blob-elements";
import { storePartSet } from "../releases/store";
import { partSetRecord } from "../../../__test_utils__/release-fixtures";
import { NUT_TAB } from "../../../__test_utils__/generated-fixtures";
import * as ThumbnailStore from "../thumbnails/store";
import { parseThumbnailUrl } from "../thumbnails/keys";
import { RENDERER_VERSION } from "../generated-parts/render-contract";
import { getDb } from "../../db/client";
import { groups, insertables } from "../../db/schema";
import {
    type BuildIssue,
    BuildIssueType,
    hasBuildIssue
} from "../build-checker/issues";
import {
    type StoredInsertable,
    findMovedInsertables,
    findRemovedInsertables,
    loadGroup,
    selectInsertablesToLoad
} from "./load-group";
import {
    LOAD_CONCURRENCY,
    type GroupTarget,
    type LoadContext
} from "./context";
import { createLimiter } from "../../lib/limiter";
import { ElementType } from "../../lib/onshape/element-type";
import * as LoadCommonModule from "./context";
import {
    FAKE_STEP,
    MOCK_ONSHAPE_API,
    TEST_GROUP_ID,
    TEST_LIBRARY_ID,
    resetDb,
    seedGroup,
    seedInsertable,
    TEST_VERSION_CREATED_AT
} from "../../../__test_utils__";

const GROUP: GroupTarget = {
    libraryId: TEST_LIBRARY_ID,
    groupId: "group-1",
    name: "Group",
    versionPath: {
        documentId: "doc-1",
        instanceId: "v-1",
        instanceType: "v"
    },
    versionCreatedAt: TEST_VERSION_CREATED_AT,
    readAt: 0,
    isPublic: true,
    workspacePath: {
        documentId: "doc-1",
        instanceId: "w-1",
        instanceType: "w"
    }
};

/** Runs the selection against the shared test group. */
function select(
    insertableTabs: OnshapeElement[],
    stored: StoredInsertable[],
    forceReload: boolean
) {
    return selectInsertablesToLoad(GROUP, insertableTabs, stored, forceReload);
}

/** An element that is in the document but never an insertable tab. */
function drawing(elementId: string): OnshapeElement {
    return {
        id: elementId,
        name: `Drawing ${elementId}`,
        elementType: OnshapeElementType.DRAWING,
        microversionId: "mv-1"
    };
}

function tab(elementId: string, microversionId = "mv-1"): OnshapeElement {
    return {
        id: elementId,
        name: `Tab ${elementId}`,
        elementType: OnshapeElementType.PART_STUDIO,
        microversionId
    };
}

function storedRow(
    elementId: string,
    buildIssues: BuildIssue[] = [],
    sortOrder = 0
): StoredInsertable {
    return {
        id: `row-${elementId}`,
        elementId,
        microversionId: "mv-1",
        buildIssues,
        sortOrder,
        folder: null,
        partSet: null,
        replacedById: null
    };
}

describe("selectInsertablesToLoad", () => {
    it("builds a target for a brand-new element, minting an id", () => {
        const toLoad = select([tab("e1")], [], false);
        expect(toLoad).toHaveLength(1);
        expect(toLoad[0]).toMatchObject({
            libraryId: GROUP.libraryId,
            groupId: GROUP.groupId,
            elementPath: {
                documentId: "doc-1",
                instanceId: "v-1",
                instanceType: "v",
                elementId: "e1"
            },
            name: "Tab e1",
            microversionId: "mv-1",
            sortOrder: 0
        });
        // A fresh id, not one carried over from a stored row.
        expect(toLoad[0].insertableId).not.toBe("row-e1");
    });

    it("leaves an unchanged element alone", () => {
        const toLoad = select([tab("e1")], [storedRow("e1")], false);
        expect(toLoad).toEqual([]);
    });

    it("reloads an element whose microversion changed, keeping its id", () => {
        const toLoad = select([tab("e1", "mv-2")], [storedRow("e1")], false);
        expect(toLoad).toHaveLength(1);
        expect(toLoad[0]).toMatchObject({
            insertableId: "row-e1",
            microversionId: "mv-2"
        });
    });

    // A failure writes no microversion, so the tab still looks unchanged.
    it("retries an unchanged element the last load failed on", () => {
        const toLoad = select(
            [tab("e1")],
            [storedRow("e1", [{ type: BuildIssueType.LOAD_FAILED }])],
            false
        );
        expect(toLoad).toHaveLength(1);
        expect(toLoad[0].insertableId).toBe("row-e1");
    });

    it("leaves an unchanged element with an unrelated issue alone", () => {
        const toLoad = select(
            [tab("e1")],
            [storedRow("e1", [{ type: BuildIssueType.NO_VENDORS }])],
            false
        );
        expect(toLoad).toEqual([]);
    });

    it("reloads unchanged elements on forceReload", () => {
        const toLoad = select([tab("e1")], [storedRow("e1")], true);
        expect(toLoad).toHaveLength(1);
        expect(toLoad[0].insertableId).toBe("row-e1");
    });

    it("never reloads a replaced element, even on forceReload", () => {
        const replaced = { ...storedRow("e1"), replacedById: "row-e2" };
        expect(select([tab("e1", "mv-2")], [replaced], true)).toEqual([]);
    });

    it("seeds sortOrder from the tab position", () => {
        const toLoad = select([tab("e1"), tab("e2")], [], false);
        expect(
            toLoad.map((insertable) => [
                insertable.elementPath.elementId,
                insertable.sortOrder
            ])
        ).toEqual([
            ["e1", 0],
            ["e2", 1]
        ]);
    });
});

describe("findRemovedInsertables", () => {
    it("returns ids of stored rows whose element left the document", () => {
        const removedIds = findRemovedInsertables(
            [tab("e1")],
            [storedRow("e1"), storedRow("gone")]
        );
        expect(removedIds).toEqual(["row-gone"]);
    });

    it("is empty when every stored row still has its element", () => {
        const removedIds = findRemovedInsertables(
            [tab("e1")],
            [storedRow("e1")]
        );
        expect(removedIds).toEqual([]);
    });
});

describe("findMovedInsertables", () => {
    it("returns the new position of every row the tab order moved", () => {
        const moved = findMovedInsertables(
            [tab("e2"), tab("e1")],
            [storedRow("e1", [], 0), storedRow("e2", [], 1)]
        );
        expect(moved).toEqual([
            { insertableId: "row-e2", sortOrder: 0, folder: null },
            { insertableId: "row-e1", sortOrder: 1, folder: null }
        ]);
    });

    it("returns a row moved into a folder, though its place in tab order held", () => {
        const moved = findMovedInsertables(
            [tab("e1"), { ...tab("e2"), folder: "Gears" }],
            [storedRow("e1", [], 0), storedRow("e2", [], 1)]
        );
        expect(moved).toEqual([
            { insertableId: "row-e2", sortOrder: 1, folder: "Gears" }
        ]);
    });

    it("is empty when the stored rows already sit in tab order", () => {
        const moved = findMovedInsertables(
            [tab("e1"), tab("e2")],
            [storedRow("e1", [], 0), storedRow("e2", [], 1)]
        );
        expect(moved).toEqual([]);
    });

    it("names only stored rows the document still has a tab for", () => {
        const moved = findMovedInsertables(
            [tab("new"), tab("e1")],
            [storedRow("e1", [], 0), storedRow("gone", [], 1)]
        );
        expect(moved).toEqual([
            { insertableId: "row-e1", sortOrder: 1, folder: null }
        ]);
    });
});

const db = getDb(env.DB);

/** The version "v-2" was cut, which is the date the load should record. */
const LOADED_VERSION_CREATED_AT = new Date("2026-02-03T04:05:06Z");

/** When the load read "v-2" as the latest version. */
const LOADED_READ_AT = new Date("2026-02-04T00:00:00Z");

/** The group seeds start at version "inst-1"; the load moves them to "v-2". */
const LOADED_TARGET: GroupTarget = {
    libraryId: TEST_LIBRARY_ID,
    groupId: TEST_GROUP_ID,
    name: "Reloaded Group",
    versionPath: {
        documentId: `doc-${TEST_GROUP_ID}`,
        instanceId: "v-2",
        instanceType: "v"
    },
    versionCreatedAt: LOADED_VERSION_CREATED_AT,
    readAt: LOADED_READ_AT.getTime(),
    isPublic: true,
    workspacePath: {
        documentId: `doc-${TEST_GROUP_ID}`,
        instanceId: "w-main",
        instanceType: "w"
    }
};

const CTX: LoadContext = {
    env,
    libraryId: TEST_LIBRARY_ID,
    sessionId: "test-session",
    step: FAKE_STEP,
    limit: createLimiter(LOAD_CONCURRENCY),
    thumbnailLimit: createLimiter(LOAD_CONCURRENCY)
};

/** Serves the given tabs as the document's contents, all in one folder. */
function contentsOf(tabs: OnshapeElement[]): OnshapeDocumentContents {
    return {
        elements: tabs,
        folders: {
            btType: OnshapeFolderEntryType.GROUP,
            groups: tabs.map((element) => ({
                btType: OnshapeFolderEntryType.ELEMENT,
                elementId: element.id
            }))
        }
    };
}

function mockContents(tabs: OnshapeElement[]) {
    vi.spyOn(DocumentEndpoints, "getContents").mockResolvedValue(
        contentsOf(tabs)
    );
}

/** An element with no configuration parameters. */
const NO_CONFIGURATION: OnshapeConfigurationResponse = {
    btType: "BTConfigurationResponse-2019",
    configurationParameters: []
};

function readGroup() {
    return db.select().from(groups).where(eq(groups.id, TEST_GROUP_ID)).get();
}

describe("loadGroup", () => {
    beforeEach(async () => {
        await resetDb(db);
        await seedGroup(db);
        // Onshape calls are mocked at the endpoint wrappers instead.
        vi.spyOn(
            LoadCommonModule,
            "getOnshapeApiFromContext"
        ).mockResolvedValue(MOCK_ONSHAPE_API);
        // Every part-studio load probes its parts for the open-composite flag,
        // and its features for a mate connector.
        vi.spyOn(PartsEndpoints, "getParts").mockResolvedValue([]);
        vi.spyOn(PartStudioEndpoints, "getFeatures").mockResolvedValue(
            featureList()
        );
    });

    afterEach(() => vi.restoreAllMocks());

    it("saves the insertables and advances the group's version", async () => {
        mockContents([tab("e1"), tab("e2")]);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );

        const result = await loadGroup(CTX, LOADED_TARGET, false);

        expect(result).toMatchObject({ loadedElements: 2, failedElements: 0 });
        const groupRow = await readGroup();
        expect(groupRow?.versionId).toBe("v-2");
        // Dates the version, not the sync.
        expect(groupRow?.versionCreatedAt).toEqual(LOADED_VERSION_CREATED_AT);
        expect(groupRow?.name).toBe("Reloaded Group");
        expect(groupRow?.lastLoadedAt).toEqual(expect.any(Date));
        expect(groupRow?.buildIssues).not.toContainEqual({
            type: BuildIssueType.INSERTABLES_FAILED
        });

        const rows = await db.select().from(insertables).all();
        expect(rows.map((row) => row.elementId).sort()).toEqual(["e1", "e2"]);
        for (const row of rows) {
            expect(row.versionCreatedAt).toEqual(LOADED_VERSION_CREATED_AT);
        }
    });

    it("places a released set in place of its tabs, reading no manifest of it", async () => {
        await storePartSet(db, env.PARTS, partSetRecord());
        // The nut as the last placement stored it
        await db.insert(insertables).values({
            id: "loaded-nut",
            groupId: TEST_GROUP_ID,
            libraryId: TEST_LIBRARY_ID,
            documentId: `doc-${TEST_GROUP_ID}`,
            elementId: NUT_TAB,
            name: "Nut",
            elementType: ElementType.PART_STUDIO,
            microversionId: "mv-1",
            versionId: "inst-1",
            partSet: "fasteners",
            studioKey: "nut"
        });
        mockContents([
            tab("e1"),
            tab(NUT_TAB, "mv-2"),
            tab("LOCKNUT_TAB"),
            {
                id: "manifest",
                name: "fasteners.parts.json",
                elementType: OnshapeElementType.BLOB,
                microversionId: "mv-1"
            }
        ]);
        const getConfiguration = vi
            .spyOn(ConfigurationEndpoints, "getConfiguration")
            .mockResolvedValue(NO_CONFIGURATION);
        const getBlobText = vi.spyOn(BlobEndpoints, "getBlobText");

        await loadGroup(CTX, LOADED_TARGET, false);

        expect(getBlobText).not.toHaveBeenCalled();
        expect(getConfiguration).toHaveBeenCalledOnce();
        const rows = await db
            .select()
            .from(insertables)
            .orderBy(asc(insertables.sortOrder))
            .all();
        expect(
            rows.map((row) => [row.id === "loaded-nut", row.elementId])
        ).toEqual([
            [false, "e1"],
            [true, "backend-nut"],
            [false, "backend-locknut"]
        ]);
        // Each placed studio points at its release's version, not the group's
        expect(rows.map((row) => row.versionId)).toEqual([
            "v-2",
            "bv-1",
            "bv-1"
        ]);
    });

    it("clears a new group's not-loaded issue once it saves", async () => {
        await db
            .update(groups)
            .set({ buildIssues: [{ type: BuildIssueType.NOT_LOADED }] })
            .where(eq(groups.id, TEST_GROUP_ID));
        mockContents([tab("e1")]);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );

        await loadGroup(CTX, LOADED_TARGET, false);

        expect((await readGroup())?.buildIssues).not.toContainEqual({
            type: BuildIssueType.NOT_LOADED
        });
    });

    it("flags a document that isn't public", async () => {
        mockContents([tab("e1")]);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );

        await loadGroup(CTX, { ...LOADED_TARGET, isPublic: false }, false);

        expect((await readGroup())?.buildIssues).toContainEqual({
            type: BuildIssueType.NOT_PUBLIC
        });
    });

    it("flags a group whose insertables all start hidden", async () => {
        mockContents([tab("e1")]);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );

        await loadGroup(CTX, LOADED_TARGET, false);

        expect((await readGroup())?.buildIssues).toContainEqual({
            type: BuildIssueType.NO_UNHIDDEN_INSERTABLES
        });
    });

    it.each([
        { visibleElementId: "e1", flagged: false },
        // Its tab is gone, so the save deletes it.
        { visibleElementId: "removed", flagged: true }
    ])(
        "counts a visible insertable only while its tab remains: $visibleElementId",
        async ({ visibleElementId, flagged }) => {
            mockContents([tab("e1")]);
            for (const elementId of ["e1", "removed"]) {
                await seedInsertable(db, {
                    id: `ins-${elementId}`,
                    elementId,
                    microversionId: "mv-1",
                    isVisible: elementId === visibleElementId
                });
            }

            await loadGroup(CTX, LOADED_TARGET, false);

            const issues = (await readGroup())?.buildIssues ?? [];
            expect(
                hasBuildIssue(issues, BuildIssueType.NO_UNHIDDEN_INSERTABLES)
            ).toBe(flagged);
        }
    );

    it.each([
        { heldAt: new Date(LOADED_READ_AT.getTime() - 1), released: true },
        // A webhook after the read may name a version the load never saw.
        { heldAt: new Date(LOADED_READ_AT.getTime() + 1), released: false }
    ])(
        "releases a hold set before it read the version: $released",
        async ({ heldAt, released }) => {
            await db
                .update(groups)
                .set({ heldAt })
                .where(eq(groups.id, TEST_GROUP_ID));
            mockContents([tab("e1")]);
            vi.spyOn(
                ConfigurationEndpoints,
                "getConfiguration"
            ).mockResolvedValue(NO_CONFIGURATION);

            await loadGroup(CTX, LOADED_TARGET, false);

            expect((await readGroup())?.heldAt).toEqual(
                released ? null : heldAt
            );
        }
    );

    it("reads each thumbnail from the version, then the document's workspace", async () => {
        mockContents([tab("e1"), tab("e2")]);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );
        // An empty studio records NO_PARTS and never reaches the thumbnail.
        vi.spyOn(PartsEndpoints, "getParts").mockResolvedValue([
            { partId: "p1" }
        ]);
        const uploaded = vi
            .spyOn(ThumbnailStore, "uploadThumbnails")
            .mockResolvedValue({ small: "s", large: "l" });

        await loadGroup(CTX, LOADED_TARGET, false);

        for (const elementId of ["e1", "e2"]) {
            const call = uploaded.mock.calls.find(
                (args) => args[2].elementId === elementId
            );
            expect(call?.[2]).toEqual({
                ...LOADED_TARGET.versionPath,
                elementId
            });
            expect(call?.[3]).toEqual({
                ...LOADED_TARGET.workspacePath,
                elementId
            });
        }
    });

    it("takes the group thumbnail from the designated element without re-reading the document", async () => {
        mockContents([tab("e1"), drawing("cover")]);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );
        const document = vi.spyOn(DocumentEndpoints, "getDocument");
        const uploaded = vi
            .spyOn(ThumbnailStore, "uploadThumbnails")
            .mockResolvedValue({ small: "s", large: "l" });

        await loadGroup(
            CTX,
            { ...LOADED_TARGET, thumbnailElementId: "cover" },
            false
        );

        const groupCall = uploaded.mock.calls.find(
            (args) => args[2].elementId === "cover"
        );
        expect(groupCall?.[2]).toMatchObject({ instanceId: "v-2" });
        expect(groupCall?.[3]).toMatchObject({ instanceId: "w-main" });
        expect(document).not.toHaveBeenCalled();
    });

    it("takes a released studio's render for its tab's group thumbnail, asking Onshape for none", async () => {
        await storePartSet(db, env.PARTS, partSetRecord());
        mockContents([tab("e1"), tab(NUT_TAB)]);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );
        const uploaded = vi
            .spyOn(ThumbnailStore, "uploadThumbnails")
            .mockResolvedValue({ small: "s", large: "l" });

        await loadGroup(
            CTX,
            { ...LOADED_TARGET, thumbnailElementId: NUT_TAB },
            false
        );

        expect(
            uploaded.mock.calls.some((args) => args[2].elementId === NUT_TAB)
        ).toBe(false);
        const group = await readGroup();
        expect(parseThumbnailUrl(group?.largeThumbnailUrl ?? "")).toEqual({
            elementId: "backend-nut",
            microversionId: "mv-nut",
            renderer: RENDERER_VERSION
        });
        expect(group?.buildIssues).not.toContainEqual({
            type: BuildIssueType.THUMBNAIL_FAILED
        });
    });

    // Its id is what inserts and document links are built from.
    it("advances a skipped insertable's version along with the group's", async () => {
        mockContents([tab("e1")]);
        // Same microversion as the tab, so the load skips it entirely.
        await seedInsertable(db, {
            id: "ins-e1",
            elementId: "e1",
            name: "Existing",
            microversionId: "mv-1",
            versionId: "inst-1"
        });
        const configurationSpy = vi.spyOn(
            ConfigurationEndpoints,
            "getConfiguration"
        );

        const result = await loadGroup(CTX, LOADED_TARGET, false);

        expect(result).toMatchObject({ loadedElements: 0 });
        // Nothing was reloaded...
        expect(configurationSpy).not.toHaveBeenCalled();
        const row = await db
            .select()
            .from(insertables)
            .where(eq(insertables.id, "ins-e1"))
            .get();
        expect(row?.versionId).toBe("v-2");
        expect((await readGroup())?.versionId).toBe("v-2");
    });

    // Moving a tab changes no microversion, so the load skips these rows.
    it("applies the document's tab order to insertables it did not reload", async () => {
        mockContents([tab("e2"), tab("e1")]);
        await seedInsertable(db, {
            id: "ins-e1",
            elementId: "e1",
            name: "First",
            microversionId: "mv-1",
            sortOrder: 0
        });
        await seedInsertable(db, {
            id: "ins-e2",
            elementId: "e2",
            name: "Second",
            microversionId: "mv-1",
            sortOrder: 1
        });
        const configurationSpy = vi.spyOn(
            ConfigurationEndpoints,
            "getConfiguration"
        );

        const result = await loadGroup(CTX, LOADED_TARGET, false);

        expect(result).toMatchObject({ loadedElements: 0 });
        expect(configurationSpy).not.toHaveBeenCalled();
        const rows = await db
            .select()
            .from(insertables)
            .orderBy(asc(insertables.sortOrder))
            .all();
        expect(rows.map((row) => row.elementId)).toEqual(["e2", "e1"]);
    });

    it("files each insertable under its tab's outermost folder, reloaded or not", async () => {
        vi.spyOn(DocumentEndpoints, "getContents").mockResolvedValue({
            elements: [tab("top"), tab("kept"), tab("new")],
            folders: {
                btType: OnshapeFolderEntryType.GROUP,
                groups: [
                    {
                        btType: OnshapeFolderEntryType.ELEMENT,
                        elementId: "top"
                    },
                    {
                        btType: OnshapeFolderEntryType.GROUP,
                        groupName: "Gears",
                        groups: [
                            {
                                btType: OnshapeFolderEntryType.ELEMENT,
                                elementId: "kept"
                            },
                            {
                                btType: OnshapeFolderEntryType.GROUP,
                                groupName: "Spur",
                                groups: [
                                    {
                                        btType: OnshapeFolderEntryType.ELEMENT,
                                        elementId: "new"
                                    }
                                ]
                            }
                        ]
                    }
                ]
            }
        });
        await seedInsertable(db, {
            id: "ins-top",
            elementId: "top",
            microversionId: "mv-1",
            sortOrder: 0
        });
        await seedInsertable(db, {
            id: "ins-kept",
            elementId: "kept",
            microversionId: "mv-1",
            sortOrder: 1
        });
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );

        await loadGroup(CTX, LOADED_TARGET, false);

        const rows = await db
            .select()
            .from(insertables)
            .orderBy(asc(insertables.sortOrder))
            .all();
        expect(rows.map((row) => [row.elementId, row.folder])).toEqual([
            ["top", null],
            ["kept", "Gears"],
            ["new", "Gears"]
        ]);
        expect((await readGroup())?.foldersLoaded).toBe(true);
    });

    // Renaming the tab, not deleting it, is how an author retires a part.
    it("removes an insertable whose tab is now named deprecated", async () => {
        mockContents([
            tab("e1"),
            { ...tab("e2", "mv-2"), name: "Old gearbox (deprecated)" }
        ]);
        for (const elementId of ["e1", "e2"]) {
            await seedInsertable(db, {
                id: `ins-${elementId}`,
                elementId,
                name: "Existing",
                microversionId: "mv-1"
            });
        }
        const configurationSpy = vi.spyOn(
            ConfigurationEndpoints,
            "getConfiguration"
        );

        const result = await loadGroup(CTX, LOADED_TARGET, false);

        expect(result).toMatchObject({ loadedElements: 0, deletedElements: 1 });
        expect(configurationSpy).not.toHaveBeenCalled();
        const rows = await db.select().from(insertables).all();
        expect(rows.map((row) => row.elementId)).toEqual(["e1"]);
    });

    it("leaves a replaced insertable at its last version, its tab changed, deprecated or gone", async () => {
        mockContents([
            tab("e1"),
            { ...tab("e2", "mv-2"), name: "Old gearbox (deprecated)" },
            tab("e4", "mv-2")
        ]);
        const configurationSpy = vi.spyOn(
            ConfigurationEndpoints,
            "getConfiguration"
        );
        for (const elementId of ["e1", "e2", "e3", "e4"]) {
            await seedInsertable(db, {
                id: `ins-${elementId}`,
                elementId,
                microversionId: "mv-1",
                versionId: "inst-1",
                replacedById: elementId === "e1" ? null : "ins-e1"
            });
        }

        const result = await loadGroup(CTX, LOADED_TARGET, false);

        expect(result).toMatchObject({ loadedElements: 0, deletedElements: 0 });
        expect(configurationSpy).not.toHaveBeenCalled();
        const rows = await db.select().from(insertables).all();
        expect(
            Object.fromEntries(rows.map((row) => [row.id, row.versionId]))
        ).toEqual({
            "ins-e1": "v-2",
            "ins-e2": "inst-1",
            "ins-e3": "inst-1",
            "ins-e4": "inst-1"
        });
    });

    it("makes room in the tab order for a newly added tab", async () => {
        mockContents([tab("new"), tab("e1")]);
        await seedInsertable(db, {
            id: "ins-e1",
            elementId: "e1",
            name: "Existing",
            microversionId: "mv-1",
            sortOrder: 0
        });
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            NO_CONFIGURATION
        );

        await loadGroup(CTX, LOADED_TARGET, false);

        const rows = await db
            .select()
            .from(insertables)
            .orderBy(asc(insertables.sortOrder))
            .all();
        expect(rows.map((row) => row.elementId)).toEqual(["new", "e1"]);
        expect(rows.map((row) => row.sortOrder)).toEqual([0, 1]);
    });

    // The stale version brings the next reload back to retry it.
    it("holds the version back and flags the insertable that failed", async () => {
        mockContents([tab("e1"), tab("e2")]);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockImplementation(
            (_client, elementPath) =>
                elementPath.elementId === "e2"
                    ? Promise.reject(new Error("boom"))
                    : Promise.resolve(NO_CONFIGURATION)
        );

        const result = await loadGroup(CTX, LOADED_TARGET, false);

        expect(result).toMatchObject({ loadedElements: 1, failedElements: 1 });

        const groupRow = await readGroup();
        expect(groupRow?.versionId).toBe("inst-1");
        expect(groupRow?.buildIssues).toContainEqual({
            type: BuildIssueType.INSERTABLES_FAILED
        });

        // The one that failed is kept hidden, saying why, so the build card shows it.
        const rows = await db
            .select()
            .from(insertables)
            .orderBy(asc(insertables.sortOrder))
            .all();
        expect(rows.map((row) => row.elementId)).toEqual(["e1", "e2"]);
        expect(rows[1]).toMatchObject({
            isVisible: false,
            microversionId: "",
            buildIssues: [{ type: BuildIssueType.LOAD_FAILED, reason: "boom" }]
        });
    });

    it("loads a tab that failed its first load in place of its hidden row", async () => {
        mockContents([tab("e1")]);
        const getConfiguration = vi
            .spyOn(ConfigurationEndpoints, "getConfiguration")
            .mockRejectedValueOnce(new Error("boom"));
        await loadGroup(CTX, LOADED_TARGET, false);
        getConfiguration.mockResolvedValue(NO_CONFIGURATION);

        const result = await loadGroup(CTX, LOADED_TARGET, false);

        expect(result).toMatchObject({ loadedElements: 1, failedElements: 0 });
        const rows = await db.select().from(insertables).all();
        expect(rows).toHaveLength(1);
        expect(rows[0].buildIssues).not.toContainEqual(
            expect.objectContaining({ type: BuildIssueType.LOAD_FAILED })
        );
        expect((await readGroup())?.versionId).toBe("v-2");
    });

    it("adds LOAD_FAILED, with why, to a failed insertable's existing issues", async () => {
        mockContents([tab("e1", "mv-2")]);
        // A row from a previous good load, carrying an unrelated issue.
        await seedInsertable(db, {
            id: "ins-e1",
            elementId: "e1",
            name: "Existing",
            buildIssues: [{ type: BuildIssueType.NO_VENDORS }]
        });
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockRejectedValue(
            new Error("boom")
        );

        await loadGroup(CTX, LOADED_TARGET, false);

        const row = await db
            .select()
            .from(insertables)
            .where(eq(insertables.id, "ins-e1"))
            .get();
        expect(row?.buildIssues).toEqual([
            { type: BuildIssueType.NO_VENDORS },
            { type: BuildIssueType.LOAD_FAILED, reason: "boom" }
        ]);
        // Untouched otherwise — the failed load never reached its save.
        expect(row?.name).toBe("Existing");
    });
});
