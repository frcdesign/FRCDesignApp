/**
 * Builds `virtual:featurescripts-bundle`: the FeatureScripts the branch
 * changed since its merge-base with `main_branch`, for Push FeatureScripts in
 * a Preview (see `src/backend/features/featurescript-push/push.ts`). It decides
 * as `fs push` does (`baseline` in `fs/src/cli/branches.ts`).
 */
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { parse } from "smol-toml";
import type { Plugin } from "vite";
import { contentHash } from "../src/backend/features/featurescript-push/imports.ts";
import type {
    BundledFile,
    FeatureScriptBundle
} from "../src/backend/features/featurescript-push/push.ts";

const MODULE_ID = "virtual:featurescripts-bundle";
const RESOLVED_ID = "\0" + MODULE_ID;

function git(root: string, args: string[]): string | undefined {
    const result = spawnSync("git", args, {
        cwd: root,
        maxBuffer: 1 << 30,
        encoding: "utf-8"
    });
    return result.status === 0 ? result.stdout : undefined;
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

/** CI names the pull request's branch in FS_BRANCH; its checkout is detached. */
function branchName(root: string): string {
    return (
        process.env.FS_BRANCH ||
        git(root, ["symbolic-ref", "--quiet", "--short", "HEAD"])?.trim() ||
        "HEAD"
    );
}

function mergeBase(root: string, branch: string): string | undefined {
    for (const ref of [
        `refs/remotes/origin/${branch}`,
        `refs/heads/${branch}`
    ]) {
        const base = git(root, ["merge-base", "HEAD", ref])?.trim();
        if (base) return base;
    }
    return undefined;
}

export async function buildBundle(root: string): Promise<FeatureScriptBundle> {
    const fsToml = parse(readFileSync(join(root, "fs.toml"), "utf-8")) as {
        path: string;
        main_branch?: string;
        publish_branch?: string;
    };
    const folder = posix(fsToml.path);
    const codeDir = join(root, fsToml.path);
    const studios = JSON.parse(
        readFileSync(join(root, "fs-studios.json"), "utf-8")
    ) as { studios?: Record<string, string>; images?: Record<string, string> };
    // A file at the merge-base may import by element id; read it as paths, as git keeps them now.
    const pathOf = new Map(
        Object.entries({ ...studios.studios, ...studios.images })
    );
    const branch = branchName(root);
    const main = fsToml.main_branch;
    const base = main === undefined ? "HEAD" : mergeBase(root, main);
    const everything =
        base === undefined ||
        main === undefined ||
        branch === main ||
        branch === fsToml.publish_branch;
    const changed = new Set(
        base === undefined
            ? []
            : [
                  ...(
                      git(root, [
                          "diff",
                          "--name-only",
                          "--no-renames",
                          base,
                          "--",
                          folder
                      ]) ?? ""
                  ).split("\n"),
                  ...(
                      git(root, [
                          "ls-files",
                          "--others",
                          "--exclude-standard",
                          "--",
                          folder
                      ]) ?? ""
                  ).split("\n")
              ].filter(Boolean)
    );

    const files: BundledFile[] = [];
    const studioPaths: string[] = [];
    for (const path of walk(
        codeDir,
        (name) => name.endsWith(".fs") && !name.endsWith(".local.fs")
    )) {
        const inRepo = posix(relative(root, path));
        studioPaths.push(posix(relative(codeDir, path)));
        if (!everything && !changed.has(inRepo)) continue;
        const atBase =
            base === undefined
                ? undefined
                : git(root, ["show", `${base}:${inRepo}`]);
        files.push({
            path: posix(relative(codeDir, path)),
            code: readFileSync(path, "utf-8").replace(/\r\n?/g, "\n"),
            base:
                atBase === undefined
                    ? undefined
                    : await contentHash(atBase, pathOf)
        });
    }
    files.sort((a, b) => (a.path < b.path ? -1 : 1));
    return {
        branch,
        files,
        paths: [...studioPaths, ...Object.values(studios.images ?? {})].sort(),
        backendElementIds: Object.fromEntries(
            [...pathOf].map(([elementId, path]) => [path, elementId])
        )
    };
}

const EMPTY_BUNDLE: FeatureScriptBundle = {
    branch: "HEAD",
    files: [],
    paths: [],
    backendElementIds: {}
};

interface FeatureScriptsBundleOptions {
    /** Serve a bundle with no FeatureScripts. The whole tree is too large a module for the Workers test runtime to load. */
    empty?: boolean;
}

/** The Vite plugin serving the bundle; the build and the backend tests use it. */
export function featureScriptsBundle({
    empty = false
}: FeatureScriptsBundleOptions = {}): Plugin {
    return {
        name: "featurescripts-bundle",
        resolveId: (id) => (id === MODULE_ID ? RESOLVED_ID : undefined),
        async load(id) {
            if (id !== RESOLVED_ID) return undefined;
            const bundle = empty
                ? EMPTY_BUNDLE
                : await buildBundle(process.cwd());
            return `export default ${JSON.stringify(bundle)};`;
        }
    };
}
