/** The released FeatureScripts, and adding one to the open Part Studio. */
import {
    keepPreviousData,
    queryOptions,
    skipToken,
    useMutation,
    useQuery,
    useQueryClient
} from "@tanstack/react-query";
import {
    isHidden,
    type AddFeatureScriptIn,
    type AddFeatureScriptOut,
    type FeatureScriptFavoritesOut,
    type FeatureScriptOut,
    type FeatureScriptsOut,
    type FeatureScriptStatsOut
} from "@backend/features/featurescripts/contract";
import { suggestedFeatureType } from "@backend/features/featurescripts/suggestions";
import { AccessLevel } from "@backend/features/auth/access-level";
import { ElementType } from "@backend/lib/onshape/element-type";
import { apiDelete, apiGet, apiPost } from "../../lib/api-client";
import { handleAppError } from "../../lib/errors";
import { sendOpenFeatureMessage } from "../../lib/messages";
import {
    showLoadingToast,
    showSuccessToast
} from "../../lib/notifications";
import { useOnshapeOrigin, useTargetElement } from "../../lib/onshape-params";
import { makeUrl } from "../../lib/url";
import { queryClient } from "../../lib/query-client";
import {
    featureScriptFavoritesQueryKey,
    featureScriptStatsQueryKey,
    featureScriptsQueryKey,
    versionsQueryKey
} from "../../lib/query-keys";
import { ensureVersions, getVersionsQuery } from "../../lib/versions";
import { useAccessData, useIsSignedIn } from "../auth/access-level";
import { m } from "../../paraglide/messages";

/** The cache version keying `/featurescripts?v=`. */
export function getFeatureScriptsVersionQuery() {
    return queryOptions({
        ...getVersionsQuery(),
        select: (versions) => versions.featureScripts
    });
}

export function getFeatureScriptsQuery(cacheVersion: number) {
    return queryOptions<FeatureScriptsOut>({
        queryKey: featureScriptsQueryKey(cacheVersion),
        queryFn: () => apiGet("/featurescripts", { cacheId: cacheVersion }),
        placeholderData: keepPreviousData,
        staleTime: Infinity
    });
}

/** The route's loader: the version is the only wait, since the list's url is keyed by it. */
export async function loadFeatureScripts(): Promise<void> {
    const cacheVersion = (await ensureVersions()).featureScripts;
    void queryClient.prefetchQuery(getFeatureScriptsQuery(cacheVersion));
}

export function useFeatureScriptsQuery() {
    // Loaded by the route before anything reading this renders.
    const version = useQuery(getFeatureScriptsVersionQuery());
    return useQuery(getFeatureScriptsQuery(version.data ?? 0));
}

/** The released feature that makes a library part, if the caller sees it; fetched only for such a part. */
export function useSuggestedFeatureScript(
    documentId: string,
    elementId: string
): FeatureScriptOut | undefined {
    const featureType = suggestedFeatureType(documentId, elementId);
    const isOwner = useIsOwner();
    const version = useQuery({
        ...getFeatureScriptsVersionQuery(),
        enabled: featureType !== undefined
    });
    const { data } = useQuery({
        ...getFeatureScriptsQuery(version.data ?? 0),
        enabled: featureType !== undefined && version.data !== undefined
    });
    const feature = data?.features.find(
        (each) => each.featureType === featureType
    );
    return feature && (isOwner || !isHidden(feature)) ? feature : undefined;
}

/** The Feature Studio in the version its feature is added from. */
export function useStudioUrl(feature: FeatureScriptOut): string {
    const origin = useOnshapeOrigin();
    const { documentId, versionId, elementId } = feature.addedFrom;
    return makeUrl(origin, {
        documentId,
        instanceType: "v",
        instanceId: versionId,
        elementId
    });
}

/** The example in the workspace it was read from. */
export function useExampleUrl(
    elementId: string | undefined
): string | undefined {
    const origin = useOnshapeOrigin();
    const { data } = useFeatureScriptsQuery();
    if (!elementId || !data?.documentId || !data.workspaceId) {
        return undefined;
    }
    return makeUrl(origin, {
        documentId: data.documentId,
        instanceType: "w",
        instanceId: data.workspaceId,
        elementId
    });
}

/** The owner sees every feature, hidden or not, and the card about each. */
export function useIsOwner(): boolean {
    return useAccessData().currentAccessLevel === AccessLevel.OWNER;
}

/** Whether adding is offered here at all, and if it is, why it is disabled. */
export type AddAvailability =
    | { offered: false }
    | { offered: true; disabledReason?: string };

/**
 * Not offered standalone, where there is nothing to add to, as an insert
 * isn't; disabled in an assembly, which takes no Part Studio feature.
 */
