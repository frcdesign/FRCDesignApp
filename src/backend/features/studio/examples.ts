/** The example robots, which `scripts/studio-examples.ts` puts among the app's static files. */
import type { AppContext } from "../../lib/context";
import {
    exampleFilePath,
    EXAMPLES_PATH,
    type StudioExample,
    type StudioOut,
    type StudioSummary
} from "./contract";
import { filesOf } from "./files";
import { publishedOf } from "./store";

/** None in a build made without them, whose fallback answers with `index.html`. */
export async function getExamples(c: AppContext): Promise<StudioExample[]> {
    const found = await fetchAsset(c, EXAMPLES_PATH);
    const isJson = found.headers
        .get("Content-Type")
        ?.startsWith("application/json");
    return found.ok && isJson ? found.json() : [];
}

export async function getExample(
    c: AppContext,
    id: string
): Promise<StudioExample | undefined> {
    return (await getExamples(c)).find((example) => example.id === id);
}

export function toExampleSummary(example: StudioExample): StudioSummary {
    const { id, name, manifest } = example;
    return { id, name, isPublic: true, published: publishedOf(manifest) };
}

export function toExampleOut(example: StudioExample): StudioOut {
    return {
        ...toExampleSummary(example),
        documents: example.manifest.documents
    };
}

export async function openExampleFile(
    c: AppContext,
    example: StudioExample,
    hash: string
): Promise<ReadableStream | undefined> {
    if (!filesOf(example.manifest).has(hash)) return undefined;
    const found = await fetchAsset(c, exampleFilePath(hash));
    return found.ok ? (found.body ?? undefined) : undefined;
}

function fetchAsset(c: AppContext, path: string): Promise<Response> {
    return c.env.ASSETS.fetch(new URL(path, c.req.url));
}
