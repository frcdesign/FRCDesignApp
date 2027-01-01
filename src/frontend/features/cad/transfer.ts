/** Both ends of a robot's way from an add-in, through the server, to Aster in the person's own browser. */
import {
    MAX_TRANSFER_PIECES,
    type TransferOut,
    TRANSFER_PIECE_BYTES
} from "@backend/features/cad/contract";
import { apiDelete, apiGet, apiPost, apiPutFile } from "../../lib/api-client";
import { appError, fromApiErrorBody } from "../../lib/errors";
import { m } from "../../paraglide/messages";

const LOOK_EVERY_MS = 3000;
/** Long enough to sign in, name the robot and let SOLIDWORKS export it. */
const TIMEOUT_MS = 40 * 60 * 1000;

async function waitFor<T>(
    id: string,
    pick: (transfer: TransferOut) => T | undefined
): Promise<T> {
    const deadline = Date.now() + TIMEOUT_MS;
    while (Date.now() < deadline) {
        const picked = pick(await apiGet<TransferOut>(`/cad-transfer/${id}`));
        if (picked !== undefined) return picked;
        await new Promise((resolve) => setTimeout(resolve, LOOK_EVERY_MS));
    }
    throw appError(m.cadTransferTimedOut());
}

/** From the add-in, once a browser is ready for it. */
export async function sendRobot(id: string, file: Blob): Promise<void> {
    const pieces = Math.ceil(file.size / TRANSFER_PIECE_BYTES);
    if (pieces > MAX_TRANSFER_PIECES) throw appError(m.cadTransferTooLarge());
    await waitFor(id, ({ isClaimed }) => isClaimed || undefined);
    for (let index = 0; index < pieces; index++) {
        const start = index * TRANSFER_PIECE_BYTES;
        await apiPutFile(
            `/cad-transfer/${id}/pieces/${index}`,
            file.slice(start, start + TRANSFER_PIECE_BYTES),
            { query: { pieces: String(pieces) } }
        );
    }
}

/** In the browser: the robot's STEP file. */
export async function receiveRobot(id: string): Promise<Blob> {
    await apiPost(`/cad-transfer/${id}/claim`);
    const count = await waitFor(id, ({ pieces }) => pieces);
    const pieces: Blob[] = [];
    for (let index = 0; index < count; index++) {
        const response = await fetch(`/api/cad-transfer/${id}/pieces/${index}`);
        if (!response.ok) {
            const body: unknown = await response.json().catch(() => undefined);
            throw fromApiErrorBody(body);
        }
        pieces.push(await response.blob());
    }
    const unzipped = new Blob(pieces)
        .stream()
        .pipeThrough(new DecompressionStream("gzip"));
    const step = await new Response(unzipped).blob();
    // The server deletes it in a day regardless
    void apiDelete(`/cad-transfer/${id}`).catch(() => undefined);
    return step;
}
