import { createFileRoute, Outlet } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { queryClient } from "../../../../lib/query-client";
import { getReaderVersionsQuery } from "../../../../lib/reader-versions";
import { prefetchSavedParts } from "../../../../features/saved-parts/queries";
import { prefetchRecents } from "../../../../features/recents/queries";
import {
    ensureLibraryVersion,
    getLibraryQuery,
    useLibraryQuery
} from "../../../../features/library/queries";
import { getSearchDbQuery } from "../../../../features/search/queries";
import { parseLibraryId } from "../../../../lib/library";
import { useAppParamMirror } from "../../../../lib/app-params";
import { finishLaunch } from "../../../../lib/timing";
import { getUiState, updateUiState } from "../../../../lib/ui-state";
import { useRestoreInsertMenu } from "../../../../features/insert/restore-insert-menu";

export const Route = createFileRoute("/app/library/$libraryId")({
    component: Library,
    params: {
        parse: ({ libraryId }) => ({ libraryId: parseLibraryId(libraryId) }),
        stringify: ({ libraryId }) => ({ libraryId })
    },
    /**
     * The url selects the library, so the store follows it. Skipped until a tab
     * is chosen: being shown the default isn't choosing it.
     */
    onEnter: (match) => {
        if (getUiState().tabId) {
            updateUiState({ tabId: match.params.libraryId });
        }
    },
    loader: async ({ params }) => {
        const { libraryId } = params;
        void queryClient.prefetchQuery(getReaderVersionsQuery());
        // The only awaited fetch: everything below keys its url off the version.
        const cacheVersion = await ensureLibraryVersion(libraryId);
        void queryClient.prefetchQuery(
            getLibraryQuery(libraryId, cacheVersion)
        );
        void queryClient.prefetchQuery(
            getSearchDbQuery(libraryId, cacheVersion)
        );
        void prefetchSavedParts(libraryId);
        void prefetchRecents(libraryId);
    }
});

function Library(): ReactNode {
    useAppParamMirror();
    useRestoreInsertMenu();
    const isLoaded = useLibraryQuery().isSuccess;

    useEffect(() => {
        if (isLoaded) finishLaunch();
    }, [isLoaded]);

    return <Outlet />;
}
