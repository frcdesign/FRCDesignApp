import type { WorkflowStep } from "cloudflare:workers";
import { createLimiter, type Limiter } from "../../lib/limiter";
import type { AppBindings } from "../../lib/context";
import { getOnshapeApiFromSessionId } from "../auth/request-auth";
import { getBackgroundOnshapeApi } from "../auth/background-sessions";
import type { OAuthApi } from "../../lib/onshape/client";
import type { ElementType } from "../../lib/onshape/element-type";
import type { LibraryId } from "../library/library-id";
import type { ElementPath, InstancePath } from "../../lib/onshape/path";
import type { GeneratedTab } from "../generated-parts/manifest";

/**
 * Onshape calls in flight across a whole reload, every group sharing it.
 * Chosen, not measured: a 429 waits out its `Retry-After`.
 */
export const LOAD_CONCURRENCY = 30;

/** Separate from probing, so a thumbnail step's retries never hold a probe's slot. */
const THUMBNAIL_CONCURRENCY = 10;

/** The runtime plumbing a load runs against. */
export interface LoadContext {
    env: AppBindings;
    libraryId: LibraryId;
    /** Whoever asked for the load; absent for a webhook's. */
    sessionId?: string;
    step: WorkflowStep;
    /** Bounds concurrent Onshape probing across the whole reload. */
    limit: Limiter;
    thumbnailLimit: Limiter;
    /** Resolved once a run needs it; see {@link getOnshapeApiFromContext}. */
    adminApi?: Promise<OAuthApi>;
}

export function createLoadContext(
    env: AppBindings,
    libraryId: LibraryId,
    sessionId: string | undefined,
    step: WorkflowStep
): LoadContext {
    return {
        env,
        libraryId,
        sessionId,
        step,
        limit: createLimiter(LOAD_CONCURRENCY),
        thumbnailLimit: createLimiter(THUMBNAIL_CONCURRENCY)
    };
}

/** The requester's session while it works, else an admin's. */
export async function getOnshapeApiFromContext(
    ctx: LoadContext
): Promise<OAuthApi> {
    if (ctx.sessionId) {
        try {
            return await getOnshapeApiFromSessionId(ctx.env.KV, ctx.sessionId);
        } catch {
            // Signed out or expired since asking; an admin carries on.
        }
    }
    ctx.adminApi ??= getBackgroundOnshapeApi(ctx.env, [ctx.libraryId]).then(
        (api) => {
            if (!api) {
                throw new Error("No owner or admin session to load with");
            }
            return api;
        }
    );
    // A failure is retried by the step, so it must not be memoized.
    return ctx.adminApi.catch((error: unknown) => {
        ctx.adminApi = undefined;
        throw error;
    });
}

/** A group a load reads, and what the document told us about it. */
export interface GroupTarget {
    libraryId: LibraryId;
    groupId: string;
    versionPath: InstancePath;
    /** When Onshape cut `versionPath`'s version. */
    versionCreatedAt: Date;
    /** When the latest version was read, in ms; a hold set before it is covered. */
    readAt: number;
    /** The document's own workspace, where a thumbnail the version won't give up is read. */
    workspacePath: InstancePath;
    name: string;
    /** The tab the document renders its thumbnail from, when one is set. */
    thumbnailElementId?: string;
    isPublic: boolean;
}

/** An insertable a load reads, and what the document's tab listing told us. */
export interface InsertableTarget {
    insertableId: string;
    /** The same tab in the document's workspace; see `GroupTarget.workspacePath`. */
    elementWorkspacePath: ElementPath;
    libraryId: LibraryId;
    groupId: string;
    elementPath: ElementPath;
    /** When Onshape cut `elementPath`'s version. */
    versionCreatedAt: Date;
    elementType: ElementType;
    name: string;
    microversionId: string;
    sortOrder: number;
    /** The outermost folder holding its tab; absent at the top level. */
    folder?: string;
    /** The generated studio a released manifest in its version says it is. */
    generated?: GeneratedTab;
}
