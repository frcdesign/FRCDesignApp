/** What the fs CLI's tests share: a temporary repo to run in, and its output captured. */

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { format } from "node:util";
import { vi } from "vitest";

/** Everything `fs` prints, to stdout and stderr, since it was last read (as pytest's `capsys`). */
export class Captured {
    private out = "";
    private err = "";

    constructor() {
        vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => void (this.out += format(...args) + "\n"));
        vi.spyOn(console, "info").mockImplementation((...args: unknown[]) => void (this.out += format(...args) + "\n"));
        vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void (this.err += format(...args) + "\n"));
        vi.spyOn(console, "warn").mockImplementation((...args: unknown[]) => void (this.err += format(...args) + "\n"));
        vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => {
            this.out += String(chunk);
            return true;
        });
        vi.spyOn(process.stderr, "write").mockImplementation((chunk: string | Uint8Array) => {
            this.err += String(chunk);
            return true;
        });
    }

    readouterr(): { out: string; err: string } {
        const result = { out: this.out, err: this.err };
        this.out = "";
        this.err = "";
        return result;
    }
}

/** A new, empty folder (resolved, as fs resolves paths), made the working directory. */
export function tempRepo(prefix = "fs-repo-"): string {
    const directory = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), prefix))).replace(/\\/g, "/");
    process.chdir(directory);
    return directory;
}

/** Writes a file (making its folder), with `\n` line endings as written. */
export function writeFile(file: string, text: string | Uint8Array): void {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

export function readFile(file: string): string {
    return fs.readFileSync(file, "utf-8");
}
