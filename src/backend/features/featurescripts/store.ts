import { type Db } from "../../db/client";
import { thumbnailUrls } from "../thumbnails/store";
import { placementOf } from "./categories";
import {
    FeatureScriptProblem,
    type FeatureScriptOut,
    type FeatureScriptsOut
} from "./contract";
import { type FeatureScriptRow, featureScripts, featureScriptsDocument } from "./schema";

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
        db.select().from(featureScripts)
    ]);
    const features = rows
        .map((row) => ({ row, placement: placementOf(row.featureType) }))
        .sort(
            (a, b) =>
                a.placement.sortOrder - b.placement.sortOrder ||
                a.row.name.localeCompare(b.row.name)
        )
        .map(({ row, placement }) => featureScriptOut(row, placement.category));
    return {
        documentId: document?.documentId,
        workspaceId: document?.workspaceId ?? undefined,
        features
    };
}

function featureScriptOut(
    row: FeatureScriptRow,
    category: FeatureScriptOut["category"]
): FeatureScriptOut {
    const hasExample =
        row.exampleElementId !== null && row.exampleMicroversionId !== null;
    const problems: FeatureScriptProblem[] = [];
    if (!hasExample) {
        problems.push(FeatureScriptProblem.NO_EXAMPLE);
    }
    if (row.iconHash === null) {
        problems.push(FeatureScriptProblem.NO_ICON);
    }
    if (category === undefined) {
        problems.push(FeatureScriptProblem.NO_CATEGORY);
    }
    return {
        id: row.id,
        elementId: row.elementId,
        addedFrom: {
            documentId: row.sourceDocumentId,
            versionId: row.sourceVersionId,
            elementId: row.sourceElementId
        },
        featureType: row.featureType,
        name: row.name,
        description: row.description,
        category,
        releaseVersion: row.releaseVersion ?? undefined,
        sourceUrl: row.sourceUrl ?? undefined,
        isVisible: row.isVisible,
        iconUrl: row.iconHash ? iconUrl(row.iconHash) : undefined,
        exampleElementId: row.exampleElementId ?? undefined,
        thumbnailUrls: hasExample
            ? thumbnailUrls(row.exampleElementId!, row.exampleMicroversionId!)
            : undefined,
        problems
    };
}
