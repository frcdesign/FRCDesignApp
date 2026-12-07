import { env } from "cloudflare:workers";
import { introspectWorkflowInstance } from "cloudflare:test";
import { asc, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "../../db/client";
import { resetDb } from "../../../__test_utils__";
import type { OAuthApi } from "../../lib/onshape/client";
import * as Blobs from "../../lib/onshape/endpoints/blobs";
import * as Documents from "../../lib/onshape/endpoints/documents";
import * as Versions from "../../lib/onshape/endpoints/versions";
import {
    type OnshapeDocumentContents,
    type OnshapeElement,
    OnshapeElementType,
    type OnshapeFolderEntry,
    OnshapeFolderEntryType
} from "../../lib/onshape/types";
import * as BackgroundSessions from "../auth/background-sessions";
import * as ThumbnailStore from "../thumbnails/store";
import * as Registration from "../webhooks/registration";
import { FeatureScriptProblem, FeatureScriptsLoadState } from "./contract";
import { getLoadStatus } from "./load-status";
import type { LoadFeatureScriptsParams } from "./load-claim";
import { MANIFEST_TAB_NAME } from "./manifest";
import { iconHash, storeFeatureScript } from "./release";
import { featureScripts, featureScriptsDocument } from "./schema";
import { iconKey } from "./store";
import * as Notify from "../push/notify";
import {
    FEATURE_ICON,
    featureScriptRecord
} from "../../../__test_utils__/release-fixtures";

const db = getDb(env.DB);
const DOCUMENT_ID = env.FEATURESCRIPTS_DOCUMENT_ID;
/** What every icon tab holds here. */
const SVG_HASH = await iconHash("<svg/>");

/** As `POST /api/releases` stores it. */
function release(
    overrides: Parameters<typeof featureScriptRecord>[0] = {}
): Promise<void> {
    return storeFeatureScript(env, DOCUMENT_ID, featureScriptRecord(overrides));
}

const downloaded = (elementId: string) =>
    vi
        .mocked(Blobs.downloadBlob)
        .mock.calls.some(([, path]) => path.elementId === elementId);

const { FEATURE_STUDIO, PART_STUDIO, BLOB } = OnshapeElementType;

function tab(
    id: string,
    elementType: OnshapeElementType,
    name = id,
    microversionId = `mv-${id}`
): OnshapeElement {
    return { id, name, elementType, microversionId };
}

const ref = (elementId: string): OnshapeFolderEntry => ({
    btType: OnshapeFolderEntryType.ELEMENT,
    elementId
});

const MANIFEST_FEATURE = {
    description: "Does a thing.",
    version: "1.0.0",
    sourceUrl: "https://github.com/robot-education/robot-code/blob/x"
};

/** Two features sharing an example in a folder, and one at the top level with none. */
function frontend(extrudeMicroversion = "mv-extrude"): {
    contents: OnshapeDocumentContents;
    manifest: object;
} {
    const elements = [
        tab("manifest", BLOB, MANIFEST_TAB_NAME),
        tab("extrude", FEATURE_STUDIO, "multiExtrude.fs", extrudeMicroversion),
        tab("revolve", FEATURE_STUDIO, "multiRevolve.fs"),
        tab("multi", PART_STUDIO, "Multi extrude"),
        tab("extrude-icon", BLOB, "Multi extrude icon.svg"),
        tab("frame", FEATURE_STUDIO, "robotFrame.fs")
    ];
    return {
        contents: {
            elements,
            folders: {
                btType: OnshapeFolderEntryType.GROUP,
                groups: [
                    ref("manifest"),
                    {
                        btType: OnshapeFolderEntryType.GROUP,
                        groupName: "Basic operations",
                        groups: [ref("extrude"), ref("revolve"), ref("multi")]
                    },
                    ref("extrude-icon"),
                    ref("frame")
                ]
            }
        },
        manifest: {
            schemaVersion: 1,
            features: [
                {
                    ...MANIFEST_FEATURE,
                    studioElementId: "extrude",
                    featureType: "multiExtrude",
                    name: "Multi extrude",
                    iconElementId: "extrude-icon"
                },
                {
                    ...MANIFEST_FEATURE,
                    studioElementId: "revolve",
                    featureType: "multiRevolve",
                    name: "Multi revolve",
                    iconElementId: null
                },
                {
                    ...MANIFEST_FEATURE,
                    studioElementId: "frame",
                    featureType: "robotFrame",
                    name: "Robot frame",
                    iconElementId: null
                }
            ]
        }
    };
}

let version: string;
/** The workspace: the manifest, examples and icons. */
let document: ReturnType<typeof frontend>;
/** The latest version's contents, where features are added from; the workspace's unless a test sets it. */
let versionContents: OnshapeDocumentContents | undefined;
let thumbnailUploads: string[];
let thumbnailInstances: string[];

async function runLoad(
    id: string,
    params: LoadFeatureScriptsParams = { force: false },
    status: "complete" | "errored" = "complete"
): Promise<void> {
    await using instance = await introspectWorkflowInstance(
        env.LOAD_FEATURESCRIPTS_WORKFLOW,
        id
    );
    await instance.modify(async (m) => {
        await m.disableSleeps();
    });
    await env.LOAD_FEATURESCRIPTS_WORKFLOW.create({ id, params });
    await instance.waitForStatus(status);
}

function readRows() {
    return db
        .select()
        .from(featureScripts)
        .orderBy(asc(featureScripts.sortOrder))
        .all();
}

describe("LoadFeatureScriptsWorkflow", () => {
    beforeEach(async () => {
        await resetDb(db);
        const { keys } = await env.KV.list();
        await Promise.all(keys.map((key) => env.KV.delete(key.name)));
        version = "v-1";
        document = frontend();
        versionContents = undefined;
        thumbnailUploads = [];
        thumbnailInstances = [];
        vi.spyOn(
            BackgroundSessions,
            "getBackgroundOnshapeApi"
        ).mockResolvedValue({} as OAuthApi);
        vi.spyOn(Documents, "getDocument").mockResolvedValue({
            id: DOCUMENT_ID,
            name: "Frontend",
            public: true,
            defaultWorkspace: { id: "w" }
        });
        vi.spyOn(Versions, "getLatestVersion").mockImplementation(() =>
            Promise.resolve({
                id: version,
                name: version,
                createdAt: new Date().toISOString()
            })
        );
        vi.spyOn(Documents, "getContents").mockImplementation((_api, path) =>
            Promise.resolve(
                path.instanceType === "v"
                    ? (versionContents ?? document.contents)
                    : document.contents
            )
        );
        vi.spyOn(Blobs, "downloadBlob").mockImplementation((_api, path) =>
            Promise.resolve(
                new Response(
                    path.elementId === "manifest"
                        ? JSON.stringify(document.manifest)
                        : "<svg/>"
                )
            )
        );
        vi.spyOn(ThumbnailStore, "uploadThumbnails").mockImplementation(
            (_bucket, _api, path, _workspace, microversionId) => {
                thumbnailUploads.push(path.elementId);
                thumbnailInstances.push(
                    `${path.instanceType}/${path.instanceId}`
                );
                return Promise.resolve(
                    ThumbnailStore.thumbnailUrls(path.elementId, microversionId)
                );
            }
        );
        vi.spyOn(Registration, "ensureWebhook").mockResolvedValue();
        vi.spyOn(Notify, "pushFeatureScriptsChanged").mockResolvedValue();
    });
    afterEach(() => vi.restoreAllMocks());

    it("loads what the manifest lists, with examples by name and place, and icons", async () => {
        await runLoad("first");

        expect(await getLoadStatus(env)).toMatchObject({
            state: FeatureScriptsLoadState.LOADED,
            versionName: "v-1",
            featureCount: 3,
            failedCount: 0
        });
        const rows = await readRows();
        expect(
            rows.map((row) => ({
                elementId: row.elementId,
                name: row.name,
                category: row.category,
                exampleElementId: row.exampleElementId,
                iconHash: row.iconHash,
                problems: row.problems,
                isVisible: row.isVisible
            }))
        ).toEqual([
            {
                elementId: "extrude",
                name: "Multi extrude",
                category: "Basic operations",
                exampleElementId: "multi",
                iconHash: SVG_HASH,
                problems: [],
                isVisible: true
            },
            {
                elementId: "revolve",
                name: "Multi revolve",
                category: "Basic operations",
                exampleElementId: "multi",
                iconHash: null,
                problems: [FeatureScriptProblem.NO_ICON],
                isVisible: true
            },
            {
                elementId: "frame",
                name: "Robot frame",
                category: null,
                exampleElementId: null,
                iconHash: null,
                problems: [
                    FeatureScriptProblem.NO_EXAMPLE,
                    FeatureScriptProblem.NO_ICON
                ],
                isVisible: true
            }
        ]);
        // The shared example is rendered once, from the workspace.
        expect(thumbnailUploads).toEqual(["multi"]);
        expect(thumbnailInstances).toEqual(["w/w"]);
        expect(Blobs.downloadBlob).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                instanceType: "w",
                elementId: "manifest"
            })
        );
        expect(await env.BLOB.get(iconKey(SVG_HASH))).not.toBeNull();
        expect(rows[0]).toMatchObject({
            sourceDocumentId: DOCUMENT_ID,
            sourceVersionId: "v-1",
            sourceElementId: "extrude"
        });
        expect(await db.select().from(featureScriptsDocument).get()).toEqual({
            documentId: DOCUMENT_ID,
            workspaceId: "w",
            cacheVersion: 1
        });
        expect(Registration.ensureWebhook).toHaveBeenCalled();
    });

    it("loads only what changed in a new version, keeping each feature's id and visibility", async () => {
        await runLoad("first");
        const [extrude] = await readRows();
        await db
            .update(featureScripts)
            .set({ isVisible: false })
            .where(eq(featureScripts.elementId, "extrude"));

        version = "v-2";
        document = frontend("mv-extrude-2");
        thumbnailUploads = [];
        await runLoad("second");

        const [after] = await readRows();
        expect(after).toMatchObject({
            id: extrude.id,
            microversionId: "mv-extrude-2",
            isVisible: false
        });
        // The example didn't change, so its thumbnail isn't asked for again.
        expect(thumbnailUploads).toEqual(["multi"]);
        expect(
            (await db.select().from(featureScriptsDocument).get())?.cacheVersion
        ).toBe(2);
    });

    it("reads a manifest edited in the workspace without a new version", async () => {
        await runLoad("first");
        document.manifest = {
            schemaVersion: 1,
            features: (
                document.manifest as { features: object[] }
            ).features.map((feature) => ({
                ...feature,
                description: "Does it better."
            }))
        };

        await runLoad("second");

        expect(await getLoadStatus(env)).toMatchObject({
            state: FeatureScriptsLoadState.LOADED,
            versionName: "v-1"
        });
        expect((await readRows()).map((row) => row.description)).toEqual([
            "Does it better.",
            "Does it better.",
            "Does it better."
        ]);
    });

    it("adds from the version, and leaves out a studio only the workspace has", async () => {
        versionContents = {
            ...document.contents,
            elements: document.contents.elements
                .filter((element) => element.id !== "frame")
                .map((element) =>
                    element.id === "extrude"
                        ? { ...element, microversionId: "mv-extrude-released" }
                        : element
                )
        };
        document = frontend("mv-extrude-edited");

        await runLoad("first");

        const rows = await readRows();
        expect(rows.map((row) => row.elementId)).toEqual([
            "extrude",
            "revolve"
        ]);
        expect(rows[0].microversionId).toBe("mv-extrude-released");
    });

    it("leaves the list alone when nothing changed", async () => {
        await runLoad("first");
        thumbnailUploads = [];

        await runLoad("again");

        expect(thumbnailUploads).toEqual([]);
        expect(await getLoadStatus(env)).toMatchObject({
            state: FeatureScriptsLoadState.UP_TO_DATE,
            versionName: "v-1",
            featureCount: 3
        });
        expect(
            (await db.select().from(featureScriptsDocument).get())?.cacheVersion
        ).toBe(1);
    });

    it("drops a feature the manifest no longer lists", async () => {
        await runLoad("first");
        version = "v-2";
        document.manifest = {
            schemaVersion: 1,
            features: (
                document.manifest as { features: { studioElementId: string }[] }
            ).features.filter((feature) => feature.studioElementId !== "frame")
        };

        await runLoad("second");

        expect((await readRows()).map((row) => row.elementId)).toEqual([
            "extrude",
            "revolve"
        ]);
    });

    it("changes nothing when the workspace has no manifest", async () => {
        document.contents = {
            ...document.contents,
            elements: document.contents.elements.filter(
                (element) => element.id !== "manifest"
            )
        };

        await runLoad("broken", { force: false }, "errored");

        expect(await readRows()).toEqual([]);
        expect(await getLoadStatus(env)).toMatchObject({
            state: FeatureScriptsLoadState.FAILED,
            error: "The frontend document's workspace has no featurescripts.json"
        });
        expect(
            await db.select().from(featureScriptsDocument).get()
        ).toBeUndefined();
    });
});

