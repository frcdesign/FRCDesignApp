/**
 * Placing a part set: each studio of each set released for a group's
 * document, or pushed to a contributor document's group, upserted as the
 * group's insertable from its stored record. Calls Onshape for nothing. See
 * docs/architecture/releases.md.
 */
import { NonRetryableError } from "cloudflare:workflows";
import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { type Db, getDb } from "../../db/client";
import { chunkForInArray } from "../../db/chunk";
import { groups, insertables } from "../../db/schema";
import {
    BuildIssueType,
    clearBuildIssue,
    hasBuildIssue
} from "../build-checker/issues";
import { checkInsertable } from "../build-checker/checks";
import type { Configuration, PartMetadata } from "../configurations/contract";
import {
    GeneratedManifestError,
    MAX_STEP_RESULT_BYTES
} from "../generated-parts/manifest";
import { releasedConfiguration } from "../generated-parts/records";
import { renderedThumbnailUrls } from "../generated-parts/parts-cache";
import { RENDERER_VERSION } from "../generated-parts/render-contract";
import { parseThumbnailUrl } from "../thumbnails/keys";
import {
    type FastenInfo,
    MateLocation
} from "../library/insertables/fasten";
import type { LibraryId } from "../library/library-id";
import { moveUsage } from "../analytics/move-usage";
import type { Vendor } from "../library/vendors";
import { ElementType } from "../../lib/onshape/element-type";
import type { ElementPath } from "../../lib/onshape/path";
import type { InsertableTarget, LoadContext } from "../load/context";
import { cachePartFilesSteps, saveInsertable } from "../load/load-insertable";
import type { ReleaseTrackName } from "./record";
import {
    branchStudiosOf,
    type ReleasedStudio,
    releasedStudio,
    releasedStudiosOf
} from "./store";

/** The group placed into, and the document whose sets it shows. */
export interface PlacementGroup {
    libraryId: LibraryId;
    groupId: string;
    documentId: string;
    /** A contributor document's group, which shows the `branch` sets pushed to it. */
    isContributor: boolean;
}

export interface PlacementOptions {
    /** Places every studio, even one whose row already matches its release. */
    force: boolean;
    /** Each tab's place in the document, by element id, when the load read it. */
    tabPlaces?: Record<string, TabPlace>;
}

/** Where a tab sits in its document: its index in tab order, and its outermost folder. */
export interface TabPlace {
    sortOrder: number;
    folder: string | null;
}

/** A studio to place, and the row it goes in. */
interface PlacementTarget extends TabPlace {
    insertableId: string;
    set: string;
    track: ReleaseTrackName;
    studioKey: string;
    /** The tab its row was placed from, where this release moves it to another. */
    previousElementId?: string;
}

interface PlacementPlan {
    targets: PlacementTarget[];
    /** Placed rows already matching their release, whose place in the group changed. */
    moved: ({ insertableId: string } & TabPlace)[];
    /** Placed rows no release names any more. */
    removed: string[];
}

/** Whether it wrote anything. A failure throws, leaving the group's studios as they were. */
export async function placeReleasedSets(
    ctx: LoadContext,
    group: PlacementGroup,
    options: PlacementOptions
): Promise<boolean> {
    const plan = await ctx.step.do(`place-plan-${group.groupId}`, () =>
        planPlacement(getDb(ctx.env.DB), group, options)
    );
    await Promise.all(
        plan.targets.map((target) => placeStudio(ctx, group, target))
    );
    if (plan.moved.length > 0 || plan.removed.length > 0) {
        await ctx.step.do(`place-group-${group.groupId}`, () =>
            savePlacedGroup(getDb(ctx.env.DB), plan)
        );
    }
    const thumbnailChanged = await ctx.step.do(
        `place-group-thumbnail-${group.groupId}`,
        () => placeGroupThumbnail(getDb(ctx.env.DB), group.groupId)
    );
    return (
        plan.targets.length > 0 ||
        plan.moved.length > 0 ||
        plan.removed.length > 0 ||
        thumbnailChanged
    );
}

/**
 * Points a group with no thumbnail, or a render's, at a placed studio's
 * current render: the same studio's, else its first. One a load took from
 * Onshape stays. Whether it changed.
 */
