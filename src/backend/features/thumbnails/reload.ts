import { and, eq } from "drizzle-orm";
import { type Db } from "../../db/client";
import {
    configurations,
    generatedSets,
    groups,
    insertables,
    PLACEHOLDER_VERSION_ID
} from "../../db/schema";
import {
    type BuildIssue,
    BuildIssueType,
    clearBuildIssue
} from "../build-checker/issues";
import {
    getContents,
    getDocument
} from "../../lib/onshape/endpoints/documents";
import { type OnshapeApi } from "../../lib/onshape/client";
import {
    type ElementPath,
    type InstancePath,
    toDefaultWorkspacePath,
    toElementPath
} from "../../lib/onshape/path";
import { handledError } from "../../lib/api-error";
import { HttpStatus } from "http-status-ts";
import { type ThumbnailUrls } from "./contract";
import { type ThumbnailSubject } from "./keys";
import { thumbnailUrls, uploadThumbnails } from "./store";
import { DEFAULT_CONFIGURATION_KEY } from "../configurations/contract";
import {
    copyPartFiles,
    partFileKey,
    readStudioFiles
} from "../generated-parts/part-files";
import {
    documentThumbnailElement,
    withoutDeprecated
} from "../load/parse-document-contents";
import { bumpLibraryVersion } from "../library/db";
import type { LibraryId } from "../library/library-id";
import type { OnshapeDocumentInfo } from "../../lib/onshape/types";

/** What one reload needs to ask Onshape and to name what it stores. */
interface ReloadTarget {
    elementPath: ElementPath;
    elementWorkspacePath: ElementPath;
    microversionId: string;
}

/** Where a thumbnail the version won't give up is read; rows carry only the version. */
function workspacePath(document: OnshapeDocumentInfo): InstancePath {
    const workspace = toDefaultWorkspacePath(document);
    if (!workspace) {
        throw handledError(
            "Onshape reports no default workspace for this document.",
            HttpStatus.BAD_GATEWAY
        );
    }
    return workspace;
}

/** Overwrites each size once Onshape gives up a new one, so a failure keeps the old. */
async function replaceThumbnails(
    bucket: R2Bucket,
    onshapeApi: OnshapeApi,
    target: ReloadTarget
): Promise<ThumbnailUrls> {
    try {
        return await uploadThumbnails(
            bucket,
            onshapeApi,
            target.elementPath,
            target.elementWorkspacePath,
            target.microversionId,
            true
        );
    } catch {
        throw handledError(
            "Onshape has not rendered this thumbnail yet. Try again in a few minutes.",
            HttpStatus.SERVICE_UNAVAILABLE
        );
    }
}

/** The row's new urls, and the issue that said it had none. */
function reloaded(urls: ThumbnailUrls, buildIssues: BuildIssue[]) {
    return {
        smallThumbnailUrl: urls.small,
        largeThumbnailUrl: urls.large,
        buildIssues: clearBuildIssue(
            buildIssues,
            BuildIssueType.THUMBNAIL_FAILED
        )
    };
}

/**
 * A generated part's default thumbnails, copied again from the files its
 * release uploaded. False when its release uploaded none, or not the default's,
 * or they can't be read, so the reload asks Onshape instead.
 */
async function copyDefaultPartFiles(
    db: Db,
    parts: R2Bucket,
    bucket: R2Bucket,
    libraryId: LibraryId,
    insertableId: string,
    subject: ThumbnailSubject
): Promise<boolean> {
    const sets = await db
        .select({
            features: generatedSets.features,
            catalog: generatedSets.catalog
        })
        .from(generatedSets)
        .where(eq(generatedSets.libraryId, libraryId));
    for (const set of sets) {
        const studio = Object.entries(set.features).find(
            ([, feature]) => feature.elementId === subject.elementId
        )?.[0];
        const partFiles = (set.catalog as Record<string, unknown>).partFiles;
        if (studio === undefined || typeof partFiles !== "string") {
            continue;
        }
        const parameters =
            (
                await db
                    .select({ parameters: configurations.parameters })
                    .from(configurations)
                    .where(eq(configurations.insertableId, insertableId))
                    .get()
            )?.parameters ?? [];
        try {
            const defaults = (
                await readStudioFiles(parts, partFiles, studio)
            ).filter(
                (each) =>
                    partFileKey(each.configuration, parameters) ===
                    DEFAULT_CONFIGURATION_KEY
            );
            return await copyPartFiles(
                parts,
                bucket,
                partFiles,
                defaults,
                subject,
                parameters
            );
        } catch (error) {
            // Onshape can still render it, as a load falls back to
            console.error(`Failed to copy part files: ${partFiles}`, error);
            return false;
        }
    }
    return false;
}

