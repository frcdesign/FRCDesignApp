import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    TEST_GROUP_ID,
    TEST_LIBRARY_ID,
    createTestApp,
    jsonRequest,
    resetDb,
    seedTestData
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import {
    favorites,
    groups,
    insertables,
    libraries,
    onshapeWebhooks,
    WebhookSubject
} from "../../db/schema";
import { dailyMetrics } from "../analytics/schema";
import * as Jobs from "../load/jobs";
import * as FeatureScriptsLoad from "../featurescripts/load-claim";

const db = getDb(env.DB);
const CI_HEADERS = {
    Authorization: "Bearer test-ci-secret",
    "Content-Type": "application/json"
};
const SEED_ENV = { ...env, ENVIRONMENT: "seed" };
const PR_ENV = { ...env, ENVIRONMENT: "pr" };

function ci(
    path: string,
    body: unknown,
    environment: Record<string, unknown> = SEED_ENV
) {
    return createTestApp({ signedIn: false }).request(
        `http://localhost/api/ci${path}`,
        { ...jsonRequest("POST", body), headers: CI_HEADERS },
        environment
    );
}

async function emptySeedArchive() {
    const listed = await env.SEED.list();
    if (listed.objects.length > 0) {
        await env.SEED.delete(listed.objects.map((object) => object.key));
    }
}

describe("building the seed", () => {
    beforeEach(() => resetDb(db));
    afterEach(() => vi.restoreAllMocks());

    it("adds each group, and reloads each library's as the owner, forced", async () => {
        const reload = vi.spyOn(Jobs, "requestReload").mockResolvedValue();
        const featureScripts = vi
            .spyOn(FeatureScriptsLoad, "requestFeatureScriptsLoad")
            .mockResolvedValue();

        const res = await ci("/seed/build", {
            groups: [
                { libraryId: "frc-design-lib", documentId: "a".repeat(24) },
                { libraryId: "config-lib", documentId: "b".repeat(24) }
            ],
            featureScripts: true,
            accessToken: "owner-token",
            expiresAt: Date.now() + 3600_000
        });

        expect(res.status).toBe(200);
        expect(reload).toHaveBeenCalledTimes(2);
        expect(reload.mock.calls[0][1]).toMatchObject({
            libraryId: "frc-design-lib",
            sessionId: "seed-owner",
            forceReload: true
        });
        expect(featureScripts).toHaveBeenCalledOnce();
        expect(
            await env.KV.get(`background-session:${env.OWNER_USER_ID}`, "json")
        ).toBe("seed-owner");
        expect((await db.select().from(groups)).length).toBe(2);
    });

    it("is the seed environment's alone", async () => {
        const res = await ci("/seed/finalize", { pins: [] }, { ...env });
        expect(res.status).toBe(404);
    });
});

describe("finalizing the seed", () => {
    beforeEach(async () => {
        await resetDb(db);
        await seedTestData(db);
        await db.update(insertables).set({ isVisible: true });
        await db.insert(onshapeWebhooks).values({
            subject: WebhookSubject.DOCUMENT,
            subjectId: `doc-${TEST_GROUP_ID}`,
            token: "token",
            webhookId: "webhook"
        });
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
    });
    afterEach(() => vi.restoreAllMocks());

    it("keeps no person's data, makes the owner each library's admin, and adds made-up usage", async () => {
        const res = await ci("/seed/finalize", { pins: [] });
        const body = await res.json<{ events: number }>();

        expect(body.events).toBeGreaterThan(0);
        expect(await db.select().from(onshapeWebhooks)).toEqual([]);
        expect(await db.select().from(favorites)).toEqual([]);
        expect((await db.select().from(dailyMetrics)).length).toBeGreaterThan(
            0
        );
        const library = await db.select().from(libraries).all();
        for (const row of library) {
            expect(row.adminTeam).toEqual([
                { userId: env.OWNER_USER_ID, isTeamAdmin: true }
            ]);
        }
        expect(library.map((row) => row.id)).toContain(TEST_LIBRARY_ID);
    });

    it("reports a group that loaded another version than its pin", async () => {
        const res = await ci("/seed/finalize", {
            pins: [
                {
                    libraryId: TEST_LIBRARY_ID,
                    documentId: `doc-${TEST_GROUP_ID}`,
                    versionId: "pinned"
                }
            ]
        });
        expect(
            (await res.json<{ mismatches: unknown[] }>()).mismatches
        ).toEqual([
            {
                libraryId: TEST_LIBRARY_ID,
                documentId: `doc-${TEST_GROUP_ID}`,
                pinned: "pinned",
                loaded: "inst-1"
            }
        ]);
    });
});

describe("the seed's thumbnails", () => {
    beforeEach(emptySeedArchive);
    afterEach(emptySeedArchive);

    it("go from the seed's bucket to the archive, and from there to a PR environment's", async () => {
        await env.BLOB.put("thumbnails/a.png", "a");
        await env.BLOB.put("search/frc-design-lib", "index");

        const archived = await ci("/seed/archive", undefined);
        expect(await archived.json()).toEqual({ copied: 2 });
        expect(
            (await env.SEED.list()).objects.map((object) => object.key).sort()
        ).toEqual(["blob/search/frc-design-lib", "blob/thumbnails/a.png"]);

        await env.BLOB.delete(["thumbnails/a.png", "search/frc-design-lib"]);
        const restored = await ci("/seed/restore", undefined, PR_ENV);
        expect(await restored.json()).toEqual({ copied: 2 });
        expect(await (await env.BLOB.get("thumbnails/a.png"))!.text()).toBe(
            "a"
        );
    });

    it("clear the archive before a build copies its own", async () => {
        await env.SEED.put("blob/old.png", "old");
        const res = await ci("/seed/archive/clear", undefined);
        expect(await res.json()).toEqual({ cleared: true });
        expect((await env.SEED.list()).objects).toEqual([]);
    });
});
