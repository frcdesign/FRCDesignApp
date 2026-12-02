import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AccessLevel } from "@backend/features/auth/access-level";
import { renderWithProviders } from "../../../../__test_utils__/render";

const mocks = vi.hoisted(() => ({
    level: "user",
    workspace: undefined as { documentId: string } | undefined,
    mutate: vi.fn()
}));

vi.mock("../../auth/access-level", () => ({
    useAccessData: () => ({ currentAccessLevel: mocks.level })
}));
vi.mock("../../../lib/onshape-params", () => ({
    useTargetWorkspace: () => mocks.workspace
}));
vi.mock("../../library/queries", () => ({
    useAddGroupMutation: () => ({ mutate: mocks.mutate, isPending: false })
}));

const { EmptyTeamLibrary } = await import("./empty-team-library");

describe("an empty team library", () => {
    afterEach(() => {
        mocks.mutate.mockReset();
        mocks.workspace = undefined;
    });

    it("adds the open document in one click for an editor", async () => {
        mocks.level = AccessLevel.ADMIN;
        mocks.workspace = { documentId: "doc-1" };
        const user = userEvent.setup();
        renderWithProviders(<EmptyTeamLibrary />);

        await user.click(screen.getByText("Add this document"));

        expect(mocks.mutate).toHaveBeenCalledWith(
            "https://cad.onshape.com/documents/doc-1"
        );
        expect(screen.getByText("Add another document")).toBeTruthy();
    });

    it("offers the url form outside a document", () => {
        mocks.level = AccessLevel.EDITOR;
        renderWithProviders(<EmptyTeamLibrary />);

        expect(screen.getByText("Add group")).toBeTruthy();
        expect(screen.queryByText("Add this document")).toBeNull();
    });

    it("tells a member that admins add documents", () => {
        mocks.level = AccessLevel.USER;
        renderWithProviders(<EmptyTeamLibrary />);

        expect(
            screen.getByText("Your team's admins add documents here.")
        ).toBeTruthy();
        expect(screen.queryByRole("button")).toBeNull();
    });
});
