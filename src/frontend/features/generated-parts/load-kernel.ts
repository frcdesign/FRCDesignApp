import wasmUrl from "brepkit-wasm/brepkit_wasm_bg.wasm?url";
// The package's own entry imports its WebAssembly as a module, which Vite can't bundle, and exports nothing under it.
// @ts-expect-error: it has no types; they're the package's.
import * as untyped from "../../../../node_modules/brepkit-wasm/brepkit_wasm_bg.js";
import {
    hasGeometryKernel,
    setGeometryKernel
} from "../../../../fs/src/eval/geometry.ts";

const brepkit = untyped as typeof import("brepkit-wasm") & {
    __wbg_set_wasm: (exports: WebAssembly.Exports) => void;
} & WebAssembly.ModuleImports;

let loading: Promise<void> | undefined;

/** Loads brepkit, once, for the renderer's geometry. */
export function loadKernel(): Promise<void> {
    if (hasGeometryKernel()) {
        return Promise.resolve();
    }
    loading ??= (async () => {
        const { instance } = await WebAssembly.instantiateStreaming(
            fetch(wasmUrl),
            { "./brepkit_wasm_bg.js": brepkit }
        );
        brepkit.__wbg_set_wasm(instance.exports);
        (instance.exports.__wbindgen_start as () => void)();
        setGeometryKernel(brepkit);
    })().catch((error: unknown) => {
        loading = undefined;
        throw error;
    });
    return loading;
}
