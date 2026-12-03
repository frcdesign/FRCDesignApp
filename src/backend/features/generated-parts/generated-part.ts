import { eq } from "drizzle-orm";
import { type Db } from "../../db/client";
import { configurations, groups, insertables } from "../../db/schema";
import { type ConfigurationParameter } from "../configurations/contract";
import { type ThumbnailSubject } from "../thumbnails/keys";
import { releasedPartSet } from "../releases/store";
import { getGeneratedSet } from "./store";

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
            partSet: insertables.partSet,
            studioKey: insertables.studioKey,
            isContributor: groups.isContributor
        })
        .from(insertables)
        .innerJoin(groups, eq(groups.id, insertables.groupId))
        .where(eq(insertables.id, insertableId))
        .get();
    if (!row?.partSet || !row.studioKey) return undefined;
    const release =
        (
            await releasedPartSet(
                db,
                row.partSet,
                row.isContributor ? "branch" : "released"
            )
        )?.partFiles ??
        (await getGeneratedSet(db, row.libraryId, row.partSet))?.catalog
            .partFiles;
    if (typeof release !== "string") return undefined;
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
        studio: row.studioKey,
        subject: {
            elementId: row.elementId,
            microversionId: row.microversionId
        },
        parameters
    };
}
