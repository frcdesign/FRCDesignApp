import { eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    loggedEvents,
    MOCK_ONSHAPE_API,
    createTestApp,
    jsonRequest
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import * as PartStudioEndpoints from "../../lib/onshape/endpoints/part-studios";
import { INSERT_RETRY } from "../../lib/onshape/retry";
import {
    type AddFeatureScriptOut,
    type FeatureScriptFavoritesOut,
    FeatureScriptCategory,
    FeatureScriptProblem,
    type FeatureScriptStatsOut,
    type FeatureScriptsOut
} from "./contract";
import { type VersionsOut } from "../library/contract";
import { featureScripts, featureScriptsDocument } from "./schema";
import { iconKey } from "./store";
import { AccessLevel } from "../auth/access-level";
import { EventType } from "../analytics/usage";

const db = getDb(env.DB);

const targetPath = {
    documentId: "doc-target",
    instanceType: "w",
    instanceId: "w-target",
    elementId: "target-element"
};

const ICON_HASH = "a".repeat(64);

async function seed() {
    await db.insert(featureScriptsDocument).values({
        documentId: "frontend",
        workspaceId: "w-1",
        cacheVersion: 3
    });
    await db.insert(featureScripts).values([
        {
            id: "frame",
            elementId: "e-frame",
            sourceDocumentId: "backend",
            sourceVersionId: "bv-1",
            sourceElementId: "b-frame",
            microversionId: "mv-frame",
            featureType: "robotFrame",
            name: "Robot frame",
            description: "Add tube along an edge.",
            exampleElementId: "e-frame-example",
            exampleMicroversionId: "mv-frame-example",
            iconHash: ICON_HASH,
            releaseVersion: "1.3.0",
            sourceUrl:
                "https://github.com/robot-education/robot-code/blob/robotFrame/v1.3.0/featurescripts/released/frame/robotFrame.fs"
        },
        {
            id: "belt",
            elementId: "e-belt",
            sourceDocumentId: "frontend",
            sourceVersionId: "v-1",
            sourceElementId: "e-belt",
            microversionId: "mv-belt",
            featureType: "robotBelt",
            name: "Robot belt",
            description: "Add a belt."
        }
    ]);
}

describe("featurescripts routes", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("GET /versions answers the FeatureScripts' cache version, 0 before a record", async () => {
        const app = createTestApp();
        const before: VersionsOut = await (
            await app.request("/api/versions", {}, env)
        ).json();
        expect(before.featureScripts).toBe(0);

        await seed();
        const after: VersionsOut = await (
            await app.request("/api/versions", {}, env)
        ).json();
        expect(after.featureScripts).toBe(3);
    });

    it("GET /featurescripts lists the features in categories.ts's order, an unlisted one last, with its problems", async () => {
        await seed();
        const res = await createTestApp().request(
            "/api/featurescripts?v=3",
            {},
            env
        );
        expect(res.status).toBe(200);
        const body: FeatureScriptsOut = await res.json();

        expect(body.documentId).toBe("frontend");
        expect(body.workspaceId).toBe("w-1");
        expect(body.features.map((feature) => feature.id)).toEqual([
            "frame",
            "belt"
        ]);
        expect(body.features[1]).toEqual({
            id: "belt",
            elementId: "e-belt",
            addedFrom: {
                documentId: "frontend",
                versionId: "v-1",
                elementId: "e-belt"
            },
            featureType: "robotBelt",
            name: "Robot belt",
            description: "Add a belt.",
            isVisible: true,
            problems: [
                FeatureScriptProblem.NO_EXAMPLE,
                FeatureScriptProblem.NO_ICON,
                FeatureScriptProblem.NO_CATEGORY
            ]
        });
        expect(body.features[0]).toMatchObject({
            featureType: "robotFrame",
            addedFrom: {
                documentId: "backend",
                versionId: "bv-1",
                elementId: "b-frame"
            },
            category: FeatureScriptCategory.PARTS,
            releaseVersion: "1.3.0",
            sourceUrl:
                "https://github.com/robot-education/robot-code/blob/robotFrame/v1.3.0/featurescripts/released/frame/robotFrame.fs",
            exampleElementId: "e-frame-example",
            thumbnailUrls: {
                small: expect.stringContaining("e-frame-example"),
                large: expect.stringContaining("mv-frame-example")
            },
            iconUrl: `/api/featurescripts/icons/${ICON_HASH}`,
            problems: []
        });
    });

    it("GET /featurescripts/icons serves the stored SVG sandboxed, and 404s a missing one", async () => {
        const svg = "<svg xmlns='http://www.w3.org/2000/svg'/>";
        await env.BLOB.put(iconKey(ICON_HASH), svg);
        const app = createTestApp();

        const res = await app.request(
            `/api/featurescripts/icons/${ICON_HASH}`,
            {},
            env
        );
        expect(res.status).toBe(200);
        expect(res.headers.get("Content-Type")).toBe("image/svg+xml");
        expect(res.headers.get("Content-Security-Policy")).toBe("sandbox");
        expect(res.headers.get("Cache-Control")).toContain("immutable");
        expect(await res.text()).toBe(svg);

        const missing = await app.request(
            `/api/featurescripts/icons/${"b".repeat(64)}`,
            {},
            env
        );
        expect(missing.status).toBe(404);
        expect(missing.headers.get("Cache-Control")).toContain("no-store");

        const malformed = await app.request(
            "/api/featurescripts/icons/..%2Fthumbnails",
            {},
            env
        );
        expect(malformed.status).toBe(400);
    });

    it("POST /featurescripts/:id/add adds the feature from its release's version", async () => {
        await seed();
        const spy = vi
            .spyOn(PartStudioEndpoints, "addPartStudioFeature")
            .mockResolvedValue({ feature: { featureId: "feat-1" } });

        const res = await createTestApp().request(
            "/api/featurescripts/frame/add",
            jsonRequest("POST", { targetPath }),
            env
        );
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            featureId: "feat-1"
        } satisfies AddFeatureScriptOut);

        expect(spy).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            targetPath,
            {
                btType: "BTMFeature-134",
                featureType: "robotFrame",
                name: "Robot frame",
                namespace: "dbackend::vbv-1::eb-frame::mmv-frame",
                parameters: []
            },
            INSERT_RETRY.timeoutMs
        );
    });

    it("POST /featurescripts/:id/add refuses a feature that isn't there, and a signed-out caller", async () => {
        await seed();
        const spy = vi.spyOn(PartStudioEndpoints, "addPartStudioFeature");

        const missing = await createTestApp().request(
            "/api/featurescripts/gone/add",
            jsonRequest("POST", { targetPath }),
            env
        );
        expect(missing.status).toBe(404);

        const signedOut = await createTestApp({
            signedIn: false,
            isAuthenticated: false
        }).request(
            "/api/featurescripts/frame/add",
            jsonRequest("POST", { targetPath }),
            env
        );
        expect(signedOut.status).toBe(401);
        expect(spy).not.toHaveBeenCalled();
    });

    it("favorites a feature once per caller, lists them oldest first, and unfavorites", async () => {
        await seed();
        const alice = createTestApp({ userId: "alice" });
        const bob = createTestApp({ userId: "bob" });
        const favorites = async (app: ReturnType<typeof createTestApp>) => {
            const res = await app.request(
                "/api/featurescripts/favorites",
                {},
                env
            );
            expect(res.headers.get("Cache-Control")).toContain("no-store");
            const body: FeatureScriptFavoritesOut = await res.json();
            return body.featureScriptIds;
        };

        for (const id of ["frame", "belt", "frame"]) {
            const res = await alice.request(
                `/api/featurescripts/${id}/favorite`,
                { method: "POST" },
                env
            );
            expect(res.status).toBe(200);
        }
        expect(await favorites(alice)).toEqual(["frame", "belt"]);
        expect(await favorites(bob)).toEqual([]);

        await alice.request(
            "/api/featurescripts/frame/favorite",
            { method: "DELETE" },
            env
        );
        expect(await favorites(alice)).toEqual(["belt"]);
    });

    it("refuses to favorite a feature that isn't there, and a signed-out caller", async () => {
        await seed();
        const missing = await createTestApp().request(
            "/api/featurescripts/gone/favorite",
            { method: "POST" },
            env
        );
        expect(missing.status).toBe(404);

        const signedOut = await createTestApp({
            signedIn: false,
            isAuthenticated: false
        }).request("/api/featurescripts/favorites", {}, env);
        expect(signedOut.status).toBe(401);
    });

    it("drops a feature's favorites with the feature", async () => {
        await seed();
        const app = createTestApp();
        await app.request(
            "/api/featurescripts/frame/favorite",
            { method: "POST" },
            env
        );
        await db.delete(featureScripts).where(eq(featureScripts.id, "frame"));

        const res = await app.request("/api/featurescripts/favorites", {}, env);
        expect(await res.json()).toEqual({ featureScriptIds: [] });
    });

    it("lets the owner hide a feature, bumping the version the list is cached under", async () => {
        await seed();
        const owner = createTestApp({ accessLevel: AccessLevel.OWNER });

        const res = await owner.request(
            "/api/featurescripts/frame/visibility",
            jsonRequest("POST", { isVisible: false }),
            env
        );
        expect(res.status).toBe(200);

        const versions: VersionsOut = await (
            await owner.request("/api/versions", {}, env)
        ).json();
        expect(versions.featureScripts).toBe(4);
        const list = await owner.request("/api/featurescripts?v=4", {}, env);
        const body: FeatureScriptsOut = await list.json();
        expect(
            body.features.find((feature) => feature.id === "frame")
        ).toMatchObject({ isVisible: false });
    });

    it("refuses visibility to anyone but the owner, and for a feature that isn't there", async () => {
        await seed();
        const admin = await createTestApp({
            accessLevel: AccessLevel.ADMIN
        }).request(
            "/api/featurescripts/frame/visibility",
            jsonRequest("POST", { isVisible: false }),
            env
        );
        expect(admin.status).toBe(403);

        const missing = await createTestApp({
            accessLevel: AccessLevel.OWNER
        }).request(
            "/api/featurescripts/gone/visibility",
            jsonRequest("POST", { isVisible: false }),
            env
        );
        expect(missing.status).toBe(404);
    });

    it("records each add as a FeatureScript add, which the owner's stats total", async () => {
        await seed();
        vi.spyOn(PartStudioEndpoints, "addPartStudioFeature").mockResolvedValue(
            { feature: { featureId: "feat-1" } }
        );
        const add = (userId: string) =>
            createTestApp({ userId }).request(
                "/api/featurescripts/frame/add",
                jsonRequest("POST", { targetPath }),
                env
            );
        await add("alice");
        await add("alice");
        await add("bob");
        await createTestApp({ userId: "carol" }).request(
            "/api/featurescripts/belt/favorite",
            { method: "POST" },
            env
        );

        const logged = loggedEvents();
        expect(logged).toHaveLength(3);
        expect(logged[0]).toMatchObject({
            type: EventType.FEATURE_ADD,
            libraryId: null,
            featureType: "robotFrame",
            documentId: "backend",
            instanceId: "bv-1",
            elementId: "b-frame"
        });

        const res = await createTestApp({
            accessLevel: AccessLevel.OWNER
        }).request("/api/featurescripts/stats", {}, env);
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            frame: { adds: 3, users: 2, favorites: 0 },
            belt: { adds: 0, users: 0, favorites: 1 }
        } satisfies FeatureScriptStatsOut);
    });

    it("keeps the stats from anyone but the owner", async () => {
        const res = await createTestApp({
            accessLevel: AccessLevel.ADMIN
        }).request("/api/featurescripts/stats", {}, env);
        expect(res.status).toBe(403);
    });
});
