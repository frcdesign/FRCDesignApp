/**
 * Does what a person's agent asks of a robot they have open, with the plugin's own code. It's kept between jobs, since
 * the parts it has built are most of the work.
 */
import { rmSync, writeFileSync } from "node:fs";
import type {
    ChangedFiles,
    FileChange
} from "@backend/features/aster/jobs-contract";
import { find } from "../../../../../skill/src/find.ts";
import {
    findPart,
    type PartLibrary,
    PartsError
} from "../../../../../skill/src/library.ts";
import { options } from "../../../../../skill/src/options.ts";
import { buildRobot } from "../../../../../skill/src/assembly/build-robot.ts";
import { check } from "../../../../../skill/src/assembly/checks.ts";
import { nearPart } from "../../../../../skill/src/assembly/near.ts";
import { Loader } from "../../../../../skill/src/assembly/load.ts";
import { findRenames } from "../../../../../skill/src/assembly/relink.ts";
import { query } from "../../../../../skill/src/assembly/query.ts";
import { resized } from "../../../../../skill/src/assembly/sizing.ts";
import { loadSandbox } from "../../../../../skill/src/assembly/sandbox.ts";
import { rememberVersion } from "../../../../../skill/src/app/working-copy.ts";
import { loadKernel } from "../../generated-parts/load-kernel";
import { SavedParts } from "../kept-parts";
import { applyChanges } from "./apply-changes";
import { briefReport } from "./brief-report";
import type {
    BaseVersion,
    ResizeRequest,
    WorkReply,
    WorkRequest
} from "./protocol";

declare const self: DedicatedWorkerGlobalScope;

const FOUND_LIMIT = 10;

let library: Promise<PartLibrary> | undefined;
let checking: Promise<KeepingLoader> | undefined;
let publishing: Promise<KeepingLoader> | undefined;

async function readLibrary(url: string): Promise<PartLibrary> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return (await response.json()) as PartLibrary;
}

interface KeepingLoader {
    loader: Loader;
    saved: SavedParts;
}

/** One that only measures takes far less memory than one that draws. */
async function keepingLoader(
    library: PartLibrary,
    isDrawn: boolean
): Promise<KeepingLoader> {
    const saved = await SavedParts.open();
    return {
        loader: new Loader(library, { isDrawn, cache: saved.cache }),
        saved
    };
}

/** Puts the changed robot where the plugin's code reads it, and answers with its whole assembly's path. */
function writeRobot(
    robotId: string,
    base: BaseVersion,
    request: Pick<ChangedFiles, "base" | "files">
): { folder: string; top: string; files: Map<string, string> } {
    const files = applyChanges(base.files, request.files);
    const top =
        base.top ??
        request.files.find(({ path }) => path.endsWith(".assembly.json"))?.path;
    if (top === undefined || !files.has(top)) {
        throw new PartsError(
            top === undefined
                ? "There's no assembly in it yet. Give the whole robot's file first"
                : `${top} is the whole robot, so it can't be deleted`
        );
    }
    const folder = `/robots/${robotId}`;
    rmSync(folder, { recursive: true });
    for (const [path, text] of files) writeFileSync(`${folder}/${path}`, text);
    // Marks the folder that its files are named from
    rememberVersion(robotId, request.base, { folder, files: new Map() });
    return { folder, top, files };
}

/** Each file whose sizes change, with those it has now. A size's id is its file, then its name. */
function resizedFiles(
    { files }: BaseVersion,
    { sizes }: ResizeRequest
): FileChange[] {
    const texts = new Map<string, string>();
    for (const [id, to] of Object.entries(sizes)) {
        const [, path, name] = /^(.*) (\S+)$/.exec(id) ?? [];
        const text = texts.get(path) ?? files[path];
        if (text === undefined) throw new PartsError(`There's no size ${id}`);
        texts.set(path, resized(text, name, to));
    }
    return [...texts].map(([path, content]) => ({ path, content }));
}

async function work(given: WorkRequest): Promise<WorkReply> {
    const { robotId, request, base, libraryUrl } = given;
    library ??= readLibrary(libraryUrl);
    const parts = await library;
    switch (request.kind) {
        case "find":
            return {
                result: find(parts, request.words, {
                    program: "FRC",
                    vendor: request.vendor,
                    limit: FOUND_LIMIT
                })
            };
        case "options":
            return {
                result: options(findPart(parts, request.part), request.choices)
            };
        case "near":
        case "query":
        case "check": {
            const robot = writeRobot(robotId, base!, request);
            const { only = robot.top } = request;
            if (!robot.files.has(only)) {
                throw new PartsError(`The robot has no ${only}`);
            }
            await Promise.all([loadKernel(), loadSandbox()]);
            const { loader, saved } = await (checking ??= keepingLoader(
                parts,
                false
            ));
            await saved.openRobot(`measured ${robotId}`);
            try {
                const assembly = loader.load(`${robot.folder}/${only}`);
                if (request.kind === "near") {
                    return { result: nearPart(assembly, request.part) };
                }
                if (request.kind === "query") {
                    return { result: query(assembly, request.script) };
                }
                const report = check(assembly);
                return { result: { checked: only, ...briefReport(report) } };
            } finally {
                await saved.save();
            }
        }
        case "resize":
        case "publish": {
            const changes =
                request.kind === "publish"
                    ? request
                    : {
                          base: request.base,
                          files: resizedFiles(base!, request)
                      };
            const { folder, top } = writeRobot(robotId, base!, changes);
            await Promise.all([loadKernel(), loadSandbox()]);
            const { loader, saved } = await (publishing ??= keepingLoader(
                parts,
                true
            ));
            await saved.openRobot(`drawn ${robotId}`);
            try {
                const { documents, problems, manifest, source, files } =
                    buildRobot(loader, `${folder}/${top}`, check);
                const renames = findRenames(base!.documents, documents);
                return {
                    built: { manifest, source, files },
                    renames,
                    problems
                };
            } finally {
                await saved.save();
            }
        }
    }
}

self.onmessage = (event: MessageEvent<WorkRequest>) => {
    work(event.data)
        .catch((error: unknown): WorkReply => {
            const { message, stack } =
                error instanceof Error ? error : new Error(String(error));
            const isExpected = error instanceof PartsError;
            return { error: message, isExpected, stack };
        })
        .then((reply) =>
            self.postMessage(reply, {
                transfer:
                    "built" in reply
                        ? [...reply.built.files.values()].map(
                              ({ buffer }) => buffer
                          )
                        : []
            })
        )
        .catch(reportError);
};
