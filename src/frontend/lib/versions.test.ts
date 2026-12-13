import { afterEach, describe, expect, it, vi } from "vitest";
import { LibraryId } from "@backend/features/library/library-id";
import { type VersionsOut } from "@backend/features/library/contract";
import { queryClient } from "./query-client";
import { versionsQueryKey } from "./query-keys";
import { setFeatureScriptsVersion, setLibraryVersion } from "./versions";
import { testVersions } from "../../__test_utils__/versions";

vi.mock("./api-client", () => ({ apiGet: vi.fn() }));

const read = () => queryClient.getQueryData<VersionsOut>(versionsQueryKey());

describe("a pushed version", () => {
    afterEach(() => {
        queryClient.clear();
    });

    it("moves its own version forward and leaves the rest", () => {
        queryClient.setQueryData(
            versionsQueryKey(),
            testVersions({ libraries: { [LibraryId.MKCAD]: 5 } })
        );

        setLibraryVersion(LibraryId.FRC_DESIGN_LIB, 7);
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

        setLibraryVersion(LibraryId.FRC_DESIGN_LIB, 8);
        setFeatureScriptsVersion(3);

        expect(read()).toBe(versions);
    });

    // The fetch that follows brings them.
    it("sets nothing before the versions are fetched", () => {
        setFeatureScriptsVersion(6);

        expect(read()).toBeUndefined();
    });
});
