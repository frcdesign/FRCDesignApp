/** A failed push is logged, not thrown: a client that missed it resyncs on reconnect. */
import type { AppBindings } from "../../lib/context";
import type { LibraryId } from "../library/library-id";
import type { JobStatus } from "../load/contract";
import { type PushMessage, PushType, type ThumbnailPush } from "./contract";
import { getClientRelay } from "./client-relay";

async function broadcast(
    env: AppBindings,
    message: PushMessage
): Promise<void> {
    try {
        await getClientRelay(env).broadcast(message);
    } catch (error) {
        console.error(`Failed to push ${message.type}`, error);
    }
}

/** A library's jobs as they now stand, after one started or finished. */
export function pushJobStatus(
    env: AppBindings,
    libraryId: LibraryId,
    status: JobStatus
): Promise<void> {
    return broadcast(env, { type: PushType.JOBS, libraryId, status });
}

/** Moves a library's viewers to its new cache version. */
export function pushLibraryChanged(
    env: AppBindings,
    libraryId: LibraryId,
    version: number
): Promise<void> {
    return broadcast(env, { type: PushType.LIBRARY, libraryId, version });
}

/** Tells whoever is in a workspace that the push or pull it runs moved on. */
export function pushVersionJob(
    env: AppBindings,
    workspaceKey: string
): Promise<void> {
    return broadcast(env, { type: PushType.VERSION_JOB, workspaceKey });
}

/** Tells whoever is in an assembly's workspace that the Auto Assembly run in it moved on. */
export function pushAssemblyJob(
    env: AppBindings,
    workspaceKey: string,
    assemblyKey: string
): Promise<void> {
    return broadcast(env, {
        type: PushType.ASSEMBLY_JOB,
        workspaceKey,
        assemblyKey
    });
}

/** Moves every client to the FeatureScripts' new cache version. */
export function pushFeatureScriptsChanged(
    env: AppBindings,
    version: number
): Promise<void> {
    return broadcast(env, { type: PushType.FEATURESCRIPTS, version });
}

export function pushThumbnailRendered(
    env: AppBindings,
    thumbnail: Omit<ThumbnailPush, "type">
): Promise<void> {
    return broadcast(env, { type: PushType.THUMBNAIL, ...thumbnail });
}

/** Has whoever is looking at a hosted robot read it again. */
export function pushDesignChanged(
    env: AppBindings,
    designId: string
): Promise<void> {
    return broadcast(env, { type: PushType.DESIGN, designId });
}

/** Notes that an agent read a robot's comments, and tells whoever is looking at it. */
export async function noteCommentsChecked(
    env: AppBindings,
    designId: string,
    /** Until it looks again, where it does so on a schedule. */
    nextMinutes?: number
): Promise<void> {
    try {
        await getClientRelay(env).noteChecked(designId, nextMinutes);
    } catch (error) {
        console.error("Failed to note that an agent checked", error);
    }
}

/** Has the tabs showing a hosted robot ask for what an agent wants done. */
export function pushDesignJob(
    env: AppBindings,
    designId: string
): Promise<void> {
    return broadcast(env, { type: PushType.DESIGN_JOB, designId });
}

/** Has a robot say that an agent is changing it, or no longer is, and the robot a proposal is for too. */
export async function noteChanging(
    env: AppBindings,
    { id, proposalFor }: { id: string; proposalFor: string | null },
    isChanging: boolean
): Promise<void> {
    const ids = proposalFor ? [id, proposalFor] : [id];
    try {
        await getClientRelay(env).noteChanging(ids, isChanging);
    } catch (error) {
        console.error("Failed to note that an agent is at work", error);
    }
}
