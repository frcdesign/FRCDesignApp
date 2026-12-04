import {
    WorkflowEntrypoint,
    type WorkflowEvent,
    type WorkflowStep
} from "cloudflare:workers";
import { notInArray } from "drizzle-orm";
import type { AppBindings } from "../../lib/context";
import { getDb } from "../../db/client";
import { createLimiter, type Limiter } from "../../lib/limiter";
import type { OAuthApi } from "../../lib/onshape/client";
import {
    getContents,
    getDocument
} from "../../lib/onshape/endpoints/documents";
import { type ElementPath, toDefaultWorkspacePath } from "../../lib/onshape/path";
import type {
    OnshapeDocumentContents,
    OnshapeElement
} from "../../lib/onshape/types";
import { getBackgroundOnshapeApi } from "../auth/background-sessions";
import { getOnshapeApiFromSessionId } from "../auth/request-auth";
import { withoutDeprecated } from "../load/parse-document-contents";
import { ONSHAPE_STEP_RETRIES, uploadThumbnailsStep } from "../load/steps";
import { pushFeatureScriptsChanged } from "../push/notify";
import type { StoredFeatureScript } from "../releases/record";
import { listedFeatureScripts } from "../releases/store";
import type { ThumbnailUrls } from "../thumbnails/contract";
import { deleteStaleThumbnails } from "../thumbnails/reconcile";
import { uploadThumbnails } from "../thumbnails/store";
import { failFastOnLongLimits } from "../../lib/workflow-steps";
import {
    FeatureScriptProblem,
    FeatureScriptsLoadState,
    type FeatureScriptsLoadStatus
} from "./contract";
import { reportLoadStatus } from "./load-status";
import {
    claimLoad,
    LOAD_TURN_INTERVAL,
    type LoadFeatureScriptsParams,
    releaseLoad
} from "./load-claim";
import { type HandMade, releasedValues } from "./release";
import {
    type FeatureScriptRow,
    type FeatureScriptValues,
    featureScripts,
    featureScriptsDocument
} from "./schema";
import { ICON_PREFIX, iconKey } from "./store";
import { categoryOf, findExample, tabOrder } from "./workspace";

/** Onshape calls in flight at once; the frontend document has tens of features. */
const LOAD_CONCURRENCY = 10;

/** An icon is stored before the row naming it, as a thumbnail is. */
const STALE_ICON_GRACE_MS = 60 * 60 * 1000;

interface FeatureScriptsLoadContext {
    env: AppBindings;
    step: WorkflowStep;
    sessionId?: string;
    limit: Limiter;
    thumbnailLimit: Limiter;
    api?: Promise<OAuthApi>;
}

/** How a load that didn't throw ended. */
type LoadOutcome = Pick<
    FeatureScriptsLoadStatus,
    "state" | "featureCount" | "failedCount"
>;

