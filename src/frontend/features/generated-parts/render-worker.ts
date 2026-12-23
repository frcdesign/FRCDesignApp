/// <reference lib="webworker" />
/**
 * Renders generated parts off the main thread with the renderer `fs render` uses. brepkit, its solid modeler (14 MB
 * of WebAssembly), loads on the first request.
 */
import type { Evaluator } from "../../../../fs/src/eval/index.ts";
import {
    FeatureError,
    RenderError,
    type RenderSource,
    renderPart,
    sourceEvaluator
} from "../../../../fs/src/cli/render-part.ts";
import { loadKernel } from "./load-kernel";
import type { RenderReply, RenderRequest } from "./worker-protocol";

declare const self: DedicatedWorkerGlobalScope;

interface LoadedSource {
    source: RenderSource;
    evaluator: Evaluator;
}

/** A release's source never changes, so each is fetched once; the evaluator keeps what it has parsed. */
const sources = new Map<string, Promise<LoadedSource>>();

async function fetchSource(sourceUrl: string): Promise<RenderSource> {
    const response = await fetch(sourceUrl);
    if (!response.ok) {
        throw new Error(`Render source answered ${response.status}`);
    }
    return (await response.json()) as RenderSource;
}

/** A geometry evaluator refuses to start before the kernel, which can take longer to load than the source. */
function loadSource(sourceUrl: string): Promise<LoadedSource> {
    let loaded = sources.get(sourceUrl);
    if (loaded === undefined) {
        loaded = (async () => {
            const [source] = await Promise.all([
                fetchSource(sourceUrl),
                loadKernel()
            ]);
            return { source, evaluator: sourceEvaluator(source) };
        })();
        loaded.catch(() => sources.delete(sourceUrl));
        sources.set(sourceUrl, loaded);
    }
    return loaded;
}

async function handle(request: RenderRequest): Promise<RenderReply> {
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

// One render at a time: each holds the kernel's memory, and they would only contend for one thread.
let queue: Promise<void> = Promise.resolve();

self.onmessage = (event: MessageEvent<RenderRequest>) => {
    const request = event.data;
    queue = queue.then(async () => {
        const reply = await handle(request);
        const transfer =
            "files" in reply
                ? [
                      ...new Set(
                          Object.values(reply.files).map((file) => file.buffer)
                      )
                  ]
                : [];
        self.postMessage(reply, transfer);
    });
};
