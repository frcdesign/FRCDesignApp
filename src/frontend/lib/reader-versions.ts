/**
 * What someone reads as themselves is kept in the browser for good, under versions the server raises. They're read at each visit and
 * return to the page, and pushed in between; whatever was read under one that has gone up is then read again.
 */
import {
    type QueryClient,
    type QueryKey,
    type QueryFunctionContext,
    queryOptions,
    useQuery,
    useQueryClient
} from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import {
    type ReaderVersionsOut,
    readerVersion,
    withLibraryVersion
} from "@backend/features/cache-versions/contract";
import type { LibraryId } from "@backend/features/library/library-id";
import type { CacheVersionPush } from "@backend/features/push/contract";
import { apiGet } from "./api-client";
import { getVersionsQuery } from "./versions";

type VersionOf = (versions: ReaderVersionsOut) => string;

export const readerVersionsKey = ["reader-versions"];

export function getReaderVersionsQuery() {
    return queryOptions({
        queryKey: readerVersionsKey,
        queryFn: () => apiGet<ReaderVersionsOut>("/reader-versions"),
        staleTime: Infinity,
        // For as long as what was read under them
        gcTime: Infinity
    });
}

/** What a query shares that reads what's kept. Its key has no version, so what's shown stays until the next has come. */
export function keptQuery<Value>(
    read: (cacheId: string, context: QueryFunctionContext) => Promise<Value>,
    /** Which of the versions it's kept under. */
    versionOf: VersionOf = readerVersion
) {
    return {
        queryFn: async (context: QueryFunctionContext) => {
            const versions = await context.client.ensureQueryData(
                getReaderVersionsQuery()
            );
            return read(versionOf(versions), context);
        },
        staleTime: Infinity,
        meta: { versionOf }
    };
}

/** As {@link keptQuery}, for what's read in a library, whose own refresh has it read again. */
export function keptLibraryQuery<Value>(
    libraryId: LibraryId,
    path: string,
    versionOf: VersionOf
) {
    return keptQuery(async (version, { client }) => {
        const { libraries } = await client.ensureQueryData(getVersionsQuery());
        return apiGet<Value>(path, {
            cacheId: withLibraryVersion(version, libraries[libraryId])
        });
    }, versionOf);
}

/** Keeps what's read current. Mounted once, by whatever page reads it. */
export function useReaderVersions(): void {
    const queryClient = useQueryClient();
    const { data } = useQuery({
        ...getReaderVersionsQuery(),
        // A push can have been missed while the page was hidden, or not there
        refetchOnMount: "always",
        refetchOnWindowFocus: "always"
    });
    const last = useRef(data);
    useEffect(() => {
        const before = last.current;
        last.current = data;
        if (!before || !data || before === data) return;
        void queryClient.invalidateQueries({
            // One whose own version stayed would only get what the browser kept, and lose what was added to it here
            predicate: ({ meta }) => {
                const versionOf = meta?.versionOf as VersionOf | undefined;
                return !!versionOf && versionOf(before) !== versionOf(data);
            }
        });
    }, [queryClient, data]);
}

/** Has whatever changed read again. For after a change made here, whose push can be missed. */
export function readVersionsAgain(client: QueryClient): Promise<void> {
    return client.invalidateQueries({ queryKey: readerVersionsKey });
}

/** Reads what a change made here was to, whether it worked or not, since what's shown may have been changed first. */
export async function readKeptAgain(
    client: QueryClient,
    queryKey?: QueryKey
): Promise<void> {
    await readVersionsAgain(client);
    await client.invalidateQueries({ queryKey }, { cancelRefetch: false });
}

export function applyVersionPush(
    client: QueryClient,
    { scope, version }: CacheVersionPush
): void {
    const state = client.getQueryState<ReaderVersionsOut>(readerVersionsKey);
    const known = state?.data?.versions[scope];
    // Someone's own goes up with the teams they're on, which only the server knows
    if (
        known === undefined ||
        scope.startsWith("user:") ||
        state?.fetchStatus !== "idle"
    ) {
        void readVersionsAgain(client);
        return;
    }
    if (version <= known) return;
    client.setQueryData<ReaderVersionsOut>(
        readerVersionsKey,
        (old) =>
            old && { ...old, versions: { ...old.versions, [scope]: version } }
    );
}
