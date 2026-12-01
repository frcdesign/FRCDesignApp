import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestApp, jsonRequest } from "../../../__test_utils__";
import { getOnshapeApiFromSessionId } from "../auth/request-auth";
import { getSession } from "../auth/session";
import { exchangeCode, mintCode } from "./grants";
import { TOKEN_PATH } from "./staging-token";

const STAGING = { ...env, ENVIRONMENT: "staging" };
const HOUR = 3600_000;

async function stagingSession(
    sessionId: string,
    expiresAt = Date.now() + HOUR
): Promise<void> {
    await env.KV.put(
        `session:${sessionId}`,
        JSON.stringify({
            accessToken: "users-token",
            refreshToken: "users-refresh-token",
            expiresAt
        })
    );
}

async function handleFor(preview: "pr-7" | "pr-8" = "pr-7"): Promise<string> {
    await stagingSession("staging-session");
    const code = await mintCode(env.KV, {
        grant: { userId: "user", preview: "pr-7" },
        sessionId: "staging-session"
    });
    const exchanged = await exchangeCode(env.KV, code, preview);
    if (!exchanged) throw new Error("No handle");
    return exchanged.handle.handle;
}

function tokenRequest(handle: string, bindings: object = STAGING) {
    return createTestApp().request(
        TOKEN_PATH,
        { method: "POST", headers: { Authorization: `Bearer ${handle}` } },
        bindings
    );
}

describe("staging's token handoff", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("spends a code once, and only for its Preview", async () => {
        const code = await mintCode(env.KV, {
            grant: { userId: "user", preview: "pr-7" },
            sessionId: "s"
        });
        expect(await exchangeCode(env.KV, code, "pr-8")).toBeUndefined();
        expect(await exchangeCode(env.KV, code, "pr-7")).toBeUndefined();
    });

    it("trades a code for a handle and an access token, never the refresh token", async () => {
        await stagingSession("staging-session");
        const code = await mintCode(env.KV, {
            grant: { userId: "user", preview: "pr-7" },
            sessionId: "staging-session"
        });
        const res = await createTestApp().request(
            "/api/preview-auth/exchange",
            jsonRequest("POST", { code, preview: "pr-7" }),
            STAGING
        );
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body).toMatchObject({
            userId: "user",
            accessToken: "users-token"
        });
        expect(JSON.stringify(body)).not.toContain("users-refresh-token");
    });

    it("gives a handle the session's current access token", async () => {
        const res = await tokenRequest(await handleFor());
        expect(res.status).toBe(200);
        expect(await res.json()).toMatchObject({ accessToken: "users-token" });
    });

    it("refuses an unknown handle", async () => {
        expect((await tokenRequest("nope")).status).toBe(401);
    });

    it("isn't served outside staging", async () => {
        const handle = await handleFor();
        expect((await tokenRequest(handle, env)).status).toBe(404);
    });

    it("refreshes a Preview's expired session from staging", async () => {
        await env.KV.put(
            "session:preview-session",
            JSON.stringify({
                accessToken: "old-token",
                refreshToken: "",
                expiresAt: Date.now() - 1000,
                stagingHandle: "the-handle"
            })
        );
        const expiresAt = Date.now() + HOUR;
        const fetchMock = vi
            .spyOn(globalThis, "fetch")
            .mockResolvedValue(
                Response.json({ accessToken: "new-token", expiresAt })
            );
        await getOnshapeApiFromSessionId(env.KV, "preview-session");
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe(`https://staging.frcdesign.org${TOKEN_PATH}`);
        expect(new Headers(init?.headers).get("Authorization")).toBe(
            "Bearer the-handle"
        );
        expect(await getSession(env.KV, "preview-session")).toMatchObject({
            accessToken: "new-token",
            expiresAt,
            stagingHandle: "the-handle"
        });
    });
});
