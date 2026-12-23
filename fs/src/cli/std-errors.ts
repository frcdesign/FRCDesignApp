/**
 * Std's errors, with their messages: `ErrorStringEnum`'s values, from `std/errorstringenum.gen.fs`, where each value's
 * English message is the comment above it.
 *
 * `npx tsx fs/src/cli/std-errors.ts WORD...` lists the errors whose message or name has every word (any case), to find
 * the std error closest to one of ours (see docs/featurescripts/featurescript-style.md's "Model errors on std's").
 */

import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

import { parseStdErrors } from "./parse-std-errors.ts";

export const ENUM_FILE = fileURLToPath(new URL("../../std/errorstringenum.gen.fs", import.meta.url));

/** Each std error's name, and its message. */
export function stdErrors(source: string | null = null): Map<string, string> {
    return parseStdErrors(source ?? readFileSync(ENUM_FILE, "utf-8"));
}

/** The errors whose message or name has every one of `words`, ignoring case. */
export function search(words: string[], errors: Map<string, string> | null = null): [string, string][] {
    errors ??= stdErrors();
    const lowered = words.map((word) => word.toLowerCase());
    return [...errors].filter(([name, message]) => lowered.every((word) => `${name} ${message}`.toLowerCase().includes(word)));
}

export function main(argv: string[]): number {
    for (const [name, message] of search(argv)) console.log(`${name}: ${message}`);
    return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main(process.argv.slice(2)));
