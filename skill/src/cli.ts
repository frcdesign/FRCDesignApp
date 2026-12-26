/** The plugin's `parts.mjs`, which reads the files `skill/build.ts` puts beside it. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type * as Brepkit from "brepkit-wasm";
import { setGeometryKernel } from "../../fs/src/eval/geometry.ts";
import type { PartLibrary } from "./library.ts";
import { main } from "./main.ts";

process.exitCode = await main(process.argv.slice(2), () => ({
    library: JSON.parse(
        readFileSync(new URL("./library.json", import.meta.url), "utf-8")
    ) as PartLibrary,
    viewerPage: () =>
        readFileSync(new URL("./viewer.html", import.meta.url), "utf-8"),
    loadKernel: () =>
        setGeometryKernel(
            createRequire(import.meta.url)(
                "./brepkit_wasm_node.cjs"
            ) as typeof Brepkit
        )
}));
