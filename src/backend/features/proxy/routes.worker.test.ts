import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestApp, jsonRequest } from "../../../__test_utils__";
import { exchangeCode, mintCode } from "./grants";

const PANEL = "a".repeat(24);
const OTHER = "c".repeat(24);
const W = "1".repeat(24);
const STAGING = { ...env, ENVIRONMENT: "staging" };

async function stagingSession(sessionId: string): Promise<void> {
    await env.KV.put(
        `session:${sessionId}`,
        JSON.stringify({
            accessToken: "users-token",
            refreshToken: "r",
            expiresAt: Date.now() + 600_000
        })
    );
}

async function handleFor(preview: "pr-7" | "pr-8" = "pr-7"): Promise<string> {
    await stagingSession("staging-session");
    const code = await mintCode(env.KV, {
        grant: { userId: "user", preview: "pr-7", documentId: PANEL },
        sessionId: "staging-session"
    });
    const handle = await exchangeCode(env.KV, code, preview);
    if (!handle) throw new Error("No handle");
    return handle.handle;
}

function proxied(method: string, path: string, handle: string) {
    return createTestApp().request(
        `/api/proxy/onshape/api/v17${path}`,
        {
            method,
            headers: {
                Authorization: `Bearer ${handle}`,
                "Content-Type": "application/json"
            },
            body: method === "GET" ? undefined : "{}"
        },
        STAGING
    );
}

describe("staging's proxy", () => {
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

    it("trades a code for a handle over POST /api/proxy/exchange", async () => {
        const code = await mintCode(env.KV, {
            grant: { userId: "user", preview: "pr-7" },
            sessionId: "s"
        });
        const res = await createTestApp().request(
            "/api/proxy/exchange",
            jsonRequest("POST", { code, preview: "pr-7" }),
            STAGING
        );
        expect(res.status).toBe(200);
        expect(await res.json()).toMatchObject({ userId: "user" });
    });

    it("forwards an allowed call with the user's token, never the handle", async () => {
        const handle = await handleFor();
        const fetchMock = vi
            .spyOn(globalThis, "fetch")
            .mockResolvedValue(Response.json({ ok: true }));
        const res = await proxied(
            "POST",
            `/documents/d/${PANEL}/w/${W}/versions`,
            handle
        );
        expect(res.status).toBe(200);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe(
            `https://cad.onshape.com/api/v17/documents/d/${PANEL}/w/${W}/versions`
        );
        expect(new Headers(init?.headers).get("Authorization")).toBe(
            "Bearer users-token"
        );
    });

    it("refuses a write to another document without calling Onshape", async () => {
        const handle = await handleFor();
        const fetchMock = vi.spyOn(globalThis, "fetch");
        const res = await proxied(
            "POST",
            `/documents/d/${OTHER}/w/${W}/versions`,
            handle
        );
        expect(res.status).toBe(403);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("refuses an unknown handle", async () => {
        const res = await proxied("GET", "/users/sessioninfo", "nope");
        expect(res.status).toBe(401);
    });

    it("isn't served outside staging", async () => {
        const handle = await handleFor();
        const res = await createTestApp().request(
            "/api/proxy/onshape/api/v17/users/sessioninfo",
            { headers: { Authorization: `Bearer ${handle}` } },
            env
        );
        expect(res.status).toBe(404);
    });
});
