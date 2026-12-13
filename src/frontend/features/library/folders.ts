import type { InsertableOut } from "@backend/features/library/contract";

/** Insertables shown together: a document folder's, or the top level's without one. */
export interface FolderSection {
    folder?: string;
    insertables: InsertableOut[];
}

/** Each run of insertables in one folder, in order; the library orders a folder's together. */
export function sectionsByFolder(
    insertables: InsertableOut[]
): FolderSection[] {
    const sections: FolderSection[] = [];
    for (const insertable of insertables) {
        const last = sections.at(-1);
        if (last && last.folder === insertable.folder) {
            last.insertables.push(insertable);
        } else {
            sections.push({
                folder: insertable.folder,
                insertables: [insertable]
            });
        }
    }
    return sections;
}
