import { defineConfig, loadEnv } from "vite";
import { unstable_readConfig } from "wrangler";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "url";
import { featureScriptsBundle } from "./scripts/featurescripts-bundle";
import { nodeInBrowser } from "./scripts/node-in-browser";
import {
    PARTS_PATH,
    type PrebuiltParts
} from "./src/backend/features/aster/contract";

const srcPath = (dir: string) =>
    fileURLToPath(new URL(`./src/${dir}`, import.meta.url));

/** Only the frontend -> backend contract imports use these; see AGENTS.md. */
export const alias = {
    "@backend": srcPath("backend"),
    "@frontend": srcPath("frontend")
};

/** What made the parts that `npm run aster:examples` left for browsers to download, if it ran. */
function partsMade(): string | undefined {
    const path = fileURLToPath(
        new URL(`./public${PARTS_PATH}`, import.meta.url)
    );
    if (!existsSync(path)) return undefined;
    return (JSON.parse(readFileSync(path, "utf8")) as PrebuiltParts).made;
}

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => ({
    resolve: { alias },
    // The generated-parts renderer worker is a module, as `worker-client.ts`
    // starts it.
    worker: { format: "es", plugins: () => [nodeInBrowser()] },
    define: {
        // Actions sets it on every deploy; see `getUrl` in `api-client.ts`.
        "import.meta.env.VITE_BUILD_ID": JSON.stringify(
            process.env.GITHUB_SHA ?? "dev"
        ),
        "import.meta.env.VITE_PARTS_MADE":
            (command === "build" && JSON.stringify(partsMade())) || "undefined"
    },
    build: {
        rolldownOptions: {
            // Not the default base64: some browsers hold index.html, cached for a
            // year, under base64-named chunks' urls.
            output: { hashCharacters: "base36" }
        }
    },
    plugins: [
        tanstackRouter({
            routesDirectory: "src/frontend/routes",
            generatedRouteTree: "src/frontend/routeTree.gen.ts",
            // Splits each route's component into its own chunk, which is what
            // keeps the dashboard's charts out of the Onshape panel's bundle.
            autoCodeSplitting: true
        }),
        // The same options as `npm run messages`, which tsc and the tests use.
        paraglideVitePlugin({
            project: "./project.inlang",
            outdir: "./src/frontend/paraglide",
            strategy: ["baseLocale"],
            emitTsDeclarations: true
        }),
        react(),
        nodeInBrowser(),
        featureScriptsBundle(),
        cloudflare()
    ],
    server: {
        port: 3000,
        strictPort: true,
        // The dev tunnel's host, which Vite otherwise turns away.
        allowedHosts: [new URL(devAppUrl(mode)).hostname]
    }
}));

/** `.env` overrides the dev var, as it does for the Worker. */
function devAppUrl(mode: string): string {
    const appUrl =
        loadEnv(mode, process.cwd(), "").APP_URL ??
        unstable_readConfig({ config: "wrangler.jsonc" }).vars.APP_URL;
    if (typeof appUrl !== "string") {
        throw new Error("Set APP_URL in wrangler.jsonc's vars");
    }
    return appUrl;
}
