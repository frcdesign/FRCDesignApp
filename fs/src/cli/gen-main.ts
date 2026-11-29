/** `fs gen`: regenerates the .gen.fs files, icons and exports from their definitions (no API calls). */

import type { Files } from "../util/files.ts";
import { join, relative } from "../util/path.ts";
import type { Config } from "./config.ts";
import { GenerateError, generate } from "./gen.ts";

export interface GenOptions {
    files: Files;
    config: Config;
    /** The (element id, microversion) of each studio synced on this machine, by path in the code folder. */
    synced?: Record<string, [string, string]>;
    dryRun?: boolean;
    /** Writes a generated file (exactly its text: `\n` line endings on every platform). */
    write: (path: string, text: string) => void;
    print?: (line: string) => void;
    /** Prints an error, to stderr. */
    error?: (line: string) => void;
    /** Where paths are shown relative to; the repo root by default. */
    cwd?: string;
}

/** The FeatureScript version of std in `stdDir` (its std.json's `version` less `.0`), or null before `fs pull-std`. */
export function stdNumber(files: Files, stdDir: string): string | null {
    const path = join(stdDir, "std.json");
    if (!files.stat(path)?.isFile) return null;
    const version = (JSON.parse(files.readText(path)) as { version?: string | null }).version;
    return version ? version.replace(/\.0$/, "") : null;
}

/** Runs `fs gen`; answers its exit code (2 when a definition can't be generated). */
export async function runGen(options: GenOptions): Promise<number> {
    const { files, config, dryRun = false, write } = options;
    const print = options.print ?? ((line: string) => console.log(line));
    const error = options.error ?? ((line: string) => console.error(line));
    const show = (path: string): string => relative(options.cwd ?? config.root, path);
    let generated;
    try {
        generated = await generate(files, config.codeDir, stdNumber(files, config.stdDir), options.synced ?? {});
    } catch (caught) {
        if (caught instanceof GenerateError) {
            error(`error: ${caught.message}`);
            return 2;
        }
        throw caught;
    }
    for (const result of generated) {
        if (result.skipped) print(`Skipped ${show(result.output)}: ${result.skipped}`);
    }
    const changed = generated.filter((result) => result.changed);
    for (const result of changed) {
        if (dryRun) print(`Would update ${show(result.output)}`);
        else {
            write(result.output, result.code);
            print(`Updated ${show(result.output)}`);
        }
    }
    if (!generated.length) print("No definitions found.");
    else if (!changed.length) print("Every generated file is up to date.");
    else if (!dryRun) print("Run `fs push` to push them.");
    return 0;
}
