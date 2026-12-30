import type { AppContext } from "./context";

/** A build's file is named by its hash, so what is found under a name never changes. */
const IMMUTABLE = "public, max-age=31536000, immutable";

/**
 * A file this deploy lacks is a 404 nothing keeps: the SPA fallback would answer
 * with `index.html`, which the edge and the browser then cache as the chunk.
 */
export async function serveAsset(c: AppContext): Promise<Response> {
    const found = await c.env.ASSETS.fetch(c.req.raw);
    const isFallback =
        found.status === 200 &&
        (found.headers.get("Content-Type") ?? "").startsWith("text/html");
    if (isFallback) {
        return new Response("Not found", {
            status: 404,
            headers: { "Cache-Control": "no-store" }
        });
    }
    const response = new Response(found.body, found);
    if (response.ok) {
        response.headers.set("Cache-Control", IMMUTABLE);
    }
    return response;
}

export function fetchAsset(c: AppContext, path: string): Promise<Response> {
    return c.env.ASSETS.fetch(new URL(path, c.req.url));
}

/** Nothing for one this build lacks, whose fallback answers with `index.html`. */
export async function readJsonAsset<T>(
    c: AppContext,
    path: string
): Promise<T | undefined> {
    const found = await fetchAsset(c, path);
    const isJson = found.headers
        .get("Content-Type")
        ?.startsWith("application/json");
    return found.ok && isJson ? found.json<T>() : undefined;
}
