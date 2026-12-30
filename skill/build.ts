/**
 * Builds the FRCDesign plugin for AI agents, whole, into a folder: `skill/plugin`,
 * the parts command, its geometry kernel, the assembly viewer and the library. Then
 * zips it into `public/`, for the app to serve; see docs/architecture/agent-plugin.md.
 *
 *     npm run skill:build
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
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
import { dirname, join, relative, resolve, sep } from "node:path";
import { zipSync } from "fflate";
import { build } from "vite";
import { appPage } from "../fs/src/cli/app-preview.ts";
import {
    PLUGIN_RELEASE_PATH,
    PLUGIN_ZIP_PATH,
    type PluginRelease
} from "../src/backend/features/agents/contract.ts";
import { partLibrary } from "./part-library.ts";

const root = resolve(import.meta.dirname, "..");
const plugin = join(root, ".agent-plugin/frcdesign");
const scripts = join(plugin, "skills/frc-parts/scripts");

const commit = spawnSync("git", ["rev-parse", "--short=12", "HEAD"], {
    cwd: root,
    encoding: "utf-8"
}).stdout.trim();

rmSync(plugin, { recursive: true, force: true });
mkdirSync(scripts, { recursive: true });
cpSync(join(root, "skill/plugin/frcdesign"), plugin, { recursive: true });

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
        join(plugin, "NOTICE.md"),
        `\n## ${name}\n\n\`\`\`\n${license}\n\`\`\`\n`
    );
}

const brepkit = dirname(createRequire(import.meta.url).resolve("brepkit-wasm"));
for (const name of ["brepkit_wasm_node.cjs", "brepkit_wasm_bg.wasm"]) {
    cpSync(join(brepkit, name), join(scripts, name));
}
const library = await partLibrary(root, commit);
writeFileSync(join(scripts, "library.json"), JSON.stringify(library));

const paths = readdirSync(plugin, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
// All but the commit, so a deploy that changes nothing in the plugin updates nobody's
const hash = createHash("sha256");
for (const path of paths) {
    hash.update(relative(plugin, path)).update(
        path.endsWith("library.json")
            ? JSON.stringify({ ...library, version: undefined })
            : readFileSync(path)
    );
}
const files = Object.fromEntries(
    paths.map((path) => [
        relative(plugin, path).split(sep).join("/"),
        readFileSync(path)
    ])
);
const inPublic = (path: string) => join(root, "public", path);
mkdirSync(dirname(inPublic(PLUGIN_ZIP_PATH)), { recursive: true });
writeFileSync(inPublic(PLUGIN_ZIP_PATH), zipSync(files));
writeFileSync(
    inPublic(PLUGIN_RELEASE_PATH),
    JSON.stringify({
        version: hash.digest("hex").slice(0, 12)
    } satisfies PluginRelease)
);
console.log(`Built the plugin in ${plugin}`);