export async function placeGroupThumbnail(
    db: Db,
    groupId: string
): Promise<boolean> {
    const row = await db
        .select({
            largeThumbnailUrl: groups.largeThumbnailUrl,
            buildIssues: groups.buildIssues
        })
        .from(groups)
        .where(eq(groups.id, groupId))
        .get();
    if (!row) {
        return false;
    }
    const current =
        row.largeThumbnailUrl === null
            ? undefined
            : parseThumbnailUrl(row.largeThumbnailUrl);
    if (current !== undefined && current.renderer === undefined) {
        return false;
    }
    const studios = await db
        .select({
            elementId: insertables.elementId,
            microversionId: insertables.microversionId
        })
        .from(insertables)
        .where(
            and(
                eq(insertables.groupId, groupId),
                isNotNull(insertables.partSet)
            )
        )
        .orderBy(asc(insertables.sortOrder));
    const studio =
        studios.find(({ elementId }) => elementId === current?.elementId) ??
        studios.at(0);
    if (studio === undefined) {
        return false;
    }
    const urls = renderedThumbnailUrls(studio);
    if (urls.large === row.largeThumbnailUrl) {
        return false;
    }
    await db
        .update(groups)
        .set({
            smallThumbnailUrl: urls.small,
            largeThumbnailUrl: urls.large,
            buildIssues: clearBuildIssue(
                row.buildIssues,
                BuildIssueType.THUMBNAIL_FAILED
            )
        })
        .where(eq(groups.id, groupId));
    return true;
}

/**
 * Each studio keeps its row across releases: the one of its set and key, or,
 * before any, the row a load made of its frontend tab. A new studio gets a new
 * id, here, so a retried step reuses it.
 */
export async function planPlacement(
    db: Db,
    group: PlacementGroup,
    { force, tabPlaces }: PlacementOptions
): Promise<PlacementPlan> {
    const shown = group.isContributor
        ? await branchStudiosOf(db, group.libraryId, group.documentId)
        : await releasedStudiosOf(db, group.documentId);
    const studios = shown.sort(
        (a, b) =>
            a.set.localeCompare(b.set) ||
            a.studioKey.localeCompare(b.studioKey)
    );
    const rows = await db
        .select({
            id: insertables.id,
            documentId: insertables.documentId,
            versionId: insertables.versionId,
            elementId: insertables.elementId,
            microversionId: insertables.microversionId,
            partSet: insertables.partSet,
            studioKey: insertables.studioKey,
            sortOrder: insertables.sortOrder,
            folder: insertables.folder,
            replacedById: insertables.replacedById,
            isVisible: insertables.isVisible,
            buildIssues: insertables.buildIssues,
            largeThumbnailUrl: insertables.largeThumbnailUrl
        })
        .from(insertables)
        .where(eq(insertables.groupId, group.groupId));

    const byStudio = new Map(
        rows.flatMap((row) =>
            row.partSet ? [[`${row.partSet}/${row.studioKey}`, row]] : []
        )
    );
    const releasedSets = new Set(studios.map(({ set }) => set));
    const frontendTabs = new Set(
        studios.map(({ studio }) => studio.frontendElementId)
    );
    let next = Math.max(-1, ...rows.map((row) => row.sortOrder)) + 1;

    const kept = new Set<string>();
    const plan: PlacementPlan = { targets: [], moved: [], removed: [] };
    for (const { set, track, studioKey, studio, release } of studios) {
        const row = byStudio.get(`${set}/${studioKey}`);
        // A replaced part stays as it is, as in a load
        if (row?.replacedById) {
            continue;
        }
        const insertableId = row?.id ?? crypto.randomUUID();
        kept.add(insertableId);
        const tab = tabPlaces?.[studio.frontendElementId];
        const sortOrder = tab?.sortOrder ?? row?.sortOrder ?? next++;
        const folder = tab ? tab.folder : (row?.folder ?? null);
        const matches =
            row !== undefined &&
            row.partSet === set &&
            row.studioKey === studioKey &&
            row.documentId === release.source.documentId &&
            row.versionId === release.source.versionId &&
            row.elementId === studio.elementId &&
            row.microversionId === studio.microversionId &&
            row.isVisible &&
            isCurrentRender(row.largeThumbnailUrl) &&
            !hasBuildIssue(row.buildIssues, BuildIssueType.LOAD_FAILED);
        if (!matches || force) {
            plan.targets.push({
                insertableId,
                set,
                track,
                studioKey,
                sortOrder,
                folder,
                ...(row !== undefined &&
                    row.elementId !== studio.elementId && {
                        previousElementId: row.elementId
                    })
            });
        } else if (row.sortOrder !== sortOrder || row.folder !== folder) {
            plan.moved.push({ insertableId, sortOrder, folder });
        }
    }
    plan.removed = rows
        .filter(
            (row) =>
                !kept.has(row.id) &&
                row.replacedById === null &&
                ((row.partSet !== null && releasedSets.has(row.partSet)) ||
                    frontendTabs.has(row.elementId))
        )
        .map((row) => row.id);
    return plan;
}

/** Whether a row's thumbnail is this renderer's, not an older one's or Onshape's. */
function isCurrentRender(url: string | null): boolean {
    const subject = url === null ? undefined : parseThumbnailUrl(url);
    return subject?.renderer === RENDERER_VERSION;
}

