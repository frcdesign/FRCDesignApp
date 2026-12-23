/**
 * Builds `virtual:featurescripts-bundle`: the FeatureScripts the branch
 * changed since its merge-base with `main_branch`, for Push FeatureScripts in
 * a Preview (see `src/backend/features/featurescript-push/push.ts`). It decides
 * as `fs push` does (`baseline` in `fs/src/cli/branches.ts`).
 */
import { spawnSync } from "node:child_process";
import {
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { parse } from "smol-toml";
import type { Plugin } from "vite";
import {
    branchPartFiles,
    type BranchRecordsRequest,
    type BundledFeature,
    type BundledFile,
    type BundledPartSet,
    type FeatureScriptBundle
} from "../src/backend/features/featurescript-push/bundle.ts";
import {
    contentHash,
    pathImports
} from "../src/backend/features/featurescript-push/imports.ts";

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

interface FsToml {
    path: string;
    main_branch?: string;
    publish_branch?: string;
    parts?: Record<string, { folder: string; frontend?: string }>;
}

/** The part sets with a frontend whose folder holds a changed file. */
function changedSets(fsToml: FsToml, changed: ReadonlySet<string>): string[] {
    const folder = posix(fsToml.path);
    return Object.entries(fsToml.parts ?? {})
        .filter(
            ([, partSet]) =>
                partSet.frontend !== undefined &&
                [...changed].some((path) =>
                    path.startsWith(`${folder}/${partSet.folder}/`)
                )
        )
        .map(([name]) => name);
}

/** Builds the record parts in their own process: they load definitions and OpenCascade. */
function branchRecords(request: BranchRecordsRequest): {
    partSets: BundledPartSet[];
    features: BundledFeature[];
    sourceFiles: Record<string, string>;
} {
    if (!request.sets.length && !request.features.length) {
        return { partSets: [], features: [], sourceFiles: {} };
    }
    const dir = mkdtempSync(join(tmpdir(), "branch-records-"));
    try {
        const requestPath = join(dir, "request.json");
        const outPath = join(dir, "out.json");
        writeFileSync(requestPath, JSON.stringify(request));
        const result = spawnSync(
            process.execPath,
            [
                "--import",
                "tsx",
                join(request.root, "scripts/branch-records.ts"),
                requestPath,
                outPath
            ],
            { cwd: request.root, stdio: ["ignore", "ignore", "inherit"] }
        );
        if (result.status !== 0) {
            throw new Error("Building the branch's release records failed");
        }
        return JSON.parse(readFileSync(outPath, "utf-8")) as {
            partSets: BundledPartSet[];
            features: BundledFeature[];
            sourceFiles: Record<string, string>;
        };
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

export async function buildBundle(root: string): Promise<FeatureScriptBundle> {
    const fsToml = parse(
        readFileSync(join(root, "fs.toml"), "utf-8")
    ) as unknown as FsToml;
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

    const bundled = async (path: string): Promise<BundledFile> => {
        const inRepo = `${folder}/${path}`;
        const atBase =
            base === undefined
                ? undefined
                : git(root, ["show", `${base}:${inRepo}`]);
        return {
            path,
            code: readFileSync(join(codeDir, path), "utf-8").replace(
                /\r\n?/g,
                "\n"
            ),
            base:
                atBase === undefined
                    ? undefined
                    : await contentHash(atBase, pathOf)
        };
    };

    const files: BundledFile[] = [];
    const studioPaths: string[] = [];
    for (const path of walk(
        codeDir,
        (name) => name.endsWith(".fs") && !name.endsWith(".local.fs")
    )) {
        const inFolder = posix(relative(codeDir, path));
        studioPaths.push(inFolder);
        if (!everything && !changed.has(`${folder}/${inFolder}`)) continue;
        files.push(await bundled(inFolder));
    }

    const commit = git(root, ["rev-parse", "HEAD"])?.trim() ?? "HEAD";
    const records = branchRecords({
        root,
        branch,
        sets: everything
            ? []
            : changedSets(fsToml, changed).map((set) => ({
                  set,
                  partFiles: branchPartFiles(set, branch, commit)
              })),
        // A part set's FeatureScript is released with its studios, never as a feature
        features: everything
            ? []
            : files
                  .map((file) => file.path)
                  .filter(
                      (path) =>
                          !Object.values(fsToml.parts ?? {}).some((partSet) =>
                              path.startsWith(`${partSet.folder}/`)
                          )
                  )
    });
    // A set's studios are built from its Feature Studio, so it goes with them, with what it imports
    const prefix = `${folder}/`;
    const pending = records.partSets.flatMap((partSet) =>
        Object.values(partSet.renderSource.studios).map((studio) =>
            studio.featureModule.slice(prefix.length)
        )
    );
    const studioSet = new Set(studioPaths);
    const visited = new Set<string>();
    while (pending.length) {
        const path = pending.pop()!;
        if (visited.has(path) || !studioSet.has(path)) continue;
        visited.add(path);
        let file = files.find((each) => each.path === path);
        if (file === undefined) {
            file = await bundled(path);
            files.push(file);
        }
        pending.push(...pathImports(file.code));
    }
    files.sort((a, b) => (a.path < b.path ? -1 : 1));
    return {
        branch,
        commit,
        files,
        partSets: records.partSets,
        sourceFiles: records.sourceFiles,
        features: records.features,
        paths: [...studioPaths, ...Object.values(studios.images ?? {})].sort()
    };
}

const EMPTY_BUNDLE: FeatureScriptBundle = {
    branch: "",
    commit: "",
    files: [],
    paths: [],
    partSets: [],
    sourceFiles: {},
    features: []
};

/**
 * The Vite plugin serving the bundle: the branch's to the build, and with
 * `empty` one with nothing in it, for the backend tests, which build their own.
 */
export function featureScriptsBundle(
    options: { empty?: boolean } = {}
): Plugin {
    return {
        name: "featurescripts-bundle",
        resolveId: (id) => (id === MODULE_ID ? RESOLVED_ID : undefined),
        async load(id) {
            if (id !== RESOLVED_ID) return undefined;
            const bundle = options.empty
                ? EMPTY_BUNDLE
                : await buildBundle(process.cwd());
            return `export default ${JSON.stringify(bundle)};`;
        }
    };
}
