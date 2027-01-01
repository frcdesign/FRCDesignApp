import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { produce } from "immer";
import { useMemo } from "react";
import {
    type CreateTeamIn,
    type FirstRefreshOut,
    type FirstTeam,
    type InviteOut,
    type MyTeam,
    type RegisterTeamIn,
    type TeamAdminOut,
    type TeamContextOut,
    type TeamFavoritesData,
    type TeamMembersOut,
    type TeamReportOut,
    type TeamRole,
    type TeamSettings,
    toVendorPreferences,
    type VendorPreferences
} from "@backend/features/teams/contract";
import {
    readerVersion,
    ScopeKind,
    teamVersion
} from "@backend/features/cache-versions/contract";
import type { RecentsData } from "@backend/features/recents/contract";
import type { InsertableOut } from "@backend/features/library/contract";
import type {
    ConfigurationKey,
    PartialSelection
} from "@backend/features/configurations/contract";
import type { LibraryId } from "@backend/features/library/library-id";
import { apiDelete, apiGet, apiPost, apiPut } from "../../lib/api-client";
import { toLibraryPath } from "../../lib/api-paths";
import { useLibraryId } from "../../lib/library";
import { useOnshapeLaunch } from "../../lib/onshape-params";
import { recentsQueryKey, libraryQueryKey } from "../../lib/query-keys";
import { handleAppError, showReportableErrorToast } from "../../lib/errors";
import { showErrorToast, showSuccessToast } from "../../lib/notifications";
import {
    keptLibraryQuery,
    keptQuery,
    readKeptAgain
} from "../../lib/reader-versions";
import { useIsIdentified } from "../auth/access-level";
import { m } from "../../paraglide/messages";

const TEAMS_KEY = "teams";

export function teamContextQueryKey(documentId: string | undefined) {
    return [TEAMS_KEY, "context", documentId ?? ""];
}

function teamAdminQueryKey(teamId: string) {
    return [TEAMS_KEY, teamId, "admin"];
}

function teamReportQueryKey(teamId: string) {
    return [TEAMS_KEY, teamId, "report"];
}

function teamFavoritesQueryKey(libraryId: LibraryId, teamId: string) {
    return [...libraryQueryKey(libraryId), "team-favorites", teamId];
}

/** Under the user's recents' key, so an insert's invalidation reaches both. */
function teamRecentsQueryKey(libraryId: LibraryId, teamId: string) {
    return [...recentsQueryKey(libraryId), "team", teamId];
}

function toTeamPath(teamId: string): string {
    return `/teams/${encodeURIComponent(teamId)}`;
}

function useLaunchDocumentId(): string | undefined {
    return useOnshapeLaunch((state) => state.documentId);
}

/** Pending, and never fetched, while signed out. */
export function useTeamContextQuery() {
    const documentId = useLaunchDocumentId();
    const isIdentified = useIsIdentified();
    return useQuery({
        queryKey: teamContextQueryKey(documentId),
        queryFn: () =>
            apiGet<TeamContextOut>("/teams/context", {
                query: documentId ? { documentId } : {}
            }),
        // Not kept, as it's also read from what Onshape said of the document, but it changes with these
        meta: { versionOf: readerVersion },
        enabled: isIdentified
    });
}

/** The team uses are credited to now, if any. */
export function useCurrentTeam(): MyTeam | undefined {
    const { data } = useTeamContextQuery();
    const teamId = data?.current?.teamId;
    return data?.teams.find((team) => team.id === teamId);
}

export function useCurrentTeamSettings(): TeamSettings | undefined {
    return useCurrentTeam()?.settings;
}

/** Whether the caller may add, order and remove the current team's favorites. */
export function useCanEditTeamFavorites(): boolean {
    const team = useCurrentTeam();
    return (
        team !== undefined &&
        (team.role === "admin" || team.settings.membersEditFavorites)
    );
}

