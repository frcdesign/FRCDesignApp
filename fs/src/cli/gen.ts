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
 * data outside Onshape (like fasteners/fastenerTables.ts's manifest for FRCDesign), or to what draws a PNG's bytes (a decal's
 * image, from decal-art.ts); each is written beside it.
 */

import type { Files } from "../util/files.ts";
import { basename, comparePaths, dirname, join, stem } from "../util/path.ts";
import { rstrip } from "../util/text.ts";
import { configuredStudios } from "./configured-studios.ts";
import { type Definition, loadDefinition, setDefinitionFiles } from "./definitions.ts";
import { GeometryUnavailable } from "./icons.ts";
import { showsFunctions, Table } from "./tables.ts";

export const GENERATED_SUFFIX = ".gen.fs";

export class GenerateError extends Error {}

/** Checks that an imported path exists, answering the path to import. */
export type Resolver = (path: string) => string;

export interface Item {
    /** The item's FeatureScript code. */
    render(): string;
}

/**
 * An import of another Feature Studio in the code folder, e.g. `new Import("core/sketchData.fs")`. It's written as an
 * import by path, as every import is in git; `fs push` resolves it.
 */
export class Import {
    constructor(
        readonly path: string,
        readonly exported = false,
        /** Imported into this namespace, as an image tab is for its `BLOB_DATA`. */
        readonly namespace?: string
    ) {}

    renderWith(resolve: Resolver): string {
        const prefix = (this.exported ? "export " : "") + (this.namespace === undefined ? "" : `${this.namespace}::`);
        return `${prefix}import(path : "${resolve(this.path)}", version : "");\n`;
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
    const tables = contents.filter((item): item is Table => item instanceof Table);
    return [header, ...items, ...showsFunctions(tables)].join("\n");
}

export interface Generated {
    source: string;
    output: string;
    code: string;
    /** Its bytes instead, for an image. */
    png?: Uint8Array;
    changed: boolean;
    /** Why it wasn't generated (an icon, with no geometry engine), leaving the output as it is. */
    skipped?: string;
}

/** Whether a `.ts` file in the code folder is a definition (not a test, a declaration file, or a module in a `lib/` folder). */
export function isDefinition(path: string): boolean {
    return path.endsWith(".ts") && !path.endsWith(".test.ts") && !path.endsWith(".d.ts") && !/(^|\/)lib\//.test(path);
}

/**
 * Renders every definition in codeDir. Doesn't write anything.
 *
 * @param defaultVersion The FeatureScript version of new outputs. Existing outputs keep theirs (`fs update-std`
 *     changes it).
 */
export async function generate(files: Files, codeDir: string, defaultVersion: string | null): Promise<Generated[]> {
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
        checkGeneric(source, definition);
        if (contents !== undefined) results.push(featureStudio(files, source, contents, defaultVersion, exportsOf(definition).map(([name]) => name)));
        for (const [name, made] of exportsOf(definition)) {
            const text = typeof made === "string" ? made : made();
            const exported = join(dirname(source), name);
            if (exported.endsWith(".fs")) {
                throw new GenerateError(`${basename(source)} exports ${name}, a Feature Studio: put it in CONTENTS.`);
            }
            const code = typeof text === "string" ? { code: text } : { code: "", png: text };
            results.push({ source, output: exported, ...code, changed: !isSaved(files, exported, text) });
        }
    }
    return results;
}

const MOST_GAPS_SHOWN = 20;

/** Refuses a definition whose Generic vendor doesn't make everything its others do. */
function checkGeneric(source: string, definition: Definition): void {
    const problems = configuredStudios(definition).flatMap((studio) => studio.genericProblems());
    if (!problems.length) return;
    const more = problems.length - MOST_GAPS_SHOWN;
    throw new GenerateError(
        [
            `${basename(source)}: Generic must offer everything any vendor makes.`,
            ...problems.slice(0, MOST_GAPS_SHOWN),
            ...(more > 0 ? [`and ${more} more`] : [])
        ].join("\n  ")
    );
}

/** A file's text, or what draws its image. */
type Exported = string | (() => Uint8Array);

function exportsOf(definition: Definition): [string, Exported][] {
    const exports = definition.EXPORTS as Record<string, Exported> | Map<string, Exported> | undefined;
    if (exports === undefined) return [];
    return exports instanceof Map ? [...exports] : Object.entries(exports);
}

function isSaved(files: Files, path: string, code: string | Uint8Array): boolean {
    if (typeof code === "string") return code === readIfFile(files, path);
    if (!files.stat(path)?.isFile) return false;
    const saved = files.readPng(path);
    return saved.length === code.length && saved.every((byte, i) => byte === code[i]);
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
    exported: string[]
): Generated {
    const output = join(dirname(source), stem(source) + GENERATED_SUFFIX);
    const old = readIfFile(files, output);
    const version = (old ? fileVersion(old) : null) ?? defaultVersion;
    if (version === null) {
        throw new GenerateError(
            `Can't tell which FeatureScript version ${basename(output)} should use; run \`fs pull-std\` first.`
        );
    }
    const code = render(contents, version, basename(source), resolver(files, source, exported));
    return { source, output, code, changed: code !== old };
}

function resolver(files: Files, source: string, exported: string[]): Resolver {
    return (path) => {
        // An image it draws itself is written after
        if (!exported.includes(basename(path)) && !files.stat(join(dirname(source), path))?.isFile && !codeDirHas(files, source, path)) {
            throw new GenerateError(`${basename(source)} imports ${path}, which doesn't exist.`);
        }
        return path;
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
