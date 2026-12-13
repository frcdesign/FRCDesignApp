import { HttpStatus } from "http-status-ts";
import * as z from "zod";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { CachePolicy, setCache } from "../../lib/cache";
import { getApp, type AppContext } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import { isSignedIn } from "../auth/request-auth";
import { DEFAULT_CONFIGURATION_KEY } from "../configurations/contract";
import { normalizeSelection, toKey } from "../configurations/selection";
import {
    readSelection,
    selectionSchema
} from "../library/insertables/read-selection";
import { generatedPartOf } from "./generated-part";
import {
    type CachedPart,
    missingKinds,
    putPartFile,
    serveCachedFile
} from "./parts-cache";
import {
    CONTENT_SHA256_HEADER,
    MAX_PART_FILE_BYTES,
    OPENCASCADE_VERSION,
    opencascadeKey,
    PART_FILE_KINDS,
    partFileCacheKey,
    PartFileKind,
    RENDER_TICKET_HEADER,
    RENDERER_VERSION,
    RenderFailureStage,
    renderSourceKey,
    type RenderTicketOut
} from "./render-contract";
import {
    signTicket,
    spendTicket,
    TICKET_SECONDS,
    verifyTicket
} from "./render-ticket";

/** Rendering generated parts in the browser: tickets, uploads, and what a render reads. Mounted at /api. */
export const renderRoutes = getApp();

function ticketSecret(c: AppContext): string {
    const secret = c.env.RENDER_TICKET_SECRET;
    if (!secret) {
        throw handledError(
            "Rendering isn't set up",
            HttpStatus.SERVICE_UNAVAILABLE
        );
    }
    return secret;
}

const ticketIn = z.object({
    insertableId: z.string().min(1),
    rendererVersion: z.number().int().optional(),
    selection: selectionSchema
});

/**
 * POST /api/generated-parts/render-ticket. Open to anyone, so a signed-out
 * browser renders for itself; only a signed-in one gets a ticket to upload.
 */
renderRoutes.post(
    "/generated-parts/render-ticket",
    validate("json", ticketIn),
    async (c) => {
        const body = c.req.valid("json");
        const db = getDb(c.env.DB);
        const part = await generatedPartOf(db, body.insertableId);
        if (part === undefined) {
            throw handledError("Not a generated part", HttpStatus.NOT_FOUND);
        }
        const { selection, parameters } = await readSelection(
            db,
            body.insertableId,
            body.selection
        );
        const normalized =
            selection && normalizeSelection(selection, parameters);
        const key = normalized
            ? toKey(normalized, parameters)
            : DEFAULT_CONFIGURATION_KEY;
        const cached = { release: part.release, studio: part.studio, key };
        const missing = await missingKinds(c.env.PARTS, cached);
        // A file the Container or another browser cached since the load is served from now on
        await Promise.all(
            PART_FILE_KINDS.filter((kind) => !missing.includes(kind)).map(
                (kind) =>
                    serveCachedFile(
                        c.env.PARTS,
                        c.env.BLOB,
                        cached,
                        kind,
                        part.subject
                    )
            )
        );
        // A tab loaded before a deploy renders as the old renderer did, so it may not write the new one's keys
        const canUpload =
            body.rendererVersion === RENDERER_VERSION && (await isSignedIn(c));
        const ticket = canUpload
            ? await signTicket(ticketSecret(c), {
                  id: crypto.randomUUID(),
                  ...cached,
                  subject: part.subject,
                  rendererVersion: RENDERER_VERSION,
                  expires: Math.floor(Date.now() / 1000) + TICKET_SECONDS
              })
            : undefined;
        return c.json({
            ticket,
            release: part.release,
            studio: part.studio,
            choices: normalized ?? {},
            rendererVersion: RENDERER_VERSION,
            missing,
            meshUrl: meshUrl(cached),
            sourceUrl: `/api/generated-parts/source?release=${encodeURIComponent(part.release)}`,
            wasmUrl: `/api/generated-parts/opencascade/${OPENCASCADE_VERSION}.wasm`
        } satisfies RenderTicketOut);
    }
);

const failureIn = z.object({
    insertableId: z.string().min(1),
    selection: selectionSchema,
    stage: z.enum(RenderFailureStage),
    message: z.string().max(2000),
    stack: z.string().max(8000).optional(),
    retried: z.boolean()
});

/**
 * POST /api/generated-parts/render-failure. Open to anyone, as the ticket is:
 * every configuration the app offers renders, so a failure is logged.
 */
renderRoutes.post(
    "/generated-parts/render-failure",
    validate("json", failureIn),
    async (c) => {
        const body = c.req.valid("json");
        const db = getDb(c.env.DB);
        const part = await generatedPartOf(db, body.insertableId);
        if (part === undefined) {
            throw handledError("Not a generated part", HttpStatus.NOT_FOUND);
        }
        const { selection, parameters } = await readSelection(
            db,
            body.insertableId,
            body.selection
        );
        const choices = selection
            ? normalizeSelection(selection, parameters)
            : {};
        console.error(
            `Browser render of ${part.release} ${part.studio} ${JSON.stringify(choices)} failed (${body.stage}${body.retried ? ", retried" : ""}): ${body.message}`,
            {
                insertableId: body.insertableId,
                rendererVersion: RENDERER_VERSION,
                userAgent: c.req.header("User-Agent"),
                stack: body.stack
            }
        );
        return c.body(null, HttpStatus.NO_CONTENT);
    }
);

