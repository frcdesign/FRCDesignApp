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
import type { Model } from "./load.ts";

/** How many parts it keeps before the ones made longest ago go. */
const MOST = 4000;

/**
 * Parts built before, kept on this computer, as building them is most of what a check takes. Any of it can be lost: what
 * can't be read or written is only built again.
 */
export class ModelCache {
    /** `made` is what makes parts what they are: another plugin builds them again. */
    static in(folder: string, made: string): ModelCache {
        const own = join(folder, hashed(made));
        quietly(() => {
            mkdirSync(own, { recursive: true });
            for (const other of readdirSync(folder)) {
                const path = join(folder, other);
                if (path !== own) rmSync(path, { recursive: true });
            }
            prune(own);
        });
        return new ModelCache(own);
    }

    private constructor(private readonly folder: string) {}

    get(key: string): Model | undefined {
        return quietly(
            () => deserialize(readFileSync(this.fileOf(key))) as Model
        );
    }

    set(key: string, model: Model): void {
        quietly(() => {
            const file = this.fileOf(key);
            // Another check may be reading it
            const part = `${file}.${process.pid}`;
            writeFileSync(part, serialize(model));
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

function prune(folder: string): void {
    const files = readdirSync(folder);
    if (files.length <= MOST) return;
    files
        .map((name) => join(folder, name))
        .map((path) => ({ path, at: statSync(path).mtimeMs }))
        .sort((a, b) => a.at - b.at)
        .slice(0, files.length - MOST / 2)
        .forEach(({ path }) => rmSync(path));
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
