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
import { partSetStudios } from "./render.ts";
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

export async function renderSource(config: Config, partSet: PartSet, release: string): Promise<RenderSource> {
    const refs = await partSetStudios(config, partSet.name);
    await loadGeometryKernel();
    const files = new RecordingFiles();
    const evaluator = new Evaluator(files, config.root, { geometry: true });
    const studios: RenderSource["studios"] = {};
    for (const ref of refs) {
        buildStudio(evaluator, ref.featureModule, ref.studio, configuration(ref.studio));
        studios[ref.studio.name] = {
            featureModule: relativeTo(ref.featureModule, config.root),
            studio: JSON.parse(JSON.stringify(ref.studio))
        };
    }
    return { release, ...packed(config, files), studios };
}

/** A module, from the repo root, and all it imports, to call it anywhere. */
export async function sourcesOf(config: Config, module: string): Promise<Omit<RenderSource, "release" | "studios">> {
    await loadGeometryKernel();
    const files = new RecordingFiles();
    new Evaluator(files, config.root, { geometry: true }).eval("true", `${config.root}/${module}`);
    return packed(config, files);
}

function packed(config: Config, files: RecordingFiles): Omit<RenderSource, "release" | "studios"> {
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
