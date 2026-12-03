import { asc } from "drizzle-orm";
import { type Db } from "../../db/client";
import { featureScripts, featureScriptsDocument } from "./schema";
import { type FeatureScriptsOut } from "./contract";

/** Everything stored for icons, kept apart from thumbnails. */
export const ICON_PREFIX = "featurescript-icons/";

/** An icon by the SHA-256 hex of its SVG, so one is stored once and never changes. */
export function iconKey(hash: string): string {
    return `${ICON_PREFIX}${hash}.svg`;
}

/** The app url serving an icon; its hash makes it immutable. */
export function iconUrl(hash: string): string {
    return `/api/featurescripts/icons/${hash}`;
}

export async function getCacheVersion(db: Db): Promise<number> {
    const document = await db
        .select({ cacheVersion: featureScriptsDocument.cacheVersion })
        .from(featureScriptsDocument)
        .get();
    return document?.cacheVersion ?? 0;
}

export async function getFeatureScriptsOut(db: Db): Promise<FeatureScriptsOut> {
    const [document, rows] = await Promise.all([
        db.select().from(featureScriptsDocument).get(),
        db.select().from(featureScripts).orderBy(asc(featureScripts.sortOrder))
    ]);
    return {
        documentId: document?.documentId,
        workspaceId: document?.workspaceId ?? undefined,
        features: rows.map((row) => ({
            id: row.id,
            elementId: row.elementId,
            addedFrom: {
                documentId: row.sourceDocumentId,
                versionId: row.sourceVersionId,
                elementId: row.sourceElementId
            },
            name: row.name,
            description: row.description,
            category: row.category ?? undefined,
            releaseVersion: row.releaseVersion ?? undefined,
            sourceUrl: row.sourceUrl ?? undefined,
            isVisible: row.isVisible,
            iconUrl: row.iconHash ? iconUrl(row.iconHash) : undefined,
            exampleElementId: row.exampleElementId ?? undefined,
            thumbnailUrls: row.thumbnailUrls ?? undefined,
            problems: row.problems
        }))
    };
}
