/// <reference lib="webworker" />
/** `render-worker.ts` for a page with no server: its first message holds the kernel and every set's source. */
import type { PreviewData } from "../../../fs/src/cli/app-preview-data.ts";
import { sourceEvaluator } from "../../../fs/src/cli/render-part.ts";
import {
    type LoadedSource,
    serveRenders
} from "../features/generated-parts/serve-renders";
import { startKernel } from "../features/generated-parts/start-kernel";

declare const self: DedicatedWorkerGlobalScope;

export interface PreviewWorkerStart {
    sources: PreviewData["sources"];
    files: PreviewData["files"];
    kernel: Uint8Array<ArrayBuffer>;
}

self.onmessage = (event: MessageEvent<PreviewWorkerStart>) => {
    const { sources, files, kernel } = event.data;
    const kernelStarted = startKernel((imports) =>
        WebAssembly.instantiate(kernel, imports)
    );
    const loaded = new Map<string, LoadedSource>();
    serveRenders(async (set) => {
        await kernelStarted;
        let entry = loaded.get(set);
        if (entry === undefined) {
            const source = { ...sources[set], files };
            entry = { source, evaluator: sourceEvaluator(source) };
            loaded.set(set, entry);
        }
        return entry;
    });
};
