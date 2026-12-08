import { skipToken, useMutation, useQuery } from "@tanstack/react-query";
import {
    type InsertSheetLayoutIn,
    type InsertSheetLayoutOut,
    type NestingOut,
    type WriteLayoutIn,
    type WriteLayoutOut
} from "@backend/features/nesting/contract";
import { type ElementPath } from "@backend/lib/onshape/path";
import { apiGet, apiPost } from "../../lib/api-client";
import { handleAppError } from "../../lib/errors";
import { sendOpenFeatureMessage } from "../../lib/messages";
import { showLoadingToast, showSuccessToast } from "../../lib/notifications";
import { nestingQueryKey } from "../../lib/query-keys";
import { m } from "../../paraglide/messages";
import { useIsSignedIn } from "../auth/access-level";

const pathOf = (partStudio: ElementPath): ElementPath => ({
    documentId: partStudio.documentId,
    instanceType: partStudio.instanceType,
    instanceId: partStudio.instanceId,
    elementId: partStudio.elementId
});

/**
 * Read again only on a refresh, and never retried: each read is a
 * FeatureScript call, which Onshape rations per user.
 */
export function useNestingQuery(partStudio: ElementPath) {
    const isSignedIn = useIsSignedIn();
    return useQuery<NestingOut>({
        queryKey: nestingQueryKey(partStudio),
        queryFn: isSignedIn
            ? () => apiGet("/nesting", { query: { ...pathOf(partStudio) } })
            : skipToken,
        staleTime: Infinity,
        retry: false
    });
}

/** Writes a layout into a Sheet layout; answers how the feature rebuilt. */
export function useWriteLayoutMutation(partStudio: ElementPath) {
    return useMutation({
        mutationKey: ["nesting-write", ...nestingQueryKey(partStudio)],
        mutationFn: (args: { featureId: string; layout: string }) =>
            apiPost<WriteLayoutOut>("/nesting/layout", {
                body: {
                    partStudio: pathOf(partStudio),
                    ...args
                } satisfies WriteLayoutIn
            }),
        onError: (error) => handleAppError(error, m.nestingApplyFailed())
    });
}

/** Adds a Sheet layout at its defaults, then opens its dialog in Onshape to pick the parts. */
export function useInsertSheetLayoutMutation(partStudio: ElementPath) {
    const toastId = "nesting-insert";
    return useMutation({
        mutationKey: ["nesting-insert", ...nestingQueryKey(partStudio)],
        mutationFn: () => {
            showLoadingToast(m.nestingInserting(), toastId);
            return apiPost<InsertSheetLayoutOut>("/nesting/insert", {
                body: {
                    partStudio: pathOf(partStudio)
                } satisfies InsertSheetLayoutIn
            });
        },
        onError: (error) =>
            handleAppError(error, m.nestingInsertFailed(), toastId),
        onSuccess: (result) => {
            if (result.featureId !== undefined) {
                sendOpenFeatureMessage(partStudio, result.featureId);
            }
            showSuccessToast(m.nestingInserted(), toastId);
        }
    });
}
