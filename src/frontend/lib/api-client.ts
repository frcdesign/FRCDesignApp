import {
    createSearchParams,
    type URLSearchParamsInit,
    type QueryOptions,
    type PostOptions
} from "@backend/lib/query-params";
import { fromApiErrorBody, ImageLoadError } from "./errors";
import { HttpStatus } from "http-status-ts";
import { EMULATION_HEADER } from "@backend/lib/onshape/emulated/ids";
import { isEmulatingOnshape } from "./onshape-params";

/** What every call sends, beside its own. */
export function baseHeaders(): Record<string, string> {
    return isEmulatingOnshape() ? { [EMULATION_HEADER]: "1" } : {};
}

/** While developing, each load is a build of its own, as the answers' code changes with no deploy. */
const BUILD_ID = import.meta.env.DEV
    ? `dev-${Date.now()}`
    : (import.meta.env.VITE_BUILD_ID ?? "dev");

function getUrl(
    path: string,
    query?: URLSearchParamsInit,
    cacheId?: string | number
): string {
    const searchParams = createSearchParams(query);
    if (cacheId !== undefined) {
        // A cached answer is immutable for a year, so a deploy that changes a
        // response's shape must not be handed the last deploy's.
        searchParams.append("v", `${BUILD_ID}.${cacheId}`);
    }
    return "/api" + path + `?${searchParams}`;
}

export async function apiPost<T>(
    path: string,
    options?: PostOptions
): Promise<T> {
    const response = await fetch(getUrl(path, options?.query), {
        method: "POST",
        headers: { ...baseHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(options?.body ?? {}),
        signal: options?.signal
    });
    return handleResponse<T>(response, "POST", path);
}

/** {@link apiPost} for a PUT. */
export async function apiPut<T>(
    path: string,
    options?: PostOptions
): Promise<T> {
    const response = await fetch(getUrl(path, options?.query), {
        method: "PUT",
        headers: { ...baseHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(options?.body ?? {}),
        signal: options?.signal
    });
    return handleResponse<T>(response, "PUT", path);
}

/** {@link apiPost} for a file, sent as it is. */
export async function apiPostFile<T>(
    path: string,
    file: Blob,
    options?: QueryOptions
): Promise<T> {
    const response = await fetch(getUrl(path, options?.query), {
        method: "POST",
        headers: { ...baseHeaders(), "Content-Type": file.type },
        body: file,
        signal: options?.signal
    });
    return handleResponse<T>(response, "POST", path);
}

/** {@link apiPostFile} for a PUT. */
export async function apiPutFile(
    path: string,
    file: Blob,
    options?: QueryOptions
): Promise<void> {
    const response = await fetch(getUrl(path, options?.query), {
        method: "PUT",
        headers: {
            ...baseHeaders(),
            "Content-Type": "application/octet-stream"
        },
        body: file,
        signal: options?.signal
    });
    await handleResponse(response, "PUT", path);
}

/** {@link apiPut} for plain text. */
export async function apiPutText(path: string, text: string): Promise<void> {
    const response = await fetch(getUrl(path), {
        method: "PUT",
        headers: { ...baseHeaders(), "Content-Type": "text/plain" },
        body: text
    });
    await handleResponse(response, "PUT", path);
}

interface QueryOptionsWithCacheId extends QueryOptions {
    cacheId?: string | number;
}

/** {@link apiPost} for a GET. */
export async function apiGet<T>(
    path: string,
    options?: QueryOptionsWithCacheId
): Promise<T> {
    const response = await fetch(
        getUrl(path, options?.query, options?.cacheId),
        {
            headers: baseHeaders(),
            signal: options?.signal
        }
    );
    return handleResponse<T>(response, "GET", path);
}

/** {@link apiGet} for a gzipped file, whose url names its bytes, so a deploy never changes them. */
export async function apiGetGzipped(
    path: string,
    options?: QueryOptions
): Promise<ArrayBuffer> {
    const response = await fetch(getUrl(path, options?.query), {
        headers: baseHeaders(),
        signal: options?.signal
    });
    if (!response.ok || !response.body) {
        return handleResponse(response, "GET", path);
    }
    const unzipped = response.body.pipeThrough(new DecompressionStream("gzip"));
    return new Response(unzipped).arrayBuffer();
}

export async function apiGetText(
    path: string,
    options?: QueryOptionsWithCacheId
): Promise<string | null> {
    const response = await fetch(
        getUrl(path, options?.query, options?.cacheId),
        { headers: baseHeaders(), signal: options?.signal }
    );
    if (response.status === HttpStatus.NOT_FOUND) {
        return null;
    }
    if (!response.ok) {
        throw new Error("Network response failed.");
    }
    return await response.text();
}

/**
 * Fetched to warm the cache and surface failures; returns the url, since a
 * blob url has no safe moment to revoke. The status rides the rejection so a
 * render's 404 can be told from a refusal.
 */
export async function loadImage(
    url: string,
    signal?: AbortSignal
): Promise<string> {
    const response = await fetch(url, { headers: baseHeaders(), signal });
    if (!response.ok) {
        throw new ImageLoadError(response.status);
    }
    return url;
}

/** {@link apiPost} for a DELETE. */
export async function apiDelete<T>(
    path: string,
    options?: QueryOptions
): Promise<T> {
    const response = await fetch(getUrl(path, options?.query), {
        method: "DELETE",
        headers: baseHeaders(),
        signal: options?.signal
    });
    return handleResponse<T>(response, "DELETE", path);
}

/** Asserted, not parsed: the backend owns the contract. */
async function handleResponse<T>(
    response: Response,
    method: string,
    path: string
): Promise<T> {
    const json: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
        throw fromApiErrorBody(json, {
            method,
            path: "/api" + path,
            status: response.status
        });
    }
    return json as T;
}
