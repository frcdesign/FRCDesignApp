import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
    AgentsOut,
    AllowAgentIn,
    AllowAgentOut,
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

/** Answers an app that asked to sign in, by going back to it. */
export function useAllowAgentMutation() {
    return useMutation({
        mutationFn: (body: AllowAgentIn) =>
            apiPost<AllowAgentOut>("/agents/sign-in", { body }),
        onSuccess: ({ url }) => window.location.assign(url),
        onError: (error) =>
            showReportableErrorToast(m.asterConnectFailed(), error)
    });
}

/** Makes a key in this browser and connects it. Only its hash is sent, as with one an agent makes. */
export function useNewAgentKeyMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async () => {
            const key = toHex(crypto.getRandomValues(new Uint8Array(32)));
            const digest = await crypto.subtle.digest(
                "SHA-256",
                new TextEncoder().encode(key)
            );
            const body: ConnectAgentIn = {
                keyHash: toHex(new Uint8Array(digest)),
                name: m.asterAiDirectName()
            };
            await apiPost("/agents", { body });
            return key;
        },
        onError: (error) =>
            showReportableErrorToast(m.asterConnectFailed(), error),
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: agentsQueryKey })
    });
}

function toHex(bytes: Uint8Array): string {
    return [...bytes]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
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
