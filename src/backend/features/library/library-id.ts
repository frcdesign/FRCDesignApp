/** The libraries the app ships with, each with its own admin team. */
export enum BuiltInLibraryId {
    FRC_DESIGN_LIB = "frc-design-lib",
    CONFIG_LIB = "config-lib",
    MKCAD = "mkcad"
}

/** A FIRST team's own library, named by the team's id. */
export type TeamLibraryId = `team-${string}`;

export type LibraryId = BuiltInLibraryId | TeamLibraryId;

/** `LibraryId.FRC_DESIGN_LIB` and the like name the built-in libraries. */
export const LibraryId = BuiltInLibraryId;

export const BUILT_IN_LIBRARIES: readonly BuiltInLibraryId[] =
    Object.values(BuiltInLibraryId);

/** For callers with no choice of their own, and readers on a non-library tab. */
export const DEFAULT_LIBRARY = LibraryId.FRC_DESIGN_LIB;

const TEAM_PREFIX = "team-";

/** A team's id is a UUID (`teams.id`). */
const TEAM_ID =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isBuiltInLibraryId(value: string): value is BuiltInLibraryId {
    return (BUILT_IN_LIBRARIES as readonly string[]).includes(value);
}

export function isTeamLibraryId(value: string): value is TeamLibraryId {
    return (
        value.startsWith(TEAM_PREFIX) &&
        TEAM_ID.test(value.slice(TEAM_PREFIX.length))
    );
}

/** Undefined for anything that can't name a library. */
export function parseLibraryId(
    value: string | undefined
): LibraryId | undefined {
    if (value === undefined) return undefined;
    return isBuiltInLibraryId(value) || isTeamLibraryId(value)
        ? value
        : undefined;
}

export function toTeamLibraryId(teamId: string): TeamLibraryId {
    return `${TEAM_PREFIX}${teamId}`;
}

export function getTeamLibraryTeamId(libraryId: TeamLibraryId): string {
    return libraryId.slice(TEAM_PREFIX.length);
}
