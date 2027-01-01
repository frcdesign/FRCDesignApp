/** Makes a robot in Aster of a STEP file, or of an assembly in Onshape, which writes it as one. */
import {
    type CreateDesignIn,
    type ImportStarted,
    LIBRARY_PATH,
    type OnshapeImportIn,
    type UploadKeyOut
} from "@backend/features/aster/contract";
import {
    StepExportState,
    type StepExportStatus
} from "@backend/features/download/contract";
import { apiGet, apiPost } from "../../../lib/api-client";
import { appError } from "../../../lib/errors";
import { m } from "../../../paraglide/messages";
import { receiveRobot } from "../../cad/transfer";
import { checked, uploadRobot } from "../upload-robot";
import type { UploadedRobot } from "../uploaded-robot";
import type { ImportReply, ImportRequest, ImportStage } from "./protocol";

/** Each look is one of the person's Onshape API calls, and a whole robot takes Onshape minutes. */
const FIRST_LOOK_MS = 4000;
const LAST_LOOK_MS = 30_000;
const EXPORT_TIMEOUT_MS = 20 * 60 * 1000;

/** What a robot is made of. */
export type ImportFrom =
    | { step: Blob }
    | { onshape: OnshapeImportIn }
    /** The id of one on its way from a CAD program's add-in. */
    | { transfer: string };

export type ImportProgress = ImportStage | "exporting" | "receiving";

/** Answers with the robot's id. It's added only once it's built, so a file that can't be read leaves none behind. */
export async function importRobot(
    from: ImportFrom,
    robot: CreateDesignIn,
    onProgress: (progress: ImportProgress) => void
): Promise<string> {
    const step = await stepOf(from, onProgress);
    const built = await buildInWorker({ name: robot.name, step }, onProgress);
    onProgress("uploading");
    const { id, uploadKey } = await apiPost<UploadKeyOut>("/designs", {
        body: robot
    });
    await uploadRobot(built, { key: uploadKey });
    return id;
}

async function stepOf(
    from: ImportFrom,
    onProgress: (progress: ImportProgress) => void
): Promise<Blob> {
    if ("step" in from) return from.step;
    if ("onshape" in from) return exported(from.onshape, onProgress);
    onProgress("receiving");
    return receiveRobot(from.transfer);
}

async function exported(
    assembly: OnshapeImportIn,
    onProgress: (progress: ImportProgress) => void
): Promise<Blob> {
    onProgress("exporting");
    const { translationId } = await apiPost<ImportStarted>("/aster-import", {
        body: assembly
    });
    const path = `/aster-import/${encodeURIComponent(translationId)}`;
    const deadline = Date.now() + EXPORT_TIMEOUT_MS;
    for (
        let wait = FIRST_LOOK_MS;
        Date.now() < deadline;
        wait = Math.min(wait * 1.6, LAST_LOOK_MS)
    ) {
        await new Promise((resolve) => setTimeout(resolve, wait));
        const { state } = await apiGet<StepExportStatus>(path);
        if (state === StepExportState.FAILED) break;
        if (state === StepExportState.ACTIVE) continue;
        return (await checked(await fetch(`/api${path}/file`))).blob();
    }
    throw appError(m.asterImportOnshapeFailed());
}

function buildInWorker(
    { name, step }: Pick<ImportRequest, "name" | "step">,
    onProgress: (progress: ImportProgress) => void
): Promise<UploadedRobot> {
    const worker = new Worker(new URL("./import-worker.ts", import.meta.url), {
        type: "module"
    });
    return new Promise<UploadedRobot>((resolve, reject) => {
        worker.onmessage = ({ data }: MessageEvent<ImportReply>) => {
            if ("stage" in data) {
                onProgress(data.stage);
            } else if ("robot" in data) {
                resolve(data.robot);
            } else {
                console.error(data.stack ?? data.error);
                reject(
                    data.isExpected
                        ? appError(m.asterImportUnreadable())
                        : new Error(data.error)
                );
            }
        };
        worker.onerror = ({ message }) =>
            reject(new Error(message || "The import stopped"));
        const request: ImportRequest = { name, step, libraryUrl: LIBRARY_PATH };
        worker.postMessage(request);
    }).finally(() => worker.terminate());
}
