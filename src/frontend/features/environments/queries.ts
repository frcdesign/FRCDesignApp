import { useQuery } from "@tanstack/react-query";
import { type EnvironmentInfo } from "@backend/features/environments/contract";
import { type SeedStatus } from "@backend/features/environments/seed-contract";
import { apiGet, apiPost } from "../../lib/api-client";

export const ENVIRONMENT_QUERY_KEY = ["environment"];

/** Fixed for a deploy. */
export function useEnvironmentInfo(): EnvironmentInfo | undefined {
    const { data } = useQuery({
        queryKey: ENVIRONMENT_QUERY_KEY,
        queryFn: () => apiGet<EnvironmentInfo>("/environment"),
        staleTime: Infinity
    });
    return data;
}

/** The seed's Preview alone. */
export function useSeedStatus() {
    return useQuery({
        queryKey: ["seed-status"],
        queryFn: () => apiGet<SeedStatus>("/seed/status"),
        refetchInterval: 10_000
    });
}

export function buildSeed(): Promise<void> {
    return apiPost("/seed/build");
}

export function finalizeSeed(): Promise<void> {
    return apiPost("/seed/finalize");
}

export function archiveSeedPage(cursor?: string): Promise<{ cursor?: string }> {
    return apiPost("/seed/archive", {
        query: cursor === undefined ? undefined : { cursor }
    });
}
