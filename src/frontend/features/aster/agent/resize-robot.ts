import { LIBRARY_PATH } from "@backend/features/aster/contract";
import type { UploadedRobot } from "../uploaded-robot";
import { inWorker, readBase } from "./agent-jobs";
import type { ResizeRequest } from "./protocol";

/** Builds a robot in this tab with some of its sizes changed, and saves nothing. Says why where a size makes no robot. */
export async function resizeRobot(
    designId: string,
    version: number,
    sizes: Record<string, number>
): Promise<UploadedRobot | { reason: string }> {
    const request: ResizeRequest = { kind: "resize", base: version, sizes };
    const reply = await inWorker({
        robotId: designId,
        request,
        base: await readBase(designId, request),
        libraryUrl: LIBRARY_PATH
    });
    if ("error" in reply) {
        if (reply.isExpected) return { reason: reply.error };
        throw new Error(reply.error);
    }
    if (!("built" in reply)) throw new Error("Nothing was built");
    return reply.built;
}
