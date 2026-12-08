/**
 * Which git branch may do what.
 *
 * Every branch works in the backend's main workspace: `fs push` from any of them writes it. Releasing to a frontend
 * document runs only on `main_branch` (set in fs.toml), and only once it's what GitHub has: HEAD is origin's
 * `main_branch`, and what's released is committed (`checkSyncedWithOrigin`). With a `publish_branch`, releases there
 * are soft, and `fs publish` runs only on `publish_branch`. A release to a library document runs on any branch.
 *
 * A push sends only what its branch changed since its merge-base with `main_branch` (see `Baseline`). See
 * docs/featurescripts/fs-cli.md#branches.
 */

import { type Config, Document, Role } from "./config.ts";
import { bytesAt, changedPaths, changedSince, currentBranch, fetch, fileAt, headCommit, isRepository, mergeBase, remoteCommit } from "./git.ts";
import { relativeTo } from "../util/path.ts";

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

/** What a push compares Onshape with: its branch, and the merge-base with the main branch (B). */
export interface Baseline {
    /** The branch named in push records; `HEAD` where there's none. */
    branch: string;
    /** Whether every file counts as the branch's: on the main or publish branch, without either, or with no B. */
    everything: boolean;
    /** Files in the code folder (relative to it, using /) the branch changed: since B, uncommitted, or new. */
    changed: Set<string>;
    /** A studio's contents in B, or null if it isn't there or there's no B. */
    code(path: string): string | null;
    /** An image's bytes in B, or null if it isn't there or there's no B. */
    bytes(path: string): Uint8Array | null;
}

/**
 * The branch's baseline. B is the merge-base with origin's `main_branch`; without a `main_branch` it's HEAD. Outside
 * a repository there's no B, and every file counts as changed.
 */
export function baseline(config: Config): Baseline {
    const branch = branchName(config) ?? "HEAD";
    const root = config.root;
    const folder = relativeTo(config.codeDir, root);
    const inFolder = (path: string): string => `${folder}/${path}`;
    const base = !isRepository(root) ? null : config.mainBranch === null ? "HEAD" : mergeBase(root, config.mainBranch);
    if (base === null) {
        return { branch, everything: true, changed: new Set(), code: () => null, bytes: () => null };
    }
    const prefix = folder + "/";
    const changed = new Set(
        changedSince(root, base, folder)
            .filter((path) => path.startsWith(prefix))
            .map((path) => path.slice(prefix.length))
    );
    return {
        branch,
        everything: config.mainBranch === null || branch === config.mainBranch || branch === config.publishBranch,
        changed,
        code: (path) => fileAt(root, base, inFolder(path)),
        bytes: (path) => bytesAt(root, base, inFolder(path))
    };
}

/** Names a contributor's own document, in `.env`, which a push or build from a branch writes in place of the backend. */
export const DOCUMENT_VARIABLE = "FS_DOCUMENT";

const DOCUMENT_URL = /^(https?:\/\/[^/]+)\/documents\/([0-9a-f]{24})(?:\/w\/([0-9a-f]{24}))?/;
const DOCUMENT_ID = /^[0-9a-f]{24}$/;

/** The branch, when it's one that writes its contributor's document: not the main or publish branch. */
function contributorBranch(config: Config): string | null {
    if (config.mainBranch === null) return null;
    const branch = branchName(config);
    if (branch === null || branch === config.mainBranch || branch === config.publishBranch) return null;
    return branch;
}

/**
 * The document `FS_DOCUMENT` names, by url or id, on a branch other than the main or publish branch; null on those.
 * Refuses such a branch when it's unset, as only the main and publish branches write the backend.
 */
export function branchDocument(config: Config, env: Record<string, string | undefined> = process.env): Document | null {
    const branch = contributorBranch(config);
    if (branch === null) return null;
    const value = env[DOCUMENT_VARIABLE]?.trim();
    if (!value) throw new BranchError(backendRefusal(config, branch));
    const url = DOCUMENT_URL.exec(value);
    if (url !== null) return new Document(DOCUMENT_VARIABLE, Role.BACKEND, url[1]!, url[2]!, url[3] ?? null);
    if (DOCUMENT_ID.test(value)) return new Document(DOCUMENT_VARIABLE, Role.BACKEND, "https://cad.onshape.com", value);
    throw new BranchError(`${DOCUMENT_VARIABLE} isn't an Onshape document's url or id: ${value}`);
}

/** Refuses writing the backend from a branch that writes its contributor's document. */
export function checkBackendBranch(config: Config): void {
    const branch = contributorBranch(config);
    if (branch !== null) throw new BranchError(backendRefusal(config, branch));
}

function backendRefusal(config: Config, branch: string): string {
    const writers = [config.mainBranch, config.publishBranch].filter((name) => name !== null).join(" and ");
    return (
        `Only ${writers} write the backend, and this is ${branch}. Set ${DOCUMENT_VARIABLE} in .env to your own ` +
        "document's url (Preview settings' Create document makes one), or push to another with --to DOC."
    );
}
