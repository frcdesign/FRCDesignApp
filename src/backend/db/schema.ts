import {
    sqliteTable,
    text,
    integer,
    unique,
    customType,
    primaryKey,
    index
} from "drizzle-orm/sqlite-core";
import { ElementType } from "../lib/onshape/element-type";
import { FastenInfo } from "../features/library/insertables/fasten";
import { DEFAULT_LIBRARY, LibraryId } from "../features/library/library-id";
import type { AdminTeamMember } from "../features/admin-team/contract";
import type { GeneratedFeature } from "../features/generated-parts/manifest";
import { Vendor } from "../features/library/vendors";
import {
    ConfigurationParameter,
    ConfigurationRecord,
    PartialSelection,
    PartMetadata
} from "../features/configurations/contract";
import { BuildIssue, knownBuildIssues } from "../features/build-checker/issues";
import type {
    ReleaseKind,
    ReleaseTrackName,
    StoredRelease
} from "../features/releases/record";
import type { StudioRecord } from "../../../fs/src/cli/release-record.ts";

/** A JSON column whose stored rows may predate its current shape. */
function upgradedJson<T>(upgrade: (stored: T) => T) {
    return customType<{ data: T; driverData: string }>({
        dataType: () => "text",
        toDriver: (value) => JSON.stringify(value),
        fromDriver: (value) => upgrade(JSON.parse(value) as T)
    });
}

/**
 * Filtered on read: a row keeps whatever checks the deploy that wrote it knew,
 * so it can name one since removed.
 */
const buildIssues = () =>
    upgradedJson<BuildIssue[]>(knownBuildIssues)("build_issues")
        .notNull()
        .default([]);

/**
 * Filtered on read: a record written before records carried their `values`
 * can't be matched to a selection, so it is dropped until a reload rewrites it.
 */
const configurationRecords = () =>
    upgradedJson<ConfigurationRecord[]>((records) =>
        records.filter((record) => "values" in record)
    )("records")
        .notNull()
        .default([]);

/** The pair Onshape renders for a group or an insertable; null until rendered. */
const thumbnailUrls = () => ({
    smallThumbnailUrl: text("small_thumbnail_url"),
    largeThumbnailUrl: text("large_thumbnail_url")
});

const libraryId = () => text("library_id").$type<LibraryId>().notNull();

/** Null before the first successful load. Failures are conveyed by build issues. */
const lastLoadedAt = () => integer("last_loaded_at", { mode: "timestamp_ms" });

/** When Onshape cut the pinned version. Null until there is one. */
const versionCreatedAt = () =>
    integer("version_created_at", { mode: "timestamp_ms" });

export const libraries = sqliteTable("libraries", {
    id: text("id").$type<LibraryId>().primaryKey(),
    // The search index is in R2, keyed by library id; see rebuildSearchDb.
    cacheVersion: integer("cache_version").notNull().default(0),
    // Null until the owner sets one; until then only the owner can edit.
    adminTeamId: text("admin_team_id"),
    // As of the last sync, replaced whole each time.
    adminTeam: text("admin_team", { mode: "json" })
        .$type<AdminTeamMember[]>()
        .notNull()
        .default([]),
    // Off, a webhook's new version loads at once instead of waiting for approval.
    holdNewVersions: integer("hold_new_versions", { mode: "boolean" })
        .notNull()
        .default(true)
});

/** Before a load pins a real version, so a failed group can still be retried. */
export const PLACEHOLDER_VERSION_ID = "placeholder";

export const groups = sqliteTable(
    "groups",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        libraryId: libraryId().references(() => libraries.id),
        name: text("name").notNull(),
        // The Onshape document this group was added from
        documentId: text("document_id").notNull(),
        versionId: text("version_id").notNull(),
        versionCreatedAt: versionCreatedAt(),
        sortAlphabetically: integer("sort_alphabetically", { mode: "boolean" })
            .notNull()
            .default(false),
        sortOrder: integer("sort_order").notNull().default(0),
        // Set by an admin: the document's folders divide the group.
        showFolders: integer("show_folders", { mode: "boolean" })
            .notNull()
            .default(false),
        // Whether a load has stored its insertables' folders, which a group shown by folder needs.
        foldersLoaded: integer("folders_loaded", { mode: "boolean" })
            .notNull()
            .default(false),
        ...thumbnailUrls(),
        buildIssues: buildIssues(),
        lastLoadedAt: lastLoadedAt(),
        // When a webhook last reported a version not yet loaded; null when none is held.
        heldAt: integer("held_at", { mode: "timestamp_ms" }),
        // A Preview's group of a contributor's document: it shows their pushed part sets, and is never loaded.
        isContributor: integer("is_contributor", { mode: "boolean" })
            .notNull()
            .default(false)
    },
    (t) => [unique().on(t.documentId, t.libraryId)]
);

