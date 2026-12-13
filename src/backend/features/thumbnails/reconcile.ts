/**
 * Deletes a document's stored thumbnails, and generated parts' STEP files,
 * nothing points at any more. Nothing else expires them, so an edited or
 * removed element would leave its files behind for good.
 */
import { eq, inArray } from "drizzle-orm";
import { EXPORT_PREFIX, parseExportKey } from "../download/keys";
import { PART_FILES_SOURCE } from "../generated-parts/parts-cache";
import { RENDERER_VERSION } from "../generated-parts/render-contract";
import { chunkForInArray } from "../../db/chunk";
import { type Db } from "../../db/client";
import { groups, insertables } from "../../db/schema";
import {
    THUMBNAIL_PREFIX,
    parseThumbnailKey,
    parseThumbnailUrl,
    subjectKey,
    type ThumbnailSubject
} from "./keys";

/** R2 returns at most this many per call, and takes at most this many to delete. */
const R2_BATCH = 1000;

/**
 * A load stores thumbnails before the rows naming them, and a load replacing
 * another can be storing them while the one it replaced cleans up.
 */
export const STALE_THUMBNAIL_GRACE_MS = 60 * 60 * 1000;

interface StaleThumbnailsScope {
    documentId: string;
    /** Every element of the document the thumbnails could belong to, past and present. */
    elementIds: string[];
    /** Drops every configuration render too, for a forced reload to redo. */
    dropRenders?: boolean;
    /** What the caller points at beyond the libraries' rows, such as FeatureScripts' examples. */
    alsoLive?: ThumbnailSubject[];
}

/**
 * Across every library, since another library can load the same document.
 * Idempotent.
 */
export async function deleteStaleThumbnails(
    bucket: R2Bucket,
    db: Db,
    scope: StaleThumbnailsScope,
    graceMs = STALE_THUMBNAIL_GRACE_MS,
    now = Date.now()
): Promise<number> {
    const elementIds = [...new Set(scope.elementIds)];
    const live = await liveSubjects(db, scope.documentId, elementIds);
    for (const subject of scope.alsoLive ?? []) {
        live.thumbnails.add(subjectKey(subject));
    }

    let deleted = 0;
    for (const elementId of elementIds) {
        const listings = [
            {
                prefix: `${THUMBNAIL_PREFIX}default/${elementId}/`,
                parse: parseThumbnailKey,
                renders: false,
                kept: live.thumbnails
            },
            {
                prefix: `${THUMBNAIL_PREFIX}config/${elementId}/`,
                parse: parseThumbnailKey,
                renders: true,
                kept: live.thumbnails
            },
            {
                prefix: `${EXPORT_PREFIX}${elementId}/`,
                parse: parseExportKey,
                renders: false,
                kept: live.exports
            }
        ];
        for (const { prefix, parse, renders, kept } of listings) {
            const dropping = renders && scope.dropRenders === true;
            let cursor: string | undefined;
            do {
                const listed = await bucket.list({
                    prefix,
                    limit: R2_BATCH,
                    cursor,
                    ...(dropping && { include: ["customMetadata"] })
                });
                const stale = listed.objects
                    .filter((object) => {
                        // Copied from a release's files, which a forced reload copies again
                        if (
                            dropping &&
                            object.customMetadata?.source !== PART_FILES_SOURCE
                        ) {
                            return true;
                        }
                        const subject = parse(object.key);
                        return (
                            subject &&
                            !kept.has(subjectKey(subject)) &&
                            now - object.uploaded.getTime() >= graceMs
                        );
                    })
                    .map((object) => object.key);
                if (stale.length > 0) {
                    await bucket.delete(stale);
                    deleted += stale.length;
                }
                cursor = listed.truncated ? listed.cursor : undefined;
            } while (cursor);
        }
    }
    return deleted;
}

/** By `subjectKey`. A generated part's thumbnails are live only at this renderer; its STEP files carry none. */
interface LiveSubjects {
    thumbnails: Set<string>;
    exports: Set<string>;
}

async function liveSubjects(
    db: Db,
    documentId: string,
    elementIds: string[]
): Promise<LiveSubjects> {
    const live: LiveSubjects = { thumbnails: new Set(), exports: new Set() };
    for (const chunk of chunkForInArray(elementIds)) {
        const rows = await db
            .select({
                elementId: insertables.elementId,
                microversionId: insertables.microversionId,
                partSet: insertables.partSet
            })
            .from(insertables)
            .where(inArray(insertables.elementId, chunk));
        for (const { elementId, microversionId, partSet } of rows) {
            const subject = { elementId, microversionId };
            live.exports.add(subjectKey(subject));
            live.thumbnails.add(
                subjectKey(
                    partSet === null
                        ? subject
                        : { ...subject, renderer: RENDERER_VERSION }
                )
            );
        }
    }
    // A group's thumbnail element is often not one of its insertables.
    const groupRows = await db
        .select({
            smallThumbnailUrl: groups.smallThumbnailUrl,
            largeThumbnailUrl: groups.largeThumbnailUrl
        })
        .from(groups)
        .where(eq(groups.documentId, documentId));
    for (const row of groupRows) {
        for (const url of [row.smallThumbnailUrl, row.largeThumbnailUrl]) {
            const subject = url ? parseThumbnailUrl(url) : undefined;
            if (subject) live.thumbnails.add(subjectKey(subject));
        }
    }
    return live;
}
