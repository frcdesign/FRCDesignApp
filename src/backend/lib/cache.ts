import { type MiddlewareHandler } from "hono";
import { isTeamLibraryId } from "../features/library/library-id";
import { getLibraryParam } from "./route-params";
import { internalError } from "./api-error";
import { HttpStatus } from "http-status-ts";
import { type AppContextEnv } from "./context";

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

/** Public for a built-in library; a team's is only its members' to keep. */
export function libraryCacheMiddleware(): MiddlewareHandler<AppContextEnv> {
    const publicCache = cacheMiddleware(CachePolicy.PUBLIC_CACHE);
    const privateCache = cacheMiddleware(CachePolicy.PRIVATE_CACHE);
    return (c, next) =>
        isTeamLibraryId(getLibraryParam(c))
            ? privateCache(c, next)
            : publicCache(c, next);
}
