import { create } from "zustand";

interface SavedPartsEditing {
    /** The saved part whose name is being edited in its row. */
    renamingId?: string;
}

/** Not kept across loads. */
export const useSavedPartsEditing = create<SavedPartsEditing>(() => ({}));
