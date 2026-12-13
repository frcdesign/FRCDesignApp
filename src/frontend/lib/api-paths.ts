/** Matches `lib/route-params.ts` on the backend. */
import { LibraryId } from "@backend/features/library/library-id";

export function toLibraryPath(libraryId: LibraryId): string {
    return `/library/${libraryId}`;
}

export function toInsertablePath(insertableId: string): string {
    return `/insertable/${insertableId}`;
}

export function toSavedPartPath(savedPartId: string): string {
    return `/saved-part/${savedPartId}`;
}

export function toWorkspaceLinkPath(linkId: string): string {
    return `/workspace-link/${linkId}`;
}
