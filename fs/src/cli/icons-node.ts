/** `fs icons`: a screenshot of icons side by side (see `previewPage`), taken with headless Chromium. Node only. */

import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as nodePath from "node:path";
import { pathToFileURL } from "node:url";
import { stem } from "../util/path.ts";
import { previewPage } from "./icons.ts";
import { UiError } from "./ui.ts";
import { findChromium } from "./ui-node.ts";

/** Each icon file's url and name, as `previewPage` takes them. */
export function iconEntries(icons: readonly string[]): { uri: string; name: string }[] {
    return icons.map((icon) => ({ uri: pathToFileURL(nodePath.resolve(icon)).href, name: stem(icon) }));
}

export async function screenshotPreview(icons: readonly string[], output: string): Promise<void> {
    const [chromium, exact] = findChromium();
    const columns = Math.min(icons.length, 6);
    const rows = Math.ceil(icons.length / columns);
    const width = 24 + 166 * columns;
    const height = 24 + 190 * rows + (exact ? 0 : 90);
    const directory = fs.mkdtempSync(nodePath.join(os.tmpdir(), "fs-icons-"));
    const target = nodePath.resolve(output);
    try {
        const page = nodePath.join(directory, "icons.html");
        fs.writeFileSync(page, previewPage(iconEntries(icons)));
        spawnSync(
            chromium,
            [
                "--headless",
                "--no-sandbox",
                "--disable-gpu",
                "--hide-scrollbars",
                "--allow-file-access-from-files",
                `--window-size=${width},${height}`,
                `--screenshot=${target}`,
                pathToFileURL(page).href
            ],
            { stdio: "pipe", timeout: 120_000 }
        );
    } finally {
        fs.rmSync(directory, { recursive: true, force: true });
    }
    if (!fs.existsSync(target)) throw new UiError("Chromium didn't save the screenshot.");
}