function useInvalidateTeams() {
    const queryClient = useQueryClient();
    return () => readKeptAgain(queryClient, [TEAMS_KEY]);
}

export function useChooseTeamMutation() {
    const invalidate = useInvalidateTeams();
    return useMutation({
        mutationFn: (teamId: string | undefined) =>
            apiPost("/teams/chosen", { body: { teamId } }),
        onError: (error) =>
            showReportableErrorToast(m.teamChooseFailed(), error),
        onSettled: invalidate
    });
}

/** Both programs' teams, by number or name. */
export function useFirstTeamSearch(query: string) {
    const isIdentified = useIsIdentified();
    return useQuery({
        queryKey: [TEAMS_KEY, "first", query],
        queryFn: () =>
            apiGet<FirstTeam[]>("/teams/first", { query: { q: query } }),
        enabled: isIdentified && query.trim().length > 0,
        staleTime: 5 * 60 * 1000
    });
}

export function useRegisterTeamMutation() {
    const invalidate = useInvalidateTeams();
    return useMutation({
        mutationFn: (body: RegisterTeamIn) =>
            apiPost<{ teamId: string }>("/teams/register", { body }),
        onSettled: invalidate
    });
}

export function useTeamAdminQuery(teamId: string) {
    return useQuery({
        queryKey: teamAdminQueryKey(teamId),
        queryFn: () => apiGet<TeamAdminOut>(toTeamPath(teamId) + "/admin")
    });
}

export function useTeamSettingsMutation(teamId: string) {
    const invalidate = useInvalidateTeams();
    const queryClient = useQueryClient();
    const documentId = useLaunchDocumentId();
    return useMutation({
        mutationFn: (settings: Partial<TeamSettings>) =>
            apiPost(toTeamPath(teamId) + "/settings", { body: settings }),
        onMutate: (settings) => {
            queryClient.setQueryData(
                teamContextQueryKey(documentId),
                produce((data?: TeamContextOut) => {
                    const team = data?.teams.find((each) => each.id === teamId);
                    if (team) Object.assign(team.settings, settings);
                })
            );
        },
        onError: (error) =>
            showReportableErrorToast(m.teamSettingsFailed(), error),
        onSettled: invalidate
    });
}

/** Organization and admin team edits, each refetching the admin view. */
export function useTeamAdminMutation<T>(run: (input: T) => Promise<unknown>) {
    const invalidate = useInvalidateTeams();
    return useMutation({
        mutationFn: run,
        onError: (error) => handleAppError(error, m.teamEditFailed()),
        onSettled: invalidate
    });
}

export const teamApi = {
    removeOrganization: (teamId: string, organizationId: string) =>
        apiDelete(`${toTeamPath(teamId)}/organizations/${organizationId}`),
    setAdminTeam: (teamId: string, adminTeamId: string | undefined) =>
        apiPost(`${toTeamPath(teamId)}/admin-team`, { body: { adminTeamId } })
};

/** Reads the team's rosters and admin team from Onshape again. */
export function useSyncTeamMutation(teamId: string) {
    const invalidate = useInvalidateTeams();
    return useMutation({
        mutationFn: () => apiPost(`${toTeamPath(teamId)}/sync`),
        onError: (error) => showReportableErrorToast(m.teamSyncFailed(), error),
        onSettled: invalidate
    });
}

export function useCreateTeamMutation() {
    const invalidate = useInvalidateTeams();
    return useMutation({
        mutationFn: (body: CreateTeamIn) =>
            apiPost<{ teamId: string }>("/teams", { body }),
        onError: (error) => handleAppError(error, m.teamCreateFailed()),
        onSettled: invalidate
    });
}

export function teamMembersQueryKey(teamId: string) {
    return [TEAMS_KEY, teamId, "members"];
}

function withoutEndedInvite(data: TeamMembersOut): TeamMembersOut {
    return data.invite && data.invite.expiresAt <= Date.now()
        ? { ...data, invite: undefined }
        : data;
}

