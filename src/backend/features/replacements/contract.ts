/** Low enough that a preview's ids fit in its url. */
export const MAX_REPLACED_PARTS = 100;

export interface ReplacementIn {
    /** The parts being replaced. */
    insertableIds: string[];
    replacementId: string;
}

/** What replacing the parts would do to everyone's saves of them. */
export interface ReplacementPreviewOut {
    savedCount: number;
    /** Of those, the ones whose configuration the replacement has. */
    movingCount: number;
}
