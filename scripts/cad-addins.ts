/**
 * Builds the SOLIDWORKS and Fusion add-ins (`cad/`) into `public/cad/`, where
 * `/solidworks` and `/fusion` offer them. Each opens the app at the address of
 * the environment `CLOUDFLARE_ENV` names. Needs the .NET SDK and NSIS.
 */
import { execFileSync } from "node:child_process";
import {
    cpSync,
    globSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { strToU8, zipSync } from "fflate";
import { unstable_readConfig } from "wrangler";
import { CAD_DOWNLOADS, CadHost } from "../src/backend/features/cad/contract";

const PUBLIC = "public";

const { vars } = unstable_readConfig({
    config: "wrangler.jsonc",
    env: process.env.CLOUDFLARE_ENV
}) as { vars: Record<string, unknown> };
if (typeof vars.APP_URL !== "string") {
    throw new Error("Set APP_URL in wrangler.jsonc's vars");
}
const origin = new URL(vars.APP_URL).origin;

function outputOf(host: CadHost): string {
    return path.resolve(path.join(PUBLIC, CAD_DOWNLOADS[host]));
}

function buildFusion(): void {
    const name = "FRCDesignApp";
    const source = path.join("cad/fusion", name);
    const files = Object.fromEntries(
        globSync("**/*.{py,manifest,png}", { cwd: source }).map((file) => [
            `${name}/${file.replaceAll(path.sep, "/")}`,
            new Uint8Array(readFileSync(path.join(source, file)))
        ])
    );
    files[`${name}/origin.txt`] = strToU8(origin);
    writeFileSync(outputOf(CadHost.FUSION), zipSync(files));
}

function buildSolidworks(): void {
    const source = "cad/solidworks";
    const bin = path.join(source, "bin");
    rmSync(bin, { recursive: true, force: true });
    const run = (command: string, args: string[]) =>
        execFileSync(command, args, { stdio: "inherit" });
    run("dotnet", [
        "build",
        path.join(source, "FRCDesignApp.csproj"),
        "--configuration",
        "Release",
        "-p:RestoreLockedMode=true"
    ]);

    const staged = mkdtempSync(path.join(tmpdir(), "frcdesignapp-solidworks-"));
    try {
        for (const file of [
            "FRCDesignApp.SolidWorks.dll",
            "Microsoft.Web.WebView2.Core.dll",
            "Microsoft.Web.WebView2.WinForms.dll",
            "runtimes/win-x64/native/WebView2Loader.dll"
        ]) {
            cpSync(
                path.join(bin, file),
                path.join(staged, path.basename(file))
            );
        }
        cpSync(path.join(bin, "icons"), path.join(staged, "icons"), {
            recursive: true
        });
        writeFileSync(path.join(staged, "origin.txt"), origin);
        run("makensis", [
            "-V2",
            `-DSOURCE=${staged}`,
            `-DOUTPUT=${outputOf(CadHost.SOLIDWORKS)}`,
            `-DICON=${path.resolve("cad/icons/app.ico")}`,
            path.join(source, "installer.nsi")
        ]);
    } finally {
        rmSync(staged, { recursive: true, force: true });
    }
}

mkdirSync(path.dirname(outputOf(CadHost.FUSION)), { recursive: true });
buildFusion();
buildSolidworks();
console.log(`Built both add-ins for ${origin}`);
