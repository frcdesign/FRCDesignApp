/// <reference lib="webworker" />
/**
 * Renders generated parts off the main thread with the renderer `fs render` uses. brepkit, its solid modeler (14 MB
 * of WebAssembly), loads on the first request.
 */
import {
    type RenderSource,
    sourceEvaluator
} from "../../../../fs/src/cli/render-part.ts";
import { loadKernel } from "./load-kernel";
import { type LoadedSource, serveRenders } from "./serve-renders";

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

serveRenders(loadSource);
