/**
 * Pull request workspaces: each pull request gets its own workspace in the backend document, branched from the main
 * workspace (fs.toml's url), which CI pushes the pull request's FeatureScripts to. fs finds a git branch's by name. Nothing
 * ever versions one. See docs/featurescripts/fs-cli.md#branches.
 */

import { type Config, Document } from "./config.ts";
import { BranchError } from "./branches.ts";
import type { Remote, RemoteWorkspace } from "./remote.ts";
import { InstancePath } from "../onshape-api/paths.ts";

// `pr-<number> <branch>`: git branch names hold no spaces
const PR_WORKSPACE = /^pr-([1-9][0-9]*) (.+)$/;

export function prWorkspaceName(prNumber: number, branch: string): string {
    if (!Number.isInteger(prNumber) || prNumber <= 0) throw new BranchError(`Not a pull request number: ${prNumber}`);
    if (!branch || /\s/.test(branch)) throw new BranchError(`Not a git branch: ${JSON.stringify(branch)}`);
    return `pr-${prNumber} ${branch}`;
}

/** The pull request and branch a workspace is for, if it's a pull request's. */
export function parsePrWorkspace(name: string): { prNumber: number; branch: string } | null {
    const match = PR_WORKSPACE.exec(name);
    return match ? { prNumber: Number(match[1]), branch: match[2]! } : null;
}

/** The pull request workspace of a git branch, if it has one. */
export function branchWorkspace(workspaces: RemoteWorkspace[], branch: string): RemoteWorkspace | null {
    return workspaces.find((workspace) => parsePrWorkspace(workspace.name)?.branch === branch) ?? null;
}

/** A pull request's workspaces: one, unless its branch was renamed. */
export function prWorkspaces(workspaces: RemoteWorkspace[], prNumber: number): RemoteWorkspace[] {
    return workspaces.filter((workspace) => parsePrWorkspace(workspace.name)?.prNumber === prNumber);
}

/** The backend document, at another of its workspaces. */
export function atWorkspace(document: Document, workspace: RemoteWorkspace): Document {
    return new Document(
        `${document.name} (${workspace.name})`,
        document.role,
        document.baseUrl,
        document.documentId,
        workspace.id,
        document.keys
    );
}

export function workspaceUrl(document: Document, workspaceId: string): string {
    return `${document.baseUrl}/documents/${document.documentId}/w/${workspaceId}`;
}

/**
 * The pull request's workspace, branched from the main workspace's current microversion when it has none: no version
 * is made. One made under the branch's old name, before a rename, is kept.
 */
export async function ensurePrWorkspace(
    remote: Remote,
    config: Config,
    prNumber: number,
    branch: string
): Promise<{ workspace: RemoteWorkspace; created: boolean }> {
    const backend = config.backendDocument;
    const name = prWorkspaceName(prNumber, branch);
    const workspaces = await remote.listWorkspaces(backend.documentId);
    const existing = prWorkspaces(workspaces, prNumber)[0];
    if (existing) return { workspace: existing, created: false };
    const main = workspaces.find((workspace) => workspace.id === backend.workspaceId);
    if (!main) throw new BranchError(`The backend's main workspace (${backend.url}) isn't among its workspaces.`);
    const workspace = await remote.branchWorkspace(backend.documentId, main, name);
    return { workspace, created: true };
}

/** Deletes the pull request's workspaces; the names of those deleted. */
export async function deletePrWorkspaces(remote: Remote, config: Config, prNumber: number): Promise<string[]> {
    const backend = config.backendDocument;
    const found = prWorkspaces(await remote.listWorkspaces(backend.documentId), prNumber);
    for (const workspace of found) {
        await remote.deleteWorkspace(new InstancePath(backend.documentId, workspace.id));
    }
    return found.map((workspace) => workspace.name);
}

/**
 * Refuses to version any backend workspace but the main one: a pull request's workspace is never versioned, so
 * releases are made only from what's merged.
 */
export function checkVersionable(config: Config, instance: InstancePath): void {
    const backend = config.backendDocument;
    if (instance.documentId === backend.documentId && instance.instanceId !== backend.workspaceId) {
        throw new BranchError(
            `Nothing versions a workspace of the backend but its main one (${backend.url}); ` +
                `${instance.instanceId} is another.`
        );
    }
}

/** `remote`, refusing to version a backend workspace but the main one (`checkVersionable`). */
export function guardVersions(remote: Remote, config: Config): Remote {
    return new Proxy(remote, {
        get(target, property, receiver) {
            if (property === "createVersion") {
                return async (instance: InstancePath, name: string, description: string) => {
                    checkVersionable(config, instance);
                    return target.createVersion(instance, name, description);
                };
            }
            const value: unknown = Reflect.get(target, property, receiver);
            return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(target) : value;
        }
    });
}
