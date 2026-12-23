import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp, jsonRequest, resetDb } from "../../../__test_utils__";
import { MockOnshapeApi } from "../../../__test_utils__/mock-onshape-api";
import { getDb } from "../../db/client";
import type { EnvironmentInfo } from "./contract";
import { previewOrigin } from "./names";
import type { EnvironmentList } from "./picker-contract";

const SUBDOMAIN = "frcdesign";
const STAGING = {
    ...env,
    ENVIRONMENT: "staging",
    WORKERS_SUBDOMAIN: SUBDOMAIN
};
const CHOICE = "__Host-frc-design-app-preview";
const DOCUMENT = "a".repeat(24);

/** GitHub's open pull requests, and which of their Previews answer. */
function fakeGitHub(open: number[], live: number[], forks: number[] = []) {
    return vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
        const url = String(input instanceof Request ? input.url : input);
        if (url.startsWith("https://api.github.com/")) {
            return Promise.resolve(
                Response.json(
                    [...open, ...forks].map((number) => ({
                        number,
                        title: `Change ${number}`,
                        head: {
                            ref: `branch-${number}`,
                            repo: {
                                full_name: forks.includes(number)
                                    ? "someone/FRCDesignApp"
                                    : "frcdesign/FRCDesignApp"
                            }
                        }
                    }))
                )
            );
        }
        const number = Number(/pr-(\d+)-/.exec(url)?.[1]);
        return Promise.resolve(
            live.includes(number)
                ? Response.json({ kind: "preview" })
                : new Response("", { status: 404 })
        );
    });
}

function request(path: string, init: RequestInit = {}, userId = "user") {
    return createTestApp({ userId }).request(
        path,
        { redirect: "manual", ...init },
        STAGING
    );
}

describe("staging's picker", () => {
    beforeEach(() => resetDb(getDb(env.DB)));
    afterEach(() => vi.restoreAllMocks());

    it("names GitHub's rate limit when it refuses the listing", async () => {
        vi.spyOn(globalThis, "fetch").mockResolvedValue(
            new Response("{}", {
                status: 403,
                headers: {
                    "x-ratelimit-remaining": "0",
                    "x-ratelimit-reset": String(
                        Math.floor(Date.now() / 1000) + 600
                    )
                }
            })
        );
        const res = await request("/api/environments");
        expect(res.status).toBe(429);
        expect(await res.json()).toMatchObject({
            message: "GitHub rate limit reached"
        });
    });

    it("lists this repository's open pull requests with a live Preview", async () => {
        fakeGitHub([3, 5, 7], [5, 7], [9]);
        const res = await request("/api/environments");
        const list = await res.json<EnvironmentList>();
        expect(list.previews.map((preview) => preview.name)).toEqual([
            "pr-7",
            "pr-5"
        ]);
        expect(list.previews[0].url).toBe(previewOrigin("pr-7", SUBDOMAIN));
    });

    const choose = (preview: string | null, userId = "user") =>
        request(
            "/api/environments/choice",
            jsonRequest("POST", { preview }),
            userId
        );

    it("chooses only a live Preview", async () => {
        fakeGitHub([5], [5]);
        const chosen = await choose("pr-5");
        expect(chosen.headers.get("Set-Cookie")).toContain(`${CHOICE}=pr-5`);
        expect((await choose("pr-6")).status).toBe(404);
    });

    it("keeps the FeatureScript document a user picks, by url or id", async () => {
        const save = (featureScriptDocument: string | null) =>
            request(
                "/api/environments/settings",
                jsonRequest("PUT", { featureScriptDocument })
            );
        const saved = await save(
            `https://cad.onshape.com/documents/${DOCUMENT}/w/${"b".repeat(24)}`
        );
        expect(await saved.json()).toEqual({
            featureScriptDocumentId: DOCUMENT
        });
        expect((await save("not a document")).status).toBe(400);
        expect(await (await save(null)).json()).toEqual({});
    });

    it("creates a document named for the user, and chooses it", async () => {
        const calls: { method: string; url: string; body?: unknown }[] = [];
        class FakeOnshape extends MockOnshapeApi {
            protected override _request(
                method: string,
                url: string,
                init?: RequestInit
            ): Promise<Response> {
                const body =
                    typeof init?.body === "string"
                        ? (JSON.parse(init.body) as unknown)
                        : undefined;
                calls.push({ method, url, body });
                if (url.includes("/users/sessioninfo")) {
                    return Promise.resolve(
                        Response.json({ id: "user", name: "Ada Lovelace" })
                    );
                }
                return Promise.resolve(
                    Response.json({ id: DOCUMENT, name: "created" })
                );
            }
        }
        const res = await createTestApp({
            userId: "user",
            onshapeApi: new FakeOnshape()
        }).request("/api/environments/document", { method: "POST" }, STAGING);

        expect(await res.json()).toEqual({
            featureScriptDocumentId: DOCUMENT
        });
        expect(calls.at(-1)).toMatchObject({
            method: "POST",
            body: {
                name: "FRCDesign FeatureScripts (Ada Lovelace)",
                isPublic: false
            }
        });
        expect(calls.at(-1)?.url).toMatch(/\/documents\?/);
    });

    it("goes back to staging, keeping the launch", async () => {
        const res = await request(
            "/api/environments/back?documentId=d&instanceType=w"
        );
        expect(res.headers.get("Location")).toBe(
            "/init?documentId=d&instanceType=w"
        );
        expect(res.headers.get("Set-Cookie")).toContain(`${CHOICE}=;`);
    });

    it("opens a chosen Preview from /init, and drops the choice once its pull request closes", async () => {
        fakeGitHub([5], [5]);
        const open = await request("/init?documentId=d", {
            headers: { Cookie: `${CHOICE}=pr-5` }
        });
        expect(open.headers.get("Location")).toBe(
            `${previewOrigin("pr-5", SUBDOMAIN)}/init?documentId=d`
        );

        await env.KV.delete("live-previews:open");
        vi.restoreAllMocks();
        fakeGitHub([], []);
        const closed = await request("/init?documentId=d", {
            headers: { Cookie: `${CHOICE}=pr-5` }
        });
        expect(closed.headers.get("Location")).not.toContain("pr-5");
        expect(closed.headers.get("Set-Cookie")).toContain(`${CHOICE}=;`);
    });

    it("lists no Preview until staging names the workers.dev subdomain", async () => {
        fakeGitHub([5], [5]);
        const res = await createTestApp({ userId: "user" }).request(
            "/api/environments",
            {},
            { ...STAGING, WORKERS_SUBDOMAIN: undefined }
        );
        expect((await res.json<EnvironmentList>()).previews).toEqual([]);
    });
});

describe("GET /api/environment", () => {
    it.each([
        ["staging", true],
        ["preview", true],
        ["development", true],
        ["production", false]
    ])(
        "on %s, emulating Onshape is offered: %s",
        async (environment, offered) => {
            const res = await createTestApp().request(
                "/api/environment",
                {},
                { ...env, ENVIRONMENT: environment }
            );
            expect((await res.json<EnvironmentInfo>()).emulatesOnshape).toBe(
                offered
            );
        }
    );
});
