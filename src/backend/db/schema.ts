import {
    type AnySQLiteColumn,
    sqliteTable,
    text,
    integer,
    unique,
    customType,
    primaryKey,
    index,
    uniqueIndex
} from "drizzle-orm/sqlite-core";
import { ElementType } from "../lib/onshape/element-type";
import { FastenInfo } from "../features/library/insertables/fasten";
import { DEFAULT_LIBRARY, LibraryId } from "../features/library/library-id";
import type { AdminTeamMember } from "../features/admin-team/contract";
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
import { featureScripts } from "../features/featurescripts/schema";
import {
    GenericVendorPolicy,
    OrganizationKind,
    Program,
    type OrganizationMember,
    type TeamColor,
    TeamRole
} from "../features/teams/contract";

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
        // Set by an admin; kept across reloads, and cleared with the FeatureScript it names.
        suggestedFeatureScriptId: text("suggested_featurescript_id").references(
            () => featureScripts.id,
            { onDelete: "set null" }
        ),
        // The part an admin replaced it with, which hides it; its row then outlives its tab.
        replacedById: text("replaced_by_id").references(
            (): AnySQLiteColumn => insertables.id,
            { onDelete: "set null" }
        ),
        // The part set and studio a Part Studio `fs` generates is; null for one modeled by hand
        partSet: text("part_set"),
        studioKey: text("studio_key"),
        buildIssues: buildIssues(),
        lastLoadedAt: lastLoadedAt()
    },
    (t) => [
        unique().on(t.groupId, t.partSet, t.studioKey),
        // Deleting a part would otherwise scan every other for ones it replaced.
        index("insertables_replaced_by_idx").on(t.replacedById)
    ]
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
    // rebuild the table while saved parts reference it.
    libraryId: libraryId()
        .default(DEFAULT_LIBRARY)
        .references(() => libraries.id),
    // When they were first seen: their first tracked event, or first saved part.
    // Null for a row older than the column that no analytics rollup names.
    createdAt: integer("created_at", { mode: "timestamp_ms" })
});

/** A part a user saved, under a name of their choosing; a part can be saved any number of times. */
export const savedParts = sqliteTable(
    "saved_parts",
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
        name: text("name").notNull(),
        // Null for an insertable with nothing to configure.
        selection: text("selection", {
            mode: "json"
        }).$type<PartialSelection | null>(),
        sortOrder: integer("sort_order").notNull().default(0),
        // Null on rows older than the column.
        createdAt: integer("created_at", { mode: "timestamp_ms" })
    },
    (t) => [
        index("saved_parts_user_library_idx").on(t.userId, t.libraryId),
        // Counting a part's saves would otherwise scan every saved part.
        index("saved_parts_insertable_idx").on(t.insertableId)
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
    TEAM = "team"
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

/** FIRST's list of teams, refreshed nightly; a team FIRST stops listing keeps its row. */
export const firstTeams = sqliteTable(
    "first_teams",
    {
        program: text("program").$type<Program>().notNull(),
        number: integer("number").notNull(),
        name: text("name").notNull(),
        city: text("city"),
        stateProvince: text("state_province"),
        country: text("country"),
        rookieYear: integer("rookie_year"),
        // The latest season FIRST listed it in, as FIRST numbers seasons.
        lastSeason: integer("last_season").notNull()
    },
    (t) => [primaryKey({ columns: [t.program, t.number] })]
);

/** A registered team. Unverified, so several may claim one FIRST number. */
export const teams = sqliteTable(
    "teams",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        program: text("program").$type<Program>().notNull(),
        number: integer("number").notNull(),
        membersEditFavorites: integer("members_edit_favorites", {
            mode: "boolean"
        })
            .notNull()
            .default(false),
        vendorRanking: text("vendor_ranking", { mode: "json" })
            .$type<Vendor[]>()
            .notNull()
            .default([]),
        colors: text("colors", { mode: "json" })
            .$type<TeamColor[]>()
            .notNull()
            .default([]),
        genericVendor: text("generic_vendor")
            .$type<GenericVendorPolicy>()
            .notNull()
            .default(GenericVendorPolicy.ANY),
        // Whether its robots in Aster change only by merging a proposal.
        protectsRobots: integer("protects_robots", { mode: "boolean" })
            .notNull()
            .default(false),
        // An Onshape team whose members are the team's admins; null for its organizations' admins.
        adminTeamId: text("admin_team_id"),
        adminTeamName: text("admin_team_name"),
        // The admin team's members as last synced.
        adminTeamMembers: text("admin_team_members", { mode: "json" })
            .$type<string[]>()
            .notNull()
            .default([]),
        registeredAt: integer("registered_at", {
            mode: "timestamp_ms"
        }).notNull(),
        registeredBy: text("registered_by").notNull(),
        // Whose robots it holds, for someone on their own; its program and number then mean nothing.
        soloUserId: text("solo_user_id")
    },
    (t) => [
        index("teams_first_idx").on(t.program, t.number),
        uniqueIndex("teams_solo_user_idx").on(t.soloUserId)
    ]
);

