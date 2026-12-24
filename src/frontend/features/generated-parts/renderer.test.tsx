import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    CONTENT_SHA256_HEADER,
    PartFileKind,
    RENDER_TICKET_HEADER,
    RENDERER_VERSION,
    RenderFailureStage,
    type RenderTicketOut
} from "@backend/features/generated-parts/render-contract";
import type { PageMesh } from "../../../../fs/src/cli/page-mesh";
import { apiPost } from "../../lib/api-client";
import { loadMesh, renderMissing } from "./renderer";
import { renderInWorker, UnbuildableError } from "./worker-client";

vi.mock("../../lib/api-client", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    apiPost: vi.fn()
}));

vi.mock("./worker-client", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    renderInWorker: vi.fn()
}));

const TICKET: RenderTicketOut = {
    ticket: "signed",
    release: "screws/3",
    studio: "button",
    choices: { size: "10_32", length: "0_5" },
    rendererVersion: 1,
    missing: [PartFileKind.LARGE, PartFileKind.STEP],
    meshUrl: "/api/generated-parts/mesh?release=screws%2F3&studio=button&key=k",
    sourceUrl: "/api/generated-parts/source/screws/3"
};

const bytes = (text: string) => new TextEncoder().encode(text);

const RENDERED = {
    [PartFileKind.LARGE]: bytes("large"),
    [PartFileKind.SMALL]: bytes("small"),
    [PartFileKind.STEP]: bytes("step"),
    [PartFileKind.JSON]: bytes("{}"),
    [PartFileKind.MESH]: bytes('{"primitives":[]}')
};

async function sha256(text: string): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", bytes(text));
    return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

/** Cache Storage as the browser has it, in memory. */
function fakeCaches(): Map<string, Uint8Array> {
    const stored = new Map<string, Uint8Array>();
    const cache = {
        match: (url: string) => {
            const body = stored.get(url);
            return Promise.resolve(
                body && new Response(body as Uint8Array<ArrayBuffer>)
            );
        },
        put: async (url: string, response: Response) => {
            stored.set(url, new Uint8Array(await response.arrayBuffer()));
        }
    };
    vi.stubGlobal("caches", { open: () => Promise.resolve(cache) });
    return stored;
}

interface Upload {
    url: string;
    ticket: string | null;
    sha: string | null;
    body: string;
}

let uploads: Upload[];

/** Uploads run on after a render answers; once done, the configuration can be asked for again. */
async function untilUploaded(count: number): Promise<void> {
    await vi.waitFor(() => expect(uploads).toHaveLength(count));
    await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
    uploads = [];
    vi.mocked(apiPost).mockResolvedValue(TICKET);
    vi.mocked(renderInWorker).mockResolvedValue(RENDERED);
    vi.stubGlobal(
        "fetch",
        vi.fn((url: string, init: RequestInit) => {
            const headers = new Headers(init.headers);
            uploads.push({
                url,
                ticket: headers.get(RENDER_TICKET_HEADER),
                sha: headers.get(CONTENT_SHA256_HEADER),
                body: new TextDecoder().decode(init.body as Uint8Array)
            });
            return Promise.resolve(new Response(null, { status: 201 }));
        })
    );
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(apiPost).mockReset();
    vi.mocked(renderInWorker).mockReset();
});

