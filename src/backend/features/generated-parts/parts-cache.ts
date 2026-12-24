/**
 * The parts cache (`PARTS`): this environment's own renders of its releases'
 * generated parts, and each release's render source. Browsers and the renderer
 * Container write it, an object once, and a load copies what it holds into
 * `BLOB`, where thumbnails and downloads are served from. Nothing about a
 * generated part's files comes from Onshape.
 */
import { CachePolicy, immutableCacheControl } from "../../lib/cache";
import {
    type ConfigurationKey,
    DEFAULT_CONFIGURATION_KEY
} from "../configurations/contract";
import { exportKey } from "../download/keys";
import { ThumbnailSize, type ThumbnailUrls } from "../thumbnails/contract";
import { thumbnailKey, type ThumbnailSubject } from "../thumbnails/keys";
import {
    PART_FILE_KINDS,
    partFileCacheKey,
    partFileFolder,
    PartFileKind,
    RENDERER_VERSION
} from "./render-contract";
import { thumbnailUrls } from "../thumbnails/store";

/** A copied object's `source`, so a forced reload's drop of Onshape's renders keeps it. */
export const PART_FILES_SOURCE = "part-files";

/**
 * Configurations copied per Workflow step. Each costs up to six R2 calls (a get
 * and a put for each thumbnail size and its STEP file), 600 a batch, inside
 * the 10,000 subrequests a Preview gets by default.
 */
export const PART_FILES_BATCH = 100;

/** An invocation holds at most six connections waiting for headers; R2 calls count. */
export const COPIES_AT_ONCE = 6;

/** Each batch a step of its own, so one copy stays inside an invocation's limits. */
export function batches<T>(items: T[], size = PART_FILES_BATCH): T[][] {
    const found: T[][] = [];
    for (let i = 0; i < items.length; i += size) {
        found.push(items.slice(i, i + size));
    }
    return found;
}

const CONTENT_TYPES: Record<PartFileKind, string> = {
    [PartFileKind.LARGE]: "image/png",
    [PartFileKind.SMALL]: "image/png",
    [PartFileKind.STEP]: "model/step",
    [PartFileKind.JSON]: "application/json",
    [PartFileKind.MESH]: "application/json"
};

/** One configuration of a release's studio. */
export interface CachedPart {
    release: string;
    studio: string;
    key: ConfigurationKey;
}

function keyOfFile(name: string): ConfigurationKey {
    return name === "default"
        ? DEFAULT_CONFIGURATION_KEY
        : decodeURIComponent(name);
}

/** Every configuration of a studio the cache holds files of, with their kinds. */
export async function cachedConfigurations(
    parts: R2Bucket,
    release: string,
    studio: string
): Promise<Map<ConfigurationKey, Set<PartFileKind>>> {
    const prefix = partFileFolder(release, studio);
    const found = new Map<ConfigurationKey, Set<PartFileKind>>();
    let cursor: string | undefined;
    do {
        const page = await parts.list({ prefix, cursor });
        for (const object of page.objects) {
            const name = object.key.slice(prefix.length);
            const dot = name.lastIndexOf(".");
            const kind = name.slice(dot + 1) as PartFileKind;
            if (!PART_FILE_KINDS.includes(kind)) continue;
            const key = keyOfFile(name.slice(0, dot));
            found.set(key, (found.get(key) ?? new Set()).add(kind));
        }
        cursor = page.truncated ? page.cursor : undefined;
    } while (cursor !== undefined);
    return found;
}

/** The kinds of a configuration's files the cache lacks. */
export async function missingKinds(
    parts: R2Bucket,
    part: CachedPart
): Promise<PartFileKind[]> {
    const held = await Promise.all(
        PART_FILE_KINDS.map((kind) =>
            parts.head(
                partFileCacheKey(part.release, part.studio, part.key, kind)
            )
        )
    );
    return PART_FILE_KINDS.filter((_, index) => held[index] === null);
}

/**
 * Writes a file into the cache, unless it's there already: the first write of
 * a key wins, and is never overwritten. Whether this one was written.
 */
export async function putPartFile(
    parts: R2Bucket,
    part: CachedPart,
    kind: PartFileKind,
    body: ArrayBuffer | Uint8Array,
    uploader: string
): Promise<boolean> {
    const written = await parts.put(
        partFileCacheKey(part.release, part.studio, part.key, kind),
        body,
        {
            onlyIf: new Headers({ "If-None-Match": "*" }),
            httpMetadata: { contentType: CONTENT_TYPES[kind] },
            customMetadata: { uploader }
        }
    );
    return written !== null;
}

function servedKey(
    kind: PartFileKind,
    subject: ThumbnailSubject,
    key: ConfigurationKey
): string | undefined {
    switch (kind) {
        case PartFileKind.LARGE:
            return thumbnailKey(
                subject.elementId,
                subject.microversionId,
                ThumbnailSize.LARGE,
                key,
                RENDERER_VERSION
            );
        case PartFileKind.SMALL:
            return thumbnailKey(
                subject.elementId,
                subject.microversionId,
                ThumbnailSize.SMALL,
                key,
                RENDERER_VERSION
            );
        case PartFileKind.STEP:
            return exportKey(subject.elementId, subject.microversionId, key);
        case PartFileKind.JSON:
        case PartFileKind.MESH:
            return undefined;
    }
}

/** The urls of a generated part's default thumbnails, as this renderer draws them, cached or not. */
export function renderedThumbnailUrls(
    subject: ThumbnailSubject
): ThumbnailUrls {
    return thumbnailUrls(
        subject.elementId,
        subject.microversionId,
        DEFAULT_CONFIGURATION_KEY,
        RENDERER_VERSION
    );
}

/** A stored thumbnail url as this renderer draws it: a row placed before a new renderer still names the old one's. */
export function atCurrentRenderer(url: string | null): string | undefined {
    return url?.replace(/([?&]r=)\d+/, `$1${RENDERER_VERSION}`);
}

/**
 * Copies a cached file to where the app serves it for an insertable's tab:
 * thumbnails to `thumbnailKey`, a STEP file to `exportKey`. Metadata is read
 * from the cache itself. Whether there was a file to copy.
 */
export async function serveCachedFile(
    parts: R2Bucket,
    blob: R2Bucket,
    part: CachedPart,
    kind: PartFileKind,
    subject: ThumbnailSubject
): Promise<boolean> {
    const destination = servedKey(kind, subject, part.key);
    if (destination === undefined) return false;
    const object = await parts.get(
        partFileCacheKey(part.release, part.studio, part.key, kind)
    );
    if (!object) return false;
    // Streamed, as a STEP file can be large
    await blob.put(destination, object.body, {
        httpMetadata: {
            contentType: CONTENT_TYPES[kind],
            cacheControl: immutableCacheControl(CachePolicy.PUBLIC_CACHE)
        },
        customMetadata: {
            microversionId: subject.microversionId,
            configurationKey: part.key,
            source: PART_FILES_SOURCE
        }
    });
    return true;
}

/** A configuration's metadata (mass, size, mate connectors), as `fs render` writes it; undefined until rendered. */
export async function cachedMetadata(
    parts: R2Bucket,
    part: CachedPart
): Promise<Record<string, unknown> | undefined> {
    const object = await parts.get(
        partFileCacheKey(part.release, part.studio, part.key, PartFileKind.JSON)
    );
    return object ? await object.json() : undefined;
}
