import { eq } from "drizzle-orm";
import { type Db } from "../../db/client";
import { configurations, generatedSets, insertables } from "../../db/schema";
import { type ConfigurationParameter } from "../configurations/contract";
import { type ThumbnailSubject } from "../thumbnails/keys";

/** A generated insertable, as the parts cache knows it: its release's folder and its studio there. */
export interface GeneratedPart {
    libraryId: string;
    release: string;
    studio: string;
    /** Its tab at the microversion loaded, where its files are served from. */
    subject: ThumbnailSubject;
    parameters: ConfigurationParameter[];
}

/** An insertable's generated part; undefined for any other, or one whose release names no folder. */
export async function generatedPartOf(
    db: Db,
    insertableId: string
): Promise<GeneratedPart | undefined> {
    const row = await db
        .select({
            libraryId: insertables.libraryId,
            elementId: insertables.elementId,
            microversionId: insertables.microversionId,
            isGenerated: insertables.isGenerated
        })
        .from(insertables)
        .where(eq(insertables.id, insertableId))
        .get();
    if (!row?.isGenerated) return undefined;
    const sets = await db
        .select({
            features: generatedSets.features,
            catalog: generatedSets.catalog
        })
        .from(generatedSets)
        .where(eq(generatedSets.libraryId, row.libraryId));
    for (const set of sets) {
        const studio = Object.entries(set.features).find(
            ([, feature]) => feature.elementId === row.elementId
        )?.[0];
        const release = (set.catalog as Record<string, unknown>).partFiles;
        if (studio === undefined || typeof release !== "string") continue;
        const parameters =
            (
                await db
                    .select({ parameters: configurations.parameters })
                    .from(configurations)
                    .where(eq(configurations.insertableId, insertableId))
                    .get()
            )?.parameters ?? [];
        return {
            libraryId: row.libraryId,
            release,
            studio,
            subject: {
                elementId: row.elementId,
                microversionId: row.microversionId
            },
            parameters
        };
    }
    return undefined;
}
