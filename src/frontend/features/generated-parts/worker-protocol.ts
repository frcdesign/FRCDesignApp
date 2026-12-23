import type { PartFileKind } from "@backend/features/generated-parts/render-contract";
import type { PageMesh } from "../../../../fs/src/cli/page-mesh.ts";

/** What the main thread asks `render-worker.ts` to draw. */
export interface RenderRequest {
    id: number;
    sourceUrl: string;
    studio: string;
    choices: Record<string, string>;
}

export type RenderReply =
    | { id: number; files: Record<PartFileKind, Uint8Array> }
    | {
          id: number;
          error: string;
          stack?: string;
          /** The configuration itself didn't build, so rendering it again won't help. */
          unbuildable: boolean;
          /** The feature's own error for the configuration, with what it shows of what's wrong. */
          refusal?: PageMesh;
      };
