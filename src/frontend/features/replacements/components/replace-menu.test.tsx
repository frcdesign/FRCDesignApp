import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReplacementPreviewOut } from "@backend/features/replacements/contract";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { renderWithProviders } from "../../../../__test_utils__/render";
import { replacementPreviewQueryKey } from "../../../lib/query-keys";

const api = vi.hoisted(() => ({
    apiGet: vi.fn(() => new Promise(() => undefined)),
    apiPost: vi.fn(() => Promise.resolve({}))
}));
vi.mock("../../../lib/api-client", () => api);
vi.mock("../../../lib/library", () => ({
    useLibraryId: () => DEFAULT_LIBRARY
}));
vi.mock("../../../lib/refresh", () => ({
    useRefreshLibrary: () => () => Promise.resolve()
}));

const PARTS = {
    bolt: { id: "bolt", name: "Bolt", isVisible: true },
    nut: { id: "nut", name: "Nut", isVisible: true },
    screw: { id: "screw", name: "Screw", isVisible: true },
    hidden: { id: "hidden", name: "Hidden part", isVisible: false },
    old: { id: "old", name: "Old", isVisible: false, replacedById: "screw" }
};
vi.mock("../../library/queries", () => ({
    useLibraryQuery: () => ({
        data: {
            insertables: PARTS,
            groupOrder: ["group"],
            groups: {
                group: {
                    name: "Fasteners",
                    insertableOrder: Object.keys(PARTS)
                }
            }
        }
    })
}));

const { ReplaceMenuContent } = await import("./replace-menu");
const { queryClient } = await import("../../../lib/query-client");

function seedPreview(insertableIds: string[], preview: ReplacementPreviewOut) {
    queryClient.setQueryData(
        replacementPreviewQueryKey(DEFAULT_LIBRARY, {
            insertableIds,
            replacementId: "screw"
        }),
        preview
    );
}

const optionNames = () =>
    screen.getAllByRole("option").map((option) => option.textContent);

const pick = async (label: string, name: string) => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox", { name: label }));
    await user.click(screen.getByRole("option", { name }));
};

describe("the replace menu", () => {
    beforeEach(() => {
        renderWithProviders(
            <ReplaceMenuContent insertableId="bolt" />,
            queryClient
        );
    });

    afterEach(() => {
        queryClient.clear();
        api.apiPost.mockClear();
    });

    it("replaces the part it was opened from and others, saying what moves", async () => {
        seedPreview(["bolt"], { savedCount: 0, movingCount: 0 });
        seedPreview(["bolt", "nut"], { savedCount: 1200, movingCount: 1199 });
        const confirm = screen.getByRole("button", { name: "Replace" });
        expect(confirm).toHaveProperty("disabled", true);

        await pick("Replacement", "Screw");
        expect(screen.getByText("Nobody has saved these parts.")).toBeTruthy();

        await pick("Parts to replace", "Nut");
        expect(
            screen.getByText(
                /1,199 of 1,200 saved parts will move to Screw\. The rest/
            )
        ).toBeTruthy();

        await userEvent.click(confirm);
        expect(api.apiPost).toHaveBeenCalledWith(
            `/replace-insertables/library/${DEFAULT_LIBRARY}`,
            {
                body: {
                    insertableIds: ["bolt", "nut"],
                    replacementId: "screw"
                }
            }
        );
    });

    it("offers only visible parts to replace it with", async () => {
        await userEvent.click(
            screen.getByRole("combobox", { name: "Replacement" })
        );
        expect(optionNames()).toEqual(["Nut", "Screw"]);
    });

    it("offers any part not already replaced, hidden ones too", async () => {
        await userEvent.click(
            screen.getByRole("combobox", { name: "Parts to replace" })
        );
        expect(optionNames()).toEqual(["Nut", "Screw", "Hidden part"]);
    });
});
