/**
 * Builds `virtual:featurescript-dialogs`: each released feature's dialog, as
 * Onshape would show it, by its type. Each is a page of its own, loaded when
 * it's shown. Calls no Onshape.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

const MODULE_ID = "virtual:featurescript-dialogs";
const RESOLVED_ID = "\0" + MODULE_ID;
const DIALOG_ID = `${MODULE_ID}/`;
const RELEASED = "featurescripts/released";

/** Each released feature's type, and its Feature Studio's path from the root. */
export function releasedFeatures(root: string): Map<string, string> {
    const features = new Map<string, string>();
    const names = readdirSync(join(root, RELEASED), {
        recursive: true,
        encoding: "utf-8"
    });
    for (const name of names.sort()) {
        if (!name.endsWith(".fs") || name.endsWith(".local.fs")) continue;
        const path = `${RELEASED}/${name.replaceAll("\\", "/")}`;
        const code = readFileSync(join(root, path), "utf-8");
        for (const [, type] of code.matchAll(
            /^export const (\w+) = defineFeature\(/gm
        )) {
            features.set(type, path);
        }
    }
    return features;
}

/** Draws features' dialogs. Loaded only when one is, as it reads all of std. */
export async function dialogRenderer(
    root: string
): Promise<(featureType: string) => string> {
    const [{ loadConfig }, { featureDialogDocument }, { nodeFiles }] =
        await Promise.all([
            import("../fs/src/cli/config.ts"),
            import("../fs/src/cli/audit.ts"),
            import("../fs/src/util/node-files.ts")
        ]);
    const config = loadConfig(nodeFiles, root);
    const project = config.project(nodeFiles);
    const features = releasedFeatures(root);
    return (featureType) => {
        const path = features.get(featureType);
        if (path === undefined) {
            throw new Error(`No released feature is ${featureType}`);
        }
        return featureDialogDocument(
            config,
            project,
            join(root, path).replaceAll("\\", "/"),
            featureType,
            "light"
        );
    };
}

/** With `empty`, no feature has one, for the component tests, which give their own. */
export function featureScriptDialogs(
    options: { empty?: boolean } = {}
): Plugin {
    const root = process.cwd();
    let renderer: ReturnType<typeof dialogRenderer> | undefined;
    return {
        name: "featurescript-dialogs",
        resolveId: (id) =>
            id === MODULE_ID || id.startsWith(DIALOG_ID)
                ? "\0" + id
                : undefined,
        async load(id) {
            if (id === RESOLVED_ID) {
                if (options.empty) return "export default {};";
                const entries = [...releasedFeatures(root).keys()].map(
                    (type) => `${type}: () => import("${DIALOG_ID}${type}")`
                );
                return `export default { ${entries.join(", ")} };`;
            }
            if (id.startsWith("\0" + DIALOG_ID)) {
                renderer ??= dialogRenderer(root);
                const render = await renderer;
                const page = render(id.slice(DIALOG_ID.length + 1));
                return `export default ${JSON.stringify(page)};`;
            }
            return undefined;
        }
    };
}
