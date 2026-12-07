import { env } from "cloudflare:workers";
import { introspectWorkflowInstance } from "cloudflare:test";
import { asc, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "../../db/client";
import { resetDb } from "../../../__test_utils__";
import type { OAuthApi } from "../../lib/onshape/client";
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
import { FeatureScriptProblem, FeatureScriptsLoadState } from "./contract";
import { getLoadStatus } from "./load-status";
import type { LoadFeatureScriptsParams } from "./load-claim";
import { iconHash, storeFeatureScript } from "./release";
import { featureScripts, featureScriptsDocument } from "./schema";
import * as Notify from "../push/notify";
import {
    FEATURE_ICON,
    featureScriptRecord
} from "../../../__test_utils__/release-fixtures";

const db = getDb(env.DB);
const DOCUMENT_ID = env.FEATURESCRIPTS_DOCUMENT_ID;

/** As `POST /api/releases` stores it. */
function release(
    overrides: Parameters<typeof featureScriptRecord>[0] = {}
): Promise<void> {
    return storeFeatureScript(env, DOCUMENT_ID, featureScriptRecord(overrides));
}

const ROBOT_FRAME = {
    frontendElementId: "frame",
    elementId: "backend-frame",
    featureType: "robotFrame",
    name: "Robot frame",
    icon: undefined
};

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

/** Two features sharing an example in a folder, and one at the top level with none. */
function frontend(exampleMicroversion = "mv-multi"): OnshapeDocumentContents {
    return {
        elements: [
            tab("extrude", FEATURE_STUDIO, "multiExtrude.fs"),
            tab("revolve", FEATURE_STUDIO, "multiRevolve.fs"),
            tab("multi", PART_STUDIO, "Multi extrude", exampleMicroversion),
            tab("extrude-icon", BLOB, "Multi extrude icon.svg"),
            tab("frame", FEATURE_STUDIO, "robotFrame.fs")
        ],
        folders: {
            btType: OnshapeFolderEntryType.GROUP,
            groups: [
                {
                    btType: OnshapeFolderEntryType.GROUP,
                    groupName: "Basic operations",
                    groups: [ref("extrude"), ref("revolve"), ref("multi")]
                },
                ref("extrude-icon"),
                ref("frame")
            ]
        }
    };
}

let contents: OnshapeDocumentContents;
let thumbnailUploads: string[];
let thumbnailInstances: string[];

async function runLoad(
    id: string,
    params: LoadFeatureScriptsParams = { force: false }
): Promise<void> {
    await using instance = await introspectWorkflowInstance(
        env.LOAD_FEATURESCRIPTS_WORKFLOW,
        id
    );
    await instance.modify(async (m) => {
        await m.disableSleeps();
    });
    await env.LOAD_FEATURESCRIPTS_WORKFLOW.create({ id, params });
    await instance.waitForStatus("complete");
}

function readRows() {
    return db
        .select()
        .from(featureScripts)
        .orderBy(asc(featureScripts.sortOrder))
        .all();
}

async function cacheVersion(): Promise<number | undefined> {
    return (await db.select().from(featureScriptsDocument).get())
        ?.cacheVersion;
}

describe("LoadFeatureScriptsWorkflow", () => {
    beforeEach(async () => {
        await resetDb(db);
        const { keys } = await env.KV.list();
        await Promise.all(keys.map((key) => env.KV.delete(key.name)));
        contents = frontend();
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
        vi.spyOn(Versions, "getLatestVersion");
        vi.spyOn(Documents, "getContents").mockImplementation(() =>
            Promise.resolve(contents)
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
        vi.spyOn(Notify, "pushFeatureScriptsChanged").mockResolvedValue();
    });
    afterEach(() => vi.restoreAllMocks());

    it("takes a released feature from its record, and only its example and folder from the workspace", async () => {
        await release();
        await release(ROBOT_FRAME);

        await runLoad("first");

        const rows = await readRows();
        expect(rows.map((row) => row.elementId)).toEqual(["extrude", "frame"]);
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
        expect(rows[1]).toMatchObject({
            category: null,
            exampleElementId: null,
            problems: [
                FeatureScriptProblem.NO_EXAMPLE,
                FeatureScriptProblem.NO_ICON
            ]
        });
        expect(thumbnailUploads).toEqual(["multi"]);
        expect(thumbnailInstances).toEqual(["w/w"]);
        // A tab no record names is never read, nor the version.
        expect(Versions.getLatestVersion).not.toHaveBeenCalled();
        expect(await getLoadStatus(env)).toMatchObject({
            state: FeatureScriptsLoadState.LOADED,
            featureCount: 2,
            failedCount: 0
        });
        expect(await db.select().from(featureScriptsDocument).get()).toEqual(
            expect.objectContaining({ documentId: DOCUMENT_ID, workspaceId: "w" })
        );
    });

    it("renders an example again when it changes, keeping each feature's id and visibility", async () => {
        await release();
        await runLoad("first");
        const [extrude] = await readRows();
        await db
            .update(featureScripts)
            .set({ isVisible: false })
            .where(eq(featureScripts.elementId, "extrude"));

        contents = frontend("mv-multi-2");
        thumbnailUploads = [];
        await runLoad("second");

        expect((await readRows())[0]).toMatchObject({
            id: extrude.id,
            exampleMicroversionId: "mv-multi-2",
            isVisible: false
        });
        expect(thumbnailUploads).toEqual(["multi"]);
    });

    it("leaves the list alone when nothing changed", async () => {
        await release();
        await runLoad("first");
        const before = await cacheVersion();
        thumbnailUploads = [];

        await runLoad("again");

        expect(thumbnailUploads).toEqual([]);
        expect(await getLoadStatus(env)).toMatchObject({
            state: FeatureScriptsLoadState.UP_TO_DATE,
            featureCount: 1
        });
        expect(await cacheVersion()).toBe(before);
    });

    it("leaves out a deprecated feature", async () => {
        await release();
        await release(ROBOT_FRAME);
        await release({ deprecated: true });

        await runLoad("first");

        expect((await readRows()).map((row) => row.elementId)).toEqual([
            "frame"
        ]);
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
            return contents;
        });

        await runLoad("first");

        expect((await readRows()).map((row) => row.elementId)).toContain(
            "late"
        );
    });
});
