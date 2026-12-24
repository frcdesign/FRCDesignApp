import type { PartFileKind } from "@backend/features/generated-parts/render-contract";
import type { PageMesh } from "../../../../fs/src/cli/page-mesh.ts";
import type { RenderReply, RenderRequest } from "./worker-protocol";

/** The configuration doesn't build, so no render of it will. */
export class UnbuildableError extends Error {
    constructor(
        message: string,
        /** The feature's own error, with what it shows of what's wrong; none where it broke instead. */
        readonly refusal?: PageMesh
    ) {
        super(message);
        this.name = "UnbuildableError";
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

interface Pending {
    request: RenderRequest;
    resolve: (files: Record<PartFileKind, Uint8Array>) => void;
    reject: (error: Error) => void;
}

let startWorker = () =>
    new Worker(new URL("./render-worker.ts", import.meta.url), {
        type: "module"
    });

/** For the part preview, which has no server to load the app's worker from. */
export function setRenderWorker(start: () => Worker): void {
    startWorker = start;
}

let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<number, Pending>();

function replyError(reply: Extract<RenderReply, { error: string }>): Error {
    const error = reply.unbuildable
        ? new UnbuildableError(reply.error, reply.refusal)
        : new Error(reply.error);
    error.stack = reply.stack ?? error.stack;
    return error;
}

/** A crash can leave brepkit's memory unusable, failing every render after it, so the rest go to a new worker. */
function restartWorker(): void {
    worker?.terminate();
    worker = undefined;
    for (const { request } of pending.values()) {
        getWorker().postMessage(request);
    }
}

function getWorker(): Worker {
    if (worker === undefined) {
        worker = startWorker();
        worker.onmessage = (event: MessageEvent<RenderReply>) => {
            const reply = event.data;
            const waiting = pending.get(reply.id);
            pending.delete(reply.id);
            if (waiting === undefined) {
                return;
            }
            if ("files" in reply) {
                waiting.resolve(reply.files);
                return;
            }
            if (!reply.unbuildable) {
                restartWorker();
            }
            waiting.reject(replyError(reply));
        };
        worker.onerror = (event) => {
            const error = new Error(event.message || "Render worker failed");
            for (const waiting of pending.values()) {
                waiting.reject(error);
            }
            pending.clear();
            worker?.terminate();
            worker = undefined;
        };
    }
    return worker;
}

/** Renders one configuration in the shared worker, which takes requests one at a time. */
export function renderInWorker(
    request: Omit<RenderRequest, "id">
): Promise<Record<PartFileKind, Uint8Array>> {
    const id = nextId++;
    const sent = { ...request, id } satisfies RenderRequest;
    return new Promise((resolve, reject) => {
        pending.set(id, { request: sent, resolve, reject });
        getWorker().postMessage(sent);
    });
}
