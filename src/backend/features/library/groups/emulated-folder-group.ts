import { and, eq } from "drizzle-orm";
import { type Db } from "../../../db/client";
import { groups, insertables } from "../../../db/schema";
import { ElementType } from "../../../lib/onshape/element-type";
import {
    EMULATED_FOLDER_GROUP,
    emulatedId
} from "../../../lib/onshape/emulated/ids";
import { type LibraryId } from "../library-id";
import { ensureLibrary, placeNewGroup } from "../db";

/** Its tabs in tab order, each with the folder holding it. */
const TABS: { name: string; folder: string | null }[] = [
    { name: "Hub", folder: null },
    { name: "Spur gear 12T", folder: "Gears" },
    { name: "Spur gear 20T", folder: "Gears" },
    { name: "Bevel gear", folder: "Gears" },
    { name: "Bearing block", folder: "Bearings" },
    { name: "Flanged bearing", folder: "Bearings" },
    { name: "Axle", folder: null },
    { name: "Shaft collar", folder: "Hardware" }
];

/**
 * Writes a made-up group shown by folder, as a load of a document with folders
 * would, unless the library has it. Returns its id. Nothing loads it: its
 * document is emulated and holds none of these tabs.
 */
export async function addEmulatedFolderGroup(
    db: Db,
    libraryId: LibraryId
): Promise<string> {
    const { documentId, versionId } = EMULATED_FOLDER_GROUP;
    const existing = await db
        .select({ id: groups.id })
        .from(groups)
        .where(
            and(
                eq(groups.libraryId, libraryId),
                eq(groups.documentId, documentId)
            )
        )
        .get();
    if (existing) {
        return existing.id;
    }

    await ensureLibrary(db, libraryId);
    const groupId = crypto.randomUUID();
    const sortOrder = await placeNewGroup(db, libraryId, undefined);
    const now = new Date();
    await db.batch([
        db.insert(groups).values({
            id: groupId,
            libraryId,
            name: "Folders (emulated)",
            documentId,
            versionId,
            versionCreatedAt: now,
            sortOrder,
            showFolders: true,
            foldersLoaded: true,
            lastLoadedAt: now
        }),
        // A row a statement: D1 binds at most 100 parameters.
        ...TABS.map(({ name, folder }, index) =>
            db.insert(insertables).values({
                groupId,
                libraryId,
                documentId,
                versionId,
                versionCreatedAt: now,
                elementId: emulatedId(`f${index}`),
                name,
                elementType: ElementType.PART_STUDIO,
                microversionId: emulatedId(`c${index}`),
                isVisible: true,
                sortOrder: index,
                folder,
                lastLoadedAt: now
            })
        )
    ]);
    return groupId;
}