/** Those invited, for the team's admins. */
export function useTeamMembersQuery(teamId: string) {
    return useQuery({
        queryKey: teamMembersQueryKey(teamId),
        ...keptQuery(
            (cacheId) =>
                apiGet<TeamMembersOut>(toTeamPath(teamId) + "/members", {
                    cacheId
                }),
            (versions) => teamVersion(versions, ScopeKind.TEAM, teamId)
        ),
        // A link can end after the answer that has it was kept
        select: withoutEndedInvite
    });
}

export function useSetMemberRoleMutation(teamId: string) {
    const invalidate = useInvalidateTeams();
    return useMutation({
        mutationFn: ({ userId, role }: { userId: string; role: TeamRole }) =>
            apiPut(`${toTeamPath(teamId)}/members/${userId}`, {
                body: { role }
            }),
        onError: (error) => handleAppError(error, m.teamEditFailed()),
        onSettled: invalidate
    });
}

export function useRemoveMemberMutation(teamId: string) {
    const invalidate = useInvalidateTeams();
    return useMutation({
        mutationFn: (userId: string) =>
            apiDelete(`${toTeamPath(teamId)}/members/${userId}`),
        onError: (error) => handleAppError(error, m.teamEditFailed()),
        onSettled: invalidate
    });
}

/** A new link in place of the last, or none. */
export function useTeamInviteMutation(teamId: string) {
    const invalidate = useInvalidateTeams();
    return useMutation({
        mutationFn: (change: "new" | "none") => {
            const path = toTeamPath(teamId) + "/invite";
            return change === "new" ? apiPut(path) : apiDelete(path);
        },
        onError: (error) => handleAppError(error, m.teamInviteFailed()),
        onSettled: invalidate
    });
}

export function useLeaveTeamMutation(teamId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => apiDelete(toTeamPath(teamId) + "/membership"),
        onError: (error) => handleAppError(error, m.teamLeaveFailed()),
        // Its robots go from Aster too
        onSettled: () => readKeptAgain(queryClient)
    });
}

export function inviteQueryKey(token: string) {
    return [TEAMS_KEY, "invite", token];
}

/** The team a link joins, signed in or not. */
export function useInviteQuery(token: string) {
    return useQuery({
        queryKey: inviteQueryKey(token),
        queryFn: () =>
            apiGet<InviteOut>(`/invites/${encodeURIComponent(token)}`)
    });
}

export function useJoinTeamMutation(token: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => apiPut(`/invites/${encodeURIComponent(token)}`),
        onError: (error) => handleAppError(error, m.teamJoinMutationFailed()),
        onSettled: () => readKeptAgain(queryClient)
    });
}

export function useTeamReportQuery(teamId: string) {
    return useQuery({
        queryKey: teamReportQueryKey(teamId),
        queryFn: () => apiGet<TeamReportOut>(toTeamPath(teamId) + "/report")
    });
}

export function useTeamFavoritesQuery() {
    const libraryId = useLibraryId();
    const teamId = useCurrentTeam()?.id;
    return useQuery({
        queryKey: teamFavoritesQueryKey(libraryId, teamId ?? ""),
        ...keptLibraryQuery<TeamFavoritesData>(
            libraryId,
            `${toTeamPath(teamId ?? "")}/favorites${toLibraryPath(libraryId)}`,
            (versions) =>
                teamVersion(versions, ScopeKind.TEAM_SAVED, teamId ?? "")
        ),
        enabled: teamId !== undefined
    });
}

interface AddTeamFavorite {
    insertable: InsertableOut;
    selection?: PartialSelection;
    configurationKey?: ConfigurationKey;
}

