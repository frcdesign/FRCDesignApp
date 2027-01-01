import { QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LibraryId } from "@backend/features/library/library-id";
import {
    partsVersion,
    type ReaderVersionsOut,
    ScopeKind
} from "@backend/features/cache-versions/contract";
import { type VersionsOut } from "@backend/features/library/contract";
import { queryClient } from "./query-client";
import { savedPartsQueryKey, versionsQueryKey } from "./query-keys";
import { apiGet } from "./api-client";
import {
    getReaderVersionsQuery,
    keptLibraryQuery,
    readKeptAgain
} from "./reader-versions";
import { setFeatureScriptsVersion, setLibraryVersion } from "./versions";
import { testVersions } from "../../__test_utils__/versions";

vi.mock("./api-client", () => ({ apiGet: vi.fn() }));

const read = () => queryClient.getQueryData<VersionsOut>(versionsQueryKey());

describe("someone's saved parts", () => {
    afterEach(() => {
        queryClient.clear();
        vi.mocked(apiGet).mockReset();
    });

    it("are read again after a change, under the versions as they are by then", async () => {
        const key = savedPartsQueryKey(LibraryId.MKCAD);
        const versions = (saved: number): ReaderVersionsOut => ({
            reader: { id: "me", isAdmin: false },
            versions: { "saved:me": saved }
        });
        queryClient.setQueryData(
            versionsQueryKey(),
            testVersions({ libraries: { [LibraryId.MKCAD]: 5 } })
        );
        let saved = 1;
        vi.mocked(apiGet).mockImplementation((path, options) =>
            Promise.resolve(
                path === "/reader-versions" ? versions(saved) : options?.cacheId
            )
        );
        const stops = [
            getReaderVersionsQuery(),
            {
                queryKey: key,
                ...keptLibraryQuery(
                    LibraryId.MKCAD,
                    "/saved-parts/library/mkcad",
                    (own) => partsVersion(own, ScopeKind.SAVED)
                )
            }
        ].map((query) =>
            new QueryObserver(queryClient, query as never).subscribe(
                () => undefined
            )
        );
        await vi.waitFor(() =>
            expect(queryClient.getQueryData(key)).toBe("me-1-5")
        );

        saved = 2;
        queryClient.setQueryData(key, "Shown first");
        await readKeptAgain(queryClient, key);
        expect(queryClient.getQueryData(key)).toBe("me-2-5");

        // One the server refused raised nothing, and is undone all the same
        queryClient.setQueryData(key, "Shown first");
        await readKeptAgain(queryClient, key);
        expect(queryClient.getQueryData(key)).toBe("me-2-5");
        stops.forEach((stop) => stop());
    });
});

describe("a pushed version", () => {
    afterEach(() => {
        queryClient.clear();
    });

    it("moves its own version forward and leaves the rest", () => {
        queryClient.setQueryData(
            versionsQueryKey(),
            testVersions({ libraries: { [LibraryId.MKCAD]: 5 } })
        );

        void setLibraryVersion(LibraryId.FRC_DESIGN_LIB, 7);
        setFeatureScriptsVersion(2);

        expect(read()).toEqual(
            testVersions({
                libraries: {
                    [LibraryId.FRC_DESIGN_LIB]: 7,
                    [LibraryId.MKCAD]: 5
                },
                featureScripts: 2
            })
        );
    });

    // Pushes can arrive out of order.
    it("never moves a version back", () => {
        const versions = testVersions({
            libraries: { [LibraryId.FRC_DESIGN_LIB]: 9 },
            featureScripts: 4
        });
        queryClient.setQueryData(versionsQueryKey(), versions);

        void setLibraryVersion(LibraryId.FRC_DESIGN_LIB, 8);
        setFeatureScriptsVersion(3);

        expect(read()).toBe(versions);
    });

    // The fetch that follows brings them.
    it("sets nothing before the versions are fetched", () => {
        setFeatureScriptsVersion(6);

        expect(read()).toBeUndefined();
    });
});
