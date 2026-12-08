/**
 * The picker's settings, kept on staging, which grants what they name. Its own
 * table: nothing else reads it, and it points at no library row.
 */
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const previewSettings = sqliteTable("preview_settings", {
    userId: text("user_id").primaryKey(),
    /** The document Push FeatureScripts writes to; null for the backend document. */
    featureScriptDocumentId: text("feature_script_document_id")
});
