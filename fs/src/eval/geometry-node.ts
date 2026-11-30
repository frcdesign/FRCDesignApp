/** Loads OpenCascade (opencascade.js's WebAssembly, ~50 MB, a few seconds) for the evaluator's geometry, in Node. */

import { hasGeometryKernel, setGeometryKernel } from "./geometry.ts";

let loading: Promise<void> | undefined;

export function loadGeometryKernel(): Promise<void> {
    if (hasGeometryKernel()) return Promise.resolve();
    loading ??= (async () => {
        const { default: init } = await import("opencascade.js/dist/node.js");
        // Its standard output is what it reports of each file it writes; its failures are raised
        setGeometryKernel(await init({ module: { print: () => {} } }));
    })();
    return loading;
}
