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

const STAGING_ENV = {
    ...env,
    ENVIRONMENT: "staging",
    APP_URL: "https://staging.frcdesign.org"
};
const PR_ORIGIN = "https://frc-design-app-pr-12.frcdesign-org.workers.dev";
const CHOICE_COOKIE = "__Host-frc-design-app-environment";

function stagingRequest(
    path: string,
    init: RequestInit = {},
    options: Parameters<typeof createTestApp>[0] = {}
) {
    return createTestApp(options).request(
        `https://staging.frcdesign.org${path}`,
        { redirect: "manual", ...init },
        STAGING_ENV
    );
}

function register(number: number) {
    return stagingRequest(`/api/ci/environments/${number}`, {
        ...jsonRequest("PUT", {
            title: `Pull request ${number}`,
            branch: `branch-${number}`,
            commit: "abc123",
            url: `https://frc-design-app-pr-${number}.frcdesign-org.workers.dev`
        }),
        headers: { ...CI_HEADERS, "Content-Type": "application/json" }
    });
}

describe("the selector", () => {
    beforeEach(() => resetDb(db));

    it("lists what CI registered, newest first, and forgets what it unregisters", async () => {
        await register(3);
        await register(12);
        await stagingRequest("/api/ci/environments/3", {
            method: "DELETE",
            headers: CI_HEADERS
        });

        const res = await stagingRequest("/api/environments");

        const body = await res.json<{ environments: { number: number }[] }>();
        expect(body.environments.map((each) => each.number)).toEqual([12]);
    });

    it("is staging's alone", async () => {
        const res = await createTestApp().request(
            "http://localhost/api/environments",
            {},
            env
        );
        expect(res.status).toBe(404);
    });

    it("needs a signed-in caller", async () => {
        const res = await stagingRequest(
            "/api/environments",
            {},
            { signedIn: false }
        );
        expect(res.status).toBe(401);
    });

    it("remembers a choice in a cookie, which staging's /init follows with the same query", async () => {
        await register(12);
        const chose = await stagingRequest("/api/environments/choice", {
            ...jsonRequest("POST", { number: 12 })
        });
        expect(chose.headers.get("Set-Cookie")).toContain(
            `${CHOICE_COOKIE}=12`
        );

        const res = await stagingRequest("/init?documentId=d&instanceType=w", {
            headers: { Cookie: `${CHOICE_COOKIE}=12` }
        });

        expect(res.headers.get("Location")).toBe(
            `${PR_ORIGIN}/init?documentId=d&instanceType=w`
        );
    });

    it("opens staging itself once the chosen environment is gone", async () => {
        const res = await stagingRequest("/init?documentId=d&instanceType=w", {
            headers: { Cookie: `${CHOICE_COOKIE}=99` }
        });
        expect(res.headers.get("Location")).not.toContain(PR_ORIGIN);
        expect(res.headers.get("Set-Cookie")).toContain(`${CHOICE_COOKIE}=;`);
    });

    it("refuses a pull request with no environment", async () => {
        const res = await stagingRequest("/api/environments/choice", {
            ...jsonRequest("POST", { number: 5 })
        });
        expect(res.status).toBe(404);
    });
});

describe("staging's OAuth callback", () => {
    function state(origin: string) {
        const encoded = btoa(origin)
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/, "");
        return `random.${encoded}`;
    }

    it("sends a PR environment's code on to its own callback", async () => {
        const query = `code=the-code&state=${state(PR_ORIGIN)}`;
        const res = await stagingRequest(`/auth/callback?${query}`);
        expect(res.headers.get("Location")).toBe(
            `${PR_ORIGIN}/auth/callback?${query}`
        );
    });

    it("forwards nowhere outside our hosts", async () => {
        const res = await stagingRequest(
            `/auth/callback?code=c&state=${state("https://evil.example")}`
        );
        expect(res.headers.get("Location")).toContain(
            "/sign-in-error?error=unknown_origin"
        );
    });
});

describe("a PR environment's sign-in", () => {
    it("names its own origin in the state", async () => {
        const res = await createTestApp().request(
            "/auth/sign-in",
            { redirect: "manual" },
            { ...env, ENVIRONMENT: "pr", APP_URL: PR_ORIGIN }
        );
        const location = new URL(res.headers.get("Location")!);
        const sent = location.searchParams.get("state")!;
        const encoded = sent.slice(sent.lastIndexOf(".") + 1);
        expect(atob(encoded.replace(/-/g, "+").replace(/_/g, "/"))).toBe(
            PR_ORIGIN
        );
    });
});

describe("CI's Onshape token", () => {
    beforeEach(() => resetDb(db));

    async function ownerSession(expiresAt: number) {
        await env.KV.put(
            `background-session:${env.OWNER_USER_ID}`,
            JSON.stringify("owner-session")
        );
        await env.KV.put(
            "session:owner-session",
            JSON.stringify({
                accessToken: "owner-access",
                refreshToken: "r",
                expiresAt
            })
        );
    }

    function token() {
        return stagingRequest("/api/ci/onshape-token", {
            method: "POST",
            headers: CI_HEADERS
        });
    }

    it("hands CI the owner's access token while it has long to live", async () => {
        const expiresAt = Date.now() + 60 * 60 * 1000;
        await ownerSession(expiresAt);
        expect(await (await token()).json()).toEqual({
            accessToken: "owner-access",
            expiresAt
        });
    });

    it("says to sign in on staging again when there's no owner session", async () => {
        const res = await token();
        expect(res.status).toBe(409);
        expect(await res.text()).toContain("sign in on staging again");
    });

    it("needs the CI secret", async () => {
        const res = await stagingRequest("/api/ci/onshape-token", {
            method: "POST"
        });
        expect(res.status).toBe(401);
    });
});

describe("GET /api/environment", () => {
    it("says which pull request a PR environment is, and where the selector is", async () => {
        const res = await createTestApp().request(
            "/api/environment",
            {},
            {
                ...env,
                ENVIRONMENT: "pr",
                PR_NUMBER: "12",
                PR_URL: "https://github.com/frcdesign/FRCDesignApp/pull/12"
            }
        );
        expect(await res.json()).toEqual({
            kind: "pr",
            pr: {
                number: 12,
                url: "https://github.com/frcdesign/FRCDesignApp/pull/12"
            },
            selectorUrl: "https://staging.frcdesign.org/environments"
        });
    });

    it("offers no selector in dev", async () => {
        const res = await createTestApp().request("/api/environment", {}, env);
        expect(await res.json()).toEqual({ kind: "development" });
    });
});
