import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp, jsonRequest, resetDb } from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { parseDemoUrl, resolveDemoDocument } from "./demo";
import { previewOrigin } from "./names";
import type { EnvironmentList } from "./picker-contract";
import { BACKEND_DOCUMENT_ID } from "./settings";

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

    it("lists this repository's open pull requests with a live Preview", async () => {
        fakeGitHub([3, 5, 7], [5, 7], [9]);
        const res = await request("/api/environments");
        const list = await res.json<EnvironmentList>();
        expect(list.previews.map((preview) => preview.name)).toEqual([
            "pr-7",
            "pr-5"
        ]);
        expect(list.previews[0].url).toBe(previewOrigin("pr-7", SUBDOMAIN));
        expect(list.canOpenSeed).toBe(false);
        expect(list.settings).toEqual({
            featureScriptDocumentId: BACKEND_DOCUMENT_ID,
            isBackendDocument: true
        });
    });

    it("chooses only a live Preview, and the seed's for the owner alone", async () => {
        fakeGitHub([5], [5]);
        const choose = (preview: string | null, userId = "user") =>
            request(
                "/api/environments/choice",
                jsonRequest("POST", { preview }),
                userId
            );
        const chosen = await choose("pr-5");
        expect(chosen.headers.get("Set-Cookie")).toContain(`${CHOICE}=pr-5`);
        expect((await choose("pr-6")).status).toBe(404);
        expect((await choose("seed")).status).toBe(404);
        expect((await choose("seed", env.OWNER_USER_ID)).status).toBe(200);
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
            featureScriptDocumentId: DOCUMENT,
            isBackendDocument: false
        });
        expect((await save("not a document")).status).toBe(400);
        expect(await (await save(null)).json()).toMatchObject({
            isBackendDocument: true
        });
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

describe("demo mode's document", () => {
    const WORKSPACE = "b".repeat(24);
    const STUDIO = "c".repeat(24);
    const ASSEMBLY = "d".repeat(24);
    const URL_ = `https://cad.onshape.com/documents/${DOCUMENT}/w/${WORKSPACE}/e/${STUDIO}`;
    afterEach(() => vi.restoreAllMocks());

    it("reads a document url, which has to name its workspace", () => {
        expect(parseDemoUrl(URL_)).toEqual({
            documentId: DOCUMENT,
            workspaceId: WORKSPACE,
            elementId: STUDIO
        });
        expect(
            parseDemoUrl(`https://cad.onshape.com/documents/${DOCUMENT}`)
        ).toBeUndefined();
    });

    it("finds its Part Studio and Assembly without credentials, and keeps them", async () => {
        const fetchMock = vi
            .spyOn(globalThis, "fetch")
            .mockImplementation((_input, init) => {
                expect(new Headers(init?.headers).has("Authorization")).toBe(
                    false
                );
                return Promise.resolve(
                    Response.json([
                        { id: "e".repeat(24), elementType: "BLOB" },
                        { id: ASSEMBLY, elementType: "ASSEMBLY" },
                        { id: STUDIO, elementType: "PARTSTUDIO" }
                    ])
                );
            });
        const ask = async () =>
            (
                await (
                    await createTestApp().request(
                        "/api/environment",
                        {},
                        {
                            ...STAGING,
                            DEMO_DOCUMENT_URL: URL_
                        }
                    )
                ).json<{ demo?: unknown }>()
            ).demo;
        const demo = {
            documentId: DOCUMENT,
            workspaceId: WORKSPACE,
            partStudioId: STUDIO,
            assemblyId: ASSEMBLY
        };
        expect(await ask()).toEqual(demo);
        expect(await ask()).toEqual(demo);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("offers none in production, or when Onshape won't show the document", async () => {
        vi.spyOn(globalThis, "fetch").mockResolvedValue(
            new Response("", { status: 403 })
        );
        expect(
            await resolveDemoDocument({
                ...STAGING,
                DEMO_DOCUMENT_URL: `https://cad.onshape.com/documents/${"f".repeat(24)}/w/${WORKSPACE}`
            })
        ).toBeUndefined();
        expect(
            await resolveDemoDocument({
                ...env,
                ENVIRONMENT: "production",
                DEMO_DOCUMENT_URL: URL_
            })
        ).toBeUndefined();
    });
});
