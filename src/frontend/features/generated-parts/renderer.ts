/**
 * Generated parts are never rendered by Onshape: a configuration whose files the server's cache lacks is rendered
 * here, kept in this browser, and uploaded when signed in. See docs/architecture/generated-parts.md.
 */
import {
    CONTENT_SHA256_HEADER,
    PartFileKind,
    RENDER_TICKET_HEADER,
    RENDERER_VERSION,
    type RenderFailureIn,
    RenderFailureStage,
    type RenderTicketIn,
    type RenderTicketOut
} from "@backend/features/generated-parts/render-contract";
import type {
    PartialSelection,
    Selection
} from "@backend/features/configurations/contract";
import type { PageMesh } from "../../../../fs/src/cli/page-mesh.ts";
import { apiPost } from "../../lib/api-client";
import { renderInWorker, UnbuildableError } from "./worker-client";

export { UnbuildableError };

const CACHE_NAME = "generated-parts";

function byKey([a]: [string, unknown], [b]: [string, unknown]): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

/** Cache Storage keys requests by url; this origin never serves these paths. */
function cacheUrl(ticket: RenderTicketOut, kind: PartFileKind): string {
    const choices = Object.entries(ticket.choices)
        .sort(byKey)
        .map(
            ([id, option]) =>
                `${encodeURIComponent(id)}=${encodeURIComponent(option)}`
        )
        .join("&");
    return new URL(
        `/__generated-parts/${ticket.release}/r${ticket.rendererVersion}/${ticket.studio}/${kind}?${choices}`,
        window.location.origin
    ).href;
}

/** Cache Storage is missing outside a secure context and may refuse in a private window: a miss, then. */
async function openCache(): Promise<Cache | undefined> {
    try {
        return await caches.open(CACHE_NAME);
    } catch {
        return undefined;
    }
}

async function readKept(
    cache: Cache | undefined,
    ticket: RenderTicketOut
): Promise<Partial<Record<PartFileKind, Uint8Array>>> {
    const kept: Partial<Record<PartFileKind, Uint8Array>> = {};
    if (cache === undefined) {
        return kept;
    }
    for (const kind of ticket.missing) {
        try {
            const response = await cache.match(cacheUrl(ticket, kind));
            if (response !== undefined) {
                kept[kind] = new Uint8Array(await response.arrayBuffer());
            }
        } catch {
            // Read as a miss.
        }
    }
    return kept;
}

async function keep(
    cache: Cache | undefined,
    ticket: RenderTicketOut,
    files: Record<PartFileKind, Uint8Array>
): Promise<void> {
    if (cache === undefined) {
        return;
    }
    try {
        await Promise.all(
            Object.entries(files).map(([kind, bytes]) =>
                cache.put(
                    cacheUrl(ticket, kind as PartFileKind),
                    new Response(bytes as Uint8Array<ArrayBuffer>)
                )
            )
        );
    } catch {
        // Quota or a private window: the upload still goes ahead.
    }
}

