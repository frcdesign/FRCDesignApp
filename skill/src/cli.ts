/** The plugin's `parts.mjs`, which reads the files `skill/build.ts` puts beside it. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parentPort, Worker } from "node:worker_threads";
import type * as Brepkit from "brepkit-wasm";
import { setGeometryKernel } from "../../fs/src/eval/geometry.ts";
import { answerChecks, checkIn } from "./assembly/checker.ts";
import { Loader } from "./assembly/load.ts";
import { loadSandbox } from "./assembly/sandbox.ts";
import type { PartLibrary } from "./library.ts";
import { main } from "./main.ts";

const library = () =>
    JSON.parse(
        readFileSync(new URL("./library.json", import.meta.url), "utf-8")
    ) as PartLibrary;
const loadKernel = () =>
    setGeometryKernel(
        createRequire(import.meta.url)(
            "./brepkit_wasm_node.cjs"
        ) as typeof Brepkit
    );
const install = () => ({
    library: library(),
    viewerPage: () =>
        readFileSync(new URL("./viewer.html", import.meta.url), "utf-8"),
    loadKernel,
    // This same file, as the plugin holds no other
    checkApart: () => checkIn(new Worker(new URL(import.meta.url)))
});

if (parentPort) {
    loadKernel();
    await loadSandbox();
    answerChecks(new Loader(library(), { isDrawn: false }), parentPort);
} else process.exitCode = await main(process.argv.slice(2), install);
