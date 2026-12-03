import { eq } from "drizzle-orm";
import fsToml from "../../../../fs.toml?raw";
import { getDb } from "../../db/client";
import type { PreviewSettings } from "./picker-contract";
import { previewSettings } from "./schema";

const DOCUMENT_URL = /\/documents\/([0-9a-f]{24})/;

/** fs.toml's backend document: everyone's FeatureScript document until they choose their own. */
export const BACKEND_DOCUMENT_ID = backendDocumentId(fsToml);

export function backendDocumentId(toml: string): string {
    const section = /\[documents\.backend\][^[]*?url\s*=\s*"([^"]+)"/.exec(
        toml
    );
    const id = section ? DOCUMENT_URL.exec(section[1])?.[1] : undefined;
    if (id === undefined) throw new Error("fs.toml names no backend document");
    return id;
}

/** What Create document names a contributor's document, in their account. */
export function contributorDocumentName(userName: string | undefined): string {
    return userName
        ? `FRCDesign FeatureScripts (${userName})`
        : "FRCDesign FeatureScripts";
}

export async function getPreviewSettings(
    db: D1Database,
    userId: string
): Promise<PreviewSettings> {
    const [row] = await getDb(db)
        .select()
        .from(previewSettings)
        .where(eq(previewSettings.userId, userId));
    return {
        featureScriptDocumentId:
            row?.featureScriptDocumentId ?? BACKEND_DOCUMENT_ID,
        isBackendDocument: !row?.featureScriptDocumentId
    };
}

/** undefined goes back to the backend document. */
export async function saveFeatureScriptDocument(
    db: D1Database,
    userId: string,
    documentId: string | undefined
): Promise<void> {
    await getDb(db)
        .insert(previewSettings)
        .values({ userId, featureScriptDocumentId: documentId ?? null })
        .onConflictDoUpdate({
            target: previewSettings.userId,
            set: { featureScriptDocumentId: documentId ?? null }
        });
}
