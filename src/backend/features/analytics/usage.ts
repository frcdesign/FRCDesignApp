/**
 * Not named `events.ts`: ad blockers match the `events-<hash>.js` chunk, and
 * the frontend imports these enums.
 */

/** Bump when the columns' meaning changes. */
export const EVENT_SCHEMA_VERSION = 8;

/** Rows imported from the legacy app's log; see analytics.md, "Imported history". */
export const LEGACY_SCHEMA_VERSION = 0;

export enum EventType {
    INSERT = "insert",
    /** A part exported to a STEP file; see `features/download`. */
    DOWNLOAD = "download",
    /** A part inserted into SOLIDWORKS or Fusion; see `features/cad`. */
    CAD_INSERT = "cad_insert",
    APP_OPEN = "app_open",
    /** One finished push or pull; see `features/version-manager`. */
    VERSION_RUN = "version_run",
    /** One report posted to Discord; see `features/feedback`. */
    REPORT = "report",
    /** One FeatureScript added to a Part Studio; see `features/featurescripts`. Not a use. */
    FEATURE_ADD = "feature_add",
    /** A saved part's configuration updated; see `features/saved-parts`. Not a use. */
    SAVED_SELECTION = "default_selection",
    /** An assembly's masses read; see `features/mass-analysis`. Not a use. */
    MASS_REPORT = "mass_report",
    /** An Add to … button on the FRCShaper page, clicked; see `features/frcshaper`. Not a use. */
    FRCSHAPER_CLICK = "frcshaper_click",
    /** One finished Auto Assembly run; see `features/auto-assembly`. Its inserts are uses of their own. */
    ASSEMBLY_RUN = "assembly_run",
    /** An Auto Assembly check of picks that answered problems. Not a use. */
    ASSEMBLY_CHECK = "assembly_check",
    /** A hosted robot opened; see `features/aster`. Not a use. */
    ASTER_OPEN = "aster_open",
    /** A robot published by the command, for whoever made its key. Not a use. */
    ASTER_PUBLISH = "aster_publish",
    /** A robot first published from another CAD program's export, in place of ASTER_PUBLISH. Not a use. */
    ASTER_IMPORT = "aster_import",
    /** A comment or a reply on a hosted robot, by a person or their AI agent. Not a use. */
    ASTER_COMMENT = "aster_comment",
    /** A hosted robot's version saved, restored or named. Not a use. */
    ASTER_VERSION = "aster_version",
    /** Two of a hosted robot's versions compared, by a person or their AI agent. Not a use. */
    ASTER_COMPARE = "aster_compare",
    /** A proposal for a hosted robot made by an AI agent, closed or reopened. Not a use. */
    ASTER_PROPOSAL = "aster_proposal",
    /** A proposal merged into its robot. Not a use. */
    ASTER_MERGE = "aster_merge",
    /** A team somebody created to invite people to. Not a use. */
    TEAM_CREATE = "team_create",
    /** Someone joining a team by its link. Not a use. */
    TEAM_JOIN = "team_join",
    /** When a past robot played, added or changed. Not a use. */
    ASTER_RECORD = "aster_record",
    /** One of Aster's own articles changed in the app, by an admin or their AI agent. Not a use. */
    ASTER_ARTICLE = "aster_article",
    /** A change checked in a person's tab for their AI agent, without what it was or what was found. Not a use. */
    ASTER_AGENT_CHECK = "aster_agent_check",
    /** Parts, or one's options, looked up in a person's tab for their AI agent, without which. Not a use. */
    ASTER_AGENT_PARTS = "aster_agent_parts",
    /** How a team builds, saved by a person or their AI agent, without what it says. Not a use. */
    ASTER_SETUP = "aster_setup",
    /** Reference material added by a person or their AI agent, without what it is. Not a use. */
    ASTER_REFERENCE = "aster_reference"
}

/** A use is an insert, into Onshape or another CAD program, or a download: each counts toward a part's usage. */
export const USE_EVENT_TYPES = [
    EventType.INSERT,
    EventType.DOWNLOAD,
    EventType.CAD_INSERT
] as const;

/**
 * Where a used part went. An insert's is the kind of tab it landed in, which
 * share `ElementType`'s values, so its rows read either way.
 */
export enum UseTarget {
    PART_STUDIO = "PARTSTUDIO",
    ASSEMBLY = "ASSEMBLY",
    DOWNLOAD = "DOWNLOAD",
    SOLIDWORKS = "SOLIDWORKS",
    FUSION = "FUSION"
}

/** Where the use started, not whether the part is saved. */
export enum UseSource {
    /** Searching the whole library, from its home list. */
    SEARCH = "search",
    /** Searching inside one group, which filters the results to it. */
    GROUP_SEARCH = "group_search",
    /** The group's own list of parts. */
    BROWSE = "browse",
    /** The Saved list. */
    SAVED = "favorites",
    RECENTS = "recents",
    /** The current team's favorites; see `features/teams`. */
    TEAM_FAVORITES = "team_favorites",
    /** What the current team's members inserted lately. */
    TEAM_RECENTS = "team_recents",
    /** An Auto Assembly run, which inserts a part per fastener it places. */
    AUTO_ASSEMBLY = "auto_assembly",
    /** An Auto Assembly run placing the parts FeatureScripts declared. */
    FEATURESCRIPT_PARTS = "featurescript_parts",
    /** Imported from the legacy app's log, which never recorded where a use started. */
    UNKNOWN = "unknown",
    /** An edit, which inserts each copy it changes again; see `features/edit-parts`. */
    EDIT = "edit",
    /** An AI agent, downloading for whoever connected it. */
    AGENT = "agent"
}

/** What a client may send: the import is the only writer of `UNKNOWN`. */
export const CLIENT_USE_SOURCES = [
    UseSource.SEARCH,
    UseSource.GROUP_SEARCH,
    UseSource.BROWSE,
    UseSource.SAVED,
    UseSource.RECENTS,
    UseSource.TEAM_FAVORITES,
    UseSource.TEAM_RECENTS
] as const;

/**
 * A feature whose reach the dashboard charts: the share of a week's active
 * users who used it that week. `featuresOf` says which events count.
 */
export enum AppFeature {
    /** A use started from a search, the library's or a group's. */
    SEARCH = "search",
    SAVED = "favorites",
    RECENTS = "recents",
    QUICK_INSERT = "quick_insert",
    FASTEN = "fasten",
    /** Fastened to circular edges or faces picked in Onshape beforehand. */
    PRESELECTION = "preselection",
    INSERT_LOCATION = "insert_location",
    AUTO_ASSEMBLY = "auto_assembly",
    DOWNLOAD = "download",
    /** A saved part's configuration updated. */
    SAVED_CONFIGURATION = "default_configuration",
    VERSION_MANAGER = "version_manager",
    FEATURESCRIPTS = "featurescripts",
    MASS_ANALYSIS = "mass_analysis",
    /** FRCShaper's store buttons, clicked. */
    FRCSHAPER = "frcshaper",
    REPORT = "report",
    /** A use started from the current team's favorites. */
    TEAM_FAVORITES = "team_favorites",
    /** A use started from what the team inserted lately. */
    TEAM_RECENTS = "team_recents",
    /** A hosted robot opened, published or commented on. */
    ASTER = "aster",
    /** A part inserted into SOLIDWORKS. */
    SOLIDWORKS = "solidworks",
    /** A part inserted into Fusion. */
    FUSION = "fusion"
}
