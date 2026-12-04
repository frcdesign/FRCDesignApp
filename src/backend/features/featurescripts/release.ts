/** A FeatureScript's release record, stored as its row of the list. See docs/architecture/releases.md. */
import { eq, max, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { getDb } from "../../db/client";
import { releases } from "../../db/schema";
import type { AppBindings } from "../../lib/context";
import type { FeatureScriptRecord } from "../../../../fs/src/cli/release-record.ts";
import { pushFeatureScriptsChanged } from "../push/notify";
import type { StoredFeatureScript } from "../releases/record";
import type { ThumbnailUrls } from "../thumbnails/contract";
import { FeatureScriptProblem } from "./contract";
import {
    type FeatureScriptRow,
    type FeatureScriptValues,
    featureScripts,
    featureScriptsDocument
} from "./schema";
import { iconKey } from "./store";

/** What a load reads of a feature from the frontend workspace, by hand-made tabs and folders. */
export interface HandMade {
    exampleElementId: string | null;
    exampleMicroversionId: string | null;
    thumbnailUrls: ThumbnailUrls | null;
    category: string | null;
    sortOrder: number;
}

/** A released feature's row: the record's fields, and what the workspace holds of it. */
export function releasedValues(
    record: StoredFeatureScript,
    handMade: HandMade
): FeatureScriptValues {
    const problems: FeatureScriptProblem[] = [];
    if (!handMade.exampleElementId) {
        problems.push(FeatureScriptProblem.NO_EXAMPLE);
    }
    if (!record.iconHash) {
        problems.push(FeatureScriptProblem.NO_ICON);
    }
    if (handMade.exampleElementId && !handMade.thumbnailUrls) {
        problems.push(FeatureScriptProblem.LOAD_FAILED);
    }
    return {
        elementId: record.frontendElementId,
        sourceDocumentId: record.source.documentId,
        sourceVersionId: record.source.versionId,
        sourceElementId: record.elementId,
        microversionId: record.microversionId,
        featureType: record.featureType,
        name: record.name,
        description: record.description,
        releaseVersion:
            typeof record.version === "string" ? record.version : null,
        sourceUrl: record.sourceUrl ?? null,
        iconHash: record.iconHash ?? null,
        problems,
        ...handMade
    };
}

export function handMadeOf(row: FeatureScriptRow): HandMade {
    return {
        exampleElementId: row.exampleElementId,
        exampleMicroversionId: row.exampleMicroversionId,
        thumbnailUrls: row.thumbnailUrls,
        category: row.category,
        sortOrder: row.sortOrder
    };
}

/** The SHA-256 hex of an icon's SVG, which names it in R2. */
export async function iconHash(svg: string): Promise<string> {
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(svg)
    );
    return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

/**
 * Stores the icon, then the record and the feature's row in one batch with a
 * bumped cache version, and tells every client. A deprecated record deletes
 * the row. A new feature has nothing from the workspace until the owner's
 * **Reload**: it goes last, at the top level, with no example.
 */
export async function storeFeatureScript(
    env: AppBindings,
    documentId: string,
    record: FeatureScriptRecord
): Promise<void> {
    const db = getDb(env.DB);
    const { icon, ...rest } = record;
    let hash: string | undefined;
    if (icon !== undefined) {
        hash = await iconHash(icon);
        if (!(await env.BLOB.head(iconKey(hash)))) {
            await env.BLOB.put(iconKey(hash), icon, {
                httpMetadata: { contentType: "image/svg+xml" }
            });
        }
    }
    const stored: StoredFeatureScript = {
        ...rest,
        ...(hash && { iconHash: hash })
    };

    const previous = await db
        .select()
        .from(featureScripts)
        .where(eq(featureScripts.elementId, record.frontendElementId))
        .get();
    const handMade: HandMade = previous
        ? handMadeOf(previous)
        : {
              exampleElementId: null,
              exampleMicroversionId: null,
              thumbnailUrls: null,
              category: null,
              sortOrder:
                  ((
                      await db
                          .select({ last: max(featureScripts.sortOrder) })
                          .from(featureScripts)
                          .get()
                  )?.last ?? -1) + 1
          };
    const values = releasedValues(stored, handMade);

    const row = {
        kind: record.kind,
        name: record.frontendElementId,
        track: record.track,
        record: stored,
        storedAt: new Date()
    };
    const writes: BatchItem<"sqlite">[] = [
        db
            .insert(releases)
            .values(row)
            .onConflictDoUpdate({
                target: [releases.kind, releases.name, releases.track],
                set: row
            }),
        record.deprecated
            ? db
                  .delete(featureScripts)
                  .where(eq(featureScripts.elementId, record.frontendElementId))
            : db.insert(featureScripts).values(values).onConflictDoUpdate({
                  target: featureScripts.elementId,
                  set: values
              }),
        db
            .insert(featureScriptsDocument)
            .values({ documentId, cacheVersion: 1 })
            .onConflictDoUpdate({
                target: featureScriptsDocument.documentId,
                set: {
                    cacheVersion: sql`${featureScriptsDocument.cacheVersion} + 1`
                }
            })
    ];
    await db.batch(writes as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
    await pushFeatureScriptsChanged(env);
}
