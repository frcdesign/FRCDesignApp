/** `fs gen`: regenerates the .gen.fs files, icons and exports from their definitions, and strings files (no API calls). */

import type { Files } from "../util/files.ts";
import { join, relative } from "../util/path.ts";
import type { Config } from "./config.ts";
import { GenerateError, generate } from "./gen.ts";
import { stringsFiles } from "./strings.ts";

export interface GenOptions {
    files: Files;
    config: Config;
    dryRun?: boolean;
    /** Writes a generated file (exactly its text: `\n` line endings on every platform), or a PNG's bytes. */
    write: (path: string, code: string | Uint8Array) => void;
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
        generated = await generate(files, config.codeDir, stdNumber(files, config.stdDir));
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
            write(result.output, result.png ?? result.code);
            print(`Updated ${show(result.output)}`);
        }
    }
    // Once the .gen.fs files they read are written
    const project = config.project(files);
    const strings = stringsFiles(project, project.modules());
    for (const { path, text } of strings.filter((each) => each.changed)) {
        if (dryRun) print(`Would update ${show(path)}`);
        else {
            write(path, text);
            print(`Updated ${show(path)}`);
        }
    }
    if (!generated.length && !strings.length) print("No definitions found.");
    else if (!changed.length && !strings.some((each) => each.changed)) print("Every generated file is up to date.");
    else if (!dryRun && changed.length) print("Run `fs push` to push them.");
    return 0;
}
