/**
 * The part preview `fs audit` puts in a part set's page: FRCDesignApp's own insert menu (src/frontend/part-preview),
 * built from this checkout and packed with what it renders from, so any configuration builds in the page. Node only.
 */

import { deflateRawSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { join } from "../util/path.ts";
import type { AppPreview, OpenSettings } from "./audit.ts";
import type { PreviewData } from "./app-preview-data.ts";
import type { Config } from "./config.ts";
import { offlinePartSet } from "./parts.ts";
import { label, type StudioRef } from "./render.ts";
import type { StudioRecord } from "./release-record.ts";

const ENTRY = "src/frontend/part-preview/index.tsx";

function pack(content: string | Uint8Array): string {
    return deflateRawSync(content).toString("base64");
}

/** The studios `refs` name, opening at `open`. */
export async function appPreview(config: Config, refs: readonly StudioRef[], open: OpenSettings): Promise<AppPreview> {
    const [page, data] = await Promise.all([previewPage(config.root), previewData(config, refs, open)]);
    const kernel = readFileSync(createRequire(import.meta.url).resolve("brepkit-wasm/brepkit_wasm_bg.wasm"));
    return { page: pack(page), data: pack(JSON.stringify(data)), kernel: pack(kernel) };
}

export async function previewData(config: Config, refs: readonly StudioRef[], open: OpenSettings): Promise<PreviewData> {
    const data: PreviewData = { studios: [], sources: {}, files: {} };
    for (const partSet of new Set(refs.map((ref) => ref.partSet))) {
        const { studios, renderSource } = await offlinePartSet(config, partSet, partSet.name);
        const { files, ...source } = renderSource;
        data.sources[partSet.name] = source;
        Object.assign(data.files, files);
        for (const ref of refs.filter((each) => each.partSet === partSet)) {
            const entry = studios[ref.studio.name] as unknown as StudioRecord;
            data.studios.push({
                target: label(ref),
                set: partSet.name,
                key: ref.studio.name,
                isFtc: partSet.frontend?.name.startsWith("configlib") ?? false,
                record: { ...entry, configuration: ref.studio.configurationBody() },
                ...(open[label(ref)] ? { selection: open[label(ref)] } : {})
            });
        }
    }
    return data;
}

/** The preview's page, with its script and styles in it. */
export async function previewPage(root: string): Promise<string> {
    return (await appPage(root, ENTRY)).page;
}

/** A page of the app's own code, with its script and styles in it, and the paths of the modules it's made of. */
export async function appPage(root: string, entry: string): Promise<{ page: string; modules: string[] }> {
    const { build } = await import("vite");
    const { default: react } = await import("@vitejs/plugin-react");
    const { paraglideVitePlugin } = await import("@inlang/paraglide-js");
    const built = await build({
        configFile: false,
        root,
        logLevel: "error",
        publicDir: false,
        resolve: {
            alias: [
                { find: "@backend", replacement: join(root, "src/backend") },
                { find: "@frontend", replacement: join(root, "src/frontend") },
                // The app serves these; here they're inlined
                { find: /^\/(?=[\w-]+\.svg$)/, replacement: join(root, "public") + "/" }
            ]
        },
        plugins: [
            paraglideVitePlugin({
                project: join(root, "project.inlang"),
                outdir: join(root, "src/frontend/paraglide"),
                strategy: ["baseLocale"],
                emitTsDeclarations: true
            }),
            react(),
            {
                // The app's build adds them (scripts/featurescript-dialogs.ts); these pages list no FeatureScripts
                name: "no-featurescript-dialogs",
                resolveId: (id: string) => (id === "virtual:featurescript-dialogs" ? "\0" + id : undefined),
                load: (id: string) => (id === "\0virtual:featurescript-dialogs" ? "export default {};" : undefined)
            }
        ],
        build: {
            write: false,
            assetsInlineLimit: () => true,
            cssCodeSplit: false,
            chunkSizeWarningLimit: Infinity,
            rolldownOptions: { input: join(root, entry), output: { format: "iife", codeSplitting: false } }
        }
    });
    let script = "";
    let style = "";
    const modules: string[] = [];
    for (const file of (Array.isArray(built) ? built : [built]).flatMap((each) => ("output" in each ? each.output : []))) {
        if (file.type === "chunk") {
            script += file.code;
            modules.push(...file.moduleIds);
        } else if (file.fileName.endsWith(".css")) style += String(file.source);
    }
    const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${style.replaceAll("</style", "<\\/style")}</style>
</head>
<body>
<div id="root"></div>
<script>${script.replaceAll("</script", "<\\/script")}</script>
</body>
</html>
`;
    return { page, modules };
}
