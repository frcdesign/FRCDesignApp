import { afterEach, describe, expect, it, vi } from "vitest";
import { ModalsProvider } from "@mantine/modals";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { type InsertableOut } from "@backend/features/library/contract";
import { UseSource } from "@backend/features/analytics/usage";
import { ElementType } from "@backend/lib/onshape/element-type";
import { renderWithProviders } from "../../../../__test_utils__/render";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { getUiState, updateUiState } from "../../../lib/ui-state";
import { setEmulatedElementType } from "../../../lib/onshape-emulation";

const mutate = vi.hoisted(() => vi.fn());
vi.mock("../queries", () => ({
    useInsertMutation: () => ({ mutate, isPending: false })
}));

const showFastenTip = vi.hoisted(() => vi.fn());
vi.mock("../insert-tips", () => ({
    useFastenCircularEdgesTip: () => showFastenTip
}));

vi.mock("./insert-menu", () => ({ InsertMenuContent: () => "Menu" }));

const { QuickInsertButton } = await import("./quick-insert-button");
const { openInsertMenuFromRow } = await import("../open-insert-menu");
const { useQuickInsert } = await import("../quick-insert");

const SHAFT: InsertableOut = {
    id: "ins",
    elementId: "el",
    groupId: "group",
    documentId: "doc",
    versionId: "ver",
    path: {
        documentId: "doc",
        instanceType: "v",
        instanceId: "ver",
        elementId: "el"
    },
    name: "Hex shaft",
    microversionId: "mv",
    isVisible: true,
    supportsFasten: true,
    elementType: ElementType.PART_STUDIO,
    isConfigurable: false,
    isGenerated: false,
    vendors: []
};

function launchIn(elementType: ElementType) {
    useOnshapeLaunch.setState({
        documentId: "d",
        instanceType: "w",
        instanceId: "w",
        elementId: "e",
        elementType
    });
}

function renderButton(insertable: InsertableOut = SHAFT) {
    renderWithProviders(
        <QuickInsertButton
            insertable={insertable}
            isSaved={false}
            source={UseSource.BROWSE}
        />
    );
}

/** A row as the library's cards build one. */
function Row(): ReactNode {
    const quickInsert = useQuickInsert({
        insertable: SHAFT,
        isSaved: false,
        source: UseSource.BROWSE
    });
    return (
        <button
            onClick={(event) =>
                openInsertMenuFromRow({
                    event,
                    quickInsert,
                    insertable: SHAFT,
                    source: UseSource.BROWSE
                })
            }
        >
            Row
        </button>
    );
}

describe("a row's click", () => {
    const renderRow = () =>
        renderWithProviders(
            <ModalsProvider>
                <Row />
            </ModalsProvider>
        );

    afterEach(() => {
        cleanup();
        mutate.mockReset();
        updateUiState({ openInsertableId: undefined });
    });

    it("opens the menu, and a double-click inserts instead", async () => {
        launchIn(ElementType.ASSEMBLY);
        renderRow();
        const row = screen.getByRole("button", { name: "Row" });

        await userEvent.click(row);
        expect(await screen.findByText("Menu")).toBeTruthy();
        expect(mutate).not.toHaveBeenCalled();
        // The second click lands on the menu the first opened
        await userEvent.click(screen.getByText("Menu"));

        expect(mutate).toHaveBeenCalledExactlyOnceWith(true);
        expect(getUiState().openInsertableId).toBeUndefined();
    });

    it("leaves a later click, or one elsewhere, to the menu", async () => {
        launchIn(ElementType.ASSEMBLY);
        renderRow();
        const row = screen.getByRole("button", { name: "Row" });
        await userEvent.click(row);
        const menu = await screen.findByText("Menu");
        fireEvent.click(menu, { clientX: 200, clientY: 200 });
        fireEvent.click(menu);
        expect(mutate).not.toHaveBeenCalled();
        expect(getUiState().openInsertableId).toBe(SHAFT.id);
    });

    it("only opens the menu standalone", async () => {
        renderRow();
        await userEvent.click(screen.getByRole("button", { name: "Row" }));
        await userEvent.click(await screen.findByText("Menu"));
        expect(mutate).not.toHaveBeenCalled();
        expect(getUiState().openInsertableId).toBe(SHAFT.id);
    });
});

describe("QuickInsertButton", () => {
    afterEach(() => {
        mutate.mockReset();
    });

    it("offers nothing standalone", () => {
        renderButton();
        expect(screen.queryByRole("button")).toBeNull();
    });

    it("derives into a Part Studio", async () => {
        launchIn(ElementType.PART_STUDIO);
        renderButton();

        await userEvent.click(screen.getByRole("button", { name: "Derive" }));
        expect(mutate).toHaveBeenCalledWith(false);
    });

    it("inserts into an assembly and fastens, whatever the insert menu's Fasten says", async () => {
        launchIn(ElementType.ASSEMBLY);
        updateUiState({ fasten: false });
        renderButton();

        await userEvent.click(screen.getByRole("button", { name: "Insert" }));
        expect(mutate).toHaveBeenCalledWith(true);
        // Fastening with no circular edges picked may tip that it could
        expect(showFastenTip).toHaveBeenCalledWith(true);
    });

    it("inserts without fastening a part with nothing to fasten to", async () => {
        launchIn(ElementType.ASSEMBLY);
        renderButton({ ...SHAFT, supportsFasten: false });

        await userEvent.click(screen.getByRole("button", { name: "Insert" }));
        expect(mutate).toHaveBeenCalledWith(false);
    });

    it("holds an assembly back from a Part Studio, saying why", async () => {
        launchIn(ElementType.PART_STUDIO);
        renderButton({ ...SHAFT, elementType: ElementType.ASSEMBLY });

        const derive = screen.getByRole("button", { name: "Derive" });
        await userEvent.click(derive);
        expect(mutate).not.toHaveBeenCalled();
        await userEvent.hover(derive);
        expect(
            await screen.findByText(
                "Assemblies can't be derived into a Part Studio."
            )
        ).toBeTruthy();
    });

    it("inserts into the emulated document", async () => {
        setEmulatedElementType(ElementType.ASSEMBLY);
        renderButton();

        await userEvent.click(screen.getByRole("button", { name: "Insert" }));
        expect(mutate).toHaveBeenCalled();
    });
});
