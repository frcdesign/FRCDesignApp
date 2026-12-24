/**
 * The FeatureScripts tab's own tables, kept out of `db/schema.ts` because
 * nothing else reads them and they point at no library row.
 */

import {
    integer,
    primaryKey,
    sqliteTable,
    text
} from "drizzle-orm/sqlite-core";

/** One row: the frontend document, and the workspace **Open example** opens. */
export const featureScriptsDocument = sqliteTable("featurescripts_document", {
    documentId: text("document_id").primaryKey(),
    /** From a record's example; null until one names it. */
    workspaceId: text("workspace_id"),
    /** Bumped by every record and the owner's visibility choice; the list is cached under it. */
    cacheVersion: integer("cache_version").notNull().default(0)
});

/** One per released feature not deprecated. */
export const featureScripts = sqliteTable("featurescripts", {
    /** Kept across records for the same element, so urls and analytics stay put. */
    id: text("id")
        .primaryKey()
        .$defaultFn(() => crypto.randomUUID()),
    /** Its Feature Studio in the frontend document. */
    elementId: text("element_id").notNull().unique(),
    /** The version it is added from: its release's `source`. */
    sourceDocumentId: text("source_document_id").notNull(),
    sourceVersionId: text("source_version_id").notNull(),
    /** Its Feature Studio in that version. */
    sourceElementId: text("source_element_id").notNull(),
    /** Goes into the namespace a Part Studio imports the feature by. */
    microversionId: text("microversion_id").notNull(),
    /** The exported constant, which a Part Studio stores as the feature's type. */
    featureType: text("feature_type").notNull(),
    /** The Feature Type Name, never the tab's name. */
    name: text("name").notNull(),
    description: text("description").notNull(),
    /** As `fs release` tagged it, e.g. "1.3.0". */
    releaseVersion: text("release_version"),
    /** The released file on GitHub. */
    sourceUrl: text("source_url"),
    /** Whether it declares parts Auto Assembly places. */
    autoAssembly: integer("auto_assembly", { mode: "boolean" })
        .notNull()
        .default(false),
    /** The owner's choice, which a record never writes; a new feature starts shown. */
    isVisible: integer("is_visible", { mode: "boolean" })
        .notNull()
        .default(true),
    /** Its example Part Studio in the frontend, as its record names it; null for an example in code. */
    exampleElementId: text("example_element_id"),
    /** Its thumbnails are stored under this (`exampleSubject`): a hash of them for an example in code; null without any. */
    exampleMicroversionId: text("example_microversion_id"),
    /** Names its R2 object (`iconKey`); null without an icon. */
    iconHash: text("icon_hash")
});

export type FeatureScriptRow = typeof featureScripts.$inferSelect;

/** A row as a record writes it: the owner's choice and the id are kept. */
export type FeatureScriptValues = Omit<
    typeof featureScripts.$inferInsert,
    "id" | "isVisible"
>;

/** Who favorited what; a feature gone from the document takes its favorites with it. */
export const featureScriptFavorites = sqliteTable(
    "featurescript_favorites",
    {
        userId: text("user_id").notNull(),
        featureScriptId: text("featurescript_id")
            .notNull()
            .references(() => featureScripts.id, { onDelete: "cascade" }),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [primaryKey({ columns: [t.userId, t.featureScriptId] })]
);
