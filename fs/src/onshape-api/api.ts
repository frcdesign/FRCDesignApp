/**
 * Access to the Onshape REST API, signed with API keys or carrying an OAuth access token. Runs anywhere `fetch` and
 * WebCrypto do: Node, a Worker, or a browser.
 */

/** The Onshape API version used. fs/onshape-api/reference/openapi.json describes the current version. */
export const API_VERSION = 16;

export type HttpMethod = "GET" | "POST" | "DELETE";

const STATUS_PHRASES: Record<number, string> = {
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    307: "Temporary Redirect",
    409: "Conflict",
    429: "Too Many Requests",
    500: "Internal Server Error",
    502: "Bad Gateway",
    503: "Service Unavailable"
};

/** The error thrown by all Onshape API functions. */
export class ApiError extends Error {
    constructor(
        public detail: string,
        public statusCode = 400
    ) {
        super(`${statusCode}: ${detail}`);
        this.name = "ApiError";
    }

    get phrase(): string {
        return STATUS_PHRASES[this.statusCode] ?? "";
    }

    toDict(): Record<string, unknown> {
        return { type: "API_EXCEPTION", message: this.detail, code: this.statusCode };
    }
}

export interface ApiArgs {
    baseUrl?: string;
    logging?: boolean;
    /** null to leave the version out of the url (which isn't the latest version, automatically) */
    version?: number | null;
}

export interface RequestOptions {
    query?: string | Record<string, string | number | boolean>;
    headers?: Record<string, string>;
    /** Send the request without credentials first (see `KeyApi.request`) */
    anonymous?: boolean;
    /** With anonymous, false to throw a refusal rather than send the request again with credentials */
    fallback?: boolean;
    /** Return the response's bytes, unparsed, even when they're JSON (like a .json file in a blob element) */
    raw?: boolean;
}

export type Body = unknown;

/** Reads `API_LOGGING` and `API_BASE_URL` from an environment. */
export function apiBaseArgs(env: Record<string, string | undefined>): ApiArgs {
    const args: ApiArgs = { logging: (env.API_LOGGING ?? "false").toLowerCase() === "true" };
    if (env.API_BASE_URL) args.baseUrl = env.API_BASE_URL;
    return args;
}

/** Generic access to the Onshape REST API; every endpoint function takes one. */
export abstract class Api {
    protected logging: boolean;
    protected baseUrl: string;

    constructor({ baseUrl = "https://cad.onshape.com", logging = false, version = API_VERSION }: ApiArgs = {}) {
        this.logging = logging;
        this.baseUrl = baseUrl + "/api";
        if (version) this.baseUrl += `/v${version}`;
    }

    /**
     * Issues a request to Onshape.
     *
     * @returns The response's bytes when raw; otherwise the response parsed as JSON, or its text when
     * it isn't JSON.
     */
    abstract request(method: HttpMethod, path: string, body: Body, options: RequestOptions): Promise<unknown>;

    get<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
        return this.request("GET", path, "", options) as Promise<T>;
    }

    post<T = any>(path: string, body: Body = "", options: RequestOptions = {}): Promise<T> {
        return this.request("POST", path, body, options) as Promise<T>;
    }

    delete<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
        return this.request("DELETE", path, "", options) as Promise<T>;
    }
}

// Statuses Onshape answers anonymous requests about documents which aren't public or link-shared with
export const ANONYMOUS_REFUSALS = [401, 403, 404];

function documentId(path: string): string | null {
    const match = /\/d\/([0-9a-f]{24})/.exec(path);
    return match ? match[1]! : null;
}

// Headers which carry credentials, so are never logged
const SECRET_HEADERS = ["Authorization", "On-Nonce"];

/** `headers` with those carrying credentials redacted. */
export function loggableHeaders(headers: Record<string, string>): Record<string, string> {
    return Object.fromEntries(
        Object.entries(headers).map(([name, value]) => [name, SECRET_HEADERS.includes(name) ? "<redacted>" : value])
    );
}