/**
 * Re-fetches one insertable's thumbnails and records them on its row: a
 * generated part's from its release's files (`parts`), any other's from Onshape.
 */
export async function reloadInsertableThumbnail(
    db: Db,
    bucket: R2Bucket,
    onshapeApi: OnshapeApi,
    libraryId: LibraryId,
    insertableId: string,
    parts?: R2Bucket
): Promise<void> {
    const row = await db
        .select({
            documentId: insertables.documentId,
            versionId: insertables.versionId,
            elementId: insertables.elementId,
            microversionId: insertables.microversionId,
            isGenerated: insertables.isGenerated,
            buildIssues: insertables.buildIssues
        })
        .from(insertables)
        .where(
            and(
                eq(insertables.id, insertableId),
                eq(insertables.libraryId, libraryId)
            )
        )
        .get();
    if (!row) {
        throw handledError("No such element.", HttpStatus.NOT_FOUND);
    }

    const subject = {
        elementId: row.elementId,
        microversionId: row.microversionId
    };
    const copied =
        row.isGenerated &&
        parts !== undefined &&
        (await copyDefaultPartFiles(
            db,
            parts,
            bucket,
            libraryId,
            insertableId,
            subject
        ));
    let urls: ThumbnailUrls;
    if (copied) {
        urls = thumbnailUrls(subject.elementId, subject.microversionId);
    } else {
        const document = await getDocument(onshapeApi, {
            documentId: row.documentId
        });
        const workspace = workspacePath(document);
        urls = await replaceThumbnails(bucket, onshapeApi, {
            elementPath: toElementPath(row),
            elementWorkspacePath: { ...workspace, elementId: row.elementId },
            microversionId: row.microversionId
        });
    }

    await db
        .update(insertables)
        .set(reloaded(urls, row.buildIssues))
        .where(eq(insertables.id, insertableId));
    // The urls don't change; this clears the build issue.
    await bumpLibraryVersion(db, libraryId);
}

/** Reads the document's contents to find the element and microversion. */
export async function reloadGroupThumbnail(
    db: Db,
    bucket: R2Bucket,
    onshapeApi: OnshapeApi,
    libraryId: LibraryId,
    groupId: string
): Promise<void> {
    const row = await db
        .select({
            documentId: groups.documentId,
            versionId: groups.versionId,
            buildIssues: groups.buildIssues
        })
        .from(groups)
        .where(and(eq(groups.id, groupId), eq(groups.libraryId, libraryId)))
        .get();
    if (!row) {
        throw handledError("No such group.", HttpStatus.NOT_FOUND);
    }
    if (row.versionId === PLACEHOLDER_VERSION_ID) {
        throw handledError(
            "This document hasn't loaded yet. Reload it first.",
            HttpStatus.CONFLICT
        );
    }

    const versionPath: InstancePath = {
        documentId: row.documentId,
        instanceId: row.versionId,
        instanceType: "v"
    };
    const [document, contents] = await Promise.all([
        getDocument(onshapeApi, { documentId: row.documentId }),
        getContents(onshapeApi, versionPath)
    ]);
    const workspace = workspacePath(document);
    // As a load picks it, which never reads a deprecated tab.
    const element = documentThumbnailElement(
        withoutDeprecated(contents),
        document.documentThumbnailElementId
    );
    if (!element) {
        throw handledError(
            "This document has no element to take a thumbnail from.",
            HttpStatus.BAD_GATEWAY
        );
    }

    const urls = await replaceThumbnails(bucket, onshapeApi, {
        elementPath: { ...versionPath, elementId: element.id },
        elementWorkspacePath: { ...workspace, elementId: element.id },
        microversionId: element.microversionId
    });

    await db
        .update(groups)
        .set(reloaded(urls, row.buildIssues))
        .where(eq(groups.id, groupId));
    await bumpLibraryVersion(db, libraryId);
}
