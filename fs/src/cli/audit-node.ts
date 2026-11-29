/** `fs audit --open`: asks VS Code's FeatureScript extension to show a feature's preview. Node only. */

import { mkdirSync, writeFileSync } from "node:fs";

import { dirname, join } from "../util/path.ts";
import { jsonDumps } from "../util/text.ts";
import { OPEN_REQUEST } from "./audit.ts";

/**
 * Writes the request the extension watches for (see fs/vscode-extension/src/extension.ts), in each window with the
 * repo open, and returns what to tell the user. Outside VS Code, it writes nothing.
 */
export function openInVsCode(
    root: string,
    path: string,
    feature: string | null,
    env: Readonly<Record<string, string | undefined>> = process.env,
    request = join(root, OPEN_REQUEST)
): string {
    if (env.TERM_PROGRAM !== "vscode" && env.VSCODE_PID === undefined) {
        return "Not running in VS Code, so not shown in its preview: open the page instead.";
    }
    mkdirSync(dirname(request), { recursive: true });
    writeFileSync(request, jsonDumps({ file: path, feature }));
    return "Showed it in VS Code's feature preview (if the FeatureScript extension is running).";
}
