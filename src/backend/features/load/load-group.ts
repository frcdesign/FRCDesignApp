import { NonRetryableError } from "cloudflare:workflows";
import { and, eq, inArray, isNull, notInArray, or } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { type Db, getDb } from "../../db/client";
import { chunkForInArray } from "../../db/chunk";
import { ElementType } from "../../lib/onshape/element-type";
import type { ThumbnailUrls } from "../thumbnails/contract";
import {
    type BuildIssue,
    BuildIssueType,
    hasBuildIssue,
    replaceBuildIssues
} from "../build-checker/issues";
import { groups, insertables } from "../../db/schema";
import { uploadThumbnails } from "../thumbnails/store";
import { getContents } from "../../lib/onshape/endpoints/documents";
import type { OnshapeDocumentContents } from "../../lib/onshape/types";
import { checkGroup } from "../build-checker/checks";
import {
    documentThumbnailElement,
    type InsertableTab,
    parseInsertableTabs,
    withoutDeprecated
} from "./parse-document-contents";
import { loadInsertable, nonRetryable } from "./load-insertable";
import {
    findManifestTabs,
    generatedTabs,
    type GeneratedTab,
    parseManifest,
    releasedCatalog,
    setOf
} from "../generated-parts/manifest";
import { getBlobText } from "../../lib/onshape/endpoints/blob-elements";
import type { OnshapeApi } from "../../lib/onshape/client";
import { renderSourceKey } from "../generated-parts/render-contract";
import { saveGeneratedSet } from "../generated-parts/store";
import {
    type GroupTarget,
    type InsertableTarget,
    type LoadContext,
    getOnshapeApiFromContext
} from "./context";
import { releaseHold } from "./holds";
import { ONSHAPE_STEP_RETRIES, uploadThumbnailsStep } from "./steps";
import { deleteStaleThumbnails } from "../thumbnails/reconcile";
import { releasedTabsOf, type ReleasedTabs } from "../releases/store";
import { placeReleasedSets } from "../releases/place";

interface GroupLoadResult {
    loadedElements: number;
    deletedElements: number;
    failedElements: number;
}

/** What a load computes for the group row. */
interface ParsedGroup {
    name: string;
    smallThumbnailUrl: string | null;
    largeThumbnailUrl: string | null;
    buildIssues: BuildIssue[];
    /** When this (successful) load completed, epoch ms. */
    lastLoadedAt: Date;
    /** Undefined if an insertable failed. */
    versionId?: string;
    /** Moves with `versionId`, so the row's date is always that version's. */
    versionCreatedAt?: Date;
    foldersLoaded: boolean;
}

