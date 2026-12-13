import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    TEST_PART_STUDIO_ID,
    TEST_PART_STUDIO_PATH,
    createTestApp,
    jsonRequest,
    seedPartStudio
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { DEFAULT_CONFIGURATION_KEY } from "../configurations/contract";
import { ThumbnailSize } from "../thumbnails/contract";
import { thumbnailKey } from "../thumbnails/keys";
import {
    CONTENT_SHA256_HEADER,
    partFileCacheKey,
    PartFileKind,
    RENDER_TICKET_HEADER,
    RENDERER_VERSION,
    RenderFailureStage,
    type RenderFailureIn,
    type RenderTicketOut,
    renderSourceKey
} from "./render-contract";
import { isPartFile } from "./render-routes";
import { signTicket, verifyTicket } from "./render-ticket";
import { storePartSet } from "../releases/store";
import { partSetRecord } from "../../../__test_utils__/release-fixtures";

const RELEASE = "fasteners/v1.0.0";
const MICROVERSION = "mv-1";
const db = getDb(env.DB);

/** The start of a PNG: its signature, and an IHDR chunk of this size. */
function png(width: number, height: number, fill = 0): Uint8Array<ArrayBuffer> {
    const bytes = new Uint8Array(40).fill(fill);
    bytes.set([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48,
        0x44, 0x52
    ]);
    const view = new DataView(bytes.buffer);
    view.setUint32(16, width);
    view.setUint32(20, height);
    return bytes;
}

async function sha256(body: Uint8Array<ArrayBuffer>): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", body);
    return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

const app = () => createTestApp();

async function ticketFor(
    insertableId = TEST_PART_STUDIO_ID,
    rendererVersion = RENDERER_VERSION
): Promise<Response> {
    return app().request(
        "/api/generated-parts/render-ticket",
        jsonRequest("POST", { insertableId, rendererVersion }),
        env
    );
}

async function upload(
    kind: PartFileKind,
    body: Uint8Array<ArrayBuffer>,
    ticket: string | undefined,
    hash?: string
): Promise<Response> {
    return app().request(
        `/api/generated-parts/files/${kind}`,
        {
            method: "PUT",
            body,
            headers: {
                [RENDER_TICKET_HEADER]: ticket ?? "",
                [CONTENT_SHA256_HEADER]: hash ?? (await sha256(body))
            }
        },
        env
    );
}

beforeEach(async () => {
    await seedPartStudio(db, {
        partSet: "fasteners",
        studioKey: "nut",
        microversionId: MICROVERSION
    });
    await storePartSet(db, env.PARTS, partSetRecord({ partFiles: RELEASE }));
});

describe("render tickets and uploads", () => {
    it("names what the cache lacks, and takes a rendered file once, serving it", async () => {
        const answer = await ticketFor();
        expect(answer.status).toBe(200);
        const out = await answer.json<RenderTicketOut>();
        expect(out).toMatchObject({
            release: RELEASE,
            studio: "nut",
            choices: {}
        });
        expect(out.missing.sort()).toEqual(Object.values(PartFileKind).sort());

        const large = png(300, 300);
        expect(
            (await upload(PartFileKind.LARGE, large, out.ticket)).status
        ).toBe(201);
        const cached = await env.PARTS.get(
            partFileCacheKey(
                RELEASE,
                "nut",
                DEFAULT_CONFIGURATION_KEY,
                PartFileKind.LARGE
            )
        );
        expect(cached?.customMetadata?.uploader).toBe("test-user");
        const served = await env.BLOB.get(
            thumbnailKey(
                TEST_PART_STUDIO_PATH.elementId,
                MICROVERSION,
                ThumbnailSize.LARGE,
                DEFAULT_CONFIGURATION_KEY,
                RENDERER_VERSION
            )
        );
        expect(new Uint8Array(await served!.arrayBuffer())).toEqual(large);

        // A ticket is spent once a kind
        expect(
            (await upload(PartFileKind.LARGE, large, out.ticket)).status
        ).toBe(409);

        // The first write of a key wins
        const second = await (await ticketFor()).json<RenderTicketOut>();
        expect(second.missing).not.toContain(PartFileKind.LARGE);
        expect(
            (await upload(PartFileKind.LARGE, png(300, 300, 7), second.ticket))
                .status
        ).toBe(200);
        const kept = await env.PARTS.get(
            partFileCacheKey(
                RELEASE,
                "nut",
                DEFAULT_CONFIGURATION_KEY,
                PartFileKind.LARGE
            )
        );
        expect(new Uint8Array(await kept!.arrayBuffer())).toEqual(large);
    });

    it("refuses a forged ticket, a wrong hash, and a file not of its kind", async () => {
        const { ticket } = await (await ticketFor()).json<RenderTicketOut>();
        const forged = await signTicket(
            "not the secret",
            (await verifyTicket("test-render-ticket-secret", ticket!))!
        );
        expect(
            (await upload(PartFileKind.SMALL, png(70, 40), forged)).status
        ).toBe(403);
        expect(
            (
                await upload(
                    PartFileKind.SMALL,
                    png(70, 40),
                    ticket,
                    "0".repeat(64)
                )
            ).status
        ).toBe(400);
        expect(
            (await upload(PartFileKind.SMALL, png(300, 300), ticket)).status
        ).toBe(400);
        // Only the release's render source, stored with its record
        expect(
            (await env.PARTS.list()).objects.map((object) => object.key)
        ).toEqual([renderSourceKey(RELEASE)]);
    });

    it("lets a signed-out caller render, but not upload", async () => {
        const signedOut = createTestApp({ signedIn: false });
        const answer = await signedOut.request(
            "/api/generated-parts/render-ticket",
            jsonRequest("POST", { insertableId: TEST_PART_STUDIO_ID }),
            env
        );
        expect(answer.status).toBe(200);
        const out = await answer.json<RenderTicketOut>();
        expect(out.ticket).toBeUndefined();
        expect(out.missing).toContain(PartFileKind.LARGE);
        expect((await signedOut.request(out.sourceUrl, {}, env)).status).toBe(
            200
        );

        const { ticket } = await (await ticketFor()).json<RenderTicketOut>();
        const large = png(300, 300);
        const refused = await signedOut.request(
            `/api/generated-parts/files/${PartFileKind.LARGE}`,
            {
                method: "PUT",
                body: large,
                headers: {
                    [RENDER_TICKET_HEADER]: ticket!,
                    [CONTENT_SHA256_HEADER]: await sha256(large)
                }
            },
            env
        );
        expect(refused.status).toBe(401);
    });

    it("gives no ticket for a part that isn't generated", async () => {
        await seedPartStudio(db, {
            id: "plain",
            elementId: "e-plain"
        });
        expect((await ticketFor("plain")).status).toBe(404);
    });
});

