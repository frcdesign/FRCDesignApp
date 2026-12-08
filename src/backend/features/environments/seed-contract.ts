/** What the seed's routes send. A leaf the frontend imports. */
import type { LibraryId } from "../library/library-id";

export interface SeedGroupStatus {
    libraryId: LibraryId;
    documentId: string;
    /** What it loaded; the placeholder until it has. */
    versionId: string;
    failed: boolean;
}

export interface SeedStatus {
    /** A reload is still running or waiting. */
    busy: boolean;
    groups: SeedGroupStatus[];
    finalized: boolean;
    /** The thumbnails are in the archive: Rebuild seed exports D1 next. */
    archived: boolean;
}
