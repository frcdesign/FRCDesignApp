import { useCallback } from "react";
import { useRouter } from "@tanstack/react-router";
import { queryClient } from "./query-client";
import {
    accessDataQueryKey,
    isVersionedLibraryQuery,
    libraryQueryKey,
    savedPartsQueryKey,
    versionsQueryKey
} from "./query-keys";
import { useLibraryId } from "./library";
import { readKeptAgain } from "./reader-versions";
import { setLibraryVersion } from "./versions";

interface RefreshLibraryOptions {
    /** For a failed mutation: refetches versioned queries to drop optimistic patches. */
    discardPatches?: boolean;
    /** The new cache version, when a push carried it; otherwise the versions are refetched. */
    version?: number;
}

/**
 * Leaves versioned queries alone: their urls are immutable, so refetching the
 * old version restores its old state. The bump moves to a new key, which fetches.
 */
export function useRefreshLibrary(): (
    options?: RefreshLibraryOptions
) => Promise<void> {
    const router = useRouter();
    const libraryId = useLibraryId();
    return useCallback(
        async ({
            discardPatches = false,
            version
        }: RefreshLibraryOptions = {}) => {
            // First, as saved parts and recents are kept under it too, and the loaders below read it.
            await (version === undefined
                ? queryClient.invalidateQueries({
                      queryKey: versionsQueryKey()
                  })
                : setLibraryVersion(libraryId, version));
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: libraryQueryKey(libraryId),
                    predicate: (query) =>
                        discardPatches ||
                        !isVersionedLibraryQuery(query.queryKey)
                }),
                queryClient.invalidateQueries({
                    queryKey: accessDataQueryKey()
                })
            ]);
            await router.invalidate();
        },
        [router, libraryId]
    );
}

/** Refreshes just the current user's saved parts. */
export function useRefreshSavedParts(): () => Promise<void> {
    const router = useRouter();
    const libraryId = useLibraryId();
    return useCallback(async () => {
        await readKeptAgain(queryClient, savedPartsQueryKey(libraryId));
        await router.invalidate();
    }, [router, libraryId]);
}
