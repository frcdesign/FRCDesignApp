/**
 * The files robot-code uploads to the parts bucket (`PARTS`) for a release, in
 * the folder its manifest names (`partFiles`): each configuration's thumbnails,
 * and an index of them. A load copies them into `BLOB` under the keys the app
 * already serves from, so serving and cleanup don't know where they came from.
 */
import { z } from "zod";
import { createLimiter } from "../../lib/limiter";
import {
    type ConfigurationKey,
    type ConfigurationParameter,
    DEFAULT_CONFIGURATION_KEY
} from "../configurations/contract";
import { toKey, toSelection } from "../configurations/selection";
import { ThumbnailSize } from "../thumbnails/contract";
import { thumbnailKey, type ThumbnailSubject } from "../thumbnails/keys";
import { putThumbnail } from "../thumbnails/store";
import { GeneratedManifestError, MAX_STEP_RESULT_BYTES } from "./manifest";

export const PART_FILES_INDEX = "index.json";

/**
 * Configurations copied per Workflow step. Each costs four R2 calls, so a batch
 * stays well inside cert's 1,000-subrequest limit (`wrangler.jsonc`).
 */
export const PART_FILES_BATCH = 100;

/** An invocation holds at most six connections waiting for headers; R2 calls count. */
const COPIES_AT_ONCE = 6;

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

/** One configuration's files, by kind, each a path within the release's folder. */
export interface ConfigurationFiles {
    configuration: Record<string, string>;
    files: Partial<Record<ThumbnailSize, string>>;
}

const SIZES = [ThumbnailSize.SMALL, ThumbnailSize.LARGE];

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
                SIZES.flatMap((size) =>
                    entry.files[size] ? [[size, entry.files[size]]] : []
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
        configurations.map((each) => {
            const key = toKey(
                toSelection(each.configuration, parameters),
                parameters
            );
            return Promise.all(
                SIZES.map(async (size) => {
                    const source = each.files[size];
                    if (!source) return false;
                    await limit(() =>
                        copyThumbnail(
                            parts,
                            blob,
                            `${partFiles}/${source}`,
                            subject,
                            size,
                            key
                        )
                    );
                    return key === DEFAULT_CONFIGURATION_KEY;
                })
            );
        })
    );
    return copied.some((sizes) => sizes.every(Boolean));
}

async function copyThumbnail(
    parts: R2Bucket,
    blob: R2Bucket,
    source: string,
    { elementId, microversionId }: ThumbnailSubject,
    size: ThumbnailSize,
    configurationKey: ConfigurationKey
): Promise<void> {
    const object = await parts.get(source);
    if (!object) {
        throw new Error(`Missing part file: ${source}`);
    }
    await putThumbnail(
        blob,
        thumbnailKey(elementId, microversionId, size, configurationKey),
        await object.arrayBuffer(),
        { microversionId, configurationKey },
        "image/png"
    );
}

/** Each batch a step of its own, so one copy stays inside an invocation's limits. */
export function batches<T>(items: T[], size = PART_FILES_BATCH): T[][] {
    const found: T[][] = [];
    for (let i = 0; i < items.length; i += size) {
        found.push(items.slice(i, i + size));
    }
    return found;
}
