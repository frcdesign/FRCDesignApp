/**
 * A Preview's buckets, reading staging's for what they lack. Its D1 starts as
 * a copy of staging's, so the thumbnails, search indexes and render sources
 * that copy names are staging's. See docs/architecture/environments.md.
 */
import type { AppBindings } from "./context";

/** Reads `own`, then `fallback` for a key `own` lacks; every write, delete and list is `own`'s. */
export function readThrough(own: R2Bucket, fallback: R2Bucket): R2Bucket {
    const get = async (key: string, options?: R2GetOptions) =>
        (await own.get(key, options)) ?? fallback.get(key, options);
    return {
        head: async (key: string) =>
            (await own.head(key)) ?? fallback.head(key),
        get,
        put: own.put.bind(own),
        createMultipartUpload: own.createMultipartUpload.bind(own),
        resumeMultipartUpload: own.resumeMultipartUpload.bind(own),
        delete: own.delete.bind(own),
        list: own.list.bind(own)
    };
}

/** In a Preview, `BLOB` and `PARTS` read through to staging's; as they are anywhere else. */
export function withStagingReads(env: AppBindings): AppBindings {
    if (env.ENVIRONMENT !== "preview") return env;
    return {
        ...env,
        BLOB: env.STAGING_BLOB
            ? readThrough(env.BLOB, env.STAGING_BLOB)
            : env.BLOB,
        PARTS: env.STAGING_PARTS
            ? readThrough(env.PARTS, env.STAGING_PARTS)
            : env.PARTS
    };
}
