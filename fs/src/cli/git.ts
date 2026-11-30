/** Git helpers: what a branch changed, and committing what fs did. */

import { spawnSync } from "node:child_process";
import { exists, resolve } from "../util/node-io.ts";
import { join, relativeTo } from "../util/path.ts";

function run(root: string, args: string[]): { status: number | null; stdout: Buffer } | null {
    const result = spawnSync("git", args, { cwd: root, maxBuffer: 1 << 30 });
    if (result.error) return null;
    return { status: result.status, stdout: result.stdout };
}

/** git's output as text (newlines translated, as Python's text mode does), or null if it failed. */
function git(root: string, ...args: string[]): string | null {
    const result = run(root, args);
    if (result === null || result.status !== 0) return null;
    return result.stdout.toString("utf-8").replace(/\r\n?/g, "\n");
}

function relativeFile(root: string, file: string): string {
    return relativeTo(resolve(file), resolve(root));
}

/** The contents of file in the last commit, or null if it isn't in it. */
export function committedContents(root: string, file: string): string | null {
    return git(root, "show", `HEAD:${relativeFile(root, file)}`);
}

/**
 * Commits paths (added, changed, or deleted) as they are now, and nothing else, even what's already staged. The
 * commit's short hash, or null if root isn't in a git repository or none of paths changed.
 */
export function commitPaths(root: string, paths: string[], message: string): string | null {
    if (git(root, "rev-parse", "--is-inside-work-tree") === null) return null;
    let relative = [...new Set(paths.map((path) => relativeFile(root, path)))].sort();
    // git can't add a path which neither exists nor is tracked (a file deleted before it was committed)
    const tracked = new Set(relative.length ? (git(root, "ls-files", "--", ...relative) ?? "").split("\n") : []);
    relative = relative.filter((path) => exists(join(root, path)) || tracked.has(path));
    if (!relative.length || git(root, "add", "--all", "--", ...relative) === null) return null;
    const diff = run(root, ["diff", "--cached", "--quiet", "--", ...relative]);
    if (diff !== null && diff.status === 0) return null;
    if (git(root, "commit", "--quiet", "--only", "--message", message, "--", ...relative) === null) {
        throw new Error("git commit failed");
    }
    const commit = git(root, "rev-parse", "--short", "HEAD");
    return commit ? commit.trim() : null;
}

export function isRepository(root: string): boolean {
    return git(root, "rev-parse", "--is-inside-work-tree") !== null;
}

/** Commits every change to the working tree, new files included; the short commit, or null if nothing changed. */
export function commitAll(root: string, message: string): string | null {
    if (git(root, "add", "--all") === null) throw new Error("git add failed");
    if (!(git(root, "diff", "--cached", "--name-only") ?? "").trim()) return null;
    if (git(root, "commit", "--quiet", "--message", message) === null) throw new Error("git commit failed");
    const commit = git(root, "rev-parse", "--short", "HEAD");
    return commit ? commit.trim() : null;
}

/** The branch checked out; null outside a repository or on a detached HEAD. */
export function currentBranch(root: string): string | null {
    const branch = git(root, "symbolic-ref", "--quiet", "--short", "HEAD");
    return branch ? branch.trim() : null;
}

export function headCommit(root: string): string | null {
    const commit = git(root, "rev-parse", "HEAD");
    return commit ? commit.trim() : null;
}

/** Whether nothing tracked differs from HEAD. */
export function isClean(root: string): boolean {
    const status = git(root, "status", "--porcelain", "--untracked-files=no");
    return status !== null && !status.trim();
}

/** Fetches a branch from origin; whether it could. */
export function fetch(root: string, branch: string): boolean {
    return git(root, "fetch", "--quiet", "origin", branch) !== null;
}

/** The commit origin's branch is at, as last fetched. */
export function remoteCommit(root: string, branch: string): string | null {
    const commit = git(root, "rev-parse", "--verify", "--quiet", `refs/remotes/origin/${branch}`);
    return commit ? commit.trim() : null;
}

/** Those of paths with changes git hasn't committed (staged, unstaged, or untracked), relative to root. */
export function changedPaths(root: string, paths: string[]): string[] {
    if (!paths.length) return [];
    const relative = paths.map((path) => relativeFile(root, path));
    const status = git(root, "status", "--porcelain", "--", ...relative);
    if (status === null) return [];
    const changed = status
        .split("\n")
        .filter((line) => line.trim())
        .map((line) => line.slice(3).split(" -> ").pop()!);
    return [...new Set(changed)].sort();
}

/** The commit that last added a file, or null while it's uncommitted. */
export function addedIn(root: string, file: string): string | null {
    // A file renamed from another is added as far as its releases go
    const output = git(root, "log", "--no-renames", "--diff-filter=A", "-1", "--format=%H", "--", file);
    return output && output.trim() ? output.trim() : null;
}

/** Whether a branch, tag or commit names a commit here. */
export function hasRef(root: string, ref: string): boolean {
    return git(root, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`) !== null;
}

/** A file's contents (its path relative to root) at a revision, or null if it isn't there. */
export function fileAt(root: string, revision: string, path: string): string | null {
    return git(root, "show", `${revision}:${path}`);
}

/** The commit HEAD and a branch (origin's, else the local one) last had in common, or null if there's none. */
export function mergeBase(root: string, branch: string): string | null {
    for (const ref of [`refs/remotes/origin/${branch}`, `refs/heads/${branch}`]) {
        if (!hasRef(root, ref)) continue;
        const commit = git(root, "merge-base", "HEAD", ref);
        if (commit) return commit.trim();
    }
    return null;
}

/** Files under folder (relative to root) that differ from revision: committed since, uncommitted, or untracked. */
export function changedSince(root: string, revision: string, folder: string): string[] {
    const changed = git(root, "diff", "--name-only", "--no-renames", revision, "--", folder) ?? "";
    const untracked = git(root, "ls-files", "--others", "--exclude-standard", "--", folder) ?? "";
    return [...new Set([...changed.split("\n"), ...untracked.split("\n")].filter(Boolean))].sort();
}

/** A file's bytes (its path relative to root) at a revision, or null if it isn't there. */
export function bytesAt(root: string, revision: string, path: string): Uint8Array | null {
    const result = run(root, ["show", `${revision}:${path}`]);
    return result === null || result.status !== 0 ? null : new Uint8Array(result.stdout);
}
