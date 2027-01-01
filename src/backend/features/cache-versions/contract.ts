/** What the frontend and the server share of cache versions: a leaf, so it lands in either bundle alone. */

/** Aster's own articles, with their comments and marks, and the comments on its examples. */
export const WIKI_SCOPE = "wiki";
/** The robots that teams show everyone, as the list has them. */
export const SHARED_SCOPE = "shared";

/**
 * What a team or a person's version is of. Parts have their own, since every insert raises one, and what Aster reads
 * shouldn't be read again for it.
 */
export enum ScopeKind {
    /** All that a team's members read but its parts. */
    TEAM = "team",
    TEAM_SAVED = "team-saved",
    TEAM_RECENTS = "team-recents",
    /** Which teams someone is on, and as what. */
    USER = "user",
    SAVED = "saved",
    RECENTS = "recents"
}

/** What's kept until its version is raised. */
export type CacheScope =
    | typeof WIKI_SCOPE
    | typeof SHARED_SCOPE
    | `${ScopeKind}:${string}`;

/** A person's, by their id, and a team's, by its own. */
export const USER_SCOPES = [
    ScopeKind.USER,
    ScopeKind.SAVED,
    ScopeKind.RECENTS
] as const;
export const TEAM_SCOPES = [
    ScopeKind.TEAM,
    ScopeKind.TEAM_SAVED,
    ScopeKind.TEAM_RECENTS
] as const;

export function scopeOf(kind: ScopeKind, id: string): CacheScope {
    return `${kind}:${id}`;
}

const ASTER_SCOPES = [WIKI_SCOPE, ScopeKind.TEAM, ScopeKind.USER] as string[];

/** `GET /api/reader-versions`: everything that decides what the caller reads as themselves. */
export interface ReaderVersionsOut {
    /** Absent for a visitor. */
    reader?: {
        id: string;
        /** Whether they review Aster's own articles and examples. */
        isAdmin: boolean;
    };
    /** Of the wiki, the shared robots, and every kind for the caller and each of their teams. */
    versions: Partial<Record<CacheScope, number>>;
}

/**
 * What a url of the caller's own reads in Aster ends in: different for anyone else, and once they join or leave a team, or
 * anything a team of theirs reads changes. The teams needn't be named, since the caller's version changes with them.
 */
export function readerVersion({ reader, versions }: ReaderVersionsOut): string {
    const scopes = (Object.keys(versions) as CacheScope[])
        .filter((scope) => ASTER_SCOPES.includes(scope.split(":")[0]))
        .sort();
    return [
        reader ? `${reader.id}${reader.isAdmin ? "+" : ""}` : "visitor",
        ...scopes.map((scope) => versions[scope])
    ].join("-");
}

/** For Aster's own articles, which are the same for everyone. */
export function wikiVersion({
    versions
}: Pick<ReaderVersionsOut, "versions">): string {
    return String(versions[WIKI_SCOPE]);
}

/** As {@link readerVersion}, for the list of robots, which has the shared ones too. */
export function robotsVersion(versions: ReaderVersionsOut): string {
    return `${readerVersion(versions)}-${versions.versions[SHARED_SCOPE]}`;
}

/** What a version needs that's the same for the wiki's admins. */
export interface OwnVersions extends Pick<ReaderVersionsOut, "versions"> {
    reader?: { id: string };
}

/** For the caller's own parts, saved or recent, or their team's. Who may read a team's is the caller's own version. */
function versionOfScopes(
    { reader, versions }: OwnVersions,
    scopes: CacheScope[]
): string {
    return [reader?.id, ...scopes.map((scope) => versions[scope] ?? 0)].join(
        "-"
    );
}

export type PartsKind = ScopeKind.SAVED | ScopeKind.RECENTS;

export function partsVersion(versions: OwnVersions, kind: PartsKind): string {
    return versionOfScopes(versions, [
        scopeOf(kind, versions.reader?.id ?? "")
    ]);
}

/** For a team's members, saved parts or recents. */
export function teamVersion(
    versions: OwnVersions,
    kind: (typeof TEAM_SCOPES)[number],
    teamId: string
): string {
    return versionOfScopes(versions, [
        scopeOf(ScopeKind.USER, versions.reader?.id ?? ""),
        scopeOf(kind, teamId)
    ]);
}

/** As either of those, for what's also read out of a library. */
export function withLibraryVersion(
    version: string,
    libraryVersion: number
): string {
    return `${version}-${libraryVersion}`;
}
