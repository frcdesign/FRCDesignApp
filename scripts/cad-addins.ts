/**
 * Builds the SOLIDWORKS and Fusion add-ins (`cad/`) into `public/cad/`, where
 * `/solidworks` and `/fusion` offer them. Each opens the app at the address of
 * the environment `CLOUDFLARE_ENV` names. Staging also gets a part to try them
 * with. Needs the .NET SDK and NSIS.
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
import { loadConfig } from "../fs/src/cli/config.ts";
import { partSetStudios } from "../fs/src/cli/render.ts";
import {
    buildStudio,
    configuration,
    partFiles
} from "../fs/src/cli/render-part.ts";
import { loadGeometryKernel } from "../fs/src/eval/geometry-node.ts";
import { Evaluator } from "../fs/src/eval/index.ts";
import { nodeFiles } from "../fs/src/util/node-files.ts";
import {
    CAD_DOWNLOADS,
    CAD_TEST_PART,
    CadHost
} from "../src/backend/features/cad/contract";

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
        cpSync(
            path.join(bin, "LICENSE.txt"),
            path.join(staged, "WebView2 license.txt")
        );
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

/** A Kraken X60, for its decals: three flat, two round, and one of them with holes through it. */
async function buildTestPart(): Promise<void> {
    const config = loadConfig(nodeFiles, process.cwd());
    const refs = await partSetStudios(config, "motors");
    const { featureModule, studio } = refs.find(
        (ref) => ref.studio.name === "krakenX60"
    )!;
    await loadGeometryKernel();
    const { files } = partFiles(
        buildStudio(
            new Evaluator(nodeFiles, config.root, { geometry: true }),
            featureModule,
            studio,
            configuration(studio)
        )
    );
    const write = (file: string, bytes: Uint8Array) =>
        writeFileSync(path.join(PUBLIC, file), bytes);
    write(CAD_TEST_PART.step, files.step);
    write(CAD_TEST_PART.metadata, files.json);
    write(CAD_TEST_PART.mesh, files.mesh);
}

mkdirSync(path.dirname(outputOf(CadHost.FUSION)), { recursive: true });
buildFusion();
buildSolidworks();
if (process.env.CLOUDFLARE_ENV === "staging") await buildTestPart();
console.log(`Built both add-ins for ${origin}`);
