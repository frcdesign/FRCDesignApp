import { create } from "zustand";

interface SavedPartsEditing {
    /** The saved part whose name is being edited in its row. */
    renamingId?: string;
    /** While the Saved list is being dragged into a new order. */
    isReordering: boolean;
}

/** What the Saved list is in the middle of; not kept across loads. */
export const useSavedPartsEditing = create<SavedPartsEditing>(() => ({
    isReordering: false
}));
