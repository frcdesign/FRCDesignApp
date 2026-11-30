/**
 * The open PR environments, kept on staging for its selector. CI writes an
 * entry on every deploy and deletes it on teardown, so a lost entry comes back
 * with the pull request's next push.
 */
import { kvStore } from "../../lib/kv-store";
import type { PrEnvironment } from "./contract";

const prEnvironments = kvStore<PrEnvironment>("pr-environment");

export function registerEnvironment(
    kv: KVNamespace,
    environment: PrEnvironment
): Promise<void> {
    return prEnvironments.put(kv, String(environment.number), environment);
}

export function unregisterEnvironment(
    kv: KVNamespace,
    prNumber: number
): Promise<void> {
    return prEnvironments.delete(kv, String(prNumber));
}

export function findEnvironment(
    kv: KVNamespace,
    prNumber: number
): Promise<PrEnvironment | undefined> {
    return prEnvironments.get(kv, String(prNumber));
}

/** Newest pull request first. */
export async function listEnvironments(
    kv: KVNamespace
): Promise<PrEnvironment[]> {
    const ids = await prEnvironments.list(kv, "");
    const found = await Promise.all(
        ids.map((id) => prEnvironments.get(kv, id))
    );
    return found
        .filter((each): each is PrEnvironment => each !== undefined)
        .sort((a, b) => b.number - a.number);
}
