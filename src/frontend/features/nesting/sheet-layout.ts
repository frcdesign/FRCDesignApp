import {
    type Best,
    type ExportData,
    type Layout,
    type Progress,
    MAX_LAYOUT_TEXT,
    parseExport,
    startNesting
} from "nest-pack";

export type { Best, ExportData, Layout, Progress };

/** Sheet layout's export as nest-pack reads it, or what is wrong with it. */
export function readSheetLayoutExport(
    text: string
): { data: ExportData } | { error: string } {
    const parsed = parseExport(text);
    return parsed.data ? { data: parsed.data } : { error: parsed.error };
}

/** The layout as Sheet layout's "Layout" parameter takes it; undefined when it is too long for it. */
export function toLayoutText(layout: Layout): string | undefined {
    const text = JSON.stringify(layout);
    return text.length <= MAX_LAYOUT_TEXT ? text : undefined;
}

export interface NestingOptions {
    onBest?: (best: Best) => void;
    onProgress?: (progress: Progress) => void;
    /** Milliseconds without a better layout before it stops by itself. */
    quietMs?: number;
}

export interface NestingResult {
    /** The best layout found, checked; undefined when no part fits. */
    layout?: Layout;
    sheets: number;
    /** Ids of the parts too big for the sheet at every angle they may take. */
    tooBig: string[];
    tries: number;
    stopped: boolean;
}

export interface NestingRun {
    done: Promise<NestingResult>;
    stop: () => void;
}

/** Packs an export in web workers until it goes quiet or `stop` is called. */
export function nestSheetLayout(
    data: ExportData,
    options: NestingOptions = {}
): NestingRun {
    const run = startNesting(data, options);
    return {
        done: run.done.then((result) => ({
            layout: result.layout ?? undefined,
            sheets: result.sheets,
            tooBig: result.tooBig,
            tries: result.tries,
            stopped: result.stopped
        })),
        stop: () => run.stop()
    };
}
