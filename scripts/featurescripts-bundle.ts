/**
 * Builds `virtual:featurescripts-bundle`: the branch's FeatureScripts, for
 * Push FeatureScripts in a Preview, each with fingerprints of its recent
 * versions in git history (see `src/backend/features/featurescript-push/push.ts`).
 */
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { parse } from "smol-toml";
import type { Plugin } from "vite";
import {
    fingerprint,
    idImportsToPaths
} from "../src/backend/features/featurescript-push/imports.ts";
import type {
    BundledFile,
    FeatureScriptBundle
} from "../src/backend/features/featurescript-push/push.ts";

const MODULE_ID = "virtual:featurescripts-bundle";
const RESOLVED_ID = "\0" + MODULE_ID;

export interface BundleOptions {
    /** How many commits touching the code folder to take versions from; 0 for none, as in tests. */
    historyDepth?: number;
}

function git(args: string[], input?: string): string {
    const result = spawnSync("git", args, {
        input,
        maxBuffer: 1 << 30,
        encoding: "utf-8"
    });
    return result.status === 0 ? result.stdout : "";
}

function walk(dir: string, keep: (name: string) => boolean): string[] {
    const found: string[] = [];
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) found.push(...walk(path, keep));
        else if (keep(name)) found.push(path);
    }
    return found;
}

const posix = (path: string) => path.split("\\").join("/");

/** Every committed version of each file in the last `depth` commits touching `codeDir`. */
function history(codeDir: string, depth: number): Map<string, string[]> {
    const versions = new Map<string, string[]>();
    if (depth <= 0) return versions;
    const commits = git([
        "log",
        `--max-count=${depth}`,
        "--format=%H",
        "--",
        codeDir
    ])
        .split(/\s+/)
        .filter(Boolean);
    const wanted: string[] = [];
    for (const commit of commits) {
        const changed = git([
            "show",
            "--name-only",
            "--format=",
            commit,
            "--",
            codeDir
        ])
            .split("\n")
            .filter((path) => path.endsWith(".fs"));
        for (const path of changed) wanted.push(`${commit}:${path}`);
    }
    if (!wanted.length) return versions;
    // One `cat-file` for every blob: `<sha> blob <size>\n<contents>\n` each.
    const out = Buffer.from(
        git(["cat-file", "--batch"], wanted.join("\n") + "\n"),
        "utf-8"
    );
    let at = 0;
    for (const spec of wanted) {
        const end = out.indexOf(10, at);
        const header = out.subarray(at, end).toString("utf-8");
        at = end + 1;
        const size = Number(header.split(" ")[2]);
        if (!Number.isFinite(size)) continue;
        const contents = out.subarray(at, at + size).toString("utf-8");
        at += size + 1;
        const path = spec.slice(spec.indexOf(":") + 1);
        versions.set(path, [...(versions.get(path) ?? []), contents]);
    }
    return versions;
}

export async function buildBundle(
    root: string,
    options: BundleOptions = {}
): Promise<FeatureScriptBundle> {
    const fsToml = parse(readFileSync(join(root, "fs.toml"), "utf-8")) as {
        path: string;
    };
    const codeDir = join(root, fsToml.path);
    const studios = JSON.parse(
        readFileSync(join(root, "fs-studios.json"), "utf-8")
    ) as { studios?: Record<string, string>; images?: Record<string, string> };
    // Older commits import by element id; read them as paths, as git keeps them now.
    const pathOf = new Map(
        Object.entries({ ...studios.studios, ...studios.images })
    );
    const past = history(posix(fsToml.path), options.historyDepth ?? 30);
    const files: BundledFile[] = [];
    for (const path of walk(
        codeDir,
        (name) => name.endsWith(".fs") && !name.endsWith(".local.fs")
    )) {
        const inCode = posix(relative(codeDir, path));
        const versions = past.get(posix(relative(root, path))) ?? [];
        files.push({
            path: inCode,
            code: readFileSync(path, "utf-8").replace(/\r\n?/g, "\n"),
            history: await Promise.all(
                versions.map((code) =>
                    fingerprint(idImportsToPaths(code, pathOf))
                )
            )
        });
    }
    files.sort((a, b) => (a.path < b.path ? -1 : 1));
    return { files, images: Object.values(studios.images ?? {}).sort() };
}

/** The Vite plugin serving the bundle; the build and the backend tests use it. */
export function featureScriptsBundle(options: BundleOptions = {}): Plugin {
    return {
        name: "featurescripts-bundle",
        resolveId: (id) => (id === MODULE_ID ? RESOLVED_ID : undefined),
        async load(id) {
            if (id !== RESOLVED_ID) return undefined;
            const bundle = await buildBundle(process.cwd(), options);
            return `export default ${JSON.stringify(bundle)};`;
        }
    };
}
