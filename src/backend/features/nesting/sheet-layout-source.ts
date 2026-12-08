/**
 * Where Sheet layout is released: a Feature Studio in its own FeatureScript
 * document, not FRCDesignApp's library. A Part Studio imports it by these.
 */
export interface FeatureStudioSource {
    documentId: string;
    versionId: string;
    elementId: string;
    microversionId: string;
}

// TODO: Sheet layout's released version, once it exists. Until then the app
// offers no insert, and finds Sheet layouts already in the Part Studio.
export const SHEET_LAYOUT_SOURCE: FeatureStudioSource | undefined = undefined;
