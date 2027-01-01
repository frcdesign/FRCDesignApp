/** What the frontend shares with the teams feature: a leaf, so it lands in the client bundle alone. */
import { Program } from "../library/program";
import { AppFeature } from "../analytics/usage";
import type {
    ConfigurationKey,
    SearchRecord,
    Selection
} from "../configurations/contract";
import type { LibraryId } from "../library/library-id";
import { Vendor } from "../library/vendors";
import { type Histogram } from "../analytics/histogram";

export { Program };

export enum TeamRole {
    ADMIN = "admin",
    MEMBER = "member"
}

/** Which kind of Onshape company an organization is; see ONSHAPE.md. */
export enum OrganizationKind {
    ENTERPRISE = "enterprise",
    CLASSROOM = "classroom"
}

/** Why a use is credited to the team it is. */
export enum TeamContextSource {
    /** The document's organization registered the team, and the user is its member. */
    DOCUMENT = "document",
    /** The user's choice, for a document no team of theirs owns, or no document. */
    CHOSEN = "chosen"
}

/** Who chose Personal: their uses count toward no team until they choose one. */
export const PERSONAL = "personal";

/** How Vendor lists and Auto Assembly treat the Generic vendor, which sells every standard length without part numbers. */
export enum GenericVendorPolicy {
    /** Always Generic; the vendor inputs are hidden. */
    REQUIRE = "require",
    /** Generic until somebody picks another. */
    PREFER = "prefer",
    /** The vendor ranking decides, as for any vendor. */
    ANY = "any",
    /** The best-ranked other vendor until somebody picks Generic. */
    AVOID = "avoid",
    /** Never Generic; it is left out of the vendor inputs. */
    BAN = "ban"
}

/** What the current team asks of vendors; `NO_PREFERENCES` off a team. */
export interface VendorPreferences {
    ranking: Vendor[];
    generic: GenericVendorPolicy;
}

export const NO_PREFERENCES: VendorPreferences = {
    ranking: [],
    generic: GenericVendorPolicy.ANY
};

export function toVendorPreferences(
    settings: TeamSettings | undefined
): VendorPreferences {
    return settings
        ? { ranking: settings.vendorRanking, generic: settings.genericVendor }
        : NO_PREFERENCES;
}

/** Someone on an organization's roster, as Onshape last listed it. */
export interface OrganizationMember {
    userId: string;
    /** Administers the company or its Onshape team, which makes them the team's admin. */
    admin: boolean;
}

/** How long a synced roster stands before a company admin's launch syncs it again. */
export const ONSHAPE_RECHECK_HOURS = 24;

export const MAX_TEAM_COLORS = 6;
/** Low enough that reordering stays one batch. */
export const MAX_TEAM_FAVORITES = 250;
export const MAX_TEAM_RECENTS = 100;

export interface TeamFavorite {
    id: string;
    insertableId: string;
    libraryId: LibraryId;
    /** The selection it opens with; absent for the element's own defaults. */
    defaultSelection?: Selection;
    /** Derived per response, since a reload can move the defaults. */
    configurationKey?: ConfigurationKey;
    /** Derived like the key, so the part number always matches the saved configuration. */
    record?: SearchRecord;
}

export interface TeamFavoritesData {
    favorites: Record<string, TeamFavorite>;
    favoriteOrder: string[];
}

export const MAX_TEAM_NUMBER = 99_999;

/** A team as FIRST lists it, or its number alone while it doesn't. */
export interface FirstTeam {
    program: Program;
    number: number;
    /** FIRST's short name, such as "The Cheesy Poofs"; empty for a team not listed. */
    name: string;
    city?: string;
    stateProvince?: string;
    country?: string;
}

/** A color a team offers, under the name its people know it by. */
export interface TeamColor {
    name: string;
    /** `#rrggbb`. */
    hex: string;
}

export const MAX_COLOR_NAME_LENGTH = 30;

export interface TeamSettings {
    /** Whether members, not only admins, may add, order and remove team favorites. */
    membersEditFavorites: boolean;
    /** Most preferred first; a vendor left out ranks after every listed one. */
    vendorRanking: Vendor[];
    /** In the order offered. At most `MAX_TEAM_COLORS`. */
    colors: TeamColor[];
    genericVendor: GenericVendorPolicy;
    /** Whether a robot in Aster changes only when a person merges a proposal. */
    protectsRobots: boolean;
}

export const DEFAULT_TEAM_SETTINGS: TeamSettings = {
    membersEditFavorites: false,
    vendorRanking: [],
    colors: [],
    genericVendor: GenericVendorPolicy.ANY,
    protectsRobots: false
};

/** One of the caller's teams. A team is its own id: several may claim one FIRST number. */
export interface MyTeam {
    id: string;
    first: FirstTeam;
    role: TeamRole;
    /** Joined by a link or created the team, and so can leave it. */
    isInvited: boolean;
    settings: TeamSettings;
}