describe("renderMissing", () => {
    it("renders the ticket's configuration and uploads each missing file with its hash", async () => {
        await renderMissing("ins", { size: "10_32" });

        expect(apiPost).toHaveBeenCalledWith("/generated-parts/render-ticket", {
            body: {
                insertableId: "ins",
                selection: { size: "10_32" },
                rendererVersion: RENDERER_VERSION
            }
        });
        expect(renderInWorker).toHaveBeenCalledWith({
            sourceUrl: TICKET.sourceUrl,
            studio: "button",
            choices: TICKET.choices
        });
        await untilUploaded(2);
        expect(uploads).toEqual(
            expect.arrayContaining([
                {
                    url: "/api/generated-parts/files/300x300",
                    ticket: "signed",
                    sha: await sha256("large"),
                    body: "large"
                },
                {
                    url: "/api/generated-parts/files/step",
                    ticket: "signed",
                    sha: await sha256("step"),
                    body: "step"
                }
            ])
        );
    });

    it("renders without uploading when signed out, and hands back what it rendered", async () => {
        vi.mocked(apiPost).mockResolvedValue({ ...TICKET, ticket: undefined });

        const files = await renderMissing("ins", { size: "10_32" });

        expect(files[PartFileKind.LARGE]).toEqual(bytes("large"));
        expect(uploads).toEqual([]);
    });

    it("renders nothing when the server already has every file", async () => {
        vi.mocked(apiPost).mockResolvedValue({ ...TICKET, missing: [] });

        await renderMissing("ins", { size: "10_32" });

        expect(renderInWorker).not.toHaveBeenCalled();
        expect(uploads).toEqual([]);
    });

    it("asks once for concurrent requests of one configuration", async () => {
        await Promise.all([
            renderMissing("ins", { size: "10_32", length: "0_5" }),
            renderMissing("ins", { length: "0_5", size: "10_32" }),
            renderMissing("ins", { length: "0_5", size: "10_32", x: undefined })
        ]);

        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(renderInWorker).toHaveBeenCalledTimes(1);
        await untilUploaded(2);
    });

    it("asks again for another configuration, or once the first is done", async () => {
        await Promise.all([
            renderMissing("ins", { size: "10_32" }),
            renderMissing("ins", { size: "1_4_20" })
        ]);
        await untilUploaded(4);
        await renderMissing("ins", { size: "10_32" });
        await untilUploaded(6);

        expect(apiPost).toHaveBeenCalledTimes(3);
    });

    it("keeps what it rendered, and uploads it again without rendering", async () => {
        const kept = fakeCaches();

        await renderMissing("ins", { size: "10_32" });
        await untilUploaded(2);
        await renderMissing("ins", { size: "10_32" });
        await untilUploaded(4);

        expect(kept.size).toBe(Object.keys(RENDERED).length);
        expect(renderInWorker).toHaveBeenCalledTimes(1);
    });

    it("still renders and uploads when Cache Storage refuses", async () => {
        vi.stubGlobal("caches", {
            open: () => Promise.reject(new Error("private window"))
        });

        await renderMissing("ins", { size: "10_32" });

        expect(renderInWorker).toHaveBeenCalledTimes(1);
        await untilUploaded(2);
    });

    it("hands back what it rendered without waiting for its uploads", async () => {
        const answers: ((response: Response) => void)[] = [];
        vi.mocked(fetch).mockImplementation(
            () => new Promise((resolve) => answers.push(resolve))
        );

        const files = await renderMissing("ins", { size: "10_32" });

        expect(files[PartFileKind.LARGE]).toEqual(bytes("large"));
        await vi.waitFor(() => expect(answers).toHaveLength(2));
        for (const answer of answers) {
            answer(new Response(null, { status: 201 }));
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
    });

    it("reports an upload the server refuses", async () => {
        vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 403 }));

        const files = await renderMissing("ins", { size: "10_32" });

        expect(files[PartFileKind.LARGE]).toEqual(bytes("large"));
        await vi.waitFor(() =>
            expect(reports()).toEqual([
                expect.objectContaining({
                    insertableId: "ins",
                    selection: { size: "10_32" },
                    stage: RenderFailureStage.UPLOAD,
                    retried: false
                })
            ])
        );
        await new Promise((resolve) => setTimeout(resolve, 0));
    });
});

/** What was reported to `/generated-parts/render-failure`. */
function reports(): unknown[] {
    return vi
        .mocked(apiPost)
        .mock.calls.filter(
            ([path]) => path === "/generated-parts/render-failure"
        )
        .map(([, options]) => options?.body);
}

