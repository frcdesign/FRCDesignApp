import { useIsFetching } from "@tanstack/react-query";
import { renderQueryPrefix } from "../../lib/query-keys";
import type { PartialSelection } from "@backend/features/configurations/contract";
import {
    type RenderOut,
    RenderStatus
} from "@backend/features/thumbnails/contract";
import { apiPost } from "../../lib/api-client";
import { toInsertablePath } from "../../lib/api-paths";
import { renderMissing, UnbuildableError } from "../generated-parts/renderer";

/** One fetch waits out the whole render, so this doesn't flicker. */
export function useIsThumbnailRendering(): boolean {
    return useIsFetching({ queryKey: renderQueryPrefix() }) > 0;
}

/** What a render is asked for with: the selection, which the server keys. */
export interface RenderSource {
    insertableId: string;
    selection: PartialSelection;
    /** Rendered in the browser, never by Onshape. */
    isGenerated: boolean;
}

/** Asks the server to render a configuration the stored route missed. */
export async function startRender(source: RenderSource): Promise<RenderStatus> {
    if (source.isGenerated) {
        return renderInBrowser(source);
    }
    const out = await apiPost<RenderOut>(
        "/render-thumbnail" + toInsertablePath(source.insertableId),
        { body: { selection: source.selection } }
    );
    return out.status;
}

/** Done once it resolves: the uploaded files are already where the thumbnail route serves them. */
async function renderInBrowser(source: RenderSource): Promise<RenderStatus> {
    try {
        await renderMissing(source.insertableId, source.selection);
        return RenderStatus.RENDERING;
    } catch (error) {
        if (error instanceof UnbuildableError) {
            return RenderStatus.NO_PART;
        }
        throw error;
    }
}
