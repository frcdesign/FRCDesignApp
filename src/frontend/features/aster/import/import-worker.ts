/**
 * Makes a robot of a STEP file in the browser, with the plugin's own importer, as `assembly import` and
 * `assembly publish` do on a computer. It's in a worker since a whole robot takes minutes.
 */
import { writeFileSync } from "node:fs";
import {
    type PartLibrary,
    PartsError
} from "../../../../../skill/src/library.ts";
import { buildRobot } from "../../../../../skill/src/assembly/build-robot.ts";
import { uncheckedReport } from "../../../../../skill/src/assembly/checks.ts";
import { importStep } from "../../../../../skill/src/assembly/import-step.ts";
import { Loader } from "../../../../../skill/src/assembly/load.ts";
import { loadSandbox } from "../../../../../skill/src/assembly/sandbox.ts";
import { loadKernel } from "../../generated-parts/load-kernel";
import { readPrebuilt } from "../kept-parts";
import type { ImportReply, ImportRequest } from "./protocol";

declare const self: DedicatedWorkerGlobalScope;

function reply(message: ImportReply, transfer: Transferable[] = []): void {
    self.postMessage(message, { transfer });
}

async function readLibrary(url: string): Promise<PartLibrary> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return (await response.json()) as PartLibrary;
}

async function importRobot({ name, step, libraryUrl }: ImportRequest) {
    reply({ stage: "reading" });
    const [library, cache, text] = await Promise.all([
        readLibrary(libraryUrl),
        readPrebuilt(),
        step.text(),
        loadKernel(),
        loadSandbox()
    ]);
    const path = `/${name.replace(/[^\p{L}\p{N} _-]+/gu, " ").trim() || "Robot"}.step`;
    writeFileSync(path, text);
    reply({ stage: "matching" });
    const { file } = importStep(
        new Loader(library, { isDrawn: false, cache }),
        library,
        path,
        { out: "/robot", units: "in", isForced: true }
    );
    reply({ stage: "building" });
    const { manifest, source, files } = buildRobot(
        new Loader(library, { cache }),
        file,
        uncheckedReport
    );
    reply(
        { robot: { manifest, source, files } },
        [...files.values()].map(({ buffer }) => buffer)
    );
}

self.onmessage = (event: MessageEvent<ImportRequest>) => {
    importRobot(event.data).catch((error: unknown) => {
        const { message, stack } =
            error instanceof Error ? error : new Error(String(error));
        const isExpected = error instanceof PartsError;
        reply({ error: message, isExpected, stack });
    });
};