/** Add, remove and reorder, each shown before the server confirms. */
export function useTeamFavoritesMutations() {
    const libraryId = useLibraryId();
    const teamId = useCurrentTeam()?.id ?? "";
    const queryClient = useQueryClient();
    const queryKey = teamFavoritesQueryKey(libraryId, teamId);
    const update = (recipe: (data: TeamFavoritesData) => void) => {
        queryClient.setQueryData(
            queryKey,
            produce((data?: TeamFavoritesData) => {
                if (data) recipe(data);
            })
        );
    };
    const settle = () => readKeptAgain(queryClient, queryKey);
    const onError = (error: Error) =>
        showReportableErrorToast(m.teamFavoritesFailed(), error);

    const add = useMutation({
        mutationFn: ({ insertable, selection }: AddTeamFavorite) =>
            apiPost(
                `${toTeamPath(teamId)}/favorites${toLibraryPath(libraryId)}`,
                {
                    query: {
                        insertableId: insertable.id,
                        id: crypto.randomUUID()
                    },
                    body: { selection }
                }
            ),
        onError,
        onSettled: settle
    });
    const remove = useMutation({
        mutationFn: (favoriteId: string) =>
            apiDelete(`${toTeamPath(teamId)}/favorites/${favoriteId}`),
        onMutate: (favoriteId) =>
            update((data) => {
                delete data.favorites[favoriteId];
                data.favoriteOrder = data.favoriteOrder.filter(
                    (id) => id !== favoriteId
                );
            }),
        onError,
        onSettled: settle
    });
    const reorder = useMutation({
        mutationFn: (favoriteOrder: string[]) =>
            apiPost(
                `${toTeamPath(teamId)}/favorite-order${toLibraryPath(libraryId)}`,
                { body: { favoriteOrder } }
            ),
        onMutate: (favoriteOrder) =>
            update((data) => {
                data.favoriteOrder = favoriteOrder;
            }),
        onError,
        onSettled: settle
    });
    return { add, remove, reorder };
}

export function useTeamRecentsQuery(enabled: boolean) {
    const libraryId = useLibraryId();
    const teamId = useCurrentTeam()?.id;
    return useQuery({
        queryKey: teamRecentsQueryKey(libraryId, teamId ?? ""),
        ...keptLibraryQuery<RecentsData>(
            libraryId,
            `${toTeamPath(teamId ?? "")}/recents${toLibraryPath(libraryId)}`,
            (versions) =>
                teamVersion(versions, ScopeKind.TEAM_RECENTS, teamId ?? "")
        ),
        enabled: enabled && teamId !== undefined
    });
}

export function useRefreshFirstTeamsMutation() {
    return useMutation({
        mutationFn: () => apiPost<FirstRefreshOut>("/teams/refresh-first"),
        onSuccess: ({ missing, refused, failed }) => {
            if (failed.length > 0) {
                showReportableErrorToast(m.teamRefreshFirstFailed());
            } else if (refused.length > 0) {
                showErrorToast(
                    m.teamRefreshFirstRefused({ programs: refused.join(", ") })
                );
            } else if (missing.length > 0) {
                showErrorToast(
                    m.teamRefreshFirstMissing({
                        names: missing.join(", ")
                    })
                );
            } else {
                showSuccessToast(m.teamRefreshedFirst());
            }
        },
        onError: (error) =>
            showReportableErrorToast(m.teamRefreshFirstFailed(), error)
    });
}

/** The parts the current team favorited, which the user's own list leaves out. */
export function useTeamFavoriteInsertableIds(): Set<string> {
    const data = useTeamFavoritesQuery().data;
    return new Set(
        Object.values(data?.favorites ?? {}).map(
            (favorite) => favorite.insertableId
        )
    );
}

/** The current team's vendor preferences, and whether they are known yet. */
export function useVendorPreferences(): {
    preferences: VendorPreferences;
    isSettled: boolean;
} {
    const query = useTeamContextQuery();
    const settings = useCurrentTeamSettings();
    // A query disabled while signed out never loads, and has nothing to wait for.
    const preferences = useMemo(
        () => toVendorPreferences(settings),
        [settings]
    );
    return { preferences, isSettled: !query.isLoading };
}
