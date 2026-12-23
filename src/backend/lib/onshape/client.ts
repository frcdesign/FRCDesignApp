import { HttpStatus } from "http-status-ts";
import {
    createSearchParams,
    toQueryString,
    type QueryOptions,
    type PostOptions
} from "../query-params";

// The same in every environment.
export const ONSHAPE_API_BASE_PATH = "https://cad.onshape.com";
export const ONSHAPE_API_VERSION = 17;

function getBaseUrl(version = ONSHAPE_API_VERSION): string {
    return `${ONSHAPE_API_BASE_PATH}/api/v${version}`;
}

export function onshapeUrl(
    path: string,
    options?: Pick<SendOptions, "version" | "query">
): string {
    return `${getBaseUrl(options?.version)}${path}?${toQueryString(options?.query)}`;
}

export interface SendOptions extends QueryOptions {
    /** The API version to call; the app's own by default. */
    version?: number;
    body?: unknown;
}

export class OnshapeApiError extends Error {
    constructor(
        message: string,
        public readonly status: number
    ) {
        super(message);
        this.name = "OnshapeApiError";
    }
}

/** Fallback wait when a 429 response omits (or malforms) the Retry-After header. */
const DEFAULT_RETRY_AFTER_SECONDS = 60;

/** Well under a workflow step's ten minutes, so the step can still retry. */
const REQUEST_TIMEOUT_MS = 60_000;

/** Onshape gave no answer in time; it may still be doing the work. */
export class OnshapeTimeoutError extends Error {
    constructor(timeoutMs: number) {
        super(
            `Onshape request timed out: no answer after ${timeoutMs / 1000} s`
        );
        this.name = "OnshapeTimeoutError";
    }
}

/** Which Onshape call was limited, and the limit headers exactly as it sent them. */
export interface RateLimitDetail {
    method: string;
    path: string;
    retryAfterHeader?: string;
    /** `x-rate-limit-remaining`, the only count Onshape sends. */
    remaining?: string;
}

/** A document, workspace, version, microversion or element, and its id. */
const PATH_ID = /\/([dwvme])\/[^/]+/g;

/** Words, and a thumbnail's size; any other segment of a path is an id. */
const PATH_WORD = /^(?:[a-z]*|\d+x\d+)$/;

/** Ids as `:id`, so the same endpoint groups together, and nothing kept of a call names a document. */
export function endpointOf(path: string): string {
    return path
        .replace(PATH_ID, "/$1/:id")
        .split("/")
        .map((segment) => (PATH_WORD.test(segment) ? segment : ":id"))
        .join("/");
}

function describeLimit(detail: RateLimitDetail): string {
    const retryAfter =
        detail.retryAfterHeader === undefined
            ? "no Retry-After"
            : `Retry-After ${detail.retryAfterHeader}`;
    const remaining =
        detail.remaining === undefined
            ? "no x-rate-limit-remaining"
            : `x-rate-limit-remaining ${detail.remaining}`;
    return ` on ${detail.method} ${detail.path}, ${retryAfter}, ${remaining}`;
}

/**
 * The wait and the call are also in the message, since that's all that survives
 * Workflows rebuilding the error; `readRetryAfterSeconds` in `failures.ts` reads it back.
 */
export class OnshapeRateLimitError extends OnshapeApiError {
    constructor(
        text: string,
        public readonly retryAfterSeconds: number,
        detail?: RateLimitDetail
    ) {
        super(
            `Onshape API error 429 (retry after ${retryAfterSeconds}s)${detail ? describeLimit(detail) : ""}: ${text}`,
            HttpStatus.TOO_MANY_REQUESTS
        );
        this.name = "OnshapeRateLimitError";
    }
}

/** A call as `OnshapeApi` makes it, for an emulator to answer. */
export interface OnshapeCall {
    method: string;
    path: string;
    query: URLSearchParams;
    body?: unknown;
}

/** Answers calls in Onshape's place: `EmulatedOnshape` (`emulated/emulated-onshape.ts`). */
export interface OnshapeEmulator {
    /** Undefined for a call it leaves to Onshape. */
    answer(call: OnshapeCall): Response | undefined;
}

let emulator: OnshapeEmulator | undefined;

/** Set once, by the Worker's entry, outside production; unset, every call goes to Onshape. */
export function setOnshapeEmulator(value: OnshapeEmulator | undefined): void {
    emulator = value;
}

function answerEmulated(
    method: string,
    path: string,
    options: QueryOptions | undefined,
    body: unknown
): Response | undefined {
    return emulator?.answer({
        method,
        path,
        query: createSearchParams(options?.query),
        body
    });
}

