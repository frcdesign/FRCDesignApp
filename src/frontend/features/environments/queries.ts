import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { type EnvironmentInfo } from "@backend/features/environments/contract";
import { type SeedStatus } from "@backend/features/environments/seed-contract";
import { apiGet, apiPost } from "../../lib/api-client";
import { useEmulationOffered } from "../../lib/onshape-emulation";

/** Fixed for a deploy. The navbar's build menu mounts it with the app, which keeps `useEmulationOffered` current. */
export function useEnvironmentInfo(): EnvironmentInfo | undefined {
    const { data } = useQuery({
        queryKey: ["environment"],
        queryFn: () => apiGet<EnvironmentInfo>("/environment"),
        staleTime: Infinity
    });
    const offered = data?.emulatesOnshape ?? false;
    useEffect(() => {
        useEmulationOffered.setState({ offered });
    }, [offered]);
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