export async function loadGroup(
    ctx: LoadContext,
    target: GroupTarget,
    forceReload: boolean
): Promise<GroupLoadResult> {
    const { groupId, versionPath } = target;

    const contents = withoutDeprecated(
        await ctx.step.do(
            `document-contents-${groupId}`,
            { retries: ONSHAPE_STEP_RETRIES },
            async () =>
                getContents(await getOnshapeApiFromContext(ctx), versionPath)
        )
    );
    const insertableTabs = parseInsertableTabs(contents);
    const storedInsertables = await ctx.step.do(
        `stored-insertables-${groupId}`,
        () => fetchStoredInsertables(ctx, groupId)
    );
    // Placement writes what a release names; the load leaves those tabs and rows alone
    const released = await ctx.step.do(`released-tabs-${groupId}`, () =>
        releasedTabsOf(getDb(ctx.env.DB), versionPath.documentId)
    );
    const releasedTabs = new Set(released.tabs);
    const handMade = storedInsertables.filter(
        (row) => !isPlaced(row, released)
    );

    const generatedTabs = await readGeneratedTabsStep(
        ctx,
        target,
        contents,
        released.sets
    );

    // Wrap in a step so new UUIDs are deterministic
    const insertablesToLoad = await ctx.step.do(
        `select-insertables-${groupId}`,
        () =>
            Promise.resolve(
                selectInsertablesToLoad(
                    target,
                    insertableTabs,
                    handMade,
                    forceReload,
                    generatedTabs,
                    releasedTabs
                )
            )
    );
    // Removal and reorder detection are both pure, so neither needs a step.
    const removedInsertableIds = findRemovedInsertables(
        insertableTabs,
        handMade
    );
    const movedInsertables = findMovedInsertables(insertableTabs, handMade);

    const failed = await loadInsertables(ctx, insertablesToLoad);

    const thumbnailUrls = await loadDocumentThumbnail(ctx, target, contents);

    await ctx.step.do(`save-group-${groupId}`, () =>
        saveGroup(getDb(ctx.env.DB), target, {
            thumbnailUrls,
            removedInsertableIds,
            movedInsertables,
            failed,
            placedSets: released.sets
        })
    );

    await placeReleasedSets(
        ctx,
        {
            libraryId: target.libraryId,
            groupId,
            documentId: versionPath.documentId,
            isContributor: false
        },
        {
            force: forceReload,
            tabPlaces: Object.fromEntries(
                insertableTabs.map((tab, sortOrder) => [
                    tab.id,
                    { sortOrder, folder: tab.folder ?? null }
                ])
            )
        }
    );

    // After the save, so the rows name what this load stored.
    await ctx.step
        .do(`delete-stale-thumbnails-${groupId}`, () =>
            deleteStaleThumbnails(ctx.env.BLOB, getDb(ctx.env.DB), {
                documentId: versionPath.documentId,
                elementIds: [
                    ...contents.elements.map((element) => element.id),
                    ...storedInsertables.map((stored) => stored.elementId)
                ],
                dropRenders: forceReload
            })
        )
        .catch((error: unknown) => {
            console.error(
                `Failed to delete stale thumbnails of ${groupId}`,
                error
            );
        });

    return {
        loadedElements: insertablesToLoad.length - failed.length,
        deletedElements: removedInsertableIds.length,
        failedElements: failed.length
    };
}

/** A tab whose load threw, and the error's message. */
export interface FailedInsertable {
    target: InsertableTarget;
    reason: string;
}

/** Longer than any error worth reading in the build card. */
const MAX_REASON_LENGTH = 500;

/**
 * Returns the tabs that failed. `loadInsertable` takes a limiter slot for its
 * Onshape calls, which bounds the parallelism.
 */
async function loadInsertables(
    ctx: LoadContext,
    targets: InsertableTarget[]
): Promise<FailedInsertable[]> {
    const failed: FailedInsertable[] = [];
    await Promise.all(
        targets.map(async (target) => {
            try {
                await loadInsertable(ctx, target);
            } catch (error) {
                console.error(
                    `Failed to load insertable ${target.insertableId} (${target.name})`,
                    error
                );
                failed.push({ target, reason: failureReason(error) });
            }
        })
    );
    return failed;
}

export function failureReason(error: unknown): string {
    const message = error instanceof Error ? error.message : String(error);
    return message.length > MAX_REASON_LENGTH
        ? `${message.slice(0, MAX_REASON_LENGTH)}…`
        : message;
}

async function loadDocumentThumbnail(
    ctx: LoadContext,
    target: GroupTarget,
    contents: OnshapeDocumentContents
): Promise<ThumbnailUrls | null> {
    const { groupId, versionPath, workspacePath } = target;

    // Not fatal: `checkGroup` flags a missing thumbnail, and failing here would
    // lose the group's insertables.
    const element = documentThumbnailElement(
        contents,
        target.thumbnailElementId
    );
    if (!element) {
        return null;
    }

    return uploadThumbnailsStep(
        ctx,
        `document-thumbnail-${groupId}`,
        async () =>
            uploadThumbnails(
                ctx.env.BLOB,
                await getOnshapeApiFromContext(ctx),
                { ...versionPath, elementId: element.id },
                { ...workspacePath, elementId: element.id },
                element.microversionId
            )
    );
}

