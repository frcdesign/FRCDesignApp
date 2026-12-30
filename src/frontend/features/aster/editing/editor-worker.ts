/// <reference lib="webworker" />
/** Builds and checks a robot off the main thread, from the parts library the app came with. */
import { LIBRARY_PATH } from "@backend/features/aster/contract";
import {
    PartsError,
    type PartLibrary
} from "../../../../../skill/src/library.ts";
import { RobotEditor } from "../../../../../skill/src/assembly/robot-editor.ts";
import { loadSandbox } from "../../../../../skill/src/assembly/sandbox.ts";
import { loadKernel } from "../../generated-parts/load-kernel";
import { writeFileSync } from "./node/fs";
import type { EditorCalls, EditorReply, EditorRequest } from "./protocol";

/** What a crash in brepkit says, in any browser, and what each call after it says. */
const CRASH =
    /unreachable|out of bounds|indirect call|recursive use of an object|null pointer passed to rust/i;

declare const self: DedicatedWorkerGlobalScope;

async function fetchLibrary(): Promise<PartLibrary> {
    const build = import.meta.env.VITE_BUILD_ID ?? "dev";
    const response = await fetch(`${LIBRARY_PATH}?v=${build}`);
    if (!response.ok) {
        throw new Error(`The parts library answered ${response.status}`);
    }
    return (await response.json()) as PartLibrary;
}

async function start(): Promise<EditorCalls> {
    const [library] = await Promise.all([
        fetchLibrary(),
        loadKernel(),
        loadSandbox()
    ]);
    const editor = new RobotEditor(library, { write: writeFileSync });
    return {
        missing: (source) => editor.missing(source),
        open: (robot) => editor.open(robot),
        warm: (place) => editor.warm(place),
        preview: (edits, file) => editor.preview(edits, file),
        save: (edit) => editor.save(edit, new Date()),
        saved: (version) => editor.saved(version),
        learn: (file) => editor.learn(file),
        check: () => editor.check()
    };
}

const started = start();

async function answer({
    id,
    call,
    given
}: EditorRequest): Promise<EditorReply> {
    try {
        const calls = await started;
        const run = calls[call] as (...given: unknown[]) => unknown;
        return { id, answer: run(...given) };
    } catch (error) {
        const { message, stack } = error as Error;
        return {
            id,
            error: message,
            stack,
            isTheirs: error instanceof PartsError && !CRASH.test(message)
        };
    }
}

let queue: Promise<void> = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<EditorRequest>) => {
    queue = queue.then(async () => self.postMessage(await answer(data)));
};
