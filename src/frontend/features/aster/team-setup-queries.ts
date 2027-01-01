import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
    NewReferenceFileIn,
    NewReferenceIn,
    NewReferenceOut,
    TeamReference,
    TeamSetupIn,
    TeamSetupOut,
    TeamSetupsOut
} from "@backend/features/aster/team-setup-contract";
import {
    apiDelete,
    apiGet,
    apiPost,
    apiPostFile,
    apiPut,
    apiPutText
} from "../../lib/api-client";
import { handleAppError } from "../../lib/errors";
import { showSuccessToast, showWarningToast } from "../../lib/notifications";
import { m } from "../../paraglide/messages";
import { useIsIdentified } from "../auth/access-level";
import { toJpeg } from "./jpeg";
import { readPdfText } from "./read-pdf";
import { keptQuery, readVersionsAgain } from "../../lib/reader-versions";

export const teamSetupsQueryKey = ["team-setups"];
const SETUPS_PATH = "/team-setups";
const REFERENCES_PATH = "/team-references";
const PDF = "application/pdf";

/** Pending, and never fetched, while signed out. */
export function useTeamSetupsQuery() {
    return useQuery({
        queryKey: teamSetupsQueryKey,
        ...keptQuery((cacheId) =>
            apiGet<TeamSetupsOut>(SETUPS_PATH, { cacheId })
        ),
        enabled: useIsIdentified()
    });
}

/** A team's, or without one that of whoever's on their own. Undefined until there is one. */
export function setupOf(
    data: TeamSetupsOut | undefined,
    teamId: string | undefined
): TeamSetupOut | undefined {
    return data?.setups.find((each) =>
        teamId === undefined ? !each.team : each.teamId === teamId
    );
}

function useReadSetupsAgain() {
    const queryClient = useQueryClient();
    return () => readVersionsAgain(queryClient);
}

export function useSaveSetupMutation() {
    const readAgain = useReadSetupsAgain();
    return useMutation({
        mutationFn: (body: TeamSetupIn) => apiPut(SETUPS_PATH, { body }),
        onSuccess: () => showSuccessToast(m.asterSetupSaved()),
        onError: (error) => handleAppError(error, m.asterSetupSaveFailed()),
        onSettled: readAgain
    });
}

interface AddReferenceIn extends Omit<NewReferenceIn, "text"> {
    notes?: string;
    file?: File;
}

export function useAddReferenceMutation() {
    const readAgain = useReadSetupsAgain();
    return useMutation({
        mutationFn: addReference,
        onError: (error) => handleAppError(error, m.asterReferenceAddFailed()),
        onSettled: readAgain
    });
}

async function addReference({
    notes,
    file,
    ...about
}: AddReferenceIn): Promise<void> {
    if (file?.type === PDF) {
        // Before it's sent, since one that can't be opened isn't worth keeping
        const text = await readPdfText(file);
        const { id } = await sendFile(about, file.name, file);
        if (text) {
            await apiPutText(`${REFERENCES_PATH}/${id}/text`, text);
        } else showWarningToast(m.asterReferenceNoText());
        return;
    }
    if (file?.type.startsWith("image/")) {
        const jpeg = Uint8Array.from(atob(await toJpeg(file)), (letter) =>
            letter.charCodeAt(0)
        );
        const blob = new Blob([jpeg], { type: "image/jpeg" });
        await sendFile(about, file.name, blob);
        return;
    }
    const body: NewReferenceIn = {
        ...about,
        text: file ? await file.text() : notes
    };
    await apiPost<NewReferenceOut>(REFERENCES_PATH, { body });
}

function sendFile(
    { teamId, title, note }: NewReferenceIn,
    name: string,
    file: Blob
) {
    const query = {
        title,
        name,
        ...(teamId && { teamId }),
        ...(note && { note })
    } satisfies NewReferenceFileIn;
    return apiPostFile<NewReferenceOut>(`${REFERENCES_PATH}/file`, file, {
        query
    });
}

export function useDeleteReferenceMutation() {
    const readAgain = useReadSetupsAgain();
    return useMutation({
        mutationFn: (id: string) => apiDelete(`${REFERENCES_PATH}/${id}`),
        onError: (error) =>
            handleAppError(error, m.asterReferenceDeleteFailed()),
        onSettled: readAgain
    });
}

/** Where a reference opens: its link, its file, or its words. */
export function referenceUrl({ id, url, file }: TeamReference): string {
    return url ?? `/api${REFERENCES_PATH}/${id}/${file ? "file" : "text"}`;
}
