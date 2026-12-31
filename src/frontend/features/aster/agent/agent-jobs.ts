/** Does what a person's agent asks of the robot open in this tab; see docs/architecture/aster.md. */
import { notifications } from "@mantine/notifications";
import { useEffect } from "react";
import {
    type DesignVersionOut,
    LIBRARY_PATH
} from "@backend/features/aster/contract";
import {
    JOB_BEAT_MS,
    JOB_PARAM,
    type JobAnswer,
    type JobRequest,
    type NextJobOut
} from "@backend/features/aster/jobs-contract";
import { PushType } from "@backend/features/push/contract";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { apiGet, apiGetText, apiPost, apiPut } from "../../../lib/api-client";
import { AppError } from "../../../lib/errors";
import { showLoadingToast } from "../../../lib/notifications";
import {
    subscribePushConnection,
    subscribePushes
} from "../../../lib/push-socket";
import { takeTurns } from "../../../lib/take-turns";
import { m } from "../../../paraglide/messages";
import { uploadRobot } from "../upload-robot";
import type { BaseVersion, WorkReply, WorkRequest } from "./protocol";

/** A worker holds up to a few gigabytes, so it goes once the agent has been quiet this long. */
const IDLE_MS = 5 * 60 * 1000;
const READS_AT_ONCE = 6;

type Job = NonNullable<NextJobOut["job"]>;

/** Has this tab work for the agents of whoever has the robot open, while it's open. */
export function useAgentJobs(designId: string, isOnTeam: boolean): void {
    useEffect(() => {
        if (!isOnTeam) return;
        let isOpen = true;
        let isBusy = false;
        let isAsked = false;
        const run = async () => {
            isAsked = true;
            if (isBusy) return;
            isBusy = true;
            try {
                while (isOpen && isAsked) {
                    isAsked = false;
                    const { job } = await apiPost<NextJobOut>(
                        `${toJobsPath(designId)}/next`
                    );
                    if (!job) continue;
                    isAsked = true;
                    await doJob(designId, job);
                }
            } catch (error) {
                console.error("An agent's job wasn't taken", error);
            } finally {
                isBusy = false;
            }
        };
        const stops = [
            subscribePushes((message) => {
                if (
                    message.type === PushType.DESIGN_JOB &&
                    message.designId === designId
                ) {
                    void run();
                }
            }),
            // One could have been asked before this was listening
            subscribePushConnection((isConnected) => {
                if (isConnected) void run();
            })
        ];
        void run();
        return () => {
            isOpen = false;
            stops.forEach((stop) => stop());
        };
    }, [designId, isOnTeam]);
}

function toJobsPath(designId: string): string {
    return `/designs/${encodeURIComponent(designId)}/jobs`;
}

async function doJob(designId: string, { id, request }: Job): Promise<void> {
    const path = `${toJobsPath(designId)}/${id}`;
    const beat = setInterval(() => {
        apiPut(`${path}/beat`).catch((error: unknown) =>
            console.warn("A job's beat failed", error)
        );
    }, JOB_BEAT_MS);
    const doing = whatFor(request);
    const toast = `aster-job-${id}`;
    if (doing) showLoadingToast(doing, toast);
    try {
        const answer = await answerTo(designId, id, request);
        await apiPut(`${path}/answer`, { body: answer });
    } finally {
        clearInterval(beat);
        notifications.hide(toast);
    }
}

/** What the person is told their agent is having this tab do. */
function whatFor(request: JobRequest): string | undefined {
    switch (request.kind) {
        case "check":
            return m.asterAiChecking();
        case "publish":
            return m.asterAiPublishing();
        case "near":
        case "query":
        case "find":
        case "options":
            return undefined;
    }
}

