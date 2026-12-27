/** A hosted robot's own files on this computer, and which version of it they're from. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, parse, relative, resolve, sep } from "node:path";
import { isSourcePath } from "../../../src/backend/features/studio/contract.ts";
import { PartsError } from "../library.ts";

/** Kept in the folder that holds the robot's files. */
const NAME = ".frcdesign-robots.json";

/** The version a robot's files here were last the same as. */
interface Copy {
    version: number;
    /** Each file's hash as it was then, by its path in the folder. */
    files: Record<string, string>;
}

/** By the robot's address, since two apps can have the same robot. */
type Copies = Record<string, Copy>;

function readCopies(folder: string): Copies {
    const path = join(folder, NAME);
    if (!existsSync(path)) return {};
    try {
        return JSON.parse(readFileSync(path, "utf-8")) as Copies;
    } catch {
        throw new PartsError(
            `${path} can't be read. Pull the robot into a new folder`
        );
    }
}

/** The nearest folder above a file that says which versions it's from. */
function copiesAbove(path: string): string | undefined {
    for (let folder = dirname(resolve(path)); ; folder = dirname(folder)) {
        if (existsSync(join(folder, NAME))) return folder;
        if (folder === parse(folder).root) return undefined;
    }
}

/** The version a robot's files were pulled from or published as, or 0 where they're new here. */
export function versionHere(robotUrl: string, top: string): number {
    const folder = copiesAbove(top);
    return (folder && readCopies(folder)[robotUrl]?.version) || 0;
}

/** The files an assembly is read from, by their paths in the folder that holds them all. */
export interface SourceFiles {
    folder: string;
    top: string;
    files: Map<string, Uint8Array<ArrayBuffer>>;
}

/** Names the files an assembly was read from, given by their full paths, within one folder. */
export function sourceOf(
    top: string,
    read: ReadonlyMap<string, Uint8Array<ArrayBuffer>>
): SourceFiles {
    const paths = [...read.keys()];
    const known = copiesAbove(top);
    const folder =
        known && paths.every((path) => isInside(known, path))
            ? known
            : paths.map((path) => dirname(path)).reduce(sharedFolder);
    const nameOf = (path: string) =>
        relative(folder, path).split(sep).join("/");
    const files = new Map(
        [...read].map(([path, bytes]) => [nameOf(path), bytes])
    );
    const refused = [...files.keys()].find((path) => !isSourcePath(path));
    if (folder === parse(folder).root || refused !== undefined) {
        throw new PartsError(
            refused === undefined
                ? "The robot's files aren't in one folder"
                : `${refused} can't be published. Rename it, without : or \\`
        );
    }
    return { folder, top: nameOf(resolve(top)), files };
}

function isInside(folder: string, path: string): boolean {
    return sharedFolder(folder, dirname(path)) === folder;
}

function sharedFolder(a: string, b: string): string {
    let folder = a;
    while (b !== folder && !b.startsWith(withSep(folder))) {
        const above = dirname(folder);
        if (above === folder) return folder;
        folder = above;
    }
    return folder;
}

function withSep(folder: string): string {
    return folder.endsWith(sep) ? folder : folder + sep;
}

export function rememberVersion(
    robotUrl: string,
    version: number,
    { folder, files }: Pick<SourceFiles, "folder" | "files">
): void {
    const copy: Copy = {
        version,
        files: Object.fromEntries(
            [...files].map(([path, bytes]) => [path, hashOf(bytes)])
        )
    };
    writeFileSync(
        join(folder, NAME),
        `${JSON.stringify({ ...readCopies(folder), [robotUrl]: copy }, null, 4)}\n`
    );
}

/** Writes a version's files, unless that would lose a change made here. */
export function writeSource(
    robotUrl: string,
    version: number,
    { folder, files }: Pick<SourceFiles, "folder" | "files">,
    { isForced }: { isForced: boolean }
): void {
    const known = readCopies(folder)[robotUrl]?.files ?? {};
    const changed = [...files].filter(([path, bytes]) => {
        const here = join(folder, path);
        if (!existsSync(here)) return false;
        const hash = hashOf(readFileSync(here));
        return hash !== hashOf(bytes) && hash !== known[path];
    });
    if (changed.length && !isForced) {
        throw new PartsError(
            `These have changes that aren't published: ${changed.map(([path]) => path).join(", ")}. Pull into another folder with --out, or replace them with --force`
        );
    }
    for (const [path, bytes] of files) {
        const here = join(folder, path);
        mkdirSync(dirname(here), { recursive: true });
        writeFileSync(here, bytes);
    }
    rememberVersion(robotUrl, version, { folder, files });
}

function hashOf(bytes: Uint8Array): string {
    return createHash("sha256").update(bytes).digest("hex");
}
