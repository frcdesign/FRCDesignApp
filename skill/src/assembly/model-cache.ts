import { createHash } from "node:crypto";
import {
    mkdirSync,
    readdirSync,
    readFileSync,
    renameSync,
    rmSync,
    statSync,
    writeFileSync
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { deserialize, serialize } from "node:v8";
import type { KeptPart, KeptParts } from "./load.ts";

/** How much it keeps before the parts made longest ago go. */
const MOST_BYTES = 2e9;

/**
 * Parts built before, kept on this computer, as building them is most of what a check takes. Any of it can be lost: what
 * can't be read or written is only built again.
 */
export class ModelCache implements KeptParts {
    /** `made` is what makes parts what they are: another plugin builds them again. */
    static in(
        folder: string,
        made: string,
        mostBytes = MOST_BYTES
    ): ModelCache {
        const own = join(folder, hashed(made));
        quietly(() => {
            mkdirSync(own, { recursive: true });
            for (const other of readdirSync(folder)) {
                const path = join(folder, other);
                if (path !== own) rmSync(path, { recursive: true });
            }
            prune(own, mostBytes);
        });
        return new ModelCache(own);
    }

    private constructor(private readonly folder: string) {}

    get(key: string): KeptPart | undefined {
        return quietly(
            () => deserialize(readFileSync(this.fileOf(key))) as KeptPart
        );
    }

    set(key: string, kept: KeptPart): void {
        quietly(() => {
            const file = this.fileOf(key);
            // Another check may be reading it
            const part = `${file}.${process.pid}`;
            writeFileSync(part, serialize(kept));
            renameSync(part, file);
        });
    }

    private fileOf(key: string): string {
        return join(this.folder, hashed(key));
    }
}

/** Where this computer keeps what programs can lose. */
export function cacheFolder(): string {
    const { env, platform } = process;
    const own =
        platform === "win32"
            ? env.LOCALAPPDATA
            : platform === "darwin"
              ? join(homedir(), "Library", "Caches")
              : env.XDG_CACHE_HOME;
    return join(own ?? join(homedir(), ".cache"), "frcdesign", "parts");
}

function prune(folder: string, mostBytes: number): void {
    const files = readdirSync(folder)
        .map((name) => join(folder, name))
        .map((path) => ({ path, ...sizeAndTime(path) }))
        .sort((a, b) => b.at - a.at);
    let bytes = 0;
    const whole = files.reduce((sum, { size }) => sum + size, 0);
    if (whole <= mostBytes) return;
    for (const { path, size } of files) {
        bytes += size;
        if (bytes > mostBytes / 2) rmSync(path);
    }
}

function sizeAndTime(path: string): { size: number; at: number } {
    const { size, mtimeMs } = statSync(path);
    return { size, at: mtimeMs };
}

function hashed(text: string): string {
    return createHash("sha256").update(text).digest("hex").slice(0, 32);
}

function quietly<T>(run: () => T): T | undefined {
    try {
        return run();
    } catch {
        return undefined;
    }
}
