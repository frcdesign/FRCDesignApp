/** Makes a robot in Aster of a STEP file, or of an assembly in Onshape, which writes it as one. */
import {
    type CreateDesignIn,
    type ImportStarted,
    LIBRARY_PATH,
    type MissingFilesOut,
    type OnshapeImportIn,
    type PublishIn,
    type UploadKeyOut
} from "@backend/features/aster/contract";
import {
    StepExportState,
    type StepExportStatus
} from "@backend/features/download/contract";
import { apiGet, apiPost } from "../../../lib/api-client";
import { appError, fromApiErrorBody } from "../../../lib/errors";
import { takeTurns } from "../../../lib/take-turns";
import { m } from "../../../paraglide/messages";
import type {
    ImportedRobot,
    ImportReply,
    ImportRequest,
    ImportStage
} from "./protocol";

/** Each look is one of the person's Onshape API calls, and a whole robot takes Onshape minutes. */
const FIRST_LOOK_MS = 4000;
const LAST_LOOK_MS = 30_000;
const EXPORT_TIMEOUT_MS = 20 * 60 * 1000;
const UPLOADS_AT_ONCE = 4;

/** What a robot is made of. */
export type ImportFrom = { step: Blob } | { onshape: OnshapeImportIn };

export type ImportProgress = ImportStage | "exporting";

/** Answers with the robot's id. It's added only once it's built, so a file that can't be read leaves none behind. */
export async function importRobot(
    from: ImportFrom,
    robot: CreateDesignIn,
    onProgress: (progress: ImportProgress) => void
): Promise<string> {
    const step =
        "step" in from ? from.step : await exported(from.onshape, onProgress);
    const built = await buildInWorker({ name: robot.name, step }, onProgress);
    onProgress("uploading");
    const { id, uploadKey } = await apiPost<UploadKeyOut>("/designs", {
        body: robot
    });
    await publish(built, uploadKey);
    return id;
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
        const response = await fetch(`/api${path}/file`);
        return (await checked(response)).blob();
    }
    throw appError(m.asterImportOnshapeFailed());
}

function buildInWorker(
    { name, step }: Pick<ImportRequest, "name" | "step">,
    onProgress: (progress: ImportProgress) => void
): Promise<ImportedRobot> {
    const worker = new Worker(new URL("./import-worker.ts", import.meta.url), {
        type: "module"
    });
    return new Promise<ImportedRobot>((resolve, reject) => {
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

/** As `assembly publish` does, with the robot's own key. */
async function publish(
    { manifest, source, files }: ImportedRobot,
    uploadKey: string
): Promise<void> {
    const send = async (method: string, path: string, body: BodyInit) => {
        const isJson = typeof body === "string";
        const response = await fetch(`/api/aster-upload/${path}`, {
            method,
            headers: {
                Authorization: `Bearer ${uploadKey}`,
                "Content-Type": isJson
                    ? "application/json"
                    : "application/octet-stream"
            },
            body
        });
        return checked(response);
    };
    const asked = JSON.stringify({ files: [...files.keys()] });
    const response = await send("POST", "missing", asked);
    const { missing } = (await response.json()) as MissingFilesOut;
    const inTurn = takeTurns(UPLOADS_AT_ONCE);
    await Promise.all(
        missing.map((hash) =>
            inTurn(() => send("PUT", `files/${hash}`, files.get(hash)!))
        )
    );
    const version: PublishIn = { ...manifest, source };
    await send("POST", "publish", JSON.stringify(version));
}

async function checked(response: Response): Promise<Response> {
    if (response.ok) return response;
    const body: unknown = await response.json().catch(() => undefined);
    throw fromApiErrorBody(body);
}
