import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import { internalError } from "../../lib/api-error";
import { CachePolicy, immutableCacheControl } from "../../lib/cache";
import type { AppContext } from "../../lib/context";
import { getRequiredParam } from "../teams/guards";
import { namedExample, openExampleFile } from "./examples";
import { filesOf } from "./contract";
import { filesId, designFileKey } from "./files";
import { requireDesign } from "./guards";
import { isUsed } from "./versions";

/** What's published now, or for its team any version's. Never read here: the bytes are whoever published it's. */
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

/** A scene, a report, or a file it's designed in. */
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
    const { design, access } = await requireDesign(c);
    const from = filesId(design);
    const isServed =
        filesOf(design.manifest).has(hash) ||
        (access.isMember && (await isUsed(getDb(c.env.DB), from, hash)));
    if (!isServed) return undefined;
    return (await c.env.BLOB.get(designFileKey(from, hash)))?.body;
}
