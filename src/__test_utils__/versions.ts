import { type QueryClient } from "@tanstack/react-query";
import { type VersionsOut } from "@backend/features/library/contract";
import { LibraryId } from "@backend/features/library/library-id";
import { versionsQueryKey } from "../frontend/lib/query-keys";

interface SeedVersions {
    libraries?: Partial<Record<LibraryId, number>>;
    featureScripts?: number;
}

/** What `/versions` answers: 0 for anything left out. */
export function testVersions(seed: SeedVersions = {}): VersionsOut {
    const libraries = Object.fromEntries(
        Object.values(LibraryId).map((libraryId) => [
            libraryId,
            seed.libraries?.[libraryId] ?? 0
        ])
    ) as Record<LibraryId, number>;
    return { libraries, featureScripts: seed.featureScripts ?? 0 };
}

export function seedVersions(
    queryClient: QueryClient,
    seed: SeedVersions = {}
): void {
    queryClient.setQueryData(versionsQueryKey(), testVersions(seed));
}
