/** Hosted robots' files in R2: `studio/<id>/<sha256>`, each written once, never changed, and shared by the versions that need it, the robot's and its proposals'. */
import type { Db } from "../../db/client";
import type { StudioManifest } from "./contract";
import type { StudioRow } from "./store";
import { usedFiles } from "./versions";

/** How long a file no version names is kept, so a publish under way keeps what it has sent. */
const STALE_FILE_GRACE_MS = 60 * 60 * 1000;

/** Whose files a studio's are among: the robot's, for a proposal. */
export function filesId({
    id,
    proposalFor
}: Pick<StudioRow, "id" | "proposalFor">): string {
    return proposalFor ?? id;
}

export function studioPrefix(studioId: string): string {
    return `studio/${studioId}/`;
}

export function studioFileKey(studioId: string, hash: string): string {
    return studioPrefix(studioId) + hash;
}

/** Every file a manifest names. */
export function filesOf(manifest: StudioManifest | null): Set<string> {
    if (!manifest) return new Set();
    return new Set([
        manifest.picture,
        ...(manifest.packs ?? []),
        ...manifest.documents.flatMap(({ scene, report }) => [scene, report])
    ]);
}

/** Each stored file's object, by its hash. */
export async function listFiles(
    bucket: R2Bucket,
    studioId: string
): Promise<Map<string, R2Object>> {
    const prefix = studioPrefix(studioId);
    const files = new Map<string, R2Object>();
    let cursor: string | undefined;
    do {
        const listed = await bucket.list({ prefix, cursor });
        for (const object of listed.objects) {
            files.set(object.key.slice(prefix.length), object);
        }
        cursor = listed.truncated ? listed.cursor : undefined;
    } while (cursor);
    return files;
}

export function sizeOf(objects: Iterable<R2Object>): number {
    return [...objects].reduce((total, { size }) => total + size, 0);
}

/** Deletes what none of the versions of a robot and its proposals use, and answers what's left. */
export async function deleteStaleFiles(
    db: Db,
    bucket: R2Bucket,
    studioId: string
): Promise<Map<string, R2Object>> {
    const files = await listFiles(bucket, studioId);
    // Asked for last, so that a version made meanwhile keeps its files
    const used = await usedFiles(db, studioId);
    const oldest = Date.now() - STALE_FILE_GRACE_MS;
    const stale = [...files].filter(
        ([hash, { uploaded }]) => !used.has(hash) && uploaded.getTime() < oldest
    );
    await deleteObjects(
        bucket,
        stale.map(([, { key }]) => key)
    );
    for (const [hash] of stale) files.delete(hash);
    return files;
}

export async function deleteAllFiles(
    bucket: R2Bucket,
    studioId: string
): Promise<void> {
    const files = await listFiles(bucket, studioId);
    await deleteObjects(
        bucket,
        [...files.values()].map(({ key }) => key)
    );
}

/** R2 deletes at most this many at a time. */
const MAX_DELETES = 1000;

export async function deleteObjects(
    bucket: R2Bucket,
    keys: string[]
): Promise<void> {
    for (let i = 0; i < keys.length; i += MAX_DELETES) {
        await bucket.delete(keys.slice(i, i + MAX_DELETES));
    }
}
