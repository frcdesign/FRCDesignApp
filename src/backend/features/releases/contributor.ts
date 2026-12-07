/**
 * A contributor document's group: in a Preview, the group holding the
 * `branch` sets pushed to a contributor's own document, beside the released
 * ones. It is never loaded from Onshape. See docs/architecture/releases.md.
 */
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../../db/client";
import { groups } from "../../db/schema";
import type { AppBindings } from "../../lib/context";
import {
    bumpLibraryVersion,
    ensureLibrary,
    placeNewGroup
} from "../library/db";
import type { LibraryId } from "../library/library-id";
import { pushLibraryChanged } from "../push/notify";

/** The version a push cut of the contributor's document. */
export interface ContributorVersion {
    documentId: string;
    /** The document's name, which its group takes. */
    name: string;
    versionId: string;
    /** Epoch ms. */
    createdAt: number;
}

export interface ContributorGroup {
    libraryId: LibraryId;
    groupId: string;
}

/**
 * The document's group in each library holding a group of one of
 * `frontends`, made the first time, after the frontend's; each pinned to the
 * version.
 */
export async function ensureContributorGroups(
    env: AppBindings,
    version: ContributorVersion,
    frontends: string[]
): Promise<ContributorGroup[]> {
    const db = getDb(env.DB);
    if (!frontends.length) return [];
    const placedBeside = await db
        .select({ libraryId: groups.libraryId, groupId: groups.id })
        .from(groups)
        .where(
            and(
                inArray(groups.documentId, frontends),
                eq(groups.isContributor, false)
            )
        );
    const libraries = new Map(
        placedBeside.map(({ libraryId, groupId }) => [libraryId, groupId])
    );
    const found: ContributorGroup[] = [];
    for (const [libraryId, frontendGroupId] of libraries) {
        const existing = await db
            .select({ id: groups.id })
            .from(groups)
            .where(
                and(
                    eq(groups.libraryId, libraryId),
                    eq(groups.documentId, version.documentId)
                )
            )
            .get();
        const versionCreatedAt = new Date(version.createdAt);
        if (existing) {
            await db
                .update(groups)
                .set({
                    name: version.name,
                    versionId: version.versionId,
                    versionCreatedAt,
                    isContributor: true
                })
                .where(eq(groups.id, existing.id));
            found.push({ libraryId, groupId: existing.id });
            continue;
        }
        await ensureLibrary(db, libraryId);
        const groupId = crypto.randomUUID();
        const sortOrder = await placeNewGroup(db, libraryId, frontendGroupId);
        await db.insert(groups).values({
            id: groupId,
            libraryId,
            name: version.name,
            documentId: version.documentId,
            versionId: version.versionId,
            versionCreatedAt,
            sortOrder,
            isContributor: true
        });
        const cacheVersion = await bumpLibraryVersion(db, libraryId);
        await pushLibraryChanged(env, libraryId, cacheVersion);
        found.push({ libraryId, groupId });
    }
    return found;
}
