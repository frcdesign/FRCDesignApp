import { readFileSync, unwatchFile, watchFile } from "node:fs";
import {
    createServer,
    type IncomingMessage,
    type ServerResponse
} from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, join, resolve } from "node:path";
import { PartsError } from "../library.ts";
import { check } from "./checks.ts";
import type { PlacedComment } from "./comment.ts";
import {
    addComment,
    commentsFolder,
    commentsIn,
    picturePath,
    replyTo
} from "./comments.ts";
import { newComment, reply } from "./comment-schema.ts";
import type { Loader } from "./load.ts";
import type { Report } from "./report.ts";
import type { SceneUpdate } from "./scene.ts";
import { CHECKS_FOLDER } from "./settings.ts";
import { documentsOf, fileNamer, toScene } from "./to-scene.ts";

const HOST = "127.0.0.1";
const POLL_MS = 300;
/** How often a comment an AI is on is sent again, since nothing says that it stopped. */
const WORKING_POLL_MS = 60_000;
/** Past any drawing on a large screen, in base 64. */
const MOST_BYTES = 30_000_000;

export interface Viewer {
    url: string;
    close: () => void;
}

/**
 * Shows an assembly in the browser, and shows it again whenever one of its files is saved. This computer only. It writes
 * comments, and nothing else.
 */
export async function serveViewer(
    loader: Loader,
    path: string,
    page: string,
    port: number,
    checkAt = (path: string) => Promise.resolve(check(loader.load(path)))
): Promise<Viewer> {
    let watched: string[] = [];
    const watchers = new Set<ServerResponse>();

    const top = resolve(path);
    const fileOf = fileNamer(top);

    const read = (file: string | undefined): SceneUpdate => {
        try {
            const whole = loader.load(top);
            const { path: settings } = whole.settings;
            // A new check changes only its folder
            const checks = settings && join(dirname(settings), CHECKS_FOLDER);
            watch([...whole.paths, ...(checks ? [checks] : [])]);
            watchComments([top, ...whole.assemblies.map(({ path }) => path)]);
            const documents = documentsOf(whole, top).map(({ file, name }) => ({
                file,
                name
            }));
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
        reports.clear();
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
    let commented: string[] = [];
    const onComment = () => {
        for (const each of watchers) each.write("data: comments\n\n");
    };
    // A comment is saved as a new file each time, which changes its folder
    const watchComments = (paths: string[]) => {
        const folders = [...new Set(paths.map(commentsFolder))];
        for (const each of commented) {
            if (!folders.includes(each)) unwatchFile(each, onComment);
        }
        for (const each of folders) {
            if (commented.includes(each)) continue;
            watchFile(each, { interval: POLL_MS }, onComment);
        }
        commented = folders;
    };
    /** The path of an assembly that can be shown, by its file. */
    const pathOf = (file: string | null): string => {
        if (!file || file === fileOf(top)) return top;
        const inner = loader
            .load(top)
            .assemblies.find((each) => fileOf(each.path) === file);
        if (!inner) throw new PartsError(`No assembly ${file}`);
        return inner.path;
    };
    let lookAgain: NodeJS.Timeout | undefined;
    const comments = (file: string | null): PlacedComment[] => {
        const path = pathOf(file);
        const found = commentsIn(loader.load(path), path);
        if (found.some(({ isWorking }) => isWorking)) {
            clearTimeout(lookAgain);
            lookAgain = setTimeout(onComment, WORKING_POLL_MS);
        }
        return found.map(({ path, ...each }) => ({
            ...each,
            folder: undefined,
            file: fileOf(path)
        }));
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
    /** What the checks found in each asked for since then, apart from it since they take far longer. */
    const reports = new Map<string, Promise<Report>>();
    const report = (file: string | null): Promise<Report> => {
        const path = pathOf(file);
        const found = reports.get(path) ?? checkAt(path);
        reports.set(path, found);
        return found;
    };
    update(undefined);

    const answer = async (
        request: IncomingMessage,
        response: ServerResponse
    ): Promise<void> => {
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
                sendJson(
                    response,
                    update(searchParams.get("file") ?? undefined)
                );
                return;
            case "/report":
                sendJson(
                    response,
                    JSON.stringify(await report(searchParams.get("file")))
                );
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
        }
        const [, kind, id] =
            /^\/(comments|pictures)(?:\/(\w+))?$/.exec(pathname) ?? [];
        const file = searchParams.get("file");
        const isWrite = request.method === "POST";
        if (kind === "pictures" && id && !isWrite) {
            const picture = picturePath(pathOf(file), id);
            if (!picture) response.writeHead(404).end();
            else {
                response
                    .writeHead(200, { "content-type": "image/png" })
                    .end(readFileSync(picture));
            }
            return;
        }
        if (kind !== "comments" || (id !== undefined && !isWrite)) {
            response.writeHead(404).end();
            return;
        }
        if (isWrite) {
            // Another site can send here without reading the answer, but can't hide where it's from
            const { origin } = request.headers;
            if (origin !== `http://${request.headers.host}`) {
                response.writeHead(403).end();
                return;
            }
            const path = pathOf(file);
            const body = await bodyOf(request);
            if (id) replyTo(path, id, reply.parse(body), "team");
            else {
                const { picture, ...comment } = newComment.parse(body);
                addComment(
                    path,
                    comment,
                    "team",
                    picture ? Buffer.from(picture, "base64") : undefined
                );
            }
        }
        sendJson(response, JSON.stringify(comments(file)));
    };
    const server = createServer((request, response) => {
        answer(request, response).catch((error: Error) => {
            if (!(error instanceof PartsError)) console.error(error);
            response
                .writeHead(400, { "content-type": "text/plain; charset=utf-8" })
                .end(error.message);
        });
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
            watchComments([]);
            clearTimeout(lookAgain);
            for (const each of watchers) each.end();
            server.close();
        }
    };
}

function sendJson(response: ServerResponse, json: string): void {
    response
        .writeHead(200, {
            "content-type": "application/json",
            "cache-control": "no-store"
        })
        .end(json);
}

async function bodyOf(request: IncomingMessage): Promise<unknown> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request as AsyncIterable<Buffer>) {
        size += chunk.length;
        if (size > MOST_BYTES) throw new PartsError("The comment is too big");
        chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf-8"));
}