describe("loadMesh", () => {
    it("hands back the mesh it rendered, without fetching it", async () => {
        vi.mocked(apiPost).mockResolvedValue({
            ...TICKET,
            ticket: undefined,
            missing: [PartFileKind.LARGE, PartFileKind.MESH]
        });

        expect(await loadMesh("ins", { size: "10_32" })).toEqual({
            primitives: []
        });
        expect(fetch).not.toHaveBeenCalled();
    });

    it("fetches the server's mesh when it has every file", async () => {
        vi.mocked(apiPost).mockResolvedValue({ ...TICKET, missing: [] });
        vi.mocked(fetch).mockResolvedValue(
            Response.json({ primitives: [], edges: "" })
        );

        expect(await loadMesh("ins", { size: "10_32" })).toEqual({
            primitives: [],
            edges: ""
        });
        expect(renderInWorker).not.toHaveBeenCalled();
        expect(fetch).toHaveBeenCalledWith(TICKET.meshUrl, {
            signal: undefined
        });
    });
});

describe("renderMissing failures", () => {
    it("reports a crash and renders once more", async () => {
        vi.mocked(renderInWorker)
            .mockRejectedValueOnce(new Error("RuntimeError: unreachable"))
            .mockResolvedValueOnce(RENDERED);

        await renderMissing("ins", { size: "8_32" });

        expect(renderInWorker).toHaveBeenCalledTimes(2);
        await untilUploaded(2);
        expect(reports()).toEqual([
            expect.objectContaining({
                insertableId: "ins",
                selection: { size: "8_32" },
                stage: RenderFailureStage.CRASHED,
                message: "RuntimeError: unreachable",
                retried: false
            })
        ]);
    });

    it("fails after a second crash, reporting both", async () => {
        vi.mocked(renderInWorker).mockRejectedValue(new Error("Aborted()"));

        await expect(renderMissing("ins", { size: "8_32" })).rejects.toThrow(
            "Aborted()"
        );

        expect(renderInWorker).toHaveBeenCalledTimes(2);
        expect(reports()).toEqual([
            expect.objectContaining({ retried: false }),
            expect.objectContaining({ retried: true })
        ]);
    });

    it("reports a configuration that doesn't build, without rendering it again", async () => {
        vi.mocked(renderInWorker).mockRejectedValue(
            new UnbuildableError("length=IN_9 isn't an offered option")
        );

        await expect(
            renderMissing("ins", { size: "8_32" })
        ).rejects.toBeInstanceOf(UnbuildableError);

        expect(renderInWorker).toHaveBeenCalledTimes(1);
        expect(reports()).toEqual([
            expect.objectContaining({
                stage: RenderFailureStage.UNBUILDABLE,
                message: "length=IN_9 isn't an offered option"
            })
        ]);
    });

    it("hands back what a feature shows of its own error, reporting nothing and rendering it once", async () => {
        const refusal: PageMesh = {
            primitives: [],
            edges: "",
            status: {
                type: "ERROR",
                message: "Bore cuts into the teeth.",
                parameters: ["boreDiameter"]
            },
            mateConnectors: [],
            bounds: [
                [0, 0, 0],
                [1, 1, 1]
            ],
            metallic: 0
        };
        vi.mocked(renderInWorker).mockRejectedValue(
            new UnbuildableError("pulley: too big", refusal)
        );

        expect(await loadMesh("ins", { bore: "2 in" })).toBe(refusal);
        // The thumbnail's render, begun once the model's has ended
        await expect(renderMissing("ins", { bore: "2 in" })).rejects.toThrow(
            UnbuildableError
        );

        expect(renderInWorker).toHaveBeenCalledTimes(1);
        expect(reports()).toEqual([]);

        vi.mocked(apiPost).mockResolvedValue({
            ...TICKET,
            choices: { bore: "3 in" }
        });
        await loadMesh("ins", { bore: "3 in" });
        expect(renderInWorker).toHaveBeenCalledTimes(2);
    });
});
