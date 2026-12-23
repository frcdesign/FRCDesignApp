import {
    ConfigurationKey,
    SearchRecord,
    Selection
} from "../configurations/contract";
import { LibraryId } from "../library/library-id";

/** Low enough that reordering stays one batch. */
export const MAX_SAVED_PARTS = 250;

export const MAX_SAVED_PART_NAME_LENGTH = 100;

export interface SavedPart {
    id: string;
    insertableId: string;
    libraryId: LibraryId;
    name: string;
    /** The selection it opens with; absent for the element's own defaults. */
    selection?: Selection;
    /** Derived per response, since a reload can move the defaults. */
    configurationKey?: ConfigurationKey;
    /** Derived like the key, so the part number always matches the saved configuration. */
    record?: SearchRecord;
}

export interface SavedPartsData {
    savedParts: Record<string, SavedPart>;
    order: string[];
}

/** The insertable's saved parts, in the list's order. */
export function getSavedPartsFor(
    data: SavedPartsData,
    insertableId: string
): SavedPart[] {
    return data.order.flatMap((id) => {
        const saved = data.savedParts[id];
        return saved?.insertableId === insertableId ? [saved] : [];
    });
}

/** Its name as stored: trimmed, and cut to the longest a name may be. */
export function cleanSavedPartName(name: string): string {
    return name.trim().slice(0, MAX_SAVED_PART_NAME_LENGTH);
}
