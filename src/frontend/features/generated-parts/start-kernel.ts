// The package's own entry imports its WebAssembly as a module, which Vite can't bundle, and exports nothing under it.
// @ts-expect-error: it has no types; they're the package's.
import * as untyped from "../../../../node_modules/brepkit-wasm/brepkit_wasm_bg.js";
import { setGeometryKernel } from "../../../../fs/src/eval/geometry.ts";

const brepkit = untyped as typeof import("brepkit-wasm") & {
    __wbg_set_wasm: (exports: WebAssembly.Exports) => void;
} & WebAssembly.ModuleImports;

/** Makes brepkit, instantiated with the imports it's given, the renderer's geometry. */
export async function startKernel(
    instantiate: (
        imports: WebAssembly.Imports
    ) => Promise<WebAssembly.WebAssemblyInstantiatedSource>
): Promise<void> {
    const { instance } = await instantiate({
        "./brepkit_wasm_bg.js": brepkit
    });
    brepkit.__wbg_set_wasm(instance.exports);
    (instance.exports.__wbindgen_start as () => void)();
    setGeometryKernel(brepkit);
}
