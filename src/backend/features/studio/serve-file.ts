import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import { CachePolicy, immutableCacheControl } from "../../lib/cache";
import type { AppContext } from "../../lib/context";
import { getRequiredParam } from "../teams/guards";
import { namedExample, openExampleFile } from "./examples";
import { filesOf, studioFileKey } from "./files";
import { requireStudio } from "./guards";

/** Only what's published now, and never read here: the bytes are whoever published it's. */
export async function serveFile(
    c: AppContext,
    headers: Record<string, string>
): Promise<Response> {
    const body = await openFile(c, getRequiredParam(c, "hash"));
    if (!body) {
        throw internalError("No such file", HttpStatus.NOT_FOUND);
    }
    return new Response(body, {
        // The bytes are already compressed
        encodeBody: "manual",
        headers: {
            ...headers,
            "Cache-Control": immutableCacheControl(CachePolicy.PRIVATE_CACHE),
            "X-Content-Type-Options": "nosniff"
        }
    });
}

/** A scene or a report. */
export function serveJson(c: AppContext): Promise<Response> {
    return serveFile(c, {
        "Content-Type": "application/json",
        "Content-Encoding": "gzip"
    });
}

async function openFile(
    c: AppContext,
    hash: string
): Promise<ReadableStream | undefined> {
    const example = await namedExample(c);
    if (example) return openExampleFile(c, example, hash);
    const { studio } = await requireStudio(c);
    if (!filesOf(studio.manifest).has(hash)) return undefined;
    return (await c.env.BLOB.get(studioFileKey(studio.id, hash)))?.body;
}
