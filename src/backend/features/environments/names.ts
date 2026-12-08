/**
 * What staging and the Previews are called, and which origins are ours. A
 * leaf: the CI scripts and the frontend import it.
 */

export const STAGING_URL = "https://staging.frcdesign.org";

/** Production, whose releases the seed copies. */
export const PRODUCTION_URL = "https://app.frcdesign.org";

export const GITHUB_REPOSITORY = "frcdesign/FRCDesignApp";

/** The base Worker every Preview is a Preview of. */
export const PREVIEW_WORKER_NAME = "frc-design-app-preview";

/** The Preview Rebuild seed builds the seed in. */
export const SEED_PREVIEW = "seed";

/** `pr-<number>` for a pull request's Preview, or the seed's. */
export type PreviewName = `pr-${number}` | typeof SEED_PREVIEW;

export function prPreviewName(prNumber: number): PreviewName {
    if (!Number.isInteger(prNumber) || prNumber <= 0) {
        throw new Error(`Not a pull request number: ${prNumber}`);
    }
    return `pr-${prNumber}`;
}

const PREVIEW_NAME = /^(?:pr-([1-9][0-9]*)|seed)$/;

export function toPreviewName(
    value: string | undefined
): PreviewName | undefined {
    return value !== undefined && PREVIEW_NAME.test(value)
        ? (value as PreviewName)
        : undefined;
}

/** The pull request a Preview is for; undefined for the seed's. */
export function prNumberOf(name: PreviewName): number | undefined {
    const match = PREVIEW_NAME.exec(name);
    return match?.[1] === undefined ? undefined : Number(match[1]);
}

const WORKERS_SUBDOMAIN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** The account's workers.dev subdomain, if `value` is one: a single DNS label. */
export function toWorkersSubdomain(
    value: string | undefined
): string | undefined {
    return value !== undefined && WORKERS_SUBDOMAIN.test(value)
        ? value
        : undefined;
}

export function previewOrigin(name: PreviewName, subdomain: string): string {
    return `https://${name}-${PREVIEW_WORKER_NAME}.${subdomain}.workers.dev`;
}

/** The Preview an origin is; undefined for any other origin. */
export function previewOfOrigin(
    origin: string,
    subdomain: string
): PreviewName | undefined {
    if (toWorkersSubdomain(subdomain) === undefined) return undefined;
    const pattern = new RegExp(
        `^https://(pr-[1-9][0-9]*|seed)-${PREVIEW_WORKER_NAME}\\.${subdomain}\\.workers\\.dev$`
    );
    return pattern.exec(origin)?.[1] as PreviewName | undefined;
}

export function pullRequestUrl(prNumber: number): string {
    return `https://github.com/${GITHUB_REPOSITORY}/pull/${prNumber}`;
}
