/**
 * The Previews' seed: seed.toml's test documents, loaded in the seed's Preview
 * as the owner, signed in through staging, stripped of everything a real person
 * left, then given made-up usage. The Preview copies its thumbnails to the seed
 * archive (`SEED`), and Rebuild seed exports its D1 there; every Preview
 * restores from it. See docs/architecture/environments.md, "The seed".
 */
import { eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { getDb } from "../../db/client";
import {
    favorites,
    groups,
    insertables,
    libraries,
    onshapeWebhooks,
    recentInserts,
    users
} from "../../db/schema";
import type { AppBindings } from "../../lib/context";
import { kvStore } from "../../lib/kv-store";
import { rollupWrites } from "../analytics/rollups";
import * as analytics from "../analytics/schema";
import { rememberBackgroundSession } from "../auth/background-sessions";
import { saveAdminTeam } from "../admin-team/store";
import { BuildIssueType } from "../build-checker/issues";
import { requestFeatureScriptsLoad } from "../featurescripts/load-claim";
import { featureScripts } from "../featurescripts/schema";
import { LibraryId } from "../library/library-id";
import { ensureLibrary } from "../library/db";
import { getJobStatus, requestReload } from "../load/jobs";
import { createShellGroup } from "../load/workflows";
import { copyReleases } from "../releases/copy";
import { releasedPartFiles } from "../releases/store";
import { renderSourceKey } from "../generated-parts/render-contract";
import { workspaceLinks } from "../version-manager/schema";
import { PRODUCTION_URL } from "./names";
import type { SeedStatus } from "./seed-contract";
import type { Manifest, ManifestGroup } from "./seed-manifest";
import { syntheticEvents } from "./synthetic-analytics";

/** Stands in for an admin team, whose one member is the owner. */
export const SEED_ADMIN_TEAM_ID = "seed-admin-team";

/** Where the seed archive keeps the thumbnails; its D1 export is `d1.sql`. */
export const SEED_BLOB_PREFIX = "blob/";

/** Where the seed archive keeps the released sets' render sources, by their keys in `PARTS`. */
export const SEED_PARTS_PREFIX = "parts/";

/** How far the seed's Preview has got, for Rebuild seed to poll. */
interface SeedState {
    finalized?: boolean;
    archived?: boolean;
}

const seedState = kvStore<SeedState>("seed-state");
const SEED_STATE_ID = "seed";

/**
 * Copies production's releases, then starts a forced load of every group, as
 * the owner's session. The loads place the released sets.
 */
export async function startSeedBuild(
    env: AppBindings,
    manifest: Manifest,
    ownerSessionId: string
): Promise<void> {
    const owner = env.OWNER_USER_ID;
    if (!owner) throw new Error("The seed needs OWNER_USER_ID");
    // Loads and the FeatureScripts load borrow the owner's session.
    await rememberBackgroundSession(env.KV, owner, ownerSessionId);
    await seedState.put(env.KV, SEED_STATE_ID, {});
    await copyReleases(env, PRODUCTION_URL);
    for (const libraryId of Object.values(LibraryId)) {
        const libraryGroups = manifest.groups.filter(
            (group) => group.libraryId === libraryId
        );
        if (libraryGroups.length === 0) continue;
        await ensureLibrary(getDb(env.DB), libraryId);
        const groupIds: string[] = [];
        for (const group of libraryGroups) {
            const groupId = crypto.randomUUID();
            await createShellGroup(env, {
                groupId,
                documentId: group.documentId,
                documentName: group.documentId,
                libraryId
            });
            groupIds.push(groupId);
        }
        await requestReload(env, {
            libraryId,
            groupIds,
            sessionId: ownerSessionId,
            forceReload: true
        });
    }
    if (manifest.featureScriptsDocumentId !== undefined) {
        await requestFeatureScriptsLoad(env, {
            sessionId: ownerSessionId,
            force: true
        });
    }
}

export async function getSeedStatus(env: AppBindings): Promise<SeedStatus> {
    let busy = false;
    for (const libraryId of Object.values(LibraryId)) {
        const status = await getJobStatus(env, libraryId);
        busy ||= status.loadingGroupIds.length > 0;
    }
    const rows = await getDb(env.DB)
        .select({
            libraryId: groups.libraryId,
            documentId: groups.documentId,
            versionId: groups.versionId,
            buildIssues: groups.buildIssues
        })
        .from(groups);
    const state = (await seedState.get(env.KV, SEED_STATE_ID)) ?? {};
    return {
        busy,
        finalized: state.finalized ?? false,
        archived: state.archived ?? false,
        groups: rows.map((row) => ({
            libraryId: row.libraryId,
            documentId: row.documentId,
            versionId: row.versionId,
            failed: row.buildIssues.some(
                (issue) =>
                    issue.type === BuildIssueType.LOAD_FAILED ||
                    issue.type === BuildIssueType.NOT_LOADED ||
                    issue.type === BuildIssueType.INSERTABLES_FAILED
            )
        }))
    };
}

/** A group that loaded another version than its pin. */
export interface PinMismatch {
    libraryId: LibraryId;
    documentId: string;
    pinned: string;
    loaded: string;
}

export interface SeedFinalized {
    mismatches: PinMismatch[];
    events: number;
}

/**
 * Leaves only what the seed may hold: the libraries, groups, parts and
 * FeatureScripts loaded, the owner as each library's admin, and made-up usage.
 * No webhook, user or real usage survives it, and KV isn't archived.
 */
export async function finalizeSeed(
    env: AppBindings,
    pins: ManifestGroup[],
    now = Date.now()
): Promise<SeedFinalized> {
    const db = getDb(env.DB);
    const status = await getSeedStatus(env);
    const mismatches: PinMismatch[] = [];
    for (const pin of pins) {
        const loaded = status.groups.find(
            (group) =>
                group.libraryId === pin.libraryId &&
                group.documentId === pin.documentId
        );
        if (pin.versionId && loaded && loaded.versionId !== pin.versionId) {
            mismatches.push({
                libraryId: pin.libraryId,
                documentId: pin.documentId,
                pinned: pin.versionId,
                loaded: loaded.versionId
            });
        }
    }
    await db.batch([
        db.delete(onshapeWebhooks),
        db.delete(favorites),
        db.delete(recentInserts),
        db.delete(users),
        db.delete(workspaceLinks),
        ...ANALYTICS_TABLES.map((table) => db.delete(table))
    ]);
    for (const libraryId of Object.values(LibraryId)) {
        if (!env.OWNER_USER_ID) break;
        await ensureLibrary(db, libraryId);
        await db
            .update(libraries)
            .set({ adminTeamId: SEED_ADMIN_TEAM_ID })
            .where(eq(libraries.id, libraryId));
        await saveAdminTeam(env, libraryId, [
            { userId: env.OWNER_USER_ID, isTeamAdmin: true }
        ]);
    }
    const parts = await db
        .select({
            libraryId: insertables.libraryId,
            insertableId: insertables.id,
            documentId: insertables.documentId,
            elementId: insertables.elementId
        })
        .from(insertables)
        .where(eq(insertables.isVisible, true));
    const features = await db
        .select({ name: featureScripts.name })
        .from(featureScripts);
    const events = syntheticEvents(
        parts,
        now,
        features.map((feature) => feature.name)
    );
    const writes = events.flatMap((event) => rollupWrites(db, event, []));
    for (let at = 0; at < writes.length; at += ROLLUP_BATCH) {
        await db.batch(
            writes.slice(at, at + ROLLUP_BATCH) as [
                BatchItem<"sqlite">,
                ...BatchItem<"sqlite">[]
            ]
        );
    }
    await seedState.put(env.KV, SEED_STATE_ID, { finalized: true });
    return { mismatches, events: events.length };
}

/** D1 runs a batch in one transaction; this keeps each well inside its limits. */
const ROLLUP_BATCH = 200;

const ANALYTICS_TABLES = [
    analytics.dailyMetrics,
    analytics.dailyTargetMetrics,
    analytics.dailySourceMetrics,
    analytics.insertableStats,
    analytics.dailyInsertableMetrics,
    analytics.dailyInsertableUsers,
    analytics.dailyConfigurationMetrics,
    analytics.dailyUserActivity,
    analytics.dailyAppOpens,
    analytics.userStats,
    analytics.dailyVersionMetrics,
    analytics.dailyAssemblyRunMetrics,
    analytics.dailyAssemblyOptionMetrics,
    analytics.dailyAssemblyHoleMetrics,
    analytics.dailyAssemblyStackMetrics,
    analytics.dailyAssemblyCheckProblems,
    analytics.dailyReportMetrics,
    analytics.dailyFeatureScriptMetrics,
    analytics.dailyFeatureScriptUsers,
    analytics.dailyFeatureUsers
];

/** Marks the archive's thumbnails complete, once the last page is copied. */
export async function markArchived(kv: KVNamespace): Promise<void> {
    await seedState.put(kv, SEED_STATE_ID, { finalized: true, archived: true });
}

/** Copies each released set's render source to the archive, in place of the last build's. */
export async function archiveRenderSources(
    env: AppBindings,
    archive: R2Bucket
): Promise<void> {
    while (!(await deletePage(archive, SEED_PARTS_PREFIX))) {
        // The last build's go first.
    }
    for (const partFiles of await releasedPartFiles(getDb(env.DB))) {
        const key = renderSourceKey(partFiles);
        const source = await env.PARTS.get(key);
        if (!source) continue;
        await archive.put(SEED_PARTS_PREFIX + key, source.body, {
            httpMetadata: source.httpMetadata
        });
    }
}

/** Copies the archive's render sources into a Preview's parts cache. */
export async function restoreRenderSources(
    archive: R2Bucket,
    parts: R2Bucket
): Promise<void> {
    let cursor: string | undefined;
    do {
        ({ cursor } = await copyObjectsPage(
            archive,
            parts,
            SEED_PARTS_PREFIX,
            "",
            cursor
        ));
    } while (cursor !== undefined);
}

/** R2 lists at most 1,000; fewer keeps a page's copies well inside a Worker's subrequests. */
const COPY_PAGE = 100;

/**
 * Copies a page of objects from one bucket to another, renaming the
 * `fromPrefix` to `toPrefix`. Called again with `cursor` until it's absent.
 */
export async function copyObjectsPage(
    from: R2Bucket,
    to: R2Bucket,
    fromPrefix: string,
    toPrefix: string,
    cursor?: string
): Promise<{ copied: number; cursor?: string }> {
    const page = await from.list({
        prefix: fromPrefix,
        cursor,
        limit: COPY_PAGE
    });
    for (const object of page.objects) {
        const body = await from.get(object.key);
        if (!body) continue;
        await to.put(
            toPrefix + object.key.slice(fromPrefix.length),
            body.body,
            {
                httpMetadata: body.httpMetadata,
                customMetadata: body.customMetadata
            }
        );
    }
    return {
        copied: page.objects.length,
        cursor: page.truncated ? page.cursor : undefined
    };
}

/** R2 deletes at most 1,000 keys a call. */
const DELETE_PAGE = 1000;

/** Deletes a page of objects under `prefix`; true once none are left. */
export async function deletePage(
    bucket: R2Bucket,
    prefix = ""
): Promise<boolean> {
    const page = await bucket.list({ prefix, limit: DELETE_PAGE });
    if (page.objects.length > 0) {
        await bucket.delete(page.objects.map((object) => object.key));
    }
    return !page.truncated && page.objects.length < DELETE_PAGE;
}
