/**
 * Which git branch may do what.
 *
 * Every branch works in the backend's main workspace: `fs push` from any of them writes it. Releasing to a frontend
 * document runs only on `main_branch` (set in fs.toml), and only once it's what GitHub has: HEAD is origin's
 * `main_branch`, and what's released is committed (`checkSyncedWithOrigin`). With a `publish_branch`, releases there
 * are soft, and `fs publish` runs only on `publish_branch`. A release to a library document runs on any branch. See
 * docs/featurescripts/fs-cli.md#branches.
 */

import type { Config } from "./config.ts";
import { changedPaths, currentBranch, fetch, headCommit, remoteCommit } from "./git.ts";

// Names the branch where git can't, e.g. on the detached HEAD a CI checkout may leave
export const BRANCH_VARIABLE = "FS_BRANCH";

export class BranchError extends Error {}

export function branchName(config: Config): string | null {
    return process.env[BRANCH_VARIABLE] || currentBranch(config.root);
}

/** Refuses a release to a frontend document off the main branch (when fs.toml sets one). */
export function checkMainBranch(config: Config): void {
    checkBranch(config, config.mainBranch);
}

/** Refuses `fs publish` off the publish branch, or the main branch when there's none. */
export function checkPublishBranch(config: Config): void {
    checkBranch(config, config.publishBranch ?? config.mainBranch);
}

/** Refuses a hard release where the publish branch makes releases hard. */
export function checkHard(config: Config): void {
    if (config.publishBranch !== null && config.publishBranch !== config.mainBranch) {
        throw new BranchError(
            `Releases on ${config.mainBranch} are soft: ${config.publishBranch} makes them hard, publishing them ` +
                "once they reach it."
        );
    }
}

function checkBranch(config: Config, required: string | null): void {
    if (required === null) return;
    const branch = branchName(config);
    if (branch === null) throw new BranchError(`fs works on a git branch: check one out, or name it in ${BRANCH_VARIABLE}.`);
    if (branch !== required) {
        throw new BranchError(
            `This runs only on ${required}, so that what it releases is what's on GitHub (a release to a ` +
                "library document, `--to DOC`, runs on any branch)."
        );
    }
}

/**
 * Refuses to release unless the main branch is what GitHub has: HEAD is origin's `mainBranch`, and `paths` (what's
 * released) have no changes but what's committed. Nothing's checked without `mainBranch`.
 */
export function checkSyncedWithOrigin(config: Config, paths: string[]): void {
    const main = config.mainBranch;
    if (main === null) return;
    if (!fetch(config.root, main)) throw new BranchError(`Can't fetch ${main} from origin, to check this is what GitHub has.`);
    const head = headCommit(config.root);
    const origin = remoteCommit(config.root, main);
    if (head === null || head !== origin) {
        throw new BranchError(
            `${main} here (${(head ?? "none").slice(0, 7)}) isn't origin's (${(origin ?? "none").slice(0, 7)}): pull or ` +
                "push so they match, as releases are cut only from what's on GitHub."
        );
    }
    const changed = changedPaths(config.root, paths);
    if (changed.length) {
        throw new BranchError(
            `Commit and push your changes first, as releases are cut only from what's on GitHub: ${changed.join(", ")}.`
        );
    }
}