/** Headers for a request without credentials. */
export function makeAnonymousHeaders(headers: Record<string, string>): Record<string, string> {
    return {
        "Content-Type": headers["Content-Type"] ?? "application/json",
        "User-Agent": "Onshape App",
        Accept: "application/json",
        ...headers
    };
}

/** Headers signing a request. */
export async function makeHeaders(
    method: HttpMethod,
    headers: Record<string, string>,
    url: string,
    accessKey: string,
    secretKey: string
): Promise<Record<string, string>> {
    const date = makeDate();
    const nonce = makeNonce();
    const contentType = headers["Content-Type"] ?? "application/json";
    const auth = await makeAuthorization(method, url, nonce, date, accessKey, secretKey, contentType);
    return {
        Date: date,
        "On-Nonce": nonce,
        Authorization: auth,
        "Content-Type": contentType,
        "User-Agent": "Onshape App",
        Accept: "application/json",
        ...headers
    };
}

export function makeDate(now = new Date()): string {
    return now.toUTCString();
}

/** A nonce suitable for signing an Onshape request. */
export function makeNonce(): string {
    const chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const random = crypto.getRandomValues(new Uint32Array(24));
    // 24 is arbitrary; just has to be larger than 16
    return Array.from(random, (value) => chars[value % chars.length]).join("");
}

/**
 * The signature portion of the authorization, as described in the docs here:
 * https://onshape-public.github.io/docs/auth/apikeys/#request-signature
 */
export async function makeAuthorization(
    method: HttpMethod,
    url: string,
    nonce: string,
    date: string,
    accessKey: string,
    secretKey: string,
    contentType: string
): Promise<string> {
    const parsed = new URL(url);
    const stringToSign = ([method, nonce, date, contentType, parsed.pathname, parsed.search.replace(/^\?/, "")].join(
        "\n"
    ) + "\n").toLowerCase();
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secretKey),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(stringToSign)));
    let binary = "";
    for (const byte of signature) binary += String.fromCharCode(byte);
    return `On ${accessKey}:HmacSHA256:${btoa(binary)}`;
}

function encodeQuery(query: RequestOptions["query"]): string {
    if (query === undefined) return "";
    if (typeof query === "string") return query;
    // As Python's urlencode writes booleans: True and False
    return new URLSearchParams(
        Object.entries(query).map(([name, value]) => [
            name,
            typeof value === "boolean" ? (value ? "True" : "False") : String(value)
        ])
    ).toString();
}

/** The Onshape API, with API keys. */
export class KeyApi extends Api {
    private accessKey: string;
    private secretKey: string;
    private anonymous: boolean;
    // Documents anonymous requests were refused for (see `request`)
    private privateDocuments = new Set<string | null>();

    /**
     * @param anonymous false to sign every request, even those endpoints ask to try without
     *   credentials first. For keys whose documents aren't public (an Onshape Enterprise's), where
     *   anonymous requests are only refused.
     */
    constructor(accessKey: string, secretKey: string, anonymous = true, args: ApiArgs = {}) {
        super(args);
        this.accessKey = accessKey;
        this.secretKey = secretKey;
        this.anonymous = anonymous;
        if (this.logging) console.info("Onshape instance created");
    }

    /**
     * Onshape answers some requests about documents anyone with the link can open (public or
     * link-shared) anonymously, and those don't count against the API limits of the credentials'
     * owner. With `anonymous`, a request is tried without credentials first; if the document turns out
     * not to be open, it's made again with credentials, and later anonymous requests about it skip
     * straight to that.
     */
    async request(method: HttpMethod, path: string, body: Body, options: RequestOptions = {}): Promise<unknown> {
        const { anonymous = false, fallback = true } = options;
        const id = documentId(path);
        if (anonymous && !fallback) {
            // Only anonymously, even for a document refused before or keys which sign everything
            return this.send(method, path, body, options, false);
        }
        if (anonymous && this.anonymous && !this.privateDocuments.has(id)) {
            try {
                return await this.send(method, path, body, options, false);
            } catch (error) {
                if (!(error instanceof ApiError) || !ANONYMOUS_REFUSALS.includes(error.statusCode)) throw error;
                // Not public; retry with credentials, and skip the anonymous attempt from now on
                this.privateDocuments.add(id);
                if (this.logging) console.info("anonymous request refused; retrying with credentials");
            }
        }
        return this.send(method, path, body, options, true);
    }

