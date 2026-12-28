import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { HoverCard } from "@mantine/core";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderWithProviders } from "../../../../__test_utils__/render";
import { insertableBuildStatus } from "../../../../__test_utils__/build-status-fixtures";
import type { LibraryBuildStatus } from "@backend/features/build-checker/contract";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import type { FeatureScriptsOut } from "@backend/features/featurescripts/contract";
import {
    buildStatusQueryKey,
    featureScriptsQueryKey
} from "../../../lib/query-keys";
import { seedVersions } from "../../../../__test_utils__/versions";

const mocks = vi.hoisted(() => ({
    apiPost: vi.fn(),
    showSuccessToast: vi.fn()
}));
vi.mock("../../../lib/api-client", () => ({
    apiPost: mocks.apiPost,
    apiGet: vi.fn()
}));
vi.mock("../../../lib/library", () => ({
    useLibraryId: () => DEFAULT_LIBRARY
}));
vi.mock("../../library/queries", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useLibraryQuery: () => ({
        data: { insertables: { i2: { name: "Screw" } } }
    })
}));
vi.mock("../../../lib/refresh", () => ({
    useRefreshLibrary: () => () => Promise.resolve()
}));
vi.mock("../../../lib/notifications", () => ({
    showLoadingToast: vi.fn(),
    showInfoToast: vi.fn(),
    showSuccessToast: mocks.showSuccessToast,
    showErrorToast: vi.fn()
}));

const { InsertableSettings } = await import("./admin-section");
const { useBuildStatusQuery } = await import("../queries");
const { queryClient } = await import("../../../lib/query-client");

/** Reads the status from the cache, as the card does, so a patch re-renders it. */
function Settings(): ReactNode {
    const { data } = useBuildStatusQuery();
    const status = data?.insertables.i1;
    return (
        status && (
            <HoverCard>
                <InsertableSettings insertableId="i1" status={status} />
            </HoverCard>
        )
    );
}

describe("visibility switch", () => {
    afterEach(() => {
        mocks.apiPost.mockReset();
        mocks.showSuccessToast.mockReset();
        queryClient.clear();
    });

    it("says the part was shown once showing it lands", async () => {
        queryClient.setQueryData<LibraryBuildStatus>(
            buildStatusQueryKey(DEFAULT_LIBRARY, 0),
            {
                groups: {},
                insertables: { i1: insertableBuildStatus({ isVisible: false }) }
            }
        );
        const request = Promise.withResolvers<object>();
        mocks.apiPost.mockReturnValue(request.promise);
        renderWithProviders(<Settings />, queryClient);
        // The first switch in the card; it carries no name of its own
        const visible = () =>
            screen.getAllByRole<HTMLInputElement>("switch")[0];

        await userEvent.click(visible());
        await waitFor(() => expect(visible().checked).toBe(true));
        request.resolve({});

        await waitFor(() =>
            expect(mocks.showSuccessToast).toHaveBeenCalledWith(
                "Part shown.",
                "set-visibility"
            )
        );
        expect(mocks.apiPost).toHaveBeenCalledWith(
            expect.stringContaining("/set-insertable-visibility"),
            { body: { insertableIds: ["i1"], isVisible: true } }
        );
    });
});

describe("a FeatureScript part", () => {
    afterEach(() => queryClient.clear());

    it.each([
        { isVisible: true, switches: 0 },
        { isVisible: false, switches: 1 }
    ])(
        "offers only to show it (isVisible=$isVisible)",
        ({ isVisible, switches }) => {
            queryClient.setQueryData<LibraryBuildStatus>(
                buildStatusQueryKey(DEFAULT_LIBRARY, 0),
                {
                    groups: {},
                    insertables: {
                        i1: insertableBuildStatus({
                            isGenerated: true,
                            isVisible
                        })
                    }
                }
            );
            renderWithProviders(<Settings />, queryClient);

            expect(screen.queryAllByRole("switch")).toHaveLength(switches);
            expect(screen.getByText("Replace with...")).toBeTruthy();
        }
    );
});

describe("suggested FeatureScript", () => {
    afterEach(() => {
        mocks.apiPost.mockReset();
        queryClient.clear();
    });

    it("suggests a released FeatureScript for the part", async () => {
        const user = userEvent.setup();
        seedVersions(queryClient);
        queryClient.setQueryData<FeatureScriptsOut>(featureScriptsQueryKey(0), {
            features: [
                {
                    id: "spacer",
                    elementId: "e-spacer",
                    addedFrom: {
                        documentId: "frontend",
                        versionId: "v-1",
                        elementId: "e-spacer"
                    },
                    featureType: "robotSpacer",
                    name: "Robot spacer",
                    description: "Generate spacers.",
                    autoAssembly: false,
                    isVisible: true,
                    problems: []
                }
            ]
        });
        queryClient.setQueryData<LibraryBuildStatus>(
            buildStatusQueryKey(DEFAULT_LIBRARY, 0),
            { groups: {}, insertables: { i1: insertableBuildStatus() } }
        );
        mocks.apiPost.mockResolvedValue({});
        renderWithProviders(<Settings />, queryClient);

        await user.click(screen.getByPlaceholderText("None"));
        await user.click(screen.getByRole("option", { name: "Robot spacer" }));

        expect(mocks.apiPost).toHaveBeenCalledWith(
            expect.stringContaining("/suggested-featurescript"),
            { body: { featureScriptId: "spacer" } }
        );
        await waitFor(() =>
            expect(screen.getByDisplayValue("Robot spacer")).toBeTruthy()
        );
    });
});

describe("replacement", () => {
    afterEach(() => queryClient.clear());

    it("names what replaced the part, in place of replacing it again", () => {
        const seed = (replacedById?: string) =>
            queryClient.setQueryData<LibraryBuildStatus>(
                buildStatusQueryKey(DEFAULT_LIBRARY, 0),
                {
                    groups: {},
                    insertables: { i1: insertableBuildStatus({ replacedById }) }
                }
            );
        seed();
        const { unmount } = renderWithProviders(<Settings />, queryClient);
        expect(screen.getByText("Replace with...")).toBeTruthy();
        unmount();

        seed("i2");
        renderWithProviders(<Settings />, queryClient);
        expect(screen.getByText("Screw")).toBeTruthy();
        expect(screen.queryByText("Replace with...")).toBeNull();
    });
});
