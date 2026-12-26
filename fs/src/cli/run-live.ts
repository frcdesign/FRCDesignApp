/**
 * `fs run --live`: serves a feature's page, and runs the feature again as its manipulators are dragged or clicked there,
 * as Onshape does. Only this computer can reach it.
 */

import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

import { BuildError } from "../eval/build-part.ts";
import type { Manipulator } from "./manipulators.ts";
import type { PageEntry } from "./part-page.ts";

const HOST = "127.0.0.1";
const LARGEST_CHANGE = 1 << 20;

export interface LivePage {
    /** The page as it is now */
    page: () => string;
    /** What a change makes, throwing `BuildError` with why if the feature fails */
    change: (changed: Manipulator) => PageEntry;
}

/** Serves `live` until its server is closed, and returns that and its address. */
export async function servePage(live: LivePage, port = 0): Promise<{ server: Server; url: string }> {
    const server = createServer((request, response) => void answer(live, request, response));
    await new Promise<void>((done, failed) => server.once("error", failed).listen(port, HOST, done));
    return { server, url: `http://${HOST}:${(server.address() as AddressInfo).port}/` };
}

async function answer(live: LivePage, request: IncomingMessage, response: ServerResponse): Promise<void> {
    const send = (status: number, type: string, body: string) => response.writeHead(status, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store" }).end(body);
    // Another site's page can reach this by a name of its own, but not under this address
    if (request.headers.host !== `${HOST}:${request.socket.localPort}`) return void send(403, "text/plain", "Forbidden");
    if (request.method === "GET" && request.url === "/") return void send(200, "text/html", live.page());
    if (request.method !== "POST" || request.url !== "/change") return void send(404, "text/plain", "Not found");
    // Nor can it send JSON here without asking first, which nothing answers
    if (request.headers["content-type"] !== "application/json") return void send(415, "text/plain", "Expected JSON");
    try {
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of request as AsyncIterable<Buffer>) {
            size += chunk.length;
            if (size > LARGEST_CHANGE) return void send(413, "text/plain", "Too large");
            chunks.push(chunk);
        }
        const entry = live.change(JSON.parse(Buffer.concat(chunks).toString("utf-8")) as Manipulator);
        send(200, "application/json", JSON.stringify({ entry }));
    } catch (caught) {
        if (!(caught instanceof BuildError)) console.error(caught);
        send(200, "application/json", JSON.stringify({ error: caught instanceof Error ? caught.message : String(caught) }));
    }
}
