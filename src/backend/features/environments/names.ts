/**
 * What each non-production environment's Worker and resources are called, and
 * which origins are ours. A leaf: the deploy scripts and the frontend import it.
 */

/** The Worker every environment is a copy of. */
export const WORKER_NAME = "frc-design-app";

/** The Cloudflare account's workers.dev subdomain, which PR Workers are served on. */
export const WORKERS_DEV_SUBDOMAIN = "frcdesign-org";

export const STAGING_URL = "https://staging.frcdesign.org";

/** The R2 bucket the seed is kept in: `d1.sql`, and the thumbnails under `blob/`. */
export const SEED_ARCHIVE_BUCKET = `${WORKER_NAME}-seed`;
export const SEED_D1_OBJECT = "d1.sql";
export const SEED_BLOB_PREFIX = "blob/";

/** `pr-<number>` for a pull request's environment; `seed` for the one the seed is built in. */
export type EnvironmentName = `pr-${number}` | "seed";

export function prEnvironmentName(prNumber: number): EnvironmentName {
    if (!Number.isInteger(prNumber) || prNumber <= 0) {
        throw new Error(`Not a pull request number: ${prNumber}`);
    }
    return `pr-${prNumber}`;
}

/** The names of an environment's Worker and the resources it owns alone. */
export interface EnvironmentResources {
    worker: string;
    d1: string;
    kv: string;
    blob: string;
    /** A Workflow's name in this environment, from its name in `wrangler.jsonc`'s top level. */
    workflow: (baseName: string) => string;
    origin: string;
}

export function environmentResources(
    name: EnvironmentName
): EnvironmentResources {
    const worker = `${WORKER_NAME}-${name}`;
    return {
        worker,
        d1: `${worker}-db`,
        kv: worker,
        blob: `${worker}-blob`,
        workflow: (baseName) => `${baseName}-${name}`,
        origin: workersDevOrigin(worker)
    };
}

function workersDevOrigin(worker: string): string {
    return `https://${worker}.${WORKERS_DEV_SUBDOMAIN}.workers.dev`;
}

const PR_ORIGIN = new RegExp(
    `^https://${WORKER_NAME}-pr-([1-9][0-9]*)\\.${WORKERS_DEV_SUBDOMAIN}\\.workers\\.dev$`
);

/** The pull request a PR Worker's origin is for; undefined for any other origin. */
export function prNumberOfOrigin(origin: string): number | undefined {
    const match = PR_ORIGIN.exec(origin);
    return match ? Number(match[1]) : undefined;
}

/**
 * Where the OAuth broker may send a sign-in on: the broker itself, or a PR
 * Worker. Nothing else, so a crafted state can't forward a code offsite.
 */
export function isBrokeredOrigin(
    origin: string,
    brokerOrigin: string
): boolean {
    return origin === brokerOrigin || prNumberOfOrigin(origin) !== undefined;
}
