/** What the frontend and the server share of cache versions: a leaf, so it lands in either bundle alone. */

/** Aster's own articles, with their comments and marks, and the comments on its examples. */
export const WIKI_SCOPE = "wiki";
/** The robots that teams show everyone, as the list has them. */
export const SHARED_SCOPE = "shared";

/** What's kept until its version is raised: all that a team's members read, or whose teams someone is on. */
export type CacheScope =
    | typeof WIKI_SCOPE
    | typeof SHARED_SCOPE
    | `team:${string}`
    | `user:${string}`;

/** `GET /api/aster-versions`: everything that decides what the caller reads in Aster. */
export interface AsterVersionsOut {
    /** Absent for a visitor. */
    reader?: {
        id: string;
        /** Whether they review Aster's own articles and examples. */
        isAdmin: boolean;
    };
    /** Of the wiki, the shared robots, and the caller and each of their teams. */
    versions: Partial<Record<CacheScope, number>>;
}

/**
 * What a url of the caller's own reads ends in: different for anyone else, and once they join or leave a team, or
 * anything a team of theirs reads changes. The teams needn't be named, since the caller's version changes with them.
 */
export function readerVersion({ reader, versions }: AsterVersionsOut): string {
    const scopes = (Object.keys(versions) as CacheScope[])
        .filter((scope) => scope !== SHARED_SCOPE)
        .sort();
    return [
        reader ? `${reader.id}${reader.isAdmin ? "+" : ""}` : "visitor",
        ...scopes.map((scope) => versions[scope])
    ].join("-");
}

/** For Aster's own articles, which are the same for everyone. */
export function wikiVersion({
    versions
}: Pick<AsterVersionsOut, "versions">): string {
    return String(versions[WIKI_SCOPE]);
}

/** As {@link readerVersion}, for the list of robots, which has the shared ones too. */
export function robotsVersion(versions: AsterVersionsOut): string {
    return `${readerVersion(versions)}-${versions.versions[SHARED_SCOPE]}`;
}