describe("LoadFeatureScriptsWorkflow with releases", () => {
    beforeEach(async () => {
        await resetDb(db);
        const { keys } = await env.KV.list();
        await Promise.all(keys.map((key) => env.KV.delete(key.name)));
        version = "v-1";
        document = frontend();
        versionContents = undefined;
        thumbnailUploads = [];
        vi.spyOn(
            BackgroundSessions,
            "getBackgroundOnshapeApi"
        ).mockResolvedValue({} as OAuthApi);
        vi.spyOn(Documents, "getDocument").mockResolvedValue({
            id: DOCUMENT_ID,
            name: "Frontend",
            public: true,
            defaultWorkspace: { id: "w" }
        });
        vi.spyOn(Versions, "getLatestVersion").mockImplementation(() =>
            Promise.resolve({
                id: version,
                name: version,
                createdAt: new Date().toISOString()
            })
        );
        vi.spyOn(Documents, "getContents").mockImplementation(() =>
            Promise.resolve(document.contents)
        );
        vi.spyOn(Blobs, "downloadBlob").mockImplementation((_api, path) =>
            Promise.resolve(
                new Response(
                    path.elementId === "manifest"
                        ? JSON.stringify(document.manifest)
                        : "<svg/>"
                )
            )
        );
        vi.spyOn(ThumbnailStore, "uploadThumbnails").mockImplementation(
            (_bucket, _api, path, _workspace, microversionId) => {
                thumbnailUploads.push(path.elementId);
                return Promise.resolve(
                    ThumbnailStore.thumbnailUrls(path.elementId, microversionId)
                );
            }
        );
        vi.spyOn(Registration, "ensureWebhook").mockResolvedValue();
        vi.spyOn(Notify, "pushFeatureScriptsChanged").mockResolvedValue();
    });
    afterEach(() => vi.restoreAllMocks());

    it("takes a released feature from its record, and only its example and folder from the workspace", async () => {
        await release();

        await runLoad("first");

        const rows = await readRows();
        expect(rows.map((row) => row.elementId)).toEqual([
            "extrude",
            "revolve",
            "frame"
        ]);
        expect(rows[0]).toMatchObject({
            name: "Multi extrude",
            description: "Extrudes many.",
            releaseVersion: "2.0.0",
            sourceDocumentId: "backend",
            sourceVersionId: "bv-1",
            sourceElementId: "backend-extrude",
            microversionId: "bmv-extrude",
            iconHash: await iconHash(FEATURE_ICON),
            category: "Basic operations",
            exampleElementId: "multi",
            problems: []
        });
        expect(thumbnailUploads).toEqual(["multi"]);
        // Its manifest entry's icon tab is never read.
        expect(downloaded("extrude-icon")).toBe(false);
        expect(rows[1]).toMatchObject({
            sourceDocumentId: DOCUMENT_ID,
            sourceVersionId: "v-1"
        });
    });

    it("leaves out a deprecated feature the manifest still lists", async () => {
        await release();
        await release({ deprecated: true });

        await runLoad("first");

        expect((await readRows()).map((row) => row.elementId)).toEqual([
            "revolve",
            "frame"
        ]);
    });

    it("reads no manifest and no version when every feature is released", async () => {
        document.contents = {
            ...document.contents,
            elements: document.contents.elements.filter(
                (element) => element.id !== "manifest"
            )
        };
        await release();
        await release({
            frontendElementId: "frame",
            featureType: "robotFrame",
            name: "Robot frame",
            icon: undefined
        });

        await runLoad("first");

        const rows = await readRows();
        expect(
            rows.map((row) => ({
                elementId: row.elementId,
                problems: row.problems
            }))
        ).toEqual([
            { elementId: "extrude", problems: [] },
            {
                elementId: "frame",
                problems: [
                    FeatureScriptProblem.NO_EXAMPLE,
                    FeatureScriptProblem.NO_ICON
                ]
            }
        ]);
        expect(Versions.getLatestVersion).not.toHaveBeenCalled();
        expect(Blobs.downloadBlob).not.toHaveBeenCalled();
        expect(await getLoadStatus(env)).toMatchObject({
            state: FeatureScriptsLoadState.LOADED,
            featureCount: 2
        });
    });

    it("keeps a feature released during the load", async () => {
        await release();
        // A record arriving while the load runs: posted as the workspace is read.
        vi.mocked(Documents.getContents).mockImplementation(async () => {
            await release({
                frontendElementId: "late",
                featureType: "late",
                name: "Late"
            });
            return document.contents;
        });

        await runLoad("first");

        expect((await readRows()).map((row) => row.elementId)).toContain(
            "late"
        );
    });
});
