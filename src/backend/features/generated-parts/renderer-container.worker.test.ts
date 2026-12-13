import { env } from "cloudflare:workers";
import { runInDurableObject } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AppBindings } from "../../lib/context";
import type { ConfigurationKey } from "../configurations/contract";
import { exportKey } from "../download/keys";
import { ThumbnailSize } from "../thumbnails/contract";
import { thumbnailKey } from "../thumbnails/keys";
import {
    CONTAINER_UPLOADER,
    decodePartFiles,
    MAX_ATTEMPTS,
    type PartRenderer,
    queueRenders,
    type RenderJob
} from "./renderer-container";
import {
    PART_FILE_KINDS,
    partFileCacheKey,
    PartFileKind,
    RENDERER_VERSION,
    RENDERER_VERSION_HEADER,
    renderSourceKey
} from "./render-contract";

const KEY = "size=1 in" as ConfigurationKey;
const SUBJECT = { elementId: "element", microversionId: "microversion" };

interface RendererSeam {
    startRenderer: () => Promise<Fetcher | undefined>;
}

interface RenderBody {
    release: string;
    studio: string;
    choices: Record<string, string>;
    source?: unknown;
}

function job(release: string, overrides: Partial<RenderJob> = {}): RenderJob {
    return {
        release,
        studio: "bearing",
        key: KEY,
        choices: { size: "IN_1" },
        ...overrides
    };
}

function rendered(): Response {
    return renderedBy(String(RENDERER_VERSION));
}

function renderedBy(version: string): Response {
    const files = PART_FILE_KINDS.map((kind) =>
        new TextEncoder().encode(`rendered ${kind}`)
    );
    const body = new Uint8Array(
        files.reduce((total, file) => total + file.length, 0)
    );
    let offset = 0;
    for (const file of files) {
        body.set(file, offset);
        offset += file.length;
    }
    const header = PART_FILE_KINDS.map(
        (kind, index) => `${kind}=${files[index].length}`
    ).join(",");
    return new Response(body, {
        headers: { "X-Part-Files": header, [RENDERER_VERSION_HEADER]: version }
    });
}

/** A renderer answering each request with `reply`, recording the bodies it was sent. */
function fakeRenderer(reply: (body: RenderBody) => Response) {
    const bodies: RenderBody[] = [];
    const fetch = vi.fn((_url: string, init: RequestInit) => {
        const body = JSON.parse(init.body as string) as RenderBody;
        bodies.push(body);
        return Promise.resolve(reply(body));
    });
    return { renderer: { fetch } as unknown as Fetcher, fetch, bodies };
}

/** Queues jobs and runs one alarm, with the Container replaced by `renderer`; the jobs left queued. */
async function runQueue(
    release: string,
    renderer: Fetcher,
    jobs: RenderJob[] = []
): Promise<number> {
    const stub = env.PART_RENDERER.getByName(release);
    return runInDurableObject(stub, async (object, state) => {
        const instance = object as unknown as PartRenderer;
        (instance as unknown as RendererSeam).startRenderer = () =>
            Promise.resolve(renderer);
        if (jobs.length) await instance.enqueue(jobs);
        // Run here rather than when the alarm fires on its own.
        await state.storage.deleteAlarm();
        await instance.alarm();
        return (await state.storage.list({ prefix: "job:" })).size;
    });
}

