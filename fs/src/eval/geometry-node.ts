/** Loads OpenCascade (opencascade.js's WebAssembly, ~50 MB, a few seconds) for the evaluator's geometry, in Node. */

import { setFlagsFromString } from "node:v8";
import { hasGeometryKernel, setGeometryKernel } from "./geometry.ts";

let loading: Promise<void> | undefined;

export function loadGeometryKernel(): Promise<void> {
    if (hasGeometryKernel()) return Promise.resolve();
    loading ??= (async () => {
        // Node 22's V8 crashes now and then running OpenCascade compiled by Liftoff, its baseline compiler (a segfault, or
        // "memory access out of bounds"); compiled by TurboFan alone it doesn't
        setFlagsFromString("--no-liftoff");
        // Nor when it tiers code up as it runs: reducing wheels' models crashed now and then until these were off
        setFlagsFromString("--no-wasm-tier-up");
        setFlagsFromString("--no-wasm-dynamic-tiering");
        setFlagsFromString("--no-wasm-lazy-compilation");
        const { default: init } = await import("opencascade.js/dist/node.js");
        // Its standard output is what it reports of each file it writes; its failures are raised
        setGeometryKernel(await init({ module: { print: () => {} } }));
    })();
    return loading;
}
