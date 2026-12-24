/** A FeatureScript's release record, stored as its row of the list. See docs/architecture/releases.md. */
import { eq, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { getDb } from "../../db/client";
import { insertables, releases } from "../../db/schema";
import type { AppBindings } from "../../lib/context";
import type {
    ExampleThumbnails,
    FeatureScriptRecord
} from "../../../../fs/src/cli/release-record.ts";
import { bumpLibraryVersion } from "../library/db";
import { pushFeatureScriptsChanged } from "../push/notify";
import type { StoredExample, StoredFeatureScript } from "../releases/record";
import { ThumbnailSize } from "../thumbnails/contract";
import { thumbnailKey } from "../thumbnails/keys";
import { deleteStaleThumbnails } from "../thumbnails/reconcile";
import { putThumbnail } from "../thumbnails/store";
import {
    type FeatureScriptValues,
    featureScripts,
    featureScriptsDocument
} from "./schema";
import {
    exampleSubject,
    getCacheVersion,
    ICON_PREFIX,
    iconKey
} from "./store";

/** An icon is stored before the row naming it, as a thumbnail is. */
const STALE_ICON_GRACE_MS = 60 * 60 * 1000;

/** The example a row shows: its Part Studio, if it has one, and what its thumbnails are stored under, if they are. */
type ShownExample = Partial<
    Pick<StoredExample, "elementId" | "microversionId">
>;

/** A released feature's row, from its record and the example it shows. */
export function releasedValues(
    record: StoredFeatureScript,
    example: ShownExample | undefined
): FeatureScriptValues {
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
        autoAssembly: record.autoAssembly,
        iconHash: record.iconHash ?? null,
        exampleElementId: example?.elementId ?? null,
        exampleMicroversionId: example?.microversionId ?? null
    };
}

/** The SHA-256 hex of an icon's SVG, which names it in R2. */
export function iconHash(svg: string): Promise<string> {
    return sha256(svg);
}

async function sha256(text: string): Promise<string> {
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(text)
    );
    return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

/** Each size of a stored example's thumbnail, by its key in a record. */
export const EXAMPLE_THUMBNAIL_SIZES = {
    small: ThumbnailSize.SMALL,
    large: ThumbnailSize.LARGE
} as const;

function fromBase64(text: string): ArrayBuffer {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0)).buffer;
}

/** An example's thumbnails, a PNG when `fs` drew them and a GIF from Onshape. */
async function putExample(
    env: AppBindings,
    elementId: string,
    microversionId: string,
    thumbnails: ExampleThumbnails,
    contentType?: string
): Promise<void> {
    for (const [key, size] of Object.entries(EXAMPLE_THUMBNAIL_SIZES)) {
        await putThumbnail(
            env.BLOB,
            thumbnailKey(elementId, microversionId, size),
            fromBase64(thumbnails[key as keyof ExampleThumbnails]),
            { microversionId, configurationKey: "" },
            contentType
        );
    }
}

/**
 * Stores the icon and the example's thumbnails, then the record and the
 * feature's row in one batch with a bumped cache version, and tells every
 * client. A deprecated record deletes the row, which clears the parts
 * suggesting it. A branch record with no example keeps the one its row shows,
 * and an example with no thumbnails keeps those its row has of it.
 */
export async function storeFeatureScript(
    env: AppBindings,
    documentId: string,
    record: FeatureScriptRecord
): Promise<void> {
    const db = getDb(env.DB);
    const { icon, example, drawnExample, ...rest } = record;
    let hash: string | undefined;
    if (icon !== undefined) {
        hash = await iconHash(icon);
        if (!(await env.BLOB.head(iconKey(hash)))) {
            await env.BLOB.put(iconKey(hash), icon, {
                httpMetadata: { contentType: "image/svg+xml" }
            });
        }
    }
    let storedExample: StoredExample | undefined;
    if (example !== undefined) {
        const { thumbnails, ...located } = example;
        if (thumbnails) {
            const { elementId, microversionId } = located;
            await putExample(env, elementId, microversionId, thumbnails);
        }
        storedExample = located;
    }
    let drawnHash: string | undefined;
    if (drawnExample !== undefined) {
        drawnHash = await sha256(drawnExample.small + drawnExample.large);
        await putExample(
            env,
            record.frontendElementId,
            drawnHash,
            drawnExample,
            "image/png"
        );
    }
    const stored: StoredFeatureScript = {
        ...rest,
        ...(hash && { iconHash: hash }),
        ...(storedExample && { example: storedExample })
    };

    const previous = await db
        .select()
        .from(featureScripts)
        .where(eq(featureScripts.elementId, record.frontendElementId))
        .get();
    const previousExample: ShownExample | undefined = previous && {
        elementId: previous.exampleElementId ?? undefined,
        microversionId: previous.exampleMicroversionId ?? undefined
    };
    let shown: ShownExample | undefined;
    if (drawnHash !== undefined) {
        shown = { microversionId: drawnHash };
    } else if (storedExample === undefined) {
        shown = record.track === "branch" ? previousExample : undefined;
    } else if (example?.thumbnails) {
        shown = storedExample;
    } else {
        const { elementId } = storedExample;
        shown =
            previousExample?.elementId === elementId
                ? previousExample
                : { elementId };
    }
    const values = releasedValues(stored, shown);
    // The libraries whose cached parts still name it, read before the delete clears them.
    const suggestingLibraries =
        record.deprecated && previous
            ? await db
                  .selectDistinct({ libraryId: insertables.libraryId })
                  .from(insertables)
                  .where(eq(insertables.suggestedFeatureScriptId, previous.id))
                  .all()
            : [];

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
            .values({
                documentId,
                workspaceId: storedExample?.workspaceId,
                cacheVersion: 1
            })
            .onConflictDoUpdate({
                target: featureScriptsDocument.documentId,
                set: {
                    ...(storedExample && {
                        workspaceId: storedExample.workspaceId
                    }),
                    cacheVersion: sql`${featureScriptsDocument.cacheVersion} + 1`
                }
            })
    ];
    await db.batch(writes as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
    for (const { libraryId } of suggestingLibraries) {
        await bumpLibraryVersion(db, libraryId);
    }
    await pushFeatureScriptsChanged(env, await getCacheVersion(db));

    // Not fatal: what's left behind goes with a later record's cleanup.
    try {
        await deleteStale(env, documentId, [
            previous?.exampleElementId,
            storedExample?.elementId,
            record.frontendElementId
        ]);
    } catch (error) {
        console.error("Failed to delete stale FeatureScripts files", error);
    }
}

/** Thumbnails of the examples named, and icons, that no row names any more, past a grace period. */
async function deleteStale(
    env: AppBindings,
    documentId: string,
    examples: (string | null | undefined)[]
): Promise<void> {
    const rows = await getDb(env.DB)
        .select({
            elementId: featureScripts.elementId,
            exampleElementId: featureScripts.exampleElementId,
            exampleMicroversionId: featureScripts.exampleMicroversionId,
            iconHash: featureScripts.iconHash
        })
        .from(featureScripts);
    await deleteStaleThumbnails(env.BLOB, getDb(env.DB), {
        documentId,
        elementIds: examples.filter((id): id is string => !!id),
        alsoLive: rows.flatMap((row) => exampleSubject(row) ?? [])
    });

    const liveIcons = new Set(
        rows.flatMap((row) => (row.iconHash ? [iconKey(row.iconHash)] : []))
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