async function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return Array.from(digest, (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

async function upload(
    ticket: string,
    kind: PartFileKind,
    bytes: Uint8Array
): Promise<void> {
    const body = bytes as Uint8Array<ArrayBuffer>;
    const response = await fetch(`/api/generated-parts/files/${kind}`, {
        method: "PUT",
        headers: {
            [RENDER_TICKET_HEADER]: ticket,
            [CONTENT_SHA256_HEADER]: await sha256Hex(body)
        },
        body
    });
    if (!response.ok) {
        throw new Error(`Upload of ${kind} answered ${response.status}`);
    }
}

/** The files the server's cache lacked, rendered or kept here; none when it had them all. */
export type MissingFiles = Partial<Record<PartFileKind, Uint8Array>>;

/** Logged by the server; a report that fails is dropped. */
function reportFailure(
    insertableId: string,
    selection: Selection | undefined,
    stage: RenderFailureStage,
    error: unknown,
    retried = false
): void {
    const caught = error instanceof Error ? error : new Error(String(error));
    apiPost("/generated-parts/render-failure", {
        body: {
            insertableId,
            selection,
            stage,
            message: caught.message.slice(0, 2000),
            stack: caught.stack?.slice(0, 8000),
            retried
        } satisfies RenderFailureIn
    }).catch(() => undefined);
}

/** The last configuration its feature refused: its thumbnail and its model both ask for it. */
let lastRefused: { url: string; error: UnbuildableError } | undefined;

/** A crash is tried once more, in the new worker it leaves. */
async function renderWithRetry(
    insertableId: string,
    selection: Selection | undefined,
    request: Parameters<typeof renderInWorker>[0]
): Promise<Record<PartFileKind, Uint8Array>> {
    for (let retried = false; ; retried = true) {
        try {
            return await renderInWorker(request);
        } catch (error) {
            const unbuildable = error instanceof UnbuildableError;
            // What someone typed is wrong, not the renderer.
            if (unbuildable && error.refusal !== undefined) {
                throw error;
            }
            reportFailure(
                insertableId,
                selection,
                unbuildable
                    ? RenderFailureStage.UNBUILDABLE
                    : RenderFailureStage.CRASHED,
                error,
                retried
            );
            if (unbuildable || retried) {
                throw error;
            }
        }
    }
}

interface Rendered {
    ticket: RenderTicketOut;
    files: MissingFiles;
    /** Settles once the server holds the files, or refused them, which is reported. */
    uploaded: Promise<void>;
}

async function uploadMissing(
    insertableId: string,
    selection: Selection | undefined,
    { ticket: uploadTicket, missing }: RenderTicketOut,
    files: MissingFiles
): Promise<void> {
    if (uploadTicket === undefined) {
        return;
    }
    try {
        await Promise.all(
            missing.map((kind) => upload(uploadTicket, kind, files[kind]!))
        );
    } catch (error) {
        reportFailure(
            insertableId,
            selection,
            RenderFailureStage.UPLOAD,
            error
        );
    }
}

async function render(
    insertableId: string,
    selection: Selection | undefined
): Promise<Rendered> {
    const ticket = await apiPost<RenderTicketOut>(
        "/generated-parts/render-ticket",
        {
            body: {
                insertableId,
                selection,
                rendererVersion: RENDERER_VERSION
            } satisfies RenderTicketIn
        }
    );
    if (ticket.missing.length === 0) {
        return { ticket, files: {}, uploaded: Promise.resolve() };
    }
    const cache = await openCache();
    const kept = await readKept(cache, ticket);
    let files = kept;
    if (ticket.missing.some((kind) => kept[kind] === undefined)) {
        const url = cacheUrl(ticket, PartFileKind.MESH);
        if (lastRefused?.url === url) {
            throw lastRefused.error;
        }
        const rendered = await renderWithRetry(insertableId, selection, {
            sourceUrl: ticket.sourceUrl,
            studio: ticket.studio,
            choices: ticket.choices
        }).catch((error: unknown) => {
            if (error instanceof UnbuildableError && error.refusal) {
                lastRefused = { url, error };
            }
            throw error;
        });
        // Kept once it can be: nothing waits on it
        void keep(cache, ticket, rendered);
        files = rendered;
    }
    return {
        ticket,
        files,
        uploaded: uploadMissing(insertableId, selection, ticket, files)
    };
}

function definedValues(selection: PartialSelection): Selection {
    return Object.fromEntries(
        Object.entries(selection).filter(
            (entry): entry is [string, string] => entry[1] !== undefined
        )
    );
}

const inFlight = new Map<string, Promise<Rendered>>();

function renderShared(
    insertableId: string,
    selection: PartialSelection | undefined
): Promise<Rendered> {
    const whole = selection && definedValues(selection);
    const key = JSON.stringify([
        insertableId,
        Object.entries(whole ?? {}).sort(byKey)
    ]);
    let running = inFlight.get(key);
    if (running === undefined) {
        running = render(insertableId, whole);
        inFlight.set(key, running);
        // Shared until it's uploaded: the server asks for its files again until then
        running
            .then(({ uploaded }) => uploaded)
            .catch(() => undefined)
            .finally(() => inFlight.delete(key));
    }
    return running;
}

/**
 * Renders here whatever of the configuration the server's cache lacks, resolving once it's rendered. Signed in, the
 * files are then uploaded in the background. Throws `UnbuildableError` when the configuration doesn't
 * build.
 */
export async function renderMissing(
    insertableId: string,
    selection?: PartialSelection
): Promise<MissingFiles> {
    return (await renderShared(insertableId, selection)).files;
}

/**
 * The configuration's mesh: the server's, or else this browser's render, shared with any render of it running. One its
 * feature refuses has the feature's error as its status, and what's wrong as its highlights.
 */
export async function loadMesh(
    insertableId: string,
    selection: PartialSelection,
    signal?: AbortSignal
): Promise<PageMesh> {
    let rendered: Rendered;
    try {
        rendered = await renderShared(insertableId, selection);
    } catch (error) {
        if (error instanceof UnbuildableError && error.refusal) {
            return error.refusal;
        }
        throw error;
    }
    const { ticket, files } = rendered;
    const mesh = files[PartFileKind.MESH];
    if (mesh !== undefined) {
        return JSON.parse(new TextDecoder().decode(mesh)) as PageMesh;
    }
    const response = await fetch(ticket.meshUrl, { signal });
    if (!response.ok) {
        throw new Error(`Mesh answered ${response.status}`);
    }
    return (await response.json()) as PageMesh;
}
