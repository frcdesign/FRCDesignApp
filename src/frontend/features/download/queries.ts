import { useMutation } from "@tanstack/react-query";
import {
    StepExportKind,
    StepExportState,
    stepExportFilePath,
    type StepExportOut,
    type StepExportStatus
} from "@backend/features/download/contract";
import { type InsertableOut } from "@backend/features/library/contract";
import { type UseSource } from "@backend/features/analytics/usage";
import { type PartialSelection } from "@backend/features/configurations/contract";
import { apiGet, apiPost } from "../../lib/api-client";
import { appError, handleAppError } from "../../lib/errors";
import {
    showErrorToast,
    showLoadingToast,
    showSuccessToast
} from "../../lib/notifications";
import { toInsertablePath } from "../../lib/api-paths";
import { m } from "../../paraglide/messages";
import { PartFileKind } from "@backend/features/generated-parts/render-contract";
import { renderMissing, UnbuildableError } from "../generated-parts/renderer";

/** Onshape asks for polling with a backoff; most exports finish in seconds. */
const FIRST_POLL_MS = 1000;
const MAX_POLL_MS = 5000;
/** Past this the export is given up on, though Onshape may still finish it. */
const EXPORT_TIMEOUT_MS = 5 * 60 * 1000;

function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Resolves once Onshape has the file; throws once it fails or the wait runs out. */
async function waitForExport(
    translationId: string,
    name: string
): Promise<void> {
    const deadline = Date.now() + EXPORT_TIMEOUT_MS;
    let delay = FIRST_POLL_MS;
    while (Date.now() < deadline) {
        await wait(delay);
        const { state } = await apiGet<StepExportStatus>(
            `/step-export/${translationId}`
        );
        switch (state) {
            case StepExportState.DONE:
                return;
            case StepExportState.FAILED:
                throw appError(m.downloadStepOnshapeFailed({ name }));
            case StepExportState.ACTIVE:
                delay = Math.min(delay * 1.5, MAX_POLL_MS);
        }
    }
    throw appError(m.downloadStepTimedOut({ name }));
}

/** Renders the part here, uploading it when signed in; the STEP file, unless the server's cache had it. */
async function renderStep(
    insertableId: string,
    selection: PartialSelection | undefined,
    name: string
): Promise<Uint8Array | undefined> {
    try {
        return (await renderMissing(insertableId, selection))[
            PartFileKind.STEP
        ];
    } catch (error) {
        if (error instanceof UnbuildableError && !error.refusal) {
            throw appError(m.downloadStepUnbuildable({ name }));
        }
        throw error;
    }
}

/** The route answers with an attachment, so the page stays where it is. */
function saveFile(path: string): void {
    const link = document.createElement("a");
    link.href = path;
    link.click();
}

/** Saves a file rendered in this browser. */
function saveRendered(bytes: Uint8Array, name: string): void {
    const url = URL.createObjectURL(
        new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "model/step" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name}.step`;
    link.click();
    // The click starts the download before the url is let go.
    setTimeout(() => URL.revokeObjectURL(url));
}

/** What a download records beside the part, as an insert does. */
export interface DownloadArgs {
    isSaved: boolean;
    source: UseSource;
    /** Picked from the insert menu's list. */
    fromList?: boolean;
}

export function useStepExportMutation(
    insertable: InsertableOut,
    /** Partial is fine: the server makes it whole. */
    selection: PartialSelection | undefined,
    downloadArgs: DownloadArgs
) {
    const toastId = "step-export-" + insertable.id;
    const name = insertable.name;
    return useMutation({
        mutationKey: ["step-export", insertable.id],
        mutationFn: async () => {
            showLoadingToast(
                insertable.isGenerated
                    ? m.downloadStepPreparing({ name })
                    : m.downloadStepExporting({ name }),
                toastId
            );
            const answer = await apiPost<StepExportOut>(
                "/step-export" + toInsertablePath(insertable.id),
                { body: { selection, ...downloadArgs } }
            );
            switch (answer.kind) {
                case StepExportKind.RENDER: {
                    const step = await renderStep(
                        insertable.id,
                        selection,
                        name
                    );
                    if (step) {
                        saveRendered(step, name);
                    } else {
                        saveFile(answer.url);
                    }
                    break;
                }
                case StepExportKind.STORED:
                    saveFile(answer.url);
                    break;
                case StepExportKind.TRANSLATION:
                    await waitForExport(answer.translationId, name);
                    saveFile(stepExportFilePath(answer.translationId));
                    break;
            }
        },
        onError: (error) => {
            // The configuration's own error, so there's nothing to report.
            const refusal =
                error instanceof UnbuildableError
                    ? error.refusal?.status?.message
                    : undefined;
            if (refusal !== undefined) {
                showErrorToast(refusal, toastId);
                return;
            }
            handleAppError(error, m.downloadStepFailed({ name }), toastId);
        },
        onSuccess: () =>
            showSuccessToast(m.downloadStepDownloaded({ name }), toastId)
    });
}
