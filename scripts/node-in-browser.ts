import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const standIn = (name: string) =>
    fileURLToPath(
        new URL(
            `../src/frontend/features/aster/editing/node/${name}.ts`,
            import.meta.url
        )
    );

const STAND_INS: Partial<Record<string, string>> = {
    "node:fs": standIn("fs"),
    "node:crypto": standIn("crypto"),
    "node:zlib": standIn("zlib")
};

/** Lets the browser build robots with the code the agents' command does, which reads its files with Node. */
export function nodeInBrowser(): Plugin {
    return {
        name: "node-in-browser",
        enforce: "pre",
        applyToEnvironment: ({ name }) => name === "client",
        resolveId(id, importer) {
            return id === "node:path"
                ? this.resolve("pathe", importer, { skipSelf: true })
                : STAND_INS[id];
        }
    };
}