/** Whether `body` is the kind of file it claims to be, at the size its kind is drawn. */
export function isPartFile(kind: PartFileKind, body: Uint8Array): boolean {
    switch (kind) {
        case PartFileKind.LARGE:
        case PartFileKind.SMALL: {
            const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
            if (
                body.length < 24 ||
                signature.some((byte, i) => body[i] !== byte)
            )
                return false;
            const view = new DataView(
                body.buffer,
                body.byteOffset,
                body.byteLength
            );
            const [width, height] = kind.split("x").map(Number);
            return (
                view.getUint32(16) === width && view.getUint32(20) === height
            );
        }
        case PartFileKind.STEP:
            return (
                new TextDecoder().decode(body.subarray(0, 13)) ===
                "ISO-10303-21;"
            );
        case PartFileKind.JSON:
            return jsonObject(body) !== undefined;
        case PartFileKind.MESH:
            return Array.isArray(jsonObject(body)?.primitives);
    }
}

function jsonObject(body: Uint8Array): Record<string, unknown> | undefined {
    try {
        const parsed: unknown = JSON.parse(new TextDecoder().decode(body));
        return typeof parsed === "object" &&
            parsed !== null &&
            !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : undefined;
    } catch {
        return undefined;
    }
}

async function sha256Hex(body: Uint8Array<ArrayBuffer>): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", body);
    return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

const kindParam = z.object({ kind: z.enum(PartFileKind) });

/** PUT /api/generated-parts/files/:kind: one rendered file, under a ticket. */
renderRoutes.put(
    "/generated-parts/files/:kind",
    requireSignInMiddleware,
    validate("param", kindParam),
    async (c) => {
        const secret = ticketSecret(c);
        const { kind } = c.req.valid("param");
        const claims = await verifyTicket(
            secret,
            c.req.header(RENDER_TICKET_HEADER) ?? ""
        );
        if (
            claims === undefined ||
            claims.rendererVersion !== RENDERER_VERSION
        ) {
            throw handledError("Invalid render ticket", HttpStatus.FORBIDDEN);
        }
        const declared = Number(c.req.header("Content-Length") ?? 0);
        if (declared > MAX_PART_FILE_BYTES) {
            throw handledError("File too large", HttpStatus.PAYLOAD_TOO_LARGE);
        }
        const body = new Uint8Array(await c.req.arrayBuffer());
        if (body.length > MAX_PART_FILE_BYTES) {
            throw handledError("File too large", HttpStatus.PAYLOAD_TOO_LARGE);
        }
        if (
            (await sha256Hex(body)) !==
            c.req.header(CONTENT_SHA256_HEADER)?.toLowerCase()
        ) {
            throw handledError(
                "File hash doesn't match",
                HttpStatus.BAD_REQUEST
            );
        }
        if (!isPartFile(kind, body)) {
            throw handledError("Not a part file", HttpStatus.BAD_REQUEST);
        }
        if (!(await spendTicket(c.env.KV, claims, kind))) {
            throw handledError(
                "Render ticket already used",
                HttpStatus.CONFLICT
            );
        }
        const part = {
            release: claims.release,
            studio: claims.studio,
            key: claims.key
        };
        const written = await putPartFile(
            c.env.PARTS,
            part,
            kind,
            body,
            await c.var.getUserId()
        );
        // The first upload of a key wins; either way the cached file is served
        await serveCachedFile(
            c.env.PARTS,
            c.env.BLOB,
            part,
            kind,
            claims.subject
        );
        return c.body(null, written ? HttpStatus.CREATED : HttpStatus.OK);
    }
);

const sourceQuery = z.object({ release: z.string().min(1) });

/** GET /api/generated-parts/source?release=: a release's render source, which never changes. */
renderRoutes.get(
    "/generated-parts/source",
    validate("query", sourceQuery),
    async (c) => {
        const object = await c.env.PARTS.get(
            renderSourceKey(c.req.valid("query").release)
        );
        if (!object)
            throw handledError("No render source", HttpStatus.NOT_FOUND);
        return setCache(
            new Response(object.body, {
                headers: { "Content-Type": "application/json" }
            }),
            CachePolicy.PUBLIC_CACHE
        );
    }
);

function meshUrl(part: CachedPart): string {
    const query = new URLSearchParams({
        release: part.release,
        studio: part.studio,
        key: part.key
    });
    return `/api/generated-parts/mesh?${query.toString()}`;
}

const meshQuery = z.object({
    release: z.string().min(1),
    studio: z.string().min(1),
    key: z.string()
});

/** GET /api/generated-parts/mesh?release=&studio=&key=: a configuration's cached mesh, which never changes once written. */
renderRoutes.get(
    "/generated-parts/mesh",
    validate("query", meshQuery),
    async (c) => {
        const { release, studio, key } = c.req.valid("query");
        const object = await c.env.PARTS.get(
            partFileCacheKey(release, studio, key, PartFileKind.MESH)
        );
        if (!object) {
            return setCache(
                new Response(null, { status: HttpStatus.NOT_FOUND }),
                CachePolicy.NO_CACHE
            );
        }
        return setCache(
            new Response(object.body, {
                headers: { "Content-Type": "application/json" }
            }),
            CachePolicy.PUBLIC_CACHE
        );
    }
);

/** GET /api/generated-parts/opencascade/:version.wasm: the renderer's OpenCascade, from the parts cache. */
renderRoutes.get("/generated-parts/opencascade/:file", async (c) => {
    const version = c.req.param("file").replace(/\.wasm$/, "");
    const object = await c.env.PARTS.get(opencascadeKey(version));
    if (!object) throw handledError("No OpenCascade", HttpStatus.NOT_FOUND);
    return setCache(
        new Response(object.body, {
            headers: { "Content-Type": "application/wasm" }
        }),
        CachePolicy.PUBLIC_CACHE
    );
});
