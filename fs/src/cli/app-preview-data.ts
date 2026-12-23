/**
 * What `fs audit`'s page and the part preview in it (FRCDesignApp's insert menu, src/frontend/part-preview) send each
 * other. A leaf module: the preview's bundle imports it.
 */

import type { PartFacts } from "./part-facts.ts";
import type { StudioRecord } from "./release-record.ts";
import type { RenderSource } from "./render-part.ts";

/** A part set's studio, as its release record would hold it, less what only Onshape gives it. */
export interface PreviewStudio {
    /** As `fs render` takes it: `SET/STUDIO` */
    target: string;
    set: string;
    key: string;
    /** Whether its set is released into ConfigLib (FTC's), not FRCDesignLib */
    isFtc: boolean;
    record: Pick<StudioRecord, "name" | "mateConnector" | "groups" | "configuration" | "records">;
    /** What its menu opens at, by input id; its defaults when undefined */
    selection?: Readonly<Record<string, string>>;
}

export interface PreviewData {
    studios: PreviewStudio[];
    /** Each set's render source, less its files */
    sources: Record<string, Omit<RenderSource, "files">>;
    /** Every set's files, by path from the repo root */
    files: RenderSource["files"];
}

/** From the page to the preview. */
export type ToPreview =
    /** `kernel` is brepkit's WebAssembly */
    | { type: "start"; data: PreviewData; kernel: Uint8Array<ArrayBuffer>; target: string; isDark: boolean }
    /** Shows another studio's menu */
    | { type: "show"; target: string };

/** From the preview to the page. */
export type FromPreview =
    | { type: "ready" }
    /** What someone chose in a studio's menu, by input id */
    | { type: "chosen"; target: string; values: Record<string, string> }
    /** What the configuration shown builds; undefined while it's building, or where it was refused */
    | { type: "part"; target: string; part?: { name: string; facts: PartFacts } };