export function useAddAvailability(): AddAvailability {
    const target = useTargetElement();
    if (!target) {
        return { offered: false };
    }
    return target.elementType === ElementType.PART_STUDIO
        ? { offered: true }
        : { offered: true, disabledReason: m.featureScriptsAddInAssembly() };
}

/** Adds the feature at its defaults, then opens its dialog in Onshape to finish it. */
export function useAddFeatureScriptMutation(feature: FeatureScriptOut) {
    const target = useTargetElement();
    const toastId = "add-featurescript-" + feature.id;

    return useMutation({
        mutationKey: ["add-featurescript", feature.id],
        mutationFn: () => {
            // The button doesn't enable without a Part Studio to add to.
            if (!target) {
                throw new Error("Nothing to add to.");
            }
            const targetPath = {
                documentId: target.documentId,
                instanceId: target.instanceId,
                instanceType: target.instanceType,
                elementId: target.elementId
            };
            showLoadingToast(
                m.featureScriptsAdding({ name: feature.name }),
                toastId
            );
            return apiPost<AddFeatureScriptOut>(
                `/featurescripts/${feature.id}/add`,
                { body: { targetPath } satisfies AddFeatureScriptIn }
            );
        },
        onError: (error) =>
            handleAppError(
                error,
                m.featureScriptsAddFailed({ name: feature.name }),
                toastId
            ),
        onSuccess: (result) => {
            if (target && result.featureId !== undefined) {
                sendOpenFeatureMessage(target, result.featureId);
            }
            showSuccessToast(
                m.featureScriptsAdded({ name: feature.name }),
                toastId
            );
        }
    });
}

/** The caller's favorites; nothing to ask for signed out, since they're kept per account. */
export function useFeatureScriptFavoritesQuery() {
    const isSignedIn = useIsSignedIn();
    return useQuery<FeatureScriptFavoritesOut>({
        queryKey: featureScriptFavoritesQueryKey(),
        queryFn: isSignedIn
            ? () => apiGet("/featurescripts/favorites")
            : skipToken
    });
}

export function useIsFeatureScriptFavorite(featureId: string): boolean {
    const { data } = useFeatureScriptFavoritesQuery();
    return data?.featureScriptIds.includes(featureId) ?? false;
}

/** Shown at once, and put right by the refetch either way. */
export function useToggleFavoriteMutation(feature: FeatureScriptOut) {
    const queryClient = useQueryClient();
    const queryKey = featureScriptFavoritesQueryKey();
    return useMutation<unknown, Error, boolean>({
        mutationKey: ["favorite-featurescript", feature.id],
        mutationFn: (favorite) => {
            const path = `/featurescripts/${feature.id}/favorite`;
            return favorite ? apiPost(path) : apiDelete(path);
        },
        onMutate: async (favorite) => {
            await queryClient.cancelQueries({ queryKey });
            queryClient.setQueryData<FeatureScriptFavoritesOut>(
                queryKey,
                (data) =>
                    data && {
                        featureScriptIds: favorite
                            ? [...data.featureScriptIds, feature.id]
                            : data.featureScriptIds.filter(
                                  (id) => id !== feature.id
                              )
                    }
            );
        },
        onError: (error, favorite) =>
            handleAppError(
                error,
                favorite
                    ? m.featureScriptsFavoriteFailed({ name: feature.name })
                    : m.featureScriptsUnfavoriteFailed({ name: feature.name })
            ),
        onSettled: () => queryClient.invalidateQueries({ queryKey })
    });
}

/** The owner's show or hide, which bumps the version every list is cached under. */
export function useSetVisibilityMutation(feature: FeatureScriptOut) {
    const queryClient = useQueryClient();
    return useMutation<unknown, Error, boolean>({
        mutationKey: ["featurescript-visibility", feature.id],
        mutationFn: (isVisible) =>
            apiPost(`/featurescripts/${feature.id}/visibility`, {
                body: { isVisible }
            }),
        onError: (error, isVisible) =>
            handleAppError(
                error,
                isVisible
                    ? m.featureScriptsShowFailed({ name: feature.name })
                    : m.featureScriptsHideFailed({ name: feature.name })
            ),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: versionsQueryKey() })
    });
}

/** Adds come in slowly, so reopening a card within minutes needn't ask again. */
const STATS_STALE_TIME = 5 * 60 * 1000;

/** The owner's Usage numbers, every feature's in one fetch, asked for while a card's Usage is open. */
export function useFeatureScriptStatsQuery() {
    return useQuery<FeatureScriptStatsOut>({
        queryKey: featureScriptStatsQueryKey(),
        queryFn: () => apiGet("/featurescripts/stats"),
        staleTime: STATS_STALE_TIME
    });
}
