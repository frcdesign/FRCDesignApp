/**
 * Bookkeeping about the Feature Studios in the backend document.
 *
 * Which file each Feature Studio is synced with lives in fs-studios.json, which is checked in, so every clone can turn
 * Onshape's imports by element id into the imports by path git holds. It also lists the studios which are released
 * (see `loadReleased`), and which file each image tab (see images.ts) is synced with.
 *
 * .fs-cache.json, which is not checked in, caches each tab's content hash and push record (see push-record.ts) at a
 * microversion, so a tab is downloaded only when its microversion changed. It decides nothing: losing it costs only
 * calls.
 */

import { createHash } from "node:crypto";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "../util/path.ts";
import { isFile, readText, resolve, writeText } from "../util/node-io.ts";
import { jsonDumps } from "../util/text.ts";
import type { PushRecord } from "./push-record.ts";

export const STATE_VERSION = 6;
export const STUDIOS_VERSION = 1;

// An import of another tab in the same document: import(path : "<element id>", version : "<id>")
const SAME_DOCUMENT_IMPORT = /(\bimport\s*\(\s*path\s*:\s*"([0-9a-f]{24})"\s*,\s*version\s*:\s*")([0-9a-f]{24})(")/g;

/** Maps the element ids of same-document imports to their versions. */
export function importVersions(code: string): Map<string, string> {
    const versions = new Map<string, string>();
    for (const match of code.matchAll(SAME_DOCUMENT_IMPORT)) versions.set(match[2]!, match[3]!);
    return versions;
}

/** Replaces the versions of same-document imports with those in versions. */
export function applyImportVersions(code: string, versions: Map<string, string>): string {
    return code.replace(SAME_DOCUMENT_IMPORT, (_, start: string, id: string, version: string, end: string) => {
        return start + (versions.get(id) ?? version) + end;
    });
}

// An import of another studio or an image by its path in the code folder, e.g.
// `import(path : "core/utils.fs", version : "");`, as git holds them. `fs push` resolves them to element ids
const PATH_IMPORT = /(\bimport\s*\(\s*path\s*:\s*")((?!onshape\/)[^"]+\.(?:fs|svg|png))("\s*,\s*version\s*:\s*")([^"]*)(")/g;

/** The code folder paths imported by path, which `fs push` resolves to element ids. */
export function pathImports(code: string): string[] {
    return [...code.matchAll(PATH_IMPORT)].map((match) => match[2]!);
}

/** Replaces imports by path with imports by element id, given the (element id, version) of each imported path. */
export function resolvePathImports(code: string, targets: Map<string, [string, string]>): string {
    return code.replace(PATH_IMPORT, (_, start: string, path: string, middle: string, __: string, end: string) => {
        const target = targets.get(path);
        if (target === undefined) throw new Error(`KeyError: ${path}`);
        return start + target[0] + middle + target[1] + end;
    });
}

/**
 * Rewrites same-document imports of the tabs in paths (element id -> file in the code folder) as imports by path,
 * with no version. Imports of other tabs stay as they are.
 */
export function toPathImports(code: string, paths: ReadonlyMap<string, string>): string {
    return code.replace(SAME_DOCUMENT_IMPORT, (whole: string, _start: string, id: string) => {
        const file = paths.get(id);
        return file === undefined ? whole : `import(path : "${file}", version : ""`;
    });
}

/** The number of same-document imports by element id in code. */
export function countIdImports(code: string): number {
    return [...code.matchAll(SAME_DOCUMENT_IMPORT)].length;
}

/** Replaces same-document imports of element ids in targets with imports of their (element id, version). */
export function retargetImports(code: string, targets: Map<string, [string, string]>): string {
    return code.replace(SAME_DOCUMENT_IMPORT, (whole: string, start: string, id: string, _: string, end: string) => {
        const target = targets.get(id);
        return target ? start.replaceAll(id, target[0]) + target[1] + end : whole;
    });
}

/**
 * Hashes Feature Studio contents for comparison. Imports of the tabs in paths (element id -> file) count as imports
 * of their files, so Onshape's copy and git's compare equal. Line endings and import versions are ignored: Onshape
 * manages those versions itself, so a difference in them alone isn't an edit to either side.
 */
export function contentHash(code: string, paths: ReadonlyMap<string, string> = new Map()): string {
    const normalized = toPathImports(code.replaceAll("\r\n", "\n"), paths)
        .replace(SAME_DOCUMENT_IMPORT, "$1$4")
        .replace(PATH_IMPORT, "$1$2$3$5");
    return createHash("sha256").update(normalized, "utf-8").digest("hex");
}

/** A synced Feature Studio (or image). */
export class StudioState {
    constructor(
        /** The path of the local file, relative to the code folder (using /). */
        public file: string,
        /** The content hash of Onshape's copy at microversionId, without its push record; "" if not cached. */
        public hash = "",
        /** The element microversion hash and record are of, or "". */
        public microversionId = "",
        /** Onshape's copy's push record at microversionId; always null for images. */
        public record: PushRecord | null = null
    ) {}
}

type Json = Record<string, any>;

export class State {
    constructor(
        public path: string,
        public studiosPath: string,
        /** element id -> state */
        public studios: Map<string, StudioState>,
        /** The element ids of released studios (see `loadReleased`) */
        public released: Set<string> = new Set(),
        /** element id -> state, for image tabs; their hashes are of their bytes (see `imageHash`) */
        public images: Map<string, StudioState> = new Map()
    ) {}

    static load(path: string, studiosPath: string): State {
        const files = loadStudioFiles(studiosPath);
        let synced = readJson(path);
        if (synced.version !== STATE_VERSION) synced = {};
        const states = (files: Map<string, string>, key: string): Map<string, StudioState> => {
            const result = new Map<string, StudioState>();
            const section = isObject(synced[key]) ? synced[key] : {};
            for (const [elementId, file] of files) {
                const entry = isObject(section[elementId]) ? section[elementId] : {};
                const record = isObject(entry.record) ? (entry.record as PushRecord) : null;
                result.set(elementId, new StudioState(file, entry.hash ?? "", entry.microversion_id ?? "", record));
            }
            return result;
        };
        return new State(
            path,
            studiosPath,
            states(files, "studios"),
            loadReleased(studiosPath),
            states(loadImageFiles(studiosPath), "images")
        );
    }

    save(): void {
        const studios = [...this.studios].sort(byKey);
        const images = [...this.images].sort(byKey);
        saveStudioFiles(
            this.studiosPath,
            new Map(studios.map(([elementId, studio]) => [elementId, studio.file])),
            this.released,
            new Map(images.map(([elementId, image]) => [elementId, image.file]))
        );
        const synced = (entries: [string, StudioState][]): Json =>
            Object.fromEntries(
                entries
                    .filter(([, entry]) => entry.hash || entry.microversionId)
                    .map(([elementId, entry]) => [
                        elementId,
                        {
                            hash: entry.hash,
                            microversion_id: entry.microversionId,
                            ...(entry.record ? { record: entry.record } : {})
                        }
                    ])
            );
        const data: Json = { version: STATE_VERSION, studios: synced(studios) };
        if (images.length) data.images = synced(images);
        writeJson(this.path, data);
    }
}

function byKey<T>(a: [string, T], b: [string, T]): number {
    return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
}

function isObject(value: unknown): value is Json {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Maps element ids to files in the code folder, from fs-studios.json. */
export function loadStudioFiles(studiosPath: string): Map<string, string> {
    return studioFiles(readJson(studiosPath));
}

/** Maps element ids to files in the code folder, from fs-studios.json's contents. */
export function studioFiles(data: Json): Map<string, string> {
    if (data.version !== STUDIOS_VERSION) return new Map();
    return stringEntries(data.studios);
}

function stringEntries(section: unknown): Map<string, string> {
    if (!isObject(section)) return new Map();
    return new Map(Object.entries(section).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

/** Maps the element ids of image tabs to files in the code folder, from fs-studios.json. */
export function loadImageFiles(studiosPath: string): Map<string, string> {
    const data = readJson(studiosPath);
    if (data.version !== STUDIOS_VERSION) return new Map();
    return stringEntries(data.images);
}

/** Hashes an image's bytes for comparison. */
export function imageHash(data: Uint8Array): string {
    return createHash("sha256").update(data).digest("hex");
}

/**
 * The element ids of the released studios, from fs-studios.json.
 *
 * A released studio defines a feature in the frontend document, which re-exports a version of it. Its tab can't be
 * deleted, recreated, or renamed: Part Studios using the feature only update to newer versions of it if it has the
 * same element id, and `fs release` finds its frontend studio by its name. Retire it with `fs deprecate` instead.
 */
export function loadReleased(studiosPath: string): Set<string> {
    const data = readJson(studiosPath);
    if (data.version !== STUDIOS_VERSION || !Array.isArray(data.released)) return new Set();
    return new Set(data.released.filter((elementId: unknown): elementId is string => typeof elementId === "string"));
}

/** Writes fs-studios.json, keeping its released studios and images unless they're given. */
export function saveStudioFiles(
    studiosPath: string,
    files: Map<string, string>,
    released: Set<string> | null = null,
    images: Map<string, string> | null = null
): void {
    released ??= loadReleased(studiosPath);
    images ??= loadImageFiles(studiosPath);
    const data: Json = {
        version: STUDIOS_VERSION,
        studios: Object.fromEntries([...files].sort(byKey)),
        released: [...released].sort()
    };
    if (images.size) data.images = Object.fromEntries([...images].sort(byKey));
    writeJson(studiosPath, data);
}

function readJson(path: string): Json {
    if (!isFile(path)) return {};
    let data: unknown;
    try {
        data = JSON.parse(readText(path));
    } catch {
        console.log(`Warning: ignoring unreadable file ${path}.`);
        return {};
    }
    return isObject(data) ? data : {};
}

function writeJson(path: string, data: Json): void {
    const text = jsonDumps(data, 2) + "\n";
    if (!isFile(path) || readText(path).replaceAll("\r\n", "\n") !== text) writeText(path, text);
}

// Locking

// Locks this process holds, which it releases if it exits holding them
const held = new Set<string>();
process.on("exit", () => {
    for (const marker of held) {
        try {
            fs.unlinkSync(marker);
        } catch {
            // Already gone
        }
    }
});

/**
 * Holds the lock on fs-studios.json and .fs-cache.json (a `.fs.lock` file beside fs-studios.json) while `work` reads
 * and changes them.
 *
 * Commands load the state when they start and save it when they finish, so two at once (from two terminals, or two
 * agents) would each write back what they loaded, losing the other's changes. With the lock, the second waits for
 * the first. The lock is held by creating a file for it in the temporary folder (naming its process), which works
 * alike on Windows and Linux; one left by a process which died is taken over.
 */
export async function stateLock<T>(studiosPath: string, work: () => Promise<T>): Promise<T> {
    const path = join(dirname(studiosPath), ".fs.lock");
    fs.appendFileSync(path, "");
    // Outside the repo, so a commit made while it's held doesn't take it
    const marker = join(tmpdir(), `fs-lock-${createHash("sha256").update(resolve(path)).digest("hex").slice(0, 16)}`);
    if (!tryLock(marker)) {
        console.error("fs: waiting for another fs command (or the editor) to finish...");
        while (!tryLock(marker)) await new Promise((resolve) => setTimeout(resolve, 50));
    }
    try {
        return await work();
    } finally {
        held.delete(marker);
        try {
            fs.unlinkSync(marker);
        } catch {
            // Already gone
        }
    }
}

function tryLock(marker: string): boolean {
    try {
        fs.writeFileSync(marker, String(process.pid), { flag: "wx" });
        held.add(marker);
        return true;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    let text: string;
    try {
        text = fs.readFileSync(marker, "utf-8");
    } catch {
        return false;
    }
    // Being written by its owner
    if (!text.trim()) return false;
    const owner = Number(text);
    if (!isRunning(owner) || (owner === process.pid && !held.has(marker))) {
        try {
            fs.unlinkSync(marker);
        } catch {
            // Another process took it over first
        }
    }
    return false;
}

function isRunning(pid: number): boolean {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try {
        process.kill(pid, 0);
        return true;
    } catch (error) {
        return (error as NodeJS.ErrnoException).code === "EPERM";
    }
}
