/** File system helpers for the CLI's Node-only modules, with posix-style string paths. */

import * as fs from "node:fs";
import * as nodePath from "node:path";
import { comparePaths, normalize, relative, toPosix } from "./path.ts";

export function isFile(path: string): boolean {
    try {
        return fs.statSync(path).isFile();
    } catch {
        return false;
    }
}

export function isDir(path: string): boolean {
    try {
        return fs.statSync(path).isDirectory();
    } catch {
        return false;
    }
}

export function exists(path: string): boolean {
    return fs.existsSync(path);
}

/** A file's text, byte for byte (no newline translation), as Python's `open(newline="")` reads it. */
export function readText(path: string): string {
    return new TextDecoder("utf-8").decode(fs.readFileSync(path));
}

export function readBytes(path: string): Uint8Array {
    return new Uint8Array(fs.readFileSync(path));
}

/** Writes text as is (Python's `write_text(newline="")`). */
export function writeText(path: string, text: string): void {
    fs.writeFileSync(path, text, "utf-8");
}

export function writeBytes(path: string, data: Uint8Array): void {
    fs.writeFileSync(path, data);
}

export function mkdirs(path: string): void {
    fs.mkdirSync(path, { recursive: true });
}

export function unlink(path: string): void {
    fs.unlinkSync(path);
}

/** An absolute path with symlinks followed, as pathlib's `resolve()`. */
export function resolve(path: string): string {
    const absolute = toPosix(nodePath.resolve(path));
    try {
        return toPosix(fs.realpathSync.native(absolute));
    } catch {
        const parent = nodePath.posix.dirname(absolute);
        if (parent === absolute) return absolute;
        return resolve(parent).replace(/\/$/, "") + "/" + nodePath.posix.basename(absolute);
    }
}

export function cwd(): string {
    return toPosix(process.cwd());
}

/** Every file under `dir` whose name `accept`s, sorted as Python sorts paths. */
export function rglob(dir: string, accept: (name: string) => boolean): string[] {
    const found: string[] = [];
    const visit = (current: string): void => {
        let entries: fs.Dirent[];
        try {
            entries = fs.readdirSync(current, { withFileTypes: true });
        } catch {
            return;
        }
        for (const entry of entries) {
            const path = `${current}/${entry.name}`;
            if (entry.isDirectory()) visit(path);
            else if (accept(entry.name) && isFile(path)) found.push(path);
        }
    };
    visit(normalize(dir));
    return found.sort(comparePaths);
}

/** The path relative to the working directory, with forward slashes, as `fs` prints paths. */
export function displayPath(path: string): string {
    // Both resolved, as the project's paths are
    const absolute = resolve(path);
    const here = resolve(process.cwd());
    if (/^[A-Za-z]:/.test(absolute) && absolute.slice(0, 2).toLowerCase() !== here.slice(0, 2).toLowerCase()) return toPosix(path);
    return relative(here, absolute) || ".";
}

/** `items` mapped by `work`, at most `limit` at once, in order (as a thread pool's `map`). */
export async function mapLimit<T, R>(items: readonly T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
    const results: R[] = new Array(items.length);
    let next = 0;
    const run = async (): Promise<void> => {
        while (next < items.length) {
            const index = next++;
            results[index] = await work(items[index]!);
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
    return results;
}
