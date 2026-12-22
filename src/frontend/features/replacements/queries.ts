import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import type {
    ReplacementIn,
    ReplacementPreviewOut
} from "@backend/features/replacements/contract";
import type { LibraryId } from "@backend/features/library/library-id";
import { apiGet, apiPost } from "../../lib/api-client";
import { toLibraryPath } from "../../lib/api-paths";
import { getAppErrorHandler } from "../../lib/errors";
import { useLibraryId } from "../../lib/library";
import { showLoadingToast, showSuccessToast } from "../../lib/notifications";
import { replacementPreviewQueryKey } from "../../lib/query-keys";
import { useRefreshLibrary } from "../../lib/refresh";
import { m } from "../../paraglide/messages";

const TOAST_ID = "replace-parts";

function getReplacementPreviewQuery(
    libraryId: LibraryId,
    replacement: ReplacementIn | undefined
) {
    return queryOptions<ReplacementPreviewOut>({
        queryKey: replacementPreviewQueryKey(libraryId, replacement),
        queryFn: () =>
            apiGet("/replacement-preview" + toLibraryPath(libraryId), {
                query: replacement && {
                    insertableIds: replacement.insertableIds.join(","),
                    replacementId: replacement.replacementId
                }
            }),
        enabled: replacement !== undefined
    });
}

/** How many saved parts would move; idle until both sides are picked. */
export function useReplacementPreviewQuery(
    replacement: ReplacementIn | undefined
) {
    const libraryId = useLibraryId();
    return useQuery(getReplacementPreviewQuery(libraryId, replacement));
}

export function useReplacePartsMutation() {
    const libraryId = useLibraryId();
    const refreshLibrary = useRefreshLibrary();
    return useMutation<ReplacementPreviewOut, Error, ReplacementIn>({
        mutationKey: ["replace-parts"],
        mutationFn: (replacement) =>
            apiPost("/replace-insertables" + toLibraryPath(libraryId), {
                body: replacement
            }),
        onMutate: ({ insertableIds }) => {
            showLoadingToast(
                m.replaceMenuReplacing({ count: insertableIds.length }),
                TOAST_ID
            );
        },
        onSuccess: (_result, { insertableIds }) => {
            showSuccessToast(
                m.replaceMenuReplaced({ count: insertableIds.length }),
                TOAST_ID
            );
        },
        onError: getAppErrorHandler(m.replaceMenuFailed(), TOAST_ID),
        onSettled: () => refreshLibrary()
    });
}
