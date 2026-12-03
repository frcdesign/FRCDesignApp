import { eq } from "drizzle-orm";
import { type Db } from "../../db/client";
import { featureScripts } from "../featurescripts/schema";
import { type ReportedFeatureScript } from "./discord";

/** Links open on cad's own domain: a reporter's company domain means nothing to a reader. */
const ONSHAPE_ORIGIN = "https://cad.onshape.com";

export interface FoundFeatureScript extends ReportedFeatureScript {
    /** What analytics count reports by, as they count adds. */
    featureType: string;
}

/** The feature as it is added; undefined when it isn't listed. */
export async function findReportedFeatureScript(
    db: Db,
    featureScriptId: string
): Promise<FoundFeatureScript | undefined> {
    const row = await db
        .select({
            name: featureScripts.name,
            sourceDocumentId: featureScripts.sourceDocumentId,
            sourceVersionId: featureScripts.sourceVersionId,
            sourceElementId: featureScripts.sourceElementId,
            featureType: featureScripts.featureType,
            releaseVersion: featureScripts.releaseVersion,
            sourceUrl: featureScripts.sourceUrl
        })
        .from(featureScripts)
        .where(eq(featureScripts.id, featureScriptId))
        .get();
    if (!row) {
        return undefined;
    }
    return {
        name: row.name,
        featureType: row.featureType,
        releaseVersion: row.releaseVersion ?? undefined,
        url: `${ONSHAPE_ORIGIN}/documents/${row.sourceDocumentId}/v/${row.sourceVersionId}/e/${row.sourceElementId}`,
        sourceUrl: row.sourceUrl ?? undefined
    };
}
