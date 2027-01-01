/**
 * What Aster reads is kept in the browser for good, under versions the server raises. They're read at each visit and
 * return to the page, and pushed in between; whatever was read under one that has gone up is then read again.
 */
import {
    type QueryClient,
    type QueryFunctionContext,
    queryOptions,
    useQuery,
    useQueryClient
} from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import {
    type AsterVersionsOut,
    readerVersion
} from "@backend/features/cache-versions/contract";
import type { CacheVersionPush } from "@backend/features/push/contract";
import { apiGet } from "../../lib/api-client";

type VersionOf = (versions: AsterVersionsOut) => string;

export const asterVersionsKey = ["aster-versions"];

function getAsterVersionsQuery() {
    return queryOptions({
        queryKey: asterVersionsKey,
        queryFn: () => apiGet<AsterVersionsOut>("/aster-versions"),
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
                getAsterVersionsQuery()
            );
            return read(versionOf(versions), context);
        },
        staleTime: Infinity,
        meta: { versionOf }
    };
}

/** Keeps what's read current. Mounted once, by whatever page reads it. */
export function useAsterVersions(): void {
    const queryClient = useQueryClient();
    const { data } = useQuery({
        ...getAsterVersionsQuery(),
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
    return client.invalidateQueries({ queryKey: asterVersionsKey });
}

export function applyVersionPush(
    client: QueryClient,
    { scope, version }: CacheVersionPush
): void {
    const state = client.getQueryState<AsterVersionsOut>(asterVersionsKey);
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
    client.setQueryData<AsterVersionsOut>(
        asterVersionsKey,
        (old) =>
            old && { ...old, versions: { ...old.versions, [scope]: version } }
    );
}
