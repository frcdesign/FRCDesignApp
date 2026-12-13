/** Thumbnail addressing, shared so the client builds the urls the worker serves. */
import {
    type ConfigurationKey,
    DEFAULT_CONFIGURATION_KEY
} from "../configurations/contract";
import { ThumbnailSize } from "./contract";
import { parseUrl } from "../../lib/parse-url";

/** Everything a thumbnail is stored under, and what reconciliation scans. */
export const THUMBNAIL_PREFIX = "thumbnails/";

/** Marks the renderer in a generated part's version segment; a microversion is hex, so never holds it. */
const RENDERER_MARK = "~r";

function versionSegment(microversionId: string, renderer?: number): string {
    return renderer === undefined
        ? microversionId
        : `${microversionId}${RENDERER_MARK}${renderer}`;
}

/**
 * Defaults get their own prefix. The configuration is url-encoded to keep `/`
 * and `;` out of the path. A generated part's carry the renderer that drew
 * them, so a new renderer's land on new keys.
 */
export function thumbnailKey(
    elementId: string,
    microversionId: string,
    size: ThumbnailSize,
    configurationKey: ConfigurationKey = DEFAULT_CONFIGURATION_KEY,
    renderer?: number
): string {
    const version = versionSegment(microversionId, renderer);
    if (configurationKey === DEFAULT_CONFIGURATION_KEY) {
        return `${THUMBNAIL_PREFIX}default/${elementId}/${version}/${size}`;
    }
    const segment = encodeURIComponent(configurationKey);
    return `${THUMBNAIL_PREFIX}config/${elementId}/${version}/${segment}/${size}`;
}

/** Both prefixes share these segments, so a render is cleaned up with its element's. */
export interface ThumbnailSubject {
    elementId: string;
    microversionId: string;
    /** The app's renderer that drew a generated part's (`RENDERER_VERSION`); undefined for Onshape's. */
    renderer?: number;
}

/** Keyed for set membership, since a subject cannot be compared by identity. */
export function subjectKey(subject: ThumbnailSubject): string {
    return `${subject.elementId}/${versionSegment(subject.microversionId, subject.renderer)}`;
}

function parseVersionSegment(
    segment: string
): Pick<ThumbnailSubject, "microversionId" | "renderer"> | undefined {
    const mark = segment.indexOf(RENDERER_MARK);
    if (mark === -1) {
        return { microversionId: segment };
    }
    const renderer = Number(segment.slice(mark + RENDERER_MARK.length));
    return Number.isInteger(renderer) && renderer > 0
        ? { microversionId: segment.slice(0, mark), renderer }
        : undefined;
}

/** Undefined for a key it didn't write, which reconciliation then leaves alone. */
export function parseThumbnailKey(key: string): ThumbnailSubject | undefined {
    if (!key.startsWith(THUMBNAIL_PREFIX)) {
        return undefined;
    }
    const [kind, elementId, version, ...rest] = key
        .slice(THUMBNAIL_PREFIX.length)
        .split("/");
    // default/ ends with the size; config/ has the configuration before it.
    const expected = kind === "default" ? 1 : kind === "config" ? 2 : -1;
    const parsed = version ? parseVersionSegment(version) : undefined;
    if (rest.length !== expected || !elementId || !parsed?.microversionId) {
        return undefined;
    }
    return { elementId, ...parsed };
}

interface ThumbnailUrlOptions {
    elementId: string;
    microversionId: string;
    size: ThumbnailSize;
    /** Empty (the default) serves the element's own thumbnail. */
    configurationKey: ConfigurationKey;
    /** A generated part's renderer (`RENDERER_VERSION`); undefined for Onshape's. */
    renderer?: number;
}

/** The app URL serving a thumbnail; `v` busts caches when the document changes. */
export function thumbnailUrl({
    elementId,
    microversionId,
    size,
    configurationKey,
    renderer
}: ThumbnailUrlOptions): string {
    // `v` is the cache version every immutable url carries, and `r` a render's.
    const query = new URLSearchParams({ v: microversionId });
    if (renderer !== undefined) {
        query.set("r", String(renderer));
    }
    if (configurationKey !== DEFAULT_CONFIGURATION_KEY) {
        query.set("configurationKey", configurationKey);
    }
    return `/api/thumbnail/${size}/${elementId}?${query.toString()}`;
}

/** Groups store only these urls, so reconciliation reads the subject back from them. */
export function parseThumbnailUrl(url: string): ThumbnailSubject | undefined {
    // Relative, so it needs a base to parse against; the origin is discarded.
    const parsed = parseUrl(url, "https://x.invalid");
    if (!parsed) {
        return undefined;
    }
    const [, api, thumbnail, , elementId, ...rest] = parsed.pathname.split("/");
    const microversionId = parsed.searchParams.get("v");
    const renderer = parsed.searchParams.get("r");
    if (
        api !== "api" ||
        thumbnail !== "thumbnail" ||
        rest.length > 0 ||
        !elementId ||
        !microversionId
    ) {
        return undefined;
    }
    return renderer === null
        ? { elementId, microversionId }
        : { elementId, microversionId, renderer: Number(renderer) };
}