export const insertables = sqliteTable(
    "insertables",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        elementId: text("element_id").notNull(),
        // The group this insertable belongs to (its primary parent).
        groupId: text("group_id")
            .notNull()
            .references(() => groups.id, { onDelete: "cascade" }),
        // The Onshape document the element lives in (kept for Onshape API calls).
        documentId: text("document_id").notNull(),
        libraryId: libraryId().references(() => libraries.id),
        name: text("name").notNull(),
        elementType: text("element_type").notNull().$type<ElementType>(),
        microversionId: text("microversion_id").notNull(),
        isVisible: integer("is_visible", { mode: "boolean" })
            .notNull()
            .default(false),
        isOpenComposite: integer("is_open_composite", { mode: "boolean" })
            .notNull()
            .default(false),
        // Set by an admin; kept across reloads.
        fastenDisabled: integer("fasten_disabled", { mode: "boolean" })
            .notNull()
            .default(false),
        // Set by an admin; kept across reloads.
        indexConfigurations: integer("index_configurations", {
            mode: "boolean"
        })
            .notNull()
            .default(false),
        // Set by an admin; kept across reloads.
        excludedParameterIds: text("excluded_parameter_ids", { mode: "json" })
            .$type<string[]>()
            .notNull()
            .default([]),
        versionId: text("version_id").notNull(),
        versionCreatedAt: versionCreatedAt(),
        sortOrder: integer("sort_order").notNull().default(0),
        // The outermost folder holding its tab; null at the document's top level.
        folder: text("folder"),
        vendors: text("vendors", { mode: "json" })
            .$type<Vendor[]>()
            .notNull()
            .default([]),
        ...thumbnailUrls(),
        fastenInfo: text("fasten_info", {
            mode: "json"
        }).$type<FastenInfo | null>(),
        // Null until probed; a configurable insertable left unindexed never is.
        partMetadata: text("part_metadata", {
            mode: "json"
        }).$type<PartMetadata | null>(),
        // The part set and studio a Part Studio `fs` generates is; null for one modeled by hand
        partSet: text("part_set"),
        studioKey: text("studio_key"),
        buildIssues: buildIssues(),
        lastLoadedAt: lastLoadedAt()
    },
    (t) => [unique().on(t.groupId, t.partSet, t.studioKey)]
);

// Its own table because `parameters` and `records` are large and would slow
// every scan of `insertables`.
export const configurations = sqliteTable("configurations", {
    insertableId: text("insertable_id")
        .primaryKey()
        .references(() => insertables.id, { onDelete: "cascade" }),
    parameters: text("parameters", { mode: "json" })
        .$type<ConfigurationParameter[]>()
        .notNull()
        .default([]),
    // Empty unless indexed; the default part is `insertables.partMetadata`.
    records: configurationRecords()
});

/**
 * A generated set's released manifest less its studios, as the last load of
 * the group releasing it read it: what Auto Assembly sizes fasteners by. The
 * studios themselves are the group's insertables.
 */
export const generatedSets = sqliteTable(
    "generated_sets",
    {
        libraryId: libraryId().references(() => libraries.id),
        // As the manifest's tab names it, `fasteners`
        set: text("set").notNull(),
        groupId: text("group_id")
            .notNull()
            .references(() => groups.id, { onDelete: "cascade" }),
        // Each studio's tab, feature and mate connector's id, by its key
        features: text("features", { mode: "json" })
            .$type<Record<string, GeneratedFeature>>()
            .notNull(),
        // Checked against its set's schema where it's read
        catalog: text("catalog", { mode: "json" }).$type<unknown>().notNull()
    },
    (t) => [primaryKey({ columns: [t.libraryId, t.set] })]
);

