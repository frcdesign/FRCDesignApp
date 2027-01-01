/** The cache versions every immutable url's `?v=` is keyed by, fetched together. */
import { queryOptions } from "@tanstack/react-query";
import { type VersionsOut } from "@backend/features/library/contract";
import { type LibraryId } from "@backend/features/library/library-id";
import { apiGet } from "./api-client";
import { queryClient, retryUnexpected } from "./query-client";
import { versionsQueryKey } from "./query-keys";

/** With the default backoff of 1, 2, 4, 8 then 16 s, a library outlasts half a minute of failed reads. */
const VERSIONS_RETRIES = 5;

export function getVersionsQuery() {
    return queryOptions<VersionsOut>({
        queryKey: versionsQueryKey(),
        queryFn: () => apiGet("/versions"),
        // The library route awaits this, so giving up is the crash page.
        retry: retryUnexpected(VERSIONS_RETRIES),
        // Pushes and the refresh flows move it.
        staleTime: Infinity
    });
}

/** For a loader: the versions as they stand, fetched if they aren't yet. */
export function ensureVersions(): Promise<VersionsOut> {
    return queryClient.ensureQueryData(getVersionsQuery());
}

/** Never moves back, and refetches rather than racing a fetch in flight that could land older. */
async function applyPushedVersion(
    update: (versions: VersionsOut) => VersionsOut
): Promise<void> {
    const queryKey = versionsQueryKey();
    const state = queryClient.getQueryState<VersionsOut>(queryKey);
    if (!state?.data || state.fetchStatus !== "idle") {
        await queryClient.invalidateQueries({ queryKey });
        return;
    }
    const next = update(state.data);
    if (next !== state.data) {
        queryClient.setQueryData(queryKey, next);
    }
}

/** Resolves once the versions are as new as it. */
export function setLibraryVersion(
    libraryId: LibraryId,
    version: number
): Promise<void> {
    return applyPushedVersion((versions) =>
        version > versions.libraries[libraryId]
            ? {
                  ...versions,
                  libraries: { ...versions.libraries, [libraryId]: version }
              }
            : versions
    );
}

export function setFeatureScriptsVersion(version: number): void {
    void applyPushedVersion((versions) =>
        version > versions.featureScripts
            ? { ...versions, featureScripts: version }
            : versions
    );
}
