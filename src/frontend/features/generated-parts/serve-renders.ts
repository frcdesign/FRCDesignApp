/// <reference lib="webworker" />
import type { Evaluator } from "../../../../fs/src/eval/index.ts";
import {
    FeatureError,
    RenderError,
    type RenderSource,
    renderPart
} from "../../../../fs/src/cli/render-part.ts";
import type { RenderReply, RenderRequest } from "./worker-protocol";

declare const self: DedicatedWorkerGlobalScope;

export interface LoadedSource {
    source: RenderSource;
    evaluator: Evaluator;
}

async function handle(
    request: RenderRequest,
    loadSource: (sourceUrl: string) => Promise<LoadedSource>
): Promise<RenderReply> {
    try {
        const { source, evaluator } = await loadSource(request.sourceUrl);
        const { files } = renderPart(
            evaluator,
            source,
            request.studio,
            request.choices
        );
        return { id: request.id, files };
    } catch (error) {
        return {
            id: request.id,
            error: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
            unbuildable: error instanceof RenderError,
            refusal: error instanceof FeatureError ? error.pageMesh : undefined
        };
    }
}

/**
 * Answers this worker's render requests, one at a time: each holds the kernel's memory, and they would only contend for
 * one thread.
 */
export function serveRenders(
    loadSource: (sourceUrl: string) => Promise<LoadedSource>
): void {
    let queue: Promise<void> = Promise.resolve();
    self.onmessage = (event: MessageEvent<RenderRequest>) => {
        const request = event.data;
        queue = queue.then(async () => {
            const reply = await handle(request, loadSource);
            const transfer =
                "files" in reply
                    ? [
                          ...new Set(
                              Object.values(reply.files).map(
                                  (file) => file.buffer
                              )
                          )
                      ]
                    : [];
            self.postMessage(reply, transfer);
        });
    };
}
