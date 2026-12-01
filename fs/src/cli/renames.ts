/**
 * Following files and folders renamed or moved in the code folder.
 *
 * A Feature Studio is synced with the file fs-studios.json maps its element id to. When that file is renamed, the
 * map has to follow it, or the next push would delete the tab and create a new one, which breaks every document
 * importing it (Onshape imports by element id). Imports by path (`import(path : "core/utils.fs", ...)`) have to
 * follow it too.
 *
 * Renames are recorded as they happen by the language server (from the editor's file operations) and `fs mv`; for
 * anything else, `fs` pairs a missing file with the new file most like it (see `mostSimilar`).
 */

import { loadImageFiles, loadStudioFiles, saveStudioFiles } from "./state.ts";
import { resolve } from "../util/node-io.ts";
import { relativeTo } from "../util/path.ts";
import { SequenceMatcher } from "../util/sequence-matcher.ts";
import { splitlines } from "../util/text.ts";

// An import by path in the code folder: group 2 is the path
const PATH_IMPORT = /(\bimport\s*\(\s*path\s*:\s*")((?!onshape\/)[^"]+\.(?:fs|svg|png))("\s*,\s*version\s*:\s*"[^"]*")/dg;

// How alike a new file has to be to a missing one to be taken as it renamed, as in git
export const SIMILARITY = 0.5;

export type Renames = Map<string, string>;

/** Where `path` (relative to the code folder, using /) is after `renames`, each of a file or a folder. */
export function renamed(path: string, renames: Renames): string {
    for (const [old, now] of renames) {
        if (path === old) return now;
        if (path.startsWith(old + "/")) return now + path.slice(old.length);
    }
    return path;
}

/** Follows `renames` in fs-studios.json (for studios and images). Returns the files whose mapping changed. */
export function renameStudioFiles(studiosPath: string, renames: Renames): string[] {
    const files = loadStudioFiles(studiosPath);
    const images = loadImageFiles(studiosPath);
    const changed = [...files.values(), ...images.values()].filter((file) => renamed(file, renames) !== file);
    if (changed.length) {
        saveStudioFiles(
            studiosPath,
            new Map([...files].map(([elementId, file]) => [elementId, renamed(file, renames)])),
            null,
            new Map([...images].map(([elementId, file]) => [elementId, renamed(file, renames)]))
        );
    }
    return changed;
}

/** The (start, end, new path) of each import by path in `code` which `renames` moves. */
export function pathImportEdits(code: string, renames: Renames): [number, number, string][] {
    const edits: [number, number, string][] = [];
    for (const match of code.matchAll(PATH_IMPORT)) {
        const now = renamed(match[2]!, renames);
        if (now !== match[2]) {
            const [start, end] = match.indices![2]!;
            edits.push([start, end, now]);
        }
    }
    return edits;
}

export function renamePathImports(code: string, renames: Renames): string {
    for (const [start, end, now] of pathImportEdits(code, renames).reverse()) {
        code = code.slice(0, start) + now + code.slice(end);
    }
    return code;
}

/** The candidate (by path) most like `code`, if it's alike enough to be `code` renamed and no other is as alike. */
export function mostSimilar(code: string, candidates: Map<string, string>): string | null {
    const old = splitlines(code);
    const scores: [number, string][] = [...candidates].map(([path, other]) => [
        new SequenceMatcher(old, splitlines(other), false).ratio(),
        path
    ]);
    scores.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0));
    if (!scores.length || scores[0]![0] < SIMILARITY) return null;
    if (scores.length > 1 && scores[1]![0] === scores[0]![0]) return null;
    return scores[0]![1];
}

/** Paths relative to the code folder (using /), or null for those outside it. */
export function relativePaths(codeDir: string, paths: string[]): (string | null)[] {
    const root = resolve(codeDir);
    return paths.map((path) => {
        try {
            return relativeTo(resolve(path), root);
        } catch {
            return null;
        }
    });
}