    protected credentialHeaders(method: HttpMethod, headers: Record<string, string>, url: string): Promise<Record<string, string>> {
        return makeHeaders(method, headers, url, this.accessKey, this.secretKey);
    }

    private async send(
        method: HttpMethod,
        path: string,
        body: Body,
        options: RequestOptions,
        signed: boolean
    ): Promise<unknown> {
        const url = this.baseUrl + path + "?" + encodeQuery(options.query);
        const payload =
            typeof body === "string" || body instanceof Uint8Array ? body : JSON.stringify(body);
        const headers = signed
            ? await this.credentialHeaders(method, options.headers ?? {}, url)
            : makeAnonymousHeaders(options.headers ?? {});
        if (this.logging) {
            console.info((signed ? "request url: " : "anonymous request url: ") + url);
            console.info("request headers: " + JSON.stringify(loggableHeaders(headers)));
        }
        const response = await fetch(url, {
            method,
            headers,
            body: method === "GET" || payload === "" ? undefined : (payload as BodyInit),
            redirect: "manual"
        });
        if (!response.ok) {
            const text = await response.text();
            if (this.logging) console.error("request failed, details: " + text);
            throw new ApiError(text, response.status);
        }
        if (options.raw) return new Uint8Array(await response.arrayBuffer());
        const text = await response.text();
        if (this.logging) console.info(text ? "request succeeded, details: " + text : "request succeeded");
        try {
            return JSON.parse(text);
        } catch {
            return text;
        }
    }
}

/**
 * The Onshape API with an OAuth access token rather than keys, as CI gets one: the owner's, through the app's OAuth
 * client, whose calls don't count toward the annual API limits. Requests are tried anonymously first, as with keys.
 */
export class TokenApi extends KeyApi {
    constructor(
        private accessToken: string,
        args: ApiArgs = {}
    ) {
        super("", "", true, args);
    }

    protected override credentialHeaders(
        _method: HttpMethod,
        headers: Record<string, string>
    ): Promise<Record<string, string>> {
        return Promise.resolve({ ...makeAnonymousHeaders(headers), Authorization: `Bearer ${this.accessToken}` });
    }
}

/** Where CI puts the access token it got from staging (see TokenApi). */
export const ACCESS_TOKEN_VARIABLE = "ONSHAPE_ACCESS_TOKEN";

/**
 * A KeyApi with the credentials in an environment (and `.env`, which the CLI loads): `API_ACCESS_KEY`
 * and `API_SECRET_KEY`, or `<prefix>_API_ACCESS_KEY` and `<prefix>_API_SECRET_KEY`. Without a prefix,
 * `ONSHAPE_ACCESS_TOKEN` goes before the keys, as a TokenApi.
 *
 * @param baseUrl The Onshape the keys are for (an Enterprise's own domain), over API_BASE_URL.
 * @param anonymous false to sign every request, never trying one without credentials.
 */
export function makeKeyApi(
    env: Record<string, string | undefined>,
    { prefix = "", baseUrl = null, anonymous = true }: { prefix?: string; baseUrl?: string | null; anonymous?: boolean } = {}
): KeyApi {
    const args = apiBaseArgs(env);
    if (baseUrl) args.baseUrl = baseUrl;
    // The usual credentials only: a document with keys of its own is reached with them
    const token = env[ACCESS_TOKEN_VARIABLE];
    if (!prefix && token) return new TokenApi(token, args);
    const names = ["API_ACCESS_KEY", "API_SECRET_KEY"].map((name) => (prefix ? `${prefix}_${name}` : name));
    const accessKey = env[names[0]!];
    const secretKey = env[names[1]!];
    if (!accessKey || !secretKey) {
        throw new KeyError(`${names[0]} and ${names[1]} must be set, either in the environment or in a .env file`);
    }
    return new KeyApi(accessKey, secretKey, anonymous, args);
}

export class KeyError extends Error {}