interface SaveGroupInput {
    thumbnailUrls: ThumbnailUrls | null;
    /** Stored insertables whose tab left the document. */
    removedInsertableIds: string[];
    /** Stored insertables the document's tab order or folders moved, and where to. */
    movedInsertables: InsertablePlace[];
    failed: FailedInsertable[];
    /** The sets placed in the group, whose rows point at their release's version. */
    placedSets: string[];
}

async function saveGroup(
    db: Db,
    target: GroupTarget,
    input: SaveGroupInput
): Promise<void> {
    const { thumbnailUrls, removedInsertableIds } = input;
    const hasFailedInsertables = input.failed.length > 0;

    // Removed rows stay until the batch below deletes them.
    const visibleRows = await db
        .select({ id: insertables.id })
        .from(insertables)
        .where(
            and(
                eq(insertables.groupId, target.groupId),
                eq(insertables.isVisible, true)
            )
        );
    const buildIssues = checkGroup({
        hasThumbnailTab: !!target.thumbnailElementId,
        isPublic: target.isPublic,
        thumbnailUrls,
        hasFailedInsertables,
        hasVisibleInsertable: visibleRows.some(
            (row) => !removedInsertableIds.includes(row.id)
        )
    });
    const parsed: ParsedGroup = {
        name: target.name,
        smallThumbnailUrl: thumbnailUrls?.small ?? null,
        largeThumbnailUrl: thumbnailUrls?.large ?? null,
        buildIssues,
        // Failed loads never get here, so they keep the last good time.
        lastLoadedAt: new Date(),
        foldersLoaded: true
    };
    if (!hasFailedInsertables) {
        parsed.versionId = target.versionPath.instanceId;
        parsed.versionCreatedAt = target.versionCreatedAt;
    }

    const writes: BatchItem<"sqlite">[] = [
        db.update(groups).set(parsed).where(eq(groups.id, target.groupId))
    ];
    if (!hasFailedInsertables) {
        // Skipped tabs are never saved, so move the whole group to the new version.
        writes.push(
            db
                .update(insertables)
                .set({
                    versionId: target.versionPath.instanceId,
                    versionCreatedAt: target.versionCreatedAt
                })
                .where(
                    and(
                        eq(insertables.groupId, target.groupId),
                        or(
                            isNull(insertables.partSet),
                            notInArray(insertables.partSet, input.placedSets)
                        )
                    )
                ),
            releaseHold(db, target.groupId, target.readAt)
        );
    }
    for (const { insertableId, sortOrder, folder } of input.movedInsertables) {
        writes.push(
            db
                .update(insertables)
                .set({ sortOrder, folder })
                .where(eq(insertables.id, insertableId))
        );
    }
    // Configurations, favorites and recents cascade.
    for (const ids of chunkForInArray(removedInsertableIds)) {
        writes.push(db.delete(insertables).where(inArray(insertables.id, ids)));
    }
    writes.push(...(await flagFailedInsertables(db, input.failed)));

    await db.batch(writes as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
}

/**
 * Keeps the issues the last good load recorded, with why this one failed. A new
 * tab gets a hidden row holding only that, so the build card can say why.
 */
async function flagFailedInsertables(
    db: Db,
    failed: FailedInsertable[]
): Promise<BatchItem<"sqlite">[]> {
    // Chunked: a rate-limited load can fail more ids than one statement binds.
    const reads = await Promise.all(
        chunkForInArray(failed.map(({ target }) => target.insertableId)).map(
            (ids) =>
                db
                    .select({
                        id: insertables.id,
                        buildIssues: insertables.buildIssues
                    })
                    .from(insertables)
                    .where(inArray(insertables.id, ids))
        )
    );
    const stored = new Map(
        reads.flat().map((row) => [row.id, row.buildIssues])
    );

    return failed.map(({ target, reason }) => {
        const issue = { type: BuildIssueType.LOAD_FAILED, reason } as const;
        const buildIssues = stored.get(target.insertableId);
        if (buildIssues) {
            return db
                .update(insertables)
                .set({
                    buildIssues: replaceBuildIssues(
                        buildIssues,
                        [BuildIssueType.LOAD_FAILED],
                        [issue]
                    )
                })
                .where(eq(insertables.id, target.insertableId));
        }
        return db.insert(insertables).values({
            id: target.insertableId,
            libraryId: target.libraryId,
            groupId: target.groupId,
            documentId: target.elementPath.documentId,
            elementId: target.elementPath.elementId,
            name: target.name,
            elementType: target.elementType,
            // Matches no tab, though LOAD_FAILED retries it regardless.
            microversionId: "",
            versionId: target.elementPath.instanceId,
            versionCreatedAt: target.versionCreatedAt,
            sortOrder: target.sortOrder,
            folder: target.folder ?? null,
            isVisible: false,
            buildIssues: [issue]
        });
    });
}

export interface StoredInsertable {
    id: string;
    elementId: string;
    microversionId: string;
    /** So a row the last load failed on is retried. */
    buildIssues: BuildIssue[];
    /** Where the row sits now, which is what the tab order is compared against. */
    sortOrder: number;
    folder: string | null;
    partSet: string | null;
}

/**
 * A row placement owns: a studio of a released set, or the row a load made of
 * a tab a release names, which placement adopts.
 */
function isPlaced(row: StoredInsertable, released: ReleasedTabs): boolean {
    return (
        (row.partSet !== null && released.sets.includes(row.partSet)) ||
        released.tabs.includes(row.elementId)
    );
}

async function fetchStoredInsertables(
    ctx: LoadContext,
    groupId: string
): Promise<StoredInsertable[]> {
    return getDb(ctx.env.DB)
        .select({
            id: insertables.id,
            elementId: insertables.elementId,
            microversionId: insertables.microversionId,
            buildIssues: insertables.buildIssues,
            sortOrder: insertables.sortOrder,
            folder: insertables.folder,
            partSet: insertables.partSet
        })
        .from(insertables)
        .where(eq(insertables.groupId, groupId));
}

/**
 * Which tabs the version's released manifests name, by element id: read once
 * for the group, as each generated tab reads its own part of its manifest. A
 * set with a stored release is placed instead, so its manifest isn't read.
 */
async function readGeneratedTabsStep(
    ctx: LoadContext,
    target: GroupTarget,
    contents: OnshapeDocumentContents,
    releasedSets: string[]
): Promise<Record<string, GeneratedTab>> {
    const manifestTabs = findManifestTabs(contents.elements).filter(
        (tab) => !releasedSets.includes(setOf(tab))
    );
    if (manifestTabs.length === 0) {
        return {};
    }
    return ctx.step.do(
        `generated-tabs-${target.groupId}`,
        { retries: ONSHAPE_STEP_RETRIES },
        async () => {
            const api = await getOnshapeApiFromContext(ctx);
            const tabs: Record<string, GeneratedTab> = {};
            for (const tab of manifestTabs) {
                const text = await getBlobText(api, {
                    ...target.versionPath,
                    elementId: tab.id
                });
                const manifest = nonRetryable(() =>
                    parseManifest(text, tab.name)
                );
                Object.assign(
                    tabs,
                    generatedTabs(manifest, setOf(tab), tab.id)
                );
                await cacheRenderSource(
                    ctx.env.PARTS,
                    api,
                    target,
                    contents,
                    manifest
                );
                await saveGeneratedSet(getDb(ctx.env.DB), {
                    libraryId: target.libraryId,
                    set: setOf(tab),
                    groupId: target.groupId,
                    ...releasedCatalog(manifest)
                });
            }
            return tabs;
        }
    );
}

/**
 * Copies a release's render source from its file tab into the parts cache,
 * once: the browser and the renderer Container render from it.
 */
async function cacheRenderSource(
    parts: R2Bucket,
    api: OnshapeApi,
    target: GroupTarget,
    contents: OnshapeDocumentContents,
    manifest: { partFiles?: string; renderSource?: string }
): Promise<void> {
    const { partFiles, renderSource } = manifest;
    if (partFiles === undefined || renderSource === undefined) return;
    const key = renderSourceKey(partFiles);
    if (await parts.head(key)) return;
    const tab = contents.elements.find(
        (element) => element.name === renderSource
    );
    if (tab === undefined) {
        throw new NonRetryableError(`Missing render source: ${renderSource}`);
    }
    const text = await getBlobText(api, {
        ...target.versionPath,
        elementId: tab.id
    });
    await parts.put(key, text, {
        httpMetadata: { contentType: "application/json" }
    });
}

/**
 * New tabs, changed ones, and ones the last load failed on: a failure writes no
 * microversion, so the tab would otherwise look unchanged. `skipped`: the tabs
 * a release names, which placement writes.
 */
export function selectInsertablesToLoad(
    target: GroupTarget,
    insertableTabs: InsertableTab[],
    stored: StoredInsertable[],
    forceReload: boolean,
    generated: Record<string, GeneratedTab> = {},
    skipped: ReadonlySet<string> = new Set()
): InsertableTarget[] {
    const storedByElementId = new Map(
        stored.map((row) => [row.elementId, row])
    );

    const insertableTargets: InsertableTarget[] = [];
    insertableTabs.forEach((tab, sortOrder) => {
        const storedRow = storedByElementId.get(tab.id);
        if (skipped.has(tab.id)) {
            return;
        }
        if (
            storedRow &&
            !forceReload &&
            storedRow.microversionId === tab.microversionId &&
            !hasBuildIssue(storedRow.buildIssues, BuildIssueType.LOAD_FAILED)
        ) {
            return;
        }

        insertableTargets.push({
            insertableId: storedRow?.id ?? crypto.randomUUID(),
            libraryId: target.libraryId,
            groupId: target.groupId,
            elementPath: { ...target.versionPath, elementId: tab.id },
            versionCreatedAt: target.versionCreatedAt,
            elementWorkspacePath: {
                ...target.workspacePath,
                elementId: tab.id
            },
            // OnshapeElementType and the app ElementType share these values.
            elementType: tab.elementType as unknown as ElementType,
            name: generated[tab.id]?.name ?? tab.name,
            microversionId: tab.microversionId,
            sortOrder,
            folder: tab.folder,
            generated: generated[tab.id]
        });
    });
    return insertableTargets;
}

export function findRemovedInsertables(
    insertableTabs: InsertableTab[],
    storedInsertables: StoredInsertable[]
): string[] {
    const tabIds = new Set(insertableTabs.map((tab) => tab.id));
    return storedInsertables
        .filter((row) => !tabIds.has(row.elementId))
        .map((row) => row.id);
}

/** A stored insertable's new position in the document's tab order, and its folder. */
interface InsertablePlace {
    insertableId: string;
    sortOrder: number;
    folder: string | null;
}

/**
 * Stored rows the tab order or folders moved. Moving a tab changes no
 * microversion, so these are usually rows the load skips, and their place is
 * written here instead.
 */
export function findMovedInsertables(
    insertableTabs: InsertableTab[],
    storedInsertables: StoredInsertable[]
): InsertablePlace[] {
    const storedByElementId = new Map(
        storedInsertables.map((row) => [row.elementId, row])
    );

    const moved: InsertablePlace[] = [];
    insertableTabs.forEach((tab, sortOrder) => {
        const storedRow = storedByElementId.get(tab.id);
        const folder = tab.folder ?? null;
        if (
            storedRow &&
            (storedRow.sortOrder !== sortOrder || storedRow.folder !== folder)
        ) {
            moved.push({ insertableId: storedRow.id, sortOrder, folder });
        }
    });
    return moved;
}
