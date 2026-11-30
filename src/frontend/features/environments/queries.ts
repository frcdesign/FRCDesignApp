import { useQuery } from "@tanstack/react-query";
import { type EnvironmentInfo } from "@backend/features/environments/contract";
import { apiGet } from "../../lib/api-client";

/** Fixed for a deploy. */
export function useEnvironmentInfo(): EnvironmentInfo | undefined {
    const { data } = useQuery({
        queryKey: ["environment"],
        queryFn: () => apiGet<EnvironmentInfo>("/environment"),
        staleTime: Infinity
    });
    return data;
}
