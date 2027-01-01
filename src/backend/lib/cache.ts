import { type MiddlewareHandler } from "hono";
import { internalError } from "./api-error";
import { HttpStatus } from "http-status-ts";
import { type AppContext, type AppContextEnv } from "./context";

/** A year — a versioned url's content never changes, only its version does. */
const IMMUTABLE_CACHE_TTL = 365 * 24 * 3600;

const NO_STORE = "private, no-store";

export enum CachePolicy {
    /** Never stored, anywhere. */
    NO_CACHE = "no-cache",
    /** Immutable, but kept out of shared caches. */
    PRIVATE_CACHE = "private",
    /** Immutable and the same for every caller. */
    PUBLIC_CACHE = "public"
}

export function immutableCacheControl(
    policy: CachePolicy.PRIVATE_CACHE | CachePolicy.PUBLIC_CACHE
): string {
    return `${policy}, max-age=${IMMUTABLE_CACHE_TTL}, immutable`;
}

/** What a policy says, as the header says it. */
function cacheControl(policy: CachePolicy): string {
    return policy === CachePolicy.NO_CACHE
        ? NO_STORE
        : immutableCacheControl(policy);
}

/** For a route whose answers differ in cacheability; otherwise use {@link cacheMiddleware}. */
export function setCache(response: Response, policy: CachePolicy): Response {
    response.headers.set("Cache-Control", cacheControl(policy));
    return response;
}

/** Workers Caching keeps an answer that says nothing of caching for two hours. */
export const uncachedUnlessSaid: MiddlewareHandler<AppContextEnv> = async (
    c,
    next
) => {
    await next();
    const isUpgrade = c.res.status === HttpStatus.SWITCHING_PROTOCOLS;
    if (!isUpgrade && !c.res.headers.has("Cache-Control")) {
        c.header("Cache-Control", NO_STORE);
    }
};

/** Declares how a route's response may be cached, and enforces what that takes. */
export function cacheMiddleware(
    policy: CachePolicy = CachePolicy.NO_CACHE
): MiddlewareHandler<AppContextEnv> {
    if (policy === CachePolicy.NO_CACHE) {
        return async (c, next) => {
            await next();
            c.header("Cache-Control", NO_STORE);
        };
    }

    return async (c, next) => {
        // Unpinned, the next version would be unreachable behind the cache.
        if (!c.req.query("v")) {
            throw internalError(
                "Missing cache version",
                HttpStatus.BAD_REQUEST
            );
        }
        await next();
        // A miss must stay retryable, so only store what succeeded.
        if (!c.res.ok) {
            c.header("Cache-Control", NO_STORE);
            return;
        }
        c.header("Cache-Control", cacheControl(policy));
    };
}

/**
 * For what changes at any time: kept for good, but only where the url's version is the one the server has as it starts
 * to answer. So nothing is kept under a version that's over, that's yet to come, or that's another caller's. A route
 * that says otherwise in its answer is left as it is.
 */
export function keepWhileCurrent(
    policy: CachePolicy.PRIVATE_CACHE | CachePolicy.PUBLIC_CACHE,
    /** Raised after any change to what the route reads, or with it, and never before. */
    getVersion: (c: AppContext) => Promise<string>
): MiddlewareHandler<AppContextEnv> {
    return async (c, next) => {
        // The build comes first, and has no dot
        const asked = /^[^.]*\.(.+)$/.exec(c.req.query("v") ?? "")?.[1];
        const isCurrent =
            asked !== undefined && asked === (await getVersion(c));
        await next();
        if (c.res.headers.has("Cache-Control")) return;
        c.header(
            "Cache-Control",
            isCurrent && c.res.ok ? cacheControl(policy) : NO_STORE
        );
    };
}