describe("renderer versions", () => {
    it("gives a browser running another renderer no ticket to upload", async () => {
        const stale = await (
            await ticketFor(TEST_PART_STUDIO_ID, RENDERER_VERSION - 1)
        ).json<RenderTicketOut>();
        expect(stale.ticket).toBeUndefined();
        expect(stale.missing.length).toBeGreaterThan(0);

        const current = await (await ticketFor()).json<RenderTicketOut>();
        expect(current.ticket).toBeDefined();
    });
});

describe("meshes", () => {
    it("serves a cached mesh at the ticket's url, and misses until then", async () => {
        const out = await (await ticketFor()).json<RenderTicketOut>();
        const miss = await app().request(out.meshUrl, {}, env);
        expect(miss.status).toBe(404);
        expect(miss.headers.get("Cache-Control")).toContain("no-store");

        await env.PARTS.put(
            partFileCacheKey(
                RELEASE,
                "nut",
                DEFAULT_CONFIGURATION_KEY,
                PartFileKind.MESH
            ),
            '{"primitives":[]}'
        );
        const hit = await app().request(out.meshUrl, {}, env);
        expect(hit.status).toBe(200);
        expect(await hit.json()).toEqual({ primitives: [] });
        expect(hit.headers.get("Cache-Control")).toContain("immutable");
    });
});

describe("render failures", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    const report = (body: RenderFailureIn) =>
        app().request(
            "/api/generated-parts/render-failure",
            jsonRequest("POST", body),
            env
        );

    it("logs a browser's failed render with the release, studio and choices", async () => {
        const logged = vi
            .spyOn(console, "error")
            .mockImplementation(() => undefined);

        const answer = await report({
            insertableId: TEST_PART_STUDIO_ID,
            stage: RenderFailureStage.CRASHED,
            message: "RuntimeError: unreachable",
            stack: "at wasm-function[812]",
            retried: true
        });

        expect(answer.status).toBe(204);
        expect(logged).toHaveBeenCalledWith(
            `Browser render of ${RELEASE} nut {} failed (crashed, retried): RuntimeError: unreachable`,
            expect.objectContaining({
                insertableId: TEST_PART_STUDIO_ID,
                stack: "at wasm-function[812]"
            })
        );
    });

    it("refuses a part that isn't generated", async () => {
        await seedPartStudio(db, { id: "plain", elementId: "e-plain" });
        const answer = await report({
            insertableId: "plain",
            stage: RenderFailureStage.UNBUILDABLE,
            message: "no",
            retried: false
        });
        expect(answer.status).toBe(404);
    });
});

describe("render ticket checks", () => {
    it("knows each kind of file", () => {
        const text = (value: string) => new TextEncoder().encode(value);
        expect(isPartFile(PartFileKind.SMALL, png(70, 40))).toBe(true);
        expect(isPartFile(PartFileKind.LARGE, png(70, 40))).toBe(false);
        expect(
            isPartFile(PartFileKind.STEP, text("ISO-10303-21;\nHEADER;"))
        ).toBe(true);
        expect(isPartFile(PartFileKind.STEP, text("<html>"))).toBe(false);
        expect(isPartFile(PartFileKind.JSON, text('{"mass": 1}'))).toBe(true);
        expect(isPartFile(PartFileKind.JSON, text("[1]"))).toBe(false);
        expect(
            isPartFile(
                PartFileKind.MESH,
                text('{"primitives": [], "edges": ""}')
            )
        ).toBe(true);
        expect(isPartFile(PartFileKind.MESH, text('{"mass": 1}'))).toBe(false);
    });

    it("expires a ticket", async () => {
        const claims = {
            id: "t",
            release: RELEASE,
            studio: "nut",
            key: DEFAULT_CONFIGURATION_KEY,
            subject: { elementId: "e", microversionId: "m" },
            rendererVersion: 1,
            expires: 100
        };
        const ticket = await signTicket("secret", claims);
        expect(await verifyTicket("secret", ticket, 99)).toEqual(claims);
        expect(await verifyTicket("secret", ticket, 100)).toBeUndefined();
        expect(await verifyTicket("other", ticket, 99)).toBeUndefined();
    });
});
