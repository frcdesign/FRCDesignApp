import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
    Account,
    AccountIn,
    EmailSignInIn,
    SendCodeIn
} from "@backend/features/accounts/contract";
import { apiDelete, apiPost, apiPut } from "../../lib/api-client";
import { handleAppError } from "../../lib/errors";
import { m } from "../../paraglide/messages";

export function useSendCodeMutation() {
    return useMutation({
        mutationFn: (body: SendCodeIn) =>
            apiPost("/account/sign-in-code", { body }),
        onError: (error) => handleAppError(error, m.accountSendCodeFailed())
    });
}

/** Everything is read again, as whoever is signed in now. */
export function useEmailSignInMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: EmailSignInIn) =>
            apiPost<Account>("/account/sign-in", { body }),
        onError: (error) => handleAppError(error, m.accountSignInFailed()),
        onSuccess: () => {
            void queryClient.invalidateQueries();
        }
    });
}

export function useSaveAccountMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: AccountIn) => apiPut("/account", { body }),
        onError: (error) => handleAppError(error, m.accountNameFailed()),
        onSuccess: () => {
            void queryClient.invalidateQueries();
        }
    });
}

export function useDeleteAccountMutation() {
    return useMutation({
        mutationFn: () => apiDelete("/account"),
        onError: (error) => handleAppError(error, m.accountDeleteFailed()),
        onSuccess: () => window.location.reload()
    });
}