/** One HTTP request Onshape was sent; a call retried after a 401 is two. */
export interface OnshapeRequest {
    method: string;
    /** Ids as `:id`; see {@link endpointOf}. */
    endpoint: string;
    /** The response's status, or `timeout` or `failed` when none came. */
    status: string;
    /** Until Onshape's response began. */
    durationMs: number;
}

type OnshapeObserver = (request: OnshapeRequest) => void;

let observer: OnshapeObserver | undefined;

/** Set once, by the Worker's entry: told of every request that reaches Onshape. It must not throw. */
export function setOnshapeObserver(value: OnshapeObserver | undefined): void {
    observer = value;
}

/** What `AbortSignal.timeout` aborts with; a caller's own signal aborts as `AbortError`. */
function isTimeout(error: unknown): boolean {
    return error instanceof Error && error.name === "TimeoutError";
}

/** The one place a request leaves for Onshape. */
async function fetchOnshape(url: string, init: RequestInit): Promise<Response> {
    const startedAt = Date.now();
    const observe = (status: string) =>
        observer?.({
            method: init.method ?? "GET",
            endpoint: endpointOf(
                new URL(url).pathname.replace(/^\/api\/v\d+/, "")
            ),
            status,
            durationMs: Date.now() - startedAt
        });
    try {
        const response = await fetch(url, init);
        observe(String(response.status));
        return response;
    } catch (error) {
        observe(isTimeout(error) ? "timeout" : "failed");
        throw error;
    }
}

export abstract class OnshapeApi {
    protected readonly _baseUrl = getBaseUrl();

    protected abstract _request(
        method: string,
        url: string,
        init: RequestInit
    ): Promise<Response>;

    /**
     * Onshape's responses are not typed, so the caller says what it expects
     * rather than an `any` spreading out of every call. One that says nothing
     * gets `unknown`, which the compiler makes it narrow before reading.
     */
    async get<T = unknown>(path: string, options?: QueryOptions): Promise<T> {
        const res = await this._call("GET", path, options);
        return res.json();
    }

    async getRaw(path: string, options?: QueryOptions): Promise<Response> {
        return this._call("GET", path, options);
    }

    // Any media type: under `image/*`, a thumbnail still rendering seems to come
    // back 406 instead of 404, since its JSON error can't be sent as an image.
    async getImage(path: string, options?: QueryOptions): Promise<ArrayBuffer> {
        const res = await this._call("GET", path, {
            ...options,
            accept: "*/*"
        });
        return res.arrayBuffer();
    }

    /** See {@link OnshapeApi.get} for what the type parameter claims. */
    async post<T = unknown>(path: string, options?: PostOptions): Promise<T> {
        const res = await this._call("POST", path, options, options?.body);
        return res.json();
    }

    async postNone(path: string, options?: PostOptions): Promise<void> {
        await this._call("POST", path, options, options?.body);
    }

    /** See {@link OnshapeApi.get} for what the type parameter claims. */
    async delete<T = unknown>(
        path: string,
        options?: QueryOptions
    ): Promise<T> {
        const res = await this._call("DELETE", path, options);
        return res.json();
    }

    async deleteNone(path: string, options?: QueryOptions): Promise<void> {
        await this._call("DELETE", path, options);
    }

