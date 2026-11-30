/**
 * What staging and the Previews are called, and which origins are ours. A
 * leaf: the CI scripts and the frontend import it.
 */

export const STAGING_URL = "https://staging.frcdesign.org";

export const GITHUB_REPOSITORY = "frcdesign/FRCDesignApp";

/** The base Worker every Preview is a Preview of, in the previews account. */
export const PREVIEW_WORKER_NAME = "frc-design-app-preview";

/** The previews account's workers.dev subdomain; the runbook has the owner check it. */
export const PREVIEWS_SUBDOMAIN = "frcdesign-previews";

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

export function previewOrigin(name: PreviewName): string {
    return `https://${name}-${PREVIEW_WORKER_NAME}.${PREVIEWS_SUBDOMAIN}.workers.dev`;
}

const PREVIEW_ORIGIN = new RegExp(
    `^https://(pr-[1-9][0-9]*|seed)-${PREVIEW_WORKER_NAME}\\.${PREVIEWS_SUBDOMAIN}\\.workers\\.dev$`
);

/** The Preview an origin is; undefined for any other origin. */
export function previewOfOrigin(origin: string): PreviewName | undefined {
    return PREVIEW_ORIGIN.exec(origin)?.[1] as PreviewName | undefined;
}

export function pullRequestUrl(prNumber: number): string {
    return `https://github.com/${GITHUB_REPOSITORY}/pull/${prNumber}`;
}
