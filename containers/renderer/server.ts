/**
 * The renderer Container's server: renders generated parts' configurations with the same code as `fs render` and the
 * browser, under Node, where OpenCascade's heap fits. Driven by `PartRenderer` in
 * src/backend/features/generated-parts/renderer-container.ts.
 *
 * - `GET /health`: 200. The server listens only once OpenCascade has loaded.
 * - `POST /render`, JSON `{ release, studio, choices, source? }`: renders one configuration. The server holds one
 *   release's evaluator; a `source` replaces it. Without one, a release it doesn't hold is a 409.
 * - 200: the files back to back, in the order and sizes `X-Part-Files` gives (`300x300=1234,70x40=567,…`).
 * - 409 needs the source, 400 a malformed body, 422 a configuration the source can't render, 500 anything else; each
 *   with a JSON `{ error }`.
 *
 * Requests are rendered one at a time: a render is synchronous.
 */

import http from "node:http";
import type { Evaluator } from "../../fs/src/eval/index.ts";
import { loadGeometryKernel } from "../../fs/src/eval/geometry-node.ts";
import {
    PART_FILE_KINDS,
    RENDERER_VERSION,
    RenderError,
    type RenderSource,
    renderPart,
    sourceEvaluator
} from "../../fs/src/cli/render-part.ts";

const PORT = 8080;
const PART_FILES_HEADER = "X-Part-Files";
const RENDERER_VERSION_HEADER = "X-Renderer-Version";

interface RenderRequest {
    release: string;
    studio: string;
    choices: Record<string, string>;
    source?: RenderSource;
}

interface Reply {
    status: number;
    headers: Record<string, string>;
    body: Uint8Array | string;
}

let held: { source: RenderSource; evaluator: Evaluator } | undefined;

function errorReply(status: number, error: string): Reply {
    return {
        status,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error })
    };
}

function isRenderRequest(value: unknown): value is RenderRequest {
    if (typeof value !== "object" || value === null) return false;
    const body = value as Partial<RenderRequest>;
    return (
        typeof body.release === "string" &&
        typeof body.studio === "string" &&
        typeof body.choices === "object" &&
        body.choices !== null &&
        Object.values(body.choices).every(
            (choice) => typeof choice === "string"
        ) &&
        (body.source === undefined ||
            (typeof body.source === "object" &&
                body.source.release === body.release))
    );
}

function handleRender(text: string): Reply {
    let body: unknown;
    try {
        body = JSON.parse(text);
    } catch {
        return errorReply(400, "Invalid JSON");
    }
    if (!isRenderRequest(body))
        return errorReply(400, "Invalid render request");
    if (body.source !== undefined)
        held = { source: body.source, evaluator: sourceEvaluator(body.source) };
    if (held?.source.release !== body.release)
        return errorReply(409, `No render source for ${body.release}`);
    try {
        const { files } = renderPart(
            held.evaluator,
            held.source,
            body.studio,
            body.choices
        );
        const parts = PART_FILE_KINDS.map((kind) => files[kind]);
        const joined = new Uint8Array(
            parts.reduce((total, part) => total + part.length, 0)
        );
        let offset = 0;
        for (const part of parts) {
            joined.set(part, offset);
            offset += part.length;
        }
        return {
            status: 200,
            headers: {
                "Content-Type": "application/octet-stream",
                [RENDERER_VERSION_HEADER]: String(RENDERER_VERSION),
                [PART_FILES_HEADER]: PART_FILE_KINDS.map(
                    (kind) => `${kind}=${files[kind].length}`
                ).join(",")
            },
            body: joined
        };
    } catch (caught) {
        if (caught instanceof RenderError)
            return errorReply(422, caught.message);
        console.error(caught);
        return errorReply(
            500,
            caught instanceof Error ? caught.message : String(caught)
        );
    }
}

async function readBody(request: http.IncomingMessage): Promise<string> {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks).toString("utf8");
}

async function respond(
    request: http.IncomingMessage,
    response: http.ServerResponse
): Promise<void> {
    const path = new URL(request.url ?? "/", "http://container").pathname;
    let reply: Reply;
    if (request.method === "GET" && path === "/health") {
        reply = { status: 200, headers: {}, body: "" };
    } else if (request.method === "POST" && path === "/render") {
        reply = handleRender(await readBody(request));
    } else {
        reply = errorReply(404, "Not found");
    }
    response.writeHead(reply.status, reply.headers);
    response.end(reply.body);
}

async function main(): Promise<void> {
    await loadGeometryKernel();
    http.createServer((request, response) => {
        respond(request, response).catch((caught: unknown) => {
            console.error(caught);
            if (!response.headersSent) response.writeHead(500);
            response.end();
        });
    }).listen(PORT, () => console.log(`Renderer listening on ${PORT}`));
}

await main();
