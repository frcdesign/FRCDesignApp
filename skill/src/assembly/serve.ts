import { unwatchFile, watchFile } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, relative, resolve } from "node:path";
import { PartsError } from "../library.ts";
import type { Loader } from "./load.ts";
import type { SceneUpdate } from "./scene.ts";
import { toScene } from "./to-scene.ts";

const HOST = "127.0.0.1";
const POLL_MS = 300;

export interface Viewer {
    url: string;
    close: () => void;
}

/** Shows an assembly in the browser, and shows it again whenever one of its files is saved. This computer only. */
export async function serveViewer(
    loader: Loader,
    path: string,
    page: string,
    port: number
): Promise<Viewer> {
    let watched: string[] = [];
    const watchers = new Set<ServerResponse>();

    const top = resolve(path);
    const fileOf = (each: string) =>
        relative(dirname(top), each).replaceAll("\\", "/");

    const read = (file: string | undefined): SceneUpdate => {
        try {
            const whole = loader.load(top);
            watch(whole.paths);
            const documents = [
                { file: fileOf(top), name: whole.file.name },
                ...whole.assemblies.map(({ name, path }) => ({
                    file: fileOf(path),
                    name
                }))
            ].filter(
                (each, i, all) =>
                    all.findIndex(({ file }) => file === each.file) === i
            );
            // Only what's in the assembly can be asked for, not any path
            const inner = whole.assemblies.find(
                (each) => fileOf(each.path) === file
            );
            const shown = inner ? loader.load(inner.path) : whole;
            return {
                scene: toScene(shown, fileOf),
                file: fileOf(inner?.path ?? top),
                documents
            };
        } catch (error) {
            // Unwatched, a file that's broken could never be seen fixed
            watch([...new Set([top, ...watched])]);
            if (error instanceof PartsError) return { error: error.message };
            console.error(error);
            return { error: (error as Error).message };
        }
    };
    const onChange = () => {
        sent.clear();
        for (const each of watchers) each.write("data: changed\n\n");
    };
    const watch = (paths: string[]) => {
        for (const each of watched) {
            if (!paths.includes(each)) unwatchFile(each, onChange);
        }
        for (const each of paths) {
            if (watched.includes(each)) continue;
            watchFile(each, { interval: POLL_MS }, onChange);
        }
        watched = paths;
    };
    /** Each assembly asked for since the last change. */
    const sent = new Map<string | undefined, string>();
    const update = (file: string | undefined): string => {
        let found = sent.get(file);
        if (found === undefined) {
            found = JSON.stringify(read(file));
            sent.set(file, found);
        }
        return found;
    };
    update(undefined);

    const server = createServer((request, response) => {
        // Another site's page can point its own name here, but can't hide it
        const host = request.headers.host?.replace(/:\d+$/, "");
        if (host !== HOST && host !== "localhost") {
            response.writeHead(403).end();
            return;
        }
        const { pathname, searchParams } = new URL(
            request.url ?? "/",
            "http://localhost"
        );
        switch (pathname) {
            case "/":
                response
                    .writeHead(200, {
                        "content-type": "text/html; charset=utf-8"
                    })
                    .end(page);
                return;
            case "/scene":
                response
                    .writeHead(200, {
                        "content-type": "application/json",
                        "cache-control": "no-store"
                    })
                    .end(update(searchParams.get("file") ?? undefined));
                return;
            case "/changes":
                response.writeHead(200, {
                    "content-type": "text/event-stream",
                    "cache-control": "no-store"
                });
                response.write("\n");
                watchers.add(response);
                request.on("close", () => watchers.delete(response));
                return;
            default:
                response.writeHead(404).end();
        }
    });
    await new Promise<void>((done, fail) => {
        server.once("error", (error: NodeJS.ErrnoException) => {
            // Another assembly's viewer has it, so take any that's free
            if (error.code === "EADDRINUSE") server.listen(0, HOST);
            else fail(error);
        });
        server.once("listening", done);
        server.listen(port, HOST);
    });
    return {
        url: `http://localhost:${(server.address() as AddressInfo).port}/`,
        close: () => {
            watch([]);
            for (const each of watchers) each.end();
            server.close();
        }
    };
}