function describeError(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/** The requester's session while it works, else the owner's; never a library team's. */
async function getApi(ctx: FeatureScriptsLoadContext): Promise<OAuthApi> {
    if (ctx.sessionId) {
        try {
            return await getOnshapeApiFromSessionId(ctx.env.KV, ctx.sessionId);
        } catch {
            // Signed out since asking; the owner's background session carries on.
        }
    }
    ctx.api ??= getBackgroundOnshapeApi(ctx.env, []).then((api) => {
        if (!api) {
            throw new Error("No owner session to load FeatureScripts with");
        }
        return api;
    });
    // A failure is retried by the step, so it must not be memoized.
    return ctx.api.catch((error: unknown) => {
        ctx.api = undefined;
        throw error;
    });
}

/** Reads the frontend workspace for what is made by hand: each released feature's example, category and place. */
export class LoadFeatureScriptsWorkflow extends WorkflowEntrypoint<
    AppBindings,
    LoadFeatureScriptsParams
> {
    async run(
        event: WorkflowEvent<LoadFeatureScriptsParams>,
        step: WorkflowStep
    ): Promise<void> {
        const documentId = this.env.FEATURESCRIPTS_DOCUMENT_ID;
        if (!documentId) {
            console.warn(
                "FEATURESCRIPTS_DOCUMENT_ID is unset; nothing to load"
            );
            await step.do("report-unset", () => {
                const now = Date.now();
                return reportLoadStatus(this.env, {
                    state: FeatureScriptsLoadState.FAILED,
                    startedAt: now,
                    finishedAt: now,
                    error: "FEATURESCRIPTS_DOCUMENT_ID is unset, so there is nothing to load."
                });
            });
            return;
        }
        const { instanceId } = event;
        for (let turn = 0; ; turn++) {
            if (turn > 0) {
                await step.sleep(`wait-${turn}`, LOAD_TURN_INTERVAL);
            }
            if (
                await step.do(`claim-${turn}`, () =>
                    claimLoad(this.env, instanceId)
                )
            ) {
                break;
            }
        }
        const ctx: FeatureScriptsLoadContext = {
            env: this.env,
            step: failFastOnLongLimits(step),
            sessionId: event.payload.sessionId,
            limit: createLimiter(LOAD_CONCURRENCY),
            thumbnailLimit: createLimiter(LOAD_CONCURRENCY)
        };
        const startedAt = await step.do("report-running", async () => {
            const now = Date.now();
            await reportLoadStatus(this.env, {
                state: FeatureScriptsLoadState.RUNNING,
                startedAt: now
            });
            return now;
        });
        try {
            const outcome = await loadFeatureScripts(
                ctx,
                documentId,
                event.payload.force
            );
            await step.do("report-done", () =>
                reportLoadStatus(this.env, {
                    ...outcome,
                    startedAt,
                    finishedAt: Date.now()
                })
            );
        } catch (error) {
            await step.do("report-failed", () =>
                reportLoadStatus(this.env, {
                    state: FeatureScriptsLoadState.FAILED,
                    startedAt,
                    finishedAt: Date.now(),
                    error: describeError(error)
                })
            );
            throw error;
        } finally {
            await step.do("release", () => releaseLoad(this.env, instanceId));
        }
    }
}

/** Where a feature's Feature Studio sits in the workspace, and what that finds of it. */
interface Placement {
    example?: OnshapeElement;
    category?: string;
    sortOrder: number;
}

/** A released feature, with what the workspace holds of it. */
interface ReleasedEntry extends Placement {
    record: StoredFeatureScript;
}

/** What the load starts from. */
interface ReadStored {
    workspaceId?: string;
    rows: FeatureScriptRow[];
    released: StoredFeatureScript[];
}

async function loadFeatureScripts(
    ctx: FeatureScriptsLoadContext,
    documentId: string,
    force: boolean
): Promise<LoadOutcome> {
    const { env, step } = ctx;
    const db = getDb(env.DB);

    const document = await step.do(
        "document",
        { retries: ONSHAPE_STEP_RETRIES },
        async () => getDocument(await getApi(ctx), { documentId })
    );
    const workspacePath = toDefaultWorkspacePath(document);
    if (!workspacePath) {
        throw new Error(`Document ${documentId} reports no default workspace`);
    }

    const stored = await step.do("read-stored", async (): Promise<ReadStored> => {
        const loadedDocument = await db
            .select()
            .from(featureScriptsDocument)
            .get();
        return {
            workspaceId: loadedDocument?.workspaceId ?? undefined,
            rows: await db.select().from(featureScripts),
            released: await listedFeatureScripts(db)
        };
    });

    const workspaceContents = await step.do(
        "workspace-contents",
        { retries: ONSHAPE_STEP_RETRIES },
        async () => getContents(await getApi(ctx), workspacePath)
    );
    const placementOf = placements(workspaceContents);
    const released: ReleasedEntry[] = stored.released
        .filter((record) => !record.deprecated)
        .map((record) => ({
            record,
            ...placementOf(record.frontendElementId, record.name)
        }));

    const storedByElement = new Map(
        stored.rows.map((row) => [row.elementId, row])
    );
    const elementPath = (tab: OnshapeElement): ElementPath => ({
        ...workspacePath,
        elementId: tab.id
    });

    // Features sharing an example share its thumbnail, rendered once.
    const thumbnails = new Map<string, Promise<ThumbnailUrls | null>>();
    const thumbnailOf = (example: OnshapeElement) => {
        const key = `${example.id}-${example.microversionId}`;
        let upload = thumbnails.get(key);
        if (!upload) {
            upload = uploadThumbnailsStep(ctx, `thumbnail-${key}`, async () =>
                uploadThumbnails(
                    env.BLOB,
                    await getApi(ctx),
                    elementPath(example),
                    elementPath(example),
                    example.microversionId,
                    force
                )
            );
            thumbnails.set(key, upload);
        }
        return upload;
    };
    /** The example's thumbnail, rendered again only when it changed or failed. */
    const thumbnailFor = async (
        entry: Placement,
        previous: FeatureScriptRow | undefined
    ): Promise<ThumbnailUrls | null> => {
        if (!entry.example) {
            return null;
        }
        const reload =
            force ||
            !previous ||
            previous.problems.includes(FeatureScriptProblem.LOAD_FAILED) ||
            previous.exampleElementId !== entry.example.id ||
            previous.exampleMicroversionId !== entry.example.microversionId;
        return reload ? thumbnailOf(entry.example) : previous.thumbnailUrls;
    };

    const handMade = new Map<string, HandMade>();
    const handMadeOf = async (
        elementId: string,
        entry: Placement
    ): Promise<HandMade> => {
        const value: HandMade = {
            exampleElementId: entry.example?.id ?? null,
            exampleMicroversionId: entry.example?.microversionId ?? null,
            thumbnailUrls: await thumbnailFor(
                entry,
                storedByElement.get(elementId)
            ),
            category: entry.category ?? null,
            sortOrder: entry.sortOrder
        };
        handMade.set(elementId, value);
        return value;
    };

    const values = await Promise.all(
        released.map(async (entry) =>
            releasedValues(
                entry.record,
                await handMadeOf(entry.record.frontendElementId, entry)
            )
        )
    );

    const failedCount = values.filter((value) =>
        value.problems?.includes(FeatureScriptProblem.LOAD_FAILED)
    ).length;
    if (
        !force &&
        stored.workspaceId === workspacePath.instanceId &&
        isUnchanged(stored.rows, values)
    ) {
        return {
            state: FeatureScriptsLoadState.UP_TO_DATE,
            featureCount: values.length,
            failedCount
        };
    }

    const saved = await step.do("save", () =>
        saveLoad(env, {
            documentId,
            workspaceId: workspacePath.instanceId,
            handMade: Object.fromEntries(handMade)
        })
    );
    await step.do("push", () => pushFeatureScriptsChanged(env));

    // Not fatal: anything left behind is cleaned up by the next load.
    try {
        await step.do("delete-stale", () =>
            deleteStale(env, documentId, stored.rows, saved)
        );
    } catch (error) {
        console.error("Failed to delete stale FeatureScripts files", error);
    }
    return {
        state: FeatureScriptsLoadState.LOADED,
        featureCount: saved.length,
        failedCount
    };
}

/** Finds a Feature Studio's example, category and place in the workspace. */
function placements(
    workspaceContents: OnshapeDocumentContents
): (elementId: string, name: string) => Placement {
    const current = withoutDeprecated(workspaceContents);
    const order = tabOrder(workspaceContents);
    return (elementId, name) => ({
        example: findExample(current, elementId, name),
        category: categoryOf(workspaceContents, elementId),
        sortOrder: order.get(elementId) ?? order.size
    });
}

/** Every row as the load would write it, so there is nothing to save. */
function isUnchanged(
    rows: FeatureScriptRow[],
    values: FeatureScriptValues[]
): boolean {
    if (rows.length !== values.length) {
        return false;
    }
    const byElement = new Map(rows.map((row) => [row.elementId, row]));
    return values.every((value) => {
        const row = byElement.get(value.elementId);
        return (
            !!row &&
            Object.entries(value).every(
                ([key, field]) =>
                    JSON.stringify(row[key as keyof FeatureScriptValues]) ===
                    JSON.stringify(field)
            )
        );
    });
}

interface SavedLoad {
    documentId: string;
    workspaceId: string;
    /** What the workspace holds of each feature it placed, by its Feature Studio. */
    handMade: Record<string, HandMade>;
}

/**
 * Every row at once, with the workspace and a bumped cache version, so a
 * reader sees one load or the other. Released features are written from the
 * records stored now, so a record posted during the load isn't undone.
 */
async function saveLoad(
    env: AppBindings,
    { documentId, workspaceId, handMade }: SavedLoad
): Promise<FeatureScriptValues[]> {
    const db = getDb(env.DB);
    const live = (await listedFeatureScripts(db)).filter(
        (record) => !record.deprecated
    );
    const values = live.flatMap((record) => {
        const made = handMade[record.frontendElementId];
        return made ? [releasedValues(record, made)] : [];
    });
    // A feature released during the load keeps the row its record wrote.
    const kept = [
        ...new Set([
            ...values.map((value) => value.elementId),
            ...live.map((record) => record.frontendElementId)
        ])
    ];
    const previous = await db.select().from(featureScriptsDocument).get();
    await db.batch([
        kept.length > 0
            ? db
                  .delete(featureScripts)
                  .where(notInArray(featureScripts.elementId, kept))
            : db.delete(featureScripts),
        // A new feature starts visible; a load never writes the owner's choice.
        ...values.map((value) =>
            db.insert(featureScripts).values(value).onConflictDoUpdate({
                target: featureScripts.elementId,
                set: value
            })
        ),
        db.delete(featureScriptsDocument),
        db.insert(featureScriptsDocument).values({
            documentId,
            workspaceId,
            cacheVersion: (previous?.cacheVersion ?? 0) + 1
        })
    ]);
    return values;
}

/** Thumbnails and icons that no row names any more, past a grace period. */
async function deleteStale(
    env: AppBindings,
    documentId: string,
    before: FeatureScriptRow[],
    after: FeatureScriptValues[]
): Promise<void> {
    const examples = [...before, ...after].flatMap((row) =>
        row.exampleElementId ? [row.exampleElementId] : []
    );
    await deleteStaleThumbnails(env.BLOB, getDb(env.DB), {
        documentId,
        elementIds: examples,
        alsoLive: after.flatMap((row) =>
            row.exampleElementId && row.exampleMicroversionId
                ? [
                      {
                          elementId: row.exampleElementId,
                          microversionId: row.exampleMicroversionId
                      }
                  ]
                : []
        )
    });

    const liveIcons = new Set(
        after.flatMap((row) =>
            row.iconHash ? [iconKey(row.iconHash)] : []
        )
    );
    const now = Date.now();
    let cursor: string | undefined;
    do {
        const listed = await env.BLOB.list({ prefix: ICON_PREFIX, cursor });
        const stale = listed.objects
            .filter(
                (object) =>
                    !liveIcons.has(object.key) &&
                    now - object.uploaded.getTime() >= STALE_ICON_GRACE_MS
            )
            .map((object) => object.key);
        if (stale.length > 0) {
            await env.BLOB.delete(stale);
        }
        cursor = listed.truncated ? listed.cursor : undefined;
    } while (cursor);
}
