/** A leaf the frontend imports. */
import { DEFAULT_CONFIGURATION_KEY } from "../configurations/contract";

export enum StepExportState {
    ACTIVE = "active",
    DONE = "done",
    FAILED = "failed"
}

export enum StepExportKind {
    /** Onshape is exporting it; poll the status route, then fetch the file route. */
    TRANSLATION = "translation",
    /** A generated part's file from the parts cache, stored and ready. */
    STORED = "stored",
    /** A generated part's file the parts cache lacks: the browser renders it (`render-contract.ts`) and saves its own. */
    RENDER = "render"
}

export type StepExportOut =
    | {
          kind: StepExportKind.TRANSLATION;
          /** Onshape's translation id, which the status and file routes take. */
          translationId: string;
      }
    | {
          kind: StepExportKind.STORED | StepExportKind.RENDER;
          /** The route serving it, which the browser navigates to; for a render, once uploaded. */
          url: string;
      };

export interface StepExportStatus {
    state: StepExportState;
}

/** The file route, which the browser navigates to so it saves the response. */
export function stepExportFilePath(translationId: string): string {
    return `/api/step-export/${translationId}/file`;
}

/** A stored STEP file's route; `v` names the microversion it was stored under. */
export function storedStepFilePath(
    insertableId: string,
    microversionId: string,
    configurationKey: string
): string {
    const query = new URLSearchParams({ v: microversionId });
    if (configurationKey !== DEFAULT_CONFIGURATION_KEY) {
        query.set("configurationKey", configurationKey);
    }
    return `/api/step-file/insertable/${insertableId}?${query.toString()}`;
}
