/**
 * Builds the FRCDesign plugin for AI agents, whole, into a folder: `skill/plugin`,
 * the parts command, its geometry kernel and the library.
 *
 *     npm run skill:build -- [folder]
 */
import { spawnSync } from "node:child_process";
import {
    appendFileSync,
    cpSync,
    mkdirSync,
    readFileSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { build } from "vite";
import { partLibrary } from "./part-library.ts";

const root = resolve(import.meta.dirname, "..");
const output = resolve(process.argv[2] ?? join(root, ".agent-plugin"));
const scripts = join(output, "frcdesign/skills/frc-parts/scripts");

const commit = spawnSync("git", ["rev-parse", "--short=12", "HEAD"], {
    cwd: root,
    encoding: "utf-8"
}).stdout.trim();

// All but `.git`, so the folder can be a checkout of the plugin's repository
for (const name of [
    ".agents",
    ".claude-plugin",
    "frcdesign",
    "README.md",
    "LICENSE",
    "NOTICE.md"
]) {
    rmSync(join(output, name), { recursive: true, force: true });
}
mkdirSync(scripts, { recursive: true });
cpSync(join(root, "skill/plugin"), output, { recursive: true });

await build({
    root,
    configFile: false,
    logLevel: "warn",
    publicDir: false,
    ssr: { noExternal: true },
    build: {
        ssr: join(root, "skill/src/cli.ts"),
        outDir: scripts,
        emptyOutDir: false,
        target: "node22",
        minify: true,
        rolldownOptions: {
            output: { entryFileNames: "parts.mjs", codeSplitting: false }
        }
    }
});

for (const [name, license] of [
    ["FRCDesignApp", "LICENSE"],
    ["FRCDesignApp's FeatureScript tooling", "fs/LICENSE"],
    ["Onshape's FeatureScript standard library", "fs/std/LICENSE.txt"],
    ["fflate", "node_modules/fflate/LICENSE"],
    ["smol-toml", "node_modules/smol-toml/LICENSE"]
]) {
    const text = readFileSync(join(root, license), "utf-8").trim();
    appendFileSync(
        join(output, "NOTICE.md"),
        `\n## ${name}\n\n\`\`\`\n${text}\n\`\`\`\n`
    );
}

const brepkit = dirname(createRequire(import.meta.url).resolve("brepkit-wasm"));
for (const name of ["brepkit_wasm_node.cjs", "brepkit_wasm_bg.wasm"]) {
    cpSync(join(brepkit, name), join(scripts, name));
}
writeFileSync(
    join(scripts, "library.json"),
    JSON.stringify(await partLibrary(root, commit))
);
console.log(`Built the plugin in ${output}`);
