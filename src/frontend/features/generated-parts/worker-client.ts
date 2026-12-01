import type { PartFileKind } from "@backend/features/generated-parts/render-contract";
import type { RenderReply, RenderRequest } from "./worker-protocol";

/** The configuration doesn't build, so no render of it will. */
export class UnbuildableError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "UnbuildableError";
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

interface Pending {
    resolve: (files: Record<PartFileKind, Uint8Array>) => void;
    reject: (error: Error) => void;
}

let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<number, Pending>();

function getWorker(): Worker {
    if (worker === undefined) {
        worker = new Worker(new URL("./render-worker.ts", import.meta.url), {
            type: "module"
        });
        worker.onmessage = (event: MessageEvent<RenderReply>) => {
            const reply = event.data;
            const waiting = pending.get(reply.id);
            pending.delete(reply.id);
            if (waiting === undefined) {
                return;
            }
            if ("files" in reply) {
                waiting.resolve(reply.files);
            } else {
                waiting.reject(
                    reply.unbuildable
                        ? new UnbuildableError(reply.error)
                        : new Error(reply.error)
                );
            }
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
    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        getWorker().postMessage({ ...request, id } satisfies RenderRequest);
    });
}
