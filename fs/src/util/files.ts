/**
 * The file access the analysis needs. Node's implementation is in `node-files.ts`; the Worker and
 * the browser give the files they have to `MemoryFiles`.
 */

import { pngOf } from "./png.ts";
import { comparePaths, isInside, normalize } from "./path.ts";

export interface FileStat {
    /** Changes whenever the file does: its mtime and size, or a version number */
    key: string;
    isFile: boolean;
    isDirectory: boolean;
}

export interface Files {
    /** An absolute, normalized path (symlinks followed where the platform has them). */
    resolve(path: string): string;
    stat(path: string): FileStat | null;
    readText(path: string): string;
    /** A PNG's bytes. */
    readPng(path: string): Uint8Array;
    /** Every file under `dir` (recursively) whose name ends with `suffix`, as absolute paths. */
    walk(dir: string, suffix: string): string[];
}

/** Files held in memory, by absolute path: a PNG as its data URL. */
export class MemoryFiles implements Files {
    private files = new Map<string, { text: string; version: number }>();
    private version = 0;
    readonly cwd: string;

    constructor(files: Record<string, string> = {}, cwd = "/") {
        this.cwd = normalize(cwd);
        for (const [path, text] of Object.entries(files)) this.write(path, text);
    }

    write(path: string, text: string): void {
        this.files.set(this.resolve(path), { text, version: ++this.version });
    }

    delete(path: string): void {
        this.files.delete(this.resolve(path));
    }

    resolve(path: string): string {
        const normalized = normalize(path);
        if (/^([A-Za-z]:)?\//.test(normalized)) return normalized;
        return normalize(`${this.cwd}/${normalized}`);
    }

    stat(path: string): FileStat | null {
        const resolved = this.resolve(path);
        const file = this.files.get(resolved);
        if (file) return { key: String(file.version), isFile: true, isDirectory: false };
        for (const other of this.files.keys()) {
            if (isInside(resolved, other)) return { key: "dir", isFile: false, isDirectory: true };
        }
        return null;
    }

    readText(path: string): string {
        const file = this.files.get(this.resolve(path));
        if (!file) throw new Error(`No such file: ${path}`);
        return file.text;
    }

    readPng(path: string): Uint8Array {
        return pngOf(this.readText(path));
    }

    walk(dir: string, suffix: string): string[] {
        const resolved = this.resolve(dir);
        return [...this.files.keys()]
            .filter((path) => isInside(resolved, path) && path.endsWith(suffix))
            .sort(comparePaths);
    }
}
