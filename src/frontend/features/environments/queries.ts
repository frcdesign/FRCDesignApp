import { useQuery } from "@tanstack/react-query";
import {
    type EnvironmentInfo,
    type EnvironmentList
} from "@backend/features/environments/contract";
import { EnvironmentKind } from "@backend/features/environments/environment";
import { apiGet, apiPost } from "../../lib/api-client";
import { LAUNCH_KEYS } from "../../lib/onshape-launch";
import { useOnshapeLaunch } from "../../lib/onshape-params";

/** Which deployment this is; fixed for a deploy. */
export function useEnvironmentInfo(): EnvironmentInfo | undefined {
    const { data } = useQuery({
        queryKey: ["environment"],
        queryFn: () => apiGet<EnvironmentInfo>("/environment"),
        staleTime: Infinity
    });
    return data;
}

export function useIsEnvironment(kind: EnvironmentKind): boolean {
    return useEnvironmentInfo()?.kind === kind;
}

/** Staging's selector: staging and the open PR environments. */
export function useEnvironmentList() {
    return useQuery({
        queryKey: ["environments"],
        queryFn: () => apiGet<EnvironmentList>("/environments")
    });
}

export function chooseEnvironment(number: number | null): Promise<void> {
    return apiPost("/environments/choice", { body: { number } });
}

/** The launch as `/init` takes it, so the selector can open the panel again where it was. */
export function useLaunchQuery(): string {
    const launch = useOnshapeLaunch();
    const query = new URLSearchParams();
    for (const key of LAUNCH_KEYS) {
        const value = launch[key];
        if (value !== undefined) query.set(key, value);
    }
    return query.toString();
}
