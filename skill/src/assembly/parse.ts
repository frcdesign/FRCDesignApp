import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { type AssemblyFile, parseSized, type SizedFile } from "./file.ts";

/** An assembly file with every formula worked out, and what each used, with other files' sizes read from disk. */
export function parseWithSizes(text: string, path: string): SizedFile {
    return parseSized(text, path, (from, file) => {
        const other = resolve(dirname(from), file);
        return { path: other, text: readFileSync(other, "utf-8") };
    });
}

export function parseAssembly(text: string, path: string): AssemblyFile {
    return parseWithSizes(text, path).file;
}