/** What a placed studio's row is, read from its release in one step. */
interface PlacedRelease {
    name: string;
    elementPath: ElementPath;
    microversionId: string;
    /** Epoch ms: a step's result is persisted, and a Date isn't. */
    versionCreatedAt: number;
    partFiles: string;
    configuration: Configuration;
    partMetadata: PartMetadata;
    vendors: Vendor[];
    fastenInfo: FastenInfo | null;
}

async function placeStudio(
    ctx: LoadContext,
    group: PlacementGroup,
    target: PlacementTarget
): Promise<void> {
    const { insertableId, set, track, studioKey } = target;
    const placed = await ctx.step.do(`place-${insertableId}`, async () => {
        const found = await releasedStudio(
            getDb(ctx.env.DB),
            set,
            studioKey,
            track
        );
        if (!found) {
            throw new NonRetryableError(`Missing release: ${set}/${studioKey}`);
        }
        return nonRetryable(() => placedRelease(found));
    });

    const thumbnailUrls = await cachePartFilesSteps(
        ctx,
        {
            insertableId,
            release: placed.partFiles,
            studio: studioKey,
            subject: {
                elementId: placed.elementPath.elementId,
                microversionId: placed.microversionId
            }
        },
        placed.configuration
    );

    const insertableTarget: InsertableTarget = {
        insertableId,
        libraryId: group.libraryId,
        groupId: group.groupId,
        elementPath: placed.elementPath,
        elementWorkspacePath: placed.elementPath,
        versionCreatedAt: new Date(placed.versionCreatedAt),
        elementType: ElementType.PART_STUDIO,
        name: placed.name,
        microversionId: placed.microversionId,
        sortOrder: target.sortOrder,
        folder: target.folder ?? undefined
    };
    await ctx.step.do(`place-save-${insertableId}`, async () => {
        await saveInsertable(
            getDb(ctx.env.DB),
            insertableTarget,
            {
                vendors: placed.vendors,
                thumbnailUrls,
                fastenInfo: placed.fastenInfo,
                isOpenComposite: false,
                buildIssues: checkInsertable({
                    vendors: placed.vendors,
                    parameters: placed.configuration.parameters,
                    thumbnailUrls
                }),
                partMetadata: placed.partMetadata,
                configuration: placed.configuration
            },
            {
                set,
                studioKey,
                sortOrder: target.sortOrder,
                folder: target.folder
            }
        );
        if (target.previousElementId !== undefined) {
            await moveUsage(
                getDb(ctx.env.DB),
                group.libraryId,
                target.previousElementId,
                placed.elementPath.elementId
            );
        }
    });
}

/**
 * A placed studio, as a load stores a generated tab: the records are its
 * release's, and its fasten mate names the connector its feature makes.
 */
function placedRelease({
    set,
    studioKey,
    studio,
    release
}: ReleasedStudio): PlacedRelease {
    const { parameters, ...generated } = releasedConfiguration(
        studio,
        `${set}/${studioKey}`
    );
    const placed: PlacedRelease = {
        name: studio.name,
        elementPath: {
            documentId: release.source.documentId,
            instanceType: "v",
            instanceId: release.source.versionId,
            elementId: studio.elementId
        },
        microversionId: studio.microversionId,
        versionCreatedAt: new Date(release.releasedAt).getTime(),
        partFiles: release.partFiles,
        configuration: { parameters, records: generated.records },
        partMetadata: generated.partMetadata,
        vendors: generated.vendors,
        fastenInfo: studio.mateConnector
            ? {
                  mateConnectorId: `${studio.featureId}.${studio.mateConnector}`,
                  mateLocation: MateLocation.Feature,
                  path: []
              }
            : null
    };
    const bytes = new TextEncoder().encode(JSON.stringify(placed)).length;
    if (bytes > MAX_STEP_RESULT_BYTES) {
        throw new NonRetryableError(`Release too large: ${set}/${studioKey}`);
    }
    return placed;
}

async function savePlacedGroup(db: Db, plan: PlacementPlan): Promise<void> {
    const writes: BatchItem<"sqlite">[] = plan.moved.map(
        ({ insertableId, sortOrder, folder }) =>
            db
                .update(insertables)
                .set({ sortOrder, folder })
                .where(eq(insertables.id, insertableId))
    );
    // Configurations, saved parts and recents cascade.
    for (const ids of chunkForInArray(plan.removed)) {
        writes.push(db.delete(insertables).where(inArray(insertables.id, ids)));
    }
    await db.batch(writes as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
}

/** Runs `read` in a step, failing it at once on records it can't read, which every retry would read the same. */
function nonRetryable<T>(read: () => T): T {
    try {
        return read();
    } catch (error) {
        if (error instanceof GeneratedManifestError) {
            throw new NonRetryableError(error.message);
        }
        throw error;
    }
}
