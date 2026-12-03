import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    TEST_GROUP_ID,
    TEST_LIBRARY_ID,
    createTestApp,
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
    releases,
    WebhookSubject
} from "../../db/schema";
import {
    partSetRecord,
    RELEASE_PART_FILES
} from "../../../__test_utils__/release-fixtures";
import { dailyMetrics } from "../analytics/schema";
import * as FeatureScriptsLoad from "../featurescripts/load-claim";
import * as Jobs from "../load/jobs";
import { renderSourceKey } from "../generated-parts/render-contract";
import { storePartSet } from "../releases/store";
import { PRODUCTION_URL } from "./names";
import { finalizeSeed } from "./seed";

const db = getDb(env.DB);
const OWNER: string = env.OWNER_USER_ID;
const SEED_ENV = { ...env, ENVIRONMENT: "preview", PREVIEW_NAME: "seed" };
const PR_ENV = { ...env, ENVIRONMENT: "preview", PREVIEW_NAME: "pr-4" };
const SESSION = "__Host-frc-design-app-session=owner-session";

function post(path: string, environment: object, userId: string = OWNER) {
    return createTestApp({ userId }).request(
        `http://localhost/api${path}`,
        { method: "POST", headers: { Cookie: SESSION } },
        environment
    );
}

async function emptyBuckets(): Promise<void> {
    for (const bucket of [env.SEED, env.BLOB, env.PARTS]) {
        const listed = await bucket.list();
        if (listed.objects.length > 0) {
            await bucket.delete(listed.objects.map((object) => object.key));
        }
    }
}

describe("building the seed in its Preview", () => {
    beforeEach(() => resetDb(db));
    afterEach(() => vi.restoreAllMocks());

    it("copies production's releases, then reloads seed.toml's groups, forced, as the owner's session", async () => {
        const fetched = vi
            .spyOn(globalThis, "fetch")
            .mockResolvedValue(Response.json({ records: [partSetRecord()] }));
        const reload = vi.spyOn(Jobs, "requestReload").mockResolvedValue();
        vi.spyOn(
            FeatureScriptsLoad,
            "requestFeatureScriptsLoad"
        ).mockResolvedValue();

        const res = await post("/seed/build", SEED_ENV);

        expect(res.status).toBe(200);
        expect(reload).toHaveBeenCalled();
        expect(reload.mock.calls[0][1]).toMatchObject({
            sessionId: "owner-session",
            forceReload: true
        });
        expect(await env.KV.get(`background-session:${OWNER}`, "json")).toBe(
            "owner-session"
        );
        expect((await db.select().from(groups)).length).toBeGreaterThan(0);
        expect(fetched).toHaveBeenCalledWith(`${PRODUCTION_URL}/api/releases`);
        expect(await db.select().from(releases)).toHaveLength(1);
    });

    it("fails when production doesn't answer its releases", async () => {
        vi.spyOn(globalThis, "fetch").mockResolvedValue(
            new Response("", { status: 503 })
        );
        const reload = vi.spyOn(Jobs, "requestReload").mockResolvedValue();

        expect((await post("/seed/build", SEED_ENV)).status).toBe(500);
        expect(reload).not.toHaveBeenCalled();
    });

    it("copies no releases from a production that doesn't serve them yet", async () => {
        vi.spyOn(globalThis, "fetch").mockResolvedValue(
            new Response("", { status: 404 })
        );
        const reload = vi.spyOn(Jobs, "requestReload").mockResolvedValue();
        vi.spyOn(
            FeatureScriptsLoad,
            "requestFeatureScriptsLoad"
        ).mockResolvedValue();

        expect((await post("/seed/build", SEED_ENV)).status).toBe(200);
        expect(reload).toHaveBeenCalled();
        expect(await db.select().from(releases)).toEqual([]);
    });

    it("is the owner's alone, and the seed Preview's alone", async () => {
        expect((await post("/seed/build", SEED_ENV, "someone")).status).toBe(
            403
        );
        expect((await post("/seed/build", PR_ENV)).status).toBe(404);
        expect((await post("/seed/build", env)).status).toBe(404);
    });
});

// Rolling up 90 days of made-up usage takes seconds.
describe("finalizing the seed", { timeout: 30_000 }, () => {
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
    });

    it("keeps no person's data, makes the owner each library's admin, and adds made-up usage", async () => {
        const result = await finalizeSeed(env, []);

        expect(result.events).toBeGreaterThan(0);
        expect(await db.select().from(onshapeWebhooks)).toEqual([]);
        expect(await db.select().from(favorites)).toEqual([]);
        expect((await db.select().from(dailyMetrics)).length).toBeGreaterThan(
            0
        );
        const rows = await db.select().from(libraries).all();
        for (const row of rows) {
            expect(row.adminTeam).toEqual([
                { userId: OWNER, isTeamAdmin: true }
            ]);
        }
        expect(rows.map((row) => row.id)).toContain(TEST_LIBRARY_ID);
    });

    it("reports a group that loaded another version than its pin", async () => {
        const result = await finalizeSeed(env, [
            {
                libraryId: TEST_LIBRARY_ID,
                documentId: `doc-${TEST_GROUP_ID}`,
                versionId: "pinned"
            }
        ]);
        expect(result.mismatches).toEqual([
            {
                libraryId: TEST_LIBRARY_ID,
                documentId: `doc-${TEST_GROUP_ID}`,
                pinned: "pinned",
                loaded: "inst-1"
            }
        ]);
    });
});

describe("the seed's thumbnails and render sources", () => {
    beforeEach(emptyBuckets);
    afterEach(emptyBuckets);

    it("copy each released set's render source to the archive, then into a pull request's Preview", async () => {
        await resetDb(db);
        await storePartSet(db, env.PARTS, partSetRecord());
        const key = renderSourceKey(RELEASE_PART_FILES);
        await env.SEED.put("parts/old/source.json", "old");

        await post("/seed/archive", SEED_ENV);
        expect(
            (await env.SEED.list({ prefix: "parts/" })).objects.map(
                (object) => object.key
            )
        ).toEqual([`parts/${key}`]);

        await env.PARTS.delete(key);
        await post("/preview/restore-seed", PR_ENV);
        expect(await (await env.PARTS.get(key))!.json()).toEqual(
            partSetRecord().renderSource
        );
    });

    it("go from the seed's bucket to the archive, then into a pull request's Preview", async () => {
        await env.SEED.put("blob/old.png", "old");
        await env.BLOB.put("thumbnails/a.png", "a");

        const archived = await post("/seed/archive", SEED_ENV);
        expect(await archived.json()).toEqual({ copied: 1 });
        expect(
            (await env.SEED.list()).objects.map((object) => object.key)
        ).toEqual(["blob/thumbnails/a.png"]);
        const status = await createTestApp().request(
            "/api/seed/status",
            {},
            SEED_ENV
        );
        expect(await status.json()).toMatchObject({ archived: true });

        await env.BLOB.delete("thumbnails/a.png");
        const restored = await post("/preview/restore-seed", PR_ENV);
        expect(await restored.json()).toEqual({ copied: 1 });
        expect(await (await env.BLOB.get("thumbnails/a.png"))!.text()).toBe(
            "a"
        );
    });

    it("are emptied from a Preview's bucket before it's deleted", async () => {
        await env.BLOB.put("thumbnails/a.png", "a");
        const res = await post("/preview/teardown", PR_ENV);
        expect(await res.json()).toEqual({ emptied: true });
        expect((await env.BLOB.list()).objects).toEqual([]);
        expect((await post("/preview/teardown", env)).status).toBe(404);
    });
});