    /** Onshape's response whatever its status, for probing Onshape rather than using it. */
    async send(
        method: string,
        path: string,
        options?: SendOptions
    ): Promise<Response> {
        const emulated = answerEmulated(method, path, options, options?.body);
        if (emulated) return emulated;
        return this._request(method, onshapeUrl(path, options), {
            body:
                options?.body !== undefined
                    ? JSON.stringify(options.body)
                    : undefined,
            signal: options?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS)
        });
    }

    private async _call(
        method: string,
        path: string,
        options?: QueryOptions,
        body?: unknown
    ): Promise<Response> {
        const res =
            answerEmulated(method, path, options, body) ??
            (await this._fetch(method, path, options, body));

        if (!res.ok) {
            const text = await res.text();
            if (res.status === HttpStatus.TOO_MANY_REQUESTS) {
                const retryAfterHeader =
                    res.headers.get("Retry-After") ?? undefined;
                const remaining =
                    res.headers.get("x-rate-limit-remaining") ?? undefined;
                const retryAfter = parseInt(retryAfterHeader ?? "", 10);
                // Fields, so Workers Logs can group and chart every 429, workflow or route.
                console.warn(`Onshape 429 on ${method} ${endpointOf(path)}`, {
                    onshapeMethod: method,
                    onshapeEndpoint: endpointOf(path),
                    retryAfterHeader,
                    rateLimitRemaining: remaining
                });
                throw new OnshapeRateLimitError(
                    text,
                    Number.isFinite(retryAfter)
                        ? retryAfter
                        : DEFAULT_RETRY_AFTER_SECONDS,
                    { method, path, retryAfterHeader, remaining }
                );
            }
            throw new OnshapeApiError(
                `Onshape API error ${res.status}: ${text}`,
                res.status
            );
        }
        return res;
    }

    private async _fetch(
        method: string,
        path: string,
        options?: QueryOptions,
        body?: unknown
    ): Promise<Response> {
        const url = `${this._baseUrl}${path}?${toQueryString(options?.query)}`;
        const timeoutMs = options?.timeoutMs ?? REQUEST_TIMEOUT_MS;
        const headers = options?.accept
            ? new Headers({ Accept: options.accept })
            : undefined;
        try {
            return await this._request(method, url, {
                body: body !== undefined ? JSON.stringify(body) : undefined,
                signal: options?.signal ?? AbortSignal.timeout(timeoutMs),
                headers
            });
        } catch (error) {
            if (isTimeout(error)) {
                throw new OnshapeTimeoutError(timeoutMs);
            }
            throw error;
        }
    }
}

export class OAuthApi extends OnshapeApi {
    private _accessToken: string;
    private readonly _refreshCallback: () => Promise<string>;

    constructor(accessToken: string, refreshCallback: () => Promise<string>) {
        super();
        this._accessToken = accessToken;
        this._refreshCallback = refreshCallback;
    }

    protected async _request(
        method: string,
        url: string,
        init: RequestInit
    ): Promise<Response> {
        const res = await fetchOnshape(url, {
            ...init,
            method,
            headers: this._makeHeaders(init.headers)
        });
        if (res.status === HttpStatus.UNAUTHORIZED) {
            this._accessToken = await this._refreshCallback();
            return fetchOnshape(url, {
                ...init,
                method,
                headers: this._makeHeaders(init.headers)
            });
        }
        return res;
    }

    private _makeHeaders(overrides?: HeadersInit): Headers {
        const headers = new Headers({
            Authorization: `Bearer ${this._accessToken}`,
            "Content-Type": "application/json",
            Accept: "application/json"
        });
        if (overrides)
            new Headers(overrides).forEach((v, k) => headers.set(k, v));
        return headers;
    }
}

/**
 * Signs with an API key pair, for scripts. Onshape verifies an HMAC over the
 * request, so the signed headers have to be the ones sent.
 */
export class ApiKeyApi extends OnshapeApi {
    constructor(
        private readonly _accessKey: string,
        private readonly _secretKey: string
    ) {
        super();
    }

    protected async _request(
        method: string,
        url: string,
        init: RequestInit
    ): Promise<Response> {
        return fetchOnshape(url, {
            ...init,
            method,
            headers: await this._makeHeaders(method, url, init.headers)
        });
    }

    private async _makeHeaders(
        method: string,
        url: string,
        overrides?: HeadersInit
    ): Promise<Headers> {
        const date = new Date().toUTCString();
        const nonce = makeNonce();
        const contentType = "application/json";
        const { pathname, search } = new URL(url);

        // Lowercased, as Onshape signs the folded form. Untested against a live key.
        const signature = await sign(
            this._secretKey,
            [
                method,
                nonce,
                date,
                contentType,
                pathname,
                search.replace(/^\?/, ""),
                ""
            ]
                .join("\n")
                .toLowerCase()
        );

        const headers = new Headers({
            Authorization: `On ${this._accessKey}:HmacSHA256:${signature}`,
            Date: date,
            "On-Nonce": nonce,
            "Content-Type": contentType,
            Accept: "application/json"
        });
        // Only `Accept` is ever overridden, and it is not part of the signature.
        if (overrides)
            new Headers(overrides).forEach((v, k) => headers.set(k, v));
        return headers;
    }
}

/** Alphanumeric and unique per request, which is all Onshape asks of it. */
function makeNonce(): string {
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    const bytes = crypto.getRandomValues(new Uint8Array(25));
    return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join(
        ""
    );
}

async function sign(secretKey: string, payload: string): Promise<string> {
    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(secretKey),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const signature = await crypto.subtle.sign(
        "HMAC",
        key,
        new TextEncoder().encode(payload)
    );
    return btoa(String.fromCharCode(...new Uint8Array(signature)));
}