async function text(
    bucket: R2Bucket,
    key: string
): Promise<string | undefined> {
    return (await bucket.get(key))?.text();
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("PartRenderer", () => {
    it("skips a configuration whose files are all cached", async () => {
        const release = `skip/${crypto.randomUUID()}`;
        for (const kind of PART_FILE_KINDS) {
            await env.PARTS.put(
                partFileCacheKey(release, "bearing", KEY, kind),
                "cached"
            );
        }
        const { renderer, fetch } = fakeRenderer(rendered);

        expect(
            await runQueue(release, renderer, [
                job(release, { subject: SUBJECT })
            ])
        ).toBe(0);
        expect(fetch).not.toHaveBeenCalled();
    });

    it("renders the missing files, sends the source when asked, and serves them", async () => {
        const release = `render/${crypto.randomUUID()}`;
        const source = { release, studios: {} };
        await env.PARTS.put(renderSourceKey(release), JSON.stringify(source));
        const stepKey = partFileCacheKey(
            release,
            "bearing",
            KEY,
            PartFileKind.STEP
        );
        await env.PARTS.put(stepKey, "the browser's");
        const { renderer, bodies } = fakeRenderer((body) =>
            body.source === undefined
                ? Response.json({ error: "No render source" }, { status: 409 })
                : rendered()
        );

        expect(
            await runQueue(release, renderer, [
                job(release, { subject: SUBJECT })
            ])
        ).toBe(0);

        expect(bodies).toEqual([
            { release, studio: "bearing", choices: { size: "IN_1" } },
            { release, studio: "bearing", choices: { size: "IN_1" }, source }
        ]);
        const large = await env.PARTS.get(
            partFileCacheKey(release, "bearing", KEY, PartFileKind.LARGE)
        );
        expect(await large?.text()).toBe("rendered 300x300");
        expect(large?.customMetadata).toEqual({ uploader: CONTAINER_UPLOADER });
        // Create-only: the cached STEP file stands
        expect(await text(env.PARTS, stepKey)).toBe("the browser's");
        expect(
            await text(
                env.BLOB,
                thumbnailKey(
                    SUBJECT.elementId,
                    SUBJECT.microversionId,
                    ThumbnailSize.SMALL,
                    KEY,
                    RENDERER_VERSION
                )
            )
        ).toBe("rendered 70x40");
        expect(
            await text(
                env.BLOB,
                exportKey(SUBJECT.elementId, SUBJECT.microversionId, KEY)
            )
        ).toBe("the browser's");
    });

    it("retries a failing render, then drops it", async () => {
        const release = `retry/${crypto.randomUUID()}`;
        const error = vi
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        const { renderer, fetch } = fakeRenderer(() =>
            Response.json({ error: "Out of memory" }, { status: 500 })
        );

        expect(await runQueue(release, renderer, [job(release)])).toBe(1);
        for (let attempt = 2; attempt < MAX_ATTEMPTS; attempt++) {
            expect(await runQueue(release, renderer)).toBe(1);
        }
        expect(error).not.toHaveBeenCalled();
        expect(await runQueue(release, renderer)).toBe(0);

        expect(fetch).toHaveBeenCalledTimes(MAX_ATTEMPTS);
        expect(error).toHaveBeenCalledOnce();
    });

    it("writes nothing a Container running another renderer sends, and tries again", async () => {
        const release = `stale/${crypto.randomUUID()}`;
        const { renderer } = fakeRenderer(() =>
            renderedBy(String(RENDERER_VERSION - 1))
        );

        expect(await runQueue(release, renderer, [job(release)])).toBe(1);
        for (const kind of PART_FILE_KINDS) {
            expect(
                await env.PARTS.head(
                    partFileCacheKey(release, "bearing", KEY, kind)
                )
            ).toBeNull();
        }
    });

    it("drops a configuration the renderer can't render without retrying", async () => {
        const release = `invalid/${crypto.randomUUID()}`;
        const error = vi
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        const { renderer, fetch } = fakeRenderer(() =>
            Response.json({ error: "No such size" }, { status: 422 })
        );

        expect(await runQueue(release, renderer, [job(release)])).toBe(0);
        expect(fetch).toHaveBeenCalledOnce();
        expect(error).toHaveBeenCalledOnce();
        expect(
            await env.PARTS.head(
                partFileCacheKey(release, "bearing", KEY, PartFileKind.JSON)
            )
        ).toBeNull();
    });

    it("queues a configuration once, keeping its attempts", async () => {
        const release = `dedupe/${crypto.randomUUID()}`;
        const { renderer, fetch } = fakeRenderer(
            () => new Response("down", { status: 503 })
        );

        expect(
            await runQueue(release, renderer, [job(release), job(release)])
        ).toBe(1);
        expect(await runQueue(release, renderer, [job(release)])).toBe(1);
        expect(fetch).toHaveBeenCalledTimes(2);
        const attempts = await runInDurableObject(
            env.PART_RENDERER.getByName(release),
            async (_, state) =>
                [
                    ...(
                        await state.storage.list<{ attempts: number }>({
                            prefix: "job:"
                        })
                    ).values()
                ].map((queued) => queued.attempts)
        );
        expect(attempts).toEqual([2]);
    });

    it("drops its queue where no Container is bound", async () => {
        const release = `unbound/${crypto.randomUUID()}`;
        const left = await runInDurableObject(
            env.PART_RENDERER.getByName(release),
            async (object, state) => {
                const instance = object as unknown as PartRenderer;
                await instance.enqueue([job(release)]);
                await state.storage.deleteAlarm();
                await instance.alarm();
                return (await state.storage.list()).size;
            }
        );
        expect(left).toBe(0);
    });
});

describe("queueRenders", () => {
    it("sends each release's jobs to its own renderer", async () => {
        const enqueue = vi.fn(() => Promise.resolve());
        const getByName = vi.fn(() => ({ enqueue }));
        const bindings = {
            PART_RENDERER: { getByName }
        } as unknown as AppBindings;
        const jobs = [
            job("a/v1"),
            job("b/v1"),
            job("a/v1", { studio: "flanged" })
        ];

        await queueRenders(bindings, jobs);

        expect(getByName.mock.calls).toEqual([["a/v1"], ["b/v1"]]);
        expect(enqueue.mock.calls).toEqual([[[jobs[0], jobs[2]]], [[jobs[1]]]]);
    });

    it("does nothing where the renderer is unbound", async () => {
        await expect(
            queueRenders({} as AppBindings, [job("a/v1")])
        ).resolves.toBeUndefined();
    });
});

describe("decodePartFiles", () => {
    it("splits the body by the header, and rejects one that doesn't match it", () => {
        const body = new TextEncoder().encode("abcdef").buffer;
        const files = decodePartFiles("300x300=2,70x40=1,step=3,json=0", body);
        expect(new TextDecoder().decode(files.get(PartFileKind.STEP))).toBe(
            "def"
        );
        expect(() => decodePartFiles("300x300=2,70x40=1", body)).toThrow();
        expect(() => decodePartFiles("thumbnail=6", body)).toThrow();
        expect(() => decodePartFiles(null, body)).toThrow();
    });
});
