/**
 * The files robot-code uploads to the parts bucket (`PARTS`) for a release, in
 * the folder its manifest names (`partFiles`): each configuration's thumbnails,
 * STEP file and preview mesh, and an index of them. A load copies them into `BLOB` under the
 * keys the app serves from, so serving and cleanup don't know where they came
 * from.
 */
import { z } from "zod";
import { createLimiter } from "../../lib/limiter";
import {
    type ConfigurationKey,
    type ConfigurationParameter,
    DEFAULT_CONFIGURATION_KEY
} from "../configurations/contract";
import {
    normalizeSelection,
    toKey,
    toSelection
} from "../configurations/selection";
import { exportKey } from "../download/keys";
import { PREVIEW_MESH_CONTENT_TYPE } from "../previews/contract";
import { previewKey } from "../previews/store";
import { ThumbnailSize } from "../thumbnails/contract";
import { thumbnailKey, type ThumbnailSubject } from "../thumbnails/keys";
import { CachePolicy, immutableCacheControl } from "../../lib/cache";
import { GeneratedManifestError, MAX_STEP_RESULT_BYTES } from "./manifest";

export const PART_FILES_INDEX = "index.json";

/**
 * Configurations copied per Workflow step. Each costs up to eight R2 calls (a
 * get and a put for each thumbnail size, its STEP file and its preview mesh),
 * 800 a batch, inside cert's 1,000-subrequest limit (`wrangler.jsonc`).
 */
export const PART_FILES_BATCH = 100;

/** An invocation holds at most six connections waiting for headers; R2 calls count. */
const COPIES_AT_ONCE = 6;

/** A copied object's `source`, so a forced reload's drop of Onshape's renders keeps it. */
export const PART_FILES_SOURCE = "part-files";

/** A configuration's STEP file, in the index's `files`. */
const STEP = "step";
/** Its preview mesh, as `encodePreviewMesh` writes one. */
const MESH = "mesh";

const indexSchema = z
    .object({
        configurations: z.array(
            z
                .object({
                    studio: z.string(),
                    configuration: z.record(z.string(), z.string()),
                    files: z.record(z.string(), z.string())
                })
                .loose()
        )
    })
    .loose();

const SIZES = [ThumbnailSize.SMALL, ThumbnailSize.LARGE];
const KINDS = [...SIZES, STEP, MESH] as const;
type FileKind = (typeof KINDS)[number];

/** One configuration's files, by kind, each a path within the release's folder. */
export interface ConfigurationFiles {
    configuration: Record<string, string>;
    files: Partial<Record<FileKind, string>>;
}

/**
 * The key a configuration's files are stored under: normalized as a download's
 * selection is (`download/routes.ts`), so a value a hidden parameter ignores
 * doesn't put the file where nothing looks for it.
 */
export function partFileKey(
    configuration: Record<string, string>,
    parameters: ConfigurationParameter[]
): ConfigurationKey {
    return toKey(
        normalizeSelection(toSelection(configuration, parameters), parameters),
        parameters
    );
}

/** A studio's configurations from its release's index, as small as a step can return. */
export async function readStudioFiles(
    parts: R2Bucket,
    partFiles: string,
    studio: string
): Promise<ConfigurationFiles[]> {
    const object = await parts.get(`${partFiles}/${PART_FILES_INDEX}`);
    if (!object) {
        throw new GeneratedManifestError(`Missing part files: ${partFiles}`);
    }
    let parsed;
    try {
        parsed = indexSchema.parse(await object.json());
    } catch (error) {
        console.error(`Invalid part files index: ${partFiles}`, error);
        throw new GeneratedManifestError(`Invalid part files: ${partFiles}`);
    }
    const found = parsed.configurations
        .filter((entry) => entry.studio === studio)
        .map((entry) => ({
            configuration: entry.configuration,
            files: Object.fromEntries(
                KINDS.flatMap((kind) =>
                    entry.files[kind] ? [[kind, entry.files[kind]]] : []
                )
            )
        }));
    const bytes = new TextEncoder().encode(JSON.stringify(found)).length;
    if (bytes > MAX_STEP_RESULT_BYTES) {
        throw new GeneratedManifestError(
            `Part files too large: ${partFiles}/${studio}`
        );
    }
    return found;
}

/**
 * Copies each configuration's files to the keys its own selection names, so
 * they match what the insert menu computes. Returns whether both of the
 * default's thumbnails were among them.
 */
export async function copyPartFiles(
    parts: R2Bucket,
    blob: R2Bucket,
    partFiles: string,
    configurations: ConfigurationFiles[],
    subject: ThumbnailSubject,
    parameters: ConfigurationParameter[]
): Promise<boolean> {
    const limit = createLimiter(COPIES_AT_ONCE);
    const copied = await Promise.all(
        configurations.map(async (each) => {
            const key = partFileKey(each.configuration, parameters);
            const step = each.files[STEP];
            const mesh = each.files[MESH];
            const [thumbnails] = await Promise.all([
                Promise.all(
                    SIZES.map(async (size) => {
                        const source = each.files[size];
                        if (!source) return false;
                        await limit(() =>
                            copyFile(
                                parts,
                                blob,
                                `${partFiles}/${source}`,
                                thumbnailKey(
                                    subject.elementId,
                                    subject.microversionId,
                                    size,
                                    key
                                ),
                                subject,
                                key,
                                "image/png"
                            )
                        );
                        return key === DEFAULT_CONFIGURATION_KEY;
                    })
                ),
                step &&
                    limit(() =>
                        copyFile(
                            parts,
                            blob,
                            `${partFiles}/${step}`,
                            exportKey(
                                subject.elementId,
                                subject.microversionId,
                                key
                            ),
                            subject,
                            key,
                            "model/step"
                        )
                    ),
                // Only FRCDesignApp Companion draws it, and the preview route makes one from Onshape without it
                mesh &&
                    limit(() =>
                        copyFile(
                            parts,
                            blob,
                            `${partFiles}/${mesh}`,
                            previewKey(
                                subject.elementId,
                                subject.microversionId,
                                key
                            ),
                            subject,
                            key,
                            PREVIEW_MESH_CONTENT_TYPE
                        )
                    ).catch((error: unknown) => {
                        console.warn(`Skipped a preview mesh: ${mesh}`, error);
                    })
            ]);
            return thumbnails;
        })
    );
    return copied.some((sizes) => sizes.every(Boolean));
}

async function copyFile(
    parts: R2Bucket,
    blob: R2Bucket,
    source: string,
    destination: string,
    { microversionId }: ThumbnailSubject,
    configurationKey: ConfigurationKey,
    contentType: string
): Promise<void> {
    const object = await parts.get(source);
    if (!object) {
        throw new Error(`Missing part file: ${source}`);
    }
    // Streamed, as a STEP file can be large and six copy at once
    await blob.put(destination, object.body, {
        httpMetadata: {
            contentType,
            cacheControl: immutableCacheControl(CachePolicy.PUBLIC_CACHE)
        },
        customMetadata: {
            microversionId,
            configurationKey,
            source: PART_FILES_SOURCE
        }
    });
}

/** Each batch a step of its own, so one copy stays inside an invocation's limits. */
export function batches<T>(items: T[], size = PART_FILES_BATCH): T[][] {
    const found: T[][] = [];
    for (let i = 0; i < items.length; i += size) {
        found.push(items.slice(i, i + size));
    }
    return found;
}
