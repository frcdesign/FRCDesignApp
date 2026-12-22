import { useQuery } from "@tanstack/react-query";
import { type EnvironmentInfo } from "@backend/features/environments/contract";
import { apiGet } from "../../lib/api-client";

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
