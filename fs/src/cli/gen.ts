/**
 * Generates Feature Studios (the `.gen.fs` files) from TypeScript definitions.
 *
 * A definition is a `.ts` module in the code folder, such as released/belt/robotBeltTables.ts, which exports CONTENTS,
 * a list of items: lookup tables and enums (tables.ts), sketch profiles (sketches.ts), and Imports of other studios
 * they use. `fs gen` writes them to the .gen.fs file beside it (belt/robotBeltTables.gen.fs), which `fs push` then
 * pushes like any other file.
 *
 * An icon definition (see icons.ts) exports ICON instead, which `fs gen` writes to the .svg file of the same name
 * (released/lighten/robotLightenIcon.ts writes released/lighten/robotLightenIcon.svg).
 *
 * A definition configuring Part Studios from another's tables exports STUDIOS (and EXPORTS) without CONTENTS, and
 * writes no Feature Studio. A definition may also export EXPORTS, a map of file names to their text, for what reads its
 * data outside Onshape (like fasteners/fastenerTables.ts's manifest for FRCDesign); each is written beside it.
 */

import type { Files } from "../util/files.ts";
import { basename, comparePaths, dirname, join, stem } from "../util/path.ts";
import { rstrip } from "../util/text.ts";
import { type Definition, loadDefinition, setDefinitionFiles } from "./definitions.ts";
import { GeometryUnavailable } from "./icons.ts";
import { applyImportVersions, importVersions } from "./state.ts";

export const GENERATED_SUFFIX = ".gen.fs";

// Generated imports note the file they import, so they can be regenerated without the sync state
const ANNOTATED_IMPORT = /import\(path : "([0-9a-f]{24})", version : "([0-9a-f]{24})"\); \/\/ (\S+)/g;

export class GenerateError extends Error {}

export type Resolver = (path: string) => [string, string];

export interface Item {
    /** The item's FeatureScript code. */
    render(): string;
}

/**
 * An import of another Feature Studio in the code folder, e.g. `new Import("core/sketchData.fs")`.
 *
 * Studios are imported by element id. One which isn't synced on this machine (or in Onshape yet) is imported by its
 * path instead, which `fs push` resolves.
 */
export class Import {
    constructor(
        readonly path: string,
        readonly exported = false
    ) {}

    renderWith(resolve: Resolver): string {
        const [elementId, version] = resolve(this.path);
        const prefix = this.exported ? "export " : "";
        return `${prefix}import(path : "${elementId}", version : "${version}"); // ${this.path}\n`;
    }
}

/** An exported constant set to a FeatureScript expression. */
export class Constant {
    constructor(
        readonly name: string,
        readonly expression: string
    ) {}

    render(): string {
        return `export const ${this.name} = ${this.expression};\n`;
    }
}

/** FeatureScript code, as written (e.g. a predicate built from a definition's data). */
export class Code {
    constructor(readonly code: string) {}

    render(): string {
        return rstrip(this.code, "\n") + "\n";
    }
}

/** The code of a Feature Studio holding contents. */
export function render(
    contents: readonly (Item | Import)[],
    version: string,
    sourceName: string,
    resolve: Resolver | null = null
): string {
    const imports = contents.filter((item): item is Import => item instanceof Import);
    if (imports.length && resolve === null) throw new GenerateError(`${sourceName} has imports, which need a resolver.`);
    const header =
        `FeatureScript ${version};\n` +
        `import(path : "onshape/std/common.fs", version : "${version}.0");\n` +
        imports.map((item) => item.renderWith(resolve!)).join("") +
        `\n/* Generated from ${sourceName} by \`fs gen\` -- DO NOT EDIT */\n`;
    const items = contents.filter((item): item is Item => !(item instanceof Import)).map((item) => item.render());
    return [header, ...items].join("\n");
}

export interface Generated {
    source: string;
    output: string;
    code: string;
    changed: boolean;
    /** Why it wasn't generated (an icon, with no geometry engine), leaving the output as it is. */
    skipped?: string;
}

/** Whether a `.ts` file in the code folder is a definition (not a test or a declaration file). */
export function isDefinition(path: string): boolean {
    return path.endsWith(".ts") && !path.endsWith(".test.ts") && !path.endsWith(".d.ts");
}

/**
 * Renders every definition in codeDir. Doesn't write anything.
 *
 * @param defaultVersion The FeatureScript version of new outputs. Existing outputs keep theirs (`fs update-std`
 *     changes it).
 * @param synced The (element id, microversion) of each studio in Onshape, by path in the code folder, used to resolve
 *     Imports.
 */
