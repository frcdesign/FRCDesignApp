import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
    AgentsOut,
    ConnectAgentIn
} from "@backend/features/agents/contract";
import { apiDelete, apiGet, apiPost } from "../../lib/api-client";
import { showReportableErrorToast } from "../../lib/errors";
import { m } from "../../paraglide/messages";

export const agentsQueryKey = ["agents"];

export function useAgentsQuery(isEnabled = true) {
    return useQuery({
        queryKey: agentsQueryKey,
        queryFn: () => apiGet<AgentsOut>("/agents"),
        enabled: isEnabled
    });
}

export function useConnectAgentMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: ConnectAgentIn) => apiPost("/agents", { body }),
        onError: (error) =>
            showReportableErrorToast(m.asterConnectFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: agentsQueryKey })
    });
}

export function useDisconnectAgentMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => apiDelete(`/agents/${id}`),
        onError: (error) =>
            showReportableErrorToast(m.asterDisconnectFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: agentsQueryKey })
    });
}
