/**
 * Passes a robot from an add-in, where nobody is signed in, to the browser they're signed in to Aster in. The browser
 * claims the transfer first, so nobody can store a file that no account asked for. In R2 as
 * `cad-transfers/<id>/<piece>`, until the browser has it.
 */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { forbiddenError, handledError } from "../../lib/api-error";
import { type AppContext, getApp } from "../../lib/context";
import { deleteObjects, deleteWithPrefix } from "../aster/files";
import { requireIdentifiedMiddleware } from "../auth/guards";
import { getRequiredParam } from "../teams/guards";
import {
    MAX_TRANSFER_PIECES,
    type TransferOut,
    TRANSFER_PIECE_BYTES
} from "./contract";

export const cadTransferRoutes = getApp();

const PREFIX = "cad-transfers/";
const KEPT_MS = 24 * 60 * 60 * 1000;

const transferId = z.uuid();
const pieceIndex = z.coerce
    .number()
    .int()
    .min(0)
    .max(MAX_TRANSFER_PIECES - 1);

function prefixOf(c: AppContext): string {
    const id = transferId.safeParse(getRequiredParam(c, "transferId"));
    if (!id.success) throw noTransferError();
    return `${PREFIX}${id.data}/`;
}

function pieceKey(c: AppContext): string {
    const index = pieceIndex.safeParse(getRequiredParam(c, "index"));
    if (!index.success) throw noTransferError();
    return prefixOf(c) + index.data;
}

function noTransferError() {
    return handledError(
        "That robot is no longer being sent. Send it again.",
        HttpStatus.NOT_FOUND
    );
}

const ownerKey = (prefix: string) => `${prefix}owner`;

async function findOwner(c: AppContext): Promise<string | undefined> {
    const claim = await c.env.BLOB.get(ownerKey(prefixOf(c)));
    return claim ? claim.text() : undefined;
}

async function requireOwner(c: AppContext): Promise<void> {
    const owner = await findOwner(c);
    if (owner === undefined) throw noTransferError();
    if (owner !== (await c.var.getUserId())) {
        throw forbiddenError("Someone else is receiving that robot.");
    }
}

/** GET /api/cad-transfer/:transferId. Open to anyone who knows its random id, as the add-in has no account. */
cadTransferRoutes.get("/cad-transfer/:transferId", async (c) => {
    const prefix = prefixOf(c);
    const { objects } = await c.env.BLOB.list({
        prefix,
        include: ["customMetadata"]
    });
    const pieces = objects.filter(({ key }) => key !== ownerKey(prefix));
    const count = Number(pieces[0]?.customMetadata?.pieces);
    return c.json({
        isClaimed: pieces.length < objects.length,
        pieces: pieces.length === count ? count : undefined
    } satisfies TransferOut);
});

/** POST /api/cad-transfer/:transferId/claim, from the browser that receives it. */
cadTransferRoutes.post(
    "/cad-transfer/:transferId/claim",
    requireIdentifiedMiddleware,
    async (c) => {
        await c.env.BLOB.put(
            ownerKey(prefixOf(c)),
            await c.var.getUserId(),
            // Whoever is first keeps it
            { onlyIf: { etagDoesNotMatch: "*" } }
        );
        await requireOwner(c);
        return c.json({});
    }
);

/** PUT /api/cad-transfer/:transferId/pieces/:index?pieces=, from the add-in. */
cadTransferRoutes.put("/cad-transfer/:transferId/pieces/:index", async (c) => {
    const key = pieceKey(c);
    const pieces = pieceIndex.safeParse(Number(c.req.query("pieces")) - 1);
    const size = Number(c.req.header("Content-Length"));
    if (!pieces.success || !c.req.raw.body || !(size > 0)) {
        throw handledError("That isn't a file.", HttpStatus.BAD_REQUEST);
    }
    if (size > TRANSFER_PIECE_BYTES) {
        throw handledError(
            "That robot is too large to send.",
            HttpStatus.PAYLOAD_TOO_LARGE
        );
    }
    if ((await findOwner(c)) === undefined) throw noTransferError();
    await c.env.BLOB.put(key, c.req.raw.body, {
        customMetadata: { pieces: String(pieces.data + 1) }
    });
    return c.json({});
});

/** GET /api/cad-transfer/:transferId/pieces/:index, from the browser that claimed it. */
cadTransferRoutes.get(
    "/cad-transfer/:transferId/pieces/:index",
    requireIdentifiedMiddleware,
    async (c) => {
        await requireOwner(c);
        const piece = await c.env.BLOB.get(pieceKey(c));
        if (!piece) throw noTransferError();
        return new Response(piece.body, {
            headers: {
                "Content-Type": "application/octet-stream",
                "Cache-Control": "private, no-store"
            }
        });
    }
);

/** DELETE /api/cad-transfer/:transferId, once the browser has it. */
cadTransferRoutes.delete(
    "/cad-transfer/:transferId",
    requireIdentifiedMiddleware,
    async (c) => {
        await requireOwner(c);
        await deleteWithPrefix(c.env.BLOB, prefixOf(c));
        return c.json({});
    }
);

/** Deletes what no browser came back for. */
export async function deleteStaleTransfers(
    bucket: R2Bucket,
    now = Date.now()
): Promise<void> {
    const stale: string[] = [];
    let cursor: string | undefined;
    do {
        const listed = await bucket.list({ prefix: PREFIX, cursor });
        stale.push(
            ...listed.objects
                .filter(({ uploaded }) => uploaded.getTime() < now - KEPT_MS)
                .map(({ key }) => key)
        );
        cursor = listed.truncated ? listed.cursor : undefined;
    } while (cursor);
    await deleteObjects(bucket, stale);
}