async function answerTo(
    designId: string,
    jobId: string,
    request: JobRequest
): Promise<JobAnswer> {
    try {
        const base =
            "base" in request ? await readBase(designId, request) : undefined;
        const reply = await inWorker({
            robotId: designId,
            request,
            base,
            libraryUrl: LIBRARY_PATH,
            // A dev server's code changes under the same build
            buildId: import.meta.env.DEV
                ? undefined
                : import.meta.env.VITE_BUILD_ID
        });
        if ("result" in reply) return { result: reply.result };
        if ("error" in reply) {
            console.error(reply.stack ?? reply.error);
            return {
                error: reply.isExpected
                    ? reply.error
                    : `It couldn't be built: ${reply.error}`
            };
        }
        if (request.kind !== "publish") throw new Error("Nothing to publish");
        const { note, base: from, comments } = request;
        const { url, version } = await uploadRobot(
            reply.built,
            { query: { robot: designId, [JOB_PARAM]: jobId } },
            { note, base: from, comments, renames: reply.renames }
        );
        return { result: { url, version, problems: reply.problems } };
    } catch (error) {
        console.error("An agent's job failed", error);
        return {
            error:
                error instanceof AppError
                    ? error.message
                    : `The tab couldn't do it: ${String(error)}`
        };
    }
}

async function readBase(
    designId: string,
    { base, kind }: Extract<JobRequest, { base: number }>
): Promise<BaseVersion> {
    if (base === 0) return { files: {}, documents: [] };
    const path = `/designs/${encodeURIComponent(designId)}`;
    const { source, documents } = await apiGet<DesignVersionOut>(
        `${path}/versions/${base}`
    );
    const inTurn = takeTurns(READS_AT_ONCE);
    const files = await Promise.all(
        Object.entries(source?.files ?? {}).map(([name, hash]) =>
            inTurn(async (): Promise<[string, string]> => {
                const text = await apiGetText(`${path}/files/${hash}`);
                if (text === null) throw new Error(`${name} is gone`);
                return [name, text];
            })
        )
    );
    return {
        top: source?.top,
        files: Object.fromEntries(files),
        documents:
            kind !== "publish"
                ? []
                : await Promise.all(
                      documents.map(async ({ file, name, scene }) => ({
                          file,
                          name,
                          scene: await inTurn(() =>
                              apiGet<AssemblyScene>(`${path}/files/${scene}`, {
                                  cacheId: scene
                              })
                          )
                      }))
                  )
    };
}

/** Whether it builds what's drawn, which takes several times the memory of what's only measured. */
type Purpose = "measure" | "draw";

interface KeptWorker {
    purpose: Purpose;
    worker: Worker;
    /** Ends it once it's been idle. */
    timer?: number;
}

/** The only one, since a tab hasn't the memory for a robot built both ways. */
let kept: KeptWorker | undefined;

function stopWorker(): void {
    window.clearTimeout(kept?.timer);
    kept?.worker.terminate();
    kept = undefined;
}

function workerFor(purpose: Purpose): KeptWorker {
    if (kept?.purpose !== purpose) stopWorker();
    kept ??= {
        purpose,
        worker: new Worker(new URL("./agent-worker.ts", import.meta.url), {
            type: "module"
        })
    };
    window.clearTimeout(kept.timer);
    return kept;
}

/** One at a time across the robots that were open in this tab. */
const inWorkerTurn = takeTurns(1);

function inWorker(request: WorkRequest): Promise<WorkReply> {
    return inWorkerTurn(async () => {
        const using = workerFor(
            request.request.kind === "publish" ? "draw" : "measure"
        );
        const { worker } = using;
        try {
            const reply = await new Promise<WorkReply>((resolve, reject) => {
                worker.onmessage = ({ data }: MessageEvent<WorkReply>) =>
                    resolve(data);
                worker.onerror = ({ message }) =>
                    reject(new Error(message || "The build stopped"));
                worker.postMessage(request);
            });
            // Whatever broke could have left it without memory
            if ("error" in reply && !reply.isExpected) stopWorker();
            else using.timer = window.setTimeout(stopWorker, IDLE_MS);
            return reply;
        } catch (error) {
            stopWorker();
            throw error;
        }
    });
}
