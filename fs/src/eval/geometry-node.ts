/** Loads brepkit (`brepkit-wasm`, 14 MB of WebAssembly, in tens of milliseconds) for the evaluator's geometry, in Node. */

import { hasGeometryKernel, setGeometryKernel } from "./geometry.ts";

export async function loadGeometryKernel(): Promise<void> {
    if (!hasGeometryKernel()) setGeometryKernel(await import("brepkit-wasm"));
}
