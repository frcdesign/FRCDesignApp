/**
 * The renderer Container: renders the configurations a release's parts cache
 * lacks, after a release or a load, so nobody waits on their browser for them.
 * OpenCascade's heap outgrows a Worker, so containers/renderer runs it under
 * Node. One `PartRenderer` per release queues its jobs in storage and works
 * through them one at a time from its alarm.
 */
import { DurableObject } from "cloudflare:workers";
import type { AppBindings } from "../../lib/context";
import type { ConfigurationKey } from "../configurations/contract";
import type { ThumbnailSubject } from "../thumbnails/keys";
import {
    type CachedPart,
    missingKinds,
    putPartFile,
    serveCachedFile
} from "./parts-cache";
import {
    PART_FILE_KINDS,
    type PartFileKind,
    RENDERER_VERSION,
    RENDERER_VERSION_HEADER,
    renderSourceKey
} from "./render-contract";

export interface RenderJob {
    release: string;
    studio: string;
    key: ConfigurationKey;
    choices: Record<string, string>;
    /** Where the app serves this configuration's files, when a tab shows it. */
    subject?: ThumbnailSubject;
}

interface QueuedJob {
    job: RenderJob;
    attempts: number;
}

/** The `uploader` the cache records for the Container's files. */
export const CONTAINER_UPLOADER = "container";

/** A job failing this many times is dropped. */
export const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 60_000;
/** An alarm stops short of its 15-minute wall-time limit and continues in the next. */
const ALARM_BUDGET_MS = 10 * 60_000;
const JOB_PREFIX = "job:";
// Storage's batch operations take at most 128 keys.
const STORAGE_BATCH = 128;

const PORT = 8080;
const IDLE_TIMEOUT_MS = 5 * 60_000;
const STARTUP_TIMEOUT_MS = 2 * 60_000;
/** `X-Part-Files` in containers/renderer/server.ts, which documents the protocol. */
const PART_FILES_HEADER = "X-Part-Files";

class PermanentRenderError extends Error {}

function jobId(job: RenderJob): string {
    return (
        JOB_PREFIX +
        JSON.stringify([
            job.studio,
            job.key,
            job.subject?.elementId ?? "",
            job.subject?.microversionId ?? ""
        ])
    );
}

function chunks<T>(items: T[], size: number): T[][] {
    const result: T[][] = [];
    for (let start = 0; start < items.length; start += size) {
        result.push(items.slice(start, start + size));
    }
    return result;
}

/** The files of a 200 from the renderer, split by its `X-Part-Files` header. */
export function decodePartFiles(
    header: string | null,
    body: ArrayBuffer
): Map<PartFileKind, Uint8Array> {
    const files = new Map<PartFileKind, Uint8Array>();
    let offset = 0;
    for (const entry of (header ?? "").split(",")) {
        const [kind, size] = entry.split("=");
        const length = Number(size);
        if (
            !PART_FILE_KINDS.includes(kind as PartFileKind) ||
            !Number.isInteger(length) ||
            offset + length > body.byteLength
        ) {
            throw new Error(`Invalid ${PART_FILES_HEADER}: ${header}`);
        }
        files.set(kind as PartFileKind, new Uint8Array(body, offset, length));
        offset += length;
    }
    if (offset !== body.byteLength) {
        throw new Error(`${PART_FILES_HEADER} doesn't match the body's size`);
    }
    return files;
}

export class PartRenderer extends DurableObject<AppBindings> {
    /** Adds jobs to the queue, keeping a queued job's attempts, and wakes the alarm. */
    async enqueue(jobs: RenderJob[]): Promise<void> {
        const byId = new Map(jobs.map((job) => [jobId(job), job]));
        for (const ids of chunks([...byId.keys()], STORAGE_BATCH)) {
            const queued = await this.ctx.storage.get<QueuedJob>(ids);
            const added = Object.fromEntries(
                ids
                    .filter((id) => !queued.has(id))
                    .map((id): [string, QueuedJob] => [
                        id,
                        { job: byId.get(id)!, attempts: 0 }
                    ])
            );
            if (Object.keys(added).length) await this.ctx.storage.put(added);
        }
        if ((await this.ctx.storage.getAlarm()) === null) {
            await this.ctx.storage.setAlarm(Date.now());
        }
    }

    override async alarm(): Promise<void> {
        const started = Date.now();
        const renderer = await this.startRenderer();
        if (!renderer) {
            // Unbound here, as in local dev: the browser renders instead.
            await this.ctx.storage.deleteAll();
            return;
        }
        // One pass over the queue: a failed job waits for the next alarm.
        let cursor: string | undefined;
        for (;;) {
            const batch = await this.ctx.storage.list<QueuedJob>({
                prefix: JOB_PREFIX,
                startAfter: cursor,
                limit: STORAGE_BATCH
            });
            if (!batch.size) break;
            for (const [id, queued] of batch) {
                if (Date.now() - started > ALARM_BUDGET_MS) {
                    await this.ctx.storage.setAlarm(Date.now());
                    return;
                }
                await this.runJob(renderer, id, queued);
                cursor = id;
            }
        }
        const left = await this.ctx.storage.list({
            prefix: JOB_PREFIX,
            limit: 1
        });
        if (left.size && (await this.ctx.storage.getAlarm()) === null) {
            await this.ctx.storage.setAlarm(Date.now() + RETRY_DELAY_MS);
        }
    }

