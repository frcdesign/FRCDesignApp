/**
 * The PR environments' seed: the manifest's test documents, loaded in the seed
 * environment as the owner, stripped of everything a real person left, then
 * given made-up usage. CI exports its D1 and copies its thumbnails to the
 * seed archive (`SEED`), which every PR environment restores from. See
 * docs/architecture/environments.md, "The seed".
 */
import { eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as z from "zod";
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
import { rollupWrites } from "../analytics/rollups";
import * as analytics from "../analytics/schema";
import { rememberBackgroundSession } from "../auth/background-sessions";
import { getOnshapeApiFromSessionId } from "../auth/request-auth";
import { saveSession } from "../auth/session";
import { saveAdminTeam } from "../admin-team/store";
import { requestFeatureScriptsLoad } from "../featurescripts/load-claim";
import { featureScripts } from "../featurescripts/schema";
import { LibraryId } from "../library/library-id";
import { ensureLibrary } from "../library/db";
import { getJobStatus, requestReload } from "../load/jobs";
import { createShellGroup } from "../load/workflows";
import { BuildIssueType } from "../build-checker/issues";
import { removeWebhook } from "../webhooks/registration";
import { workspaceLinks } from "../version-manager/schema";
import { SEED_BLOB_PREFIX } from "./names";
import { syntheticEvents } from "./synthetic-analytics";

/** The session the seed's loads borrow: the owner's access token, which can't refresh. */
const SEED_SESSION_ID = "seed-owner";

/** Stands in for an admin team, whose one member is the owner. */
export const SEED_ADMIN_TEAM_ID = "seed-admin-team";

export const SeedGroup = z.object({
    libraryId: z.enum(LibraryId),
    documentId: z.string().min(1),
    /** The version it's pinned to; absent takes the latest, which the build reports. */
    versionId: z.string().min(1).optional()
});
export type SeedGroup = z.infer<typeof SeedGroup>;

export const SeedBuildIn = z.object({
    groups: z.array(SeedGroup).min(1),
    /** Loads the FeatureScripts frontend document too (`FEATURESCRIPTS_DOCUMENT_ID`). */
    featureScripts: z.boolean(),
    accessToken: z.string(),
    expiresAt: z.number()
});
export type SeedBuildIn = z.infer<typeof SeedBuildIn>;

/** Starts a load of every group, forced, under the owner's token. */
export async function startSeedBuild(
    env: AppBindings,
    input: SeedBuildIn
): Promise<void> {
    const owner = env.OWNER_USER_ID;
    if (!owner) throw new Error("The seed needs OWNER_USER_ID");
    await saveSession(env.KV, SEED_SESSION_ID, {
        accessToken: input.accessToken,
        refreshToken: "",
        expiresAt: input.expiresAt,
        userId: owner
    });
    // Loads, webhooks and the FeatureScripts load borrow the owner's session.
    await rememberBackgroundSession(env.KV, owner, SEED_SESSION_ID);
    for (const libraryId of Object.values(LibraryId)) {
        const libraryGroups = input.groups.filter(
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
            sessionId: SEED_SESSION_ID,
            forceReload: true
        });
    }
    if (input.featureScripts) {
        await requestFeatureScriptsLoad(env, {
            sessionId: SEED_SESSION_ID,
            force: true
        });
    }
}

export interface SeedGroupStatus {
    libraryId: LibraryId;
    documentId: string;
    /** What it loaded; the placeholder until it has. */
    versionId: string;
    failed: boolean;
}

export interface SeedStatus {
    /** A reload is still running or waiting. */
    busy: boolean;
    groups: SeedGroupStatus[];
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
    return {
        busy,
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
 * No session, webhook, user or real usage survives it.
 */
export async function finalizeSeed(
    env: AppBindings,
    pins: SeedGroup[],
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
    await unregisterSeedWebhooks(env);
    await env.KV.delete(`session:${SEED_SESSION_ID}`);
    if (env.OWNER_USER_ID) {
        await env.KV.delete(`background-session:${env.OWNER_USER_ID}`);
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

/** Their urls are the seed environment's, which no PR environment shares. */
async function unregisterSeedWebhooks(env: AppBindings): Promise<void> {
    const rows = await getDb(env.DB).select().from(onshapeWebhooks);
    if (rows.length === 0) return;
    try {
        const api = await getOnshapeApiFromSessionId(env.KV, SEED_SESSION_ID);
        for (const row of rows) {
            await removeWebhook(env, api, row.subject, row.subjectId);
        }
    } catch (error) {
        // Onshape drops a webhook whose deliveries fail, as the seed Worker's will once it's gone.
        console.warn("Left the seed's webhooks to Onshape", String(error));
    }
}

/** R2 lists at most 1,000; fewer keeps a page's copies well inside a Worker's subrequests. */
const COPY_PAGE = 100;

/**
 * Copies a page of objects from one bucket to another, renaming the
 * `fromPrefix` to `toPrefix`. CI calls again with `cursor` until it's absent.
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

/** Deletes a page of the archive's thumbnails, before a build copies its own; true once none are left. */
export async function clearArchivePage(seed: R2Bucket): Promise<boolean> {
    const page = await seed.list({ prefix: SEED_BLOB_PREFIX, limit: 1000 });
    if (page.objects.length > 0) {
        await seed.delete(page.objects.map((object) => object.key));
    }
    return !page.truncated && page.objects.length < 1000;
}
