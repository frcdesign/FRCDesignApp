/**
 * Keeps the copy of the Onshape std library in std/ up to date.
 *
 * std/std.json records the std version and, when the std was pulled from Onshape, the microversion of every std
 * Feature Studio, so later pulls only download the files that changed. Every std release bumps the version numbers
 * in every std file, so pulling a new release from Onshape costs one API call per file (~265) regardless; the GitHub
 * mirror (the default) costs none.
 */

import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import { type Remote, fileNameFor } from "./remote.ts";
import { InstancePath, InstanceType, STD_PATH, pathToUrl } from "../onshape-api/paths.ts";
import { isDir, isFile, mapLimit, mkdirs, readText, rglob, unlink, writeText } from "../util/node-io.ts";
import { basename, join, toPosix } from "../util/path.ts";
import { jsonDumps, removeSuffix } from "../util/text.ts";

export const MIRROR_URL = "https://github.com/javawizard/onshape-std-library-mirror";
export const MIRROR_BRANCH = "main";
export const METADATA_FILE = "std.json";
export const MAX_WORKERS = 8;

const README = `# Onshape std library

The [Onshape FeatureScript standard library](https://cad.onshape.com/documents/12312312345abcabcabcdeff),
version **{version}**, checked in for reference and for the language server's stdlib indexes. It's MIT
licensed; see \`LICENSE.txt\`.

Source: {source}

Don't edit these files. Update them with \`uv run fs pull-std\`.
`;

export class StdMetadata {
    constructor(
        /** The std version, e.g. "2960.0". */
        public version: string | null = null,
        /** Where the files came from. */
        public source = "",
        /** Maps file names to their Onshape microversions, when known. */
        public microversions: Record<string, string> = {}
    ) {}

    static load(stdDir: string): StdMetadata {
        const path = join(stdDir, METADATA_FILE);
        if (!isFile(path)) return new StdMetadata();
        const data = JSON.parse(readText(path));
        return new StdMetadata(data.version ?? null, data.source ?? "", data.microversions ?? {});
    }

