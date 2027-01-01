import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LibraryId } from "@backend/features/library/library-id";
import { Hint } from "@backend/features/hints/contract";
import { renderWithProviders } from "../../../__test_utils__/render";
import { apiPost } from "../../lib/api-client";
import { UtilityTab } from "../../lib/app-tab";
import { getUiState, updateUiState } from "../../lib/ui-state";
import { SplashScreen } from "./splash-screen";
import { usePagePickerPointer } from "./page-picker-pointer";
import { showSplashScreenAgain } from "./splash-screen-again";
import { AsterPopup } from "../aster/components/aster-popup";

const { navigateToTab, access } = vi.hoisted(() => ({
    navigateToTab: vi.fn(),
    access: {
        seenHints: [] as string[],
        signedIn: true,
        isPending: false
    }
}));
vi.mock("../../lib/tabs", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../../lib/tabs")>()),
    useNavigateToTab: () => navigateToTab
}));
vi.mock("../auth/access-level", () => ({
    useAccessData: () => access
}));
vi.mock("../../lib/api-client", () => ({
    apiPost: vi.fn(() => Promise.resolve({})),
    // The popup's picture stays on its way
    apiGet: vi.fn(() => new Promise(() => undefined))
}));
vi.mock("../aster/navigation", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../aster/navigation")>()),
    useIsAboutAster: () => false
}));

beforeEach(() => {
    access.seenHints = [];
    access.signedIn = true;
    access.isPending = false;
});
afterEach(() => vi.clearAllMocks());

const TITLE = "Welcome to the FRCDesignApp!";

describe("the splash screen", () => {
    it("opens the library picked, and is seen everywhere", async () => {
        renderWithProviders(<SplashScreen />);
        await userEvent.click(
            screen.getByRole("button", { name: /ConfigLib/ })
        );

        expect(navigateToTab).toHaveBeenCalledWith(LibraryId.CONFIG_LIB);
        expect(getUiState().tabId).toBe(LibraryId.CONFIG_LIB);
        expect(getUiState().seenHints).toContain(Hint.SAW_SPLASH_SCREEN);
        expect(apiPost).toHaveBeenCalledWith("/seen-hints", {
            body: { hint: Hint.SAW_SPLASH_SCREEN }
        });
    });

    it("shows the tools in the picker's order, and opens the one picked", async () => {
        renderWithProviders(<SplashScreen />);
        const names = screen
            .getAllByRole("button")
            .map((button) => button.textContent);
        const order = [
            "FeatureScripts",
            "Version Manager",
            "Auto Assembly",
            "Aster",
            "SOLIDWORKS",
            "FRCShaper"
        ].map((name) => names.findIndex((text) => text?.includes(name)));
        expect(order).not.toContain(-1);
        expect(order).toEqual([...order].sort((a, b) => a - b));
        await userEvent.click(
            screen.getByRole("button", { name: /Auto Assembly/ })
        );

        expect(navigateToTab).toHaveBeenCalledWith(UtilityTab.AUTO_ASSEMBLY);
        expect(getUiState().tabId).toBe(UtilityTab.AUTO_ASSEMBLY);
    });

    it("opens how to get the SOLIDWORKS add-in, and stays", async () => {
        const open = vi.spyOn(window, "open").mockReturnValue(null);
        renderWithProviders(<SplashScreen />);
        await userEvent.click(
            screen.getByRole("button", { name: /SOLIDWORKS/ })
        );

        expect(open.mock.calls[0][0]).toBe("/solidworks");
        expect(screen.getByText(TITLE)).toBeTruthy();
        open.mockRestore();
    });

    it("does not offer MKCad", () => {
        renderWithProviders(<SplashScreen />);
        expect(screen.queryByText(/MKCad/)).toBeNull();
    });

    it("shows once to somebody with a tab, who can close it", async () => {
        updateUiState({ tabId: LibraryId.FRC_DESIGN_LIB });
        renderWithProviders(<SplashScreen />);
        await userEvent.keyboard("{Escape}");

        expect(navigateToTab).not.toHaveBeenCalled();
        expect(getUiState().tabId).toBe(LibraryId.FRC_DESIGN_LIB);
        expect(getUiState().seenHints).toContain(Hint.SAW_SPLASH_SCREEN);
    });

    it("shows signed out, until this browser has seen it", () => {
        access.signedIn = false;
        updateUiState({ tabId: LibraryId.FRC_DESIGN_LIB });
        const { unmount } = renderWithProviders(<SplashScreen />);
        expect(screen.getByText(TITLE)).toBeDefined();
        unmount();

        updateUiState({ seenHints: [Hint.SAW_SPLASH_SCREEN] });
        renderWithProviders(<SplashScreen />);
        expect(screen.queryByText(TITLE)).toBeNull();
    });

    it("stays hidden from somebody with a tab who saw it elsewhere, or until that is known", () => {
        updateUiState({ tabId: LibraryId.FRC_DESIGN_LIB });
        access.seenHints = [Hint.SAW_SPLASH_SCREEN];
        const { unmount } = renderWithProviders(<SplashScreen />);
        expect(screen.queryByText(TITLE)).toBeNull();
        unmount();

        access.seenHints = [];
        access.isPending = true;
        renderWithProviders(<SplashScreen />);
        expect(screen.queryByText(TITLE)).toBeNull();
    });

    it("shows again when Testing asks, until it is closed", async () => {
        const user = userEvent.setup();
        updateUiState({ tabId: LibraryId.FRC_DESIGN_LIB });
        access.seenHints = [Hint.SAW_SPLASH_SCREEN];
        renderWithProviders(<SplashScreen />);
        expect(screen.queryByText(TITLE)).toBeNull();

        act(() => showSplashScreenAgain());
        expect(await screen.findByText(TITLE)).toBeTruthy();

        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByText(TITLE)).toBeNull());
    });
});

