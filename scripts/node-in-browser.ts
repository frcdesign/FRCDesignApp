/** Gives the plugin's code its own small `node:` modules in the browser, where it makes a robot of a STEP file. */
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const HERE = ["fs", "path", "zlib", "crypto"];

export function nodeInBrowser(): Plugin {
    return {
        name: "node-in-browser",
        enforce: "pre",
        applyToEnvironment: ({ name }) => name === "client",
        resolveId(id) {
            const name = id.startsWith("node:") ? id.slice(5) : "";
            return HERE.includes(name)
                ? fileURLToPath(
                      new URL(
                          `../src/frontend/features/aster/import/node/${name}.ts`,
                          import.meta.url
                      )
                  )
                : undefined;
        }
    };
}