export async function generate(
    files: Files,
    codeDir: string,
    defaultVersion: string | null,
    synced: Record<string, [string, string]> | null = null
): Promise<Generated[]> {
    setDefinitionFiles(files);
    const results: Generated[] = [];
    const sources = files.walk(codeDir, ".ts").filter(isDefinition).sort(comparePaths);
    for (const source of sources) {
        const definition = await loadDefinition(source, files.stat(source)?.key);
        if ("ICON" in definition) {
            const output = source.slice(0, -".ts".length) + ".svg";
            const icon = definition.ICON as { render(): string } | (() => { render(): string });
            const old = readIfFile(files, output);
            let code: string;
            try {
                code = (typeof icon === "function" ? icon() : icon).render();
            } catch (error) {
                if (!(error instanceof GeometryUnavailable)) throw error;
                results.push({ source, output, code: old ?? "", changed: false, skipped: error.message });
                continue;
            }
            results.push({ source, output, code, changed: code !== old });
            continue;
        }
        const contents = definition.CONTENTS as (Item | Import)[] | undefined;
        if (contents === undefined && !("STUDIOS" in definition)) {
            throw new GenerateError(`${source} doesn't define CONTENTS, STUDIOS, or ICON.`);
        }
        if (contents !== undefined) results.push(featureStudio(files, source, contents, defaultVersion, synced ?? {}));
        for (const [name, text] of exportsOf(definition)) {
            const exported = join(dirname(source), name);
            if (exported.endsWith(".fs")) {
                throw new GenerateError(`${basename(source)} exports ${name}, a Feature Studio: put it in CONTENTS.`);
            }
            results.push({ source, output: exported, code: text, changed: text !== readIfFile(files, exported) });
        }
    }
    return results;
}

function exportsOf(definition: Definition): [string, string][] {
    const exports = definition.EXPORTS as Record<string, string> | Map<string, string> | undefined;
    if (exports === undefined) return [];
    return exports instanceof Map ? [...exports] : Object.entries(exports);
}

/** A file's text with its line endings read as `\n` (as Python's `read_text` reads them: git may check out `\r\n`). */
function readIfFile(files: Files, path: string): string | null {
    return files.stat(path)?.isFile ? files.readText(path).replace(/\r\n?/g, "\n") : null;
}

function featureStudio(
    files: Files,
    source: string,
    contents: (Item | Import)[],
    defaultVersion: string | null,
    synced: Record<string, [string, string]>
): Generated {
    const output = join(dirname(source), stem(source) + GENERATED_SUFFIX);
    const old = readIfFile(files, output);
    const version = (old ? fileVersion(old) : null) ?? defaultVersion;
    if (version === null) {
        throw new GenerateError(
            `Can't tell which FeatureScript version ${basename(output)} should use; run \`fs pull-std\` first.`
        );
    }
    let code = render(contents, version, basename(source), resolver(files, source, old, synced));
    // Onshape manages the versions of imports, so keep its
    if (old) code = applyImportVersions(code, importVersions(old));
    return { source, output, code, changed: code !== old };
}

function resolver(files: Files, source: string, old: string | null, synced: Record<string, [string, string]>): Resolver {
    const previous = new Map<string, [string, string]>();
    for (const match of (old ?? "").matchAll(ANNOTATED_IMPORT)) previous.set(match[3]!, [match[1]!, match[2]!]);
    return (path) => {
        if (Object.hasOwn(synced, path)) return synced[path]!;
        const found = previous.get(path);
        if (found) return found;
        if (!files.stat(join(dirname(source), path))?.isFile && !codeDirHas(files, source, path)) {
            throw new GenerateError(`${basename(source)} imports ${path}, which doesn't exist.`);
        }
        // By path, which `fs push` resolves
        return [path, ""];
    };
}

/**
 * Whether a folder containing source (e.g. the code folder) has the file at path, or the definition generating it (a
 * `.gen.fs` file a run writes, which another definition's output may import before it's written).
 */
function codeDirHas(files: Files, source: string, path: string): boolean {
    const candidates = [path];
    if (path.endsWith(GENERATED_SUFFIX)) candidates.push(path.slice(0, -GENERATED_SUFFIX.length) + ".ts");
    let folder = dirname(source);
    for (;;) {
        if (candidates.some((candidate) => files.stat(join(folder, candidate))?.isFile)) return true;
        const parent = dirname(folder);
        if (parent === folder) return false;
        folder = parent;
    }
}

function fileVersion(code: string): string | null {
    return /^\s*FeatureScript\s+(\d+)\s*;/.exec(code)?.[1] ?? null;
}
