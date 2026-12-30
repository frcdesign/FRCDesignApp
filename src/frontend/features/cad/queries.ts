import { useMutation } from "@tanstack/react-query";
import {
    CadHost,
    type CadPartOut,
    toCadPartInfo
} from "@backend/features/cad/contract";
import type { UseSource } from "@backend/features/analytics/usage";
import type { PartialSelection } from "@backend/features/configurations/contract";
import { PartFileKind } from "@backend/features/generated-parts/render-contract";
import type { InsertableOut } from "@backend/features/library/contract";
import type { PageMesh } from "../../../../fs/src/cli/page-mesh.ts";
import { apiPost } from "../../lib/api-client";
import { toInsertablePath } from "../../lib/api-paths";
import { useCadLaunch } from "../../lib/cad-host";
import { handleAppError } from "../../lib/errors";
import {
    showErrorToast,
    showLoadingToast,
    showSuccessToast,
    showWarningToast
} from "../../lib/notifications";
import { m } from "../../paraglide/messages";
import {
    loadMesh,
    type MissingFiles,
    renderMissing,
    UnbuildableError
} from "../generated-parts/renderer";
import { CadInsertError, CadProblem, insertIntoCad } from "./bridge";
import { type CadDecal, cadDecals } from "./decals";

interface CadInsertArgs {
    source: UseSource;
    /** Picked from the insert menu's list. */
    fromList?: boolean;
}

export async function fetchText(url: string): Promise<string> {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Part file answered ${response.status}`);
    }
    return response.text();
}

/** The part is still worth having without them, so a failure is only logged. */
async function decalsOf(
    host: CadHost,
    insertableId: string,
    selection: PartialSelection | undefined,
    files: MissingFiles
): Promise<CadDecal[]> {
    try {
        const rendered = files[PartFileKind.MESH];
        const mesh = rendered
            ? (JSON.parse(new TextDecoder().decode(rendered)) as PageMesh)
            : await loadMesh(insertableId, selection ?? {});
        return cadDecals(host, mesh);
    } catch (error) {
        console.error("Failed to place a part's decals", error);
        return [];
    }
}

/** What the person can put right; undefined for anything else. */
export function fixable(
    error: unknown,
    host: CadHost | undefined
): string | undefined {
    if (error instanceof UnbuildableError) {
        return error.refusal?.status?.message;
    }
    if (!(error instanceof CadInsertError)) return undefined;
    switch (error.problem) {
        case CadProblem.NO_DOCUMENT:
            return host === CadHost.SOLIDWORKS
                ? m.cadNoAssembly()
                : m.cadNoDesign();
        case CadProblem.UNSAVED:
            return m.cadUnsaved();
        case CadProblem.PART_DESIGN:
            return m.cadPartDesign();
        case CadProblem.FAILED:
            return undefined;
    }
}

/** Puts a FeatureScript part into the CAD program whose add-in shows the app. */
export function useCadInsertMutation(
    insertable: InsertableOut,
    /** Partial is fine: the server makes it whole. */
    selection: PartialSelection | undefined,
    args: CadInsertArgs
) {
    const launch = useCadLaunch((state) => state.launch);
    const { id, name } = insertable;
    const toastId = "insert-" + id;
    return useMutation({
        mutationKey: ["cad-insert", id],
        mutationFn: async () => {
            // Insert buttons don't render without one.
            if (!launch) throw new Error("Nothing to insert into.");
            const { host, installId } = launch;
            showLoadingToast(m.insertInserting({ name }), toastId);
            // First, as it has the server serve the files it does hold
            const files = await renderMissing(id, selection);
            const part = await apiPost<CadPartOut>(
                "/cad-part" + toInsertablePath(id),
                { body: { selection } }
            );
            const step = files[PartFileKind.STEP];
            const metadata = files[PartFileKind.JSON];
            const decoder = new TextDecoder();
            const info = metadata
                ? toCadPartInfo(JSON.parse(decoder.decode(metadata)))
                : part.info;
            const [stepText, decals] = await Promise.all([
                step ? decoder.decode(step) : fetchText(part.stepUrl),
                decalsOf(host, id, selection, files)
            ]);
            const inserted = await insertIntoCad(host, {
                fileKey: part.fileKey,
                part: { ...info, name: info?.name ?? name },
                step: stepText,
                decals
            });
            // The part is in, whatever happens to its record.
            void apiPost("/cad-insert" + toInsertablePath(id), {
                body: { host, installId, selection, ...args }
            }).catch(() => undefined);
            return inserted;
        },
        onError: (error) => {
            const message = fixable(error, launch?.host);
            if (message !== undefined) {
                showErrorToast(message, toastId);
                return;
            }
            handleAppError(error, m.insertFailed({ name }), toastId, {
                part: { insertable, selection }
            });
        },
        onSuccess: ({ decalProblem }) => {
            if (decalProblem === undefined) {
                showSuccessToast(m.insertSucceeded({ name }), toastId);
                return;
            }
            console.error("Decals missing from a part", decalProblem);
            showWarningToast(m.cadInsertedWithoutDecals({ name }), toastId);
        }
    });
}