/**
 * An Onshape company registered to a team: every editor of its documents
 * joins, or only the members of one Onshape team in it (`subteam_id`).
 */
export const teamOrganizations = sqliteTable(
    "team_organizations",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id, { onDelete: "cascade" }),
        companyId: text("company_id").notNull(),
        kind: text("kind").$type<OrganizationKind>().notNull(),
        // As Onshape named it at registration.
        name: text("name").notNull(),
        // Empty for everyone in the organization: SQLite's unique lets nulls repeat.
        subteamId: text("subteam_id").notNull().default(""),
        // Its roster as last synced from Onshape: the subteam's members, or the company's people.
        members: text("members", { mode: "json" })
            .$type<OrganizationMember[]>()
            .notNull()
            .default([]),
        // When `members` was last read from Onshape; a company admin's launch syncs it a day on.
        syncedAt: integer("synced_at", { mode: "timestamp_ms" }).notNull(),
        registeredAt: integer("registered_at", {
            mode: "timestamp_ms"
        }).notNull(),
        registeredBy: text("registered_by").notNull()
    },
    (t) => [
        // An organization's editors, or a subteam, join one team.
        unique().on(t.companyId, t.subteamId),
        unique().on(t.teamId, t.companyId)
    ]
);

export const teamMembers = sqliteTable(
    "team_members",
    {
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id, { onDelete: "cascade" }),
        userId: text("user_id").notNull(),
        // What `applyRosters` makes of its organizations' rosters, its admin team and those invited.
        role: text("role").$type<TeamRole>().notNull(),
        joinedAt: integer("joined_at", { mode: "timestamp_ms" }).notNull(),
        // Their latest launch from one of its organizations' documents, or when they joined; orders their teams.
        lastSeenAt: integer("last_seen_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [
        primaryKey({ columns: [t.teamId, t.userId] }),
        index("team_members_user_idx").on(t.userId)
    ]
);

/** Someone who joined by the team's link or created it, which no sync from Onshape changes. */
export const teamInvitedMembers = sqliteTable(
    "team_invited_members",
    {
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id, { onDelete: "cascade" }),
        userId: text("user_id").notNull(),
        // As Onshape had it when they joined; an account's own name is shown over it.
        name: text("name"),
        role: text("role").$type<TeamRole>().notNull(),
        joinedAt: integer("joined_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [
        primaryKey({ columns: [t.teamId, t.userId] }),
        index("team_invited_members_user_idx").on(t.userId)
    ]
);

/** The link that joins a team: one at a time, for anyone it's sent to. */
export const teamInvites = sqliteTable("team_invites", {
    teamId: text("team_id")
        .primaryKey()
        .references(() => teams.id, { onDelete: "cascade" }),
    // Kept whole, so that an admin can copy the link again.
    token: text("token").notNull().unique(),
    createdBy: text("created_by").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull()
});

/** A team's favorites: a user's favorite's shape, owned by the team. */
export const teamFavorites = sqliteTable(
    "team_favorites",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id, { onDelete: "cascade" }),
        libraryId: libraryId().references(() => libraries.id),
        insertableId: text("insertable_id")
            .notNull()
            .references(() => insertables.id, { onDelete: "cascade" }),
        defaultSelection: text("default_selection", {
            mode: "json"
        }).$type<PartialSelection | null>(),
        sortOrder: integer("sort_order").notNull().default(0),
        createdBy: text("created_by").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [unique().on(t.teamId, t.libraryId, t.insertableId)]
);

/** What a team's members inserted in its context, one row per configuration. */
export const teamRecentInserts = sqliteTable(
    "team_recent_inserts",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id, { onDelete: "cascade" }),
        libraryId: libraryId().references(() => libraries.id),
        insertableId: text("insertable_id")
            .notNull()
            .references(() => insertables.id, { onDelete: "cascade" }),
        selection: text("selection", { mode: "json" })
            .$type<PartialSelection>()
            .notNull(),
        // Who inserted it last.
        userId: text("user_id").notNull(),
        insertedAt: integer("inserted_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [
        unique().on(t.teamId, t.insertableId, t.selection),
        index("team_recent_inserts_team_library_idx").on(
            t.teamId,
            t.libraryId,
            t.insertedAt
        )
    ]
);