/** The organization that owns the launch's document, as the server knows it. */
export interface DocumentOrganization {
    companyId: string;
    kind: OrganizationKind;
    /** Undefined until somebody registers it, which asks Onshape for its name. */
    name?: string;
    /** Whether the caller administers it, as Onshape said within a day; undefined when it wouldn't say. */
    isAdmin?: boolean;
    /** The teams it registered, the caller's or not. */
    teams: { id: string; first: FirstTeam }[];
}

/** `GET /api/teams/context`: everything the app shows about teams. */
export interface TeamContextOut {
    teams: MyTeam[];
    /** The team uses are credited to now; undefined for none. */
    current?: { teamId: string; source: TeamContextSource };
    /** A team id or `PERSONAL`: the caller's choice for documents no team of theirs owns. Undefined for the default. */
    chosen?: string;
    /** Set when the document belongs to a company; undefined for a personal one or none. */
    organization?: DocumentOrganization;
}

/** `POST /api/teams`: a team of its own, whose people are invited. */
export interface CreateTeamIn {
    first: { program: Program; number: number };
}

/** Someone who joined by a link. */
export interface InvitedMember {
    userId: string;
    /** Undefined where it isn't known. */
    name?: string;
    role: TeamRole;
    isYou: boolean;
}

/** `GET /api/teams/:teamId/members`: only those invited, since Onshape has the rest. */
export interface TeamMembersOut {
    members: InvitedMember[];
    /** Undefined while no link works. */
    invite?: { token: string; expiresAt: number };
}

/** `GET /api/invites/:token`. */
export interface InviteOut {
    teamId: string;
    first: FirstTeam;
    /** Whether the caller is on the team already. */
    isMember: boolean;
}

export const INVITE_DAYS = 14;
export const MAX_INVITED_MEMBERS = 250;
/** How many teams one person can create. */
export const MAX_CREATED_TEAMS = 5;

/** The page a link opens, under the app's own url. */
export function joinPath(token: string): string {
    return `/aster/join/${token}`;
}

export interface RegisterTeamIn {
    /** The launch's document, whose owner is the organization registered. */
    documentId: string;
    /** An Onshape team in the organization, whose members alone join; omitted for every editor. */
    subteamId?: string;
    /** A FIRST team, for a new team; omitted with `teamId`. */
    first?: { program: Program; number: number };
    /** One of the caller's teams the organization joins, as its admin. */
    teamId?: string;
}

export interface TeamOrganizationOut {
    id: string;
    companyId: string;
    kind: OrganizationKind;
    name: string;
    /** The Onshape team whose members join; undefined for everyone in the organization. */
    subteamId?: string;
    /** When its roster was last read from Onshape, in epoch ms. */
    syncedAt: number;
}

/** An Onshape team whose members are a team's admins, in place of its organizations' admins. */
export interface AdminTeamOut {
    id: string;
    name: string;
}

/** What a team admin sees and manages. */
export interface TeamAdminOut {
    organizations: TeamOrganizationOut[];
    /** Undefined while the organizations' own admins are the team's. */
    adminTeam?: AdminTeamOut;
}

/** What a team is ranked in: every use, and each feature's. */
export type TeamCategory = typeof ALL_USES | AppFeature;

export const ALL_USES = "uses";

/** Lists one person keeps for themselves aren't something a team does better or worse, and nobody in another CAD program is on a team. */
const UNRANKED_FEATURES: readonly AppFeature[] = [
    AppFeature.SAVED,
    AppFeature.RECENTS,
    AppFeature.TEAM_FAVORITES,
    AppFeature.TEAM_RECENTS,
    AppFeature.SOLIDWORKS,
    AppFeature.FUSION
];

export const TEAM_CATEGORIES: TeamCategory[] = [
    ALL_USES,
    ...Object.values(AppFeature).filter(
        (feature) => !UNRANKED_FEATURES.includes(feature)
    )
];

/** A ranking means nothing among fewer teams, and would point at one. */
export const MIN_RANKED_TEAMS = 10;

export enum Medal {
    GOLD = "gold",
    SILVER = "silver",
    BRONZE = "bronze"
}

/** One category's standing; the other teams stay anonymous. */
export interface TeamStanding {
    category: TeamCategory;
    uses: number;
    /** Over the team's active members this year. */
    usesPerMember: number;
    /** Undefined while fewer than `MIN_RANKED_TEAMS` used the category this year. */
    ranking?: {
        /** "Top 4%": the share of ranked teams at or above this team, rounded up. */
        topPercent: number;
        medal?: Medal;
        /** Every ranked team's uses per member, binned; no bin names a team. */
        distribution: Histogram;
        /** This team's bin in `distribution`. */
        teamBin: number;
    };
}

export interface TeamReportOut {
    first: FirstTeam;
    /** "2026–27": September to August, which spans either program's season. */
    year: string;
    activeMembers: number;
    standings: TeamStanding[];
}

export function teamLabel(first: FirstTeam): string {
    return `${first.program} ${first.number} ${first.name}`.trimEnd();
}

/** `POST /api/teams/refresh-first`: what kept a program's list from being read. */
export interface FirstRefreshOut {
    /** The names of the settings the environment lacks. */
    missing: string[];
    /** FIRST refused its key. */
    refused: Program[];
    failed: Program[];
}