    private async runJob(
        renderer: Fetcher,
        id: string,
        queued: QueuedJob
    ): Promise<void> {
        const { job } = queued;
        const part: CachedPart = {
            release: job.release,
            studio: job.studio,
            key: job.key
        };
        try {
            const missing = await missingKinds(this.env.PARTS, part);
            if (missing.length) {
                const files = await this.render(renderer, job);
                for (const kind of missing) {
                    const body = files.get(kind);
                    if (!body) throw new Error(`The renderer sent no ${kind}`);
                    await putPartFile(
                        this.env.PARTS,
                        part,
                        kind,
                        body,
                        CONTAINER_UPLOADER
                    );
                }
                if (job.subject) {
                    for (const kind of PART_FILE_KINDS) {
                        await serveCachedFile(
                            this.env.PARTS,
                            this.env.BLOB,
                            part,
                            kind,
                            job.subject
                        );
                    }
                }
            }
            await this.ctx.storage.delete(id);
        } catch (caught) {
            const attempts = queued.attempts + 1;
            if (
                caught instanceof PermanentRenderError ||
                attempts >= MAX_ATTEMPTS
            ) {
                console.error(
                    `Dropped render of ${job.release} ${job.studio} ${JSON.stringify(job.choices)}`,
                    caught
                );
                await this.ctx.storage.delete(id);
            } else {
                await this.ctx.storage.put(id, {
                    job,
                    attempts
                } satisfies QueuedJob);
            }
        }
    }

    /** Asks without the render source first, since the Container keeps the last one it was sent. */
    private async render(
        renderer: Fetcher,
        job: RenderJob
    ): Promise<Map<PartFileKind, Uint8Array>> {
        const request = {
            release: job.release,
            studio: job.studio,
            choices: job.choices
        };
        let response = await this.post(renderer, request);
        if (response.status === 409) {
            const source = await this.env.PARTS.get(
                renderSourceKey(job.release)
            );
            if (!source) {
                throw new PermanentRenderError(
                    `No render source for ${job.release}`
                );
            }
            response = await this.post(renderer, {
                ...request,
                source: await source.json()
            });
        }
        if (response.ok) {
            // A Container still running an older image renders as the old renderer did; a later try reaches a new one
            const version = response.headers.get(RENDERER_VERSION_HEADER);
            if (version !== String(RENDERER_VERSION)) {
                throw new Error(
                    `The renderer Container runs renderer ${version ?? "unknown"}, not ${RENDERER_VERSION}`
                );
            }
            return decodePartFiles(
                response.headers.get(PART_FILES_HEADER),
                await response.arrayBuffer()
            );
        }
        const message = `Renderer ${response.status}: ${await response.text()}`;
        // 400 and 422 say the request can't render; another try would say the same.
        if (response.status === 400 || response.status === 422) {
            throw new PermanentRenderError(message);
        }
        throw new Error(message);
    }

    private post(renderer: Fetcher, body: unknown): Promise<Response> {
        return renderer.fetch("http://container/render", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
    }

    /** The Container's server, started if it isn't running; undefined where no Container is bound. Tests replace it. */
    protected async startRenderer(): Promise<Fetcher | undefined> {
        const container = this.ctx.container;
        if (!container) return undefined;
        if (!container.running) {
            container.start({ enableInternet: false });
            container.monitor().catch((caught: unknown) => {
                console.error("Renderer Container exited", caught);
            });
        }
        await container.setInactivityTimeout(IDLE_TIMEOUT_MS);
        const port = container.getTcpPort(PORT);
        // It listens once OpenCascade has loaded, a few seconds after starting.
        const deadline = Date.now() + STARTUP_TIMEOUT_MS;
        for (;;) {
            try {
                if ((await port.fetch("http://container/health")).ok)
                    return port;
            } catch {
                // Not listening yet.
            }
            if (Date.now() > deadline)
                throw new Error("The renderer Container didn't start");
            await new Promise((resolve) => setTimeout(resolve, 500));
        }
    }
}

/**
 * Hands jobs to each release's `PartRenderer`, which renders them in the
 * background. Nothing where `PART_RENDERER` is unbound, as in Previews.
 */
export async function queueRenders(
    env: AppBindings,
    jobs: RenderJob[]
): Promise<void> {
    const namespace = env.PART_RENDERER;
    if (!namespace || !jobs.length) return;
    const byRelease = Map.groupBy(jobs, (job) => job.release);
    await Promise.all(
        [...byRelease].map(([release, releaseJobs]) =>
            namespace.getByName(release).enqueue(releaseJobs)
        )
    );
}
