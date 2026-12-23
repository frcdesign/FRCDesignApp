import wasmUrl from "brepkit-wasm/brepkit_wasm_bg.wasm?url";
import { hasGeometryKernel } from "../../../../fs/src/eval/geometry.ts";
import { startKernel } from "./start-kernel";

let loading: Promise<void> | undefined;

/** Loads brepkit, once, for the renderer's geometry. */
export function loadKernel(): Promise<void> {
    if (hasGeometryKernel()) {
        return Promise.resolve();
    }
    loading ??= startKernel((imports) =>
        WebAssembly.instantiateStreaming(fetch(wasmUrl), imports)
    ).catch((error: unknown) => {
        loading = undefined;
        throw error;
    });
    return loading;
}
