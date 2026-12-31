/**
 * Does what a person's agent asks of a robot they have open, with the plugin's own code. It's kept between jobs, since
 * the parts it has built are most of the work.
 */
import { rmSync, writeFileSync } from "node:fs";
import type { JobRequest } from "@backend/features/aster/jobs-contract";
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
import { loadSandbox } from "../../../../../skill/src/assembly/sandbox.ts";
import { rememberVersion } from "../../../../../skill/src/app/working-copy.ts";
import { loadKernel } from "../../generated-parts/load-kernel";
import { applyChanges } from "./apply-changes";
import { briefReport } from "./brief-report";
import type { BaseVersion, WorkReply, WorkRequest } from "./protocol";
import { SavedModels } from "./saved-models";

declare const self: DedicatedWorkerGlobalScope;

const FOUND_LIMIT = 10;

let library: Promise<PartLibrary> | undefined;
let checking: Promise<{ loader: Loader; saved: SavedModels }> | undefined;
let publishing: Loader | undefined;

async function readLibrary(url: string): Promise<PartLibrary> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return (await response.json()) as PartLibrary;
}

/** Loads what only measures, which takes far less memory than what draws. */
async function checkLoader(library: PartLibrary, buildId: string | undefined) {
    const saved = await SavedModels.open(buildId);
    const loader = new Loader(library, {
        isDrawn: false,
        cache: saved.cache
    });
    return { loader, saved };
}

/** Puts the changed robot where the plugin's code reads it, and answers with its whole assembly's path. */
function writeRobot(
    robotId: string,
    base: BaseVersion,
    request: Extract<JobRequest, { base: number }>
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

async function work(given: WorkRequest): Promise<WorkReply> {
    const { robotId, request, base, libraryUrl, buildId } = given;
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
            const { loader, saved } = await (checking ??= checkLoader(
                parts,
                buildId
            ));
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
        case "publish": {
            const { folder, top } = writeRobot(robotId, base!, request);
            await Promise.all([loadKernel(), loadSandbox()]);
            publishing ??= new Loader(parts);
            const { manifest, source, files, problems, documents } = buildRobot(
                publishing,
                `${folder}/${top}`
            );
            const renames = findRenames(base!.documents, documents);
            return { built: { manifest, source, files }, renames, problems };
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
