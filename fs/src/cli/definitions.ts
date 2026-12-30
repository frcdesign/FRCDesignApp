/**
 * Loading definitions: the `.ts` modules in the code folder that `fs gen` (gen.ts) renders, and part sets configure
 * Part Studios from. A definition reads what it's made from (vendor snapshots, STEP files, where its studios were
 * released) through `definitionFiles()`, so whoever loads it decides where files come from.
 */

import type { FileStat, Files } from "../util/files.ts";
import { normalize } from "../util/path.ts";

/** A definition module's exports: CONTENTS, STUDIOS, EXPORTS, ICON, and whatever else it defines. */
export type Definition = Record<string, unknown>;

let files: Files | null = null;

/** Sets the files definitions read, before they're loaded (a module reads its files once, when first loaded). */
export function setDefinitionFiles(value: Files): void {
    files = value;
}

/** The files definitions read: those set, else Node's file system. */
export function definitionFiles(): Files {
    files ??= processFiles();
    return files;
}

/** The posix path of a module, from its `import.meta.url`. */
export function modulePath(url: string): string {
    const parsed = new URL(url);
    let path = decodeURIComponent(parsed.pathname);
    if (/^\/[A-Za-z]:\//.test(path)) path = path.slice(1);
    return normalize(path);
}

/** The command line arguments after the script, when the module at `url` is the script Node runs; else null. */
export function scriptArguments(url: string): string[] | null {
    const argv = (globalThis as { process?: { argv?: string[] } }).process?.argv;
    if (!argv?.[1]) return null;
    const script = normalize(argv[1]);
    const path = modulePath(url);
    const same = script === path || script.toLowerCase() === path.toLowerCase();
    return same ? argv.slice(2) : null;
}

/** A file url for a posix path (`C:/x/y.ts` or `/x/y.ts`). */
export function fileUrl(path: string): string {
    const absolute = path.startsWith("/") ? path : `/${path}`;
    return "file://" + encodeURI(absolute).replaceAll("?", "%3F").replaceAll("#", "%23");
}

/**
 * Loads a definition module. `version` (like the file's stat key) makes a changed file load again, as `runpy` reran
 * the Python each time; modules it imports stay cached.
 */
export async function loadDefinition(path: string, version?: string): Promise<Definition> {
    const url = fileUrl(path) + (version ? `?v=${encodeURIComponent(version)}` : "");
    return { ...((await import(/* @vite-ignore */ url)) as Definition) };
}

interface NodeFs {
    statSync(path: string, options: { bigint: true; throwIfNoEntry: false }):
        | { mtimeNs: bigint; size: bigint; isFile(): boolean; isDirectory(): boolean }
        | undefined;
    readFileSync(path: string): Uint8Array;
    readdirSync(path: string, options: { recursive: true }): string[];
}

/** Files on Node's file system, without importing `node:*` statically, so this module loads anywhere. */
function processFiles(): Files {
    const getBuiltinModule = (globalThis as { process?: { getBuiltinModule?: (name: string) => unknown } }).process
        ?.getBuiltinModule;
    if (!getBuiltinModule) throw new Error("Definitions need their files: call setDefinitionFiles first.");
    const fs = getBuiltinModule("node:fs") as NodeFs;
    return {
        resolve: (path) => normalize(path),
        stat(path): FileStat | null {
            const stat = fs.statSync(path, { bigint: true, throwIfNoEntry: false });
            if (!stat) return null;
            return { key: `${stat.mtimeNs}:${stat.size}`, isFile: stat.isFile(), isDirectory: stat.isDirectory() };
        },
        readText: (path) => new TextDecoder().decode(fs.readFileSync(path)),
        readPng: (path) => fs.readFileSync(path),
        walk: (dir, suffix) =>
            fs
                .readdirSync(dir, { recursive: true })
                .filter((name) => name.endsWith(suffix))
                .map((name) => normalize(`${dir}/${name}`))
    };
}
