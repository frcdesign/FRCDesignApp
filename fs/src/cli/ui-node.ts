/** Screenshots of rendered dialogs (`fs ui`), with headless Chromium: Node only. */

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { UiError } from "./ui.ts";

/** Runs a program, returning what it printed. */
export type Run = (args: string[]) => { stdout: string };

function defaultRun(args: string[]): { stdout: string } {
    const result = spawnSync(args[0]!, args.slice(1), { encoding: "utf-8", timeout: 120_000, maxBuffer: 1 << 28 });
    return { stdout: result.stdout ?? "" };
}

/** `shutil.which`: a program on the path. */
function which(name: string): string | null {
    const extensions = process.platform === "win32" ? (process.env.PATHEXT ?? ".EXE").split(";") : [""];
    for (const directory of (process.env.PATH ?? "").split(delimiter)) {
        if (!directory) continue;
        for (const extension of extensions) {
            const candidate = join(directory, name + extension);
            if (existsSync(candidate)) return candidate;
        }
    }
    return null;
}

/**
 * The browser to screenshot with, and whether it's a headless shell.
 *
 * Headless shells (like Playwright's) size the page to exactly the window; full Chromium leaves room for its UI, so
 * its screenshots get extra height.
 */
export function findChromium(): [string, boolean] {
    const chosen = process.env.CHROMIUM;
    if (chosen) return [chosen, chosen.includes("headless_shell")];
    try {
        for (const folder of readdirSync("/opt/pw-browsers").sort()) {
            const shell = `/opt/pw-browsers/${folder}/chrome-linux/headless_shell`;
            if (folder.startsWith("chromium_headless_shell-") && existsSync(shell)) return [shell, true];
        }
    } catch {
        // No Playwright browsers
    }
    // Windows doesn't put browsers on the path: look where Chrome and Edge install themselves
    const windows: string[] = [];
    for (const variable of ["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"]) {
        const folder = process.env[variable];
        if (folder === undefined) continue;
        for (const executable of ["Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"]) {
            windows.push(join(folder, executable));
        }
    }
    for (const candidate of [
        "/opt/pw-browsers/chromium",
        ...["chromium", "chromium-browser", "google-chrome"].map(which),
        ...windows
    ]) {
        if (candidate && existsSync(candidate)) return [candidate, false];
    }
    throw new UiError("Couldn't find Chromium to take the screenshot with; set CHROMIUM to its path.");
}

/** Saves a screenshot of an HTML page, cropped to its height. */
export function screenshot(page: string, output: string, run: Run = defaultRun): void {
    const [chromium, exact] = findChromium();
    const flags = ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2"];
    const directory = mkdtempSync(join(tmpdir(), "fs-ui-"));
    try {
        const measured = join(directory, "measure.html");
        writeFileSync(
            measured,
            page.replace(
                "</body>",
                "<script>document.title = document.querySelector('#feature-dialog').getBoundingClientRect().bottom + 10;</script></body>"
            )
        );
        const dom = run([chromium, ...flags, "--dump-dom", pathToFileURL(measured).href]).stdout;
        const match = /<title>([\d.]+)<\/title>/.exec(dom);
        let height = match ? Math.trunc(Number(match[1])) + 1 : 800;
        if (!exact) height += 90;
        const source = join(directory, "dialog.html");
        writeFileSync(source, page);
        run([chromium, ...flags, `--window-size=298,${height}`, `--screenshot=${resolve(output)}`, pathToFileURL(source).href]);
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
    if (!existsSync(output)) throw new UiError("Chromium didn't save the screenshot.");
}
