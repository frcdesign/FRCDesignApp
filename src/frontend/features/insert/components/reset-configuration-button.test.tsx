import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { SavedPart } from "@backend/features/saved-parts/contract";
import { LibraryId } from "@backend/features/library/library-id";
import { renderWithProviders } from "../../../../__test_utils__/render";
import type { SelectionReport } from "./configurations";
import { ResetConfigurationButton } from "./reset-configuration-button";

function report(
    stored: Record<string, string>,
    overrides: Record<string, string> = {}
): SelectionReport {
    return {
        selection: stored,
        stored,
        overrides,
        configurationKey: "key",
        record: undefined
    };
}

const SAVED_PART: SavedPart = {
    id: "saved",
    insertableId: "ins",
    libraryId: LibraryId.FRC_DESIGN_LIB,
    name: "Large",
    selection: { size: "large" }
};

function renderButton(
    savedPart: SavedPart | undefined,
    onScreen: SelectionReport | undefined
) {
    const onReset = vi.fn();
    renderWithProviders(
        <ResetConfigurationButton
            savedPart={savedPart}
            report={onScreen}
            onReset={onReset}
        />
    );
    return { onReset, button: screen.getByRole("button") };
}

describe("resetting the configuration", () => {
    it("goes back to the element's defaults", async () => {
        const user = userEvent.setup();
        const { onReset, button } = renderButton(
            undefined,
            report({ size: "large" }, { size: "large" })
        );

        await user.click(button);

        expect(onReset).toHaveBeenCalledWith({});
    });

    it("goes back to what the saved part opens with", async () => {
        const user = userEvent.setup();
        const { onReset, button } = renderButton(
            SAVED_PART,
            report({ size: "small" })
        );

        await user.click(button);

        expect(onReset).toHaveBeenCalledWith({ size: "large" });
    });

    it("is off on the element's defaults", () => {
        const { button } = renderButton(undefined, report({ size: "small" }));
        expect(button).toHaveProperty("disabled", true);
    });

    // The saved part's configuration is the default, not the element's.
    it("is off on the saved part's configuration, though it overrides the element's", () => {
        const { button } = renderButton(
            SAVED_PART,
            report({ size: "large" }, { size: "large" })
        );
        expect(button).toHaveProperty("disabled", true);
    });

    it("is off until the panel settles", () => {
        const { button } = renderButton(SAVED_PART, undefined);
        expect(button).toHaveProperty("disabled", true);
    });
});