/**
 * The last release record of each kind, name and track this environment was
 * sent, less a part set's studios and render source. A part set's `frontend`
 * is its frontend document, which the groups it's placed in load.
 */
export const releases = sqliteTable(
    "releases",
    {
        kind: text("kind").notNull().$type<ReleaseKind>(),
        // A part set's name in fs.toml, or a FeatureScript's `frontendElementId`
        name: text("name").notNull(),
        track: text("track").notNull().$type<ReleaseTrackName>(),
        frontend: text("frontend"),
        record: text("record", { mode: "json" })
            .$type<StoredRelease>()
            .notNull(),
        storedAt: integer("stored_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [
        primaryKey({ columns: [t.kind, t.name, t.track] }),
        index("releases_frontend_idx").on(t.frontend)
    ]
);

/** Each studio of a part set's stored release, as its record holds it. */
export const releaseStudios = sqliteTable(
    "release_studios",
    {
        set: text("set").notNull(),
        track: text("track").notNull().$type<ReleaseTrackName>(),
        studioKey: text("studio_key").notNull(),
        studio: text("studio", { mode: "json" }).$type<StudioRecord>().notNull()
    },
    (t) => [primaryKey({ columns: [t.set, t.track, t.studioKey] })]
);

export const users = sqliteTable("users", {
    id: text("id").primaryKey(),
    // Unused, but SQLite can't drop a column in a foreign key, and D1 won't
    // rebuild the table while favorites reference it.
    libraryId: libraryId()
        .default(DEFAULT_LIBRARY)
        .references(() => libraries.id),
    // When they were first seen: their first tracked event, or first favorite.
    // Null for a row older than the column that no analytics rollup names.
    createdAt: integer("created_at", { mode: "timestamp_ms" })
});

export const favorites = sqliteTable(
    "favorites",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
        libraryId: libraryId().references(() => libraries.id),
        insertableId: text("insertable_id")
            .notNull()
            .references(() => insertables.id, { onDelete: "cascade" }),
        // Null for an insertable with nothing to configure.
        defaultSelection: text("default_selection", {
            mode: "json"
        }).$type<PartialSelection | null>(),
        sortOrder: integer("sort_order").notNull().default(0),
        // Null on rows older than the column.
        createdAt: integer("created_at", { mode: "timestamp_ms" })
    },
    (t) => [
        unique().on(t.userId, t.libraryId, t.insertableId),
        // Counting a part's favorites would otherwise scan every favorite.
        index("favorites_insertable_idx").on(t.insertableId)
    ]
);

/** One row per user, insertable and configuration, moved to the front by each insert. */
export const recentInserts = sqliteTable(
    "recent_inserts",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id").notNull(),
        libraryId: libraryId().references(() => libraries.id),
        insertableId: text("insertable_id")
            .notNull()
            .references(() => insertables.id, { onDelete: "cascade" }),
        // Empty for an insertable with nothing to configure: SQLite's unique lets nulls repeat.
        selection: text("selection", { mode: "json" })
            .$type<PartialSelection>()
            .notNull(),
        insertedAt: integer("inserted_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [
        // A collapsed selection has one spelling, so this is one row per configuration.
        unique().on(t.userId, t.insertableId, t.selection),
        index("recent_inserts_user_library_idx").on(
            t.userId,
            t.libraryId,
            t.insertedAt
        )
    ]
);

export enum WebhookSubject {
    DOCUMENT = "document",
    /** A library's admin team, heard about through its company. */
    TEAM = "team",
    /** The FeatureScripts frontend document, for its new versions. */
    FEATURESCRIPTS = "featurescripts"
}

/**
 * One per subject. The token is stored before Onshape answers the create,
 * since Onshape calls the url before then.
 */
export const onshapeWebhooks = sqliteTable(
    "onshape_webhooks",
    {
        subject: text("subject").$type<WebhookSubject>().notNull(),
        // The document's id, or the team's.
        subjectId: text("subject_id").notNull(),
        webhookId: text("webhook_id"),
        token: text("token").notNull().unique()
    },
    (t) => [primaryKey({ columns: [t.subject, t.subjectId] })]
);