    save(stdDir: string): void {
        mkdirs(stdDir);
        const microversions = Object.fromEntries(Object.entries(this.microversions).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
        writeText(
            join(stdDir, METADATA_FILE),
            jsonDumps({ microversions, source: this.source, version: this.version }, 2) + "\n"
        );
        writeText(
            join(stdDir, "README.md"),
            README.replace("{version}", this.version ?? "None").replace("{source}", this.source)
        );
    }

    /** The version as used in FeatureScript, e.g. "2960". */
    get number(): string | null {
        return this.version ? removeSuffix(this.version, ".0") : null;
    }
}

export class StdUpdate {
    constructor(
        public version: string,
        public changed: string[],
        public removed: string[],
        public apiCalls = 0
    ) {}
}

type Log = (line: string) => void;

/** Updates stdDir to the latest std on the GitHub mirror. Makes no Onshape API calls. */
export function pullFromMirror(stdDir: string, dryRun: boolean, log: Log = console.log): StdUpdate {
    let metadata = StdMetadata.load(stdDir);
    const temp = fs.mkdtempSync(join(toPosix(os.tmpdir()), "fs-std-"));
    try {
        const clone = join(temp, "std");
        log(`Fetching the latest std from ${MIRROR_URL}...`);
        const cloned = spawnSync("git", ["clone", "--quiet", "--depth", "1", "--branch", MIRROR_BRANCH, MIRROR_URL, clone], {
            stdio: "inherit"
        });
        if (cloned.status !== 0) throw new Error(`git clone failed (${cloned.status})`);
        const [commit, subject] = gitOutput(clone, "log", "-1", "--format=%H%n%s").split("\n");
        const match = /Version (\S+)/.exec(subject!);
        const version = match ? match[1]! : subject!;
        const files = new Map(
            rglob(clone, (name) => name.endsWith(".fs"))
                .filter((path) => !path.slice(clone.length + 1).includes("/"))
                .map((path) => [basename(path), readText(path).replace(/\r\n?/g, "\n")])
        );
        const update = diff(stdDir, version, files);
        if (!dryRun) {
            write(stdDir, files, update);
            fs.copyFileSync(join(clone, "LICENSE.txt"), join(stdDir, "LICENSE.txt"));
            if (update.changed.length || update.removed.length || metadata.version !== version) {
                // Onshape microversions aren't known for mirrored files
                metadata = new StdMetadata(version, `${MIRROR_URL}/tree/${commit}`, {});
            }
            metadata.save(stdDir);
        }
        return update;
    } finally {
        fs.rmSync(temp, { recursive: true, force: true });
    }
}

/**
 * Updates stdDir to the latest std version in Onshape, downloading only changed files.
 *
 * @param confirm Called with the number of files to download before downloading them.
 */
export async function pullFromOnshape(
    stdDir: string,
    remote: Remote,
    dryRun: boolean,
    confirm: (count: number) => void | Promise<void>,
    log: Log = console.log
): Promise<StdUpdate> {
    const metadata = StdMetadata.load(stdDir);
    const versions = await remote.versions(STD_PATH);
    const latest = versions[versions.length - 1]!;
    const instance = InstancePath.fromPath(STD_PATH, latest.id, InstanceType.VERSION);
    const studios = new Map((await remote.listStudios(instance)).map((studio) => [fileNameFor(studio.name), studio]));
    let apiCalls = 2;
    const toDownload = [...studios].filter(
        ([name, studio]) => metadata.microversions[name] !== studio.microversionId || !isFile(join(stdDir, name))
    ).map(([name]) => name);
    log(`Onshape std ${latest.name}: ${toDownload.length} of ${studios.size} files changed since the last pull.`);
    if (toDownload.length && !dryRun) await confirm(toDownload.length);

    const files = new Map<string, string>();
    for (const name of studios.keys()) {
        if (!toDownload.includes(name) && isFile(join(stdDir, name))) {
            files.set(name, readText(join(stdDir, name)).replace(/\r\n?/g, "\n"));
        }
    }
    if (!dryRun) {
        const downloaded = await mapLimit(toDownload, MAX_WORKERS, (name) => remote.pull(instance, studios.get(name)!.elementId));
        toDownload.forEach((name, index) => files.set(name, downloaded[index]!));
        apiCalls += toDownload.length;
    } else for (const name of toDownload) files.set(name, "");

    const update = diff(stdDir, latest.name, files);
    update.changed = [...new Set([...update.changed, ...toDownload])].sort();
    update.apiCalls = apiCalls;
    if (!dryRun) {
        write(stdDir, files, update);
        new StdMetadata(
            latest.name,
            pathToUrl(instance),
            Object.fromEntries([...studios].map(([name, studio]) => [name, studio.microversionId]))
        ).save(stdDir);
    }
    return update;
}

function diff(stdDir: string, version: string, files: Map<string, string>): StdUpdate {
    const existing = new Set(
        isDir(stdDir) ? fs.readdirSync(stdDir).filter((name) => name.endsWith(".fs") && isFile(join(stdDir, name))) : []
    );
    const changed = [...files]
        .filter(([name, code]) => !existing.has(name) || readText(join(stdDir, name)).replace(/\r\n?/g, "\n") !== code)
        .map(([name]) => name);
    const removed = [...existing].filter((name) => !files.has(name)).sort();
    return new StdUpdate(version, changed.sort(), removed);
}

function write(stdDir: string, files: Map<string, string>, update: StdUpdate): void {
    mkdirs(stdDir);
    for (const name of update.changed) writeText(join(stdDir, name), files.get(name)!);
    for (const name of update.removed) unlink(join(stdDir, name));
}

function gitOutput(directory: string, ...args: string[]): string {
    const result = spawnSync("git", args, { cwd: directory, encoding: "utf-8" });
    if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed`);
    return result.stdout.replace(/\r\n?/g, "\n");
}
