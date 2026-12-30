/**
 * A part set's render source (`RenderSource`), which its release record holds: every file building its studios reads,
 * recorded while building each one's default, so a render from it anywhere builds what this release built.
 */

import { loadGeometryKernel } from "../eval/geometry-node.ts";
import { Evaluator } from "../eval/index.ts";
import type { FileStat, Files } from "../util/files.ts";
import { nodeFiles } from "../util/node-files.ts";
import { relativeTo } from "../util/path.ts";
import type { Config, PartSet } from "./config.ts";
import { pngUrl } from "../util/png.ts";
import { partSetStudios, type StudioRef } from "./render.ts";
import { buildStudio, configuration, type RenderSource } from "./render-part.ts";

/** Node's files, noting every file read. */
class RecordingFiles implements Files {
    read = new Set<string>();

    resolve(path: string): string {
        return nodeFiles.resolve(path);
    }

    stat(path: string): FileStat | null {
        return nodeFiles.stat(path);
    }

    readText(path: string): string {
        this.read.add(nodeFiles.resolve(path));
        return nodeFiles.readText(path);
    }

    readPng(path: string): Uint8Array {
        this.read.add(nodeFiles.resolve(path));
        return nodeFiles.readPng(path);
    }

    walk(dir: string, suffix: string): string[] {
        return nodeFiles.walk(dir, suffix);
    }
}

const IMAGE_IMPORT = /import\(path : "([^"]+\.png)"/g;

/** A part set's code, once each of its studios has built. */
export async function renderSource(config: Config, partSet: PartSet, release: string): Promise<RenderSource> {
    const refs = await partSetStudios(config, partSet.name);
    await loadGeometryKernel();
    const files = new RecordingFiles();
    const evaluator = new Evaluator(files, config.root, { geometry: true });
    for (const ref of refs) buildStudio(evaluator, ref.featureModule, ref.studio, configuration(ref.studio));
    return { release, ...packed(config, files), studios: studiosOf(config, refs) };
}

/** `renderSource`, without building the studios, which takes seconds for a detailed part. */
export async function unbuiltSource(config: Config, partSet: PartSet, release: string): Promise<RenderSource> {
    const refs = await partSetStudios(config, partSet.name);
    await loadGeometryKernel();
    const files = new RecordingFiles();
    const evaluator = new Evaluator(files, config.root, { geometry: true });
    for (const module of new Set(refs.map(({ featureModule }) => featureModule))) evaluator.eval("true", module);
    return { release, ...packed(config, files), studios: studiosOf(config, refs) };
}

function studiosOf(config: Config, refs: readonly StudioRef[]): RenderSource["studios"] {
    return Object.fromEntries(
        refs.map(({ featureModule, studio }) => [
            studio.name,
            { featureModule: relativeTo(featureModule, config.root), studio: JSON.parse(JSON.stringify(studio)) }
        ])
    );
}

/** A module, from the repo root, and all it imports, to call it anywhere. */
export async function sourcesOf(config: Config, module: string): Promise<Omit<RenderSource, "release" | "studios">> {
    await loadGeometryKernel();
    const files = new RecordingFiles();
    new Evaluator(files, config.root, { geometry: true }).eval("true", `${config.root}/${module}`);
    return packed(config, files);
}

function packed(config: Config, files: RecordingFiles): Omit<RenderSource, "release" | "studios"> {
    // An image is read only when it's printed, which some configurations alone do
    for (const module of [...files.read].filter((path) => path.endsWith(".fs"))) {
        for (const [, image] of nodeFiles.readText(module).matchAll(IMAGE_IMPORT)) files.read.add(nodeFiles.resolve(`${config.codeDir}/${image}`));
    }
    const read = [...files.read].map((path) => relativeTo(path, config.root)).sort();
    return {
        codeDir: relativeTo(config.codeDir, config.root),
        stdDir: relativeTo(config.stdDir, config.root),
        files: Object.fromEntries(read.filter((path) => path !== "fs.toml").map((path) => [path, contents(`${config.root}/${path}`)]))
    };
}

function contents(path: string): string {
    return path.endsWith(".png") ? pngUrl(nodeFiles.readPng(path)) : nodeFiles.readText(path);
}
