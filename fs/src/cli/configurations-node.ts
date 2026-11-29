/** Loads part sets' definitions for configurations.ts's previews, with dynamic `import()`: Node only. */

import type { Files } from "../util/files.ts";
import { dirname } from "../util/path.ts";
import type { Config } from "./config.ts";
import { partSetDefinitions, partSetViews, type StudioView } from "./configurations.ts";
import { type Definition, loadDefinition } from "./definitions.ts";

// Definitions load once a version of their folder: a part set's loads its whole catalog
const loaded = new Map<string, [string, Definition]>();

/** A version of everything in a definition's folder, which changes when any file in it does. */
function folderVersion(files: Files, definition: string): string {
    let hash = 0x811c9dc5;
    for (const path of files.walk(dirname(definition), "")) {
        for (const char of `${path}\u0000${files.stat(path)?.key ?? ""}\u0000`) {
            hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
        }
    }
    return hash.toString(16);
}

/** A part set's definition, loaded (again when its folder changes). */
export async function runDefinition(files: Files, definition: string): Promise<Definition> {
    const version = folderVersion(files, definition);
    const cached = loaded.get(definition);
    if (cached && cached[0] === version) return cached[1];
    const module = await loadDefinition(definition, cached ? version : undefined);
    loaded.set(definition, [version, module]);
    return module;
}

/** configurations.ts's `partSetViews`, loading the definitions it needs. */
export async function loadPartSetViews(config: Config, files: Files, path: string): Promise<StudioView[]> {
    const definitions = new Map<string, Definition>();
    for (const [, definition] of partSetDefinitions(config, files, path)) {
        if (!definitions.has(definition)) definitions.set(definition, await runDefinition(files, definition));
    }
    return partSetViews(config, files, path, (definition) => definitions.get(definition)!);
}
