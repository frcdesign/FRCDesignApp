/**
 * Onshape renders a configuration's thumbnail when first asked, answering 404
 * until it's ready, so this asks until the bytes land and stores them. Element
 * defaults render on save and never come through here.
 */
import {
    WorkflowEntrypoint,
    type WorkflowEvent,
    type WorkflowStep
} from "cloudflare:workers";
import type { AppBindings } from "../../lib/context";
import type { OnshapeApi } from "../../lib/onshape/client";
import { getThumbnailFromId } from "../../lib/onshape/endpoints/thumbnails";
import { getOnshapeApiFromSessionId } from "../auth/request-auth";
import { getBackgroundOnshapeApi } from "../auth/background-sessions";
import type { LibraryId } from "../library/library-id";
import { rateLimitDelay } from "../load/steps";
import { type ConfigurationKey } from "../configurations/contract";
import { ThumbnailSize } from "./contract";
import { putThumbnail } from "./store";
import { pushThumbnailRendered } from "../push/notify";
import { countWorkflow, failFastOnLongLimits } from "../../lib/workflow-steps";

/** One stored size: where it goes, and what to ask Onshape for. */
export interface RenderTarget {
    size: ThumbnailSize;
    /** The R2 key, which is also what the route serves the size from. */
    key: string;
}

export interface RenderThumbnailParams {
    /** Resolved once by the route; fixed for an element and configuration. */
    thumbnailId: string;
    /** Both sizes, the preview's first, stored as each lands. */
    targets: RenderTarget[];
    /** What is told to clients waiting on the render once each size lands. */
    elementId: string;
    /** Tagged onto each stored object, for telling later what it depicts. */
    microversionId: string;
    configurationKey: ConfigurationKey;
    /** Whose Onshape tokens the render is asked for under, while they work. */
    sessionId: string;
    /** Whose admins' sessions it borrows after that. */
    libraryId: LibraryId;
}

/** About a minute; a render that takes longer is abandoned rather than spend the allocation. */
const RENDER_RETRIES = {
    limit: 30,
    delay: (input: { error: Error }) =>
        rateLimitDelay(input.error) ?? ("2 seconds" as const),
    backoff: "constant" as const
};

export class RenderThumbnailWorkflow extends WorkflowEntrypoint<
    AppBindings,
    RenderThumbnailParams
> {
    run(
        event: WorkflowEvent<RenderThumbnailParams>,
        step: WorkflowStep
    ): Promise<void> {
        return countWorkflow(
            this.env,
            "thumbnails",
            "render-thumbnail",
            step,
            (counted) => this.render(event, counted)
        );
    }

    private async render(
        event: WorkflowEvent<RenderThumbnailParams>,
        step: WorkflowStep
    ): Promise<void> {
        // One at a time: asking for one size abandons the other's render.
        const steps = failFastOnLongLimits(step);
        for (const target of event.payload.targets) {
            await steps.do(
                `store-${target.size}`,
                { retries: RENDER_RETRIES },
                () => storeRender(this.env, event.payload, target)
            );
        }
    }
}

/** One try at a size; throws while Onshape is still rendering it. */
async function storeRender(
    env: AppBindings,
    params: RenderThumbnailParams,
    target: RenderTarget
): Promise<void> {
    if (await env.BLOB.head(target.key)) {
        return;
    }
    const thumbnail = await getThumbnailFromId(
        await getRenderApi(env, params),
        params.thumbnailId,
        target.size
    );
    await putThumbnail(env.BLOB, target.key, thumbnail, {
        microversionId: params.microversionId,
        configurationKey: params.configurationKey
    });
    await pushThumbnailRendered(env, {
        elementId: params.elementId,
        microversionId: params.microversionId,
        configurationKey: params.configurationKey
    });
}

/**
 * The requester's session, else an admin's: a restart reruns with the first
 * requester's, which may have ended since.
 */
async function getRenderApi(
    env: AppBindings,
    params: RenderThumbnailParams
): Promise<OnshapeApi> {
    try {
        return await getOnshapeApiFromSessionId(env.KV, params.sessionId);
    } catch {
        const api = await getBackgroundOnshapeApi(env, [params.libraryId]);
        if (!api) {
            throw new Error("No session to render with");
        }
        return api;
    }
}
