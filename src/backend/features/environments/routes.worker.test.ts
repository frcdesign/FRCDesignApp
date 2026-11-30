import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    MockOnshapeApi,
    createTestApp,
    jsonRequest,
    resetDb
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { onshapeWebhooks, WebhookSubject } from "../../db/schema";
import * as BackgroundSessions from "../auth/background-sessions";

const db = getDb(env.DB);
const CI_HEADERS = { Authorization: "Bearer test-ci-secret" };

function ciRequest(path: string, headers: Record<string, string> = CI_HEADERS) {
    return createTestApp({ signedIn: false }).request(
        `http://localhost/api/ci${path}`,
        { ...jsonRequest("POST"), headers },
        env
    );
}

/** Answers every webhook delete, counting them. */
class WebhookDeletingApi extends MockOnshapeApi {
    deleted: string[] = [];
    protected override _request(method: string, url: string) {
        if (method === "DELETE" && url.includes("/webhooks/")) {
            this.deleted.push(url);
            return Promise.resolve(new Response(null, { status: 204 }));
        }
        return super._request(method, url);
    }
}

describe("CI routes", () => {
    beforeEach(() => resetDb(db));
    afterEach(() => vi.restoreAllMocks());

    it("turn away a request without the secret", async () => {
        const res = await ciRequest("/teardown", {
            Authorization: "Bearer guess"
        });
        expect(res.status).toBe(401);
    });

    it("turn away a request with no Authorization at all", async () => {
        const res = await ciRequest("/teardown", {});
        expect(res.status).toBe(401);
    });
});

describe("tearing down", () => {
    beforeEach(async () => {
        await resetDb(db);
        await db.insert(onshapeWebhooks).values([
            {
                subject: WebhookSubject.DOCUMENT,
                subjectId: "doc-1",
                token: "token-1",
                webhookId: "webhook-1"
            },
            {
                subject: WebhookSubject.DOCUMENT,
                subjectId: "doc-2",
                token: "token-2",
                webhookId: "webhook-2"
            }
        ]);
    });
    afterEach(() => vi.restoreAllMocks());

    it("unregisters every webhook under a background session, and empties the bucket", async () => {
        const api = new WebhookDeletingApi();
        vi.spyOn(
            BackgroundSessions,
            "getBackgroundOnshapeApi"
        ).mockResolvedValue(api);
        await env.BLOB.put("thumbnails/a", "a");

        const res = await ciRequest("/teardown");

        expect(await res.json()).toEqual({
            unregistered: 2,
            abandoned: 0,
            emptied: true
        });
        expect(api.deleted).toHaveLength(2);
        expect(await db.select().from(onshapeWebhooks)).toEqual([]);
        expect((await env.BLOB.list()).objects).toEqual([]);
    });

    it("leaves webhooks to Onshape when no session can unregister them", async () => {
        vi.spyOn(
            BackgroundSessions,
            "getBackgroundOnshapeApi"
        ).mockResolvedValue(undefined);

        const res = await ciRequest("/teardown");

        expect(await res.json()).toEqual({
            unregistered: 0,
            abandoned: 2,
            emptied: true
        });
    });
});
