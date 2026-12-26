/**
 * Builds the FRCDesign plugin for AI agents, whole, into a folder: `skill/plugin`,
 * the parts command, its geometry kernel, the assembly viewer and the library.
 *
 *     npm run skill:build -- [folder]
 */
import { spawnSync } from "node:child_process";
import {
    appendFileSync,
    cpSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { build } from "vite";
import { appPage } from "../fs/src/cli/app-preview.ts";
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

const command = await build({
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

const viewer = await appPage(root, "src/frontend/assembly-viewer/index.tsx");
writeFileSync(join(scripts, "viewer.html"), viewer.page);

const modules = [command]
    .flat()
    .flatMap((each) => ("output" in each ? each.output : []))
    .flatMap((file) => (file.type === "chunk" ? file.moduleIds : []))
    .concat(viewer.modules);
const packages = new Set(
    modules.flatMap(
        (id) => /.*\/node_modules\/(?:@[^/]+\/)?[^/]+(?=\/)/.exec(id) ?? []
    )
);
const notices = [
    ["FRCDesignApp", join(root, "LICENSE")],
    ["FRCDesignApp's FeatureScript tooling", join(root, "fs/LICENSE")],
    [
        "Onshape's FeatureScript standard library",
        join(root, "fs/std/LICENSE.txt")
    ],
    ...[...packages].sort().map((folder) => {
        const name = folder.split("/node_modules/").at(-1)!;
        const license = readdirSync(folder).find((file) =>
            /^licen[cs]e(\.|$)/i.test(file)
        );
        return [name, join(folder, license ?? "package.json")];
    })
];
for (const [name, path] of notices) {
    const text = readFileSync(path, "utf-8").trim();
    const license = path.endsWith("package.json")
        ? `${(JSON.parse(text) as { license: string }).license} license`
        : text;
    appendFileSync(
        join(output, "NOTICE.md"),
        `\n## ${name}\n\n\`\`\`\n${license}\n\`\`\`\n`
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