describe("the popup about Aster", () => {
    const POPUP = "Not now";
    const renderBoth = () =>
        renderWithProviders(
            <>
                <SplashScreen />
                <AsterPopup />
            </>
        );

    it("shows once to somebody past the splash screen, and opens Aster's page", async () => {
        updateUiState({ tabId: LibraryId.CONFIG_LIB });
        access.seenHints = [Hint.SAW_SPLASH_SCREEN];
        renderBoth();
        await userEvent.click(
            screen.getByRole("button", { name: "Learn more" })
        );

        expect(navigateToTab).toHaveBeenCalledWith(UtilityTab.ASTER);
        // The next launch is back in their library
        expect(getUiState().tabId).toBe(LibraryId.CONFIG_LIB);
        expect(apiPost).toHaveBeenCalledWith("/seen-hints", {
            body: { hint: Hint.SAW_ASTER_POPUP }
        });
        await waitFor(() => expect(screen.queryByText(POPUP)).toBeNull());
    });

    it("doesn't follow the splash screen, which has a card for Aster", async () => {
        renderBoth();
        expect(screen.queryByText(POPUP)).toBeNull();
        await userEvent.click(
            screen.getByRole("button", { name: /ConfigLib/ })
        );

        await waitFor(() => expect(screen.queryByText(TITLE)).toBeNull());
        expect(screen.queryByText(POPUP)).toBeNull();
    });

    it.each([Hint.SAW_ASTER_POPUP, Hint.OPENED_ASTER])(
        "stays hidden after %s",
        (hint) => {
            updateUiState({ tabId: LibraryId.FRC_DESIGN_LIB });
            access.seenHints = [Hint.SAW_SPLASH_SCREEN, hint];
            renderBoth();
            expect(screen.queryByText(POPUP)).toBeNull();
        }
    );
});

it("starts a newcomer who picks Aster in a library next time", async () => {
    renderWithProviders(<SplashScreen />);
    await userEvent.click(screen.getByRole("button", { name: /Aster/ }));

    expect(navigateToTab).toHaveBeenCalledWith(UtilityTab.ASTER);
    expect(getUiState().tabId).toBe(LibraryId.FRC_DESIGN_LIB);
});

it("points the page picker out after the splash screen, once", () => {
    const pointer = () =>
        renderHook(() => usePagePickerPointer()).result.current;
    updateUiState({ tabId: LibraryId.FRC_DESIGN_LIB });
    expect(pointer().isShown).toBe(false);

    access.seenHints = [Hint.SAW_SPLASH_SCREEN];
    const shown = pointer();
    expect(shown.isShown).toBe(true);
    act(() => shown.close());
    expect(pointer().isShown).toBe(false);
});
